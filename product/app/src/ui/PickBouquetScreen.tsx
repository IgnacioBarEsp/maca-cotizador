// Paso 2 de la cotización (#416, F2): elegir el ramo por su foto. Arriba, buscar, «Por presupuesto», que filtra la misma
// cuadrícula, y «Armar desde cero».
import { Flower2, Wallet } from 'lucide-react-native';
import { useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { BudgetOption } from '../../../shared/src/domain/budget';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { formatMoney, parseMoney } from '../catalog/format';
import type { ModelRecord } from '../catalog/repository';
import { budgetChoices } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { budgetOptionName, budgetOverTop } from './budgetOption';
import { catalogColumns } from './CatalogScreen';
import { BouquetGrid, useBack, useGridWidth } from './kit';
import { basePriceOf } from './labels';
import { AmountField } from './system/AmountField';
import { SystemButton } from './system/Button';
import { ActionChip, Chip } from './system/Chips';
import { Notice } from './system/Notice';
import { PhotoCard } from './system/PhotoCard';
import { SystemSearch } from './system/SearchField';
import { useSystem } from './system/SystemProvider';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';
import { useTextScale } from './textScale';
import { useImageSource } from './useImage';

export interface PickBouquetScreenProps {
  api: SessionApi;
  backLabel: string;
  onBack: () => void;
  query: string;
  onQuery: (query: string) => void;
  /** Lo que tiene la clienta, como se escribió; null mientras no se cotiza por presupuesto. */
  budget: string | null;
  onBudget: (budget: string | null) => void;
  onPick: (model: ModelRecord) => void;
  onPickBudget: (option: BudgetOption, budgetCents: number) => void;
  onScratch: (budgetCents: number | null) => void;
  onCatalog: () => void;
}

/** Lo escrito como presupuesto. Vacío es «todavía no»; lo que no se entiende no es «sin presupuesto». */
export function readBudget(budget: string | null): { cents: number | null; unreadable: boolean } {
  const cents = budget === null ? null : parseMoney(budget);
  return { cents, unreadable: budget !== null && budget.trim() !== '' && cents === null };
}

/** Los ramos de la cuadrícula: todos, o los que entran en el presupuesto; si ninguno entra, los más cercanos. */
export function bouquetChoices(api: Pick<SessionApi, 'catalog' | 'quoteData'>, query: string, budgetCents: number | null, unreadable = false) {
  const catalog = api.catalog;
  if (!catalog || unreadable) return { cards: [], closest: false };
  const search = normalizeName(query);
  const models = new Map(catalog.models.filter((model) => model.active && normalizeName(model.name).includes(search)).map((model) => [model.id, model]));
  if (!budgetCents) {
    return { closest: false, cards: [...models.values()].map((model) => {
      const price = basePriceOf(model, catalog.materials, catalog.factors);
      return { key: model.id, model, option: null, title: model.name, price: price === null ? 'Sin precio' : formatMoney(price), note: undefined };
    }) };
  }
  const { fits, closest } = budgetChoices(catalog, api.quoteData?.quotes ?? [], budgetCents);
  const inside = fits.filter(({ modelId }) => models.has(modelId));
  const options = inside.length > 0 ? inside : closest.filter(({ modelId }) => models.has(modelId));
  return { closest: inside.length === 0, cards: options.map((option) => {
    const model = models.get(option.modelId)!;
    const charge = inside.length > 0 ? option.chargeCents : option.fullCents;
    return {
      key: `${option.modelId}:${option.variantId ?? ''}`, model, option, title: budgetOptionName(model.name, option), price: formatMoney(charge),
      note: inside.length === 0 ? `Desde ${formatMoney(option.floorCents)}` : charge < option.fullCents ? `Normal ${formatMoney(option.fullCents)}` : undefined,
    };
  }) };
}

export function PickBouquetScreen({ api, backLabel, onBack, query, onQuery, budget, onBudget, onPick, onPickBudget, onScratch, onCatalog }: PickBouquetScreenProps) {
  const { c, t } = useSystem();
  const scale = useTextScale();
  const amount = useRef('');
  useBack(onBack, api.phase === 'lista');
  if (!api.catalog) return null;
  const hasModels = api.catalog.models.some(({ active }) => active);
  const { cents, unreadable } = readBudget(budget);
  const { cards, closest } = bouquetChoices(api, query, cents, unreadable);
  const said = !hasModels ? 'Aún no hay ramos. Agrégalos en tu Catálogo con su receta y aquí sale su precio.'
    : unreadable ? null
    : cards.length > 0 ? (closest && cents ? `Ningún ramo entra en ${formatMoney(cents)}. Estos son los más cercanos.` : null)
      : query.trim() ? `No encontré «${query.trim()}».` : 'A tus ramos les falta una flor o un insumo con precio. Revísalos en tu Catálogo.';
  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Elige un ramo</Text>
        <SystemSearch value={query} onChangeText={onQuery} placeholder="Buscar ramo" />
        <View style={styles.ways}>
          <Chip role="switch" icon={Wallet} label="Por presupuesto" selected={budget !== null} accessibilityHint="Muestra los ramos que entran en lo que tiene la clienta"
            onPress={() => { if (budget === null) onBudget(amount.current); else { amount.current = budget; onBudget(null); } }} />
          <ActionChip icon={Flower2} label="Armar desde cero" onPress={() => { if (!unreadable) onScratch(cents); }} />
        </View>
        {budget !== null ? (
          <AmountField label="¿Cuánto tiene la clienta?" value={budget} onChangeText={onBudget}
            error={!unreadable ? null : budgetOverTop(budget) ? 'El más alto es $9,999,999.99.' : 'Escríbelo así: 1250 o 1,250.50.'} />
        ) : null}
        {api.lockNote ? <Notice tone="ocre" text={api.lockNote} /> : null}
        {api.message ? <Notice tone="terracota" text={api.message} /> : null}
        {said ? <Text accessibilityLiveRegion="polite" style={[t.body, { color: c.meta }]}>{said}</Text> : null}
        {cards.length > 0 ? (
          <BouquetGrid columnsFor={(width) => catalogColumns(width, scale)}>
            {cards.map(({ key, model, option, title, price, note }) => (
              <BouquetCell key={key} api={api} model={model} title={title} price={price} note={note}
                onPress={() => { if (option && cents) onPickBudget(option, cents); else onPick(model); }} />
            ))}
          </BouquetGrid>
        ) : null}
        {!hasModels ? <SystemButton label="Ir al Catálogo" onPress={onCatalog} /> : null}
      </ScrollView>
    </View>
  );
}

export function BouquetCell({ api, model, ...card }: { api: SessionApi; model: ModelRecord; title: string; price: string; note?: string; onPress: () => void }) {
  const { uri, pending } = useImageSource(api, model.photoKey);
  return <PhotoCard {...card} uri={uri} pending={pending} style={{ width: useGridWidth() }} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
  ways: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
});
