// «Días y horas de envío» (P-11, #95, F-18; B′ with rounds 2 and 2b, chosen by delegation). The week comes first and
// answers «¿qué sale el sábado?»; a day is changed only in its own sheet, where each shift is a switch. Below, the
// dates without delivery and the shifts, each opening its sheet.
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { planShiftRemove, type DeliveryShift } from '../../../shared/src/domain/delivery';
import type { SessionApi } from '../shell/useSession';
import { Icon } from './art';
import { DaySheet, NoDeliveryDateSheet, QuestionLine, ShiftSheet, useDeliveryWrites, type Done } from './DeliverySheets';
import {
  capital, dateOrdersText, dayLines, dayName, futureOrdersOnDate, hoursText, isZoneQuestion, noDeliveryDateText, ordersUsing,
  rulesOf, upcomingDates, WEEK, weekdaysText,
} from './deliveryRules';
import { BackBar, Heading, Notice, scalableSize, Screen, Tap, TextAction, Title, useBack } from './kit';
import { BowRule } from './OrderKit';
import { color, space, TARGET, type } from './theme';
import { UndoLine, useControlFocus } from './UndoLine';

type Open = { kind: 'day'; day: number } | { kind: 'shift'; id: string } | { kind: 'date' } | null;

export function DeliveryScreen({ api, onDone, onOpenOrders }: { api: SessionApi; onDone: () => void; onOpenOrders?: () => void }) {
  const writes = useDeliveryWrites(api);
  const editable = api.catalog?.settingsEditable ?? false;
  const rules = rulesOf(api.orderData);
  const orders = api.orderData?.orders ?? [];
  const [open, setOpen] = useState<Open>(null);
  // The last change that left a line with «Deshacer»: copying a day, new hours that orders keep, a shift turned off.
  const [done, setDone] = useState<Done | null>(null);
  // Rows taken away in this visit, each with «Deshacer» in its place until she leaves.
  const [goneShifts, setGoneShifts] = useState<{ shift: DeliveryShift; index: number }[]>([]);
  const [goneDates, setGoneDates] = useState<string[]>([]);
  const { control, focus } = useControlFocus();
  const back = () => { if (!writes.busy) { api.setMessage(''); onDone(); } };
  useBack(back, api.phase === 'lista' && open === null);

  const questions = api.deliveryQuestions.map((question, index) => ({ question, index })).filter(({ question }) => !isZoneQuestion(question.conflict));
  const rowQuestion = (id: string) => questions.filter(({ question }) => question.conflict.kind !== 'full' && question.conflict.id === id);
  const shown = rules.shifts.filter((shift) => !shift.replacedBy);
  const loose = questions.filter(({ question: { conflict } }) => conflict.kind === 'full' || !shown.some((shift) => shift.id === conflict.id));
  const dates = upcomingDates([...rules.noDeliveryDates, ...goneDates], writes.today);
  const openShift = open?.kind === 'shift' ? rules.shifts.find((shift) => shift.id === open.id) : undefined;

  async function undo() {
    if (!done) return;
    if (await writes.save(done.undo)) setDone(null);
  }

  async function removeShift(shift: DeliveryShift) {
    setOpen(null);
    const plan = planShiftRemove(rules, shift.id, ordersUsing(orders, shift.id));
    if (!await writes.save([plan.op])) return;
    if (plan.op.kind === 'shift-remove') setGoneShifts((current) => [...current, { shift, index: rules.shifts.indexOf(shift) }]);
    focus(`shift-${shift.id}`);
  }

  async function bringShiftBack(entry: { shift: DeliveryShift; index: number }) {
    if (!await writes.save([{ kind: 'shift-restore', shift: entry.shift, index: entry.index }])) return;
    setGoneShifts((current) => current.filter(({ shift }) => shift.id !== entry.shift.id));
    focus(`shift-${entry.shift.id}`);
  }

  async function removeDate(date: string) {
    if (!await writes.save([{ kind: 'date-remove', date }])) return;
    setGoneDates((current) => [...current, date]);
    focus(`date-${date}`);
  }

  async function bringDateBack(date: string) {
    if (!await writes.save([{ kind: 'date-add', date }])) return;
    setGoneDates((current) => current.filter((entry) => entry !== date));
    focus(`date-${date}`);
  }

  const answer = (index: number, choice: 'theirs' | 'mine') => void writes.answer(index, choice);
  const rows = [
    ...shown.map((shift) => ({ shift, gone: false, index: rules.shifts.indexOf(shift), at: rules.shifts.indexOf(shift) })),
    ...goneShifts.filter(({ shift }) => !rules.shifts.some((entry) => entry.id === shift.id))
      .map(({ shift, index }) => ({ shift, gone: true, index, at: index - 0.5 })),
  ].sort((a, b) => a.at - b.at);

  return (
    <View style={styles.flex}>
      <BackBar label="Reglas" onPress={back} />
      <Screen>
        <Title>Días y horas de envío</Title>
        <BowRule />
        {api.message !== '' && open === null && <Notice tone="error">{api.message}</Notice>}
        {done && (
          <View style={styles.done} testID="delivery-done">
            <Text accessibilityLiveRegion="polite" style={styles.small}>{done.text}</Text>
            <View style={styles.answers}>
              {done.orders && onOpenOrders && <TextAction label="Ver pedidos" onPress={onOpenOrders} />}
              <TextAction label="Deshacer" accessibilityLabel={`Deshacer: ${done.text}`} disabled={writes.busy} onPress={() => void undo()} />
            </View>
          </View>
        )}
        {!editable && <Notice>Entra con tu cuenta en «Tu cuenta y este teléfono» para cambiar los días y horas de envío.</Notice>}
        {loose.map(({ question, index }) => <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={answer} />)}

        <Heading>La semana</Heading>
        <View>
          {WEEK.map((day) => {
            const lines = dayLines(rules.shifts, day);
            const Day = capital(dayName(day));
            const body = <>
              <View style={styles.copy}>
                <Text style={styles.name}>{Day}</Text>
                {lines.map((line) => <Text key={line} style={styles.small}>{line}</Text>)}
              </View>
              {editable && <Icon name="chevron" size={14} tint={color.muted} />}
            </>;
            return editable ? (
              <Tap key={day} wide instant style={styles.row} ref={control(`day-${day}`)} accessibilityLabel={`${Day}: ${lines.join(', ')}`}
                onPress={() => { api.setMessage(''); setOpen({ kind: 'day', day }); }}>{body}</Tap>
            ) : <View key={day} style={styles.row} testID={`delivery-day-${day}`}>{body}</View>;
          })}
        </View>

        <Heading>Fechas sin envío</Heading>
        <View>
          {dates.length === 0 && <Text style={styles.small}>Ninguna por ahora.</Text>}
          {dates.map((date) => {
            const text = noDeliveryDateText(date, writes.today);
            if (goneDates.includes(date) && !rules.noDeliveryDates.includes(date)) {
              return <UndoLine key={date} text={`Quitaste el ${text}.`} spoken={`volver a cerrar el ${text}`} controlRef={control(`date-${date}`)}
                onUndo={() => void bringDateBack(date)} />;
            }
            return (
              <View key={date} style={styles.dateRow}>
                <Text style={[styles.name, styles.flexText]}>{text}</Text>
                {editable && <TextAction label="Quitar" accessibilityLabel={`Quitar ${text}`} controlRef={control(`date-${date}`)} disabled={writes.busy}
                  onPress={() => void removeDate(date)} />}
              </View>
            );
          })}
          {editable && (
            <Tap wide instant style={styles.add} accessibilityLabel="Agregar fecha sin envío" disabled={writes.busy}
              onPress={() => { api.setMessage(''); setOpen({ kind: 'date' }); }}>
              <Icon name="plus" size={18} tint={color.ink} />
              <Text style={styles.name}>Agregar fecha</Text>
            </Tap>
          )}
        </View>

        <Heading>Turnos</Heading>
        <View>
          {rows.map(({ shift, gone, index }) => gone ? (
            <UndoLine key={shift.id} text={`Quitaste ${shift.label}.`} spoken={`volver a poner ${shift.label}`} controlRef={control(`shift-${shift.id}`)}
              onUndo={() => void bringShiftBack({ shift, index })} />
          ) : (
            <View key={shift.id}>
              <Tap ref={control(`shift-${shift.id}`)} wide instant style={styles.row} disabled={!editable}
                accessibilityLabel={`${shift.label}, ${hoursText(shift.start, shift.end)}, ${weekdaysText(shift).toLowerCase()}`}
                onPress={() => { api.setMessage(''); setOpen({ kind: 'shift', id: shift.id }); }}>
                <View style={styles.copy}>
                  <Text style={styles.name}>{shift.label}</Text>
                  <Text style={styles.small}>{hoursText(shift.start, shift.end)}</Text>
                  <Text style={styles.small}>{weekdaysText(shift)}</Text>
                </View>
                {editable && <Icon name="chevron" size={14} tint={color.muted} />}
              </Tap>
              {/* A question the sheet left open stays under its row (section 8 of P-11). */}
              {rowQuestion(shift.id).map(({ question, index }) => (
                <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={answer} />
              ))}
            </View>
          ))}
          {editable && <Text style={styles.small}>Un turno nuevo se agrega desde el día en que sale.</Text>}
        </View>
      </Screen>

      {open?.kind === 'day' && (
        <DaySheet api={api} rules={rules} orders={orders} day={open.day} newId={randomUUID}
          onClose={() => { setOpen(null); focus(`day-${open.day}`); }} onDone={setDone} />
      )}
      {open?.kind === 'shift' && openShift && (
        <ShiftSheet api={api} rules={rules} orders={orders} shift={openShift} newId={randomUUID} questions={rowQuestion(openShift.id)}
          onClose={() => setOpen(null)} onDone={setDone} onRemove={(shift) => void removeShift(shift)} />
      )}
      {open?.kind === 'date' && (
        <NoDeliveryDateSheet api={api} rules={rules} onClose={() => setOpen(null)} onAdded={(date) => {
          const count = futureOrdersOnDate(orders, date, writes.today);
          setDone(count > 0 ? { text: dateOrdersText(date, writes.today, count), undo: [{ kind: 'date-remove', date }], orders: true } : null);
        }} />
      )}
    </View>
  );
}

const small = { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) };
const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: color.cream },
  flexText: { flex: 1, minWidth: 0 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  row: { minHeight: TARGET, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  dateRow: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: color.line },
  name: { ...type.strong, fontSize: scalableSize(type.strong.fontSize), lineHeight: scalableSize(22) },
  small,
  add: { minHeight: TARGET, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  done: { gap: space.xs },
  answers: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg },
});
