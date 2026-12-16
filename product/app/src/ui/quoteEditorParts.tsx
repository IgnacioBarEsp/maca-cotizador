// Las piezas del editor de la cotización (rehacer, paso 3): receta, hoja del precio, tamaño y hojas de insumos. La lógica
// vive en QuoteFlow.tsx; aquí solo se dibuja lo que esta recibe.
import { type ReactNode, type Ref } from 'react';
import { StyleSheet, Text, View, type TextInput } from 'react-native';
import { Plus } from 'lucide-react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { formatMoney } from '../catalog/format';
import type { MaterialRecord } from '../catalog/repository';
import type { QuoteDraft } from '../quote/repository';
import { unitWord } from './labels';
import { LARGE_TEXT, useTextScale } from './textScale';
import { gainLine, lineQuantity, quantityStep, type MaterialLine, type TariffChip } from './quoteEditorView';
import { Amount, AmountText, MoneyWord } from './system/AmountText';
import { SystemButton } from './system/Button';
import { Chip, Segmented, type SegmentOption } from './system/Chips';
import { Notice } from './system/Notice';
import { ListRow } from './system/ListRow';
import { SystemSearch } from './system/SearchField';
import { Stepper } from './system/Stepper';
import { SystemSwitch } from './system/Switch';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { Surface } from './system/Surface';
import { spacing } from './system/tokens';

/** En la hoja del precio: «Te cuesta $400.00 · tu ganancia: $640.00»; la pérdida, en rojo y con su palabra. */
export function PriceSummary({ draft }: { draft: Pick<QuoteDraft, 'costCents' | 'finalPriceCents'> }) {
  const { c, t } = useSystem();
  const gain = gainLine(draft);
  return gain ? (
    <Text testID="linea-ganancia" accessibilityLiveRegion="polite" style={[t.body, { color: c.meta }]}>
      {'Te cuesta '}<Amount>{gain.cost}</Amount>{' · '}
      {gain.loss ? <MoneyWord color={c.terracota}>{gain.verb}</MoneyWord> : gain.verb}{' '}<Amount>{gain.amount}</Amount>
    </Text>
  ) : null;
}

/** «Presupuesto $900.00», lo que dijo la clienta, y cuánto se pasa. */
export function BudgetLine({ draft }: { draft: Pick<QuoteDraft, 'finalPriceCents' | 'budgetCents'> }) {
  const { c, t } = useSystem();
  if (draft.budgetCents === null) return null;
  const over = draft.finalPriceCents === null ? 0 : draft.finalPriceCents - draft.budgetCents;
  return (
    <Text testID="quote-budget" style={[t.body, { color: c.meta }]}>
      {'Presupuesto '}<Amount>{formatMoney(draft.budgetCents)}</Amount>
      {over > 0 ? <><MoneyWord color={c.terracota}>{' · te pasas '}</MoneyWord><Amount>{formatMoney(over)}</Amount></> : null}
    </Text>
  );
}

/**
 * Las tarifas de la regla en chips de un toque, de tres en fondo y en una columna al 200 %. La elegida, en pizarra
 * tenue con palomita; con un precio escrito a mano ninguna, y arriba la nota con el precio al 100 %.
 */
export function TariffChips({ chips, onChoose, disabled = false }: {
  chips: TariffChip[]; onChoose: (factorId: string) => void; disabled?: boolean;
}) {
  const { c, t } = useSystem();
  const stacked = useTextScale() >= LARGE_TEXT;
  return (
    <View style={styles.tariffs}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Precios de tu regla" style={[styles.chipGrid, stacked && styles.chipGridStacked]}>
        {chips.map((chip) => (
          <Chip key={chip.key} role="radio" label={chip.name} detail={chip.price} selected={chip.selected} disabled={disabled}
            onPress={() => { if (!chip.selected) onChoose(chip.factorId); }}
            style={stacked ? styles.tariffStacked : styles.tariffRow} />
        ))}
      </View>
    </View>
  );
}

