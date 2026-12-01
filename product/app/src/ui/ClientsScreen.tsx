import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { CLIENT_CHANNELS, type ClientChannel } from '../../../shared/src/domain/quote';
import { normalizePhone } from '../../../shared/src/protocol/types';
import { openClientContact } from '../platform/clientContact';
import { readClientRelationships } from '../quote/clientRelationship';
import { clientInputOf, saveClient, type ClientInput, type ClientRecord, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { ClientList, ClientProfile, type ClientEditField } from './ClientRelationships';
import { BackBar, Button, Card, Chips, Empty, Field, Notice, Screen, Title, useBack } from './kit';
import { color, space } from './theme';

const channelNames: Record<ClientChannel, string> = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', visita: 'En persona', plataforma: 'Plataforma', otro: 'Otro',
};

function useClientRelationships({ quoteData, orderData }: SessionApi) {
  return useMemo(() => readClientRelationships(quoteData, orderData), [quoteData, orderData]);
}

interface ClientFormProps {
  api: SessionApi;
  client?: ClientRecord;
  focusField?: ClientEditField;
  backLabel: string;
  onBack: () => void;
  onSaved: (id: string) => void;
  onUseExisting: (id: string) => void;
}

function ClientForm({ api, client, focusField, backLabel, onBack, onSaved, onUseExisting }: ClientFormProps) {
  const [input, setInput] = useState(() => clientInputOf(client));
  const [base, setBase] = useState(input);
  const [focus, setFocus] = useState<keyof ClientInput | undefined>(focusField);
  const [reload, setReload] = useState(0);
  const [conflict, setConflict] = useState(false);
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
    setConflict(false);
    setMessage('');
  }

  async function save() {
    if (writing.current) return;
    setAttempted(true);
    if (nameError || phoneError || notesError) return;
    writing.current = true;
    setSaving(true);
    setDuplicate(null);
    setConflict(false);
    setMessage('');
    try {
      const result = await api.change((deps) => saveClient(deps, client?.id ?? null, input, client ? base : undefined));
      if (result?.status === 'duplicate') setDuplicate(result.client);
      else if (result?.status === 'conflict') {
        const current = clientInputOf(result.client);
        setBase(current);
        setInput(current);
        setAttempted(false);
        setFocus(result.field);
        setReload((value) => value + 1);
        setConflict(true);
      }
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
      <Screen key={reload} footer={<View style={styles.footer}>
        <Button label={saving ? 'Guardando…' : 'Guardar ficha'} onPress={() => void save()} disabled={saving} />
      </View>}>
        <Title size="title">{client ? 'Editar ficha' : 'Nueva ficha'}</Title>
        {conflict && <Notice tone="error">La ficha cambió mientras la editabas. Revisa los datos actuales.</Notice>}
        <Field label="Nombre" autoFocus={focus === 'name'} value={input.name} onChangeText={(name) => edit('name', name)} error={attempted ? nameError : null} autoCapitalize="words" />
        <Field label="Teléfono (opcional)" autoFocus={focus === 'phone'} value={input.phone} onChangeText={(phone) => edit('phone', phone)} inputMode="tel" enterKeyHint="next" error={attempted ? phoneError : null} />
        <Chips label="¿Por dónde te contacta?" options={CLIENT_CHANNELS} names={channelNames} value={input.channel} onChange={(channel) => edit('channel', channel)} />
        <Field label="Nota (opcional)" autoFocus={focus === 'notes'} value={input.notes} onChangeText={(notes) => edit('notes', notes)} error={attempted ? notesError : null} multiline />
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
  const relationship = useClientRelationships(api);
  useBack(onBack, api.phase === 'lista' && !creating);
  if (creating) return <ClientForm api={api} backLabel="Elegir cliente" onBack={() => setCreating(false)} onSaved={onPick} onUseExisting={onPick} />;

  return (
    <View style={styles.flex}>
      <BackBar label="Cotización" onPress={onBack} />
      <Screen>
        <Title size="title">¿Para quién es?</Title>
        <ClientList clients={api.quoteData?.clients ?? []} relationship={relationship} query={query} onSearch={setQuery} onOpen={onPick} onNew={() => setCreating(true)} />
      </Screen>
    </View>
  );
}

type ClientView = { kind: 'list' } | { kind: 'new' } | { kind: 'profile'; id: string } | { kind: 'edit'; id: string; field: ClientEditField };

export function ClientsScreen({ api, onOpenQuote, onOpenOrder, onNewQuote }: {
  api: SessionApi; onOpenQuote: (quote: QuoteRecord) => void; onOpenOrder: (id: string) => void; onNewQuote: (clientId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ClientView>({ kind: 'list' });
  const clients = api.quoteData?.clients ?? [];
  const relationship = useClientRelationships(api);
  const client = 'id' in view ? clients.find((item) => item.id === view.id) : undefined;
  const showList = () => setView({ kind: 'list' });
  const showProfile = (id: string) => setView({ kind: 'profile', id });
  const formOpen = view.kind === 'new' || (view.kind === 'edit' && client !== undefined);
  useBack(showList, api.phase === 'lista' && view.kind !== 'list' && !formOpen);

  if (view.kind === 'new') {
    return <ClientForm api={api} backLabel="Clientes" onBack={showList} onSaved={showProfile} onUseExisting={showProfile} />;
  }
  if (view.kind === 'edit' && client) {
    return <ClientForm key={client.id} api={api} client={client} focusField={view.field} backLabel="Ficha"
      onBack={() => showProfile(client.id)} onSaved={showProfile} onUseExisting={showProfile} />;
  }
  if (view.kind === 'profile' || view.kind === 'edit') {
    return (
      <View style={styles.flex}>
        <BackBar label="Clientes" onPress={showList} />
        <Screen scrollKey={view.id}>
          {client ? (
            <ClientProfile client={client} relationship={relationship}
              onEdit={(field) => setView({ kind: 'edit', id: client.id, field })}
              onContact={(action) => {
                // Some browsers have no handler for tel:. The available action belongs to the platform.
                void openClientContact(action, client.phone).catch(() => {});
              }}
              onOpenQuote={(id) => {
                const quote = api.quoteData?.quotes.find((item) => item.id === id);
                if (quote) onOpenQuote(quote);
              }}
              onOpenOrder={onOpenOrder} onNewQuote={() => onNewQuote(client.id)} />
          ) : <Empty title="Esta ficha ya no está disponible" art={null} />}
        </Screen>
      </View>
    );
  }

  return (
    <Screen>
      <ClientList title="Clientes" clients={clients} relationship={relationship} query={query} onSearch={setQuery} onOpen={showProfile} onNew={() => setView({ kind: 'new' })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.md, backgroundColor: color.cream, borderTopWidth: 1, borderTopColor: color.line },
});
