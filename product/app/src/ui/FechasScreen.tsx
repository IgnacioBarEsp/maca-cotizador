// Las fechas de las que avisa MACA (#416, 5.3; P-07, #256): una lista simple detrás de un solo interruptor. Cada fecha se
// cambia en su hoja; las de México no se quitan, solo dejan de avisar. Nada se escribe hasta «Guardar».
import { randomUUID } from 'expo-crypto';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import type { SessionApi } from '../shell/useSession';
import { canAddSpecialDate, formatSpecialDate, MAX_SPECIAL_DATES, mexicanDate, readSpecialDay, sortUpcomingSpecialDates, type SpecialDate } from '../specialDates/dates';
import { SettingsPage } from './SettingsPage';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { SystemSwitch } from './system/Switch';
import { SystemField } from './system/TextField';
import { useToast } from './system/Toast';
import { spacing } from './system/tokens';

interface Editing { date: SpecialDate | null; name: string; day: string; on: boolean; problem: { at: 'name' | 'day'; text: string } | null }

export function FechasScreen({ api, backLabel, onBack }: { api: SessionApi; backLabel: string; onBack: () => void }) {
  const toast = useToast();
  const { specialDates: state } = api;
  const [editing, setEditing] = useState<Editing | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const writing = useRef(false);
  const canAdd = canAddSpecialDate(state);
  const base = editing?.date ? mexicanDate(editing.date.id) : undefined;
  const baseDay = base && formatSpecialDate(base.month, base.day);
  const moved = Boolean(editing && base && (editing.name.trim() !== base.name || editing.day.trim() !== baseDay));

  function edit(date: SpecialDate | null) {
    setFailed('');
    setEditing({ date, name: date?.name ?? '', day: date ? formatSpecialDate(date.month, date.day) : '', on: !date?.off, problem: null });
    setOpen(true);
  }

  async function write(action: () => Promise<unknown>): Promise<boolean> {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    setFailed('');
    try {
      await action();
      return true;
    } catch {
      setFailed('No pude guardar el cambio. Vuelve a intentarlo.');
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  async function save() {
    if (!editing) return;
    const { date, on } = editing;
    const name = editing.name.trim();
    const read = readSpecialDay(editing.day);
    if (!name) return setEditing({ ...editing, problem: { at: 'name', text: 'Escribe un nombre para la fecha.' } });
    if ('problem' in read) return setEditing({ ...editing, problem: { at: 'day', text: read.problem } });
    const offChanged = date && on !== !date.off;
    if (date && date.name === name && date.month === read.month && date.day === read.day && !offChanged) {
      setOpen(false);
      return;
    }
    const next: SpecialDate = {
      id: date?.id ?? randomUUID(), name, month: read.month, day: read.day,
      ...(date ? {} : { custom: true }),
      ...(offChanged ? { off: !on } : {}),
    };
    if (await write(() => api.saveSpecialDate(next))) setOpen(false);
  }

  async function remove(date: SpecialDate) {
    if (!await write(() => api.removeSpecialDate(date.id))) return;
    setOpen(false);
    toast.show({ text: date.name.length <= 30 ? `Quitaste «${date.name}».` : 'Quitaste esa fecha.', onUndo: () => void bringBack(date) });
  }

  async function bringBack(date: SpecialDate) {
    let back = false;
    if (await write(async () => { back = await api.bringBackSpecialDate(date); }) && !back) setFailed(`No volvió «${date.name}»: ya tienes ${MAX_SPECIAL_DATES} fechas tuyas.`);
  }

  return (
    <SettingsPage title="Tus fechas" backLabel={backLabel} onBack={onBack}
      footer={<SystemButton icon={Plus} label="Agregar fecha" disabled={!canAdd || busy} reason={canAdd ? undefined : `Ya tienes ${MAX_SPECIAL_DATES} fechas tuyas. Quita una para agregar otra.`} onPress={() => edit(null)} />}>
      {failed !== '' && !open ? <Notice tone="terracota" text={failed} /> : null}
      {state.review ? <Notice tone="ocre" text="No pude leer todas tus fechas guardadas. Revísalas: lo que cambies se guarda de nuevo." /> : null}
      <View>
        {sortUpcomingSpecialDates(state.dates, new Date()).map(({ nextDate: _next, ...date }) => (
          <ListRow key={date.id} title={date.name} meta={formatSpecialDate(date.month, date.day)} value={date.off ? 'Sin aviso' : undefined} disabled={busy} onPress={() => edit(date)} />
        ))}
      </View>
      <SystemSheet open={open} title={editing?.date ? 'Cambiar fecha' : 'Fecha nueva'} onClose={() => setOpen(false)} dismissible={!busy}
        footer={<>
          <SystemButton label="Guardar" busy={busy} busyLabel="Guardando…" onPress={() => void save()} />
          {editing?.date && !base ? <SystemButton level="terciario" destructive label="Quitar fecha" disabled={busy} onPress={() => void remove(editing.date!)} /> : null}
        </>}>
        {editing ? (
          <View style={styles.sheet}>
            {failed !== '' ? <Notice tone="terracota" text={failed} /> : null}
            <SystemField label="Nombre" value={editing.name} maxLength={SHORT_TEXT_MAX} autoFocus={!editing.date} editable={!busy}
              error={editing.problem?.at === 'name' ? editing.problem.text : null} onChangeText={(name) => setEditing({ ...editing, name, problem: null })} />
            <SystemField label="Día" value={editing.day} placeholder="15 de mayo" editable={!busy}
              error={editing.problem?.at === 'day' ? editing.problem.text : null} onChangeText={(day) => setEditing({ ...editing, day, problem: null })} />
            {editing.date ? <SystemSwitch label="Avisarme de esta fecha" value={editing.on} disabled={busy} onChange={(on) => setEditing({ ...editing, on })} /> : null}
            {moved && base ? <SystemButton level="terciario" inline style={styles.textAction} label={`Volver a «${base.name}», ${baseDay}`} disabled={busy} onPress={() => setEditing({ ...editing, name: base.name, day: baseDay!, problem: null })} /> : null}
          </View>
        ) : null}
      </SystemSheet>
    </SettingsPage>
  );
}

const styles = StyleSheet.create({ sheet: { gap: spacing.s16, paddingBottom: spacing.s16 }, textAction: { marginLeft: -spacing.s12 } });
