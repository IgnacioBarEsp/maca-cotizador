// The sheets of «Envíos» (P-11, #95, F-18, B′ rounds 2 and 2b): the day's sheet, where a shift goes out
// or not that day and where «Agregar turno» and «Copiar a otros días» live; the shift's sheet; and a date without
// delivery. Nothing is written until a switch or a button says so; each write is a small operation on one row.
import { useRef, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import {
  planEqualizeDays, planShiftAdd, planShiftEdit, shiftOverlaps, shiftsOfDay, type DeliveryOp, type DeliveryRules, type DeliveryShift,
} from '../../../shared/src/domain/delivery';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { localDate } from '../../../shared/src/domain/quote';
import { answerDeliveryQuestion, saveDeliveryOps, type DeliveryQuestion } from '../../../shared/src/protocol/delivery-sync';
import { floristError } from '../shell/floristError';
import { formatShopClockTime } from '../catalog/format';
import type { OrderRecord } from '../order/repository';
import type { SessionApi } from '../shell/useSession';
import {
  capital, dayContents, dayName, dayWithoutShiftsText, equalizedText, equalizeLabel, futureOrdersIn, futureOrdersOn, hoursText,
  keptOrdersText, lossText, offOrdersText, ordersUsing, overlapText, questionText, readClock, readNoDeliveryDate, removableShifts, waitingText, WEEK, weekdaysText,
} from './deliveryRules';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Chip } from './system/Chips';
import { Notice } from './system/Notice';
import { SystemSwitch } from './system/Switch';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { spacing } from './system/tokens';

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
    } catch (error) {
      api.setMessage(floristError(error));
      return false;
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

/** La hoja de una regla: título, contenido y su botón al pie. */
export function RuleSheet({ title, onClose, busy, testID, children, actions }: {
  title: string; onClose: () => void; busy: boolean; testID: string; children: ReactNode; actions?: ReactNode;
}) {
  return (
    <SystemSheet open title={title} onClose={onClose} dismissible={!busy} footer={actions}>
      <View testID={testID} style={styles.fields}>{children}</View>
    </SystemSheet>
  );
}

/** Texto corrido y texto chico, en la letra del sistema. */
export function Line({ children, small = false, live = false }: { children: ReactNode; small?: boolean; live?: boolean }) {
  const { c, t } = useSystem();
  return <Text accessibilityLiveRegion={live ? 'polite' : undefined} style={[small ? t.meta : t.body, { color: small ? c.meta : c.ink }]}>{children}</Text>;
}

/** What the other phone left on the same row, and the two ways to answer (section 8 of P-11). */
export function QuestionLine({ question, index, busy, onAnswer }: {
  question: DeliveryQuestion; index: number; busy: boolean; onAnswer: (index: number, answer: 'theirs' | 'mine') => void;
}) {
  const words = questionText(question.conflict);
  return (
    <View style={styles.question} testID="delivery-question">
      <Notice tone="ocre" text={words.text} />
      <View style={styles.answers}>
        <SystemButton level="terciario" inline label={words.theirs} disabled={busy} onPress={() => onAnswer(index, 'theirs')} />
        {words.mine !== '' && <SystemButton level="terciario" inline label={words.mine} disabled={busy} onPress={() => onAnswer(index, 'mine')} />}
      </View>
    </View>
  );
}

function Problem({ text }: { text: string }) {
  return text !== '' ? <Notice tone="terracota" text={text} /> : null;
}

const reason = (error: unknown) => error instanceof Error ? error.message : String(error);

/** Name, start and end as she writes them; the hours are read with `readClock`. */
function ShiftFields({ name, start, end, busy, onName, onStart, onEnd, autoFocus }: {
  name: string; start: string; end: string; busy: boolean; autoFocus?: boolean;
  onName: (text: string) => void; onStart: (text: string) => void; onEnd: (text: string) => void;
}) {
  return <>
    <SystemField label="Nombre" value={name} editable={!busy} autoFocus={autoFocus && Platform.OS !== 'web'} maxLength={SHORT_TEXT_MAX} onChangeText={onName} />
    <SystemField label="Empieza" value={start} editable={!busy} placeholder="4:00 p. m." onChangeText={onStart} />
    <SystemField label="Termina" value={end} editable={!busy} placeholder="7:00 p. m." onChangeText={onEnd} />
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
        actions={<SystemButton label="Agregar turno" busy={writes.busy} busyLabel="Guardando…" onPress={() => void add()} />}>
        <Line>Sale el {dayName(day)}.</Line>
        <ShiftFields autoFocus name={name} start={start} end={end} busy={writes.busy}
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
        actions={<SystemButton label={equalizeLabel(chosen.length)} busy={writes.busy} busyLabel="Guardando…"
          disabled={chosen.length === 0} onPress={() => void equalize()} />}>
        <Line>{dayContents(rules.shifts, day)}</Line>
        <Line>Dejar igual que el {dayName(day)}:</Line>
        <View style={styles.days}>
          {WEEK.filter((other) => other !== day).map((other) => {
            const on = chosen.includes(other);
            return (
              <Chip key={other} role="switch" selected={on} label={capital(dayName(other))} disabled={writes.busy}
                onPress={() => setChosen((current) => on ? current.filter((entry) => entry !== other) : [...current, other])} />
            );
          })}
        </View>
        {/* What each day stops having, named before the tap (round 2b). */}
        <View accessibilityLiveRegion="polite" style={styles.lines}>
          {plan.losses.map((loss) => (
            <Line key={`${loss.day}-${loss.shiftId}`} small>
              {lossText(loss.day, loss.label, futureOrdersOn(orders, loss.shiftId, loss.day, writes.today))}
            </Line>
          ))}
        </View>
        {message}
      </RuleSheet>
    );
  }

  const live = shiftsOfDay(rules.shifts, day);
  return (
    <RuleSheet testID="delivery-day-sheet" title={Day} busy={writes.busy} onClose={onClose}>
      {shifts.length === 0 && <Line>Todavía no hay turnos. Agrega el primero.</Line>}
      {shifts.map((shift) => (
        <SystemSwitch key={shift.id} label={shift.label} hint={hoursText(shift.start, shift.end)} value={shift.weekdays.includes(day)} disabled={writes.busy}
          onChange={(on) => void writes.save([{ kind: 'shift-day', id: shift.id, day, on }])} />
      ))}
      <View accessibilityLiveRegion="polite" style={styles.lines}>
        {shifts.length > 0 && live.length === 0 && <Notice tone="ocre" text={dayWithoutShiftsText(day)} />}
        {shiftOverlaps(rules.shifts, day).map((overlap) => (
          <Notice key={`${overlap.first.id}-${overlap.second.id}`} tone="ocre" text={overlapText(overlap.first.label, overlap.second.label, overlap.from, overlap.until)} />
        ))}
      </View>
      {message}
      <View>
        <SystemButton level="terciario" icon={Plus} label="Agregar turno" accessibilityLabel={`Agregar turno el ${dayName(day)}`} disabled={writes.busy} onPress={() => { api.setMessage(''); setMode('add'); }} />
        <SystemButton level="terciario" label="Copiar a otros días" disabled={writes.busy} onPress={() => { api.setMessage(''); setMode('copy'); }} />
      </View>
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
        <SystemButton label="Guardar" busy={writes.busy} busyLabel="Guardando…" onPress={() => void save()} />
        <SystemButton level="terciario" label={shift.off ? 'Encender turno' : 'Apagar turno'} disabled={writes.busy} onPress={() => void turn(!!shift.off)} />
        {used === 0 && <SystemButton level="terciario" destructive label="Quitar turno" disabled={writes.busy} onPress={() => onRemove(shift)} />}
      </>}>
      {questions.map(({ question, index }) => (
        <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={(at, answer) => void writes.answer(at, answer)} />
      ))}
      <Line>{weekdaysText(shift)}</Line>
      {waiting > 0 && <Line small>{waitingText(waiting)}</Line>}
      <ShiftFields name={name} start={start} end={end} busy={writes.busy}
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
      actions={<SystemButton label="Agregar fecha" busy={writes.busy} busyLabel="Guardando…" onPress={() => void add()} />}>
      <SystemField label="Fecha" value={text} editable={!writes.busy} autoFocus={Platform.OS !== 'web'} placeholder="25 de diciembre"
        onChangeText={(value) => { setText(value); setProblem(''); }} />
      <Problem text={problem} />
      {api.message !== '' && <Problem text={api.message} />}
    </RuleSheet>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.s16, paddingBottom: spacing.s16 },
  lines: { gap: spacing.s4 },
  question: { gap: spacing.s4 },
  answers: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s16 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
});
