// «Nuevo insumo» y «Editar insumo» (lote 5, P-54; prototipo p6-insumos, veredicto lote 5 Insumos y R3 2.9): una hoja del
// sistema base sobre Catálogo. Nombre, «Se mide por», piezas y precio del paquete, el precio por pieza calculado, el
// precio en temporada, «Disponible ahora» y, al pie, cuántos ramos cambian de precio antes de guardar. Lo que la ficha
// anterior tenía y el prototipo no dibuja (tipo, ganancia, «También le dicen», nota, foto y borrar) queda en «Más
// detalles», al final de la misma hoja. Salir con cambios y borrar se confirman en su hoja (E7: lo irreversible pide
// confirmación); el foco vuelve a quien abrió cada hoja.
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { MATERIAL_KINDS, RECIPE_UNITS } from '../../../shared/src/domain/dictionary';
import { formatMoney, moneyInput, parseCount, parseMoney } from '../catalog/format';
import { base64Bytes, IMAGE_MAX_BYTES, keepImage, newImageKey, toDataUri, type StoredImage } from '../catalog/images';
import { deactivateMaterial, materialInputOf, materialPriceImpact, removeMaterial, saveMaterial, type BouquetPriceImpact, type MaterialInput, type MaterialRecord } from '../catalog/repository';
import { takePhoto } from '../platform/photo';
import type { SessionApi } from '../shell/useSession';
import { impactLine } from './catalogView';
import { KIND_NAMES, unitPriceCents, type Kind, type Unit } from './labels';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { ConfirmSheet } from './system/ConfirmSheet';
import { Notice } from './system/Notice';
import { SystemSwitch } from './system/Switch';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { spacing } from './system/tokens';
import { tabLeave } from './tabLeave';
import { rememberImage, useImageSource } from './useImage';

type Step = 'form' | 'salir' | 'borrar';

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const UNIT_NAMES = Object.fromEntries(RECIPE_UNITS.map((unit) => [unit, capitalized(unit)])) as Record<Unit, string>;
const bouquetCount = (count: number) => `${count} ${count === 1 ? 'ramo' : 'ramos'}`;

export function priceNotes(impact: BouquetPriceImpact): string[] {
  const notes: string[] = [];
  if (impact.priceChanges) notes.push(`Cambió el precio de ${bouquetCount(impact.priceChanges)}.`);
  if (impact.seasonalPriceChanges) notes.push(`Cambió el precio en temporada de ${bouquetCount(impact.seasonalPriceChanges)}.`);
  if (impact.needsReview) {
    notes.push(impact.needsReview === 1 ? 'Todavía lo lleva 1 ramo. Revisa su receta.' : `Todavía lo llevan ${bouquetCount(impact.needsReview)}. Revisa sus recetas.`);
  }
  return notes;
}

/** Por qué «Guardar» está apagado, escrito debajo (§2.7); `null` si se puede guardar. */
export function insumoBlocked(input: { name: string; price: string; units: string; season: string }): string | null {
  if (input.name.trim() === '') return 'Escribe el nombre del insumo para guardarlo.';
  if (parseMoney(input.price) === null) return 'Escribe el precio del paquete para guardarlo.';
  if (parseCount(input.units) === null) return 'Escribe cuántas piezas trae el paquete para guardarlo.';
  if (input.season.trim() !== '' && parseMoney(input.season) === null) return 'Corrige el precio en temporada o déjalo vacío.';
  return null;
}

