import * as Crypto from 'expo-crypto';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type Ref } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { LIST_MAX_ITEMS } from '../../../shared/src/domain/dictionary';
import { searchMaterials, type Material, type Model, type RecipeLine, type Variant } from '../../../shared/src/domain/catalog';
import { Rational } from '../../../shared/src/domain/rational';
import { formatMoney, parseMultiplier, parseQuantity } from '../catalog/format';
import { base64Bytes, IMAGE_MAX_BYTES, keepImage, newImageKey, toDataUri, type StoredImage } from '../catalog/images';
import {
  modelCost, modelInputOf, removeModel, saveModel, setActive,
  type MaterialRecord, type ModelInput, type ModelRecord,
} from '../catalog/repository';
type Factor = Parameters<typeof modelCost>[2][number];
import { takePhoto } from '../platform/photo';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor, Icon } from './art';
import {
  BackBar, Body, Button, ConfirmWindow, displayTitle, EditableUnderline, editableInputLine, Notice, PhotoPicker, RecipeAddRow, RecipeRow, Row, Screen, SearchBox, Stepper, Tap, TextAction, Toggle,
  scalableSize, useBack, styles as kit,
} from './kit';
import { KIND_GROUPS, baseFactor, priceLine, referenceName, unitWord } from './labels';
import { color, fontAssets, space, TARGET, textInputTarget, type } from './theme';
import { TITLE_MAX_SCALE } from './textScale';
import { rememberImage, useImageSource } from './useImage';

const MAX_ALTERNATIVES = 10;
const MAX_SIZES = 10;
const VISIBLE_LINES_COLLAPSED = 3;
// «Agregar otro tamaño» (P-33, #351): the usual names with a starting multiplier, editable after.
const SIZE_PRESETS = [
  { label: 'Chico', multiplier: '0.75' },
  { label: 'Mediano', multiplier: '1.25' },
  { label: 'Grande', multiplier: '1.5' },
] as const;
// The recipe's own size (#359, P-38): one of three words, or none («Normal»). Tapping the chosen word again clears it.
const RECIPE_SIZE_NAMES = ['Chico', 'Mediano', 'Grande'] as const;

interface LineDraft {
  key: string;
  materialId: string;
  measure: 'unidad' | 'paquete';
  qty: string;
  alternatives: string[];
  note: string;
}

interface SizeDraft {
  id: string;
  label: string;
  multiplier: string;
}

type ActivePanel =
  | null
  | 'name'
  | 'photo'
  | 'add'
  | { kind: 'line'; key: string; pickingAlt?: boolean };

export type BouquetCostValidation =
  | { ok: true }
  | { ok: false; target: 'base'; reason: 'missing' | 'overflow' }
  | { ok: false; target: 'size'; sizeId: string; sizeLabel: string; reason: 'missing' | 'overflow' };

let counter = 0;
const draftKey = () => `l${Date.now().toString(36)}${(counter++).toString(36)}`;

export function normalizedModelBase(model: ModelRecord): ModelInput {
  const input = modelInputOf(model);
  return {
    ...input,
    recipe: input.recipe.map((line) => ({
      ...line,
      qty: parseQuantity(line.qty) ?? line.qty,
      alternatives: [...line.alternatives],
      note: line.note ?? '',
    })),
    variants: input.variants.map((variant) => ({
      ...variant,
      multiplier: parseMultiplier(variant.multiplier) ?? variant.multiplier,
    })),
  };
}

export function convertMeasureQty(
  qty: string,
  from: 'unidad' | 'paquete',
  to: 'unidad' | 'paquete',
  unitsPerPackage: number,
): string | null {
  if (from === to) return qty;
  const clean = parseQuantity(qty);
  if (!clean) return null;
  if (unitsPerPackage <= 1) return from === 'paquete' ? clean : null;
  const ratio = Rational.of(unitsPerPackage);
  const current = Rational.fromDecimal(clean);
  const converted = to === 'unidad' ? current.mul(ratio) : current.div(ratio);
  const candidate = parseQuantity(converted.toFixed(3));
  if (!candidate) return null;
  return Rational.fromDecimal(candidate).compare(converted) === 0 ? candidate : null;
}

export function validateBouquetCosts(model: Model, materials: Material[], factors: Factor[]): BouquetCostValidation {
  const base = modelCost(model, materials, factors, null);
  if (!base.ok) return { ok: false, target: 'base', reason: 'missingMaterialId' in base ? 'missing' : 'overflow' };
  for (const variant of model.variants) {
    const res = modelCost(model, materials, factors, variant.id);
    if (!res.ok) {
      return {
        ok: false,
        target: 'size',
        sizeId: variant.id,
        sizeLabel: variant.label,
        reason: 'missingMaterialId' in res ? 'missing' : 'overflow',
      };
    }
  }
  return { ok: true };
}

export function bouquetPriceForSize(
  model: Model, materials: Material[], factors: Factor[], mainFactorId: string | undefined, variantId: string | null,
): number | null {
  const result = modelCost(model, materials, factors, variantId);
  if (!result.ok) return null;
  const reference = mainFactorId
    ? result.totals.references.find((entry) => entry.factorId === mainFactorId)
    : result.totals.references[0];
  return reference?.priceCents ?? null;
}

function linesFromInput(recipe: RecipeLine[]): LineDraft[] {
  return recipe.map((line) => ({
    key: draftKey(),
    materialId: line.materialId,
    measure: line.measure,
    qty: line.qty,
    alternatives: [...line.alternatives],
    note: line.note ?? '',
  }));
}

