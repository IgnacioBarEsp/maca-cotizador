// «Ramo especial» (#49, P-09 variante A, F-03): armar un ramo desde cero con las flores e insumos del catálogo.
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { searchMaterials } from '../../../shared/src/domain/catalog';
import { formatMoney, stepQuantity } from '../catalog/format';
import { pickQty, scratchFullCents, type ScratchPick } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import { unitWord } from './labels';
import { ActionFooter } from './system/ActionFooter';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SystemSearch } from './system/SearchField';
import { Stepper } from './system/Stepper';
import { useSystem } from './system/SystemProvider';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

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
  const { c, t } = useSystem();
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
  const step = (id: string, qty: string, up: boolean) => onChangePicks(setPick(picks, id, stepQuantity(pickQty(qty) ?? '0', 1, up ? 1 : -1) ?? '0'));

  return (
    <View style={[styles.page, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Armar desde cero</Text>
        {active.length > 0 ? <SystemSearch value={query} onChangeText={search} placeholder="Buscar flor o insumo" /> : null}
        {api.message !== '' && <Notice tone="terracota" text={api.message} />}
        {active.length === 0 ? <Text style={[t.body, { color: c.meta }]}>Aún no hay flores ni insumos. Agrégalos con su precio en tu Catálogo.</Text>
          : shown.length === 0 ? <Text style={[t.body, { color: c.meta }]}>{`No encontré «${query.trim()}» en tus flores e insumos.`}</Text> : (
            <View accessibilityRole="list" accessibilityLabel="Flores e insumos">
              {shown.map((material) => {
                const qty = amounts.get(material.id) ?? '0';
                return (
                  <ListRow key={material.id} title={material.name}
                    trailing={<Stepper label={material.name} labelHidden unit={unitWord(material.recipeUnit, Number(qty))} value={Number(pickQty(qty) ?? 0)} step={1} min={0}
                      onChange={(next) => step(material.id, qty, next > Number(pickQty(qty) ?? 0))}
                      input={{ text: qty, onChangeText: (text) => onChangePicks(setPick(picks, material.id, text)), invalid: unreadableQty(qty) }} />} />
                );
              })}
            </View>
          )}
      </ScrollView>
      <ActionFooter figure={formatMoney(fullCents ?? 0)} money="total" detail={budgetCents === null ? undefined : scratchBalance(budgetCents, fullCents)}
        detailTone={budgetCents !== null && (fullCents ?? 0) > budgetCents ? 'terracota' : 'meta'}
        action={{ label: 'Continuar', disabled: fullCents === null, reason: fullCents === null ? 'Elige una flor' : undefined, onPress: onNext }} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
});
