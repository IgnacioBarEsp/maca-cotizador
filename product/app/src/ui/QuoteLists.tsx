import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { formatMoney, formatShopDate } from '../catalog/format';
import type { ModelRecord } from '../catalog/repository';
import { displayQuoteState, filterQuotes, HISTORY_FILTERS, type HistoryFilter } from '../quote/history';
import type { QuoteRecord } from '../quote/repository';
import { quoteOrder } from '../order/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import { LOCAL_AUTHOR, type SessionApi } from '../shell/useSession';
import { CatalogRamoCard, catalogColumns } from './CatalogScreen';
import { authorLabel, basePriceOf, recipeSummary, unreadableText } from './labels';
import { Icon } from './art';
import { BackBar, Body, BouquetGrid, displayTitle, Empty, ListItem, Notice, Screen, SearchBox, Tap, Title, useBack, useGridWidth } from './kit';
import { TitleFilter } from './OrderKit';
import { color, fontAssets, space, TARGET, type } from './theme';
import { TITLE_MAX_SCALE, useTextScale } from './textScale';

const FILTER_TITLES: Record<HistoryFilter, string> = {
  pendientes: 'Pendientes',
  todas: 'Todas las cotizaciones',
  enviada: 'Por responder',
  aceptada: 'Aceptadas',
  rechazada: 'Rechazadas',
  vencida: 'Vencidas',
  cancelada: 'Canceladas',
  borrador: 'Borradores',
};

const STATUS_LABELS = {
  borrador: 'Borrador',
  enviada: 'Por responder',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
  vencida: 'Vencida',
} as const;

// #204, alternative B: the state opens the second line as one more word; only an expired quote is gold, as in the prototype.
function stateOf(state: keyof typeof STATUS_LABELS) {
  return { label: STATUS_LABELS[state], tone: state === 'vencida' ? 'gold' as const : 'neutral' as const };
}

/** «Desde un ramo» shows the Catálogo B photo card, sized by the grid column (#204, alternative B). */
function PickerCard(props: { api: SessionApi; model: ModelRecord; price: number | null; detail: string; onPress: () => void }) {
  return <CatalogRamoCard {...props} width={useGridWidth()} />;
}

function shortDay(createdAt: string, now: Date): string {
  return formatShopDate(new Date(createdAt), now);
}

export function BouquetPicker({ api, onPick, onBack, title = 'Desde un ramo', backLabel = 'Cotizar' }: {
  api: SessionApi; onPick: (model: ModelRecord) => void; onBack: () => void; title?: string; backLabel?: string;
}) {
  const [query, setQuery] = useState('');
  // Same columns as Catálogo B: with large text a phone shows one card per row (#204, review m7).
  const fontScale = useTextScale();
  useBack(onBack, api.phase === 'lista');
  const catalog = api.catalog;
  if (!catalog) return null;
  const search = normalizeName(query);
  const ramos = catalog.models.filter((model) => model.active && normalizeName(model.name).includes(search));

  return (
    <View style={styles.page}>
      <BackBar label={backLabel} onPress={onBack} />
      <Screen>
        <Title>{title}</Title>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Busca un ramo" />
        {api.message !== '' && <Notice tone="warn">{api.message}</Notice>}
        {ramos.length === 0 ? (
          <Empty title={search ? 'No encontré ese ramo' : 'Aún no hay ramos'}>
            <Body muted center>{search ? 'Prueba con otro nombre.' : 'Agrega un ramo con su receta en «Catálogo» para cotizarlo aquí.'}</Body>
          </Empty>
        ) : (
          <BouquetGrid columnsFor={(width) => catalogColumns(width, fontScale)}>
            {ramos.map((model) => (
              <PickerCard key={model.id} api={api} model={model} price={basePriceOf(model, catalog.materials, catalog.factors)} detail={recipeSummary(model, catalog.materials)} onPress={() => onPick(model)} />
            ))}
          </BouquetGrid>
        )}
      </Screen>
    </View>
  );
}

export function QuoteList({ api, quotes, onOpen, now = new Date() }: {
  api: SessionApi; quotes: QuoteRecord[]; onOpen: (quote: QuoteRecord) => void; now?: Date;
}) {
  const clients = new Map(api.quoteData?.clients.map((client) => [client.id, client.name]));
  return (
    <View style={styles.list}>
      {quotes.map((quote) => {
        const client = clients.get(quote.clientId ?? '') ?? 'Sin cliente';
        const date = formatShopDate(new Date(quote.createdAt), now);
        const author = authorLabel(quote.createdBy, api.session?.author, LOCAL_AUTHOR);
        const price = quote.finalPriceCents === null ? 'Sin precio final' : formatMoney(quote.finalPriceCents);
        return (
          <ListItem
            key={quote.id}
            title={quote.title}
            detail={`${client} · ${price}\n${author} · ${date}`}
            state={stateOf(displayQuoteState(quote, now))}
            onPress={() => onOpen(quote)}
          />
        );
      })}
    </View>
  );
}

