// «Por presupuesto» (#48, P-09 variante A): la clienta dice cuánto tiene y debajo salen los ramos que entran.
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { BudgetOption } from '../../../shared/src/domain/budget';
import { formatMoney, parseMoney } from '../catalog/format';
import { budgetChoices } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { bouquetFor, Icon } from './art';
import { BackBar, Body, Empty, Notice, Photo, Screen, Tap, Title, useBack } from './kit';
import { cappedSize, ONE_LINE_MAX_SCALE } from './textScale';
import { color, fontAssets, space, TARGET, textInputTarget, type } from './theme';
import { useImageSource } from './useImage';

// How wide the amount field grows: 220 px at 100 %, and as much more as the amount grows with the text.
const AMOUNT_FIELD_MOST = Math.round(220 * ONE_LINE_MAX_SCALE);

/** «Ramo Luna · Grande»: the size goes in the name, because MACA defined it (P-09, round 2). */
export function budgetOptionName(name: string, option: Pick<BudgetOption, 'variantLabel'>): string {
  return option.variantLabel ? `${name} · ${option.variantLabel}` : name;
}

/**
 * The figure on the right of a row: what the florist charges. For a bouquet that fits it is the charge (the budget or
 * the 100 %, whichever is lower); for one that doesn't, its price al 100 % (Orquestador, #48).
 */
export function budgetOptionFigure(option: BudgetOption, fits: boolean): number {
  return fits ? option.chargeCents : option.fullCents;
}

/**
 * One line under the name. Charged at 100 %: «ganas $540.00 · último $920.00». Charged at the budget:
 * «normal $1,040.00 · ganas $500.00 · último $920.00», so the big figure is never read as the price of the row
 * (P-09, round 2). A bouquet that doesn't fit: «desde $350.00».
 */
export function budgetOptionDetail(option: BudgetOption, fits: boolean): string {
  if (!fits) return `desde ${formatMoney(option.floorCents)}`;
  const parts = [`ganas ${formatMoney(option.gainCents)}`];
  if (option.chargeCents < option.fullCents) parts.unshift(`normal ${formatMoney(option.fullCents)}`);
  if (option.lastChargedCents !== null) parts.push(`último ${formatMoney(option.lastChargedCents)}`);
  return parts.join(' · ');
}

export function BudgetScreen({ api, amount, onChangeAmount, onBack, onPick, onScratch, backLabel = 'Cotizar' }: {
  api: SessionApi; amount: string; onChangeAmount: (text: string) => void; onBack: () => void;
  onPick: (option: BudgetOption, budgetCents: number) => void;
  /** «Armar uno desde cero» (#49): «Ramo especial» with this amount. */
  onScratch?: (budgetCents: number) => void; backLabel?: string;
}) {
  const [amountWidth, setAmountWidth] = useState(0);
  useBack(onBack, api.phase === 'lista');
  const catalog = api.catalog;
  if (!catalog) return null;
  const budgetCents = parseMoney(amount);
  const hasModels = catalog.models.some((model) => model.active);
  const { fits, closest } = budgetCents !== null && budgetCents > 0
    ? budgetChoices(catalog, api.quoteData?.quotes ?? [], budgetCents)
    : { fits: [], closest: [] };
  const names = new Map(catalog.models.map((model) => [model.id, model]));
  const written = budgetCents !== null && budgetCents > 0;

  return (
    <View style={styles.page}>
      <BackBar label={backLabel} onPress={onBack} />
      <Screen>
        <Title>Por presupuesto</Title>
        <View style={styles.amountEntry}>
          <Text aria-hidden maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={[styles.amountType, styles.measure]}
            onLayout={({ nativeEvent }) => setAmountWidth(nativeEvent.layout.width)}>{'$' + (amount || '0')}</Text>
          <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={styles.amountType}>$</Text>
          <TextInput maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} value={amount} onChangeText={onChangeAmount} autoFocus keyboardType="decimal-pad" inputMode="decimal" enterKeyHint="done"
            selectTextOnFocus accessibilityLabel="Cuánto tiene la clienta" placeholder="0" placeholderTextColor={color.muted}
            style={[styles.amountType, styles.amountInput, { width: Math.max(TARGET, Math.min(AMOUNT_FIELD_MOST, Math.ceil(amountWidth) - 8)) }]} />
          <View style={[styles.underline, { width: Math.min(AMOUNT_FIELD_MOST + 20, amountWidth + 2) }]} />
          <Icon name="pencil" size={14} />
        </View>
        {api.message !== '' && <Notice tone="warn">{api.message}</Notice>}
        {!hasModels ? (
          <Empty title="Aún no hay ramos">
            <Body muted center>Agrega un ramo con su receta en «Catálogo» para cotizarlo aquí.</Body>
          </Empty>
        ) : !written ? (
          <Body muted>Escribe cuánto tiene la clienta. Debajo salen los ramos que entran, del más cercano al más lejano.</Body>
        ) : fits.length > 0 ? (
          <>
            <View accessibilityRole="list" accessibilityLabel={`Ramos que entran en ${formatMoney(budgetCents)}`}>
              {fits.map((option, index) => {
                const model = names.get(option.modelId)!;
                return <BudgetRow key={`${option.modelId}:${option.variantId ?? ''}`} api={api} photoKey={model.photoKey} modelId={model.id}
                  name={budgetOptionName(model.name, option)} option={option} fits first={index === 0} onPress={() => onPick(option, budgetCents)} />;
              })}
            </View>
            {onScratch && <ScratchLink onPress={() => onScratch(budgetCents)} />}
          </>
        ) : closest.length > 0 ? (
          <>
            <Body>Ningún ramo entra en {formatMoney(budgetCents)}. Los más cercanos:</Body>
            <View accessibilityRole="list" accessibilityLabel="Los ramos más cercanos">
              {closest.map((option, index) => {
                const model = names.get(option.modelId)!;
                return <BudgetRow key={`${option.modelId}:${option.variantId ?? ''}`} api={api} photoKey={model.photoKey} modelId={model.id}
                  name={budgetOptionName(model.name, option)} option={option} fits={false} first={index === 0} onPress={() => onPick(option, budgetCents)} />;
              })}
            </View>
            {onScratch && <ScratchLink onPress={() => onScratch(budgetCents)} />}
          </>
        ) : (
          <Empty title="Aún no hay ramos con precio">
            <Body muted center>Revisa las recetas en «Catálogo»: a estos ramos les falta una flor o un insumo con precio.</Body>
          </Empty>
        )}
      </Screen>
    </View>
  );
}

