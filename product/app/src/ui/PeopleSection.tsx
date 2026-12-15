// «Personas» inside «Cuenta» (P-22): an administrator approves who asked to join, says what each one may change, and
// removes access. Only administrators see it; the Worker checks every action again.
// P-35 (#355): «Cuenta» shows one row, «Personas del taller · N», that opens this list on its own screen; each person is
// one row, and her «Cambiar permisos» and «Quitar acceso» appear only under the person tapped.
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  DEFAULT_PERMISSIONS, PERMISSION_LABELS, PERMISSIONS, ROLE_LABELS, type AccountEntry, type Permission, type Role,
} from '../../../shared/src/domain/accounts';
import { formatShopDate } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { ActionRow, ActionRows, BackBar, Body, Button, ConfirmWindow, Notice, Screen, Tap, Title, Toggle, useBack, styles as kit } from './kit';
import { rightsLine } from './accountCopy';
import { color, space, type } from './theme';

interface Rights { role: Role; permissions: Permission[] }

export { limitsLine, rightsLine } from './accountCopy';

export const PEOPLE_COPY = {
  heading: 'Personas del taller',
  row: (count: number | null) => (count === null ? 'Personas del taller' : `Personas del taller · ${count}`),
  intro: 'Quien crea una cuenta espera aquí hasta que una administradora la aprueba.',
  waiting: (count: number) => (count === 1 ? '1 persona espera tu aprobación' : `${count} personas esperan tu aprobación`),
  unverified: 'Correo sin confirmar: revisa que sea de alguien que conoces.',
  admin: 'Administradora',
  adminHint: 'Puede cambiar todo y aprobar personas',
  approve: 'Aprobar',
  reject: 'Rechazar',
  rejectQuestion: (name: string) => `¿Rechazar a ${name}? Su solicitud se borra; puede volver a pedirla.`,
  edit: 'Cambiar permisos',
  save: 'Guardar permisos',
  remove: 'Quitar acceso',
  removeQuestion: (name: string) => `¿Quitar el acceso de ${name}? Su teléfono borra lo suyo la próxima vez que se conecte. Lo que ya guardó en la cuenta se queda.`,
  keep: 'Conservar',
  you: ' (tú)',
} as const;

function nameOf(entry: AccountEntry): string {
  return entry.name ?? entry.email ?? 'Cuenta sin nombre';
}

/** Role and permission switches; a new person starts as a collaborator without permissions (safe default). */
function RightsEditor({ value, onChange, disabled }: { value: Rights; onChange: (value: Rights) => void; disabled: boolean }) {
  return (
    <View style={styles.editor}>
      <Toggle compact label={PEOPLE_COPY.admin} hint={PEOPLE_COPY.adminHint} value={value.role === 'admin'} disabled={disabled}
        onChange={(admin) => onChange({ role: admin ? 'admin' : 'colaboradora', permissions: admin ? [] : value.permissions })} />
      {value.role === 'colaboradora' && PERMISSIONS.map((permission) => (
        <Toggle compact key={permission} label={PERMISSION_LABELS[permission].title} hint={PERMISSION_LABELS[permission].detail}
          value={value.permissions.includes(permission)} disabled={disabled}
          onChange={(on) => onChange({
            role: 'colaboradora',
            permissions: PERMISSIONS.filter((item) => (item === permission ? on : value.permissions.includes(item))),
          })} />
      ))}
    </View>
  );
}

