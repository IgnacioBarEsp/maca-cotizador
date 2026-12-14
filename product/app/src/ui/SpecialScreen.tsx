// «Ramo especial» (#49, P-09 variante A, F-03): armar un ramo desde cero con las flores e insumos del catálogo.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { formatMoney, keepTogether } from '../catalog/format';
import { pickQty, scratchFullCents, type ScratchPick } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Empty, Notice, RecipeRow, Screen, SearchBox, Stepper, Tap, Title, useBack } from './kit';
import { theUnit, unitPriceCents, unitWord } from './labels';
import { cappedSize, ONE_LINE_MAX_SCALE } from './textScale';
import { color, fontAssets, space, TARGET, type } from './theme';

/**
 * Under the total, when the amount came from «Por presupuesto»: «Quedan $125.20» or «Te pasas $93.20» (P-09, round 2).
 * Exactly at the amount it says «Justo en $900.00».
 */
export function scratchBalance(budgetCents: number, fullCents: number | null): string {
  const total = fullCents ?? 0;
  if (total === budgetCents) return `Justo en ${formatMoney(budgetCents)}`;
  return total < budgetCents ? `Quedan ${formatMoney(budgetCents - total)}` : `Te pasas ${formatMoney(total - budgetCents)}`;
}

/**
 * The picks with a new amount for one flower, as typed: it goes to the end the first time and keeps its place after.
 * What the box shows is kept as written («0», «0.», «.5»), so typing 0.5 does not end in 5; an amount of 0 does not
 * count in the recipe nor in the sum, and + brings it back in its place (revisión nube #49, M1).
 */
export function setPick(picks: readonly ScratchPick[], materialId: string, qty: string): ScratchPick[] {
  const first = picks.findIndex((pick) => pick.materialId === materialId);
  if (first === -1) return qty.trim() === '' ? [...picks] : [...picks, { materialId, qty }];
  // A flower that came twice stays once, in its first place: the new amount is not given to each (re-revisión nube #49, m-N1).
  return picks.flatMap((pick, index) => pick.materialId !== materialId ? [pick] : index === first ? [{ materialId, qty }] : []);
}

/**
 * Whether the box shows an amount that does not count and is not on its way to one: «1.23456789», «1234567890», letters.
 * Empty, 0 and «.» while typing are not marked (re-revisión nube #49, m-N3), as the editor marks its own (QuoteFlow).
 */
export function unreadableQty(qty: string): boolean {
  const typed = qty.trim();
  return typed !== '' && typed !== '.' && Number(typed) !== 0 && pickQty(typed) === null;
}

/** The flowers that count: picked with an amount above 0, in the order picked. */
export function pickedIds(picks: readonly ScratchPick[]): string[] {
  return picks.flatMap((pick) => pickQty(pick.qty) === null ? [] : [pick.materialId]);
}

/**
 * The list in the order it shows: what was picked when the screen opened or the search last changed rises to the top,
 * in the order it was picked; the rest keeps the catalog's order (P-09, la tira). A flower picked meanwhile does not
 * move, so the next tap lands on the same row (Orquestador, Edge review of #49).
 */
export function listOrder<T extends { id: string }>(materials: readonly T[], risen: readonly string[]): T[] {
  const order = new Map(risen.map((id, index) => [id, index]));
  return materials.slice().sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
}

export function SpecialScreen({ api, picks, query, budgetCents, useSeasonPrices = false, backLabel, onChangePicks, onChangeQuery, onBack, onNext }: {
  api: SessionApi; picks: readonly ScratchPick[]; query: string; budgetCents: number | null;
  /** The draft «Seguir» reopens is in season prices: the sum and the balance count them, as the editor (m-N2). */
  useSeasonPrices?: boolean; backLabel: string;
  onChangePicks: (picks: ScratchPick[]) => void; onChangeQuery: (query: string) => void; onBack: () => void; onNext: () => void;
}) {
  useBack(onBack, api.phase === 'lista');
  // Rows only move when the screen opens or the search changes, never under the finger.
  const [risen, setRisen] = useState(() => pickedIds(picks));
  const search = (next: string) => {
    setRisen(pickedIds(picks));
    onChangeQuery(next);
  };
  const catalog = api.catalog;
  if (!catalog) return null;
  const active = catalog.materials.filter((material) => material.active);
  const amounts = new Map(picks.map((pick) => [pick.materialId, pick.qty]));
  const shown = listOrder(searchMaterials(active, query), risen);
  const fullCents = scratchFullCents(catalog.materials, catalog.factors, picks, useSeasonPrices);
  const ready = fullCents !== null;

  return (
    <View style={styles.page}>
      <BackBar label={backLabel} onPress={onBack} />
      <Screen footer={(
        <View style={styles.footer} testID="special-footer">
          <View style={styles.sum}>
            <Text style={styles.total} maxFontSizeMultiplier={ONE_LINE_MAX_SCALE}>{formatMoney(fullCents ?? 0)}</Text>
            <Text style={type.small}>{`al ${keepTogether('100 %')}`}</Text>
            {budgetCents !== null && (
              <Text style={[type.small, styles.balance]} testID="special-balance" accessibilityLiveRegion="polite">
                {scratchBalance(budgetCents, fullCents)}
              </Text>
            )}
          </View>
          <Tap instant style={styles.next} disabled={!ready} onPress={onNext}
            accessibilityLabel={ready ? `Seguir con ${formatMoney(fullCents)} al 100 %` : 'Seguir, elige al menos una flor o insumo'}>
            <Text style={[styles.nextText, !ready && styles.nextDisabled]}>Seguir</Text>
          </Tap>
        </View>
      )}>
        <Title>Ramo especial</Title>
        <SearchBox plain value={query} onChangeText={search} placeholder="Busca una flor o insumo" />
        {api.message !== '' && <Notice tone="warn">{api.message}</Notice>}
        {active.length === 0 ? (
          <Empty title="Aún no hay flores ni insumos">
            <Body muted center>Agrega tus flores e insumos con su precio en «Catálogo» para armar un ramo aquí.</Body>
          </Empty>
        ) : shown.length === 0 ? (
          <Body muted>{`No encontré «${query.trim()}» en tus flores e insumos.`}</Body>
        ) : (
          <View accessibilityRole="list" accessibilityLabel="Flores e insumos">
            {shown.map((material, index) => {
              const qty = amounts.get(material.id) ?? '0';
              return (
                <RecipeRow key={material.id} plain first={index === 0} name={material.name}
                  detail={`${formatMoney(unitPriceCents(material))} ${theUnit(material.recipeUnit)}`}
                  stepper={<Stepper allowZero value={qty} step={1} name={material.name} unit={unitWord(material.recipeUnit, Number(qty))}
                    invalid={unreadableQty(qty)} onChange={(next) => onChangePicks(setPick(picks, material.id, next))} />} />
              );
            })}
          </View>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.cream },
  footer: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.sm,
    paddingHorizontal: space.xl, paddingVertical: space.xs, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.cream,
  },
  sum: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.xs, flexShrink: 1 },
  // The sum stays on one line: it grows at most to 1.2× with the text, like the quote price (#190).
  total: { fontFamily: fontAssets.serif, fontSize: cappedSize(24, ONE_LINE_MAX_SCALE), color: color.ink },
  balance: { fontFamily: fontAssets.sansSemibold, color: color.text },
  next: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  nextText: { ...type.button, color: color.blue },
  nextDisabled: { color: color.muted },
});