export function InsumoScreen({ api, material, initialName = '', open, onDone, onClosed, onGuardChange }: {
  api: SessionApi; material: MaterialRecord | null; initialName?: string;
  /** La hoja se muestra; al cerrarla, Catálogo la pone en falso y espera `onClosed` para devolver el foco. */
  open: boolean;
  onDone: (notice: string) => void;
  onClosed?: () => void;
  onGuardChange?: (guard: null | ((onLeave?: () => void) => boolean)) => void;
}) {
  const { c, t } = useSystem();
  // «Agregar» en una fila que una carga dejó fuera, o «+ Crear «…»», abre un insumo nuevo con ese nombre (#245).
  const [name, setName] = useState(material?.name ?? initialName);
  const [kind, setKind] = useState<Kind>((material?.kind as Kind) ?? 'flor');
  const [unit, setUnit] = useState<Unit>((material?.recipeUnit as Unit) ?? 'tallo');
  const [units, setUnits] = useState(String(material?.unitsPerPackage ?? 1));
  const [price, setPrice] = useState(moneyInput(material?.packagePriceCents));
  const [season, setSeason] = useState(moneyInput(material?.seasonPriceCents));
  const [applyFactor, setApplyFactor] = useState(material?.applyFactor ?? true);
  const initialSynonyms = (material?.synonyms ?? []).join(', ');
  const [synonyms, setSynonyms] = useState(initialSynonyms);
  const [notes, setNotes] = useState(material?.notes ?? '');
  const [active, setActiveState] = useState(material?.active ?? true);
  const [problem, setProblem] = useState('');
  const [inUse, setInUse] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [more, setMore] = useState(false);
  const [base] = useState(() => (material ? materialInputOf(material) : undefined));
  const [photoKey, setPhotoKey] = useState<string | null>(material?.photoKey ?? null);
  const [photoNote, setPhotoNote] = useState('');
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{ key: string; image: StoredImage; uri: string } | null>(null);
  const photoSeq = useRef(0);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  const deleteRef = useRef<View>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const snapshot = JSON.stringify([name, kind, unit, units, price, season, applyFactor, synonyms, notes, active, photoKey]);
  const [initial] = useState(snapshot);
  const dirty = snapshot !== initial;

  // #264: tocar otra pestaña con cambios sin guardar pregunta primero, como la ficha del ramo (#168).
  const guardRef = useRef({ saving, dirty });
  guardRef.current = { saving, dirty };
  const leaveTo = useRef<(() => void) | null>(null);
  const requestTabLeave = useCallback((onLeave?: () => void) => {
    const next = tabLeave(guardRef.current.saving, guardRef.current.dirty);
    if (next !== 'preguntar') return next === 'salir';
    leaveTo.current = onLeave ?? null;
    setStep('salir');
    return false;
  }, []);
  useEffect(() => {
    onGuardChange?.(requestTabLeave);
    return () => onGuardChange?.(null);
  }, [onGuardChange, requestTabLeave]);

  const { uri: storedPhotoUri } = useImageSource(api, photoKey);
  const photoUri = pendingPhoto && pendingPhoto.key === photoKey ? pendingPhoto.uri : storedPhotoUri;
  const photoRejected = Boolean(photoKey && !(pendingPhoto && pendingPhoto.key === photoKey) && api.rejectedPhotoKeys?.has(photoKey));

  const choosePhoto = async (source: 'camera' | 'library') => {
    if (saving) return;
    const session = api.session;
    const seq = ++photoSeq.current;
    setPickingPhoto(true);
    setPhotoNote('');
    try {
      const result = await takePhoto(source);
      if (!mounted.current || seq !== photoSeq.current) return;
      if ('cancelled' in result) return;
      if ('problem' in result) {
        setPhotoNote(result.problem);
        return;
      }
      if (!session) return;
      if (base64Bytes(result.image.base64) > IMAGE_MAX_BYTES) {
        setPhotoNote('La foto sigue pesando más de 400 KB. Prueba con otra.');
        return;
      }
      const key = newImageKey((count) => Crypto.getRandomBytes(count));
      setPendingPhoto({ key, image: result.image, uri: toDataUri(result.image) });
      setPhotoKey(key);
    } catch (error) {
      if (mounted.current && seq === photoSeq.current) setPhotoNote(error instanceof Error ? error.message : 'No se pudo cargar la foto.');
    } finally {
      if (mounted.current && seq === photoSeq.current) setPickingPhoto(false);
    }
  };

  const priceCents = parseMoney(price);
  const unitsCount = parseCount(units);
  const seasonCents = season.trim() === '' ? null : parseMoney(season);
  const blocked = insumoBlocked({ name, price, units, season });
  const priceError = price.trim() !== '' && priceCents === null ? 'Escribe el precio en pesos, por ejemplo 250 o 250.50.' : null;
  const unitsError = units.trim() !== '' && unitsCount === null ? 'Escribe cuántas piezas trae, por ejemplo 12.' : null;
  const seasonError = season.trim() !== '' && seasonCents === null ? 'Escribe un precio en pesos o déjalo vacío.' : null;
  const each = priceCents !== null && unitsCount !== null ? unitPriceCents({ packagePriceCents: priceCents, unitsPerPackage: unitsCount }) : null;

  const input = (): MaterialInput | null => (priceCents === null || unitsCount === null || blocked ? null : {
    name,
    kind,
    recipeUnit: unit,
    packagePriceCents: priceCents,
    unitsPerPackage: unitsCount,
    seasonPriceCents: seasonCents,
    applyFactor,
    // El texto intacto conserva la lista guardada, así editar otro campo no reescribe los sinónimos (review N3).
    synonyms: synonyms === initialSynonyms && material ? material.synonyms : synonyms.split(','),
    notes,
    photoKey,
    active,
  });
  const ready = input();
  const impact = ready && api.catalog ? impactLine(materialPriceImpact(api.catalog, material?.id ?? null, base, ready)) : null;

  const save = async () => {
    if (saving || pickingPhoto || !ready) return;
    setSaving(true);
    setProblem('');
    let result: Awaited<ReturnType<typeof saveMaterial>> | null;
    try {
      if (pendingPhoto && pendingPhoto.key === photoKey && api.session) {
        await keepImage(api.session.store, pendingPhoto.key, pendingPhoto.image);
        rememberImage(pendingPhoto.key, pendingPhoto.uri);
        setPendingPhoto(null);
      }
      result = await api.change((deps) => saveMaterial(deps, material?.id ?? null, ready, base));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'No se pudo guardar.');
      return;
    } finally {
      setSaving(false);
    }
    if (!result) return;
    const noticeLines = priceNotes(result.impact);
    const confirmation = noticeLines.length > 0 ? 'Listo.' : `Se guardó «${name.trim()}».`;
    if (result.duplicates.length > 0) noticeLines.push('Ojo: ya había otro con ese nombre. Revisa si es el mismo.');
    onDone([confirmation, ...noticeLines].join(' '));
  };

  const remove = async () => {
    if (!material || saving) return;
    setSaving(true);
    const result = await api.change((deps) => removeMaterial(deps, material.id));
    setSaving(false);
    if (!result) return;
    if (result.status === 'in_use') {
      setInUse(result.models);
      setStep('form');
    } else onDone(`Se borró «${material.name}».`);
  };

  const stopUsing = async () => {
    if (!material || saving) return;
    setSaving(true);
    const result = await api.change((deps) => deactivateMaterial(deps, material.id));
    setSaving(false);
    if (result) onDone([`«${material.name}» ya no aparece al armar ramos nuevos.`, ...priceNotes(result)].join(' '));
  };

  /** «Dejar de ofrecer» cuando un ramo lo lleva: con cambios sin guardar solo apaga «Disponible ahora», como el ramo. */
  const stopOffering = () => {
    if (dirty) {
      setActiveState(false);
      setInUse(null);
      return;
    }
    void stopUsing();
  };

  /** ×, velo y «atrás» del teléfono: con cambios pregunta antes de perderlos. */
  const close = () => {
    if (saving) return;
    if (dirty) {
      leaveTo.current = null;
      setStep('salir');
      return;
    }
    onDone('');
  };

  const pickKind = (value: Kind) => {
    setKind(value);
    // Un regalo o adicional nuevo empieza sin ganancia, como antes.
    if (!material) setApplyFactor(value !== 'adicional');
  };

  // Una hoja se fue: si Catálogo ya cerró todo, se avisa para devolver el foco; si se vuelve al formulario desde
  // «Borrar», el foco regresa a «Borrar».
  const sheetGone = () => {
    if (!openRef.current) {
      onClosed?.();
      return;
    }
    if (Platform.OS === 'web') (deleteRef.current as unknown as { focus?: () => void } | null)?.focus?.();
  };

  const footer = (
    <>
      {impact ? <Text accessibilityLiveRegion="polite" style={[t.meta, styles.center, { color: c.meta }]}>{impact}</Text> : null}
      <SystemButton label={material ? 'Guardar cambios' : 'Guardar insumo'} busy={saving} busyLabel="Guardando…"
        disabled={blocked !== null || pickingPhoto} reason={blocked ?? (pickingPhoto ? 'Espera a que cargue la foto.' : undefined)} onPress={save} />
    </>
  );

  return (
    <>
      <SystemSheet open={open && step === 'form'} title={material ? 'Editar insumo' : 'Nuevo insumo'} dismissible={!saving}
        onClose={close} onClosed={sheetGone} footer={footer}>
        <SystemField label="Nombre del insumo" value={name} onChangeText={setName} placeholder="Ej. Girasol nacional"
          autoFocus={material === null && initialName === ''} editable={!saving} />
        <View style={styles.group}>
          <Text style={[t.label, { color: c.meta }]}>Se mide por</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Se mide por" style={styles.chips}>
            {RECIPE_UNITS.map((option) => (
              <Chip key={option} role="radio" label={UNIT_NAMES[option]} selected={unit === option} disabled={saving} onPress={() => setUnit(option)} />
            ))}
          </View>
        </View>
        <View style={styles.pair}>
          <View style={styles.half}>
            <SystemField label="Piezas por paquete" value={units} onChangeText={setUnits} keyboardType="number-pad" inputMode="numeric"
              error={unitsError} editable={!saving} />
          </View>
          <View style={styles.half}>
            <SystemField label="Precio del paquete" prefix="$" value={price} onChangeText={setPrice} placeholder="0.00"
              autoFocus={material === null && initialName !== ''} error={priceError} editable={!saving} format={(text) => (parseMoney(text) === null ? text : moneyInput(parseMoney(text)))} />
          </View>
        </View>
        <SystemField readOnly label="Precio por pieza" onChangeText={() => undefined} value={each === null ? '—' : `${formatMoney(each)} c/${unit}`} />
        <SystemField label="Precio en temporada (opcional)" prefix="$" value={season} onChangeText={setSeason} placeholder="Sin precio en temporada"
          hint={unitsCount !== null && unitsCount > 1 ? 'Del paquete, como el precio de arriba.' : undefined}
          error={seasonError} editable={!saving} />
        <SystemSwitch label="Disponible ahora" value={active} disabled={saving} onChange={setActiveState}
          hint={active ? undefined : 'No aparece al armar ramos nuevos.'} />
        {inUse ? (
          <Notice tone="ocre" text={`No se puede borrar porque lo llevan estos ramos: ${inUse.join(', ')}.`}
            action={{ label: 'Dejar de ofrecer', onPress: stopOffering, disabled: saving }} />
        ) : null}

        <SystemButton level="terciario" inline label={more ? 'Menos detalles' : 'Más detalles'} onPress={() => setMore((shown) => !shown)} />
        {more ? (
          <>
            <View style={styles.group}>
              <Text style={[t.label, { color: c.meta }]}>Tipo</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Tipo" style={styles.chips}>
                {MATERIAL_KINDS.map((option) => (
                  <Chip key={option} role="radio" label={KIND_NAMES[option]} selected={kind === option} disabled={saving} onPress={() => pickKind(option)} />
                ))}
              </View>
            </View>
            <SystemSwitch label="Se cobra con ganancia" value={applyFactor} disabled={saving} onChange={setApplyFactor} />
            <SystemField label="También le dicen" value={synonyms} onChangeText={setSynonyms} placeholder="rosa roja, rosa" editable={!saving} />
            <SystemField label="Nota" value={notes} onChangeText={setNotes} placeholder="Agregar nota" multiline editable={!saving} />
            <View style={styles.group}>
              <Text style={[t.label, { color: c.meta }]}>Foto</Text>
              <Text style={[t.body, { color: c.ink }]}>{photoKey ? (photoUri ? 'Tiene foto.' : 'Tiene foto; se está cargando.') : 'Sin foto.'}</Text>
              <View style={styles.actions}>
                <SystemButton level="terciario" inline label={photoKey ? 'Tomar otra foto' : 'Tomar foto'} disabled={saving || pickingPhoto} onPress={() => void choosePhoto('camera')} />
                <SystemButton level="terciario" inline label="Elegir de la galería" disabled={saving || pickingPhoto} onPress={() => void choosePhoto('library')} />
                {photoKey ? (
                  <SystemButton level="terciario" inline label="Quitar foto" disabled={saving} onPress={() => {
                    photoSeq.current += 1;
                    setPickingPhoto(false);
                    setPendingPhoto(null);
                    setPhotoKey(null);
                  }} />
                ) : null}
              </View>
              {photoRejected ? <Notice tone="ocre" text="Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta." /> : null}
              {photoNote !== '' ? <Notice tone="ocre" text={photoNote} /> : null}
            </View>
            {material && !inUse ? (
              <SystemButton level="terciario" inline destructive label="Borrar" controlRef={deleteRef} disabled={saving} onPress={() => setStep('borrar')} />
            ) : null}
          </>
        ) : null}
        {problem !== '' ? <Notice tone="terracota" text={problem} /> : null}
        {api.message !== '' ? <Notice tone="terracota" text={api.message} /> : null}
      </SystemSheet>

      <ConfirmSheet open={open && step === 'salir'} question="¿Salir sin guardar los cambios?" consequence="Se pierde lo que escribiste en este insumo."
        confirmLabel="Descartar cambios" onClosed={sheetGone}
        onConfirm={() => {
          const target = leaveTo.current;
          leaveTo.current = null;
          onDone('');
          target?.();
        }}
        onCancel={() => { leaveTo.current = null; setStep('form'); }} />
      {material ? (
        <ConfirmSheet open={open && step === 'borrar'} question={`¿Borrar «${material.name}»?`}
          consequence="Se borra del catálogo y no se puede deshacer. Si solo ya no lo compras, apaga «Disponible ahora»."
          confirmLabel={`Sí, borrar «${material.name}»`} onConfirm={remove} onCancel={() => setStep('form')} onClosed={sheetGone} busy={saving} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing.s8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s12 },
  half: { flexGrow: 1, flexBasis: 140, minWidth: 0 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s8 },
  center: { textAlign: 'center' },
});
