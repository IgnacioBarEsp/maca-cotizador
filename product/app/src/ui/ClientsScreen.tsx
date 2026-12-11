import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { ClientChannel } from '../../../shared/src/domain/quote';
import { openClientContact } from '../platform/clientContact';
import { readClientRelationships, type ClientRelationship } from '../quote/clientRelationship';
import { clientToAdd, phoneProblem, startNewClient, type NewClientDraft } from '../quote/newClient';
import { clientInputOf, createClientFromPicker, newClientName, saveClientField, type ClientInput, type ClientRecord, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { ClientList, ClientProfile, type ClientEditField } from './ClientRelationships';
import { BackBar, Empty, Notice, Screen, Tap, useBack } from './kit';
import { NewClientSheet } from './NewClientSheet';
import { color, TARGET, type } from './theme';

function useClientRelationships({ quoteData, orderData }: SessionApi) {
  return useMemo(() => readClientRelationships(quoteData, orderData), [quoteData, orderData]);
}

export function ClientPicker({ api, onPick, onWriting }: { api: SessionApi; onPick: (id: string) => void; onWriting: (writing: boolean) => void }) {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(false);
  const writing = useRef(false);
  const relationship = useClientRelationships(api);
  const clients = api.quoteData?.clients ?? [];
  const suggestion = newClientName(clients, query);

  async function create() {
    if (!suggestion || writing.current) return;
    writing.current = true;
    setCreating(true);
    onWriting(true);
    setError(false);
    let created: string | undefined;
    try {
      const result = await api.change((deps) => createClientFromPicker(deps, suggestion));
      if (result?.status === 'saved') created = result.id;
      else if (!result) setError(true);
    } catch {
      setError(true);
    } finally {
      writing.current = false;
      onWriting(false);
      setCreating(false);
    }
    if (created) onPick(created);
  }

  return (
    <>
      {error && <Notice tone="error">{api.message || 'No se guardó la ficha.'}</Notice>}
      <ClientList clients={clients} relationship={relationship} query={query}
        onSearch={(value) => { if (!writing.current) { setQuery(value); setError(false); } }}
        onOpen={(id) => { if (!writing.current) onPick(id); }} onNew={() => void create()} createName={suggestion} disabled={creating} autoFocus focusFrame />
    </>
  );
}

type Edit = { field: ClientEditField; value: string; base: ClientInput; conflictBase?: ClientInput };
type Feedback = { field: keyof ClientInput; message: string } | { field: 'phone'; duplicate: ClientRecord };

function editOf(field: ClientEditField, client: ClientRecord): Edit {
  const base = clientInputOf(client);
  return { field, base, value: base[field] };
}

function ClientProfileScreen({ api, client, relationship, onBack, onProfile, onOpenQuote, onOpenOrder, onNewQuote }: {
  api: SessionApi;
  client: ClientRecord;
  relationship: ClientRelationship;
  onBack: () => void;
  onProfile: (id: string) => void;
  onOpenQuote: (quote: QuoteRecord) => void;
  onOpenOrder: (id: string) => void;
  onNewQuote: (id: string) => void;
}) {
  const [edit, setEdit] = useState<Edit | null>(null);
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
      closeChannel(false);
      setFeedback(null);
      showEdit(editOf(field, currentClient.current));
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
    let saved = false;
    try {
      const result = await api.change((deps) => saveClientField(deps, client.id, base, field, value));
      if (result?.status === 'saved') saved = true;
      else if (result?.status === 'duplicate') {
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
      : field === 'phone' ? phoneProblem(value) : null;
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
    setFeedback(null);
    returnToValue.current = true;
    closeText(field);
  }

  function toggleChannel() {
    if (seenChannel && writing.current) return;
    afterDraft(() => {
      setFeedback(null);
      if (seenChannel) closeChannel();
      else setSeenChannel(clientInputOf(currentClient.current));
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
          onContact={(action) => { void openClientContact(action, client.phone).catch(() => {}); }}
          onOpenQuote={(id) => {
            const quote = api.quoteData?.quotes.find((item) => item.id === id);
            if (quote) onOpenQuote(quote);
          }}
          onOpenOrder={onOpenOrder} onNewQuote={() => afterDraft(() => onNewQuote(client.id))} />
      </Screen>
    </View>
  );
}

export function ClientsScreen({ api, onOpenQuote, onOpenOrder, onNewQuote }: {
  api: SessionApi; onOpenQuote: (quote: QuoteRecord) => void; onOpenOrder: (id: string) => void; onNewQuote: (clientId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // What was written in «Clienta nueva» and not saved stays while the florist is in Clientes (P-05, round 2).
  const [draft, setDraft] = useState<NewClientDraft | null>(null);
  const clients = api.quoteData?.clients ?? [];
  const relationship = useClientRelationships(api);
  const client = clients.find((item) => item.id === openId);
  const showList = () => setOpenId(null);
  useBack(showList, api.phase === 'lista' && openId !== null && !client);

  if (openId !== null && !client) {
    return <View style={styles.flex}>
      <BackBar label="Clientes" onPress={showList} />
      <Screen><Empty title="Esta ficha ya no está disponible" art={null} /></Screen>
    </View>;
  }

  if (client) {
    return <ClientProfileScreen key={client.id} api={api} client={client} relationship={relationship}
      onBack={showList} onProfile={setOpenId} onOpenQuote={onOpenQuote} onOpenOrder={onOpenOrder} onNewQuote={onNewQuote} />;
  }

  return (
    <>
      <Screen>
        <ClientList title="Clientes" clients={clients} relationship={relationship} query={query} onSearch={setQuery} onOpen={setOpenId}
          createName={clientToAdd(clients, query)} onNew={() => { setDraft((kept) => startNewClient(query, kept)); setAdding(true); }} />
      </Screen>
      {adding && draft && <NewClientSheet api={api} clients={clients} relationship={relationship} draft={draft} onDraft={setDraft}
        onClose={() => {
          setAdding(false);
          // Without a search nothing says whose draft it is: «Cancelar» must not leave it for the next person.
          if (draft.from === '') setDraft(null);
        }}
        onOpen={(id, unfinished) => {
          setAdding(false);
          if (!unfinished) setDraft(null);
          setOpenId(id);
        }} />}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  useExisting: { minHeight: TARGET, justifyContent: 'center' },
});
