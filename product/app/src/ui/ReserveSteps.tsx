// Apartar (#416, F3): tres pantallas cortas, una pregunta en cada una. Paso 7 cuándo, paso 8 cómo se entrega y paso 9 el
// anticipo. Lo elegido vive en `ReserveDraft`, fuera de aquí: regresar no borra nada. Solo la última guarda, una vez.
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PAYMENT_METHODS } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { amountOnBlur, formatMoney, moneyInput, parseMoney } from '../catalog/format';
import { leadTimeWarning, shiftHours } from '../order/agenda';
import { PAYMENT_NAMES } from '../order/payments';
import { convertOrder, offeredShifts, type OrderRecord, type OrderSource } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import {
  clockHint, dateGap, deliveryGap, deliveryInput, depositGap, lastDay, ordersPerDay, reserveFooter, reserveSummary, shippingCents, type AdvanceMode, type ReserveDraft,
} from './orderReserveView';
import { overpayment } from './overpayment';
import { screenMessage, StaleViewNotice } from './StaleViewNotice';
import { ActionFooter } from './system/ActionFooter';
import type { ButtonProps } from './system/Button';
import { dayTitle } from './system/calendar';
import { CalendarPicker, DayChips } from './system/CalendarPicker';
import { Chip, Segmented } from './system/Chips';
import { Notice } from './system/Notice';
import { useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TopBar } from './system/TopBar';
import { spacing } from './system/tokens';

type Source = Extract<OrderSource, { kind: 'quote' }>;
export interface ReserveStepProps {
  api: SessionApi; source: Source; backLabel: string; onBack: () => void;
  draft: ReserveDraft; onDraft: (change: Partial<ReserveDraft>) => void;
}

function useReserved({ api, source }: Pick<ReserveStepProps, 'api' | 'source'>) {
  const quote = api.quoteData?.quotes.find(({ id }) => id === source.id);
  const client = api.quoteData?.clients.find(({ id }) => id === quote?.clientId);
  return { quote, client, firstName: client?.name.trim().split(/\s+/)[0] ?? null };
}

function ReserveStep({ api, title, detail, backLabel, onBack, busy = false, problem, footer, children }: {
  api: SessionApi; title: string; detail?: string; backLabel: string; onBack: () => void; busy?: boolean; problem?: string;
  footer: { label?: string; figure?: string; money?: 'falta' | 'pagado'; action: ButtonProps }; children: ReactNode;
}) {
  const { c, t } = useSystem();
  const back = () => { if (!busy) { api.setMessage(''); onBack(); } };
  useBack(back, api.phase === 'lista');
  return (
    <View style={[styles.flex, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={back} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>{title}</Text>
          {detail ? <Text style={[t.body, { color: c.meta }]}>{detail}</Text> : null}
        </View>
        <StaleViewNotice api={api} />
        {api.ordersEnabled ? null : <Notice tone="ocre" text={ORDERS_PAUSED} />}
        {children}
      </ScrollView>
      {problem ? <View style={styles.problem}><Notice tone="terracota" text={problem} /></View> : null}
      <ActionFooter {...footer} />
    </View>
  );
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.group}>
      <Text style={[t.label, { color: c.meta }]}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>{children}</View>
    </View>
  );
}

