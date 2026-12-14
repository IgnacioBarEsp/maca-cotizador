// «Fechas especiales», the last preference of Ajustes › Preferencias (P-07, #256; P-21). The general switch rules every
// reminder: while it is off the list and «Agregar fecha» are hidden, as in the phone's own settings (P-29 ronda 2). If the phone blocks MACA's notices, the switches keep her choice and the
// line under the general one says what is missing.
import { randomUUID } from 'expo-crypto';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SessionApi } from '../shell/useSession';
import { canAddSpecialDate, formatSpecialDate, MAX_SPECIAL_DATES, sortUpcomingSpecialDates, undoableSpecialDates, withSpecialDateBack, type SpecialDate } from '../specialDates/dates';
import { specialDatesDatum } from '../specialDates/notifications';
import { Icon } from './art';
import { ChevronRow, Notice, Tap, Toggle } from './kit';
import { SpecialDateSheet } from './SpecialDateSheet';
import { LARGE_TEXT, useTextScale } from './textScale';
import { color, space, TARGET, type } from './theme';
import { UndoLine, useControlFocus } from './UndoLine';

const SHOWN = 3;

export function SpecialDates({ api, active }: { api: SessionApi; active: boolean }) {
  const { specialDates: state, specialDatesSupported: supported } = api;
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState<SpecialDate | 'new' | null>(null);
  // Her own dates taken away in this visit; each leaves «Deshacer» in its line until she leaves Ajustes.
  const [removed, setRemoved] = useState<SpecialDate[]>([]);
  const [failed, setFailed] = useState(false);
  // A «Deshacer» that found the list full again: the date did not come back, and the line says so.
  const [noRoom, setNoRoom] = useState('');
  const { control, focus } = useControlFocus();
  // With large text the name takes the room of the line and its margins, so no word breaks.
  const large = useTextScale() >= LARGE_TEXT;
  useEffect(() => { if (!active) setRemoved([]); }, [active]);

  const enabled = supported && state.enabled;
  // With the list full again no «Deshacer» is offered: it would go away without bringing the date back (r2-3).
  const gone = undoableSpecialDates(state, removed);
  const rows = sortUpcomingSpecialDates([...state.dates, ...gone], new Date());
  // Folded, the list shows the next dates that send a reminder. Which ones is decided when she arrives, turns the general
  // switch or adds, removes or brings back a date: turning one off keeps it in its place, so no row moves under her finger (rule 10).
  const pinned = useMemo(() => upcomingOn(rows), [active, enabled, state.dates.length, gone.length]);
  const shown = expanded ? rows : rows.filter(({ id }) => pinned.includes(id));

  async function write(action: () => Promise<void>): Promise<boolean> {
    setFailed(false);
    setNoRoom('');
    try {
      await action();
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }

  function saved(entry: SpecialDate) {
    setEditing(null);
    // A date beyond the first three would be saved out of sight.
    const dates = [...state.dates.filter(({ id }) => id !== entry.id), entry];
    // With the list full again, the removed date no longer has room to come back.
    if (!canAddSpecialDate({ ...state, dates })) setRemoved([]);
    if (!upcomingOn(sortUpcomingSpecialDates([...dates, ...gone], new Date())).includes(entry.id)) setExpanded(true);
    focus(entry.id);
  }

  async function remove(entry: SpecialDate) {
    setEditing(null);
    if (!await write(() => api.removeSpecialDate(entry.id))) return;
    setRemoved((entries) => [...entries.filter(({ id }) => id !== entry.id), entry]);
    focus(entry.id);
  }

  async function bringBack(entry: SpecialDate) {
    let back = false;
    if (!await write(async () => { back = await api.bringBackSpecialDate(entry); })) return;
    // Another «Deshacer» filled the list first: this date did not come back, and no other has room either.
    if (!back) {
      setRemoved([]);
      setNoRoom(entry.name);
      return;
    }
    // The date that fills the list leaves no room for the others she took away.
    const full = !canAddSpecialDate(withSpecialDateBack(state, entry));
    setRemoved((entries) => full ? [] : entries.filter(({ id }) => id !== entry.id));
    focus(entry.id);
  }

  return (
    <View style={styles.section}>
      <Toggle label="Fechas especiales" value={enabled} disabled={!supported}
        hint={!supported ? 'Solo en la app del teléfono' : api.specialDateReminderStatus === 'denied' && enabled ? undefined : specialDatesDatum(state, new Date())}
        onChange={(value) => void write(() => api.toggleSpecialDates(value))} />
      {state.review && (
        <Notice>No pude leer todas tus fechas guardadas. Revísalas: lo que cambies se guarda de nuevo.</Notice>
      )}
      {enabled && api.specialDateReminderStatus === 'denied' && (
        <Notice>Permite los avisos de MACA en los ajustes del teléfono para recibirlos.</Notice>
      )}
      {enabled && <>
      {shown.map(({ nextDate: _, ...entry }) => {
        const day = formatSpecialDate(entry.month, entry.day);
        if (gone.some(({ id }) => id === entry.id)) {
          return <UndoLine key={entry.id} text={`Quitaste ${entry.name}.`} spoken={`volver a poner ${entry.name}`}
            controlRef={control(entry.id)} onUndo={() => void bringBack(entry)} />;
        }
        // Every date shows its day in grey, on or off: the switch alone says whether it sends a reminder (P-29 ronda 2).
        return (
          <View key={entry.id} style={[styles.date, large && styles.dateLarge]}>
            <View style={styles.flex}>
              <Tap ref={control(entry.id)} wide instant style={styles.open} accessibilityLabel={`${entry.name}, ${day}`} onPress={() => setEditing(entry)}>
                <Text style={type.strong}>{entry.name}</Text>
                <Text style={type.small}>{day}</Text>
              </Tap>
            </View>
            {!large && <View style={styles.split} />}
            <Toggle bare label={`Avisar de ${entry.name}, ${day}`} value={!entry.off}
              onChange={(on) => void write(() => api.turnSpecialDate(entry.id, on))} />
          </View>
        );
      })}
      {rows.length > pinned.length && (
        <ChevronRow label={expanded ? 'Ver menos fechas' : `Ver tus ${rows.length - gone.length} fechas`} expanded={expanded}
          onPress={() => setExpanded((current) => !current)} />
      )}
      {!canAddSpecialDate(state) ? (
        // One line says why no other date fits, also when a «Deshacer» found the list full (r4).
        <Text style={type.small}>{noRoom !== '' ? `No volvió ${noRoom}: ya` : 'Ya'} tienes {MAX_SPECIAL_DATES} fechas tuyas. Quita una para agregar otra.</Text>
      ) : (
        <Tap wide instant style={styles.add} accessibilityLabel="Agregar fecha especial" onPress={() => setEditing('new')}>
          <Icon name="plus" size={18} tint={color.ink} />
          <Text style={type.strong}>Agregar fecha</Text>
        </Tap>
      )}
      </>}
      {failed && <Notice tone="error">No pude guardar el cambio. Vuelve a intentarlo.</Notice>}
      {editing && <SpecialDateSheet api={api} date={editing === 'new' ? null : editing} newId={randomUUID}
        onClose={() => setEditing(null)} onSaved={saved} onRemove={(entry) => void remove(entry)} />}
    </View>
  );
}

/** What the folded list shows: every date when they are three or fewer, else the next three that send a reminder. */
function upcomingOn(rows: SpecialDate[]): string[] {
  return (rows.length <= SHOWN ? rows : rows.filter(({ off }) => !off).slice(0, SHOWN)).map(({ id }) => id);
}

const styles = StyleSheet.create({
  section: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line, paddingTop: space.sm },
  flex: { flex: 1, minWidth: 0 },
  date: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md },
  dateLarge: { gap: 0 },
  open: { minHeight: 56, justifyContent: 'center', paddingVertical: space.xs },
  // Tapping the name opens the date; tapping past the line turns it on or off, as in the phone's own settings.
  split: { width: 1, height: space.xxl, backgroundColor: color.line },
  add: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
