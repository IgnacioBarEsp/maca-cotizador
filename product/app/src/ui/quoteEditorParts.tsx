// Lote 4 · P4 «Ajustar la cotización», variante A de Fable (P-50). Las piezas que se ven, con el sistema base del lote 2:
// barra con «Mostrador», tarjeta de identidad, línea «Te cuesta · ganas», tarifas en chips, temporada, receta con
// subtotal por renglón y las hojas de insumos, de nombre y clienta, y de descartar. La lógica vive en QuoteFlow.tsx;
// aquí solo se dibuja lo que esta recibe, así cada pieza se prueba sola en Día, Noche y al 200 %.
import { type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInput } from 'react-native';
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, Plus } from 'lucide-react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { lineFromMaterial } from '../../../shared/src/domain/quote';
import { formatMoney } from '../catalog/format';
import type { MaterialRecord } from '../catalog/repository';
import { newClientName, searchClients, type ClientRecord, type QuoteDraft } from '../quote/repository';
import { unitWord } from './labels';
import { LARGE_TEXT, useTextScale } from './textScale';
import {
  counterDeposit, gainLine, lineQuantity, lineSubtotal, lineUnitPrice, manualPriceNote, quantityStep, type MaterialLine, type TariffChip,
} from './quoteEditorView';
import { SystemButton } from './system/Button';
import { Chip, chipLook, Segmented, type SegmentOption } from './system/Chips';
import { SystemIcon } from './system/Icon';
import { ListRow } from './system/ListRow';
import { SearchCreateRow, SystemSearch } from './system/SearchField';
import { Stepper } from './system/Stepper';
import { SystemSwitch } from './system/Switch';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { tonalOf } from './system/tonal';
import { DISABLED_OPACITY, families, heights, PRESSED_OVERLAY, radii, spacing } from './system/tokens';

function Pressed({ on }: { on: boolean }) {
  return on ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]} /> : null;
}

/** «‹ Cotizar» a la izquierda y la cápsula «Mostrador» a la derecha: con nombre escrito, nunca un ojo solo (Fable). */
export function EditorTopBar({ backLabel, onBack, backRef, counter, onToggleCounter, disabled = false }: {
  backLabel: string; onBack: () => void; backRef?: Ref<View>; counter: boolean; onToggleCounter: () => void; disabled?: boolean;
}) {
  const { c, t } = useSystem();
  const look = chipLook(c, counter);
  return (
    <View style={styles.topBar}>
      <Pressable ref={backRef} accessibilityRole="button" accessibilityLabel={`Regresar a ${backLabel}`} onPress={onBack}
        style={({ pressed }) => [styles.back, { backgroundColor: pressed ? tonalOf(c) : 'transparent' }]}>
        <SystemIcon icon={ChevronLeft} color={c.ink} />
        <Text style={[t.rowTitle, styles.shrink, { color: c.ink }]}>{backLabel}</Text>
      </Pressable>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: counter, disabled }} disabled={disabled}
        accessibilityHint="Oculta el costo y la ganancia para mostrar la pantalla a la clienta" onPress={onToggleCounter}
        style={[styles.counterPill, { backgroundColor: look.background, opacity: disabled ? DISABLED_OPACITY : 1 }]}>
        {({ pressed }) => (
          <>
            <Pressed on={pressed && !disabled} />
            <SystemIcon icon={counter ? EyeOff : Eye} color={look.text} size={18} />
            <Text style={[t.metaStrong, { color: look.text }]}>{counter ? 'Mostrador activo' : 'Mostrador'}</Text>
          </>
        )}
      </Pressable>
    </View>
  );
}

/** Arriba del título mientras la vista de mostrador oculta los números del taller, con la salida a la mano. */
export function CounterBanner({ onShow }: { onShow: () => void }) {
  const { c, t } = useSystem();
  return (
    <View testID="barra-mostrador" style={[styles.counterBanner, { backgroundColor: c.pizarraSoft }]}>
      <Text style={[t.metaStrong, styles.shrink, { color: c.pizarra }]}>Vista de mostrador · costo y ganancia ocultos</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Mostrar costo y ganancia" onPress={onShow}
        style={({ pressed }) => [styles.counterShow, { backgroundColor: pressed ? tonalOf(c) : 'transparent' }]}>
        <Text style={[t.label, { color: c.pizarra }]}>Mostrar</Text>
      </Pressable>
    </View>
  );
}

