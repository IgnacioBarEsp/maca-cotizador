// La ficha de una flor o un insumo (#416, 5.3): cómo se llama, cuánto trae el paquete y cuánto cuesta. Lo que casi nunca
// se toca va en «Más detalles». «Guardar» está siempre abajo y dice qué falta; salir con cambios ofrece guardar primero.
import { EllipsisVertical } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MATERIAL_KINDS, RECIPE_UNITS } from '../../../shared/src/domain/dictionary';
import { formatMoney, moneyInput, parseCount, parseMoney } from '../catalog/format';
import {
  deactivateMaterial, materialInputOf, materialPriceImpact, removeMaterial, saveMaterial, setActive, type BouquetPriceImpact, type MaterialInput, type MaterialRecord,
} from '../catalog/repository';
import type { SessionApi } from '../shell/useSession';
import { impactLine, shortToast } from './catalogView';
import { KIND_NAMES, unitPriceCents, type Kind, type Unit } from './labels';
import { PhotoField } from './PhotoField';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { ConfirmSheet } from './system/ConfirmSheet';
import { IconButton } from './system/IconButton';
import { LeaveSheet } from './system/LeaveSheet';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SystemSwitch } from './system/Switch';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';
import { usePhotoDraft } from './usePhotoDraft';

const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const bouquetCount = (count: number) => `${count} ${count === 1 ? 'ramo' : 'ramos'}`;

/** Lo que cambió en los ramos al guardar; es el aviso con que se vuelve a Catálogo. */
export function priceNotes(impact: BouquetPriceImpact): string[] {
  const notes: string[] = [];
  if (impact.priceChanges) notes.push(`Cambió el precio de ${bouquetCount(impact.priceChanges)}.`);
  if (impact.seasonalPriceChanges) notes.push(`Cambió el precio en temporada de ${bouquetCount(impact.seasonalPriceChanges)}.`);
  if (impact.needsReview) notes.push(impact.needsReview === 1 ? 'Todavía lo lleva 1 ramo. Revisa su receta.' : `Todavía lo llevan ${bouquetCount(impact.needsReview)}. Revisa sus recetas.`);
  return notes;
}

/** Por qué «Guardar» está apagado; `null` si se puede guardar. */
export function insumoBlocked(input: { name: string; price: string; units: string; season: string }): string | null {
  if (input.name.trim() === '') return 'Escribe el nombre para guardarlo.';
  if (parseCount(input.units) === null) return 'Escribe cuántas piezas trae el paquete.';
  if (parseMoney(input.price) === null) return 'Escribe cuánto cuesta el paquete.';
  if (input.season.trim() !== '' && parseMoney(input.season) === null) return 'Corrige el precio en temporada o déjalo vacío.';
  return null;
}

export interface InsumoScreenProps {
  api: SessionApi;
  material: MaterialRecord | null;
  initialName?: string;
  backLabel: string;
  onBack: () => void;
  onDirtyChange: (dirty: boolean) => void;
  leaving: boolean;
  onStay: () => void;
  onLeave: () => void;
  /** Se guardó, se borró o dejó de ofrecerse: se vuelve al catálogo con un aviso. */
  onDone: (notice: string, undo?: () => void) => void;
}

