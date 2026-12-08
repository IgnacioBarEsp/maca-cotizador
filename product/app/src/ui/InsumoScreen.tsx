// A flower or supply of the catalog: how it is bought (by piece or by package), its price and its season price, and
// whether it is charged with profit or at its own price (CA-CAT-01, CA-CAT-02, CA-CAT-06). Its photo uses the same
// in-place control as the bouquet sheet (#168), the alternative A that Ignacio chose for #120 (D-01).
import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, View, type TextInput } from 'react-native';
import { MATERIAL_KINDS, RECIPE_UNITS } from '../../../shared/src/domain/dictionary';
import { formatMoney, moneyInput, parseCount, parseMoney } from '../catalog/format';
import { base64Bytes, IMAGE_MAX_BYTES, keepImage, newImageKey, toDataUri, type StoredImage } from '../catalog/images';
import { deactivateMaterial, materialInputOf, removeMaterial, saveMaterial, type BouquetPriceImpact, type MaterialInput, type MaterialRecord } from '../catalog/repository';
import { takePhoto } from '../platform/photo';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, Card, Chips, Choice, Field, Notice, Photo, Row, Screen, Tag, Tap, Title, Toggle, useBack } from './kit';
import { KIND_NAMES, unitPriceCents, unitWord, type Kind, type Unit } from './labels';
import { color, space, TARGET, type } from './theme';
import { rememberImage, useImage } from './useImage';

const bouquetCount = (count: number) => `${count} ${count === 1 ? 'ramo' : 'ramos'}`;

function priceNotes(impact: BouquetPriceImpact): string[] {
  const notes: string[] = [];
  if (impact.priceChanges) notes.push(`Cambió el precio de ${bouquetCount(impact.priceChanges)}.`);
  if (impact.seasonalPriceChanges) notes.push(`Cambió el precio de temporada de ${bouquetCount(impact.seasonalPriceChanges)}.`);
  if (impact.needsReview) {
    notes.push(impact.needsReview === 1 ? 'Todavía lo lleva 1 ramo. Revisa su receta.' : `Todavía lo llevan ${bouquetCount(impact.needsReview)}. Revisa sus recetas.`);
  }
  return notes;
}