function inputSnapshot(input: ModelInput): string {
  return JSON.stringify({
    name: input.name,
    description: input.description,
    photoKey: input.photoKey ?? null,
    active: input.active,
    sizes: input.variants.map((variant) => ({ id: variant.id, label: variant.label, multiplier: variant.multiplier })),
    sizeName: input.sizeName ?? null,
    lines: input.recipe.map((line) => [line.materialId, line.measure, line.qty, line.alternatives, line.note ?? '']),
  });
}

function MaterialSearchInline({
  materials, excludeIds, onPick, onClose, emptyText,
}: {
  materials: MaterialRecord[];
  excludeIds?: ReadonlySet<string>;
  onPick: (material: MaterialRecord) => void;
  onClose: () => void;
  emptyText: string;
}) {
  const [query, setQuery] = useState('');
  const pool = materials.filter((material) => material.active && !excludeIds?.has(material.id));
  const matches = searchMaterials(pool, query);
  const ids = new Set(matches.map((material) => material.id));
  const grouped = KIND_GROUPS.flatMap((group) =>
    pool.filter((material) => ids.has(material.id) && (group.kinds as string[]).includes(material.kind)));
  return (
    <View style={styles.search}>
      <SearchBox autoFocus focusFrame value={query} onChangeText={setQuery} placeholder="Buscar flor o insumo" />
      {grouped.length === 0 ? (
        <Body muted>{emptyText}</Body>
      ) : (
        grouped.map((material) => (
          <Tap key={material.id} wide instant onPress={() => onPick(material)} style={[styles.optionRow, kit.recipeLineBorder]}>
            <Text style={[styles.optionName, styles.flex]}>{material.name}</Text>
            <Text style={type.small}>{priceLine(material)}</Text>
          </Tap>
        ))
      )}
      <Button compact variant="quiet" label="Cerrar búsqueda" onPress={onClose} />
    </View>
  );
}

