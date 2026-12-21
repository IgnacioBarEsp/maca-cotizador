// Los datos de una clienta (#416, 5.2), para agregarla o corregirla: nombre, teléfono, por dónde te contacta y una nota.
// Nada se escribe hasta «Guardar». Un teléfono que ya es de alguien no crea otra ficha: ofrece la suya. Un nombre igual,
// o un teléfono que sin su «+» es de otra clienta, solo avisa (#250). De la ficha ajena nunca se ven teléfono ni nota.
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { NOTE_MAX, SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { CLIENT_CHANNELS, type ClientChannel } from '../../../shared/src/domain/quote';
import { ownerWithoutPlus, phoneOwner, phoneProblem, sameNameClients } from '../quote/newClient';
import { clientInputOf, saveClient, type ClientInput, type ClientRecord } from '../quote/repository';
import type { SessionApi } from '../shell/useSession';
import { phoneForDisplay } from './labels';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { LeaveSheet } from './system/LeaveSheet';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

const CHANNEL_NAMES: Record<ClientChannel, string> = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', visita: 'En persona', plataforma: 'Plataforma', otro: 'Otro', telefono: 'Teléfono',
};
const CHANGED: Record<keyof ClientInput, string> = { name: 'el nombre', phone: 'el teléfono', channel: 'por dónde te contacta', notes: 'la nota', portrait117: 'la foto de perfil', instagramHandle117: 'el usuario de Instagram' };

/** Lo que se escribe; el teléfono, como lo lee la florista. */
const formOf = (client: ClientRecord | null, start?: { name?: string; phone?: string }): ClientInput => {
  const input = clientInputOf(client ?? undefined);
  return client ? { ...input, phone: input.phone && phoneForDisplay(input.phone) } : { ...input, name: start?.name ?? '', phone: start?.phone ?? '' };
};

export interface ClientaFormScreenProps {
  api: SessionApi;
  /** Sin ella, es una clienta nueva. */
  client: ClientRecord | null;
  start?: { name?: string; phone?: string };
  backLabel: string;
  onBack: () => void;
  onDirtyChange: (dirty: boolean) => void;
  leaving: boolean;
  onStay: () => void;
  onLeave: () => void;
  /** Abre otra ficha sin perder lo escrito. */
  onOpen: (id: string) => void;
  /** Se guardó, o el teléfono ya tenía ficha y se eligió esa: se sigue en ella. */
  onDone: (id: string) => void;
}

