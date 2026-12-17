// La ficha de un ramo (#416, 5.3): la foto, el nombre y el precio; abajo, su receta y sus tamaños. Cada cosa se toca y se
// cambia en su hoja. Sin cambios, el botón del pie cotiza el ramo; con cambios, guarda y la ficha se queda abierta.
import * as Crypto from 'expo-crypto';
import { EllipsisVertical, Plus, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { searchMaterials, type Model, type RecipeLine, type Variant } from '../../../shared/src/domain/catalog';
import { LIST_MAX_ITEMS } from '../../../shared/src/domain/dictionary';
import { formatMoney, parseMultiplier, parseQuantity } from '../catalog/format';
import { modelCost, removeModel, saveModel, setActive, type MaterialRecord, type ModelInput, type ModelRecord } from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { shortToast } from './catalogView';
import { baseFactor, KIND_GROUPS, priceLine, unitWord } from './labels';
import { PhotoField } from './PhotoField';
import {
  bouquetPriceForSize, convertMeasureQty, draftKey, EMPTY_BOUQUET, inputSnapshot, linesFromInput, MAX_ALTERNATIVES, MAX_SIZES, normalizedModelBase, purchaseUnits, RECIPE_SIZE_NAMES,
  SIZE_PRESETS, validateBouquetCosts, type LineDraft, type SizeDraft,
} from './ramoDraft';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Chip, Segmented } from './system/Chips';
import { ConfirmSheet } from './system/ConfirmSheet';
import { IconButton } from './system/IconButton';
import { LeaveSheet } from './system/LeaveSheet';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SystemSearch } from './system/SearchField';
import { Stepper } from './system/Stepper';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { useReserveToastSpace, useToast } from './system/Toast';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';
import { usePhotoDraft } from './usePhotoDraft';

type Panel =
  | { kind: 'texto' }
  | { kind: 'agregar' }
  | { kind: 'linea'; key: string; pick?: 'cambiar' | 'opcion' }
  | { kind: 'tamano-receta' }
  | { kind: 'otro-tamano' }
  | { kind: 'tamano'; id: string }
  | { kind: 'mas' };

const PICKER_ROWS = 40;

/** Buscar una flor o un insumo dentro de una hoja: los que coinciden, por tipo, con su precio. */
function MaterialPicker({ materials, exclude, empty, onPick }: {
  materials: MaterialRecord[]; exclude?: ReadonlySet<string>; empty: string; onPick: (material: MaterialRecord) => void;
}) {
  const { c, t } = useSystem();
  const [query, setQuery] = useState('');
  const pool = materials.filter((material) => material.active && !exclude?.has(material.id));
  const ids = new Set(searchMaterials(pool, query).map((material) => material.id));
  const found = KIND_GROUPS.flatMap((group) => pool.filter((material) => ids.has(material.id) && (group.kinds as string[]).includes(material.kind)));
  return (
    <View style={styles.group}>
      <SystemSearch value={query} onChangeText={setQuery} placeholder="Buscar flor o insumo" />
      {found.length === 0 ? <Text style={[t.body, { color: c.meta }]}>{query.trim() ? `No encontré «${query.trim()}».` : empty}</Text> : null}
      <View>
        {found.slice(0, PICKER_ROWS).map((material) => (
          <ListRow key={material.id} title={material.name} meta={priceLine(material)} chevron={false} onPress={() => onPick(material)} />
        ))}
      </View>
      {found.length > PICKER_ROWS ? <Text style={[t.meta, { color: c.meta }]}>Escribe su nombre para ver las demás.</Text> : null}
    </View>
  );
}

export interface RamoScreenProps {
  api: SessionApi;
  model: ModelRecord | null;
  initialName?: string;
  backLabel: string;
  onBack: () => void;
  onDirtyChange: (dirty: boolean) => void;
  /** Alguien quiso salir con cambios: la ficha pregunta. */
  leaving: boolean;
  onStay: () => void;
  onLeave: () => void;
  /** Un ramo nuevo ya se guardó y tiene su id. */
  onCreated: (id: string) => void;
  /** El ramo se borró o dejó de ofrecerse: se vuelve al catálogo con un aviso. */
  onGone: (notice: string, undo?: () => void) => void;
  onQuote: (model: ModelRecord) => void;
}