/** La foto 4:5, el nombre del ramo y «Para: …» en una superficie; abre la hoja de nombre y clienta. */
export function IdentityCard({ title, clientName, photo, onPress, disabled = false, controlRef }: {
  title: string; clientName: string | null; photo: ReactNode; onPress: () => void; disabled?: boolean; controlRef?: Ref<View>;
}) {
  const { c, t } = useSystem();
  const name = title || 'Nombre del ramo en la tarjeta';
  const who = clientName ? `Para: ${clientName}` : 'Para: elige a la clienta';
  return (
    <Pressable ref={controlRef} testID="identidad" accessibilityRole="button" accessibilityLabel={`${name}, ${who}`}
      accessibilityHint="Cambia el nombre del ramo o la clienta" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={[styles.identity, { backgroundColor: c.surface }]}>
      {({ pressed }) => (
        <>
          <Pressed on={pressed && !disabled} />
          <View style={styles.photo}>{photo}</View>
          <View style={styles.grow}>
            <Text style={[t.rowTitle, { color: c.ink }]}>{name}</Text>
            <Text style={[t.meta, { color: clientName ? c.meta : c.link }]}>{who}</Text>
          </View>
          <SystemIcon icon={ChevronRight} color={c.meta} size={20} />
        </>
      )}
    </Pressable>
  );
}

/**
 * Bajo el precio: «Te cuesta $400.00 · ganas $640.00» (la ganancia en salvia, la pérdida en terracota y con su palabra),
 * o en mostrador «Anticipo para apartar (50 %): $520.00». El presupuesto de la clienta va debajo, si lo hay.
 */
