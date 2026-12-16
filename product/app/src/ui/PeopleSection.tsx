// Personas del taller (#416, 5.2; P-22, P-35): una administradora aprueba a quien pidió entrar, dice qué puede cambiar cada
// una y quita accesos. Un renglón por persona; lo demás, en su hoja. El servidor vuelve a comprobar cada acción.
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  DEFAULT_PERMISSIONS, PERMISSION_LABELS, PERMISSIONS, type AccountEntry, type Permission, type Role,
} from '../../../shared/src/domain/accounts';
import { formatShopDate } from '../catalog/format';
import type { SessionApi } from '../shell/useSession';
import { rightsLine } from './accountCopy';
import { SettingsGroup, SettingsPage } from './SettingsPage';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { ConfirmSheet } from './system/ConfirmSheet';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SkeletonRows } from './system/Skeleton';
import { SystemSwitch } from './system/Switch';
import { useSystem } from './system/SystemProvider';
import { spacing } from './system/tokens';

interface Rights { role: Role; permissions: Permission[] }

export const PEOPLE_COPY = {
  heading: 'Personas del taller',
  intro: 'Quien crea una cuenta espera aquí hasta que una administradora la aprueba.',
  waiting: (count: number) => (count === 1 ? '1 persona espera tu aprobación' : `${count} personas esperan tu aprobación`),
  unverified: 'Correo sin confirmar: revisa que sea de alguien que conoces.',
  admin: 'Administradora',
  adminHint: 'Puede cambiar todo y aprobar personas',
  approve: 'Aprobar',
  reject: 'Rechazar',
  rejectNote: 'Su solicitud se borra; puede volver a pedirla.',
  save: 'Guardar permisos',
  remove: 'Quitar acceso',
  removeNote: 'Su teléfono borra lo suyo la próxima vez que se conecte. Lo que ya guardó en la cuenta se queda.',
  you: ' (tú)',
} as const;

function nameOf(entry: AccountEntry): string {
  return entry.name ?? entry.email ?? 'Cuenta sin nombre';
}

/** Role and permission switches; a new person starts as a collaborator without permissions (safe default). */
function RightsEditor({ value, onChange, disabled }: { value: Rights; onChange: (value: Rights) => void; disabled: boolean }) {
  return (
    <View>
      <SystemSwitch label={PEOPLE_COPY.admin} hint={PEOPLE_COPY.adminHint} value={value.role === 'admin'} disabled={disabled}
        onChange={(admin) => onChange({ role: admin ? 'admin' : 'colaboradora', permissions: admin ? [] : value.permissions })} />
      {value.role === 'colaboradora' ? PERMISSIONS.map((permission) => (
        <SystemSwitch key={permission} label={PERMISSION_LABELS[permission].title} hint={PERMISSION_LABELS[permission].detail}
          value={value.permissions.includes(permission)} disabled={disabled}
          onChange={(on) => onChange({
            role: 'colaboradora',
            permissions: PERMISSIONS.filter((item) => (item === permission ? on : value.permissions.includes(item))),
          })} />
      )) : null}
    </View>
  );
}

type Ask = { entry: AccountEntry; kind: 'rechazar' | 'quitar' };