export function RamoScreen({ api, model, initialName = '', backLabel, onBack, onDirtyChange, leaving, onStay, onLeave, onCreated, onGone, onQuote }: RamoScreenProps) {
  const { c, t } = useSystem();
  const toast = useToast();
  const reserveToast = useReserveToastSpace('pie');
  const catalog = api.catalog;
  const liveModel = useMemo(() => (model ? catalog?.models.find((entry) => entry.id === model.id) ?? null : null), [catalog, model]);

  const [start] = useState<ModelInput>(() => (model ? normalizedModelBase(liveModel ?? model) : EMPTY_BOUQUET));
  const [base, setBase] = useState<ModelInput | undefined>(model ? start : undefined);
  const [initial, setInitial] = useState(() => inputSnapshot(start));
  const [name, setName] = useState(model ? start.name : initialName);
  const [description, setDescription] = useState(start.description);
  const [active, setActiveState] = useState(start.active);
  const [lines, setLines] = useState<LineDraft[]>(() => linesFromInput(start.recipe));
  const [sizes, setSizes] = useState<SizeDraft[]>(() => start.variants.map((variant) => ({ ...variant })));
  const [sizeName, setSizeName] = useState<string | null>(start.sizeName ?? null);
  const photo = usePhotoDraft(api, start.photoKey ?? null);
  const [bouquetId] = useState(() => model?.id ?? Crypto.randomUUID());

  const [panel, setPanel] = useState<Panel | null>(null);
  const lastPanel = useRef<Panel>({ kind: 'texto' });
  if (panel) lastPanel.current = panel;
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const writing = useRef(false);

  const load = (input: ModelInput) => {
    setBase(input);
    setName(input.name);
    setDescription(input.description);
    setActiveState(input.active);
    photo.reset(input.photoKey ?? null);
    setLines(linesFromInput(input.recipe));
    setSizes(input.variants.map((variant) => ({ ...variant })));
    setSizeName(input.sizeName ?? null);
    setInitial(inputSnapshot(input));
  };

  const dirty = inputSnapshot({ name, description, photoKey: photo.key, active, sizeName, variants: sizes, recipe: lines }) !== initial;
  useEffect(() => { onDirtyChange(dirty); }, [dirty]);

  // Si la ficha está sin cambios y la cuenta trae una versión nueva, se muestra esa.
  useEffect(() => {
    if (!liveModel || dirty || writing.current) return;
    const next = normalizedModelBase(liveModel);
    if (inputSnapshot(next) !== initial) load(next);
  }, [liveModel, dirty, initial]);

  const materials = useMemo(() => catalog?.materials ?? [], [catalog]);
  const byId = useMemo(() => new Map(materials.map((material) => [material.id, material])), [materials]);
  if (!catalog) return null;
  const { factors } = catalog;
  const mainFactorId = baseFactor(factors)?.id;

  const quantities = lines.map((line) => parseQuantity(line.qty));
  const recipe: RecipeLine[] = lines.map((line, index) => ({
    materialId: line.materialId, measure: line.measure, qty: quantities[index] ?? '0', alternatives: line.alternatives, note: line.note,
    presentationId: line.presentationId ?? null, colorId: line.colorId ?? null,
  }));
  const variants: Variant[] = sizes.map((size) => ({ id: size.id, label: size.label, multiplier: parseMultiplier(size.multiplier) ?? '0' }));
  const readable = lines.length > 0 && quantities.every((qty) => qty !== null);
  const preview: Model = { id: bouquetId, name, recipe, variants, active };
  const cost = readable ? modelCost(preview, materials, factors, null) : null;
  const price = readable ? bouquetPriceForSize(preview, materials, factors, mainFactorId, null) : null;
  const sizePrice = (size: SizeDraft) => {
    const multiplier = parseMultiplier(size.multiplier);
    if (!readable || multiplier === null) return null;
    return bouquetPriceForSize({ ...preview, variants: [{ id: size.id, label: size.label.trim() || 'Tamaño', multiplier }] }, materials, factors, mainFactorId, size.id);
  };
  const money = (cents: number | null) => (cents === null ? '—' : formatMoney(cents));

  const updateLine = (key: string, patch: Partial<LineDraft>) => setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  const updateSize = (id: string, patch: Partial<SizeDraft>) => setSizes((current) => current.map((size) => (size.id === id ? { ...size, ...patch } : size)));
  const lineUnit = (line: LineDraft) => (line.measure === 'paquete' ? 'paquete' : byId.get(line.materialId)?.recipeUnit ?? 'pieza');

  /** Lo que falta para guardar, y la hoja donde se arregla. */
  const missing = (): { text: string; panel?: Panel } | null => {
    if (name.trim() === '') return { text: 'Escribe el nombre del ramo.', panel: { kind: 'texto' } };
    if (lines.length === 0) return { text: 'Agrega al menos una flor o insumo.', panel: { kind: 'agregar' } };
    const badLine = lines.find((_, index) => quantities[index] === null);
    if (badLine) return { text: 'Revisa las cantidades de la receta.', panel: { kind: 'linea', key: badLine.key } };
    const badSize = sizes.find((size) => size.label.trim() === '' || parseMultiplier(size.multiplier) === null);
    if (badSize) return { text: badSize.label.trim() === '' ? 'Escribe el nombre de cada tamaño.' : 'Revisa cuántas veces cambia cada tamaño.', panel: { kind: 'tamano', id: badSize.id } };
    const check = validateBouquetCosts(preview, materials, factors);
    if (check.ok) return null;
    if (check.target === 'size') return { text: `El precio de «${check.sizeLabel.trim()}» es demasiado alto. Baja cuántas veces cambia.`, panel: { kind: 'tamano', id: check.sizeId } };
    if (check.reason === 'overflow') return { text: 'El precio del ramo es demasiado alto. Revisa las cantidades.' };
    const gone = lines.find((line) => !byId.has(line.materialId));
    return { text: 'Una flor o insumo de la receta ya no está en tu catálogo. Cámbialo por otro o quítalo.', panel: gone ? { kind: 'linea', key: gone.key, pick: 'cambiar' } : undefined };
  };

  const save = async (): Promise<boolean> => {
    if (writing.current || photo.picking) return false;
    const gap = missing();
    if (gap) {
      setProblem(gap.text);
      onStay();
      if (gap.panel) setPanel(gap.panel);
      return false;
    }
    setProblem('');
    setNotice('');
    writing.current = true;
    setSaving(true);
    try {
      await photo.keep();
      const result = await api.change((deps) => saveModel(model ? deps : { ...deps, newId: () => bouquetId }, model?.id ?? null,
        { name, description, photoKey: photo.key, recipe, variants, sizeName, active }, base));
      if (!result) { onStay(); return false; }
      load(normalizedModelBase(result.model));
      if (result.duplicates.length > 0) setNotice('Ya había otro ramo con ese nombre. Revisa si es el mismo.');
      toast.show({ text: 'Ramo guardado' });
      if (!model) onCreated(bouquetId);
      return true;
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'No se pudo guardar el ramo.');
      onStay();
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const quote = () => {
    const gap = liveModel ? missing() : { text: 'Este ramo ya no está en tu catálogo.' };
    if (gap || !liveModel) { setProblem(gap?.text ?? ''); return; }
    onQuote(liveModel);
  };

  const toggleOffer = async () => {
    if (!model || writing.current) return;
    setPanel(null);
    // Con cambios sin guardar, esto es un cambio más: se guarda con los otros.
    if (dirty) { setActiveState(!active); return; }
    // Mientras se escribe, la ficha no acepta otro toque ni cambios: al terminar sale sin preguntar.
    writing.current = true;
    setSaving(true);
    const ok = await api.change((deps) => setActive(deps, 'model', model.id, !active).then(() => true)).finally(() => { writing.current = false; setSaving(false); });
    if (!ok) return;
    if (active) onGone(shortToast(`${model.name} ya no se ofrece`, 'El ramo ya no se ofrece'), () => { void api.change((deps) => setActive(deps, 'model', model.id, true)); });
    else toast.show({ text: 'El ramo se ofrece otra vez' });
  };

  const remove = async () => {
    if (!model) return false;
    const ok = await api.change((deps) => removeModel(deps, model.id).then(() => true));
    if (ok) onGone(shortToast(`Se borró ${model.name}`, 'Ramo borrado'));
    return ok;
  };

  const addSize = (label: string, multiplier: string) => {
    const id = `v${draftKey()}`;
    setSizes((current) => [...current, { id, label, multiplier }]);
    setPanel({ kind: 'tamano', id });
  };

  const closePanel = () => { setPanel(null); setProblem(''); };
  const done = <SystemButton label="Listo" onPress={closePanel} />;
  const view = lastPanel.current;

  const sheet = (): { title: string; body: ReactNode; footer?: ReactNode } => {
    if (view.kind === 'texto') {
      return { title: model ? 'Nombre y descripción' : 'Ramo nuevo', footer: done, body: (
        <>
          <SystemField label="Nombre del ramo" value={name} onChangeText={setName} placeholder="Rosas para celebrar" autoFocus={name === ''}
            error={problem !== '' && name.trim() === '' ? problem : null} />
          <SystemField label="Descripción (opcional)" value={description} onChangeText={setDescription} multiline
            placeholder="12 rosas rojas con eucalipto en papel kraft" hint="La clienta la lee en la cotización." />
        </>
      ) };
    }
    if (view.kind === 'agregar') {
      return { title: 'Agregar a la receta', body: (
        <MaterialPicker key="agregar" materials={materials} empty="Primero agrega tus flores e insumos en Catálogo."
          onPick={(material) => {
            const key = draftKey();
            const bundle = material.unitsPerPackage > 1 && (material.kind === 'follaje' || material.kind === 'surtido');
            setLines((current) => [...current, { key, materialId: material.id, measure: bundle ? 'paquete' : 'unidad', qty: bundle ? '0.5' : '1', alternatives: [], note: '' }]);
            setProblem('');
            setPanel({ kind: 'linea', key });
          }} />
      ) };
    }
    if (view.kind === 'linea') {
      const line = lines.find((entry) => entry.key === view.key);
      if (!line) return { title: 'Receta', body: null };
      const material = byId.get(line.materialId);
      const purchaseUnitCount = material ? purchaseUnits(material, line.presentationId) : 1;
      const title = material?.name ?? 'Ya no está en tu catálogo';
      const removeLine = (
        <SystemButton label="Quitar del ramo" level="terciario" destructive onPress={() => { closePanel(); setLines((current) => current.filter((entry) => entry.key !== line.key)); }} />
      );
      if (view.pick) {
        const changing = view.pick === 'cambiar';
        // Un renglón cuya flor ya no existe abre aquí: si no hay otra que elegir, siempre queda quitarlo.
        return { title: changing ? `Cambiar ${material ? title : 'por otra'}` : 'Agregar una opción', footer: changing && !material ? removeLine : undefined, body: (
          <MaterialPicker key={view.pick} materials={materials} exclude={new Set([line.materialId, ...(changing ? [] : line.alternatives)])} empty="No hay otras flores o insumos."
            onPick={(picked) => {
              updateLine(line.key, changing
                ? { materialId: picked.id, measure: picked.unitsPerPackage > 1 ? line.measure : 'unidad', presentationId: null, colorId: null, alternatives: line.alternatives.filter((id) => id !== picked.id) }
                : { alternatives: [...line.alternatives, picked.id] });
              setProblem('');
              setPanel({ kind: 'linea', key: line.key });
            }} />
        ) };
      }
      const qty = parseQuantity(line.qty);
      const step = line.measure === 'paquete' ? 0.5 : 1;
      return { title, footer: (
        <>
          {done}
          {removeLine}
        </>
      ), body: (
        <>
          <View style={styles.tight}>
            <Stepper label={`Cantidad en ${unitWord(lineUnit(line), 2)}`} value={Number(qty ?? 0)} min={step} step={step}
              onChange={(next) => updateLine(line.key, { qty: String(next) })}
              input={{ text: line.qty, onChangeText: (text) => updateLine(line.key, { qty: text }), invalid: qty === null }} />
            {qty === null ? <Text style={[t.meta, { color: c.terracota }]}>Escribe la cantidad, por ejemplo 12 o 0.5.</Text> : null}
          </View>
          {material && purchaseUnitCount > 1 ? (
            <Segmented label="Se cuenta" value={line.measure}
              options={[{ value: 'unidad', label: `Por ${material.recipeUnit}` }, { value: 'paquete', label: `Por paquete de ${purchaseUnitCount}` }]}
              onChange={(measure) => updateLine(line.key, { measure, qty: convertMeasureQty(line.qty, line.measure, measure, purchaseUnitCount) ?? '' })} />
          ) : null}
          <View>
            <ListRow title="Cambiar por otra" onPress={() => setPanel({ kind: 'linea', key: line.key, pick: 'cambiar' })} />
            {line.alternatives.map((id) => {
              const option = byId.get(id)?.name ?? 'Ya no está en tu catálogo';
              return <ListRow key={id} title={option} meta="También puede llevar esta"
                trailing={<IconButton icon={X} label={`Quitar la opción ${option}`} onPress={() => updateLine(line.key, { alternatives: line.alternatives.filter((entry) => entry !== id) })} />} />;
            })}
            {line.alternatives.length < MAX_ALTERNATIVES
              ? <ListRow title="Agregar una opción, por si no hay" onPress={() => setPanel({ kind: 'linea', key: line.key, pick: 'opcion' })} divider={false} /> : null}
          </View>
          <SystemField label="Nota (opcional)" value={line.note} onChangeText={(note) => updateLine(line.key, { note })} placeholder="Tallo largo" />
        </>
      ) };
    }
    if (view.kind === 'tamano-receta') {
      return { title: 'Tamaño de la receta', footer: done, body: (
        <>
          <Text style={[t.body, { color: c.ink }]}>¿Qué tamaño lleva las cantidades de la receta?</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Tamaño de la receta" style={styles.chips}>
            {[null, ...RECIPE_SIZE_NAMES].map((word) => (
              <Chip key={word ?? 'Normal'} role="radio" label={word ?? 'Normal'} selected={sizeName === word}
                disabled={word !== sizeName && word !== null && sizes.some((size) => size.label.trim().toLowerCase() === word.toLowerCase())} onPress={() => setSizeName(word)} />
            ))}
          </View>
        </>
      ) };
    }
    if (view.kind === 'otro-tamano') {
      const used = new Set([...sizes.map((size) => size.label.trim().toLowerCase()), (sizeName ?? '').toLowerCase()]);
      return { title: 'Agregar tamaño', body: (
        <View>
          {SIZE_PRESETS.filter((preset) => !used.has(preset.label.toLowerCase())).map((preset) => (
            <ListRow key={preset.label} title={preset.label} meta={`${preset.multiplier} veces la receta`} value={money(sizePrice({ id: 'nuevo', ...preset }))}
              onPress={() => addSize(preset.label, preset.multiplier)} />
          ))}
          <ListRow title="Otro" meta="Tú le pones nombre" onPress={() => addSize('', '1.5')} divider={false} />
        </View>
      ) };
    }
    if (view.kind === 'tamano') {
      const size = sizes.find((entry) => entry.id === view.id);
      if (!size) return { title: 'Tamaño', body: null };
      return { title: size.label.trim() || 'Otro tamaño', footer: (
        <>
          {done}
          <SystemButton label="Quitar tamaño" level="terciario" destructive onPress={() => { closePanel(); setSizes((current) => current.filter((entry) => entry.id !== size.id)); }} />
        </>
      ), body: (
        <>
          <SystemField label="Nombre" value={size.label} onChangeText={(label) => updateSize(size.id, { label })} placeholder="Grande"
            error={problem !== '' && size.label.trim() === '' ? 'Escribe el nombre del tamaño.' : null} />
          <SystemField label="Veces la receta" value={size.multiplier} onChangeText={(multiplier) => updateSize(size.id, { multiplier })} keyboardType="decimal-pad" inputMode="decimal"
            hint="Con 1.5 lleva la mitad más de cada flor." error={parseMultiplier(size.multiplier) === null ? 'Escribe un número, por ejemplo 1.5.' : null} />
          <SystemField readOnly label="Precio" value={money(sizePrice(size))} onChangeText={() => undefined} />
        </>
      ) };
    }
    return { title: model?.name ?? 'Ramo', body: (
      <View>
        <ListRow title={active ? 'Dejar de ofrecerlo' : 'Ofrecerlo otra vez'} meta={active ? 'Pasa a Archivados y no sale al cotizar' : 'Vuelve a salir al cotizar'} chevron={false} onPress={() => void toggleOffer()} />
        <ListRow title="Borrar ramo" chevron={false} divider={false} onPress={() => { setPanel(null); setDeleting(true); }} />
      </View>
    ) };
  };
  const open = sheet();
  const editing = dirty || !model;

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} trailing={model ? <IconButton icon={EllipsisVertical} label="Opciones del ramo" onPress={() => { if (!writing.current) setPanel({ kind: 'mas' }); }} /> : undefined} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PhotoField photo={photo} disabled={saving} />
        <View style={styles.identity}>
          <Text accessibilityRole="header" style={[t.cardTitle, { color: name.trim() ? c.ink : c.meta }]}>{name.trim() || 'Ramo nuevo'}</Text>
          {description.trim() ? <Text style={[t.body, { color: c.meta }]}>{description.trim()}</Text> : null}
          {price !== null ? <Text style={[t.hero, { color: c.ink }]}>{formatMoney(price)}</Text> : null}
          {cost?.ok ? <Text style={[t.meta, { color: c.meta }]}>Te cuesta <Text style={t.money}>{formatMoney(cost.totals.costCents)}</Text></Text> : null}
          <SystemButton level="terciario" inline style={styles.textAction} label={name.trim() ? 'Cambiar nombre y descripción' : 'Escribir el nombre'} disabled={saving} onPress={() => setPanel({ kind: 'texto' })} />
        </View>
        {notice ? <Notice tone="ocre" text={notice} /> : null}
        {problem && !panel ? <Notice tone="terracota" text={problem} /> : null}
        {api.message ? <Notice tone="terracota" text={api.message} /> : null}
        {!active ? <Notice text="Este ramo está archivado: no sale al cotizar." action={{ label: 'Ofrecer', disabled: saving, onPress: () => void toggleOffer() }} /> : null}

        <View>
          <Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>Receta</Text>
          {lines.map((line, index) => {
            const material = byId.get(line.materialId);
            const qty = quantities[index];
            const options = line.alternatives.map((id) => byId.get(id)?.name).filter(Boolean).join(', ');
            const meta = [options ? `O ${options}` : '', line.note.trim()].filter(Boolean);
            return (
              <ListRow key={line.key} title={material?.name ?? 'Ya no está en tu catálogo'} disabled={saving} meta={meta.length > 0 ? meta : undefined}
                value={qty ? `${line.qty.trim()} ${unitWord(lineUnit(line), Number(qty))}` : 'Falta la cantidad'}
                onPress={() => setPanel({ kind: 'linea', key: line.key, ...(material ? {} : { pick: 'cambiar' as const }) })} />
            );
          })}
          {lines.length < LIST_MAX_ITEMS ? <SystemButton level="terciario" inline style={styles.textAction} icon={Plus} label="Agregar flor o insumo" disabled={saving} onPress={() => setPanel({ kind: 'agregar' })} /> : null}
        </View>

        {lines.length > 0 ? (
          <View>
            <Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>Tamaños</Text>
            <ListRow title={sizeName ?? 'Normal'} meta="La receta de arriba" value={money(price)} disabled={saving} onPress={() => setPanel({ kind: 'tamano-receta' })} />
            {sizes.map((size) => (
              <ListRow key={size.id} title={size.label.trim() || 'Sin nombre'} meta={`${size.multiplier.trim() || '—'} veces la receta`} value={money(sizePrice(size))} disabled={saving}
                onPress={() => setPanel({ kind: 'tamano', id: size.id })} />
            ))}
            {sizes.length < MAX_SIZES ? <SystemButton level="terciario" inline style={styles.textAction} icon={Plus} label="Agregar tamaño" disabled={saving} onPress={() => setPanel({ kind: 'otro-tamano' })} /> : null}
          </View>
        ) : null}
      </ScrollView>
      {editing || active ? (
        <View onLayout={reserveToast} style={styles.footer}>
          {editing ? <SystemButton label="Guardar" busy={saving} busyLabel="Guardando…" disabled={photo.picking || !dirty} onPress={() => void save()} />
            : <SystemButton label="Cotizar este ramo" disabled={saving} onPress={quote} />}
        </View>
      ) : null}

      <SystemSheet open={panel !== null} title={open.title} onClose={closePanel} footer={open.footer}>{open.body}</SystemSheet>
      {model ? (
        <ConfirmSheet open={deleting} question={`¿Borrar «${model.name}»?`} consequence="No se puede deshacer. Las cotizaciones y los pedidos que ya hiciste se quedan como están." confirmLabel="Borrar ramo"
          onConfirm={remove} onCancel={() => setDeleting(false)} />
      ) : null}
      <LeaveSheet open={leaving} consequence={name.trim() ? `Tienes cambios sin guardar en «${name.trim()}».` : 'Tienes un ramo a medias, sin guardar.'} busy={saving}
        onSave={() => { void save().then((ok) => { if (ok) onLeave(); }); }} onDiscard={onLeave} onStay={onStay} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s24 },
  identity: { gap: spacing.s4 },
  tight: { gap: spacing.s4 },
  // El botón de texto trae 12 de aire a cada lado: así su palabra queda en la línea de lo demás.
  textAction: { marginLeft: -spacing.s12 },
  group: { gap: spacing.s12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12 },
});
