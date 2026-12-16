// Envíos (#416, 5.2; P-11, #95, F-18): las zonas con su costo, la semana, las fechas cerradas y los turnos. Un día o un
// turno se cambia solo en su hoja. Quitar deja «Deshacer» en el aviso; un cambio que toca pedidos se explica en su renglón.
import { randomUUID } from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, type ScrollView } from 'react-native';
import { Plus } from 'lucide-react-native';
import { planShiftRemove, planShiftUnreplace, type DeliveryShift } from '../../../shared/src/domain/delivery';
import type { SessionApi } from '../shell/useSession';
import { DaySheet, NoDeliveryDateSheet, QuestionLine, ShiftSheet, useDeliveryWrites, type Done } from './DeliverySheets';
import {
  capital, dateOrdersText, dayLines, dayName, futureOrdersOnDate, hoursText, isZoneQuestion, noDeliveryDateText, ordersUsing,
  rulesOf, unreplaceOutcome, upcomingDates, WEEK, weekdaysText, zonesSummary,
} from './deliveryRules';
import { SettingsGroup, SettingsPage } from './SettingsPage';
import { SystemButton } from './system/Button';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { useToast } from './system/Toast';
import { spacing } from './system/tokens';
import { useControlFocus } from './UndoLine';

type Open = { kind: 'day'; day: number } | { kind: 'shift'; id: string } | { kind: 'date' } | null;

