import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { CLIENT_CHANNELS, isExpired, type ClientChannel, type QuoteStatus } from '../../../shared/src/domain/quote';
import { normalizePhone } from '../../../shared/src/protocol/types';
import { formatMoney } from '../catalog/format';
import { paymentSummary } from '../order/payments';
import { PaperRow } from './OrderKit';
import { saveClient, searchClients, type ClientInput, type ClientRecord, type QuoteRecord } from '../quote/repository';
import { useQuoteClock } from '../quote/useQuoteClock';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, Card, Chips, Empty, Field, Heading, ListItem, Notice, Screen, SearchBox, Title, useBack } from './kit';
import { color, space } from './theme';
import { phoneForDisplay } from './labels';

const channelNames: Record<ClientChannel, string> = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', visita: 'En persona', plataforma: 'Plataforma', otro: 'Otro',
};
const statusNames: Record<QuoteStatus, string> = {
  borrador: 'Borrador', enviada: 'Enviada', aceptada: 'Aceptada', rechazada: 'Rechazada', cancelada: 'Cancelada',
};

interface ClientListProps {
  clients: ClientRecord[];
  query: string;
  onSearch: (query: string) => void;
  onOpen: (id: string) => void;
  onNew: () => void;
}

function ClientList({ clients, query, onSearch, onOpen, onNew }: ClientListProps) {
  const found = searchClients(clients, query);
  return (
    <>
      <SearchBox value={query} onChangeText={onSearch} placeholder="Busca por nombre o teléfono" />
      <Button label="Nueva ficha" variant="secondary" icon="plus" onPress={onNew} />
      {found.length === 0 ? (
        <Empty title={query.trim() ? 'No encontramos a nadie con esa búsqueda' : 'Todavía no hay clientes'} art={null} />
      ) : (
        <View style={styles.list}>
          {found.map((client) => (
            <ListItem key={client.id} title={client.name} detail={client.phone ? phoneForDisplay(client.phone) : channelNames[client.channel]} onPress={() => onOpen(client.id)} />
          ))}
        </View>
      )}
    </>
  );
}

interface ClientFormProps {
  api: SessionApi;
  client?: ClientRecord;
  backLabel: string;
  onBack: () => void;
  onSaved: (id: string) => void;
  onUseExisting: (id: string) => void;
}

