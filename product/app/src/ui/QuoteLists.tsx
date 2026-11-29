import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { isExpired, localDate, QUOTE_STATUSES } from '../../../shared/src/domain/quote';
import { formatMoney } from '../catalog/format';
import type { ModelRecord } from '../catalog/repository';
import type { QuoteRecord } from '../quote/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import { LOCAL_AUTHOR, type SessionApi } from '../shell/useSession';
import { RamoCard } from './CatalogScreen';
import { authorLabel, unreadableText } from './labels';
import { BackBar, Body, BouquetGrid, Chips, Empty, ListItem, Notice, Screen, SearchBox, Title, useBack } from './kit';
import { basePriceOf, recipeSummary } from './labels';
import { color, space } from './theme';

const FILTERS = ['todas', ...QUOTE_STATUSES, 'vencida'] as const;
const STATE_NAMES = {
  todas: 'Todas',
  borrador: 'Borradores',
  enviada: 'Enviadas',
  aceptada: 'Aceptadas',
  rechazada: 'Rechazadas',
  cancelada: 'Canceladas',
  vencida: 'Vencidas',
};
const STATUS_LABELS = {
  borrador: 'Borrador',
  enviada: 'Enviada',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
  vencida: 'Vencida',
};

function displayState(quote: QuoteRecord, now: Date) {
  return isExpired(quote, now) ? 'vencida' : quote.status;
}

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
            badge={STATUS_LABELS[displayState(quote, now)]}
            onPress={() => onOpen(quote)}
          />
        );
      })}
    </View>
  );
}

export function QuoteHistoryScreen({ api, header, onOpen }: {
  api: SessionApi; header: ReactNode; onOpen: (quote: QuoteRecord) => void;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('todas');
  const [query, setQuery] = useState('');
  const now = useQuoteClock();
  const search = normalizeName(query);
  const clients = new Map(api.quoteData?.clients.map((client) => [client.id, client.name]));
  const quotes = (api.quoteData?.quotes ?? []).filter((quote) => {
    if (filter !== 'todas' && displayState(quote, now) !== filter) return false;
    const client = clients.get(quote.clientId ?? '') ?? '';
    const bouquet = api.catalog?.models.find((model) => model.id === quote.modelId)?.name ?? '';
    return [quote.title, client, bouquet].some((value) => normalizeName(value).includes(search));
  });

  return (
    <View style={styles.page}>
      {header}
      <Screen>
        <Title>Cotizaciones</Title>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Busca por cliente o ramo" />
        {(api.quoteData?.unreadable ?? 0) > 0 && <Notice tone="warn">{unreadableText(api.quoteData?.unreadable ?? 0)}</Notice>}
        <Chips label="Ver por estado" options={FILTERS} value={filter} onChange={setFilter} names={STATE_NAMES} />
        {quotes.length ? <QuoteList api={api} quotes={quotes} onOpen={onOpen} now={now} /> : (
          <Empty title={search || filter !== 'todas' ? 'No encontré cotizaciones' : 'Aquí verás tus cotizaciones'} art={null}>
            <Body muted center>{search || filter !== 'todas' ? 'Prueba otra búsqueda o estado.' : 'Empieza desde un ramo de tu catálogo.'}</Body>
          </Empty>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.cream },
  list: { gap: space.sm },
});
