// Clientas (#416, 5.2): la lista por nombre, con un buscador por nombre o teléfono. Tocar abre su ficha. Quien no está se
// agrega desde lo que se buscó o con el botón de abajo.
import { Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { readClientRelationships } from '../quote/clientRelationship';
import { clientToAdd, startNewClient } from '../quote/newClient';
import { searchClients, type ClientRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { SystemButton } from './system/Button';
import { EmptyState } from './system/EmptyState';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SearchCreateRow, SystemSearch } from './system/SearchField';
import { SkeletonRows } from './system/Skeleton';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';

/** Desde cuántas clientas la lista lleva letras, como la agenda del teléfono. */
const LETTERS_FROM = 12;
const letterOf = (client: ClientRecord) => (/^[a-zñ]/.exec(normalizeName(client.name))?.[0] ?? '#').toUpperCase();

export interface ClientsScreenProps {
  api: SessionApi;
  onOpen: (id: string) => void;
  /** Con lo que ya se escribió en el buscador: un nombre o un teléfono completo. */
  onNew: (start: { name: string; phone: string }) => void;
}

export function ClientsScreen({ api, onOpen, onNew }: ClientsScreenProps) {
  const { c, t } = useSystem();
  const [query, setQuery] = useState('');
  const { quoteData, orderData } = api;
  const relationship = useMemo(() => readClientRelationships(quoteData, orderData), [quoteData, orderData]);
  const clients = quoteData?.clients ?? [];
  const found = searchClients(clients, query);
  const searching = query.trim() !== '';
  const toAdd = clientToAdd(clients, query);
  const letters = !searching && clients.length >= LETTERS_FROM;
  const add = (text: string) => {
    const { name, phone } = startNewClient(text, null);
    onNew({ name, phone });
  };
  const title = <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Clientas</Text>;

  if (!quoteData) return <View style={[styles.flex, styles.page, { backgroundColor: c.bg }]}>{title}<SkeletonRows count={6} kind="fila" active /></View>;

  if (clients.length === 0) {
    return (
      <View style={[styles.flex, { backgroundColor: c.bg }]}>
        <View style={styles.page}>{title}</View>
        {api.message ? <View style={styles.notice}><Notice tone="terracota" text={api.message} /></View> : null}
        <EmptyState kind="primer-uso" title="Aún no hay clientas" body="Guarda su nombre y su teléfono. Aquí verás lo que te ha pedido cada una."
          action={{ label: 'Agregar clienta', onPress: () => add('') }} />
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <View style={styles.page}>
        {title}
        <SystemSearch value={query} onChangeText={setQuery} placeholder="Buscar nombre o teléfono" />
      </View>
      <FlatList testID="client-list" style={styles.flex} data={found} keyExtractor={({ id }) => id} contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled" initialNumToRender={14} maxToRenderPerBatch={10} windowSize={7}
        ListHeaderComponent={(
          <>
            {api.message ? <Notice tone="terracota" text={api.message} /> : null}
            {relationship.unreadableWithoutClient ? <Notice tone="ocre" text="Hay pedidos que no se pudieron leer. Algunas cuentas pueden faltar." /> : null}
            {searching && found.length === 0 ? <Text accessibilityLiveRegion="polite" style={[t.body, styles.none, { color: c.meta }]}>Nadie con ese nombre o teléfono.</Text> : null}
          </>
        )}
        renderItem={({ item, index }) => {
          const previous = found[index - 1];
          const letter = letterOf(item);
          return (
            <>
              {letters && (!previous || letterOf(previous) !== letter) ? <Text accessibilityRole="header" style={[t.label, styles.letter, { color: c.meta }]}>{letter}</Text> : null}
              <ListRow title={item.name} meta={relationship.figures(item.id).listDatum ?? undefined} onPress={() => onOpen(item.id)} />
            </>
          );
        }}
        ListFooterComponent={searching && toAdd ? <SearchCreateRow query={toAdd} onPress={() => add(query)} /> : null} />
      <View style={styles.footer}>
        <SystemButton icon={Plus} label="Agregar clienta" onPress={() => add(found.length === 0 ? query : '')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { paddingHorizontal: spacing.page, paddingTop: spacing.s16, paddingBottom: spacing.s12, gap: spacing.s12 },
  notice: { paddingHorizontal: spacing.page },
  list: { paddingHorizontal: spacing.page, paddingBottom: spacing.s24 },
  none: { paddingVertical: spacing.s8 },
  letter: { paddingTop: spacing.s16, paddingBottom: spacing.s4 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12 },
});
