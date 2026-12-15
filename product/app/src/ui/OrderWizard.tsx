// P-52 (lote 4, variante A de Fable): «Apartar pedido» from an accepted quote, on the base system. One screen: the date in
// quick chips, the hour written only if agreed, the delivery in segments, the deposit in chips with its figure and the
// standard footer «Faltará $520.00 · Apartar con $520.00». Saving, validation and the clean input are those of P-37.
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'lucide-react-native';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { amountOnBlur, formatMoney, formatShopDate, moneyInput, parseMoney, parseShopDate } from '../catalog/format';
import { shiftHours } from '../order/agenda';
import { PAYMENT_NAMES } from '../order/payments';
import { convertOrder, defaultDelivery, offeredShifts, type DeliveryInput, type OrderRecord, type OrderSource } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { useBack } from './kit';
import { overpayment } from './overpayment';
import { quickDates, reserveAction, reserveFooter, reserveSummary, type AdvanceMode } from './orderReserveView';
import { CardTopBar } from './quoteCardParts';
import { EDITOR_SCHEME } from './quoteScheme';
import { screenMessage, StaleViewNotice } from './StaleViewNotice';
import { buildCleanDeliveryInput, isValidCalendarDate } from './orderReserveView';
import { ActionFooter } from './system/ActionFooter';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton } from './system/Button';
import { Chip, Segmented } from './system/Chips';
import { ConfirmSheet } from './system/ConfirmSheet';
import { Notice } from './system/Notice';
import { Paper } from './system/Paper';
import { Surface } from './system/Surface';
import { SystemSwitch } from './system/Switch';
import { SystemProvider, useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { spacing } from './system/tokens';

// «En tienda» y «A domicilio»: con la palomita del elegido, «Recoger en tienda» bajaba a dos renglones a 100 % (Fable 3).
const MODES = [{ value: 'recoleccion', label: 'En tienda' }, { value: 'envio', label: 'A domicilio' }] as const;

export { buildCleanDeliveryInput, isValidCalendarDate } from './orderReserveView';

type Props = {
  api: SessionApi; source: Extract<OrderSource, { kind: 'quote' }>; orderId: string; onBack: () => void; onSaved: (order: OrderRecord) => void;
};

export function OrderWizard(props: Props) {
  return (
    <SystemProvider scheme={EDITOR_SCHEME}>
      <ReservePage><ReserveOrder {...props} /></ReservePage>
    </SystemProvider>
  );
}

// P-53 (5A): la página de apartar va sobre el papel con luz, como el editor y la tarjeta de la cotización.
function ReservePage({ children }: { children: ReactNode }) {
  return <Paper style={styles.page}>{children}</Paper>;
}

function Section({ label, missing, children }: { label: string; missing?: string | null; children: ReactNode }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text accessibilityRole="header" style={[t.metaStrong, styles.grow, { color: c.ink }]}>{label}</Text>
        {missing ? <Text style={[t.metaStrong, { color: c.terracota }]}>{missing}</Text> : null}
      </View>
      {children}
    </View>
  );
}

/**
 * Las opciones se envuelven en renglones, como el prototipo y «Anotar pago» (P3): una fila que se deslizaba escondía
 * «Otro importe», «Sin anticipo» y la cuarta forma de pago (Fable 1, lote 4), y cortaba la fecha escrita (QA m4).
 */
function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chipRow}>
      {children}
    </View>
  );
}

function SummaryLine({ label, value, strong = false, tone }: { label: string; value: string; strong?: boolean; tone?: 'salvia' | 'meta' }) {
  const { c, t } = useSystem();
  return (
    <View style={styles.summaryLine}>
      <Text style={[strong ? t.rowTitle : t.meta, styles.grow, { color: strong ? c.ink : c.meta }]}>{label}</Text>
      <Text style={[strong ? t.rowTitle : t.metaStrong, styles.money, { color: tone === 'salvia' ? c.salvia : tone === 'meta' ? c.meta : c.ink }]}>{value}</Text>
    </View>
  );
}