/** Paso 7. */
export function ReserveDay({ api, source, backLabel, onBack, draft, onDraft, onNext }: ReserveStepProps & { onNext: () => void }) {
  const { c, t } = useSystem();
  const { quote, client } = useReserved({ api, source });
  const now = new Date();
  const today = localDate(now);
  const counts = ordersPerDay(api.orderData?.orders ?? []);
  const noDelivery = (date: string) => offeredShifts(api.orderData, date).length === 0;
  const date = draft.date;
  const gap = dateGap(draft, today);
  const soon = date && !gap ? leadTimeWarning(date, null, now) : null;
  const count = date ? counts[date] ?? 0 : 0;
  return (
    <ReserveStep api={api} title="¿Cuándo se entrega?" detail={[quote?.title, client?.name].filter(Boolean).join(' · ')} backLabel={backLabel} onBack={onBack}
      footer={{ action: { label: 'Continuar', disabled: gap !== null, reason: gap ?? undefined, onPress: onNext } }}>
      <CalendarPicker value={date} today={today} min={today} max={lastDay(today)} counts={counts} noDelivery={noDelivery}
        onChange={(next) => onDraft(next === date ? {} : { date: next, shiftId: null })} />
      {date ? (
        <View accessibilityLiveRegion="polite" style={styles.group}>
          <Text style={[t.rowTitle, { color: c.ink }]}>{dayTitle(date)}</Text>
          <Text style={[t.meta, { color: c.meta }]}>
            {count === 0 ? 'Todavía no hay pedidos ese día.' : `Ya hay ${count} ${count === 1 ? 'pedido' : 'pedidos'} ese día.`}
          </Text>
        </View>
      ) : null}
      {soon ? <Notice tone="ocre" text={soon} /> : null}
      {date && noDelivery(date) ? <Notice tone="ocre" text="Ese día no hay envíos. Puede recoger en la tienda." /> : null}
    </ReserveStep>
  );
}

const WAYS = [{ value: 'recoleccion', label: 'Recoge en tienda' }, { value: 'envio', label: 'A domicilio' }] as const;

/** Paso 8: el domicilio solo se pide si hay envío. */
export function ReserveDelivery({ api, backLabel, onBack, draft, onDraft, onNext }: ReserveStepProps & { onNext: () => void }) {
  const delivery = draft.modality === 'envio';
  const shifts = draft.date ? offeredShifts(api.orderData, draft.date) : [];
  const zones = api.orderData?.zones ?? [];
  const gap = deliveryGap(draft, api.orderData);
  const badCost = shippingCents(draft) === null;
  return (
    <ReserveStep api={api} title="¿Cómo se entrega?" detail={draft.date ? dayTitle(draft.date) : undefined} backLabel={backLabel} onBack={onBack}
      footer={{ action: { label: 'Continuar', disabled: gap !== null, reason: gap ?? undefined, onPress: onNext } }}>
      <Segmented label="Entrega" options={WAYS} value={draft.modality} onChange={(modality) => onDraft({ modality })} />
      {delivery && shifts.length === 0 ? <Notice tone="ocre" text="Ese día no hay envíos." action={{ label: 'Cambiar el día', onPress: onBack }} /> : null}
      {delivery && shifts.length > 0 ? (
        <>
          <Choices label="Turno">
            {shifts.map((shift) => (
              <Chip key={shift.id} role="radio" label={shift.label} detail={shiftHours(shift.start, shift.end)} selected={draft.shiftId === shift.id}
                onPress={() => onDraft({ shiftId: shift.id })} />
            ))}
          </Choices>
          <SystemField label="Calle, número y colonia" multiline value={draft.address} onChangeText={(address) => onDraft({ address })} />
          <SystemField label="Referencias (opcional)" placeholder="Portón verde, frente al parque" value={draft.refs} onChangeText={(refs) => onDraft({ refs })} />
          {zones.length > 0 ? (
            <Choices label="Zona">
              {zones.map((zone) => (
                <Chip key={zone.id} role="radio" label={zone.name} detail={formatMoney(zone.suggestedCents)} selected={draft.zoneId === zone.id}
                  onPress={() => onDraft({ zoneId: zone.id, shipping: moneyInput(zone.suggestedCents) })} />
              ))}
            </Choices>
          ) : null}
          <SystemField label="Costo del envío" prefix="$" inputMode="decimal" keyboardType="decimal-pad" placeholder="0.00" value={draft.shipping}
            hint="Se suma a lo que falta, no al anticipo." error={badCost ? 'Escríbelo como 80 o 80.00.' : null}
            onChangeText={(shipping) => onDraft({ shipping })} onBlur={() => onDraft({ shipping: amountOnBlur(draft.shipping) })} />
          <SystemField label="Quién recibe (opcional)" value={draft.recipient} onChangeText={(recipient) => onDraft({ recipient })} />
          <SystemField label="Su teléfono (opcional)" inputMode="tel" keyboardType="phone-pad" value={draft.phone} onChangeText={(phone) => onDraft({ phone })} />
        </>
      ) : null}
      {delivery ? null : (
        <>
          <SystemField label="Hora (opcional)" hint={clockHint(draft.time)} value={draft.time} onChangeText={(time) => onDraft({ time })} />
          <SystemField label="Si recoge otra persona, ¿quién? (opcional)" value={draft.pickupName} onChangeText={(pickupName) => onDraft({ pickupName })} />
        </>
      )}
      {delivery && shifts.length === 0 ? null
        : <SystemField label="Mensaje para la tarjeta (opcional)" multiline value={draft.card} onChangeText={(card) => onDraft({ card })} />}
    </ReserveStep>
  );
}

