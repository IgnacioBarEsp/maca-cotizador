import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { ClientChannel } from '../../../shared/src/domain/quote';
import { normalizePhone } from '../../../shared/src/protocol/types';
import { openClientContact } from '../platform/clientContact';
import { readClientRelationships, type ClientRelationship } from '../quote/clientRelationship';
import { clientInputOf, newClientName, saveClient, saveClientField, type ClientInput, type ClientRecord, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { ClientList, ClientProfile, type ClientEditField } from './ClientRelationships';
import { BackBar, Empty, Notice, Screen, Tap, Title, useBack } from './kit';
import { color, TARGET, type } from './theme';

function useClientRelationships({ quoteData, orderData }: SessionApi) {
  return useMemo(() => readClientRelationships(quoteData, orderData), [quoteData, orderData]);
}

export function ClientPicker({ api, onPick, onBack }: { api: SessionApi; onPick: (id: string) => void; onBack: () => void }) {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(false);
  const writing = useRef(false);
  const relationship = useClientRelationships(api);
  const clients = api.quoteData?.clients ?? [];
  const suggestion = newClientName(clients, query);
  const back = () => { if (!writing.current) onBack(); };
  useBack(back, api.phase === 'lista');

  async function create() {
    if (!suggestion || writing.current) return;
    writing.current = true;
    setCreating(true);
    setError(false);
    try {
      const result = await api.change((deps) => saveClient(deps, null, { ...clientInputOf(), name: suggestion }));
      if (result?.status === 'saved') onPick(result.id);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      writing.current = false;
      setCreating(false);
    }
  }

  return (
    <View style={styles.flex}>
      <BackBar label="Cotización" onPress={back} />
      <Screen>
        <Title size="title">¿Para quién es?</Title>
        {error && <Notice tone="error">{api.message || 'No se guardó la ficha.'}</Notice>}
        <ClientList clients={clients} relationship={relationship} query={query}
          onSearch={(value) => { if (!writing.current) { setQuery(value); setError(false); } }}
          onOpen={(id) => { if (!writing.current) onPick(id); }} onNew={() => void create()} createName={suggestion} disabled={creating} />
      </Screen>
    </View>
  );
}

type Edit = { field: ClientEditField; value: string; base: ClientInput };
type Feedback = { field: keyof ClientInput; message: string } | { field: 'phone'; duplicate: ClientRecord };

function editOf(field: ClientEditField, client?: ClientRecord | null): Edit {
  const base = clientInputOf(client ?? undefined);
  return { field, base, value: base[field] };
}

function ClientProfileScreen({ api, client, relationship, onBack, onProfile, onOpenQuote, onOpenOrder, onNewQuote }: {
  api: SessionApi;
  client: ClientRecord | null;
  relationship: ClientRelationship;
  onBack: () => void;
  onProfile: (id: string) => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onOpenOrder: (id: string) => void;
  onNewQuote: (id: string) => void;
}) {
  const [edit, setEdit] = useState<Edit | null>(() => client ? null : editOf('name'));
  const currentEdit = useRef(edit);
  const writing = useRef(false);
  const afterWrite = useRef<(() => void) | null>(null);
  const [seenChannel, setSeenChannel] = useState<ClientInput | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function showEdit(next: Edit | null) {
    currentEdit.current = next;
    setEdit(next);
  }

  function begin(field: ClientEditField) {
    if (writing.current) {
      afterWrite.current = () => begin(field);
      return;
    }
    setSeenChannel(null);
    setFeedback(null);
    showEdit(editOf(field, client));
  }

  function change(field: ClientEditField, value: string) {
    const draft = currentEdit.current;
    if (draft?.field === field) showEdit({ ...draft, value });
  }

  async function storeField<K extends keyof ClientInput>(field: K, value: ClientInput[K], base: ClientInput) {
    if (writing.current) return;
    writing.current = true;
    let saved = false;
    try {
      const result = await api.change((deps) => client
        ? saveClientField(deps, client.id, base, field, value)
        : saveClient(deps, null, { ...base, [field]: value }));
      if (result?.status === 'saved') {
        saved = true;
        if (!client) onProfile(result.id);
      } else if (result?.status === 'duplicate') {
        setFeedback({ field: 'phone', duplicate: result.client });
      } else if (result?.status === 'conflict') {
        setFeedback({ field: result.field, message: 'La ficha cambió mientras la editabas. Revisa los datos actuales.' });
        if (result.field === 'channel') setSeenChannel(clientInputOf(result.client));
        else showEdit(editOf(result.field, result.client));
      } else setFeedback({ field, message: api.message || 'No se guardó la ficha.' });
    } catch {
      setFeedback({ field, message: 'No se guardó la ficha.' });
    } finally {
      writing.current = false;
      const next = afterWrite.current;
      afterWrite.current = null;
      if (saved) next?.();
    }
  }

  function finish(field: ClientEditField) {
    const draft = currentEdit.current;
    if (draft?.field !== field || writing.current) return;
    showEdit(null);
    setFeedback(null);
    const value = draft.value.trim();
    if (value === draft.base[field] || (field === 'name' && !value)) return;
    const error = field === 'name' && value.length > SHORT_TEXT_MAX ? 'Escribe un nombre más corto.'
      : field === 'notes' && value.length > NOTE_MAX ? 'Escribe una nota más corta.'
      : field === 'phone' && value && !/^\+[1-9]\d{7,14}$/.test(normalizePhone(value)) ? 'Revisa el número o deja el campo vacío.' : null;
    if (error) {
      setFeedback({ field, message: error });
      return;
    }
    void storeField(field, value, draft.base);
  }

  function toggleChannel() {
    if (writing.current) {
      afterWrite.current = toggleChannel;
      return;
    }
    if (!client) return;
    setFeedback(null);
    setSeenChannel(seenChannel ? null : clientInputOf(client));
  }

  function chooseChannel(channel: ClientChannel) {
    if (!seenChannel || writing.current) return;
    setSeenChannel(null);
    setFeedback(null);
    if (channel !== seenChannel.channel) void storeField('channel', channel, seenChannel);
  }

  function back() {
    afterWrite.current = null;
    if (seenChannel) {
      setSeenChannel(null);
      return;
    }
    if (!client && writing.current) return;
    const draft = currentEdit.current;
    if (draft && client) finish(draft.field);
    else showEdit(null);
    onBack();
  }

  useBack(back, api.phase === 'lista');
  const notice = feedback ? { field: feedback.field, content: 'duplicate' in feedback ? (
    <>
      <Notice>Ese teléfono ya está en la ficha de {feedback.duplicate.name}.</Notice>
      <Tap accessibilityLabel="Usar esa ficha" onPress={() => onProfile(feedback.duplicate.id)} style={styles.useExisting}>
        <Text style={type.strong}>Usar esa ficha</Text>
      </Tap>
    </>
  ) : <Notice tone="error">{feedback.message}</Notice> } : undefined;

  return (
    <View style={styles.flex}>
      <BackBar label="Clientes" onPress={back} />
      <Screen>
        <ClientProfile client={client} relationship={relationship} editing={edit} channelOpen={seenChannel !== null} feedback={notice}
          onEdit={begin} onChange={change} onFinish={finish} onToggleChannel={toggleChannel} onChannel={chooseChannel}
          onContact={(action) => { void openClientContact(action, client?.phone ?? null).catch(() => {}); }}
          onOpenQuote={(id) => {
            const quote = api.quoteData?.quotes.find((item) => item.id === id);
            if (quote) onOpenQuote(quote);
          }}
          onOpenOrder={onOpenOrder} onNewQuote={() => { if (client) onNewQuote(client.id); }} />
      </Screen>
    </View>
  );
}

type ClientView = { kind: 'list' } | { kind: 'new' } | { kind: 'profile'; id: string };

export function ClientsScreen({ api, onOpenQuote, onOpenOrder, onNewQuote }: {
  api: SessionApi; onOpenQuote: (quote: QuoteRecord) => void; onOpenOrder: (id: string) => void; onNewQuote: (clientId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ClientView>({ kind: 'list' });
  const clients = api.quoteData?.clients ?? [];
  const relationship = useClientRelationships(api);
  const client = view.kind === 'profile' ? clients.find((item) => item.id === view.id) : null;
  const showList = () => setView({ kind: 'list' });
  const showProfile = (id: string) => setView({ kind: 'profile', id });
  useBack(showList, api.phase === 'lista' && view.kind === 'profile' && !client);

  if (view.kind === 'profile' && !client) {
    return <View style={styles.flex}>
      <BackBar label="Clientes" onPress={showList} />
      <Screen><Empty title="Esta ficha ya no está disponible" art={null} /></Screen>
    </View>;
  }

  if (view.kind !== 'list') {
    return <ClientProfileScreen key={client?.id ?? 'new'} api={api} client={client ?? null} relationship={relationship}
      onBack={showList} onProfile={showProfile} onOpenQuote={onOpenQuote} onOpenOrder={onOpenOrder} onNewQuote={onNewQuote} />;
  }

  return (
    <Screen>
      <ClientList title="Clientes" clients={clients} relationship={relationship} query={query} onSearch={setQuery} onOpen={showProfile} onNew={() => setView({ kind: 'new' })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  useExisting: { minHeight: TARGET, justifyContent: 'center' },
});