export function InsumoScreen({ api, material, initialName = '', backLabel, onBack, onDirtyChange, leaving, onStay, onLeave, onDone }: InsumoScreenProps) {
  const { c, t } = useSystem();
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
  const photo = usePhotoDraft(api, material?.photoKey ?? null);
  const [base] = useState(() => (material ? materialInputOf(material) : undefined));
  const [problem, setProblem] = useState('');
  const [inUse, setInUse] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  // Si la cuenta rechazó su foto, la ficha abre con la foto y su aviso a la vista. Si el rechazo llega con la ficha
  // ya abierta, también se abre una vez; cerrarla después la deja cerrada.
  const [more, setMore] = useState(photo.rejected);
  const rejectedBefore = useRef(photo.rejected);
  useEffect(() => {
    if (photo.rejected && !rejectedBefore.current) setMore(true);
    rejectedBefore.current = photo.rejected;
  }, [photo.rejected]);
  const [menu, setMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const writing = useRef(false);

  const snapshot = JSON.stringify([name, kind, unit, units, price, season, applyFactor, synonyms, notes, active, photo.key]);
  // Un nombre que llega escrito desde la búsqueda ya es algo que guardar.
  const [initial] = useState(() => (material || initialName === '' ? snapshot : ''));
  const dirty = snapshot !== initial;
  useEffect(() => { onDirtyChange(dirty); }, [dirty]);

  const priceCents = parseMoney(price);
  const unitsCount = parseCount(units);
  const seasonCents = season.trim() === '' ? null : parseMoney(season);
  const blocked = insumoBlocked({ name, price, units, season });
  const each = priceCents !== null && unitsCount !== null ? unitPriceCents({ packagePriceCents: priceCents, unitsPerPackage: unitsCount }) : null;
  const ready: MaterialInput | null = priceCents === null || unitsCount === null || blocked ? null : {
    name, kind, recipeUnit: unit, packagePriceCents: priceCents, unitsPerPackage: unitsCount, seasonPriceCents: seasonCents, applyFactor,
    // El texto intacto conserva la lista guardada: editar otro campo no reescribe cómo le dicen.
    synonyms: synonyms === initialSynonyms && material ? material.synonyms : synonyms.split(','),
    notes, photoKey: photo.key, active,
  };
  const impact = ready && api.catalog ? impactLine(materialPriceImpact(api.catalog, material?.id ?? null, base, ready)) : null;

  const save = async (): Promise<boolean> => {
    if (writing.current || photo.picking || !ready) return false;
    writing.current = true;
    setSaving(true);
    setProblem('');
    try {
      await photo.keep();
      const result = await api.change((deps) => saveMaterial(deps, material?.id ?? null, ready, base));
      if (!result) { onStay(); return false; }
      const changed = priceNotes(result.impact);
      if (result.duplicates.length > 0) changed.push('Ya había otro con ese nombre. Revisa si es el mismo.');
      onDone(changed.length > 0 ? changed.join(' ') : shortToast(`Se guardó ${name.trim()}`, 'Se guardó'));
      return true;
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'No se pudo guardar.');
      onStay();
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  /** Mientras se escribe, la ficha no acepta otro toque ni cambios: al terminar sale sin preguntar. */
  const lock = <T,>(task: Promise<T>): Promise<T> => {
    writing.current = true;
    setSaving(true);
    return task.finally(() => { writing.current = false; setSaving(false); });
  };

  const remove = async () => {
    if (!material) return false;
    const result = await api.change((deps) => removeMaterial(deps, material.id));
    if (!result) return false;
    if (result.status === 'in_use') { setDeleting(false); setInUse(result.models); } else onDone(shortToast(`Se borró ${material.name}`, 'Se borró'));
    return true;
  };

  const toggleOffer = async () => {
    if (writing.current) return;
    setMenu(false);
    // Con cambios sin guardar, esto es un cambio más: se guarda con los otros.
    if (dirty || !material) { setActiveState(!active); setInUse(null); return; }
    if (!active) {
      const ok = await lock(api.change((deps) => setActive(deps, 'material', material.id, true).then(() => true)));
      if (ok) onDone(shortToast(`${material.name} se ofrece otra vez`, 'Se ofrece otra vez'));
      return;
    }
    const result = await lock(api.change((deps) => deactivateMaterial(deps, material.id)));
    if (!result) return;
    const review = priceNotes(result);
    onDone(review.length > 0 ? [`${material.name} ya no se ofrece.`, ...review].join(' ') : shortToast(`${material.name} ya no se ofrece`, 'Ya no se ofrece'),
      () => { void api.change((deps) => setActive(deps, 'material', material.id, true)); });
  };

  const pickKind = (value: Kind) => {
    setKind(value);
    // Un regalo o adicional nuevo empieza sin ganancia.
    if (!material) setApplyFactor(value !== 'adicional');
  };
  const asMoney = (text: string) => (parseMoney(text) === null ? text : moneyInput(parseMoney(text)));

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} trailing={material ? <IconButton icon={EllipsisVertical} label={`Opciones de ${material.name}`} onPress={() => setMenu(true)} /> : undefined} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>{material ? material.name : 'Flor o insumo nuevo'}</Text>
        {problem ? <Notice tone="terracota" text={problem} /> : null}
        {api.message ? <Notice tone="terracota" text={api.message} /> : null}
        {!active ? <Notice text="No se ofrece: no sale al armar ramos." action={{ label: 'Ofrecer', disabled: saving, onPress: () => void toggleOffer() }} /> : null}
        {inUse ? (
          <Notice tone="ocre" text={`No se puede borrar porque lo llevan estos ramos: ${inUse.join(', ')}.`} action={{ label: 'Dejar de ofrecer', disabled: saving, onPress: () => void toggleOffer() }} />
        ) : null}
        <SystemField label="Nombre" value={name} onChangeText={setName} placeholder="Girasol" autoFocus={!material && initialName === ''} editable={!saving} />
        <View style={styles.group}>
          <Text style={[t.label, { color: c.meta }]}>Se cuenta por</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Se cuenta por" style={styles.chips}>
            {RECIPE_UNITS.map((option) => <Chip key={option} role="radio" label={capitalized(option)} selected={unit === option} disabled={saving} onPress={() => setUnit(option)} />)}
          </View>
        </View>
        <View style={styles.pair}>
          <View style={styles.half}>
            <SystemField label="Piezas por paquete" value={units} onChangeText={setUnits} keyboardType="number-pad" inputMode="numeric" editable={!saving}
              error={units.trim() !== '' && unitsCount === null ? 'Escribe un número, por ejemplo 12.' : null} />
          </View>
          <View style={styles.half}>
            <SystemField label="Precio del paquete" prefix="$" value={price} onChangeText={setPrice} placeholder="0.00" keyboardType="decimal-pad" inputMode="decimal" editable={!saving} format={asMoney}
              error={price.trim() !== '' && priceCents === null ? 'Escríbelo así: 250 o 250.50.' : null} />
          </View>
        </View>
        {each !== null && unitsCount !== null && unitsCount > 1 ? (
          <Text accessibilityLiveRegion="polite" style={[t.body, { color: c.ink }]}>Cada {unit} te cuesta <Text style={t.money}>{formatMoney(each)}</Text></Text>
        ) : null}

        <View>
          <ListRow title={more ? 'Menos detalles' : 'Más detalles'} meta={more ? undefined : 'Foto, tipo, precio en temporada y nota'} chevron={false} divider={false}
            onPress={() => setMore(!more)} />
        </View>
        {more ? (
          <>
            <PhotoField small photo={photo} disabled={saving} />
            <View style={styles.group}>
              <Text style={[t.label, { color: c.meta }]}>Tipo</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Tipo" style={styles.chips}>
                {MATERIAL_KINDS.map((option) => <Chip key={option} role="radio" label={KIND_NAMES[option]} selected={kind === option} disabled={saving} onPress={() => pickKind(option)} />)}
              </View>
            </View>
            <SystemField label="Precio en temporada (opcional)" prefix="$" value={season} onChangeText={setSeason} placeholder="0.00" keyboardType="decimal-pad" inputMode="decimal" editable={!saving}
              format={asMoney} hint="Lo que cuesta el paquete en fechas fuertes." error={season.trim() !== '' && seasonCents === null ? 'Escríbelo así: 250 o 250.50.' : null} />
            <SystemSwitch label="Se cobra con ganancia" hint={applyFactor ? undefined : 'Se cobra a lo que te cuesta.'} value={applyFactor} disabled={saving} onChange={setApplyFactor} />
            <SystemField label="También le dicen (opcional)" value={synonyms} onChangeText={setSynonyms} placeholder="mirasol, sol" hint="Para encontrarlo al buscar." editable={!saving} />
            <SystemField label="Nota (opcional)" value={notes} onChangeText={setNotes} multiline editable={!saving} />
          </>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        {impact ? <Text accessibilityLiveRegion="polite" style={[t.meta, styles.center, { color: c.meta }]}>{impact}</Text> : null}
        <SystemButton label="Guardar" busy={saving} busyLabel="Guardando…" disabled={blocked !== null || photo.picking || !dirty}
          reason={dirty && blocked ? blocked : undefined} onPress={() => void save()} />
      </View>

      {material ? (
        <>
          <SystemSheet open={menu} title={material.name} onClose={() => setMenu(false)}>
            <View>
              <ListRow title={active ? 'Dejar de ofrecer' : 'Ofrecer otra vez'} meta={active ? 'No sale al armar ramos nuevos' : 'Vuelve a salir al armar ramos'} chevron={false} onPress={() => void toggleOffer()} />
              <ListRow title="Borrar" chevron={false} divider={false} onPress={() => { setMenu(false); setDeleting(true); }} />
            </View>
          </SystemSheet>
          <ConfirmSheet open={deleting} question={`¿Borrar «${material.name}»?`} consequence="No se puede deshacer. Si solo ya no lo compras, mejor deja de ofrecerlo." confirmLabel="Borrar"
            onConfirm={remove} onCancel={() => setDeleting(false)} />
        </>
      ) : null}
      <LeaveSheet open={leaving} consequence={name.trim() ? `Tienes cambios sin guardar en «${name.trim()}».` : 'Tienes cambios sin guardar.'} blocked={blocked} busy={saving}
        onSave={() => void save()} onDiscard={onLeave} onStay={onStay} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
  group: { gap: spacing.s8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s12 },
  half: { flexGrow: 1, flexBasis: 140, minWidth: 0 },
  center: { textAlign: 'center' },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12, gap: spacing.s8 },
});