export function DeliveryScreen({ api, backLabel, onBack, onOpenZones, onOpenOrders, onOpenAccount }: {
  api: SessionApi; backLabel: string; onBack: () => void; onOpenZones: () => void; onOpenOrders?: () => void; onOpenAccount?: () => void;
}) {
  const { c, t, reduced } = useSystem();
  const toast = useToast();
  const writes = useDeliveryWrites(api);
  const editable = api.catalog?.settingsEditable ?? false;
  const rules = rulesOf(api.orderData);
  const orders = api.orderData?.orders ?? [];
  const [open, setOpen] = useState<Open>(null);
  // The last change that left a line with «Deshacer»: copying a day, new hours that orders keep, a shift turned off.
  const [done, setDone] = useState<Done | null>(null);
  // Where focus goes when a sheet closes: the new line's «Deshacer», so it is read and scrolled into view.
  const afterSheet = useRef<string | null>(null);
  // The list scrolls itself until the whole line, buttons included, is in view: focus alone does not scroll on Android.
  const scroll = useRef<ScrollView>(null);
  const content = useRef<View>(null);
  const line = useRef<View>(null);
  const contentTop = useRef(0);
  const scrollY = useRef(0);
  const viewport = useRef(0);
  useEffect(() => {
    if (!done || open !== null) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const node = line.current;
        const parent = content.current;
        if (!node || !parent || viewport.current === 0) return;
        node.measureLayout(parent, (_x, inside, _width, tall) => {
          const y = inside + contentTop.current;
          const top = y - spacing.s8;
          const bottom = y + tall + spacing.s8;
          const shown = scrollY.current;
          const target = bottom > shown + viewport.current ? bottom - viewport.current : top < shown ? top : null;
          if (target !== null) scroll.current?.scrollTo({ y: Math.max(0, Math.min(top, target)), animated: !reduced });
        }, () => {});
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [done, open, reduced]);
  const { control, focus } = useControlFocus();

  const questions = api.deliveryQuestions.map((question) => ({ question, index: question.id })).filter(({ question }) => !isZoneQuestion(question.conflict));
  const rowQuestion = (id: string) => questions.filter(({ question }) => question.conflict.kind !== 'full' && question.conflict.id === id);
  const shown = rules.shifts.filter((shift) => !shift.replacedBy);
  const loose = questions.filter(({ question: { conflict } }) => conflict.kind === 'full' || !shown.some((shift) => shift.id === conflict.id));
  const dates = upcomingDates(rules.noDeliveryDates, writes.today);
  const openShift = open?.kind === 'shift' ? rules.shifts.find((shift) => shift.id === open.id) : undefined;

  function show(next: Done | null) {
    setDone(next);
    afterSheet.current = next && !next.note ? 'done-undo' : null;
  }

  function openSheet(next: Open) {
    api.setMessage('');
    setOpen(next);
  }

  function closeSheet(row: string | null) {
    setOpen(null);
    const target = afterSheet.current ?? row;
    afterSheet.current = null;
    if (target) focus(target);
  }

  async function undo() {
    if (!done) return;
    const back = done.unreplace;
    if (back) {
      // Counted now: an order may have taken the new hours since (Orquestador).
      const { used, text } = unreplaceOutcome(orders, back);
      if (!await writes.save([planShiftUnreplace(back.oldId, back.replacementId, used, back.reused)])) return;
      setDone(text ? { text, undo: [], orders: true, at: `shift-${back.oldId}`, note: true } : null);
      focus(`shift-${back.oldId}`);
      return;
    }
    if (await writes.save(done.undo)) {
      setDone(null);
      focus(done.at);
    }
  }

  // The line goes under the row that caused it, like the question from the other phone; with that row gone, on top.
  const doneLine = (at: string | null) => done && (at === null ? !anchors.has(done.at) : done.at === at) && (
    <View ref={line} collapsable={false} style={styles.done} testID="delivery-done">
      <Text accessibilityLiveRegion="polite" style={[t.meta, { color: c.ink }]}>{done.text}</Text>
      <View style={styles.answers}>
        {done.orders && onOpenOrders ? <SystemButton level="terciario" inline label="Ver pedidos" onPress={onOpenOrders} /> : null}
        {!done.note ? <SystemButton level="terciario" inline label="Deshacer" accessibilityLabel={`Deshacer: ${done.text}`} controlRef={control('done-undo')}
          disabled={writes.busy} onPress={() => void undo()} /> : null}
      </View>
    </View>
  );

  async function removeShift(shift: DeliveryShift) {
    setOpen(null);
    const index = rules.shifts.indexOf(shift);
    const plan = planShiftRemove(rules, shift.id, ordersUsing(orders, shift.id));
    if (!await writes.save([plan.op])) return;
    toast.show({ text: shift.label.length <= 30 ? `Quitaste ${shift.label}.` : 'Quitaste ese turno.',
      ...(plan.op.kind === 'shift-remove' ? { onUndo: () => void writes.save([{ kind: 'shift-restore', shift, index }]) } : {}) });
  }

  async function removeDate(date: string) {
    if (!await writes.save([{ kind: 'date-remove', date }])) return;
    toast.show({ text: `Quitaste el ${noDeliveryDateText(date, writes.today)}.`, onUndo: () => void writes.save([{ kind: 'date-add', date }]) });
  }

  const answer = (id: number, choice: 'theirs' | 'mine') => void writes.answer(id, choice);
  const anchors = new Set([
    ...(editable ? WEEK.map((day) => `day-${day}`) : []),
    ...dates.map((date) => `date-${date}`),
    ...shown.map((shift) => `shift-${shift.id}`),
  ]);

  return (
    <SettingsPage title="Envíos" backLabel={backLabel} onBack={() => { if (!writes.busy) { api.setMessage(''); onBack(); } }} scrollRef={scroll}
      scroll={{ scrollEventThrottle: 32, onScroll: (event) => { scrollY.current = event.nativeEvent.contentOffset.y; }, onLayout: (event) => { viewport.current = event.nativeEvent.layout.height; } }}>
      <View ref={content} collapsable={false} style={styles.content} onLayout={(event) => { contentTop.current = event.nativeEvent.layout.y; }}>
        {api.message !== '' && open === null ? <Notice tone="terracota" text={api.message} /> : null}
        {doneLine(null)}
        {!editable ? <Notice text="Entra con tu cuenta para cambiar los envíos." action={onOpenAccount && { label: 'Entrar', onPress: onOpenAccount }} /> : null}
        {loose.map(({ question, index }) => <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={answer} />)}
        <ListRow title="Zonas y costos" meta={zonesSummary(rules.zones)} onPress={onOpenZones} />

        <SettingsGroup title="La semana">
          {WEEK.map((day) => {
            const lines = dayLines(rules.shifts, day);
            const Day = capital(dayName(day));
            return (
              <View key={day}>
                <ListRow testID={`delivery-day-${day}`} controlRef={control(`day-${day}`)} title={Day} meta={lines} accessibilityLabel={`${Day}: ${lines.join(', ')}`}
                  onPress={editable ? () => openSheet({ kind: 'day', day }) : undefined} />
                {editable ? doneLine(`day-${day}`) : null}
              </View>
            );
          })}
        </SettingsGroup>

        <SettingsGroup title="Fechas sin envío">
          {dates.length === 0 ? <Text style={[t.meta, styles.empty, { color: c.meta }]}>Ninguna por ahora.</Text> : null}
          {dates.map((date) => {
            const text = noDeliveryDateText(date, writes.today);
            return (
              <View key={date}>
                <ListRow title={capital(text)} trailing={editable ? <SystemButton level="terciario" inline label="Quitar" accessibilityLabel={`Quitar ${text}`}
                  controlRef={control(`date-${date}`)} disabled={writes.busy} onPress={() => void removeDate(date)} /> : undefined} />
                {doneLine(`date-${date}`)}
              </View>
            );
          })}
          {editable ? <SystemButton level="terciario" inline style={styles.textAction} icon={Plus} label="Agregar fecha" accessibilityLabel="Agregar fecha sin envío" controlRef={control('date-add')}
            disabled={writes.busy} onPress={() => openSheet({ kind: 'date' })} /> : null}
        </SettingsGroup>

        <SettingsGroup title="Turnos">
          {shown.map((shift) => (
            <View key={shift.id}>
              <ListRow controlRef={control(`shift-${shift.id}`)} title={shift.label} meta={[hoursText(shift.start, shift.end), weekdaysText(shift)]}
                accessibilityLabel={`${shift.label}, ${hoursText(shift.start, shift.end)}, ${weekdaysText(shift).toLowerCase()}`}
                onPress={editable ? () => openSheet({ kind: 'shift', id: shift.id }) : undefined} />
              {doneLine(`shift-${shift.id}`)}
              {/* A question the sheet left open stays under its row (section 8 of P-11). */}
              {rowQuestion(shift.id).map(({ question, index }) => (
                <QuestionLine key={index} question={question} index={index} busy={writes.busy} onAnswer={answer} />
              ))}
            </View>
          ))}
          {editable ? <Text style={[t.meta, styles.empty, { color: c.meta }]}>Un turno nuevo se agrega desde el día en que sale.</Text> : null}
        </SettingsGroup>
      </View>

      {open?.kind === 'day' && (
        <DaySheet api={api} rules={rules} orders={orders} day={open.day} newId={randomUUID}
          onClose={() => closeSheet(`day-${open.day}`)} onDone={show} />
      )}
      {open?.kind === 'shift' && openShift && (
        <ShiftSheet api={api} rules={rules} orders={orders} shift={openShift} newId={randomUUID} questions={rowQuestion(openShift.id)}
          onClose={() => closeSheet(`shift-${openShift.id}`)} onDone={show} onRemove={(shift) => void removeShift(shift)} />
      )}
      {open?.kind === 'date' && (
        <NoDeliveryDateSheet api={api} rules={rules} onClose={() => closeSheet('date-add')} onAdded={(date) => {
          const count = futureOrdersOnDate(orders, date, writes.today);
          show(count > 0 ? { text: dateOrdersText(date, writes.today, count), undo: [{ kind: 'date-remove', date }], orders: true, at: `date-${date}` } : null);
        }} />
      )}
    </SettingsPage>
  );
}

const styles = StyleSheet.create({
  textAction: { marginLeft: -spacing.s12 },
  // The same gap as the page, around the wrapper the line is measured against.
  content: { gap: spacing.s16 },
  empty: { paddingVertical: spacing.s8 },
  done: { gap: spacing.s4, paddingVertical: spacing.s8 },
  answers: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.s16 },
});
