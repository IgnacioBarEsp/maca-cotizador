// Fotos que mandó la clienta (#92, #416 paso 4): una fila que abre su hoja, con hasta tres fotos. Son privadas: pasan al
// pedido y nunca salen en lo que se comparte. Las reglas viven en el dominio (reference-photos.ts).
import * as Crypto from 'expo-crypto';
import { Camera, ImagePlus, Images } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ReferencePhoto } from '../../../shared/src/domain/reference-photos';
import { keepImage, newImageKey, toDataUri } from '../catalog/images';
import { takePhoto } from '../platform/photo';
import { addPhoto, photosView, removePhoto, restorePhoto, type RemovedPhoto } from '../quote/referencePhotos';
import { saveQuotePhotos, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { PhotoFrame } from './system/PhotoCard';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';
import { rememberImage, useImageSource } from './useImage';

const NOT_SAVED = 'No se guardó el cambio. Intenta otra vez.';
const FULL = 'Ya hay 3 fotos. Quita una para agregar esta.';

export function QuotePhotos({ api, quote, disabled = false }: { api: SessionApi; quote: QuoteRecord; disabled?: boolean }) {
  const { c, t } = useSystem();
  const photos = quote.photos ?? [];
  const view = photosView(photos, 'cotizacion');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [removed, setRemoved] = useState<RemovedPhoto | null>(null);

  const perform = async (task: () => Promise<string | null>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setProblem(null);
    try {
      setProblem(await task());
    } catch (error) {
      setProblem(error instanceof Error ? error.message : NOT_SAVED);
    } finally {
      working.current = false;
      setBusy(false);
    }
  };
  const save = async (change: (saved: ReferencePhoto[]) => ReferencePhoto[], has?: string) => {
    const saved = await api.change((deps) => saveQuotePhotos(deps, quote.id, change));
    if (!saved) return api.message || NOT_SAVED;
    return has && !saved.photos?.some((photo) => photo.key === has) ? FULL : null;
  };
  const add = (source: 'camera' | 'library') => void perform(async () => {
    const taken = await takePhoto(source, { crop: false });
    if ('cancelled' in taken) return null;
    if ('problem' in taken) return taken.problem;
    if (!api.session) return NOT_SAVED;
    const key = newImageKey((count) => Crypto.getRandomBytes(count));
    await keepImage(api.session.store, key, taken.image);
    rememberImage(key, toDataUri(taken.image));
    setRemoved(null);
    return save((saved) => addPhoto(saved, key), key);
  });
  const remove = (key: string) => void perform(async () => {
    let gone: RemovedPhoto | null = null;
    const failed = await save((saved) => { const next = removePhoto(saved, key); gone = next.removed; return next.photos; });
    if (!failed) setRemoved(gone);
    return failed;
  });
  const undo = () => void perform(async () => {
    const failed = removed ? await save((saved) => restorePhoto(saved, removed), removed.photo.key) : null;
    if (!failed) setRemoved(null);
    return failed;
  });
  const close = () => { if (working.current) return; setOpen(false); setRemoved(null); setProblem(null); };

  return (
    <>
      <ListRow title="Fotos de la clienta" meta={photos.length > 0 ? view.count : 'Opcional. Solo las ve el taller'} disabled={disabled} onPress={() => setOpen(true)}
        leading={photos[0] ? <StoredPhoto api={api} photo={photos[0]} size="mini" /> : <ImagePlus size={24} color={c.link} />} />
      <SystemSheet open={open} title="Fotos de la clienta" dismissible={!busy} onClose={close} footer={<SystemButton label="Listo" busy={busy} busyLabel="Guardando…" onPress={close} />}>
        <Text style={[t.body, { color: c.meta }]}>Pasan al pedido. No salen en lo que le mandas.</Text>
        {problem ? <Notice tone="terracota" text={problem} /> : null}
        {removed ? <Notice tone="pizarra" text="Foto quitada." action={{ label: 'Deshacer', onPress: undo }} /> : null}
        {photos.length > 0 ? (
          <View style={styles.grid}>
            {view.cells.map((cell, index) => (
              <View key={cell.key} style={styles.cell}>
                <View accessible accessibilityRole="image" accessibilityLabel={cell.name}><StoredPhoto api={api} photo={photos[index]!} size="grande" /></View>
                <SystemButton level="terciario" destructive label="Quitar" accessibilityLabel={`Quitar foto ${index + 1}`} disabled={busy} onPress={() => remove(cell.key)} />
              </View>
            ))}
          </View>
        ) : null}
        {view.canAdd ? (
          <>
            <ListRow title="Tomar foto" chevron={false} leading={<Camera size={24} color={c.link} />} disabled={busy} onPress={() => add('camera')} />
            <ListRow title="Elegir de la galería" chevron={false} leading={<Images size={24} color={c.link} />} disabled={busy} onPress={() => add('library')} />
          </>
        ) : <Text style={[t.body, { color: c.meta }]}>{`${view.count}. Quita una para agregar otra.`}</Text>}
      </SystemSheet>
    </>
  );
}

/** Una foto guardada con su llave, en el tamaño que se pida. */
export function StoredPhoto({ api, photo, size }: { api: SessionApi; photo: ReferencePhoto; size: 'grande' | 'mini' }) {
  const { uri, pending } = useImageSource(api, photo.key);
  return <PhotoFrame uri={uri} pending={pending} size={size} />;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: spacing.s12 },
  cell: { flex: 1, maxWidth: '50%', gap: spacing.s4 },
});
