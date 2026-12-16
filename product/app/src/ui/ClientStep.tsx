// Paso 4 de la cotización (#416, F2): ¿para quién? Buscar, crear con nombre y teléfono, o dejarlo para después.
import { Store, UserRoundPlus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { ownerWithoutPlus, phoneOwner, phoneProblem, sameNameClients, startNewClient, type NewClientDraft } from '../quote/newClient';
import { clientInputOf, draftFromRecord, editDraft, saveClient, saveDraft, searchClients, type ClientRecord, type QuoteRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBack } from './kit';
import { QuotePhotos } from './QuotePhotos';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SystemSearch } from './system/SearchField';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

const NOT_SAVED = 'No se guardó. Lo que escribiste sigue aquí; intenta otra vez.';

export function ClientStep({ api, quote, kept, onKeep, backLabel, onBack, onNext, onStoreSale }: {
  api: SessionApi; quote: QuoteRecord; backLabel: string; onBack: () => void;
  /** Con la clienta ya guardada en la cotización, o sin ella con «Después». */
  onNext: (quote: QuoteRecord) => void;
  onStoreSale?: () => void;
  /** Lo escrito en «Nueva clienta» sin guardar: vive fuera para no perderse al salir de la pantalla. */
  kept: NewClientDraft | null;
  onKeep: (form: NewClientDraft | null) => void;
}) {
  const { c, t } = useSystem();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<NewClientDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const [problem, setProblem] = useState<string | null>(null);
  // Alguien con ese teléfono puede llegar del otro celular entre el aviso y el guardado: el repositorio la encuentra.
  const [late, setLate] = useState<ClientRecord | null>(null);
  const clients = api.quoteData?.clients ?? [];
  const current = api.quoteData?.quotes.find(({ id }) => id === quote.id) ?? quote;
  const chosen = clients.find(({ id }) => id === current.clientId);
  const found = searchClients(clients, query);
  const owner = form ? phoneOwner(clients, form.phone) ?? (late && phoneOwner([late], form.phone)) : null;
  const nearPhone = form && !owner ? ownerWithoutPlus(clients, form.phone) : null;
  const same = form && !owner ? sameNameClients(clients, form.name) : [];

  const closeForm = () => { if (writing.current) return; onKeep(form); setForm(null); setProblem(null); };
  const back = () => { if (writing.current) return; if (form) closeForm(); else onBack(); };
  useBack(back, api.phase === 'lista');

  const write = async (task: () => Promise<QuoteRecord | null>) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setProblem(null);
    let linked: QuoteRecord | null = null;
    try {
      linked = await task();
    } catch {
      setProblem(api.message || NOT_SAVED);
    } finally {
      writing.current = false;
      setBusy(false);
    }
    if (!linked) return;
    onKeep(null);
    setForm(null);
    onNext(linked);
  };
  const link = async (clientId: string) => {
    if (clientId === current.clientId) return current;
    const saved = await api.change((deps) => saveDraft(deps, editDraft(draftFromRecord(current), { clientId })));
    if (!saved) setProblem(api.message || NOT_SAVED);
    return saved;
  };
  const pick = (clientId: string) => void write(() => link(clientId));
  const create = () => {
    if (!form || !form.name.trim()) return;
    const wrong = phoneProblem(form.phone);
    if (wrong) { setProblem(wrong); return; }
    void write(async () => {
      const result = await api.change((deps) => saveClient(deps, null, { ...clientInputOf(), name: form.name, phone: form.phone }));
      if (result?.status === 'saved') return link(result.id);
      if (result?.status === 'duplicate') setLate(result.client);
      else setProblem(api.message || NOT_SAVED);
      return null;
    });
  };
  const change = (values: Partial<NewClientDraft>) => { if (!writing.current && form) { setProblem(null); setForm({ ...form, ...values }); } };
  const openForm = () => { setProblem(null); setForm(startNewClient(query, kept)); };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={back} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>¿Para quién?</Text>
        {clients.length > 0 ? <SystemSearch value={query} onChangeText={setQuery} placeholder="Buscar por nombre o teléfono" /> : null}
        {problem && !form ? <Notice tone="terracota" text={problem} /> : null}
        <View>
          <QuotePhotos api={api} quote={current} disabled={busy} />
          {chosen ? <ListRow title="Nueva clienta" leading={<UserRoundPlus size={24} color={c.link} />} onPress={openForm} disabled={busy} /> : null}
          {found.map((client) => (
            <ListRow key={client.id} title={client.name} meta={client.phone ?? undefined} chevron={false} disabled={busy}
              value={client.id === current.clientId ? 'Elegida' : undefined} onPress={() => pick(client.id)} />
          ))}
          {onStoreSale && query === '' ? <ListRow title="Venta en tienda" meta="Se la lleva ahora, sin anotar sus datos" leading={<Store size={24} color={c.link} />} onPress={onStoreSale} disabled={busy} /> : null}
        </View>
        {found.length === 0 && query.trim() !== '' ? <Text accessibilityLiveRegion="polite" style={[t.body, { color: c.meta }]}>{`No encontré «${query.trim()}».`}</Text> : null}
      </ScrollView>
      <View style={[styles.footer, { borderTopColor: c.line, backgroundColor: c.surface, paddingBottom: spacing.s12 + insets.bottom }]}>
        {chosen ? <SystemButton label={`Continuar con ${chosen.name}`} disabled={busy} onPress={() => onNext(current)} />
          : <SystemButton icon={UserRoundPlus} label="Nueva clienta" disabled={busy} onPress={openForm} />}
        {chosen ? null : <SystemButton level="terciario" label="Después" disabled={busy} onPress={() => onNext(current)} />}
      </View>

      <SystemSheet open={form !== null} title="Nueva clienta" dismissible={!busy} onClose={closeForm}
        footer={owner ? <SystemButton label={`Usar la ficha de ${owner.name}`} disabled={busy} onPress={() => pick(owner.id)} />
          : <SystemButton label="Listo" busy={busy} busyLabel="Guardando…" disabled={!form?.name.trim()} reason={form?.name.trim() ? undefined : 'Escribe su nombre'} onPress={create} />}>
        <SystemField label="Nombre" value={form?.name ?? ''} onChangeText={(name) => change({ name })} autoFocus={!form?.name} maxLength={SHORT_TEXT_MAX} editable={!busy} />
        {[...same, ...(nearPhone && !same.includes(nearPhone) ? [nearPhone] : [])].map((client) => (
          <ListRow key={client.id} title={`Ya tienes a ${client.name}`} meta={client.phone ?? 'Sin teléfono'} value="Usar" chevron={false} onPress={() => pick(client.id)} disabled={busy} />
        ))}
        <SystemField label="Teléfono" value={form?.phone ?? ''} onChangeText={(phone) => change({ phone })} autoFocus={Boolean(form?.name)} keyboardType="phone-pad" inputMode="tel"
          editable={!busy} hint="Opcional. Sirve para escribirle." error={problem ?? (owner ? `Ese teléfono es de ${owner.name}.` : null)} />
      </SystemSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
  footer: { borderTopWidth: 1, paddingHorizontal: spacing.page, paddingTop: spacing.s12, gap: spacing.s4 },
});