/** Solo cuando hay insumos con precio de temporada (V6): una superficie del sistema con el interruptor. */
export function SeasonRow({ on, onChange, disabled }: { on: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <Surface>
      <SystemSwitch label="Precios de temporada" value={on} onChange={onChange} disabled={disabled}
        hint={on ? 'Aplicado en insumos con precio en temporada' : 'Hay insumos con precio en temporada'} />
    </Surface>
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

export function RecipeHeader() {
  const { c, t } = useSystem();
  return <Text accessibilityRole="header" style={[t.sectionTitle, { color: c.ink }]}>Receta</Text>;
}

export interface RecipeLineProps {
  line: MaterialLine;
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
}

/**
 * Un renglón de la receta: el nombre, que abre «Cambiar», la cantidad y el − y + de 48 con la cifra escrita. Sin costos:
 * la clienta puede estar viendo (rehacer, paso 3). El − desde un paso quita la línea con «Deshacer».
 */
export function RecipeLine({ line, text, invalid, canRemove, disabled, onStep, onType, onChange, inputRef, changeRef }: RecipeLineProps) {
  const step = quantityStep(line);
  const qty = Number(line.qty);
  const unit = unitWord(line.measure === 'paquete' ? 'paquete' : line.recipeUnit, Number.isFinite(qty) ? qty : 1);
  const figures = [lineQuantity(line)];
  return (
    <ListRow testID="renglon-receta" controlRef={changeRef} title={line.name} meta={line.note ? [...figures, line.note] : figures}
      chevron={false} onPress={onChange} disabled={disabled} accessibilityLabel={['Cambiar ' + line.name, ...figures].join(', ')}
      trailing={(
        <Stepper label={line.name} labelHidden unit={unit} value={Number.isFinite(qty) ? qty : step} step={step}
          min={canRemove ? 0 : step} disabled={disabled} onChange={onStep}
          input={{ text, onChangeText: onType, invalid, inputRef }} />
      )} />
  );
}

/** Un ajuste guardado en la receta (no lleva cantidad): su nombre y su importe. */
export function AdjustmentLine({ label, amount }: { label: string; amount: string }) {
  return <ListRow title={label} value={amount} />;
}

/** «+ Agregar flor o insumo» al pie de la receta; en el tope de renglones dice por qué ya no agrega. */
export function AddLineButton({ onPress, disabled, reason, controlRef }: { onPress: () => void; disabled: boolean; reason?: string; controlRef?: Ref<View> }) {
  return <SystemButton level="terciario" icon={Plus} label="Agregar flor o insumo" onPress={onPress} disabled={disabled} reason={reason} controlRef={controlRef} />;
}

/** Un aviso del editor con su arreglo a la mano: «El precio al 100 % cambió…» · «Usar $1,040.00». */
export function EditorNotice({ text, action }: { text: string; action?: { label: string; onPress: () => void; disabled?: boolean } }) {
  return <Notice text={text} action={action} />;
}

/** Un problema que detiene el paso: en terracota, anunciado. */
export function EditorProblem({ children }: { children: string }) {
  const { c, t } = useSystem();
  return <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={[t.meta, { color: c.terracota }]}>{children}</Text>;
}

/** La lista de la hoja «Agregar» y «Cambiar»: buscador y, al cambiar, las alternativas del ramo primero. Sin costos. */
export function MaterialList({ materials, query, onQuery, replacing, alternatives = [], inRecipe, onPick }: {
  materials: MaterialRecord[]; query: string; onQuery: (query: string) => void;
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
            value={replacing ? 'Cambiar' : inRecipe.has(item.id) ? '+ 1' : 'Agregar'} onPress={() => onPick(item)} />
        ))}
      </View>
      {options.length === 0 ? <Text style={[t.body, { color: c.meta }]}>No encontré flores o insumos disponibles.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tariffs: { gap: spacing.s8 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  chipGridStacked: { flexDirection: 'column' },
  // Tres por renglón: el ancho menos los dos huecos de 8, entre tres.
  tariffRow: { flexGrow: 1, flexBasis: '30%', minWidth: 0 },
  tariffStacked: { alignSelf: 'stretch' },
  choice: { gap: spacing.s4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  sheetBody: { gap: spacing.s12 },
});