export function QuoteHistoryScreen({ api, onBack, onOpen, active, initialFilter = 'enviada', backLabel = 'Cotizar', withoutOrder = false }: {
  api: SessionApi; onBack: () => void; onOpen: (quote: QuoteRecord) => void; active: boolean;
  initialFilter?: HistoryFilter; backLabel?: string;
  /** From Pedidos (P-37 A, #353): «Aceptadas» lists only the ones still waiting for their order. */
  withoutOrder?: boolean;
}) {
  const [filter, setFilter] = useState<HistoryFilter>(initialFilter);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const now = useQuoteClock(active);
  useBack(() => (menuOpen ? setMenuOpen(false) : onBack()), active && api.phase === 'lista');
  const clients = new Map(api.quoteData?.clients.map((client) => [client.id, client.name]));
  const bouquets = new Map(api.catalog?.models.map((model) => [model.id, model.name]));
  const orders = api.orderData?.orders ?? [];
  const quotes = filterQuotes(api.quoteData?.quotes ?? [], query, filter, now, clients, bouquets)
    .filter((quote) => !withoutOrder || filter !== 'aceptada' || !quoteOrder(quote.id, orders, api.conflicts, api.failed)?.order);
  const searching = query.trim() !== '';

  return (
    <View style={styles.page}>
      <BackBar label={backLabel} onPress={onBack} />
      <Screen contentStyle={styles.content}>
        <TitleFilter
          label={FILTER_TITLES[filter]}
          accessibilityLabel={`Filtrar cotizaciones: ${FILTER_TITLES[filter]}`}
          groupLabel="Estado de cotizaciones"
          open={menuOpen}
          onToggle={() => setMenuOpen((open) => !open)}
          options={HISTORY_FILTERS}
          value={filter}
          names={FILTER_TITLES}
          onSelect={(option) => { setFilter(option); setMenuOpen(false); }}
          titleStyle={displayTitle}
          titleMaxScale={TITLE_MAX_SCALE}
        />
        <SearchBox focusFrame value={query} onChangeText={setQuery} placeholder="Clienta o ramo" />
        {(api.quoteData?.unreadable ?? 0) > 0 && <Notice tone="warn">{unreadableText(api.quoteData?.unreadable ?? 0)}</Notice>}
        {quotes.length ? (
          <View style={styles.rows}>
            {quotes.map((quote, index) => {
              const state = displayQuoteState(quote, now);
              const client = clients.get(quote.clientId ?? '');
              const showState = filter === 'todas' || filter === 'pendientes' || (searching && state !== filter);
              const partner = quote.createdBy && api.session?.author && quote.createdBy !== api.session.author ? 'La hizo tu socia' : null;
              const detail = [client, shortDay(quote.createdAt, now), showState ? STATUS_LABELS[state] : null, partner].filter(Boolean).join(' · ');
              const price = quote.finalPriceCents === null ? 'Sin precio' : formatMoney(quote.finalPriceCents);
              return (
                <Tap key={quote.id} wide instant accessibilityLabel={`${quote.title}, ${detail}, ${price}`}
                  style={[styles.historyRow, index > 0 && styles.rowBorder]} onPress={() => onOpen(quote)}>
                  <View style={styles.rowCopy}>
                    <Text style={styles.rowTitle}>{quote.title}</Text>
                    <Text style={type.small}>{detail}</Text>
                  </View>
                  <Text style={styles.rowPrice}>{price}</Text>
                  {/* P-41 (#353): opened from «Apartar un pedido», each row leads on to reserve its order. */}
                  {withoutOrder && <View style={styles.rowChevron}><Icon name="chevron" size={15} tint={color.muted} /></View>}
                </Tap>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyWrap}>
            <Body muted>{searching ? 'No hay cotizaciones con esa búsqueda.' : 'No hay cotizaciones en este estado.'}</Body>
          </View>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.md },
  list: { gap: space.sm },
  rows: { borderTopWidth: 1, borderColor: color.line },
  historyRow: { minHeight: TARGET + 8, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md, paddingVertical: space.sm },
  rowBorder: { borderTopWidth: 1, borderTopColor: color.line },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontFamily: fontAssets.serif, fontSize: 18, lineHeight: 24, color: color.ink },
  rowPrice: { flexShrink: 0, fontFamily: fontAssets.sansSemibold, fontSize: 18, lineHeight: 24, color: color.ink, fontVariant: ['tabular-nums'] },
  rowChevron: { alignSelf: 'center' },
  emptyWrap: { paddingVertical: space.lg },
});