function ReserveOrder({ api, source, orderId, onBack, onSaved }: Props) {
  const { c, t } = useSystem();
  const [today, setToday] = useState(() => new Date());
  const [initialInput] = useState(() => ({ ...defaultDelivery(today), deliveryDate: '' }));
  const [input, setInput] = useState<DeliveryInput>(initialInput);
  const [shipping, setShipping] = useState('');
  const [mode, setMode] = useState<AdvanceMode>('sugerido');
  const [other, setOther] = useState('');
  const [extraConfirmed, setExtraConfirmed] = useState<{ cents: number; balance: bigint } | null>(null);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [reasonTouched, setReasonTouched] = useState(false);
  const [sheet, setSheet] = useState<'date' | 'leave' | null>(null);
  const [dateText, setDateText] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const backRef = useRef<View>(null);
  const otherDateRef = useRef<View>(null);

  const quote = api.quoteData?.quotes.find((entry) => entry.id === source.id);
  const title = quote?.title ?? 'Pedido';
  const client = api.quoteData?.clients.find((entry) => entry.id === quote?.clientId);
  const depositPercent = quote?.shareDepositPercent ?? api.quoteData?.depositPercent ?? 0;

  const validDate = isValidCalendarDate(input.deliveryDate);
  const pastDate = validDate && input.deliveryDate < localDate(today);
  // A shift turned off and a date without delivery offer nothing (P-11, #95); the list goes by start time.
  const availableShifts = validDate ? offeredShifts(api.orderData, input.deliveryDate) : [];
  const selectedShift = availableShifts.find(({ id }) => id === input.shiftId);
  const shippingOrder = input.modality === 'envio';
  const shippingAmount = shippingOrder && shipping ? parseMoney(shipping) : 0;
  const otherCents = other.trim() ? parseMoney(other) : null;
  const summary = reserveSummary({
    priceCents: quote?.finalPriceCents ?? 0, shippingCents: shippingAmount ?? 0, depositPercent, mode, otherCents,
  });
  const { excess, needsConfirm } = mode === 'otro' ? overpayment(otherCents, BigInt(summary.total), extraConfirmed) : { excess: 0n, needsConfirm: false };
  const withoutAdvance = mode === 'ninguno';
  const missingReason = withoutAdvance && !input.advanceReason?.trim();
  const noAdvanceChoice = mode === 'sugerido' && summary.suggested <= 0;
  const gaps = {
    noPrice: !quote || quote.finalPriceCents === null || !Number.isSafeInteger(summary.total),
    paused: !api.ordersEnabled,
    noDate: input.deliveryDate === '',
    badDate: input.deliveryDate !== '' && !validDate,
    pastDate,
    noShift: shippingOrder && !selectedShift,
    noAddress: shippingOrder && !input.address?.trim(),
    badShipping: shippingOrder && shippingAmount === null,
    noAdvanceChoice,
    badAmount: mode === 'otro' && (otherCents === null || otherCents <= 0),
    confirmExtra: needsConfirm,
    noReason: missingReason,
    noMethod: summary.advance > 0 && method === null,
  };
  const action = reserveAction(summary, gaps);
  const footer = reserveFooter(summary);
  const quick = quickDates(today);
  const quickDate = quick.some(({ date }) => date === input.deliveryDate);
  const otherDateLabel = validDate && !quickDate ? formatShopDate(input.deliveryDate, today) : 'Otra fecha…';

  const dirty = input.modality !== initialInput.modality || input.deliveryDate !== ''
    || Boolean(input.deliveryTime?.trim() || input.shiftId || input.zoneId || input.address?.trim() || input.addressRefs?.trim()
      || shipping.trim() || input.recipientName?.trim() || input.recipientPhone?.trim() || input.pickupByOther || input.cardMessage?.trim()
      || other.trim() || mode !== 'sugerido' || method || input.advanceReason?.trim());

  const set = <K extends keyof DeliveryInput>(key: K, value: DeliveryInput[K]) => setInput((old) => ({ ...old, [key]: value }));
  const setDate = (date: string) => setInput((old) => date === old.deliveryDate ? old : { ...old, deliveryDate: date, shiftId: undefined });
  const back = () => {
    if (saving.current) return;
    if (sheet) { setSheet(null); return; }
    if (dirty) { setSheet('leave'); return; }
    api.setMessage('');
    onBack();
  };
  useBack(back, api.phase === 'lista');

  const openDateSheet = () => {
    setDateText(validDate ? formatShopDate(input.deliveryDate, today) : '');
    setDateError(null);
    setSheet('date');
  };
  const takeDate = () => {
    const parsed = parseShopDate(dateText, today, true);
    if (!parsed || !isValidCalendarDate(parsed)) { setDateError('Escribe la fecha como 8 de diciembre.'); return; }
    if (parsed < localDate(today)) { setDateError('Elige una fecha de entrega de hoy en adelante.'); return; }
    setDate(parsed);
    setSheet(null);
  };

  const save = async () => {
    if (saving.current || action.reason) return;
    // The screen may stay open across midnight: the shop's day is read again at the moment she confirms.
    const current = new Date();
    const effectiveDate = localDate(current);
    if (effectiveDate !== localDate(today)) setToday(current);
    if (input.deliveryDate < effectiveDate) return;
    saving.current = true;
    setBusy(true);
    try {
      const cleanInput = buildCleanDeliveryInput({
        input, hasCard: Boolean(input.cardMessage?.trim()), shippingAmount, withoutAdvance,
        paid: summary.advance > 0 ? summary.advance : null, method, effectiveDate,
      });
      const result = await api.change((deps) => convertOrder(deps, orderId, source, cleanInput));
      if (result) {
        successHaptic();
        playSound('liston');
        onSaved(result);
      }
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const zones = api.orderData?.zones ?? [];
  const message = screenMessage(api.message);
  // Un 100 % prometido coincide con «Todo» solo mientras no se añada el envío.
  const sameAsTotal = summary.suggested > 0 && summary.suggested === summary.total;
  const selectedMode = sameAsTotal && mode === 'sugerido' ? 'todo' : mode;
  const advanceChips: { value: AdvanceMode; label: string }[] = [
    ...(summary.suggested > 0 && !sameAsTotal ? [{ value: 'sugerido' as const, label: `Anticipo ${depositPercent} % · ${formatMoney(summary.suggested)}` }] : []),
    { value: 'todo', label: 'Todo · ' + formatMoney(summary.total) },
    { value: 'otro', label: 'Otro importe' },
    { value: 'ninguno', label: 'Sin anticipo' },
  ];

  return (
    <View style={styles.root}>
      <CardTopBar backLabel="Cotización" onBack={back} backRef={backRef} title="Apartar pedido" disabled={busy} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <StaleViewNotice api={api} />
        {!api.ordersEnabled && <Notice tone="ocre" text={ORDERS_PAUSED} />}
        <View style={styles.identity} testID="cotizacion-aceptada">
          <Text style={[t.rowTitle, { color: c.ink }]}>{title}</Text>
          <Text style={[t.meta, { color: c.meta }]}>{[client?.name, 'Total ' + formatMoney(quote?.finalPriceCents ?? 0)].filter(Boolean).join(' · ')}</Text>
        </View>

        <Section label="Fecha de entrega · obligatoria" missing={input.deliveryDate === '' ? 'Falta elegir' : null}>
          <ChipRow label="Fecha de entrega">
            {quick.map(({ date, label }) => (
              <Chip key={date} role="radio" label={label} selected={input.deliveryDate === date} disabled={busy} onPress={() => setDate(date)} />
            ))}
            {/* Elegida, la fecha escrita lleva la palomita como las demás; el calendario solo mientras no lo está (QA m4). */}
            <Chip role="radio" icon={validDate && !quickDate ? undefined : Calendar} label={otherDateLabel} selected={validDate && !quickDate}
              disabled={busy} controlRef={otherDateRef}
              accessibilityHint="Abre una hoja para escribir la fecha" onPress={openDateSheet} />
          </ChipRow>
        </Section>

        <SystemField label="Hora acordada (opcional)" hint="24 horas, por ejemplo 15:30" placeholder="Sin hora" editable={!busy}
          value={input.deliveryTime ?? ''} onChangeText={(value) => set('deliveryTime', value)} />

        <Segmented label="Entrega" options={MODES} value={input.modality} onChange={(value) => set('modality', value)} />

        {shippingOrder && (
          <>
            <Section label="Turno de envío · obligatorio" missing={validDate && !selectedShift && availableShifts.length > 0 ? 'Falta elegir' : null}>
              {!validDate ? <Text style={[t.meta, { color: c.meta }]}>Elige la fecha para ver los turnos.</Text>
                : availableShifts.length === 0 ? <Notice tone="ocre" text="No hay turnos de envío para esta fecha." />
                  : (
                    <ChipRow label="Turno de envío">
                      {availableShifts.map((shift) => (
                        <Chip key={shift.id} role="radio" label={shift.label} detail={shiftHours(shift.start, shift.end)}
                          selected={input.shiftId === shift.id} disabled={busy} onPress={() => set('shiftId', shift.id)} />
                      ))}
                    </ChipRow>
                  )}
            </Section>
            {zones.length > 0 && (
              <Section label="Zona de envío">
                <ChipRow label="Zona de envío">
                  {zones.map((zone) => (
                    <Chip key={zone.id} role="radio" label={zone.name} detail={formatMoney(zone.suggestedCents)} selected={input.zoneId === zone.id}
                      disabled={busy} onPress={() => { set('zoneId', zone.id); setShipping(moneyInput(zone.suggestedCents)); }} />
                  ))}
                </ChipRow>
              </Section>
            )}
            <SystemField label="Costo del envío" prefix="$" inputMode="decimal" keyboardType="decimal-pad" placeholder="0.00" editable={!busy}
              value={shipping} onChangeText={setShipping} error={shippingAmount === null ? 'Escribe el costo como 20.00.' : null}
              onBlur={() => { if (amountOnBlur(shipping) !== shipping) setShipping(amountOnBlur(shipping)); }} />
            <SystemField label="Domicilio de entrega" multiline placeholder="Calle, número y colonia" editable={!busy}
              value={input.address ?? ''} onChangeText={(text) => set('address', text)} />
            <SystemField label="Cómo llegar (opcional)" editable={!busy} value={input.addressRefs ?? ''} onChangeText={(text) => set('addressRefs', text)} />
            <SystemField label="Teléfono de quien recibe (opcional)" inputMode="tel" keyboardType="phone-pad" editable={!busy}
              value={input.recipientPhone ?? ''} onChangeText={(text) => set('recipientPhone', text)} />
          </>
        )}

        <Section label="Anticipo para apartar">
          <ChipRow label="Anticipo para apartar">
            {advanceChips.map((chip) => (
              <Chip key={chip.value} role="radio" label={chip.label} selected={selectedMode === chip.value} disabled={busy}
                onPress={() => {
                  setMode(chip.value);
                  setExtraConfirmed(null);
                  if (chip.value === 'ninguno') setMethod(null);
                }} />
            ))}
          </ChipRow>
          {mode === 'otro' && (
            <SystemField label="Importe del anticipo" prefix="$" inputMode="decimal" keyboardType="decimal-pad" placeholder="0.00" autoFocus
              editable={!busy} value={other} onChangeText={(value) => { setOther(value); setExtraConfirmed(null); }}
              onBlur={() => { if (amountOnBlur(other) !== other) setOther(amountOnBlur(other)); }} />
          )}
          {excess > 0n && (
            <Notice tone="ocre" text={'Es más de lo que falta: quedan ' + formatMoney(Number(excess)) + ' a favor de la clienta.'}
              action={needsConfirm ? { label: 'Sí, anotar de más', disabled: busy, onPress: () => otherCents && setExtraConfirmed({ cents: otherCents, balance: BigInt(summary.total) }) } : undefined} />
          )}
          {withoutAdvance && (
            <>
              <SystemField label="Motivo para apartar sin anticipo · obligatorio" placeholder="Por ejemplo: clienta frecuente"
                editable={!busy} value={input.advanceReason ?? ''} onChangeText={(text) => set('advanceReason', text)} onBlur={() => setReasonTouched(true)}
                error={reasonTouched && missingReason ? 'Escribe el motivo para apartar sin anticipo.' : null} />
              {!missingReason && (
                <Text style={[t.metaStrong, { color: c.ocre }]}>
                  Quedará apartado con saldo pendiente de {formatMoney(summary.total)} y este motivo en el historial.
                </Text>
              )}
            </>
          )}
        </Section>

        {summary.advance > 0 && (
          <Section label="Forma de pago">
            <ChipRow label="Forma de pago">
              {PAYMENT_METHODS.map((item) => (
                <Chip key={item} role="radio" label={PAYMENT_NAMES[item]} selected={method === item} disabled={busy} onPress={() => setMethod(item)} />
              ))}
            </ChipRow>
          </Section>
        )}

        <SystemField label="Quién recibe (opcional)" placeholder="Nombre de quien recibe" editable={!busy}
          value={input.recipientName ?? ''} onChangeText={(text) => set('recipientName', text)} />
        {!shippingOrder && (
          <SystemSwitch label="Recoge otra persona" value={input.pickupByOther === true} disabled={busy} onChange={(value) => set('pickupByOther', value)} />
        )}
        <SystemField label="Tarjeta dedicatoria (opcional)" multiline placeholder="Sin tarjeta" editable={!busy} value={input.cardMessage ?? ''} onChangeText={(text) => set('cardMessage', text)} />

        <Surface>
        <View style={styles.summary} testID="resumen-apartar" accessibilityLabel="Resumen del pedido">
          <SummaryLine label={title} value={formatMoney(quote?.finalPriceCents ?? 0)} />
          {shippingOrder && <SummaryLine label="Envío" value={formatMoney(shippingAmount ?? 0)} />}
          <SummaryLine label="Total" value={formatMoney(summary.total)} strong />
          <SummaryLine label="Se anota hoy" value={formatMoney(summary.advance)} tone={summary.advance > 0 ? 'salvia' : 'meta'} />
        </View>
        </Surface>
      </ScrollView>

      {/* Si apartar falla, el aviso va justo arriba del botón, a la vista (QA M1 del #408; así estaba en P-37). */}
      {message !== '' && <View style={styles.saveError} testID="error-apartar"><Notice tone="terracota" text={message} /></View>}

      <ActionFooter label={footer.label} figure={footer.figure} money={footer.money}
        action={{ label: action.label, onPress: save, disabled: busy || action.reason !== null, reason: action.reason ?? undefined, busy, busyLabel: 'Apartando…' }} />

      {/* Al cerrar, el foco vuelve al chip que abrió la hoja (QA m3). */}
      <SystemSheet open={sheet === 'date'} title="Otra fecha de entrega" onClose={() => setSheet(null)} onClosed={() => otherDateRef.current?.focus()}
        footer={(
          <>
            <SystemButton label="Listo" onPress={takeDate} disabled={!dateText.trim()} reason={dateText.trim() ? undefined : 'Falta la fecha'} />
            <SystemButton label="Cancelar" level="terciario" onPress={() => setSheet(null)} />
          </>
        )}>
        <SystemField label="Fecha de entrega" placeholder="20 de diciembre" autoFocus value={dateText} error={dateError}
          onChangeText={(value) => { setDateText(value); setDateError(null); }} />
      </SystemSheet>

      <ConfirmSheet open={sheet === 'leave'} question="¿Salir sin guardar este pedido?" consequence="Se pierden la fecha y los datos que escribiste."
        confirmLabel="Descartar el pedido" busyLabel="Descartando…" onConfirm={() => { setSheet(null); api.setMessage(''); onBack(); }}
        onCancel={() => { setSheet(null); backRef.current?.focus(); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  root: { flex: 1 },
  scroll: { flex: 1 },
  content: { gap: spacing.s16, paddingHorizontal: spacing.page, paddingTop: spacing.s8, paddingBottom: spacing.s24 },
  identity: { gap: spacing.s4 },
  section: { gap: spacing.s8 },
  sectionHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.s8 },
  grow: { flexGrow: 1, flexShrink: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s8 },
  saveError: { paddingHorizontal: spacing.page, paddingTop: spacing.s8 },
  summary: { gap: spacing.s8, paddingVertical: spacing.s12 },
  summaryLine: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.s12 },
  money: { fontVariant: ['tabular-nums'] },
});