export function PriceSummary({ draft, counter, depositPercent }: {
  draft: Pick<QuoteDraft, 'costCents' | 'finalPriceCents' | 'budgetCents'>; counter: boolean; depositPercent: number;
}) {
  const { c, t } = useSystem();
  const gain = gainLine(draft);
  const deposit = counterDeposit(draft.finalPriceCents, depositPercent);
  const over = draft.budgetCents !== null && draft.finalPriceCents !== null ? draft.finalPriceCents - draft.budgetCents : 0;
  return (
    <View style={styles.summary}>
      {counter ? (deposit ? (
        <Text testID="linea-anticipo" accessibilityLiveRegion="polite" style={[t.body, t.money, { color: c.meta }]}>
          {`Anticipo para apartar (${deposit.percent} %): `}<Text style={[styles.strong, { color: c.ink }]}>{deposit.amount}</Text>
        </Text>
      ) : null) : gain ? (
        <Text testID="linea-ganancia" accessibilityLiveRegion="polite" style={[t.body, t.money, { color: c.meta }]}>
          {`Te cuesta ${gain.cost} · ${gain.verb} `}<Text style={[styles.strong, { color: gain.loss ? c.terracota : c.salvia }]}>{gain.amount}</Text>
        </Text>
      ) : null}
      {draft.budgetCents !== null ? (
        <Text testID="quote-budget" style={[t.meta, t.money, { color: c.meta }]}>
          {`Presupuesto ${formatMoney(draft.budgetCents)}`}
          {over > 0 ? <Text style={[styles.strong, { color: c.terracota }]}>{` · te pasas ${formatMoney(over)}`}</Text> : null}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Las tarifas de la regla en chips de un toque, de tres en fondo y en una columna al 200 %. La elegida, en pizarra
 * tenue con palomita; con un precio escrito a mano ninguna, y arriba la nota con el precio al 100 %.
 */
export function TariffChips({ chips, note, onChoose, disabled = false }: {
  chips: TariffChip[]; note: string | null; onChoose: (factorId: string) => void; disabled?: boolean;
}) {
  const { c, t } = useSystem();
  const stacked = useTextScale() >= LARGE_TEXT;
  return (
    <View style={styles.tariffs}>
      {note ? <Text testID="nota-precio-manual" style={[t.meta, t.money, { color: c.meta }]}>{note}</Text> : null}
      <View accessibilityRole="radiogroup" accessibilityLabel="Precios de tu regla" style={[styles.chipGrid, stacked && styles.chipGridStacked]}>
        {chips.map((chip) => {
          const look = chipLook(c, chip.selected);
          return (
            <Pressable key={chip.key} accessibilityRole="radio" accessibilityLabel={`${chip.name}, ${chip.price}`}
              accessibilityState={{ checked: chip.selected, disabled }} disabled={disabled}
              onPress={() => { if (!chip.selected) onChoose(chip.factorId); }}
              style={[styles.tariff, stacked ? styles.tariffStacked : styles.tariffRow, { backgroundColor: look.background, opacity: disabled ? DISABLED_OPACITY : 1 }]}>
              {({ pressed }) => (
                <>
                  <Pressed on={pressed && !disabled} />
                  <View style={styles.tariffName}>
                    {look.check ? <SystemIcon icon={Check} color={look.text} size={16} /> : null}
                    <Text style={[t.metaStrong, t.money, styles.center, { color: look.text }]}>{chip.name}</Text>
                  </View>
                  <Text style={[t.metaStrong, t.money, styles.center, styles.bold, { color: look.text }]}>{chip.price}</Text>
                </>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Solo cuando hay insumos con precio de temporada (V6): una superficie con el interruptor. */
export function SeasonRow({ on, onChange, disabled }: { on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  const { c } = useSystem();
  return (
    <View style={[styles.season, { backgroundColor: c.surface }]}>
      <SystemSwitch label="Precios de temporada" value={on} onChange={onChange} disabled={disabled}
        hint={on ? 'Aplicado en insumos con precio en temporada' : 'Hay insumos con precio en temporada'} />
    </View>
  );
}

/** «Tamaño»: un segmentado de hasta tres; con más tamaños, chips que parten en renglones. */
export function SizeChoice({ options, value, onChange }: { options: readonly SegmentOption<string>[]; value: string; onChange: (value: string) => void }) {
  const { c, t } = useSystem();
  if (options.length <= 3) return <Segmented label="Tamaño" options={options} value={value} onChange={onChange} />;
  return (
    <View style={styles.choice}>
      <Text style={[t.label, { color: c.meta }]}>Tamaño</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Tamaño" style={styles.chipRow}>
        {options.map((option) => (
          <Chip key={option.value || 'original'} label={option.label} selected={option.value === value}
            onPress={() => { if (option.value !== value) onChange(option.value); }} />
        ))}
      </View>
    </View>
  );
}

/** «Motivo» del precio: chips de un toque y, con «Otro», el campo para escribirlo. */
export function ReasonChoice<T extends string>({ options, names, value, onChange, other, error }: {
  options: readonly T[]; names: Record<T, string>; value: T; onChange: (value: T) => void;
  other: { text: string; onChangeText: (text: string) => void } | null; error: string | null;
}) {
  const { c, t } = useSystem();
  return (
    <View style={styles.choice}>
      <Text style={[t.label, { color: c.meta }]}>Motivo del precio</Text>
      <View style={styles.chipRow}>
        {options.map((option) => (
          <Chip key={option || 'ninguno'} label={names[option]} selected={option === value} onPress={() => { if (option !== value) onChange(option); }} />
        ))}
      </View>
      {other ? <SystemField label="Escribe el motivo" value={other.text} onChangeText={other.onChangeText} /> : null}
      {error ? <EditorProblem>{error}</EditorProblem> : null}
    </View>
  );
}

/** «Receta» y, fuera de mostrador, lo que cuesta toda a la derecha. */
export function RecipeHeader({ cost, counter }: { cost: string; counter: boolean }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.recipeHeader}>
      <Text accessibilityRole="header" style={[t.label, { color: c.meta }]}>Receta</Text>
      {counter ? null : <Text style={[t.meta, t.money, { color: c.meta }]}>{`Te cuesta ${cost}`}</Text>}
    </View>
  );
}

export interface RecipeLineProps {
  line: MaterialLine;
  counter: boolean;
  /** Lo escrito en la cifra mientras no se lee como cantidad; si no, la cantidad de la línea. */
  text: string;
  invalid: boolean;
  /** Con una sola línea el − se detiene en un paso: la receta nunca queda vacía. */
  canRemove: boolean;
  disabled: boolean;
  onStep: (value: number) => void;
  onType: (text: string) => void;
  onChange: () => void;
  inputRef?: Ref<TextInput>;
  changeRef?: Ref<View>;
  first: boolean;
}

/**
 * Un renglón de la receta: el nombre (que abre «Cambiar»), lo que cuesta cada unidad y el subtotal; en mostrador solo
 * la cantidad. A la derecha el − y + de 48 con la cifra escrita; el − desde un paso quita la línea con «Deshacer».
 */
export function RecipeLine({ line, counter, text, invalid, canRemove, disabled, onStep, onType, onChange, inputRef, changeRef, first }: RecipeLineProps) {
  const { c, t } = useSystem();
  const stacked = useTextScale() >= LARGE_TEXT;
  const step = quantityStep(line);
  const qty = Number(line.qty);
  const unit = unitWord(line.measure === 'paquete' ? 'paquete' : line.recipeUnit, Number.isFinite(qty) ? qty : 1);
  const spoken = counter ? `Cambiar ${line.name}, ${lineQuantity(line)}` : `Cambiar ${line.name}, ${lineUnitPrice(line)}, ${lineSubtotal(line)}`;
  return (
    <View testID="renglon-receta" style={[styles.line, stacked && styles.lineStacked, !first && { borderTopWidth: 1, borderTopColor: c.line }]}>
      <Pressable ref={changeRef} accessibilityRole="button" accessibilityLabel={spoken} accessibilityState={{ disabled }} disabled={disabled}
        onPress={onChange} style={({ pressed }) => [styles.lineInfo, stacked && styles.lineInfoStacked, { backgroundColor: pressed && !disabled ? tonalOf(c) : 'transparent' }]}>
        <Text style={[t.rowTitle, { color: c.ink }]}>{line.name}</Text>
        {counter ? <Text style={[t.meta, t.money, { color: c.meta }]}>{lineQuantity(line)}</Text> : (
          <>
            <Text style={[t.meta, t.money, { color: c.meta }]}>{lineUnitPrice(line)}</Text>
            <Text style={[t.metaStrong, t.money, { color: c.ink }]}>{lineSubtotal(line)}</Text>
          </>
        )}
        {line.note ? <Text style={[t.meta, { color: c.meta }]}>{line.note}</Text> : null}
      </Pressable>
      <Stepper label={line.name} labelHidden unit={unit} value={Number.isFinite(qty) ? qty : step} step={step}
        min={canRemove ? 0 : step} disabled={disabled} onChange={onStep}
        input={{ text, onChangeText: onType, invalid, inputRef }} />
    </View>
  );
}

/** Un ajuste guardado en la receta (no lleva cantidad): su nombre y su importe. */
export function AdjustmentLine({ label, amount, first }: { label: string; amount: string; first: boolean }) {
  const { c, t } = useSystem();
  return (
    <View accessible accessibilityLabel={`${label}, ${amount}`} style={[styles.adjustment, !first && { borderTopWidth: 1, borderTopColor: c.line }]}>
      <Text style={[t.rowTitle, styles.shrink, { color: c.ink }]}>{label}</Text>
      <Text style={[t.value, t.money, { color: c.ink }]}>{amount}</Text>
    </View>
  );
}

/** «+ Agregar flor o insumo» al pie de la tarjeta de la receta, en el color de enlace. */
export function AddLineButton({ onPress, disabled, controlRef }: { onPress: () => void; disabled: boolean; controlRef?: Ref<View> }) {
  const { c, t } = useSystem();
  return (
    <Pressable ref={controlRef} accessibilityRole="button" accessibilityLabel="Agregar flor o insumo" accessibilityState={{ disabled }} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [styles.add, { borderTopColor: c.line, opacity: disabled ? DISABLED_OPACITY : 1, backgroundColor: pressed && !disabled ? tonalOf(c) : 'transparent' }]}>
      <SystemIcon icon={Plus} color={c.link} size={20} />
      <Text style={[t.rowTitle, { color: c.link }]}>Agregar flor o insumo</Text>
    </Pressable>
  );
}

/** La tarjeta de superficie que agrupa la receta. */
export function RecipeCard({ children }: { children: ReactNode }) {
  const { c } = useSystem();
  return <View testID="receta" style={[styles.recipe, { backgroundColor: c.surface }]}>{children}</View>;
}

/** Un aviso del editor con su arreglo a la mano: «El precio al 100 % cambió…» · «Usar $1,040.00». */
export function EditorNotice({ text, action }: { text: string; action?: { label: string; onPress: () => void; disabled?: boolean } }) {
  const { c, t } = useSystem();
  return (
    <View accessibilityLiveRegion="polite" style={[styles.notice, { backgroundColor: c.pizarraSoft }]}>
      <Text style={[t.meta, styles.shrink, { color: c.pizarra }]}>{text}</Text>
      {action ? <SystemButton level="terciario" inline label={action.label} onPress={action.onPress} disabled={action.disabled} /> : null}
    </View>
  );
}

/** Un problema que detiene el paso: en terracota, anunciado. */
export function EditorProblem({ children }: { children: string }) {
  const { c, t } = useSystem();
  return <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={[t.meta, { color: c.terracota }]}>{children}</Text>;
}

/**
 * La lista de flores e insumos de la hoja «Agregar» y «Cambiar»: buscador arriba; al cambiar, las alternativas del ramo
 * primero. Cada fila dice lo que cuesta la unidad; al agregar, la que ya está en la receta dice «+ 1».
 */
export function MaterialList({ materials, query, onQuery, useSeasonPrices, replacing, alternatives = [], inRecipe, onPick }: {
  materials: MaterialRecord[]; query: string; onQuery: (query: string) => void; useSeasonPrices: boolean;
  replacing?: MaterialLine; alternatives?: readonly string[]; inRecipe: ReadonlySet<string>; onPick: (item: MaterialRecord) => void;
}) {
  const { c, t } = useSystem();
  const matches = searchMaterials(materials.filter((item) => item.active && item.id !== replacing?.materialId), query);
  const options = [...matches.filter((item) => alternatives.includes(item.id)), ...matches.filter((item) => !alternatives.includes(item.id))];
  return (
    <View style={styles.sheetBody}>
      <SystemSearch value={query} onChangeText={onQuery} placeholder="Buscar flor o insumo" />
      <View>
        {options.map((item) => (
          <ListRow key={item.id} title={item.name} chevron={false}
            meta={lineUnitPrice(lineFromMaterial(item, replacing?.measure ?? 'unidad', '1', useSeasonPrices) as MaterialLine)}
            value={replacing ? 'Cambiar' : inRecipe.has(item.id) ? '+ 1' : 'Agregar'} onPress={() => onPick(item)} />
        ))}
      </View>
      {options.length === 0 ? <Text style={[t.body, { color: c.meta }]}>No encontré flores o insumos disponibles.</Text> : null}
    </View>
  );
}

/**
 * El cuerpo de la hoja «Nombre y clienta»: el nombre que sale en la tarjeta y la clienta, buscada o creada ahí mismo.
 * «Venta en tienda» sigue a la mano para cobrar sin clienta.
 */
export function IdentityForm({ title, titleError, onTitle, clients, clientId, query, onQuery, onPick, onCreate, creating, createError, counterSale }: {
  title: string; titleError: string | null; onTitle: (text: string) => void;
  clients: ClientRecord[]; clientId: string | null; query: string; onQuery: (query: string) => void;
  onPick: (id: string) => void; onCreate: (name: string) => void; creating: boolean; createError: string | null;
  counterSale: { onPress: () => void; disabled: boolean } | null;
}) {
  const { c, t } = useSystem();
  const found = searchClients(clients, query);
  const suggestion = newClientName(clients, query);
  return (
    <View style={styles.sheetBody}>
      <SystemField label="Nombre del ramo en la tarjeta" value={title} onChangeText={onTitle} error={titleError} />
      <Text accessibilityRole="header" style={[t.label, styles.clientsLabel, { color: c.meta }]}>Para</Text>
      <SystemSearch value={query} onChangeText={onQuery} placeholder="Buscar o crear clienta" />
      {createError ? <EditorProblem>{createError}</EditorProblem> : null}
      {suggestion && !creating ? <SearchCreateRow query={suggestion} onPress={() => onCreate(suggestion)} /> : null}
      <View>
        {found.map((client) => (
          <ListRow key={client.id} title={client.name} meta={client.phone ?? undefined} chevron={false}
            value={client.id === clientId ? 'Elegida' : undefined} onPress={() => onPick(client.id)} />
        ))}
      </View>
      {counterSale ? <SystemButton level="terciario" label="Venta en tienda" onPress={counterSale.onPress} disabled={counterSale.disabled} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: PRESSED_OVERLAY },
  shrink: { flexShrink: 1, minWidth: 0 },
  grow: { flex: 1, minWidth: 0, gap: 2 },
  strong: { fontFamily: families.sansSemibold },
  bold: { fontFamily: families.sansBold },
  center: { textAlign: 'center' },
  topBar: {
    minHeight: heights.bar, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    columnGap: spacing.s8, paddingHorizontal: spacing.s12,
  },
  back: { minHeight: heights.touch, flexDirection: 'row', alignItems: 'center', gap: spacing.s4, paddingRight: spacing.s12, borderRadius: radii.pill, flexShrink: 1 },
  counterPill: {
    minHeight: heights.touch, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.s12,
    borderRadius: radii.pill, overflow: 'hidden', flexShrink: 0,
  },
  counterBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: spacing.s4,
    paddingLeft: 14, paddingRight: spacing.s4, borderRadius: radii.field,
  },
  counterShow: { minHeight: heights.touch, justifyContent: 'center', paddingHorizontal: spacing.s8, borderRadius: radii.pill },
  identity: {
    minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: spacing.s12, paddingVertical: 10, paddingHorizontal: spacing.s12,
    borderRadius: radii.card, overflow: 'hidden',
  },
  photo: { width: 44, height: 55, borderRadius: 10, overflow: 'hidden' },
  summary: { gap: spacing.s4 },
  tariffs: { gap: 6 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  chipGridStacked: { flexDirection: 'column' },
  tariff: {
    minHeight: heights.field, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 6,
    borderRadius: radii.field, overflow: 'hidden',
  },
  // Tres por renglón: el ancho menos los dos huecos de 8, entre tres.
  tariffRow: { flexGrow: 1, flexBasis: '30%', minWidth: 0 },
  tariffStacked: { alignSelf: 'stretch' },
  tariffName: { flexDirection: 'row', alignItems: 'center', gap: spacing.s4 },
  season: { minHeight: heights.row, justifyContent: 'center', paddingVertical: spacing.s4, paddingHorizontal: 14, borderRadius: radii.card },
  recipeHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: spacing.s12 },
  recipe: { borderRadius: radii.card, paddingVertical: spacing.s4, paddingHorizontal: spacing.s16 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: spacing.s12 },
  lineStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  lineInfo: { flex: 1, minWidth: 0, gap: 2, minHeight: heights.touch, justifyContent: 'center', borderRadius: radii.field - spacing.s4 },
  lineInfoStacked: { alignSelf: 'stretch', flex: 0 },
  adjustment: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s12 },
  add: { minHeight: heights.field, flexDirection: 'row', alignItems: 'center', gap: spacing.s8, paddingHorizontal: spacing.s4, borderTopWidth: 1, borderRadius: radii.field - spacing.s4 },
  notice: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: spacing.s8,
    paddingVertical: spacing.s4, paddingLeft: 14, paddingRight: spacing.s4, borderRadius: radii.field,
  },
  choice: { gap: spacing.s4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  sheetBody: { gap: spacing.s12 },
  clientsLabel: { marginTop: spacing.s8 },
});
