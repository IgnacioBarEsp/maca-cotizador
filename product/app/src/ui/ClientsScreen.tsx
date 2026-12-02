import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { ClientChannel } from '../../../shared/src/domain/quote';
import { normalizePhone } from '../../../shared/src/protocol/types';
import { openClientContact } from '../platform/clientContact';
import { readClientRelationships, type ClientRelationship } from '../quote/clientRelationship';
import { clientInputOf, createClientFromPicker, newClientName, saveClient, saveClientField, type ClientInput, type ClientRecord, type QuoteRecord } from '../quote/repository';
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
      const result = await api.change((deps) => createClientFromPicker(deps, suggestion));
      if (result?.status === 'saved') onPick(result.id);
      else if (!result) setError(true);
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

type Edit = { field: ClientEditField; value: string; base: ClientInput; conflictBase?: ClientInput };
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
  const currentClient = useRef(client);
  currentClient.current = client;
  const writing = useRef(false);
  const afterWrite = useRef<(() => void) | null>(null);
  const returnToValue = useRef(false);
  const failedDraft = useRef(false);
  const [saving, setSaving] = useState(false);
  const [focusValue, setFocusValue] = useState<{ field: keyof ClientInput } | null>(null);
  const [seenChannel, setSeenChannel] = useState<ClientInput | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function showEdit(next: Edit | null) {
    currentEdit.current = next;
    setEdit(next);
  }

  function closeText(field: ClientEditField) {
    const next = afterWrite.current;
    afterWrite.current = null;
    const focus = returnToValue.current;
    failedDraft.current = false;
    returnToValue.current = false;
    showEdit(null);
    if (next) next();
    else if (focus) setFocusValue({ field });
  }

  function closeChannel(focus = true) {
    setSeenChannel(null);
    if (focus) setFocusValue({ field: 'channel' });
  }

  function afterDraft(next: () => void) {
    afterWrite.current = next;
    if (writing.current) return;
    const draft = currentEdit.current;
    if (draft) finish(draft.field);
    else {
      afterWrite.current = null;
      next();
    }
  }

  function begin(field: ClientEditField) {
    if (currentEdit.current?.field === field) return;
    afterDraft(() => {
      const latest = currentClient.current;
      if (!latest) return;
      closeChannel(false);
      setFeedback(null);
      showEdit(editOf(field, latest));
    });
  }

  function change(field: ClientEditField, value: string) {
    const draft = currentEdit.current;
    if (writing.current || draft?.field !== field) return;
    failedDraft.current = false;
    showEdit({ field, value, base: draft.conflictBase ?? draft.base });
  }

  async function storeField<K extends keyof ClientInput>(field: K, value: ClientInput[K], base: ClientInput) {
    writing.current = true;
    setSaving(true);
    const editingClient = currentClient.current;
    let saved = false;
    try {
      const result = await api.change((deps) => editingClient
        ? saveClientField(deps, editingClient.id, base, field, value)
        : saveClient(deps, null, { ...base, [field]: value }));
      if (result?.status === 'saved') {
        saved = true;
        if (!editingClient) onProfile(result.id);
      } else if (result?.status === 'duplicate') {
        setFeedback({ field: 'phone', duplicate: result.client });
      } else if (result?.status === 'conflict') {
        setFeedback({ field: result.field, message: 'La ficha cambió mientras la editabas. Revisa los datos actuales.' });
        const latest = clientInputOf(result.client);
        const draft = currentEdit.current;
        if (result.field === 'channel') setSeenChannel(latest);
        else if (draft?.field === result.field) showEdit({ ...draft, conflictBase: latest });
      } else setFeedback({ field, message: api.message || 'No se guardó la ficha.' });
    } catch {
      setFeedback({ field, message: 'No se guardó la ficha.' });
    } finally {
      writing.current = false;
      setSaving(false);
      if (!saved) {
        failedDraft.current = field !== 'channel';
        afterWrite.current = null;
        returnToValue.current = false;
      } else if (field === 'channel') {
        const next = afterWrite.current;
        afterWrite.current = null;
        closeChannel(!next);
        next?.();
      } else {
        closeText(field);
      }
    }
  }

  function finish(field: ClientEditField, confirmed = false) {
    const draft = currentEdit.current;
    if (draft?.field !== field) return;
    if (confirmed) returnToValue.current = true;
    if (writing.current) return;
    if (failedDraft.current && !confirmed) {
      afterWrite.current = null;
      return;
    }
    const value = draft.value.trim();
    if (value === draft.base[field] || (field === 'name' && !value)) {
      setFeedback(null);
      closeText(field);
      return;
    }
    const error = field === 'name' && value.length > SHORT_TEXT_MAX ? 'Escribe un nombre más corto.'
      : field === 'notes' && value.length > NOTE_MAX ? 'Escribe una nota más corta.'
      : field === 'phone' && value && !/^\+[1-9]\d{7,14}$/.test(normalizePhone(value)) ? 'Revisa el número o deja el campo vacío.' : null;
    if (error) {
      failedDraft.current = true;
      afterWrite.current = null;
      returnToValue.current = false;
      setFeedback({ field, message: error });
      return;
    }
    setFeedback(null);
    void storeField(field, value, draft.base);
  }

  function cancel(field: ClientEditField) {
    if (writing.current || currentEdit.current?.field !== field) return;
    if (!currentClient.current) {
      showEdit(null);
      onBack();
      return;
    }
    setFeedback(null);
    returnToValue.current = true;
    closeText(field);
  }

  function toggleChannel() {
    if (seenChannel && writing.current) return;
    afterDraft(() => {
      const latest = currentClient.current;
      if (!latest) return;
      setFeedback(null);
      if (seenChannel) closeChannel();
      else setSeenChannel(clientInputOf(latest));
    });
  }

  function chooseChannel(channel: ClientChannel) {
    if (!seenChannel || writing.current) return;
    setFeedback(null);
    if (channel === seenChannel.channel) closeChannel();
    else void storeField('channel', channel, seenChannel);
  }

  function back() {
    if (seenChannel && !writing.current && !currentEdit.current) {
      setFeedback(null);
      closeChannel();
      return;
    }
    afterDraft(onBack);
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
        <ClientProfile client={client} relationship={relationship} editing={edit} saving={saving} channelOpen={seenChannel !== null} feedback={notice} focusValue={focusValue}
          onEdit={begin} onChange={change} onFinish={finish} onCancel={cancel} onToggleChannel={toggleChannel} onChannel={chooseChannel}
          onContact={(action) => { void openClientContact(action, client?.phone ?? null).catch(() => {}); }}
          onOpenQuote={(id) => {
            const quote = api.quoteData?.quotes.find((item) => item.id === id);
            if (quote) onOpenQuote(quote);
          }}
          onOpenOrder={onOpenOrder} onNewQuote={() => { if (client) afterDraft(() => onNewQuote(client.id)); }} />
      </Screen>
    </View>
  );
}