export function RamoScreen({ api, model, initialName = '', onDone, onQuote, onGuardChange }: {
  api: SessionApi;
  model: ModelRecord | null;
  /** P-54: «+ Crear «…»» de la búsqueda de Catálogo abre el ramo nuevo con ese nombre ya escrito. */
  initialName?: string;
  onDone: (notice: string) => void;
  onQuote: (model: ModelRecord) => void;
  onGuardChange?: (guard: null | ((onLeave?: () => void) => boolean)) => void;
}) {
  const catalog = api.catalog;
  const liveModel = useMemo(
    () => (model ? catalog?.models.find((entry) => entry.id === model.id) ?? null : null),
    [catalog, model],
  );
  const initialBase = useMemo(() => (model ? normalizedModelBase(liveModel ?? model) : undefined), [model, liveModel]);
  const [base, setBase] = useState<ModelInput | undefined>(initialBase);
  const [name, setName] = useState(initialBase?.name ?? initialName);
  const [description, setDescription] = useState(initialBase?.description ?? '');
  const [active, setActiveState] = useState(initialBase?.active ?? true);
  const [photoKey, setPhotoKey] = useState<string | null>(initialBase?.photoKey ?? null);
  const [lines, setLines] = useState<LineDraft[]>(() => linesFromInput(initialBase?.recipe ?? []));
  const [sizes, setSizes] = useState<SizeDraft[]>(() => (initialBase?.variants ?? []).map((variant) => ({ ...variant })));
  const [sizeName, setSizeName] = useState<string | null>(initialBase?.sizeName ?? null);
  const [initial, setInitial] = useState(() => (initialBase ? inputSnapshot(initialBase) : ''));

  const [panel, setPanel] = useState<ActivePanel>(() => (model ? null : 'name'));
  const [showAllLines, setShowAllLines] = useState(false);
  const [problem, setProblem] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const [pickingPhoto, setPickingPhoto] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{ key: string; image: StoredImage; uri: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sizeChoices, setSizeChoices] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const writing = useRef(false);
  const photoSeq = useRef(0);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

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
    if (Platform.OS === 'android' && focusRequest.target === 'add') {
      // Let Android move input focus away from the removed search field first.
      const frame = requestAnimationFrame(() => {
        if (controls.get('add') === node) AccessibilityInfo.sendAccessibilityEvent(node, 'focus');
      });
      return () => cancelAnimationFrame(frame);
    }
    node.focus();
    if (Platform.OS !== 'web') {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [controls, focusRequest]);

  const { uri: storedPhotoUri, pending: storedPhotoPending } = useImageSource(api, photoKey);
  const photoUri = pendingPhoto && pendingPhoto.key === photoKey ? pendingPhoto.uri : storedPhotoUri;

  const materials = useMemo(() => catalog?.materials ?? [], [catalog]);
  const byId = useMemo(() => new Map(materials.map((material) => [material.id, material])), [materials]);
  const factors = catalog?.factors ?? [];

  const parsedLines = lines.map((line) => ({ line, qty: parseQuantity(line.qty) }));
  const parsedSizes = sizes.map((size) => ({ size, multiplier: parseMultiplier(size.multiplier) }));
  const linesValid = lines.length > 0 && parsedLines.every((entry) => entry.qty !== null);
  const sizesValid = parsedSizes.every((entry) => entry.multiplier !== null && entry.size.label.trim() !== '');
  const recipe: RecipeLine[] = parsedLines.map(({ line, qty }) => ({
    materialId: line.materialId, measure: line.measure, qty: qty ?? '0', alternatives: line.alternatives, note: line.note,
  }));
  const variantList: Variant[] = parsedSizes.map(({ size, multiplier }) => ({
    id: size.id, label: size.label, multiplier: multiplier ?? '0',
  }));
  const mainFactor = baseFactor(factors);
  const previewModel: Model = { id: model?.id ?? 'nuevo', name, recipe, variants: variantList, active };
  const basePreview = linesValid ? modelCost(previewModel, materials, factors, null) : null;
  const basePriceCents = basePreview?.ok
    ? (mainFactor ? basePreview.totals.references.find((entry) => entry.factorId === mainFactor.id)?.priceCents : basePreview.totals.references[0]?.priceCents) ?? null
    : null;

  const [bouquetId] = useState(() => model?.id ?? Crypto.randomUUID());
  const look = bouquetFor(bouquetId);
  const snapshot = JSON.stringify({
    name, description, photoKey, active, sizes, sizeName,
    lines: lines.map((line) => [line.materialId, line.measure, line.qty, line.alternatives, line.note]),
  });
  // A new bouquet counts as changed only once something was written or chosen: blank, it leaves without asking.
  const [blank] = useState(snapshot);
  const dirty = model === null ? snapshot !== blank : snapshot !== initial;

  // Keep a clean bouquet synchronized if background sync updates it before the florist starts editing.
  useEffect(() => {
    if (!model || !liveModel || dirty) return;
    const nextBase = normalizedModelBase(liveModel);
    const nextSnap = inputSnapshot(nextBase);
    if (nextSnap === initial) return;
    setBase(nextBase);
    setName(nextBase.name);
    setDescription(nextBase.description);
    setActiveState(nextBase.active);
    setPhotoKey(nextBase.photoKey ?? null);
    setLines(linesFromInput(nextBase.recipe));
    setSizes(nextBase.variants.map((variant) => ({ ...variant })));
    setSizeName(nextBase.sizeName ?? null);
    setInitial(nextSnap);
  }, [model, liveModel, dirty, initial]);

  const guardRef = useRef({ dirty, panel, confirmDelete, leaving });
  guardRef.current = { dirty, panel, confirmDelete, leaving };

  const leaveTo = useRef<(() => void) | null>(null);
  const requestTabLeave = useCallback((onLeave?: () => void) => {
    if (writing.current) return false;
    if (!guardRef.current.dirty) return true;
    leaveTo.current = onLeave ?? null;
    setConfirmDelete(false);
    setPanel(null);
    setLeaving(true);
    return false;
  }, [focus]);

  useEffect(() => {
    onGuardChange?.(requestTabLeave);
    return () => onGuardChange?.(null);
  }, [onGuardChange, requestTabLeave]);

  const goBack = () => {
    if (writing.current) return;
    if (leaving) {
      setLeaving(false);
      focus('back');
      return;
    }
    if (confirmDelete || menuOpen) {
      setConfirmDelete(false);
      setMenuOpen(false);
      focus('menu');
      return;
    }
    // The name field of a new bouquet stays in view while it is empty, so closing it would change nothing visible:
    // «‹ Catálogo» goes on and leaves (or asks, if something was written).
    if (panel === 'name' && name.trim() === '') setPanel(null);
    else if (panel !== null) {
      const returnTarget = panel === 'add' ? 'add'
        : panel === 'photo' ? 'photoButton'
          : panel === 'name' ? 'nameButton'
            : typeof panel === 'object' ? `line:${panel.key}` : null;
      setPanel(null);
      if (returnTarget) focus(returnTarget);
      return;
    }
    if (dirty) {
      leaveTo.current = null;
      setLeaving(true);
      return;
    }
    onDone('');
  };
  useBack(goBack, api.phase === 'lista');

  const updateLine = (key: string, patch: Partial<LineDraft>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  if (!catalog) return null;

  const choosePhoto = async (source: 'camera' | 'library') => {
    if (writing.current) return;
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
      setPanel(null);
      focus('photoButton');
    } catch (error) {
      if (mounted.current && seq === photoSeq.current) {
        setPhotoNote(error instanceof Error ? error.message : 'No se pudo cargar la foto.');
      }
    } finally {
      if (mounted.current && seq === photoSeq.current) setPickingPhoto(false);
    }
  };

  // «Guardar y cotizar» (P-04, #245) saves exactly like «Guardar ramo» and then opens the quote of what was saved, so
  // quoting from the sheet never disappears while there are changes.
  const save = async (then: 'done' | 'quote' = 'done') => {
    if (writing.current || pickingPhoto) return;
    if (name.trim() === '') {
      setProblem('Escribe el nombre del ramo.');
      setPanel('name');
      focus('nameInput');
      return;
    }
    if (lines.length === 0) {
      setProblem('Agrega al menos una flor o insumo.');
      focus('add');
      return;
    }
    const invalidLineIndex = parsedLines.findIndex((entry) => entry.qty === null);
    if (invalidLineIndex !== -1) {
      if (invalidLineIndex >= VISIBLE_LINES_COLLAPSED) setShowAllLines(true);
      setProblem('Revisa las cantidades de la receta.');
      const badLine = parsedLines[invalidLineIndex];
      if (badLine) focus(`qty:${badLine.line.key}`);
      return;
    }
    const emptySize = sizes.find((entry) => entry.label.trim() === '');
    if (emptySize) {
      setProblem('Escribe el nombre de cada tamaño.');
      focus(`sizeName:${emptySize.id}`);
      return;
    }
    const invalidSize = parsedSizes.find((entry) => entry.multiplier === null);
    if (invalidSize) {
      setProblem('Revisa cuántas veces cambia cada tamaño.');
      focus(`sizeMult:${invalidSize.size.id}`);
      return;
    }
    const costCheck = validateBouquetCosts(previewModel, materials, factors);
    if (!costCheck.ok) {
      if (costCheck.target === 'base') {
        if (costCheck.reason === 'missing') {
          const missingIndex = lines.findIndex((entry) => !byId.has(entry.materialId));
          if (missingIndex >= VISIBLE_LINES_COLLAPSED) setShowAllLines(true);
          setProblem('Una flor o insumo de la receta ya no está en tu catálogo: cámbialo abajo.');
          const missingLine = missingIndex !== -1 ? lines[missingIndex] : undefined;
          if (missingLine) focus(`line:${missingLine.key}`);
        } else {
          setProblem('El importe del ramo supera el límite permitido. Revisa las cantidades.');
          if (lines[0]) focus(`qty:${lines[0].key}`);
        }
      } else {
        const sizeName = costCheck.sizeLabel.trim() || 'ese tamaño';
        setProblem(`El importe de «${sizeName}» supera el límite permitido. Ajusta cuántas veces cambia.`);
        focus(`sizeMult:${costCheck.sizeId}`);
      }
      return;
    }

    setProblem('');
    writing.current = true;
    setSaving(true);
    try {
      if (pendingPhoto && pendingPhoto.key === photoKey && api.session) {
        await keepImage(api.session.store, pendingPhoto.key, pendingPhoto.image);
        rememberImage(pendingPhoto.key, pendingPhoto.uri);
        setPendingPhoto(null);
      }
      const result = await api.change((deps) =>
        saveModel(model ? deps : { ...deps, newId: () => bouquetId }, model?.id ?? null, { name, description, photoKey, recipe, variants: variantList, sizeName, active }, base),
      );
      if (!result) return;
      onDone(result.duplicates.length > 0 ? `Se guardó «${name.trim()}». Ojo: ya había otro ramo con ese nombre.` : `Se guardó «${name.trim()}».`);
      // The quote starts from the bouquet as it was stored, not from the form (review Minor 3).
      if (then === 'quote' && result.model.active) onQuote(result.model);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'No se pudo guardar el ramo.');
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const startQuote = () => {
    if (writing.current || saving || pickingPhoto) return;
    if (!liveModel) {
      setProblem('Este ramo ya no está en tu catálogo.');
      return;
    }
    if (!liveModel.active) {
      setProblem('Este ramo dejó de ofrecerse al cotizar.');
      return;
    }
    const costCheck = validateBouquetCosts(liveModel, materials, factors);
    if (!costCheck.ok) {
      if (costCheck.reason === 'missing') {
        setProblem('Una flor o insumo de la receta ya no está en tu catálogo: cámbialo abajo.');
      } else {
        setProblem('El importe del ramo supera el límite permitido. Revisa sus cantidades.');
      }
      return;
    }
    onQuote(liveModel);
  };

  const remove = async () => {
    if (!model || writing.current) return;
    writing.current = true;
    setSaving(true);
    try {
      const ok = await api.change((deps) => removeModel(deps, model.id).then(() => true));
      if (ok) onDone(`Se borró «${model.name}».`);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const toggleOffer = async () => {
    if (!model || writing.current) return;
    if (dirty) {
      setActiveState((current) => !current);
      setConfirmDelete(false);
      focus('menu');
      return;
    }
    writing.current = true;
    setSaving(true);
    try {
      const ok = await api.change((deps) => setActive(deps, 'model', model.id, !model.active).then(() => true));
      if (ok) onDone(model.active ? `«${model.name}» ya no se ofrece al cotizar.` : `«${model.name}» se ofrece otra vez.`);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const photoRejected = Boolean(photoKey && !(pendingPhoto && pendingPhoto.key === photoKey) && api.rejectedPhotoKeys?.has(photoKey));
  const longRecipe = lines.length > VISIBLE_LINES_COLLAPSED;
  const linePanelKey = typeof panel === 'object' && panel?.kind === 'line' ? panel.key : null;
  const visibleLines = longRecipe && !showAllLines ? lines.slice(0, VISIBLE_LINES_COLLAPSED) : lines;
  const canQuoteClean = Boolean(liveModel?.active && !dirty);
  // P-33 (#351): «Cotizar a partir de este ramo» is the outline at the foot; with changes it saves first. A bouquet that
  // is not offered has nothing to quote, and the line under its price says so.
  const showQuote = canQuoteClean || (active && dirty);
  const extraSizeLabels = new Set(sizes.map((size) => size.label.trim().toLowerCase()));
  const usedSizeLabels = new Set([...extraSizeLabels, ...(sizeName ? [sizeName.toLowerCase()] : [])]);
  const addSize = (label: string, multiplier: string) => {
    const newId = `v${draftKey()}`;
    setSizes((current) => [...current, { id: newId, label, multiplier }]);
    setSizeChoices(false);
    focus(label === '' ? `sizeName:${newId}` : `sizeMult:${newId}`);
  };
  const footer = dirty ? (
    <View style={styles.footer}>
      {active ? (
        <>
          <TextAction label={saving ? 'Guardando…' : 'Guardar ramo'} disabled={saving || pickingPhoto} onPress={() => void save()} />
          <Button variant="outline" compact label="Guardar y cotizar" accessibilityLabel="Guardar y cotizar a partir de este ramo"
            disabled={saving || pickingPhoto} onPress={() => void save('quote')} style={styles.footerQuote} />
        </>
      ) : (
        <Button variant="quiet" label={saving ? 'Guardando…' : 'Guardar ramo'} onPress={() => void save()} disabled={saving || pickingPhoto} />
      )}
    </View>
  ) : showQuote ? (
    <View style={styles.footerWide}>
      <Button variant="outline" label="Cotizar a partir de este ramo" disabled={saving || pickingPhoto} onPress={startQuote} />
    </View>
  ) : undefined;

  return (
    <View style={styles.flex}>
      <BackBar label="Catálogo" onPress={goBack} controlRef={control('back')} right={model ? (
        <Tap ref={control('menu')} instant disabled={saving} accessibilityLabel="Ofrecer o borrar el ramo" expanded={menuOpen || confirmDelete}
          onPress={() => { setConfirmDelete(false); setMenuOpen(true); }} style={styles.menuTap}>
          <Icon name="menu" size={22} />
        </Tap>
      ) : undefined} />
      {model && (
        <ConfirmWindow open={menuOpen} anchor={() => controls.get('menu') as View | undefined} label="Ofrecer o borrar el ramo" disabled={saving}
          raised={<View style={styles.menuTap}><Icon name="menu" size={22} /></View>}
          choices={[
            { label: active ? 'Dejar de ofrecerlo en Cotizar' : 'Ofrecerlo otra vez en Cotizar', onPress: () => void toggleOffer() },
            // The ⋮ takes the focus back first, so the delete window grows from it and returns the focus to it (#201).
            { label: 'Borrar ramo', danger: true, onPress: () => requestAnimationFrame(() => setConfirmDelete(true)) },
          ]}
          onClose={() => { setMenuOpen(false); focus('menu'); }} />
      )}
      {model && (
        <ConfirmWindow open={confirmDelete} anchor={() => controls.get('menu') as View | undefined}
          label={`¿Borrar «${model.name}»?`} disabled={saving}
          raised={<View style={styles.menuTap}><Icon name="menu" size={22} /></View>}
          choices={[
            { label: `Sí, borrar «${model.name}»`, danger: true, onPress: () => void remove() },
            { label: active ? 'Dejar de ofrecerlo' : 'Ofrecerlo otra vez', onPress: () => void toggleOffer() },
          ]}
          onClose={() => { setConfirmDelete(false); focus('menu'); }} />
      )}
      <ConfirmWindow open={leaving} anchor={() => controls.get('back') as View | undefined} label="¿Salir sin guardar los cambios?"
        raised={<View style={kit.backTap}><Icon name="back" size={22} /><Text style={type.strong}>Catálogo</Text></View>}
        choices={[
          {
            label: 'Descartar cambios', danger: true, onPress: () => {
              const target = leaveTo.current;
              leaveTo.current = null;
              onDone('');
              target?.();
            },
          },
          { label: 'Seguir editando', onPress: () => { leaveTo.current = null; } },
        ]}
        onClose={() => { setLeaving(false); focus('back'); }} />
      <Screen
        contentStyle={styles.content}
        footer={footer}
      >
        <View style={styles.gapXs}>
          <PhotoPicker
            ref={control('photoButton')}
            uri={photoUri}
            pending={!photoUri && storedPhotoPending}
            fallback={look}
            height={172}
            open={panel === 'photo'}
            hasPhoto={Boolean(photoKey)}
            rejected={photoRejected}
            disabled={saving}
            onOpen={() => setPanel('photo')}
            onClose={() => { setPanel(null); focus('photoButton'); }}
            onTake={() => void choosePhoto('camera')}
            onPick={() => void choosePhoto('library')}
            onRemove={() => {
              photoSeq.current += 1;
              setPickingPhoto(false);
              setPendingPhoto(null);
              setPhotoKey(null);
              setPanel(null);
              focus('photoButton');
            }}
          />
          {photoRejected && (
            <Notice tone="warn">Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta.</Notice>
          )}
          {photoNote !== '' && <Notice tone="warn">{photoNote}</Notice>}
        </View>

        <View style={styles.titleRow}>
          <View style={styles.nameColumn}>
            {panel === 'name' || name.trim() === '' ? (
              <View style={styles.nameRow}>
                <TextInput
                  ref={control('nameInput')}
                  maxFontSizeMultiplier={TITLE_MAX_SCALE}
                  autoFocus={panel === 'name'}
                  accessibilityLabel="Nombre del ramo"
                  value={name}
                  editable={!saving}
                  onChangeText={setName}
                  placeholder="Nombre del ramo"
                  placeholderTextColor={color.muted}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (name.trim() !== '') {
                      setPanel(null);
                      focus('nameButton');
                    }
                  }}
                  style={styles.nameInput}
                />
                <Icon name="pencil" size={14} />
              </View>
            ) : (
              <Tap ref={control('nameButton')} instant disabled={saving} accessibilityLabel={`Nombre del ramo, ${name}`}
                onPress={() => setPanel('name')} style={styles.nameRow}>
                <EditableUnderline maxFontSizeMultiplier={TITLE_MAX_SCALE} style={styles.nameText}>{name}</EditableUnderline>
              </Tap>
            )}
          </View>
          <View style={styles.priceRow}>
            <Text
              accessibilityLabel={basePriceCents !== null ? `Precio de venta base, ${formatMoney(basePriceCents)}` : 'Sin precio calculado'}
              maxFontSizeMultiplier={TITLE_MAX_SCALE}
              style={styles.titlePrice}
            >
              {basePriceCents !== null ? formatMoney(basePriceCents) : '—'}
            </Text>
            {basePreview?.ok && <Text style={styles.cost}>{`te cuesta ${formatMoney(basePreview.totals.costCents)}`}</Text>}
          </View>
          {model && !active && <Text style={type.small}>No aparece en Cotizar. Lo ofreces otra vez desde ⋮.</Text>}
        </View>

        {model !== null && !liveModel && (
          <Notice tone="warn">Este ramo ya no está en tu catálogo.</Notice>
        )}

        {basePreview && !basePreview.ok && (
          <Notice tone="error">
            {'missingMaterialId' in basePreview
              ? 'Una flor o insumo de la receta ya no está en tu catálogo: cámbialo abajo.'
              : 'El importe del ramo supera el límite permitido. Revisa las cantidades.'}
          </Notice>
        )}

        <View style={styles.recipe}>
          {visibleLines.map((line, index) => {
            const material = byId.get(line.materialId);
            const qty = Number(line.qty);
            const unit = line.measure === 'paquete' ? unitWord('paquete', qty) : unitWord(material?.recipeUnit ?? 'pieza', qty);
            const label = material ? material.name : 'Ya no está en tu catálogo';
            const lineOpen = linePanelKey === line.key;
            const pickingAlt = typeof panel === 'object' && panel?.kind === 'line' && panel.key === line.key && Boolean(panel.pickingAlt);
            const excludeAlt = new Set([line.materialId, ...line.alternatives]);
            return (
              <RecipeRow
                key={line.key}
                inline
                first={index === 0}
                name={label}
                detail={material ? priceLine(material) : 'Toca el nombre para cambiarlo'}
                note={line.alternatives.length > 0 ? `Opciones: ${line.alternatives.map((id) => byId.get(id)?.name ?? 'otro').join(', ')}` : line.note || null}
                action={{
                  label: 'Cambiar',
                  accessibilityLabel: `Editar o cambiar ${label}`,
                  expanded: lineOpen,
                  disabled: saving,
                  controlRef: control(`line:${line.key}`),
                  onPress: () => setPanel((current) => (typeof current === 'object' && current?.kind === 'line' && current.key === line.key ? null : { kind: 'line', key: line.key })),
                }}
                stepper={<Stepper
                  disabled={saving}
                  value={line.qty}
                  onChange={(value) => updateLine(line.key, { qty: value })}
                  step={line.measure === 'paquete' ? 0.5 : 1}
                  unit={unit}
                  name={label}
                  inputRef={control(`qty:${line.key}`) as Ref<TextInput>}
                  invalid={parseQuantity(line.qty) === null}
                />}
                below={lineOpen && (
                  <View style={styles.linePanel}>
                    <MaterialSearchInline
                      materials={materials}
                      excludeIds={new Set([line.materialId])}
                      emptyText="No hay otras flores o insumos activos."
                      onPick={(picked) => {
                        const nextMeasure: 'unidad' | 'paquete' = picked.unitsPerPackage > 1 ? line.measure : 'unidad';
                        updateLine(line.key, {
                          materialId: picked.id,
                          measure: nextMeasure,
                          alternatives: line.alternatives.filter((id) => id !== picked.id),
                        });
                        setPanel(null);
                        focus(`line:${line.key}`);
                      }}
                      onClose={() => { setPanel(null); focus(`line:${line.key}`); }}
                    />
                    {material && material.unitsPerPackage > 1 && (
                      <View accessibilityRole="radiogroup" accessibilityLabel="Unidad de la línea" style={styles.unitGroup}>
                        {(['unidad', 'paquete'] as const).map((option) => (
                          <Tap key={option} wide instant accessibilityRole="radio" checked={line.measure === option}
                            style={[styles.optionRow, kit.recipeLineBorder]}
                            onPress={() => {
                              if (line.measure === option) return;
                              const nextQty = convertMeasureQty(line.qty, line.measure, option, material.unitsPerPackage);
                              updateLine(line.key, { measure: option, qty: nextQty ?? '' });
                              if (nextQty === null) {
                                setProblem('Escribe la cantidad exacta en la nueva unidad.');
                                focus(`qty:${line.key}`);
                              }
                            }}>
                            <Text style={line.measure === option ? type.strong : type.body}>
                              {option === 'paquete' ? 'Por paquete' : `Por ${unitWord(material.recipeUnit, 1)}`}
                            </Text>
                            {line.measure === option && <Icon name="check" size={16} />}
                          </Tap>
                        ))}
                      </View>
                    )}
                    <TextInput
                      accessibilityLabel={`Nota para ${label}`}
                      value={line.note}
                      editable={!saving}
                      onChangeText={(note) => updateLine(line.key, { note })}
                      placeholder="Nota (opcional)"
                      placeholderTextColor={color.muted}
                      style={styles.inlineNote}
                    />
                    {line.alternatives.length < MAX_ALTERNATIVES && (
                      pickingAlt ? (
                        <MaterialSearchInline
                          materials={materials}
                          excludeIds={excludeAlt}
                          emptyText="No quedan opciones distintas para agregar."
                          onPick={(picked) => {
                            updateLine(line.key, { alternatives: [...line.alternatives, picked.id] });
                            setPanel({ kind: 'line', key: line.key, pickingAlt: false });
                            focus(`line:${line.key}`);
                          }}
                          onClose={() => { setPanel({ kind: 'line', key: line.key, pickingAlt: false }); focus(`line:${line.key}`); }}
                        />
                      ) : (
                        <Button compact variant="quiet" label="Agregar opción de cambio"
                          onPress={() => setPanel({ kind: 'line', key: line.key, pickingAlt: true })} />
                      )
                    )}
                    <Row>
                      {line.alternatives.length > 0 && (
                        <Button compact variant="quiet" label="Quitar opciones" onPress={() => updateLine(line.key, { alternatives: [] })} />
                      )}
                      <TextAction label="Quitar" tone="danger" accessibilityLabel={`Quitar ${label} del ramo`}
                        onPress={() => {
                          setLines((current) => current.filter((entry) => entry.key !== line.key));
                          setPanel(null);
                          focus('add');
                        }} />
                    </Row>
                  </View>
                )}
              />
            );
          })}
          {longRecipe && (
            <Tap wide instant expanded={showAllLines} style={[styles.more, kit.recipeLineBorder]}
              onPress={() => {
                if (showAllLines && linePanelKey && lines.findIndex((item) => item.key === linePanelKey) >= VISIBLE_LINES_COLLAPSED) setPanel(null);
                setShowAllLines((open) => !open);
              }}>
              <Text style={styles.actionText}>{showAllLines ? 'Ver menos' : `Ver ${lines.length - VISIBLE_LINES_COLLAPSED} más`}</Text>
              <View style={{ transform: [{ rotate: showAllLines ? '-90deg' : '90deg' }] }}>
                <Icon name="chevron" size={16} tint={color.muted} />
              </View>
            </Tap>
          )}
        </View>

        <View style={styles.addBlock}>
          {panel === 'add' ? (
            <View style={styles.linePanel}>
              <MaterialSearchInline
                materials={materials}
                emptyText={materials.length === 0 ? 'Primero agrega flores e insumos en tu catálogo.' : 'No encontré esa flor o insumo.'}
                onPick={(material) => {
                  const key = draftKey();
                  const measure = material.unitsPerPackage > 1 && (material.kind === 'follaje' || material.kind === 'surtido') ? 'paquete' : 'unidad';
                  setLines((current) => [...current, {
                    key, materialId: material.id, measure, qty: measure === 'paquete' ? '0.5' : '1',
                    alternatives: [], note: '',
                  }]);
                  if (lines.length >= VISIBLE_LINES_COLLAPSED) setShowAllLines(true);
                  setPanel(null);
                  focus(`qty:${key}`);
                }}
                onClose={() => { setPanel(null); focus('add'); }}
              />
            </View>
          ) : lines.length < LIST_MAX_ITEMS && (
            <RecipeAddRow inline controlRef={control('add')} label="Agregar flor o insumo" disabled={saving} onPress={() => setPanel('add')} />
          )}
        </View>

        <View style={styles.sizes}>
          <View style={styles.recipeSize}>
            <Text style={type.small}>Tamaño de la receta</Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="Tamaño de la receta" style={styles.recipeSizeChoices}>
              {RECIPE_SIZE_NAMES.map((word) => {
                const chosen = sizeName === word;
                // A word another size already uses stays off: two sizes with one name would read as one.
                const taken = !chosen && extraSizeLabels.has(word.toLowerCase());
                return (
                  <Tap key={word} instant accessibilityRole="radio" checked={chosen} disabled={saving || taken}
                    accessibilityLabel={taken ? `${word}, ya es otro tamaño` : word}
                    onPress={() => setSizeName(chosen ? null : word)}
                    style={[styles.recipeSizeChoice, chosen && styles.recipeSizeChosen, taken && styles.recipeSizeTaken]}>
                    {chosen && <Icon name="check" size={16} />}
                    <Text style={chosen ? styles.recipeSizeChosenText : type.body}>{word}</Text>
                  </Tap>
                );
              })}
            </View>
          </View>
          {sizes.length > 0 && (
            <View style={[styles.sizeRow, kit.recipeLineBorder]}>
              <View style={styles.sizeLeft}>
                <Text style={styles.sizeLabel}>{sizeName ?? 'Normal'}</Text>
                <Text style={type.small}>la receta</Text>
              </View>
              <Text style={styles.sizePrice}>{basePriceCents !== null ? formatMoney(basePriceCents) : '—'}</Text>
            </View>
          )}
          {sizes.map((size, index) => {
            const mult = parseMultiplier(size.multiplier);
            const sizeResult = linesValid && mult !== null
              ? modelCost({
                id: model?.id ?? 'nuevo', name, recipe,
                variants: [{ id: size.id, label: size.label.trim() || 'Tamaño', multiplier: mult }],
                active,
              }, materials, factors, size.id)
              : null;
            const sizeOverflow = Boolean(sizeResult && !sizeResult.ok && 'overflow' in sizeResult);
            const sizePrice = sizeResult?.ok
              ? (mainFactor ? sizeResult.totals.references.find((entry) => entry.factorId === mainFactor.id)?.priceCents : sizeResult.totals.references[0]?.priceCents) ?? null
              : null;
            return (
              <View key={size.id} style={[styles.sizeRow, kit.recipeLineBorder]}>
                <View style={styles.sizeLeft}>
                  <TextInput
                    ref={control(`sizeName:${size.id}`)}
                    accessibilityLabel={`Nombre del tamaño ${index + 1}`}
                    value={size.label}
                    editable={!saving}
                    placeholder="Grande"
                    placeholderTextColor={color.muted}
                    onChangeText={(label) => setSizes((current) => current.map((entry) => (entry.id === size.id ? { ...entry, label } : entry)))}
                    style={[styles.sizeInput, styles.sizeNameInput, size.label.trim() === '' && problem !== '' && styles.invalidInput]}
                  />
                  <Text style={type.small}>×</Text>
                  <TextInput
                    ref={control(`sizeMult:${size.id}`)}
                    accessibilityLabel={`Veces que cambia ${size.label || `tamaño ${index + 1}`}`}
                    value={size.multiplier}
                    editable={!saving}
                    keyboardType="decimal-pad"
                    inputMode="decimal"
                    onChangeText={(multiplier) => setSizes((current) => current.map((entry) => (entry.id === size.id ? { ...entry, multiplier } : entry)))}
                    style={[styles.sizeInput, styles.sizeMultInput, (mult === null || sizeOverflow) && styles.invalidInput]}
                  />
                </View>
                <View style={styles.sizeRight}>
                  <Text style={styles.sizePrice}>{sizePrice !== null ? formatMoney(sizePrice) : '—'}</Text>
                  <Tap instant disabled={saving} accessibilityLabel={`Quitar tamaño ${size.label || index + 1}`}
                    onPress={() => {
                      setSizes((current) => current.filter((entry) => entry.id !== size.id));
                      focus('addSize');
                    }} style={styles.removeSizeTap}>
                    <Text style={styles.removeSizeText}>Quitar</Text>
                  </Tap>
                </View>
              </View>
            );
          })}
          {sizes.length < MAX_SIZES && (sizeChoices ? (
            <View accessibilityRole="radiogroup" accessibilityLabel="Otro tamaño" style={styles.sizeChoices}>
              {SIZE_PRESETS.filter((preset) => !usedSizeLabels.has(preset.label.toLowerCase())).map((preset) => (
                <Tap key={preset.label} instant disabled={saving} accessibilityLabel={`${preset.label}, por ${preset.multiplier}`}
                  onPress={() => addSize(preset.label, preset.multiplier)} style={styles.sizeChoice}>
                  <Text style={styles.actionText}>{preset.label}</Text>
                  <Text style={type.small}>{`×${preset.multiplier}`}</Text>
                </Tap>
              ))}
              <Tap instant disabled={saving} accessibilityLabel="Otro nombre" onPress={() => addSize('', '1.5')} style={styles.sizeChoice}>
                <Text style={styles.actionText}>Otro</Text>
                <Text style={type.small}>tú lo nombras</Text>
              </Tap>
            </View>
          ) : (
            <RecipeAddRow inline controlRef={control('addSize')} label="Agregar otro tamaño" disabled={saving}
              onPress={() => setSizeChoices(true)} />
          ))}
        </View>

        {problem !== '' && <Notice tone="error">{problem}</Notice>}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}

        <View style={styles.gapXs}>
          <Text nativeID="ramo-desc-label" style={type.small}>Descripción que lee la clienta en la cotización</Text>
          <TextInput
            accessibilityLabel="Descripción que lee la clienta en la cotización"
            aria-labelledby="ramo-desc-label"
            value={description}
            editable={!saving}
            multiline
            onChangeText={setDescription}
            placeholder="Ej.: 12 rosas rojas con eucalipto en papel kraft"
            placeholderTextColor={color.muted}
            style={[styles.inlineNote, styles.multilineNote]}
          />
        </View>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  content: { gap: space.md },
  gapXs: { gap: space.xs },
  gapSm: { gap: space.sm },
  titleRow: { gap: space.xs },
  nameColumn: { minWidth: 0 },
  nameRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  // The name and the price are the title of the screen, with its cap (r2-1).
  nameText: { ...displayTitle },
  nameInput: { ...displayTitle, ...textInputTarget, ...editableInputLine, flex: 1, minWidth: 0, padding: 0 },
  titlePrice: { ...displayTitle, fontVariant: ['tabular-nums'] },
  priceRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: space.md },
  menuTap: { minHeight: TARGET, minWidth: TARGET, alignItems: 'center', justifyContent: 'center' },
  addBlock: { marginTop: space.sm },
  sizeChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, paddingVertical: space.xs },
  sizeChoice: { minHeight: TARGET, minWidth: 72, flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
  cost: { fontFamily: fontAssets.sans, fontSize: scalableSize(13), lineHeight: scalableSize(19), color: color.muted },
  recipe: { borderTopWidth: 1, borderColor: color.line },
  linePanel: { paddingVertical: space.sm, gap: space.sm },
  search: { gap: space.xs },
  optionRow: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, paddingVertical: space.xs },
  optionName: { ...type.strong },
  unitGroup: { borderTopWidth: 1, borderColor: color.line },
  inlineNote: { ...textInputTarget, ...type.body, borderBottomWidth: 1, borderBottomColor: color.clientEditable, paddingVertical: space.xs },
  multilineNote: { minHeight: 68, textAlignVertical: 'top' },
  more: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionText: { ...type.strong, color: color.blue },
  sizes: { borderTopWidth: 1, borderColor: color.line },
  sizeRow: { minHeight: TARGET + 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, paddingVertical: space.xs },
  sizeLeft: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.xs },
  sizeRight: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 0 },
  sizeLabel: { ...type.heading },
  recipeSize: { gap: space.xs, paddingVertical: space.sm },
  recipeSizeChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  // [Local] P-38: rule 2 (no boxes) and rule 5 (gold means chosen): plain words, the chosen one gold with the check of
  // «elegir una entre pocas». No underline: in this sheet an underline means «you can write here» (rule 7).
  recipeSizeChoice: { minHeight: TARGET, minWidth: 72, flexGrow: 1, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
  recipeSizeChosen: {},
  recipeSizeChosenText: { ...type.strong, color: color.goldText },
  recipeSizeTaken: { opacity: 0.45 },
  sizeInput: { ...textInputTarget, fontFamily: fontAssets.sans, fontSize: 15, color: color.ink, paddingHorizontal: 2, ...editableInputLine },
  sizeNameInput: { minWidth: 74, flexShrink: 1 },
  sizeMultInput: { width: 48, textAlign: 'center', fontVariant: ['tabular-nums'] },
  invalidInput: { borderBottomColor: color.danger },
  sizePrice: { fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink, fontVariant: ['tabular-nums'] },
  removeSizeTap: { minHeight: TARGET, minWidth: TARGET, alignItems: 'center', justifyContent: 'center' },
  removeSizeText: { ...type.small, color: color.danger },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.sm, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', columnGap: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
  footerQuote: { flexGrow: 1 },
  footerWide: { paddingHorizontal: space.xl, paddingVertical: space.sm, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
});