function ClientForm({ api, client, backLabel, onBack, onSaved, onUseExisting }: ClientFormProps) {
  const [input, setInput] = useState<ClientInput>(() => ({
    name: client?.name ?? '', phone: client?.phone ?? '', channel: client?.channel ?? 'whatsapp', notes: client?.notes ?? '',
  }));
  const [base] = useState(input);
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);
  const [duplicate, setDuplicate] = useState<ClientRecord | null>(null);
  const [message, setMessage] = useState('');

  const nameError = input.name.trim().length === 0 ? 'Escribe el nombre.' : input.name.trim().length > SHORT_TEXT_MAX ? 'Escribe un nombre más corto.' : null;
  const phoneError = input.phone.trim() && !/^\+[1-9]\d{7,14}$/.test(normalizePhone(input.phone)) ? 'Revisa el número o deja el campo vacío.' : null;
  const notesError = input.notes.trim().length > NOTE_MAX ? 'Escribe una nota más corta.' : null;

  function edit<K extends keyof ClientInput>(field: K, value: ClientInput[K]) {
    if (writing.current) return;
    setInput((current) => ({ ...current, [field]: value }));
    if (field === 'phone') setDuplicate(null);
    setMessage('');
  }

  async function save() {
    if (writing.current) return;
    setAttempted(true);
    if (nameError || phoneError || notesError) return;
    writing.current = true;
    setSaving(true);
    setDuplicate(null);
    setMessage('');
    try {
      const result = await api.change((deps) => saveClient(deps, client?.id ?? null, input, client ? base : undefined));
      if (result?.status === 'duplicate') setDuplicate(result.client);
      else if (result?.status === 'saved') onSaved(result.id);
      else setMessage('No se guardó la ficha.');
    } catch {
      setMessage('No pudimos abrir la ficha. Vuelve a Clientes para revisar si se guardó.');
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  useBack(() => { if (!writing.current) onBack(); }, api.phase === 'lista');
  return (
    <View style={styles.flex}>
      <BackBar label={backLabel} onPress={() => { if (!writing.current) onBack(); }} />
      <Screen footer={<View style={styles.footer}>
        <Button label={saving ? 'Guardando…' : 'Guardar ficha'} onPress={() => void save()} disabled={saving} />
      </View>}>
        <Title size="title">{client ? 'Editar ficha' : 'Nueva ficha'}</Title>
        <Field label="Nombre" value={input.name} onChangeText={(name) => edit('name', name)} error={attempted ? nameError : null} autoCapitalize="words" />
        <Field label="Teléfono (opcional)" value={input.phone} onChangeText={(phone) => edit('phone', phone)} inputMode="tel" enterKeyHint="next" error={attempted ? phoneError : null} />
        <Chips label="¿Por dónde te contacta?" options={CLIENT_CHANNELS} names={channelNames} value={input.channel} onChange={(channel) => edit('channel', channel)} />
        <Field label="Nota (opcional)" value={input.notes} onChangeText={(notes) => edit('notes', notes)} error={attempted ? notesError : null} multiline />
        {duplicate && (
          <Card>
            <Notice tone="warn" animated>Ese teléfono ya está en la ficha de {duplicate.name}.</Notice>
            <Button label="Usar esa ficha" variant="secondary" onPress={() => { if (!writing.current) onUseExisting(duplicate.id); }} />
          </Card>
        )}
        {message !== '' && <Notice tone="error">{api.message || message}</Notice>}
      </Screen>
    </View>
  );
}

export function ClientPicker({ api, onPick, onBack }: { api: SessionApi; onPick: (id: string) => void; onBack: () => void }) {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  useBack(onBack, api.phase === 'lista' && !creating);
  if (creating) return <ClientForm api={api} backLabel="Elegir cliente" onBack={() => setCreating(false)} onSaved={onPick} onUseExisting={onPick} />;

  return (
    <View style={styles.flex}>
      <BackBar label="Cotización" onPress={onBack} />
      <Screen>
        <Title size="title">¿Para quién es?</Title>
        <ClientList clients={api.quoteData?.clients ?? []} query={query} onSearch={setQuery} onOpen={onPick} onNew={() => setCreating(true)} />
      </Screen>
    </View>
  );
}

type ClientView = { kind: 'list' } | { kind: 'new' } | { kind: 'profile' | 'edit'; id: string };

export function ClientsScreen({ api, onBack, onOpenQuote, onOpenOrder }: {
  api: SessionApi; onBack: () => void; onOpenQuote: (quote: QuoteRecord) => void; onOpenOrder: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ClientView>({ kind: 'list' });
  const clients = api.quoteData?.clients ?? [];
  const client = 'id' in view ? clients.find((item) => item.id === view.id) : undefined;
  const today = useQuoteClock(view.kind === 'profile');
  const showList = () => setView({ kind: 'list' });
  const showProfile = (id: string) => setView({ kind: 'profile', id });
  const formOpen = view.kind === 'new' || (view.kind === 'edit' && client !== undefined);
  useBack(view.kind === 'list' ? onBack : showList, api.phase === 'lista' && !formOpen);

  if (view.kind === 'new') {
    return <ClientForm api={api} backLabel="Clientes" onBack={showList} onSaved={showProfile} onUseExisting={showProfile} />;
  }
  if (view.kind === 'edit' && client) {
    return <ClientForm key={client.id} api={api} client={client} backLabel="Ficha" onBack={() => showProfile(client.id)} onSaved={showProfile} onUseExisting={showProfile} />;
  }
  if (view.kind === 'profile' || view.kind === 'edit') {
    const quotes = client ? (api.quoteData?.quotes ?? []).filter((quote) => quote.clientId === client.id) : [];
    const orders = client ? (api.orderData?.orders ?? []).filter((order) => order.clientId === client.id) : [];
    return (
      <View style={styles.flex}>
        <BackBar label="Clientes" onPress={showList} />
        <Screen>
          {client ? (
            <>
              <Title size="title">{client.name}</Title>
              <Card>
                <Heading>Contacto</Heading>
                {client.phone && <Body>{phoneForDisplay(client.phone)}</Body>}
                <Body muted>{channelNames[client.channel]}</Body>
                {client.notes && <Body>{client.notes}</Body>}
                <Button label="Editar ficha" variant="secondary" onPress={() => setView({ kind: 'edit', id: client.id })} />
              </Card>
              <Heading>Pedidos</Heading>
              {orders.length === 0 && <Body muted>Todavía no hay pedidos para esta ficha.</Body>}
              {orders.map((order) => {
                const { balance } = paymentSummary(order.totalCents, (api.orderData?.payments ?? []).filter((payment) => payment.orderId === order.id));
                const label = balance < 0n ? 'Pagado de más' : 'Saldo';
                return <PaperRow key={order.id} label={order.description} detail={`${order.folio} · ${order.deliveryDate}\n${formatMoney(order.totalCents)} · ${label} ${formatMoney(balance < 0n ? -balance : balance)}`}
                  onPress={() => onOpenOrder(order.id)} />;
              })}
              <Heading>Cotizaciones</Heading>
              {quotes.length === 0 ? <Body muted>Todavía no hay cotizaciones para esta ficha.</Body> : (
                <View style={styles.list}>
                  {quotes.map((quote) => (
                    <PaperRow key={quote.id} label={quote.title}
                      detail={[isExpired(quote, today) ? 'Vencida' : statusNames[quote.status], quote.finalPriceCents === null ? null : formatMoney(quote.finalPriceCents)].filter(Boolean).join(' · ')}
                      onPress={() => onOpenQuote(quote)} />
                  ))}
                </View>
              )}
            </>
          ) : <Empty title="Esta ficha ya no está disponible" art={null} />}
        </Screen>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <BackBar label="Más" onPress={onBack} />
      <Screen>
        <Title size="title">Clientes</Title>
        <ClientList clients={clients} query={query} onSearch={setQuery} onOpen={showProfile} onNew={() => setView({ kind: 'new' })} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  list: { gap: space.sm },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
});