type ClientView = { kind: 'list' } | { kind: 'new' } | { kind: 'profile'; id: string; createdHere: boolean };

export function ClientsScreen({ api, onOpenQuote, onOpenOrder, onNewQuote }: {
  api: SessionApi; onOpenQuote: (quote: QuoteRecord) => void; onOpenOrder: (id: string) => void; onNewQuote: (clientId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ClientView>({ kind: 'list' });
  const clients = api.quoteData?.clients ?? [];
  const relationship = useClientRelationships(api);
  const client = view.kind === 'profile' ? clients.find((item) => item.id === view.id) : null;
  const showList = () => setView({ kind: 'list' });
  const showProfile = (id: string) => setView({ kind: 'profile', id, createdHere: view.kind === 'new' });
  useBack(showList, api.phase === 'lista' && view.kind === 'profile' && !client);

  if (view.kind === 'profile' && !client) {
    return <View style={styles.flex}>
      <BackBar label="Clientes" onPress={showList} />
      <Screen><Empty title="Esta ficha ya no está disponible" art={null} /></Screen>
    </View>;
  }

  if (view.kind !== 'list') {
    return <ClientProfileScreen key={view.kind === 'profile' && !view.createdHere ? view.id : 'new'} api={api} client={client ?? null} relationship={relationship}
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
