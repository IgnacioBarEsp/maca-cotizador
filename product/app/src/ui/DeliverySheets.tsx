// The sheets of «Días y horas de envío» (P-11, #95, F-18, B′ rounds 2 and 2b): the day's sheet, where a shift goes out
// or not that day and where «Agregar turno» and «Copiar a otros días» live; the shift's sheet; and a date without
// delivery. Nothing is written until a switch or a button says so; each write is a small operation on one row.
import { useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  planEqualizeDays, planShiftAdd, planShiftEdit, shiftOverlaps, shiftsOfDay, type DeliveryOp, type DeliveryRules, type DeliveryShift,
} from '../../../shared/src/domain/delivery';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { localDate } from '../../../shared/src/domain/quote';
import { answerDeliveryQuestion, saveDeliveryOps, type DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import { formatShopClockTime } from '../catalog/format';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import {
  capital, dayContents, dayName, dayWithoutShiftsText, equalizedText, equalizeLabel, futureOrdersIn, futureOrdersOn, hoursText,
  keptOrdersText, lossText, offOrdersText, ordersUsing, overlapText, questionText, readClock, readNoDeliveryDate, removableShifts, SHORT_DAYS, waitingText, WEEK, weekdaysText,
} from './deliveryRules';
import { Body, Button, Notice, scalableSize, Tap, TextAction, Toggle } from './kit';
import { SheetField } from './NewClientSheet';
import { KeyboardRoom, Modal } from './sheet';
import { cappedSize, LARGE_TEXT } from './textScale';
import { color, fontAssets, radius, space, TARGET, type } from './theme';

/** One write at a time; a failure leaves its words in `api.message`, which the sheet shows too. */
export function useDeliveryWrites(api: SessionApi) {
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const today = localDate(new Date());
  async function write(work: Parameters<SessionApi['change']>[0]): Promise<boolean> {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    api.setMessage('');
    try {
      return (await api.change(async (deps) => { await work(deps); return true; })) === true;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  return {
    busy,
    today,
    save: (ops: readonly DeliveryOp[]) => ops.length === 0 ? Promise.resolve(true) : write((deps) => saveDeliveryOps(deps, ops, today)),
    answer: (index: number, answer: 'theirs' | 'mine') => write((deps) => answerDeliveryQuestion(deps, index, answer, today)),
  };
}

/** A sheet of the house: title and its way out on top, the one button outside the scroll so it stays in reach at 200 %. */
export function RuleSheet({ title, closeLabel = 'Cancelar', onClose, busy, testID, children, actions }: {
  title: string; closeLabel?: string; onClose: () => void; busy: boolean; testID: string; children: ReactNode; actions?: ReactNode;
}) {
  return (
    <Modal transparent visible animationType="none" onRequestClose={() => { if (!busy) onClose(); }}
      aria-label={Platform.OS === 'web' ? title : undefined}>
      <KeyboardRoom style={styles.veil}>
        <SafeAreaView testID={testID} edges={['bottom']} style={styles.sheet} accessibilityViewIsModal={Platform.OS !== 'web'}>
          <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}>
            <View style={styles.titleRow}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={LARGE_TEXT} style={styles.title}>{title}</Text>
              <TextAction label={closeLabel} disabled={busy} onPress={onClose} />
            </View>
            {children}
          </ScrollView>
          {actions && <View style={styles.action}>{actions}</View>}
        </SafeAreaView>
      </KeyboardRoom>
    </Modal>
  );
}

/** What the other phone left on the same row, and the two ways to answer (section 8 of P-11). */
export function QuestionLine({ question, index, busy, onAnswer }: {
  question: DeliveryQuestion; index: number; busy: boolean; onAnswer: (index: number, answer: 'theirs' | 'mine') => void;
}) {
  const words = questionText(question.conflict);
  return (
    <View style={styles.question} testID="delivery-question">
      <View accessibilityLiveRegion="polite"><Notice tone="warn">{words.text}</Notice></View>
      <View style={styles.answers}>
        <TextAction label={words.theirs} disabled={busy} onPress={() => onAnswer(index, 'theirs')} />
        {words.mine !== '' && <TextAction tone="ink" label={words.mine} disabled={busy} onPress={() => onAnswer(index, 'mine')} />}
      </View>
    </View>
  );
}

function Problem({ text }: { text: string }) {
  return <View accessibilityLiveRegion="polite">{text !== '' && <Notice tone="error">{text}</Notice>}</View>;
}

const reason = (error: unknown) => error instanceof Error ? error.message : String(error);

/** Name, start and end as she writes them; the hours are read with `readClock`. */
function ShiftFields({ name, start, end, busy, onName, onStart, onEnd, onDone, autoFocus }: {
  name: string; start: string; end: string; busy: boolean; autoFocus?: boolean;
  onName: (text: string) => void; onStart: (text: string) => void; onEnd: (text: string) => void; onDone: () => void;
}) {
  const nameInput = useRef<TextInput>(null);
  const startInput = useRef<TextInput>(null);
  const endInput = useRef<TextInput>(null);
  return <>
    <SheetField label="Nombre" inputRef={nameInput} textStyle={styles.written} value={name} editable={!busy} autoFocus={autoFocus && Platform.OS !== 'web'}
      maxLength={SHORT_TEXT_MAX} enterKeyHint="next" submitBehavior="submit" onSubmitEditing={() => startInput.current?.focus()} onChangeText={onName} />
    <SheetField label="Empieza" inputRef={startInput} textStyle={styles.written} value={start} editable={!busy} placeholder="4:00 p. m."
      placeholderTextColor={color.muted} autoCapitalize="none" enterKeyHint="next" submitBehavior="submit"
      onSubmitEditing={() => endInput.current?.focus()} onChangeText={onStart} />
    <SheetField label="Termina" inputRef={endInput} textStyle={styles.written} value={end} editable={!busy} placeholder="7:00 p. m."
      placeholderTextColor={color.muted} autoCapitalize="none" enterKeyHint="done" onSubmitEditing={onDone} onChangeText={onEnd} />
  </>;
}

function readHours(name: string, start: string, end: string): { hours: { label: string; start: string; end: string } } | { problem: string } {
  if (!name.trim()) return { problem: 'Escribe el nombre del turno.' };
  const from = readClock(start);
  const until = readClock(end);
  if (!from || !until) return { problem: 'Escribe las horas como 4:00 p. m. o 16:00.' };
  if (from >= until) return { problem: 'El turno tiene que terminar después de empezar.' };
  return { hours: { label: name.trim(), start: from, end: until } };
}

export interface Done {
  text: string;
  undo: readonly DeliveryOp[];
  /** The orders that keep what they were promised: the line offers «Ver pedidos». */
  orders?: boolean;
  /** The row the line goes under, as its focus key: `shift-…`, `day-…` or `date-…` (Orquestador: never out of view). */
  at: string;
  /** New hours that orders keep: «Deshacer» puts the list back, and counts then who already uses the new shift. */
  unreplace?: { oldId: string; replacementId: string; label: string; was: string; now: string; reused?: boolean; before?: number };
  /** A line that only tells, with no «Deshacer». */
  note?: boolean;
}

/**
 * The day's sheet (round 2): one switch per shift for that day. «Agregar turno» and «Copiar a otros días» turn the same
 * sheet into their own content, with «Cancelar» back to the day.
 */
export function DaySheet({ api, rules, orders, day, newId, onClose, onDone }: {
  api: SessionApi; rules: DeliveryRules; orders: readonly OrderRecord[]; day: number; newId: () => string;
  onClose: () => void; onDone: (done: Done) => void;
}) {
  const writes = useDeliveryWrites(api);
  const [mode, setMode] = useState<'day' | 'add' | 'copy'>('day');
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [chosen, setChosen] = useState<number[]>([]);
  const [problem, setProblem] = useState('');
  const shifts = rules.shifts.filter((shift) => !shift.off).sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  const Day = capital(dayName(day));
  const message = api.message !== '' ? <Problem text={api.message} /> : null;

  async function add() {
    const read = readHours(name, start, end);
    if ('problem' in read) return setProblem(read.problem);
    let op: DeliveryOp;
    try {
      op = planShiftAdd(rules, day, read.hours, newId(), removableShifts(rules, orders));
    } catch (error) {
      return setProblem(reason(error));
    }
    if (await writes.save([op])) {
      setName('');
      setStart('');
      setEnd('');
      setMode('day');
    }
  }

  if (mode === 'add') {
    return (
      <RuleSheet testID="delivery-add-shift" title="Turno nuevo" busy={writes.busy} onClose={() => { setProblem(''); setMode('day'); }}
        actions={<Button variant="filled" label={writes.busy ? 'Guardando…' : 'Agregar turno'} disabled={writes.busy} onPress={() => void add()} />}>
        <Body>Sale el {dayName(day)}</Body>
        <ShiftFields autoFocus name={name} start={start} end={end} busy={writes.busy} onDone={() => void add()}
          onName={(text) => { setName(text); setProblem(''); }} onStart={(text) => { setStart(text); setProblem(''); }}
          onEnd={(text) => { setEnd(text); setProblem(''); }} />
        <Problem text={problem} />
        {message}
      </RuleSheet>
    );
  }

  if (mode === 'copy') {
    const plan = planEqualizeDays(rules, day, chosen);
    async function equalize() {
      const days = [...chosen];
      if (await writes.save(plan.ops)) {
        onDone({ text: equalizedText(day, days), undo: plan.undo, at: `day-${day}` });
        onClose();
      }
    }
    return (
      <RuleSheet testID="delivery-copy-day" title={Day} busy={writes.busy} onClose={() => { setChosen([]); setMode('day'); }}
        actions={<Button variant="filled" label={writes.busy ? 'Guardando…' : equalizeLabel(chosen.length)}
          disabled={writes.busy || chosen.length === 0} reason={!writes.busy && chosen.length === 0 ? 'Elige al menos un día.' : undefined}
          onPress={() => void equalize()} />}>
        <Body>{dayContents(rules.shifts, day)}</Body>
        <Text style={styles.strong}>Dejar igual que el {dayName(day)}</Text>
        <View style={styles.days} accessibilityRole="none">
          {WEEK.filter((other) => other !== day).map((other) => {
            const on = chosen.includes(other);
            return (
              <Tap key={other} instant accessibilityRole="checkbox" checked={on} accessibilityLabel={capital(dayName(other))}
                style={[styles.dayBox, on && styles.dayBoxOn]} disabled={writes.busy}
                onPress={() => setChosen((current) => on ? current.filter((entry) => entry !== other) : [...current, other])}>
                <Text style={[styles.dayText, on && styles.dayTextOn]}>{SHORT_DAYS[other]}</Text>
              </Tap>
            );
          })}
        </View>
        {/* What each day stops having, named before the tap (round 2b). */}
        <View accessibilityLiveRegion="polite" style={styles.lines}>
          {plan.losses.map((loss) => (
            <Text key={`${loss.day}-${loss.shiftId}`} style={styles.small}>
              {lossText(loss.day, loss.label, futureOrdersOn(orders, loss.shiftId, loss.day, writes.today))}
            </Text>
          ))}
        </View>
        {message}
      </RuleSheet>
    );
  }

  const live = shiftsOfDay(rules.shifts, day);
  return (
    <RuleSheet testID="delivery-day-sheet" title={Day} closeLabel="Listo" busy={writes.busy} onClose={onClose}>
      {shifts.length === 0 && <Body>Todavía no hay turnos. Agrega el primero.</Body>}
      {shifts.map((shift) => (
        <Toggle key={shift.id} label={shift.label} hint={hoursText(shift.start, shift.end)} value={shift.weekdays.includes(day)} disabled={writes.busy}
          accessibilityLabel={`${shift.label}, ${hoursText(shift.start, shift.end)}, el ${dayName(day)}`}
          onChange={(on) => void writes.save([{ kind: 'shift-day', id: shift.id, day, on }])} />
      ))}
      <View accessibilityLiveRegion="polite" style={styles.lines}>
        {shifts.length > 0 && live.length === 0 && <Notice tone="warn">{dayWithoutShiftsText(day)}</Notice>}
        {shiftOverlaps(rules.shifts, day).map((overlap) => (
          <Notice key={`${overlap.first.id}-${overlap.second.id}`} tone="warn">{overlapText(overlap.first.label, overlap.second.label, overlap.from, overlap.until)}</Notice>
        ))}
      </View>
      {message}
      <Tap wide instant style={styles.add} accessibilityLabel={`Agregar turno el ${dayName(day)}`} disabled={writes.busy}
        onPress={() => { api.setMessage(''); setMode('add'); }}>
        <Icon name="plus" size={18} tint={color.ink} />
        <Text style={styles.strong}>Agregar turno</Text>
      </Tap>
      <TextAction label="Copiar a otros días" disabled={writes.busy} onPress={() => { api.setMessage(''); setMode('copy'); }} />
    </RuleSheet>
  );
}

/**
 * The shift's sheet: name and hours, «Apagar turno» and, only when no order uses it, «Quitar turno». Its days change
 * only in each day's sheet (round 2). New hours with waiting orders make a new shift: the orders keep what they were promised.
 */
export function ShiftSheet({ api, rules, orders, shift, newId, questions, onClose, onDone, onRemove }: {
  api: SessionApi; rules: DeliveryRules; orders: readonly OrderRecord[]; shift: DeliveryShift; newId: () => string;
  questions: { question: DeliveryQuestion; index: number }[];
  onClose: () => void; onDone: (done: Done) => void; onRemove: (shift: DeliveryShift) => void;
}) {
  const writes = useDeliveryWrites(api);
  const [name, setName] = useState(shift.label);
  const [start, setStart] = useState(formatShopClockTime(shift.start));
  const [end, setEnd] = useState(formatShopClockTime(shift.end));
  const [problem, setProblem] = useState('');
  const waiting = futureOrdersIn(orders, shift.id, writes.today);
  const used = ordersUsing(orders, shift.id);

  async function save() {
    const read = readHours(name, start, end);
    if ('problem' in read) return setProblem(read.problem);
    let plan: ReturnType<typeof planShiftEdit>;
    try {
      plan = planShiftEdit(rules, shift.id, read.hours, waiting, newId, removableShifts(rules, orders));
    } catch (error) {
      return setProblem(reason(error));
    }
    if (plan.ops.length === 0) return onClose();
    if (!await writes.save(plan.ops)) return;
    const was = { label: shift.label, start: shift.start, end: shift.end };
    if (plan.replacementId) {
      // «Deshacer» puts the list back as it was: the old shift on in its days, the new one out (Orquestador).
      onDone({ text: keptOrdersText(waiting, shift), undo: [], orders: true, at: `shift-${plan.replacementId}`,
        unreplace: { oldId: shift.id, replacementId: plan.replacementId, label: read.hours.label, was: hoursText(was.start, was.end),
          now: hoursText(read.hours.start, read.hours.end), reused: plan.reused,
          // The orders a row that came back already had: «Deshacer» does not count them as just taken (m-N1).
          before: plan.reused ? ordersUsing(orders, plan.replacementId) : 0 } });
    } else {
      onDone({ text: `Guardé ${read.hours.label}.`, undo: [{ kind: 'shift-edit', id: shift.id, to: was, was: read.hours }], at: `shift-${shift.id}` });
    }
    onClose();
  }

  async function turn(on: boolean) {
    if (!await writes.save([{ kind: on ? 'shift-on' : 'shift-off', id: shift.id }])) return;
    if (!on) {
      onDone({ text: offOrdersText(shift.label, waiting), undo: [{ kind: 'shift-on', id: shift.id }], orders: waiting > 0, at: `shift-${shift.id}` });
    } else {
      onDone({ text: `Encendiste ${shift.label}.`, undo: [{ kind: 'shift-off', id: shift.id }], at: `shift-${shift.id}` });
    }
    onClose();
  }

  return (
    <RuleSheet testID="delivery-shift-sheet" title={shift.label} busy={writes.busy} onClose={onClose}
      actions={<>
        <Button variant="filled" label={writes.busy ? 'Guardando…' : 'Guardar turno'} disabled={writes.busy} onPress={() => void save()} />
        <TextAction tone="ink" label={shift.off ? 'Encender turno' : 'Apagar turno'} disabled={writes.busy} onPress={() => void turn(!!shift.off)} />
        {used === 0 && <TextAction tone="danger" label="Quitar turno" disabled={writes.busy} onPress={() => onRemove(shift)} />}
      </>}>
      {questions.map(({ question, index }) => (
        <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={(at, answer) => void writes.answer(at, answer)} />
      ))}
      <Body>{weekdaysText(shift)}</Body>
      {waiting > 0 && <Text style={styles.small}>{waitingText(waiting)}</Text>}
      <ShiftFields name={name} start={start} end={end} busy={writes.busy} onDone={() => void save()}
        onName={(text) => { setName(text); setProblem(''); }} onStart={(text) => { setStart(text); setProblem(''); }}
        onEnd={(text) => { setEnd(text); setProblem(''); }} />
      <Problem text={problem} />
      {api.message !== '' && <Problem text={api.message} />}
    </RuleSheet>
  );
}

/** «Agregar fecha»: a day of the calendar with no delivery, written as she says it. */
export function NoDeliveryDateSheet({ api, rules, onClose, onAdded }: {
  api: SessionApi; rules: DeliveryRules; onClose: () => void; onAdded: (date: string) => void;
}) {
  const writes = useDeliveryWrites(api);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const input = useRef<TextInput>(null);

  async function add() {
    const read = readNoDeliveryDate(text, writes.today);
    if ('problem' in read) return setProblem(read.problem);
    if (rules.noDeliveryDates.includes(read.date)) return setProblem('Esa fecha ya está sin envío.');
    if (await writes.save([{ kind: 'date-add', date: read.date }])) {
      onAdded(read.date);
      onClose();
    }
  }

  return (
    <RuleSheet testID="delivery-date-sheet" title="Fecha sin envío" busy={writes.busy} onClose={onClose}
      actions={<Button variant="filled" label={writes.busy ? 'Guardando…' : 'Agregar fecha'} disabled={writes.busy} onPress={() => void add()} />}>
      <SheetField label="Fecha" inputRef={input} textStyle={styles.written} value={text} editable={!writes.busy} autoFocus={Platform.OS !== 'web'}
        autoCapitalize="none" placeholder="25 de diciembre" placeholderTextColor={color.muted} enterKeyHint="done"
        onSubmitEditing={() => void add()} onChangeText={(value) => { setText(value); setProblem(''); }} />
      <Problem text={problem} />
      {api.message !== '' && <Problem text={api.message} />}
    </RuleSheet>
  );
}

const small = { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) };
export const sheetStyles = StyleSheet.create({
  written: { fontFamily: fontAssets.sans, fontSize: scalableSize(type.body.fontSize), color: color.text },
});
const styles = StyleSheet.create({
  veil: { flex: 1, justifyContent: 'flex-end', backgroundColor: color.ink + '99' },
  sheet: { backgroundColor: color.cream, borderTopLeftRadius: radius.md, borderTopRightRadius: radius.md, maxHeight: '90%' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  fields: { paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: space.md, gap: space.md },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  title: { ...type.title, fontSize: cappedSize(type.title.fontSize, LARGE_TEXT), lineHeight: cappedSize(type.title.lineHeight, LARGE_TEXT) },
  written: sheetStyles.written,
  strong: { ...type.strong, fontSize: scalableSize(type.strong.fontSize), lineHeight: scalableSize(22) },
  small,
  lines: { gap: space.xs },
  question: { gap: space.xs },
  answers: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  // A day to pick is a square of the house: a line, never a filled pill.
  dayBox: { minWidth: TARGET, minHeight: TARGET, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.line, borderRadius: radius.sm, paddingHorizontal: space.sm },
  dayBoxOn: { borderColor: color.ink, borderWidth: 2 },
  dayText: { ...type.body, fontSize: scalableSize(type.body.fontSize), color: color.text },
  dayTextOn: { fontFamily: fontAssets.sansSemibold, color: color.ink },
  add: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  action: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.lg, gap: space.xs },
});