export function PeopleSection({ api, active = true }: { api: SessionApi; active?: boolean }) {
  const [drafts, setDrafts] = useState<Record<string, Rights>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ uid: string; kind: 'rechazar' | 'quitar' } | null>(null);
  const rows = useRef(new Map<string, View>()).current;
  const today = new Date();
  const { loadPeople } = api;

  useEffect(() => {
    if (active) void loadPeople();
  }, [active, loadPeople]);

  const people = api.people ?? [];
  const pending = people.filter((entry) => entry.status === 'pendiente');
  // P-53, tarea 3.6: nunca dos llenos a la vista. «Aprobar» es lleno con una sola solicitud y nadie en edición; con más,
  // cada uno es secundario con raya, y «Guardar» de una persona es lleno solo sin solicitudes.
  const oneRequest = pending.length === 1 && editing === null;
  const members = people.filter((entry) => entry.status === 'activa');
  const draftOf = (entry: AccountEntry): Rights =>
    drafts[entry.uid] ?? { role: entry.status === 'pendiente' ? 'colaboradora' : entry.role, permissions: entry.status === 'pendiente' ? [...DEFAULT_PERMISSIONS] : entry.permissions };
  const setDraft = (uid: string, value: Rights) => setDrafts((current) => ({ ...current, [uid]: value }));
  const forget = (uid: string) => setDrafts(({ [uid]: _gone, ...rest }) => rest);

  const decide = async (entry: AccountEntry, action: 'aprobar' | 'cambiar') => {
    const rights = draftOf(entry);
    if (await api.changePerson(entry.uid, { action, role: rights.role, permissions: rights.permissions })) {
      forget(entry.uid);
      setEditing(null);
    }
  };

  const confirmWindow = (entry: AccountEntry, kind: 'rechazar' | 'quitar') => (
    <ConfirmWindow open={confirm?.uid === entry.uid && confirm.kind === kind} anchor={() => rows.get(`${kind}:${entry.uid}`)} side="above"
      disabled={api.busy}
      label={kind === 'rechazar' ? PEOPLE_COPY.rejectQuestion(nameOf(entry)) : PEOPLE_COPY.removeQuestion(nameOf(entry))}
      raised={<View style={kit.actionRow}><Text style={[kit.actionRowText, kit.actionRowDanger]}>{kind === 'rechazar' ? PEOPLE_COPY.reject : PEOPLE_COPY.remove}</Text></View>}
      choices={[
        { label: PEOPLE_COPY.keep, onPress: () => undefined },
        { label: kind === 'rechazar' ? PEOPLE_COPY.reject : PEOPLE_COPY.remove, danger: true, onPress: () => void api.changePerson(entry.uid, { action: kind }) },
      ]}
      onClose={() => setConfirm(null)} />
  );

  return (
    <View style={styles.section}>
      <Body muted>{PEOPLE_COPY.intro}</Body>
      {api.people === null && <Body muted>Leyendo las personas de la cuenta…</Body>}

      {pending.length > 0 && <Text style={type.strong} accessibilityRole="header">{PEOPLE_COPY.waiting(pending.length)}</Text>}
      {pending.map((entry) => (
        <View key={entry.uid} style={styles.entry}>
          <Text style={type.strong}>{nameOf(entry)}</Text>
          {entry.email && <Body muted>{entry.email}</Body>}
          {entry.requestedAt && <Text style={type.small}>Pidió acceso el {formatShopDate(entry.requestedAt, today)}</Text>}
          {/* Orquestador m4 (#292): a warning before «Aprobar», not a gray note under the date. */}
          {!entry.emailVerified && <Notice tone="warn">{PEOPLE_COPY.unverified}</Notice>}
          <RightsEditor value={draftOf(entry)} onChange={(value) => setDraft(entry.uid, value)} disabled={api.busy} />
          <Body muted>{rightsLine(draftOf(entry))}</Body>
          <Button variant={oneRequest ? 'filled' : 'ruled'} wrapLabel label={`${PEOPLE_COPY.approve} a ${nameOf(entry)}`} disabled={api.busy} onPress={() => void decide(entry, 'aprobar')} />
          <ActionRows>
            <ActionRow tone="danger" label={PEOPLE_COPY.reject} disabled={api.busy}
              ref={(row) => { if (row) rows.set(`rechazar:${entry.uid}`, row); }} onPress={() => setConfirm({ uid: entry.uid, kind: 'rechazar' })} />
          </ActionRows>
          {confirmWindow(entry, 'rechazar')}
        </View>
      ))}

      {members.map((entry) => {
        const self = entry.uid === api.account?.uid;
        const shown = open === entry.uid || editing === entry.uid;
        const rights = rightsLine(editing === entry.uid ? draftOf(entry) : entry);
        return (
          <View key={entry.uid} style={styles.member}>
            <Tap wide onPress={() => { if (editing !== entry.uid) setOpen(shown ? null : entry.uid); }}
              accessibilityLabel={`${nameOf(entry)}${self ? PEOPLE_COPY.you : ''}, ${rights}`} style={styles.memberRow}>
              <Text style={type.strong}>{nameOf(entry)}{self ? PEOPLE_COPY.you : ''}</Text>
              <Text style={type.small}>{rights}</Text>
            </Tap>
            {shown && entry.email && entry.name && <Body muted>{entry.email}</Body>}
            {!shown ? null : editing === entry.uid ? (
              <>
                <RightsEditor value={draftOf(entry)} onChange={(value) => setDraft(entry.uid, value)} disabled={api.busy} />
                <Button variant={pending.length === 0 ? 'filled' : 'ruled'} label={PEOPLE_COPY.save} disabled={api.busy} onPress={() => void decide(entry, 'cambiar')} />
                <ActionRows>
                  <ActionRow label="Cancelar" disabled={api.busy} onPress={() => { forget(entry.uid); setEditing(null); }} />
                </ActionRows>
              </>
            ) : (
              <ActionRows>
                <ActionRow tone="blue" label={PEOPLE_COPY.edit} disabled={api.busy} onPress={() => { forget(entry.uid); setEditing(entry.uid); }} />
                {/* Her own access goes with «Cerrar sesión» or «Borrar mi cuenta», which say what happens on this phone. */}
                {!self && <ActionRow tone="danger" label={PEOPLE_COPY.remove} disabled={api.busy}
                  ref={(row) => { if (row) rows.set(`quitar:${entry.uid}`, row); }} onPress={() => setConfirm({ uid: entry.uid, kind: 'quitar' })} />}
              </ActionRows>
            )}
            {!self && confirmWindow(entry, 'quitar')}
          </View>
        );
      })}
    </View>
  );
}

/** Its own screen, opened from «Personas del taller · N» in «Cuenta» (P-35). */
export function PeopleScreen({ api, active = true, onDone }: { api: SessionApi; active?: boolean; onDone: () => void }) {
  useBack(onDone, active && api.phase === 'lista');
  return (
    <View style={{ flex: 1, backgroundColor: color.cream }}>
      <BackBar label="Cuenta" onPress={onDone} />
      <Screen>
        <Title>{PEOPLE_COPY.heading}</Title>
        <PeopleSection api={api} active={active} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  member: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: color.line, paddingBottom: space.xs },
  memberRow: { minHeight: 56, justifyContent: 'center', gap: 2 },
  section: { gap: space.md },
  entry: { gap: space.sm },
  editor: { gap: space.xs },
});
