// Reference photos of a quote and its order (#92, P-26 A2): a 2-column grid of ~150 px photos where they belong, a
// short note per photo that is its alternative text, «Quitar» with «Deshacer» until leaving the screen, and a
// full-screen viewer. In the order they are read-only, first photo at full width. They never reach what is shared.
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ReferencePhoto } from '../../../shared/src/domain/reference-photos';
import {
  addPhoto, NOTE_MAX, noteCounter, noteLength, photosView, removePhoto, restorePhoto, writeNote, type PhotoMode, type RemovedPhoto,
} from '../quote/referencePhotos';
import { BackBar, Heading, scalableSize, Tap, TextAction, Title } from './kit';
import { Modal } from './sheet';
import { color, radius, space, TARGET, type } from './theme';
import { UndoLine } from './UndoLine';

export type PickResult = { key: string } | { cancelled: true } | { problem: string };

export function ReferencePhotos({ photos, mode, uriOf, quoteLabel, onChange, onPick }: {
  photos: readonly ReferencePhoto[];
  mode: PhotoMode;
  uriOf: (key: string) => string | null;
  quoteLabel?: string;
  onChange?: (photos: ReferencePhoto[]) => void;
  onPick?: () => Promise<PickResult>;
}) {
  const view = photosView(photos, mode, quoteLabel);
  const editable = mode === 'cotizacion' && !!onChange;
  const [removed, setRemoved] = useState<RemovedPhoto | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  async function add() {
    if (!onPick || !onChange) return;
    setSaving(true);
    setProblem(null);
    try {
      const result = await onPick();
      if ('key' in result) onChange(addPhoto(photos, result.key));
      else if ('problem' in result) setProblem(result.problem);
    } catch {
      setProblem('No se pudo guardar la foto.');
    } finally {
      setSaving(false);
    }
  }

  function changeNote(key: string, text: string) {
    setDrafts((current) => ({ ...current, [key]: text }));
    if (noteLength(text) > NOTE_MAX || !onChange) return;
    onChange(writeNote(photos, key, text).photos);
  }

  function remove(key: string) {
    if (!onChange) return;
    const next = removePhoto(photos, key);
    setDrafts((current) => {
      const remaining = { ...current };
      delete remaining[key];
      return remaining;
    });
    setRemoved(next.removed);
    onChange(next.photos);
  }

  function undo() {
    if (!removed || !onChange) return;
    onChange(restorePhoto(photos, removed));
    setRemoved(null);
  }

  if (photos.length === 0 && !editable) return null;
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Heading>{view.heading}</Heading>
        <Text style={type.small}>{view.count}</Text>
      </View>
      {/* The folio «C-0012» never splits at its hyphen (word joiners; screen readers skip them). */}
      <Text style={type.small}>{view.privacy.replace(/(\w)-(\d)/g, '$1\u2060-\u2060$2')}</Text>
      {removed ? <UndoLine text="Foto quitada" spoken={`volver a poner la foto ${removed.index + 1}`} onUndo={undo} /> : null}
      <View style={styles.grid}>
        {view.cells.map((cell) => {
          const uri = uriOf(cell.key);
          const draft = drafts[cell.key] ?? cell.note;
          const tooLong = noteLength(draft) > NOTE_MAX;
          const wide = mode === 'pedido' && cell.index === 0;
          return (
            <View key={cell.key} style={[styles.cell, wide ? styles.wide : { flexBasis: scalableSize(144) }]}>
              <Tap accessibilityLabel={cell.name} onPress={() => setOpen(cell.index)} style={styles.frame}>
                {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
              </Tap>
              {editable ? (
                <>
                  <Text style={type.small}>Nota (opcional)</Text>
                  <TextInput
                    value={draft}
                    onChangeText={(text) => changeNote(cell.key, text)}
                    accessibilityLabel={`Nota (opcional) de la foto ${cell.index + 1}`}
                    style={[styles.input, tooLong && styles.inputInvalid]}
                    {...(tooLong ? { 'aria-invalid': true } as object : {})}
                  />
                  <Text style={[type.small, tooLong && styles.danger]} accessibilityLiveRegion="polite">
                    {tooLong ? `La nota admite hasta ${NOTE_MAX} caracteres · ${noteCounter(draft)}` : noteCounter(draft)}
                  </Text>
                  <TextAction label="Quitar" tone="ink" accessibilityLabel={`Quitar foto ${cell.index + 1}`} onPress={() => remove(cell.key)} />
                </>
              ) : cell.note ? <Text style={type.body}>{cell.note}</Text> : null}
            </View>
          );
        })}
      </View>
      {editable ? (
        <View style={styles.addRow}>
          {saving ? <Text style={type.body} accessibilityLiveRegion="polite">Guardando foto…</Text>
            : view.canAdd ? <TextAction label={view.addLine} onPress={add} />
            : <Text style={type.body}>{view.addLine}</Text>}
          {problem ? (
            <>
              <Text style={[type.small, styles.danger]} accessibilityLiveRegion="polite">{problem}</Text>
              <TextAction label="Reintentar" onPress={add} />
            </>
          ) : null}
        </View>
      ) : null}
      {open !== null && view.cells[open] ? (
        <PhotoViewer cells={view.cells} index={open} uriOf={uriOf} onMove={setOpen} onClose={() => setOpen(null)} />
      ) : null}
    </View>
  );
}