/** «Armar uno desde cero ›»: the amount goes to «Ramo especial», where the sum says how much is left (P-09, round 2). */
function ScratchLink({ onPress }: { onPress: () => void }) {
  return (
    <Tap instant onPress={onPress} accessibilityLabel="Armar uno desde cero" style={styles.scratch}>
      <Text style={styles.scratchText}>Armar uno desde cero</Text>
      <Icon name="chevron" size={16} tint={color.blue} />
    </Tap>
  );
}

function BudgetRow({ api, photoKey, modelId, name, option, fits, first, onPress }: {
  api: SessionApi; photoKey: string | null | undefined; modelId: string; name: string; option: BudgetOption;
  fits: boolean; first: boolean; onPress: () => void;
}) {
  const { uri, pending } = useImageSource(api, photoKey);
  const detail = budgetOptionDetail(option, fits);
  const figure = formatMoney(budgetOptionFigure(option, fits));
  return (
    <Tap onPress={onPress} accessibilityLabel={`${name}, ${figure}, ${detail}`} style={[styles.row, !first && styles.divider]}>
      <Photo uri={uri} pending={pending} fallback={bouquetFor(modelId)} height={56} style={styles.photo} />
      <View style={styles.rowText}>
        <View style={styles.rowTop}>
          <Text style={[type.title, styles.name]}>{name}</Text>
          <Text style={type.title}>{figure}</Text>
        </View>
        <Text style={type.small}>{detail}</Text>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  scratch: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: space.xs, marginTop: space.sm },
  scratchText: { ...type.button, color: color.blue },
  page: { flex: 1, backgroundColor: color.cream },
  amountEntry: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: space.sm },
  // The amount stays on one line: it grows at most to 1.2× with the text, like the quote price (#190).
  amountType: { fontFamily: fontAssets.serif, fontSize: cappedSize(40, ONE_LINE_MAX_SCALE), color: color.ink },
  amountInput: { ...textInputTarget, padding: 0, marginRight: space.xs },
  measure: { position: 'absolute', opacity: 0, left: 0, top: 0, pointerEvents: 'none' },
  underline: { position: 'absolute', bottom: 0, left: 0, borderBottomWidth: 1, borderBottomColor: color.clientEditable },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm, minHeight: TARGET },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  photo: { width: 56, borderRadius: 10 },
  rowText: { flex: 1, gap: 2 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', columnGap: space.sm },
  name: { flexShrink: 1 },
});