const ANSWERS = [{ value: 'no', label: 'Todavía no' }, { value: 'si', label: 'Ya lo recibí' }] as const;

/** Paso 9: guarda el pedido. «Todavía no» no anota ningún pago. */
export function ReserveDeposit({ api, source, orderId, backLabel, onBack, draft, onDraft, onSavingChange, onSaved }: ReserveStepProps & {
  orderId: string; onSavingChange: (saving: boolean) => void; onSaved: (order: OrderRecord) => void;
}) {
  const { c, t } = useSystem();
  const { quote, firstName } = useReserved({ api, source });
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [late, setLate] = useState<string | null>(null);
  const [extraConfirmed, setExtraConfirmed] = useState<{ cents: number; balance: bigint } | null>(null);
  const price = quote?.finalPriceCents ?? null;
  const percent = quote?.shareDepositPercent ?? api.quoteData?.depositPercent ?? 0;
  const today = localDate(new Date());
  const summary = reserveSummary(draft, price ?? 0, percent);
  const shipping = shippingCents(draft) ?? 0;
  const previousTotal = draft.mode === 'todo' && draft.allCents !== summary.total ? draft.allCents : null;
  // Si cambia el total, el importe recibido se muestra en «Otra cantidad». El sugerido de 100 % solo se pinta como «Todo» si coinciden.
  const suggestedIsTotal = summary.suggested > 0 && summary.suggested === summary.total;
  const mode = previousTotal !== null ? 'otro' : draft.mode === 'sugerido' && suggestedIsTotal ? 'todo' : draft.mode;
  const other = previousTotal !== null ? moneyInput(previousTotal) : draft.other;
  const otherCents = other.trim() ? parseMoney(other) : null;
  const { excess, needsConfirm } = draft.received && mode === 'otro' ? overpayment(otherCents, BigInt(summary.total), extraConfirmed) : { excess: 0n, needsConfirm: false };
  const reason = price === null || !Number.isSafeInteger(summary.total) ? 'La cotización no tiene precio'
    : !api.ordersEnabled ? 'Los pedidos están en pausa'
    : dateGap(draft, today) ?? deliveryGap(draft, api.orderData) ?? depositGap(draft, summary, needsConfirm);
  const amounts: { value: AdvanceMode; label: string; detail?: string }[] = [
    ...(summary.suggested > 0 && !suggestedIsTotal ? [{ value: 'sugerido' as const, label: 'Anticipo', detail: formatMoney(summary.suggested) }] : []),
    { value: 'todo', label: 'Todo', detail: formatMoney(summary.total) },
    { value: 'otro', label: 'Otra cantidad' },
  ];
  const save = async () => {
    if (saving.current || reason) return;
    // El día de entrega aún debe ser válido al guardar, aunque la pantalla lleve abierta desde ayer.
    const passed = dateGap(draft, localDate(new Date()));
    if (passed) { setLate(`${passed}. Regresa y elige otro.`); return; }
    saving.current = true;
    onSavingChange(true);
    setBusy(true);
    let order: OrderRecord | null;
    try {
      order = await api.change((deps) => convertOrder(deps, orderId, source, deliveryInput(draft, summary)));
    } finally {
      saving.current = false;
      onSavingChange(false);
      setBusy(false);
    }
    if (order) {
      successHaptic();
      playSound('liston');
      onSaved(order);
    }
  };

  const line = (label: string, cents: number, strong = false, figure = formatMoney(cents)) => (
    <View style={styles.line}>
      <Text style={[strong ? t.rowTitle : t.body, styles.grow, { color: strong ? c.ink : c.meta }]}>{label}</Text>
      <Text style={[strong ? t.rowTitle : t.body, t.money, { color: c.ink }]}>{figure}</Text>
    </View>
  );

  return (
    <ReserveStep api={api} backLabel={backLabel} onBack={() => { if (!saving.current) onBack(); }} busy={busy} problem={late ?? (screenMessage(api.message) || undefined)}
      title={summary.suggested <= 0 ? '¿Ya pagó algo?' : firstName ? `${firstName} debe dar ${formatMoney(summary.suggested)}` : `Anticipo de ${formatMoney(summary.suggested)}`}
      detail={summary.suggested <= 0 ? undefined : shipping > 0 ? 'El envío se paga después, con lo que falta.' : `Es el ${percent} % para apartar.`}
      footer={{ ...reserveFooter(summary), action: { label: 'Apartar', busy, busyLabel: 'Apartando…', disabled: busy || reason !== null, reason: reason ?? undefined, onPress: () => void save() } }}>
      <Segmented label={summary.suggested > 0 ? '¿Ya recibiste el anticipo?' : 'Pago'} options={ANSWERS} value={draft.received === null ? null : draft.received ? 'si' : 'no'}
        onChange={(answer) => {
          if (!busy) onDraft(answer === 'si' ? { received: true, paidOn: draft.paidOn ?? today } : { received: false });
        }} />
      {draft.received ? (
        <>
          <Choices label="Cuánto">
            {amounts.map((item) => (
              <Chip key={item.value} role="radio" label={item.label} detail={item.detail} selected={mode === item.value} disabled={busy}
                onPress={() => {
                  setExtraConfirmed(null);
                  onDraft(item.value === 'todo' ? { mode: 'todo', allCents: summary.total } : { mode: item.value, other });
                }} />
            ))}
          </Choices>
          {mode === 'otro' ? (
            <SystemField label="Cantidad recibida" prefix="$" inputMode="decimal" keyboardType="decimal-pad" placeholder="0.00" autoFocus={!other} editable={!busy}
              value={other} onChangeText={(other) => { setExtraConfirmed(null); onDraft({ mode: 'otro', other }); }}
              onBlur={() => { if (draft.mode === 'otro') onDraft({ other: amountOnBlur(other) }); }} />
          ) : null}
          {excess > 0n ? (
            <Notice tone="ocre" text={`Es más de lo que falta: quedan ${formatMoney(excess)} a favor de la clienta.`}
              action={needsConfirm ? { label: 'Sí, anotar de más', disabled: busy, onPress: () => otherCents && setExtraConfirmed({ cents: otherCents, balance: BigInt(summary.total) }) } : undefined} />
          ) : null}
          <Choices label="Cómo pagó">
            {PAYMENT_METHODS.map((method) => (
              <Chip key={method} role="radio" label={PAYMENT_NAMES[method]} selected={draft.method === method} disabled={busy} onPress={() => onDraft({ method })} />
            ))}
          </Choices>
          <View style={styles.group}>
            <Text style={[t.label, { color: c.meta }]}>Qué día</Text>
            <DayChips value={draft.paidOn ?? today} today={today} onChange={(paidOn) => { if (!busy) onDraft({ paidOn }); }} />
          </View>
        </>
      ) : null}
      <View testID="resumen-apartar" style={[styles.summary, { borderTopColor: c.line }]}>
        {line(quote?.title ?? 'Ramo', price ?? 0)}
        {draft.modality === 'envio' ? line('Envío', shipping) : null}
        {line('Total', summary.total, true)}
        {summary.advance > 0 ? line('Recibido', summary.advance) : null}
      </View>
    </ReserveStep>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.page },
  head: { gap: spacing.s4 },
  group: { gap: spacing.s8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  problem: { paddingHorizontal: spacing.page, paddingTop: spacing.s8 },
  summary: { borderTopWidth: 1, paddingTop: spacing.s16, gap: spacing.s8 },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.s12 },
});