export function ReferencePhotoViewer({ cells, index, uriOf, onMove, onClose }: {
  cells: ReturnType<typeof photosView>['cells']; index: number; uriOf: (key: string) => string | null;
  onMove: (index: number) => void; onClose: () => void;
}) {
  const title = useRef<Text>(null);
  const [zoomed, setZoomed] = useState(false);
  const cell = cells[index]!;
  const uri = uriOf(cell.key);
  // The focus goes to the title each time the viewer opens or changes photo, so TalkBack and the keyboard start there.
  useEffect(() => {
    const node = title.current as unknown as { focus?: () => void } | null;
    if (Platform.OS === 'web') node?.focus?.();
  }, [index]);
  return (
    <View style={styles.viewer}>
      <BackBar label="Fotos de referencia" onPress={onClose} />
      <Title size="title" focusRef={title}>{cell.position}</Title>
      <Tap accessibilityLabel={cell.name} onPress={() => setZoomed((value) => !value)} style={styles.big}>
        {uri ? <Image source={{ uri }} style={[StyleSheet.absoluteFill, zoomed && styles.zoomed]} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
      </Tap>
      {cell.note ? <Text style={type.body}>{cell.note}</Text> : null}
      <View style={styles.viewerActions}>
        <TextAction label="‹ Anterior" disabled={index === 0} onPress={() => onMove(index - 1)} />
        <TextAction label={zoomed ? 'Alejar' : 'Acercar'} onPress={() => setZoomed((value) => !value)} />
        <TextAction label="Siguiente ›" disabled={index === cells.length - 1} onPress={() => onMove(index + 1)} />
      </View>
    </View>
  );
}

function PhotoViewer(props: Parameters<typeof ReferencePhotoViewer>[0]) {
  return (
    <Modal visible animationType="none" onRequestClose={props.onClose}>
      <ReferencePhotoViewer {...props} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: space.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cell: { flexGrow: 1, minWidth: 0, gap: space.xs },
  wide: { flexBasis: '100%' },
  frame: { height: 150, minHeight: TARGET, borderRadius: radius.md, overflow: 'hidden', backgroundColor: color.photo },
  input: { ...type.body, minHeight: TARGET, borderBottomWidth: 1, borderBottomColor: color.fieldLine, paddingVertical: space.xs },
  inputInvalid: { borderBottomColor: color.danger },
  danger: { color: color.danger },
  addRow: { gap: space.xs },
  viewer: { flex: 1, backgroundColor: color.cream, padding: space.lg, gap: space.md },
  big: { flex: 1, minHeight: 240, borderRadius: radius.md, overflow: 'hidden', backgroundColor: color.photo },
  zoomed: { transform: [{ scale: 2 }] },
  viewerActions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.md },
});