export function InsumoScreen({ api, material, onDone }: { api: SessionApi; material: MaterialRecord | null; onDone: (notice: string) => void }) {
  const [name, setName] = useState(material?.name ?? '');
  const [kind, setKind] = useState<Kind>((material?.kind as Kind) ?? 'flor');
  const [unit, setUnit] = useState<Unit>((material?.recipeUnit as Unit) ?? 'tallo');
  const [byPackage, setByPackage] = useState<'pieza' | 'paquete'>((material?.unitsPerPackage ?? 1) > 1 ? 'paquete' : 'pieza');
  const [price, setPrice] = useState(moneyInput(material?.packagePriceCents));
  const [units, setUnits] = useState(String(material?.unitsPerPackage ?? 10));
  const [season, setSeason] = useState(moneyInput(material?.seasonPriceCents));
  const [applyFactor, setApplyFactor] = useState(material?.applyFactor ?? true);
  const initialSynonyms = (material?.synonyms ?? []).join(', ');
  const [synonyms, setSynonyms] = useState(initialSynonyms);
  const [notes, setNotes] = useState(material?.notes ?? '');
  const [active, setActiveState] = useState(material?.active ?? true);
  const [problem, setProblem] = useState('');
  const [inUse, setInUse] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [base] = useState(() => (material ? materialInputOf(material) : undefined));
  const [attempted, setAttempted] = useState(false);
  const [photoKey, setPhotoKey] = useState<string | null>(material?.photoKey ?? null);
  const [photoPanel, setPhotoPanel] = useState(false);
  const [photoNote, setPhotoNote] = useState('');
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{ key: string; image: StoredImage; uri: string } | null>(null);
  const photoSeq = useRef(0);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);
  useBack(() => onDone(''), api.phase === 'lista');

  const controls = useRef(new Map<string, View | TextInput>()).current;
  const [focusRequest, setFocusRequest] = useState<{ target: string } | null>(null);
  const focus = useCallback((target: string) => setFocusRequest({ target }), []);
  const control = (target: string) => (node: View | TextInput | null) => {
    if (node) controls.set(target, node);
    else controls.delete(target);
  };
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const node = controls.get(focusRequest.target);
    if (!node) return;
    node.focus();
    if (Platform.OS !== 'web') {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [controls, focusRequest]);

  const storedPhotoUri = useImage(api, photoKey);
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
      const uri = toDataUri(result.image);
      setPendingPhoto({ key, image: result.image, uri });
      setPhotoKey(key);
      setPhotoPanel(false);
      focus('photoButton');
    } catch (error) {
      if (mounted.current && seq === photoSeq.current) {
        setPhotoNote(error instanceof Error ? error.message : 'No se pudo cargar la foto.');
      }
    } finally {
      if (mounted.current && seq === photoSeq.current) setPickingPhoto(false);
    }
  };

  const priceCents = parseMoney(price);
  const unitsCount = byPackage === 'pieza' ? 1 : parseCount(units);
  const seasonCents = season.trim() === '' ? null : parseMoney(season);
  const errors = {
    name: name.trim() === '' ? 'Escribe el nombre.' : null,
    price: priceCents === null ? 'Escribe el precio en pesos, por ejemplo 250 o 250.50.' : null,
    units: unitsCount === null ? 'Escribe cuántos trae el paquete, por ejemplo 12.' : null,
    season: season.trim() !== '' && seasonCents === null ? 'Escribe un precio en pesos o déjalo vacío.' : null,
  };
  const valid = !errors.name && !errors.price && !errors.units && !errors.season;
  // A new form starts clean: a field shows its error once it has text or after a save attempt.
  const shown = (error: string | null, value: string) => (attempted || value.trim() !== '' ? error : null);
  const each = priceCents !== null && unitsCount !== null && unitsCount > 1 ? unitPriceCents({ packagePriceCents: priceCents, unitsPerPackage: unitsCount }) : null;

  const save = async () => {
    if (saving || pickingPhoto) return;
    if (!valid || priceCents === null || unitsCount === null) {
      setAttempted(true);
      setProblem('Revisa lo que está marcado en rojo.');
      return;
    }
    setSaving(true);
    const input: MaterialInput = {
      name,
      kind,
      recipeUnit: unit,
      packagePriceCents: priceCents,
      unitsPerPackage: unitsCount,
      seasonPriceCents: seasonCents,
      applyFactor,
      // Untouched text keeps the stored list as is, so an edit of another field never rewrites the synonyms (review N3).
      synonyms: synonyms === initialSynonyms && material ? material.synonyms : synonyms.split(','),
      notes,
      photoKey,
      active,
    };
    let result: Awaited<ReturnType<typeof saveMaterial>> | null;
    try {
      if (pendingPhoto && pendingPhoto.key === photoKey && api.session) {
        await keepImage(api.session.store, pendingPhoto.key, pendingPhoto.image);
        rememberImage(pendingPhoto.key, pendingPhoto.uri);
        setPendingPhoto(null);
      }
      result = await api.change((deps) => saveMaterial(deps, material?.id ?? null, input, base));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'No se pudo guardar.');
      return;
    } finally {
      setSaving(false);
    }
    if (!result) return;
    const notices = priceNotes(result.impact);
    const confirmation = notices.length > 0 ? 'Listo.' : `Se guardó “${name.trim()}”.`;
    if (result.duplicates.length > 0) notices.push('Ojo: ya había otro con ese nombre. Revisa si es el mismo.');
    onDone([confirmation, ...notices].join(' '));
  };

  const remove = async () => {
    if (!material) return;
    const result = await api.change((deps) => removeMaterial(deps, material.id));
    if (!result) return;
    if (result.status === 'in_use') setInUse(result.models);
    else onDone(`Se borró “${material.name}”.`);
  };

  const stopUsing = async () => {
    if (!material || saving) return;
    setSaving(true);
    const impact = await api.change((deps) => deactivateMaterial(deps, material.id));
    setSaving(false);
    if (impact) onDone([`“${material.name}” ya no aparece al armar ramos nuevos.`, ...priceNotes(impact)].join(' '));
  };

  return (
    <View style={styles.flex}>
      <BackBar label="Catálogo" onPress={() => onDone('')} />
      <Screen footer={<View style={styles.footer}><Button label={saving ? 'Guardando…' : 'Guardar'} onPress={() => void save()} disabled={saving || pickingPhoto} /></View>}>
        <View style={styles.gapXs}>
          <Photo uri={photoUri} fallback={{ material: kind }} height={172} />
          {photoRejected && (
            <Notice tone="warn">Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta.</Notice>
          )}
          {photoRejected || photoPanel ? (
            <View style={styles.photoOptions}>
              <Row>
                <Button compact variant="secondary" label={photoRejected ? 'Cambiar foto' : 'Tomar foto'} onPress={() => void choosePhoto('camera')} disabled={saving} />
                <Button compact variant="secondary" label="Elegir de tus fotos" onPress={() => void choosePhoto('library')} disabled={saving} />
                {photoKey && !photoRejected && (
                  <Button compact variant="quiet" label="Quitar la foto" onPress={() => {
                    photoSeq.current += 1;
                    setPickingPhoto(false);
                    setPendingPhoto(null);
                    setPhotoKey(null);
                    setPhotoPanel(false);
                    focus('photoButton');
                  }} />
                )}
              </Row>
              {photoPanel && !photoRejected && (
                <Button compact variant="quiet" label="Cerrar opciones de foto" style={styles.closeOptions} onPress={() => { setPhotoPanel(false); focus('photoButton'); }} />
              )}
            </View>
          ) : (
            <View style={styles.photoAction}>
              <Tap ref={control('photoButton')} instant disabled={saving} onPress={() => setPhotoPanel(true)}
                accessibilityLabel={photoUri ? 'Cambiar foto' : 'Tomar foto'} style={styles.quietTap}>
                <Text style={styles.quietTapText}>{photoUri ? 'Cambiar foto' : 'Tomar foto'}</Text>
              </Tap>
            </View>
          )}
          {photoNote !== '' && <Notice tone="warn">{photoNote}</Notice>}
        </View>
        <Title size="title">{material ? material.name : 'Nueva flor o insumo'}</Title>
        <Field label="Nombre" value={name} onChangeText={setName} placeholder="Por ejemplo, Rosa roja" error={shown(errors.name, name)} autoCapitalize="sentences" />
        <Chips label="¿Qué es?" options={MATERIAL_KINDS} value={kind} onChange={(value) => { setKind(value); if (value === 'adicional' && !material) setApplyFactor(false); if (value !== 'adicional' && !material) setApplyFactor(true); }} names={KIND_NAMES} />
        <Choice label="¿Cómo lo compras?" options={['pieza', 'paquete'] as const} value={byPackage} onChange={setByPackage} names={{ pieza: 'Por pieza', paquete: 'Por paquete' }} />
        <Field label={byPackage === 'paquete' ? 'Precio del paquete' : 'Precio de cada uno'} prefix="$" value={price} onChangeText={setPrice} keyboardType="decimal-pad" placeholder="250" error={shown(errors.price, price)} />
        {byPackage === 'paquete' && (
          <Field label="¿Cuántos trae el paquete?" value={units} onChangeText={setUnits} keyboardType="number-pad" error={shown(errors.units, units)} hint="Si varía, como el follaje, pon el número habitual; en la receta puedes usar medio paquete." />
        )}
        <Chips label="En la receta se cuenta por" options={RECIPE_UNITS} value={unit} onChange={setUnit} names={Object.fromEntries(RECIPE_UNITS.map((entry) => [entry, unitWord(entry, 2)])) as Record<Unit, string>} />
        {each !== null && <Tag tone="blue">{`Cada ${unit} sale en ${formatMoney(each)}`}</Tag>}
        <Field label="Precio de temporada (opcional)" prefix="$" value={season} onChangeText={setSeason} keyboardType="decimal-pad" error={shown(errors.season, season)} hint="Para fechas como el 14 de febrero o el 10 de mayo." />
        <Card>
          <Toggle label="Se cobra con ganancia" value={applyFactor} onChange={setApplyFactor} hint={applyFactor ? 'Su costo se multiplica como el resto del ramo.' : 'Se suma a su precio, sin ganancia: como un peluche o una tarjeta.'} />
        </Card>
        <Field label="También le dicen (opcional)" value={synonyms} onChangeText={setSynonyms} autoCapitalize="none" placeholder="rosa roja, rosa" hint="Sepáralos con comas; sirven para encontrarlo rápido." />
        <Field label="Nota (opcional)" value={notes} onChangeText={setNotes} multiline />
        {material && <Toggle label="Disponible para ramos nuevos" value={active} onChange={setActiveState} hint="Apágalo si ya no lo compras; los ramos que lo llevan no cambian." />}
        {problem !== '' && <Notice tone="error">{problem}</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        {inUse && (
          <Card>
            <Body>No se puede borrar porque lo llevan estos ramos: {inUse.join(', ')}.</Body>
            <Button variant="secondary" label="Que ya no aparezca en ramos nuevos" onPress={() => void stopUsing()} disabled={saving} />
          </Card>
        )}
        {material && !confirmDelete && !inUse && <Button variant="danger" label="Borrar" onPress={() => setConfirmDelete(true)} accessibilityLabel={`Borrar ${material.name}`} />}
        {material && confirmDelete && !inUse && (
          <Card>
            <Text style={type.body}>¿Borrar «{material.name}»?</Text>
            <Row>
              <Button compact variant="danger" label="Sí, borrar" onPress={() => void remove()} />
              <Button compact variant="quiet" label="No" onPress={() => setConfirmDelete(false)} />
            </Row>
          </Card>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
  gapXs: { gap: space.xs },
  photoOptions: { gap: space.xs },
  photoAction: { alignItems: 'flex-end' },
  closeOptions: { alignSelf: 'flex-start', paddingHorizontal: 0 },
  quietTap: { minHeight: TARGET, justifyContent: 'center', paddingHorizontal: space.xs },
  quietTapText: { ...type.button, fontSize: 15, color: color.blue },
});