export function ClientaFormScreen({ api, client, start, backLabel, onBack, onDirtyChange, leaving, onStay, onLeave, onOpen, onDone }: ClientaFormScreenProps) {
  const { c, t } = useSystem();
  const [initial, setInitial] = useState(() => formOf(client, start));
  const [form, setForm] = useState(initial);
  // Contra qué se compara al guardar: si alguien más cambió la ficha, lo suyo no se pisa sin decirlo.
  const [base, setBase] = useState(() => clientInputOf(client ?? undefined));
  const [phoneLeft, setPhoneLeft] = useState(false);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  // Alguien con ese teléfono puede llegar de la otra cuenta justo antes de guardar: la encuentra el guardado.
  const [late, setLate] = useState<ClientRecord | null>(null);
  const writing = useRef(false);

  const fields = Object.keys(form) as (keyof ClientInput)[];
  // Un nombre que llega escrito desde la búsqueda ya es algo que guardar.
  const dirty = client ? fields.some((field) => form[field] !== initial[field]) : form.name.trim() !== '' || form.phone.trim() !== '' || form.notes.trim() !== '';
  useEffect(() => { onDirtyChange(dirty); }, [dirty]);

  const others = (api.quoteData?.clients ?? []).filter(({ id }) => id !== client?.id);
  const phoneChanged = !client || form.phone !== initial.phone;
  // Mientras guarda no se buscan repetidas: la ficha recién escrita se encontraría a sí misma.
  const owner = phoneChanged && !saving ? phoneOwner(others, form.phone) ?? (late && phoneOwner([late], form.phone)) : null;
  const withoutPlus = owner || saving || !phoneChanged ? null : ownerWithoutPlus(others, form.phone);
  const sameName = owner || saving || (client && form.name === initial.name) ? [] : sameNameClients(others, form.name);
  const wrongPhone = phoneChanged ? phoneProblem(form.phone) : null;
  const blocked = form.name.trim() === '' ? 'Escribe su nombre para guardarla.'
    : owner ? `Ese teléfono ya es de ${owner.name}.`
      : wrongPhone ? 'Completa el teléfono o déjalo vacío.' : null;

  const change = (values: Partial<ClientInput>) => {
    if (writing.current) return;
    setProblem('');
    setForm((current) => ({ ...current, ...values }));
  };

  const save = async () => {
    if (writing.current || blocked) return;
    writing.current = true;
    setSaving(true);
    setProblem('');
    let saved: string | null = null;
    try {
      // Lo que no se tocó viaja como estaba, también un teléfono viejo incompleto.
      const input = { ...form, phone: phoneChanged ? form.phone : base.phone };
      const result = await api.change((deps) => saveClient(deps, client?.id ?? null, input, client ? base : undefined));
      if (result?.status === 'saved') saved = result.id;
      else if (result?.status === 'duplicate') setLate(result.client);
      else if (result?.status === 'conflict') {
        const latest = formOf(result.client);
        // Lo suyo se queda escrito; lo que no había tocado se pone al día.
        setForm((current) => Object.fromEntries(fields.map((field) => [field, current[field] === initial[field] ? latest[field] : current[field]])) as unknown as ClientInput);
        setInitial(latest);
        setBase(clientInputOf(result.client));
        setProblem(`Alguien más cambió ${CHANGED[result.field]} mientras editabas. Si guardas otra vez, queda lo tuyo.`);
      } else setProblem(api.message || 'No se pudo guardar. Inténtalo otra vez.');
    } catch {
      setProblem('No se pudo guardar. Inténtalo otra vez.');
    }
    // Guardada, la pantalla se va: sigue ocupada hasta entonces.
    if (saved) { onDone(saved); return; }
    writing.current = false;
    setSaving(false);
    onStay();
  };

  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>{client ? 'Editar sus datos' : 'Nueva clienta'}</Text>
        {problem ? <Notice tone="terracota" text={problem} /> : null}
        <View>
          <SystemField label="Nombre" value={form.name} onChangeText={(name) => change({ name })} maxLength={SHORT_TEXT_MAX} autoFocus={!client && form.name === ''} editable={!saving} />
          <View accessibilityLiveRegion="polite">
            {sameName.map((other) => <ListRow key={other.id} title={`Ya tienes a ${other.name}`} meta="Ver su ficha" onPress={() => onOpen(other.id)} />)}
          </View>
        </View>
        <View>
          <SystemField label="Teléfono (opcional)" value={form.phone} onChangeText={(phone) => { setPhoneLeft(false); change({ phone }); }} onBlur={() => setPhoneLeft(true)}
            keyboardType="phone-pad" inputMode="tel" editable={!saving} hint="Sirve para llamarle o escribirle." error={phoneLeft ? wrongPhone : null} />
          <View accessibilityLiveRegion="polite">
            {owner ? <ListRow title={`Ese teléfono ya es de ${owner.name}`} meta={client ? 'Ver su ficha' : undefined} onPress={client ? () => onOpen(owner.id) : undefined} /> : null}
            {withoutPlus ? <ListRow title={`Sin el «+», es el teléfono de ${withoutPlus.name}`} meta="Ver su ficha" onPress={() => onOpen(withoutPlus.id)} /> : null}
          </View>
        </View>
        <View style={styles.group}>
          <Text style={[t.label, { color: c.meta }]}>Te contacta por</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Te contacta por" style={styles.chips}>
            {CLIENT_CHANNELS.map((channel) => <Chip key={channel} role="radio" label={CHANNEL_NAMES[channel]} selected={form.channel === channel} disabled={saving} onPress={() => change({ channel })} />)}
          </View>
        </View>
        <SystemField label="Nota (opcional)" value={form.notes} onChangeText={(notes) => change({ notes })} maxLength={NOTE_MAX} multiline placeholder="Le gustan las peonías" editable={!saving} />
      </ScrollView>
      <View style={styles.footer}>
        {owner && !client
          ? <SystemButton label={`Usar la ficha de ${owner.name}`} onPress={() => onDone(owner.id)} />
          : <SystemButton label="Guardar" busy={saving} busyLabel="Guardando…" disabled={blocked !== null || !dirty} reason={dirty && blocked ? blocked : undefined} onPress={save} />}
      </View>
      <LeaveSheet open={leaving} consequence={form.name.trim() ? `Tienes datos sin guardar de ${form.name.trim()}.` : 'Tienes datos sin guardar.'} blocked={blocked} busy={saving}
        onSave={() => void save()} onDiscard={onLeave} onStay={onStay} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
  group: { gap: spacing.s8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  footer: { paddingHorizontal: spacing.page, paddingVertical: spacing.s12, gap: spacing.s8 },
});
