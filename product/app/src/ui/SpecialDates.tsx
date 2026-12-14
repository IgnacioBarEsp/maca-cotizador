// «Fechas especiales», the last row of the Ajustes board (P-07, #256; «Ajustes A» of #135). The general switch rules every
// reminder: while it is off no date shows a switch. If the phone blocks MACA's notices, the switches keep her choice and the
// line under the general one says what is missing.
import { randomUUID } from 'expo-crypto';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SessionApi } from '../shell/useSession';
import { canAddSpecialDate, formatSpecialDate, MAX_SPECIAL_DATES, sortUpcomingSpecialDates, undoableSpecialDates, withSpecialDateBack, type SpecialDate } from '../specialDates/dates';
import { specialDatesDatum } from '../specialDates/notifications';
import { Icon } from './art';
import { ChevronRow, Notice, scalableSize, Tap, Toggle } from './kit';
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
  const shown = expanded ? rows : rows.slice(0, SHOWN);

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
    if (sortUpcomingSpecialDates([...dates, ...gone], new Date()).findIndex(({ id }) => id === entry.id) >= SHOWN) setExpanded(true);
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
      <Toggle heading label="Fechas especiales" value={enabled} disabled={!supported}
        hint={!supported ? 'Solo en la app del teléfono' : api.specialDateReminderStatus === 'denied' && enabled ? undefined : specialDatesDatum(state, new Date())}
        onChange={(value) => void write(() => api.toggleSpecialDates(value))} />
      {state.review && (
        <Notice>No pude leer todas tus fechas guardadas. Revísalas: lo que cambies se guarda de nuevo.</Notice>
      )}
      {enabled && api.specialDateReminderStatus === 'denied' && (
        <Notice>Permite los avisos de MACA en los ajustes del teléfono para recibirlos.</Notice>
      )}
      {shown.map(({ nextDate: _, ...entry }) => {
        const day = formatSpecialDate(entry.month, entry.day);
        if (gone.some(({ id }) => id === entry.id)) {
          return <UndoLine key={entry.id} text={`Quitaste ${entry.name}.`} spoken={`volver a poner ${entry.name}`}
            controlRef={control(entry.id)} onUndo={() => void bringBack(entry)} />;
        }
        // A date that is not on shows only its name and its switch; the day appears when it is turned on (P-29).
        const on = enabled && !entry.off;
        return (
          <View key={entry.id} style={[styles.date, large && styles.dateLarge]}>
            <View style={styles.flex}>
              <Tap ref={control(entry.id)} wide instant style={styles.open} accessibilityLabel={on ? `${entry.name}, ${day}` : entry.name} onPress={() => setEditing(entry)}>
                <View style={styles.openLine}>
                  <View style={styles.flex}>
                    <Text style={styles.name}>{entry.name}</Text>
                    {on && <Text style={styles.small}>{day}</Text>}
                  </View>
                  {/* With the general switch off no switch is left to say the line is a control: the chevron of the other rows does (P-29). */}
                  {!enabled && <Icon name="chevron" size={15} tint={color.muted} />}
                </View>
              </Tap>
            </View>
            {enabled && <>
              {!large && <View style={styles.split} />}
              <Toggle bare label={`Avisar de ${entry.name}, ${day}`} value={!entry.off}
                onChange={(on) => void write(() => api.turnSpecialDate(entry.id, on))} />
            </>}
          </View>
        );
      })}
      {rows.length > SHOWN && (
        <ChevronRow label={expanded ? 'Ver menos fechas' : `Ver tus ${rows.length - gone.length} fechas`} expanded={expanded}
          onPress={() => setExpanded((current) => !current)} />
      )}
      {failed && <Notice tone="error">No pude guardar el cambio. Vuelve a intentarlo.</Notice>}
      {!canAddSpecialDate(state) ? (
        // One line says why no other date fits, also when a «Deshacer» found the list full (r4).
        <Text style={styles.small}>{noRoom !== '' ? `No volvió ${noRoom}: ya` : 'Ya'} tienes {MAX_SPECIAL_DATES} fechas tuyas. Quita una para agregar otra.</Text>
      ) : (
        <Tap wide instant style={styles.add} accessibilityLabel="Agregar fecha especial" onPress={() => setEditing('new')}>
          <Icon name="plus" size={18} tint={color.ink} />
          <Text style={styles.name}>Agregar fecha</Text>
        </Tap>
      )}
      {editing && <SpecialDateSheet api={api} date={editing === 'new' ? null : editing} newId={randomUUID}
        onClose={() => setEditing(null)} onSaved={saved} onRemove={(entry) => void remove(entry)} />}
    </View>
  );
}

const small = { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) };
const styles = StyleSheet.create({
  section: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line, paddingTop: space.sm },
  flex: { flex: 1, minWidth: 0 },
  date: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.md },
  dateLarge: { gap: 0 },
  open: { minHeight: 56, justifyContent: 'center', paddingVertical: space.xs },
  openLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { ...type.strong, fontSize: scalableSize(type.strong.fontSize), lineHeight: scalableSize(22) },
  small,
  // Tapping the name opens the date; tapping past the line turns it on or off, as in the phone's own settings.
  split: { width: 1, height: space.xxl, backgroundColor: color.line },
  add: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