export function PeopleScreen({ api, active = true, backLabel, onBack }: { api: SessionApi; active?: boolean; backLabel: string; onBack: () => void }) {
  const { c, t } = useSystem();
  const [person, setPerson] = useState<{ entry: AccountEntry; rights: Rights } | null>(null);
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  const [asking, setAsking] = useState(false);
  // La pregunta se abre cuando la hoja de la persona ya se fue: nunca dos hojas a la vez.
  const next = useRef<Ask | null>(null);
  const today = new Date();
  const { loadPeople } = api;
  useEffect(() => { if (active) void loadPeople(); }, [active, loadPeople]);

  const people = api.people ?? [];
  const pending = people.filter((entry) => entry.status === 'pendiente');
  const members = people.filter((entry) => entry.status === 'activa');
  const waiting = person?.entry.status === 'pendiente';
  const self = person !== null && person.entry.uid === api.account?.uid;

  function show(entry: AccountEntry) {
    api.setMessage('');
    setPerson({ entry, rights: entry.status === 'pendiente' ? { role: 'colaboradora', permissions: [...DEFAULT_PERMISSIONS] } : { role: entry.role, permissions: entry.permissions } });
    setOpen(true);
  }

  async function decide() {
    if (!person) return;
    const { entry, rights } = person;
    if (await api.changePerson(entry.uid, { action: waiting ? 'aprobar' : 'cambiar', role: rights.role, permissions: rights.permissions })) setOpen(false);
  }

  return (
    <SettingsPage title={PEOPLE_COPY.heading} backLabel={backLabel} onBack={onBack}>
      {api.message !== '' && !open ? <Notice tone="terracota" text={api.message} /> : null}
      <Text style={[t.meta, { color: c.meta }]}>{PEOPLE_COPY.intro}</Text>
      {api.people === null ? <SkeletonRows count={3} kind="fila" active /> : null}
      {pending.length > 0 ? (
        <SettingsGroup title={PEOPLE_COPY.waiting(pending.length)}>
          {pending.map((entry) => (
            <ListRow key={entry.uid} title={nameOf(entry)} disabled={api.busy} onPress={() => show(entry)}
              meta={[...(entry.email && entry.name ? [entry.email] : []), ...(entry.requestedAt ? [`Pidió acceso el ${formatShopDate(entry.requestedAt, today)}`] : [])]} />
          ))}
        </SettingsGroup>
      ) : null}
      <View>
        {members.map((entry) => (
          <ListRow key={entry.uid} title={`${nameOf(entry)}${entry.uid === api.account?.uid ? PEOPLE_COPY.you : ''}`} meta={rightsLine(entry)} disabled={api.busy} onPress={() => show(entry)} />
        ))}
      </View>

      <SystemSheet open={open} title={person ? nameOf(person.entry) : ''} dismissible={!api.busy} onClose={() => setOpen(false)}
        onClosed={() => { if (next.current) { setAsk(next.current); setAsking(true); next.current = null; } }}
        footer={<>
          <SystemButton label={waiting ? PEOPLE_COPY.approve : PEOPLE_COPY.save} busy={api.busy} busyLabel="Guardando…" onPress={() => void decide()} />
          {/* Her own access goes with «Cerrar sesión» or «Borrar mi cuenta», which say what happens on this phone. */}
          {person && !self ? <SystemButton level="terciario" destructive label={waiting ? PEOPLE_COPY.reject : PEOPLE_COPY.remove} disabled={api.busy}
            onPress={() => { next.current = { entry: person.entry, kind: waiting ? 'rechazar' : 'quitar' }; setOpen(false); }} /> : null}
        </>}>
        {person ? (
          <View style={styles.sheet}>
            {person.entry.email && person.entry.name ? <Text style={[t.meta, { color: c.meta }]}>{person.entry.email}</Text> : null}
            {/* Orquestador m4 (#292): a warning before «Aprobar», not a gray note under the date. */}
            {waiting && !person.entry.emailVerified ? <Notice tone="ocre" text={PEOPLE_COPY.unverified} /> : null}
            <RightsEditor value={person.rights} disabled={api.busy} onChange={(rights) => setPerson({ ...person, rights })} />
            <Text style={[t.meta, { color: c.meta }]}>{rightsLine(person.rights)}</Text>
            {api.message !== '' ? <Notice tone="terracota" text={api.message} /> : null}
          </View>
        ) : null}
      </SystemSheet>
      <ConfirmSheet open={asking} question={ask ? `¿${ask.kind === 'rechazar' ? 'Rechazar a' : 'Quitar el acceso de'} ${nameOf(ask.entry)}?` : ''}
        consequence={ask?.kind === 'rechazar' ? PEOPLE_COPY.rejectNote : PEOPLE_COPY.removeNote}
        confirmLabel={ask?.kind === 'rechazar' ? PEOPLE_COPY.reject : PEOPLE_COPY.remove}
        onConfirm={() => { setAsking(false); if (ask) void api.changePerson(ask.entry.uid, { action: ask.kind }); }} onCancel={() => setAsking(false)} />
    </SettingsPage>
  );
}

const styles = StyleSheet.create({ sheet: { gap: spacing.s12, paddingBottom: spacing.s16 } });
