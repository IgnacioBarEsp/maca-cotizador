import { useState } from 'react';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { StyleSheet, View } from 'react-native';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { localDate } from '../../../shared/src/domain/quote';
import { formatMoney } from '../catalog/format';
import type { ModelRecord } from '../catalog/repository';
import { quoteOrder } from '../order/repository';
import { displayQuoteState, filterQuotes, HISTORY_FILTERS, type HistoryFilter } from '../quote/history';
import type { QuoteRecord } from '../quote/repository';
import { cardPhotoKey } from '../quote/share';
import { useQuoteClock } from '../quote/useQuoteClock';
import { LOCAL_AUTHOR, type SessionApi } from '../shell/useSession';
import { RamoCard } from './CatalogScreen';
import { bouquetFor } from './art';
import { authorLabel, unreadableText } from './labels';
import { AmountPanel, BackBar, Body, BouquetGrid, Button, Card, Empty, ListItem, Notice, Photo, Row, Screen, SearchBox, Tag, Title, useBack } from './kit';
import { basePriceOf, recipeSummary } from './labels';
import { color, space } from './theme';
import { useImage } from './useImage';
import { OrderDisclosure, OrderEmpty, PaperSegments } from './OrderKit';

const STATE_NAMES = {
  todas: 'Todas',
  borrador: 'Borradores',
  enviada: 'Enviadas',
  aceptada: 'Aceptadas',
  rechazada: 'Rechazadas',
  cancelada: 'Canceladas',
  vencida: 'Vencidas',
};
const QUICK_FILTERS = ['todas', 'enviada', 'aceptada'] as const;
const OTHER_FILTERS = HISTORY_FILTERS.filter((state) => !QUICK_FILTERS.some((quick) => quick === state));
const STATUS_LABELS = {
  borrador: 'Borrador',
  enviada: 'Enviada',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
  vencida: 'Vencida',
};

export function BouquetPicker({ api, onPick, onBack, title = 'Desde un ramo', backLabel = 'Cotizar' }: {
  api: SessionApi; onPick: (model: ModelRecord) => void; onBack: () => void; title?: string; backLabel?: string;
}) {
  const [query, setQuery] = useState('');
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
          <BouquetGrid>
            {ramos.map((model) => (
              <RamoCard key={model.id} api={api} model={model} price={basePriceOf(model, catalog.materials, catalog.factors)} detail={recipeSummary(model, catalog.materials)} onPress={() => onPick(model)} />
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
        const date = localDate(new Date(quote.createdAt)).split('-').reverse().join('/');
        const author = authorLabel(quote.createdBy, api.session?.author, LOCAL_AUTHOR);
        const price = quote.finalPriceCents === null ? 'Sin precio final' : formatMoney(quote.finalPriceCents);
        return (
          <ListItem
            key={quote.id}
            title={quote.title}
            detail={`${client} · ${price}\n${author} · ${date}`}
            badge={STATUS_LABELS[displayQuoteState(quote, now)]}
            onPress={() => onOpen(quote)}
          />
        );
      })}
    </View>
  );
}

export function QuoteHistoryScreen({ api, onBack, onOpen, active, onConvert, onOrder }: {
  api: SessionApi; onBack: () => void; onOpen: (quote: QuoteRecord) => void; active: boolean;
  onConvert: (id: string) => void; onOrder: (id: string) => void;
}) {
  const [filter, setFilter] = useState<HistoryFilter>('todas');
  const [query, setQuery] = useState('');
  const now = useQuoteClock(active);
  useBack(onBack, active && api.phase === 'lista');
  const clients = new Map(api.quoteData?.clients.map((client) => [client.id, client.name]));
  const bouquets = new Map(api.catalog?.models.map((model) => [model.id, model.name]));
  const quotes = filterQuotes(api.quoteData?.quotes ?? [], query, filter, now, clients, bouquets);
  const searching = query.trim() !== '' || filter !== 'todas';

  return (
    <View style={styles.page}>
      <BackBar label="Cotizar" onPress={onBack} />
      <Screen>
        <Title>Tus cotizaciones</Title>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Busca por cliente o ramo" />
        {(api.quoteData?.unreadable ?? 0) > 0 && <Notice tone="warn">{unreadableText(api.quoteData?.unreadable ?? 0)}</Notice>}
        <PaperSegments options={QUICK_FILTERS} value={QUICK_FILTERS.find((state) => state === filter) ?? ''}
          names={STATE_NAMES} onChange={setFilter} />
        <OrderDisclosure label={'Otros estados' + (OTHER_FILTERS.includes(filter) ? ' · ' + STATE_NAMES[filter] : '')}>
          {OTHER_FILTERS.map((option) => <Button key={option} compact variant="quiet" label={STATE_NAMES[option]}
            onPress={() => setFilter(option)} />)}
        </OrderDisclosure>
        {quotes.length ? quotes.map((quote) => <QuoteHistoryCard key={quote.id} api={api} quote={quote} now={now}
          client={clients.get(quote.clientId ?? '')} onOpen={() => onOpen(quote)} onConvert={onConvert} onOrder={onOrder} />) : (
          <OrderEmpty kind="message" title={searching ? 'No encontré cotizaciones' : 'Aquí verás tus cotizaciones'}
            detail={searching ? 'Prueba otra búsqueda o estado.' : 'Empieza desde un ramo de tu catálogo.'} />
        )}
      </Screen>
    </View>
  );
}

function QuoteHistoryCard({ api, quote, now, client, onOpen, onConvert, onOrder }: {
  api: SessionApi; quote: QuoteRecord; now: Date; client?: string; onOpen: () => void;
  onConvert: (id: string) => void; onOrder: (id: string) => void;
}) {
  const bouquet = api.catalog?.models.find((model) => model.id === quote.modelId);
  const image = useImage(api, cardPhotoKey(quote, bouquet?.photoKey) ?? bouquet?.photoKey);
  const state = displayQuoteState(quote, now);
  const conversion = state === 'aceptada' ? quoteOrder(quote.id, api.orderData?.orders ?? [], api.conflicts, api.failed) : null;
  const linkedOrder = conversion?.order;
  return <Card>
    <Photo uri={image} fallback={bouquetFor(quote.modelId ?? quote.title)} height={138} />
    <Row><Title size="title">{quote.title}</Title></Row>
    <Tag tone={state === 'aceptada' ? 'sage' : state === 'vencida' ? 'gold' : state === 'cancelada' ? 'danger' : 'neutral'}>{STATUS_LABELS[state]}</Tag>
    <Body muted>{client ?? 'Sin cliente'} · {localDate(new Date(quote.createdAt)).split('-').reverse().join('/')}</Body>
    <Body muted>{authorLabel(quote.createdBy, api.session?.author, LOCAL_AUTHOR)}</Body>
    {quote.finalPriceCents === null ? <Body muted>Sin precio final</Body> : <AmountPanel label="Total" amount={formatMoney(quote.finalPriceCents)} />}
    {linkedOrder ? <Button compact label={'Ver pedido ' + linkedOrder.folio} onPress={() => onOrder(linkedOrder.id)} />
      : conversion && !conversion.blocked && (api.ordersEnabled
        ? <Button compact label="Convertir en pedido" onPress={() => onConvert(quote.id)} /> : <Body muted>{ORDERS_PAUSED}</Body>)}
    <Button compact variant="quiet" label="Ver cotización" onPress={onOpen} />
  </Card>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.cream },
  list: { gap: space.sm },
});
