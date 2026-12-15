import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { PaymentMethod } from '../../../shared/src/domain/order';
import { localDate } from '../../../shared/src/domain/quote';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { amountOnBlur, formatMoney, keepTogether, moneyInput, parseMoney } from '../catalog/format';
import { shiftHours } from '../order/agenda';
import { suggestedAdvance } from '../order/payments';
import { convertOrder, defaultDelivery, offeredShifts, type DeliveryInput, type OrderRecord, type OrderSource } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import type { SessionApi } from '../shell/useSession';
import { BackBar, BackCopy, Body, Button, ConfirmWindow, Heading, Notice, Row, Screen, Tap, TextAction, Title, Toggle, useBack } from './kit';
import { OrderPaymentMethods, OrderWrite, PaperRow, ShopDateWrite } from './OrderKit';
import { color, fontAssets, space, TARGET, type } from './theme';
import { LARGE_TEXT } from './textScale';

const MODES = { envio: 'A domicilio', recoleccion: 'Recoger en tienda' } as const;
const PAST_DATE = 'Elige una fecha de entrega de hoy en adelante.';
type Section = 'when' | 'delivery' | 'shift' | 'address' | 'recipient' | 'card' | 'payment' | 'withoutAdvance';
type FocusTarget = Section | 'back';

export function isValidCalendarDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function buildCleanDeliveryInput({
  input, hasCard, shippingAmount, withoutAdvance, paid, method, effectiveDate,
}: {
  input: DeliveryInput;
  hasCard: boolean;
  shippingAmount: number | null;
  withoutAdvance: boolean;
  paid: number | null;
  method: PaymentMethod;
  effectiveDate: string;
}): DeliveryInput {
  const shippingOrder = input.modality === 'envio';
  return {
    modality: input.modality,
    deliveryDate: input.deliveryDate,
    deliveryTime: input.deliveryTime,
    shiftId: shippingOrder ? input.shiftId : undefined,
    zoneId: shippingOrder ? input.zoneId : undefined,
    shippingCents: shippingOrder ? (shippingAmount ?? 0) : 0,
    address: shippingOrder ? input.address : undefined,
    addressRefs: shippingOrder ? input.addressRefs : undefined,
    recipientName: input.recipientName,
    recipientPhone: shippingOrder ? input.recipientPhone : undefined,
    cardMessage: hasCard ? input.cardMessage : undefined,
    pickupByOther: !shippingOrder && input.pickupByOther === true,
    advanceReason: withoutAdvance ? input.advanceReason : undefined,
    payment: !withoutAdvance && paid ? { amountCents: paid, method, effectiveDate } : undefined,
  };
}

function summarizeCard(message?: string): string {
  const clean = (message ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Con tarjeta';
  return clean.length > 60 ? clean.slice(0, 57) + '…' : clean;
}

// From 150 % text (LARGE_TEXT) the label goes above its value, so no word breaks inside the 84 px label column.

function InPlaceRow({ label, value, placeholder, onPress, disabled, expanded = false, controlRef }: {
  label: string; value: string; placeholder?: string; onPress: () => void; disabled?: boolean; expanded?: boolean;
  controlRef?: (node: View | null) => void;
}) {
  const empty = value.trim() === '';
  const stacked = useWindowDimensions().fontScale >= LARGE_TEXT;
  return (
    <Tap ref={controlRef} wide instant expanded={expanded} disabled={disabled}
      accessibilityLabel={`${label}: ${empty ? placeholder ?? '' : value}`}
      style={[styles.inPlaceRow, stacked && styles.stackedRow]} onPress={onPress}>
      <Text style={[styles.rowLabel, stacked && styles.stackedLabel]}>{label}</Text>
      <View style={[styles.rowValueWrap, stacked && styles.stackedValue]}>
        <Text style={[styles.rowValue, empty && styles.rowPlaceholder]}>{empty ? placeholder : value}</Text>
      </View>
    </Tap>
  );
}

export function OrderDepositFields({ deposit, onDeposit, total, advance, method, onMethod, disabled = false }: {
  deposit: string; onDeposit: (value: string) => void; total: number; advance: number;
  method: PaymentMethod; onMethod: (value: PaymentMethod) => void; disabled?: boolean;
}) {
  return <View style={styles.depositBlock}>
    <OrderWrite plainLabel label="Importe recibido" emphasis="amount" accessibilityHint="Escribe lo que recibiste" placeholder="0.00"
      inputMode="decimal" keyboardType="decimal-pad" suffix="MXN" editable={!disabled} value={deposit} onChangeText={onDeposit}
      onBlur={() => { if (amountOnBlur(deposit) !== deposit) onDeposit(amountOnBlur(deposit)); }} />
    <Body muted>de {formatMoney(total)}</Body>
    <Row>
      {advance > 0 && <TextAction label={'Usar anticipo de ' + formatMoney(advance)}
        disabled={disabled} onPress={() => onDeposit(moneyInput(advance))} />}
      <TextAction label="Pagó todo" disabled={disabled || total <= 0} onPress={() => onDeposit(moneyInput(total))} />
    </Row>
    {(parseMoney(deposit) ?? 0) > 0 && <OrderPaymentMethods value={method} onChange={onMethod} disabled={disabled} />}
  </View>;
}

export function OrderWizard({ api, source, orderId, onBack, onSaved }: {
  api: SessionApi; source: Extract<OrderSource, { kind: 'quote' }>; orderId: string; onBack: () => void; onSaved: (order: OrderRecord) => void;
}) {
  const [today, setToday] = useState(() => new Date());
  const [initialInput] = useState(() => ({ ...defaultDelivery(today), deliveryDate: '' }));
  const stackedText = useWindowDimensions().fontScale >= LARGE_TEXT;
  const [input, setInput] = useState<DeliveryInput>(initialInput);
  const [dateBlurred, setDateBlurred] = useState(false);
  const [openSection, setOpenSection] = useState<Section | null>(null);
  const [hasCard, setHasCard] = useState(false);
  const [shipping, setShipping] = useState('');
  const [showAllZones, setShowAllZones] = useState(false);
  const [withoutAdvance, setWithoutAdvance] = useState(false);
  const [deposit, setDeposit] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('efectivo');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const controls = useRef(new Map<FocusTarget, View>()).current;
  const [focusRequest, setFocusRequest] = useState<{ target: FocusTarget } | null>(null);
  const focusControl = useCallback((target: FocusTarget) => setFocusRequest({ target }), []);
  const refOf = (target: FocusTarget) => (node: View | null) => {
    if (node) controls.set(target, node);
    else controls.delete(target);
  };
  useLayoutEffect(() => {
    if (!focusRequest) return;
    const node = controls.get(focusRequest.target);
    if (!node) return;
    node.focus();
    if (Platform.OS !== 'web') {
      const tag = findNodeHandle(node);
      if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
    }
  }, [controls, focusRequest]);

  const quote = api.quoteData?.quotes.find((entry) => entry.id === source.id);
  const title = quote?.title ?? 'Pedido';
  const client = api.quoteData?.clients.find((entry) => entry.id === quote?.clientId);

  const validDate = isValidCalendarDate(input.deliveryDate);
  const pastDate = validDate && input.deliveryDate < localDate(today);
  // A shift turned off and a date without delivery offer nothing (P-11, #95); the list goes by start time.
  const availableShifts = validDate ? offeredShifts(api.orderData, input.deliveryDate) : [];
  const selectedShift = availableShifts.find(({ id }) => id === input.shiftId);

  const shippingOrder = input.modality === 'envio';
  const cents = quote?.finalPriceCents ?? 0;
  const shippingAmount = shippingOrder && shipping ? parseMoney(shipping) : 0;
  const total = cents + (shippingAmount ?? 0);
  const advance = suggestedAdvance(total, api.quoteData?.depositPercent ?? 0);
  // Lote 1, punto 6: with nothing paid the row names the suggested deposit with its figure; it is never pre-filled (V7).
  const depositHint = advance > 0 ? 'Sugerido ' + formatMoney(advance) : 'Sin anticipo';
  const paid = deposit.trim() ? parseMoney(deposit) : null;
  const invalidDeposit = deposit.trim() !== '' && (paid === null || paid <= 0);
  const validShipping = !shippingOrder || Boolean(input.address?.trim() && selectedShift && shippingAmount !== null);
  const validAdvance = !invalidDeposit && (!withoutAdvance || Boolean(input.advanceReason?.trim()));
  const canConfirm = Boolean(quote && quote.finalPriceCents !== null) && Number.isSafeInteger(total) && validDate && !pastDate && validShipping && validAdvance;

  const dirty = input.modality !== initialInput.modality
    || input.deliveryDate !== initialInput.deliveryDate
    || Boolean(
      input.deliveryTime?.trim() || input.shiftId || input.zoneId || input.address?.trim()
      || input.addressRefs?.trim() || shipping.trim() || input.recipientName?.trim() || input.recipientPhone?.trim()
      || input.pickupByOther || hasCard || input.cardMessage?.trim() || deposit.trim() || withoutAdvance || input.advanceReason?.trim(),
    );

  const set = <K extends keyof DeliveryInput>(key: K, value: DeliveryInput[K]) => {
    setConfirmLeave(false);
    setInput((old) => ({ ...old, [key]: value }));
  };
  const closeSection = (restoreFocus?: FocusTarget) => {
    setOpenSection(null);
    if (restoreFocus) focusControl(restoreFocus);
  };
  const toggle = (section: Section) => {
    if (saving.current) return;
    setConfirmLeave(false);
    setOpenSection((current) => (current === section ? null : section));
  };

  const back = () => {
    if (saving.current) return;
    if (confirmLeave) {
      setConfirmLeave(false);
      focusControl('back');
      return;
    }
    if (dirty) {
      setConfirmLeave(true);
      return;
    }
    api.setMessage('');
    onBack();
  };
  useBack(back, api.phase === 'lista');

  const save = async () => {
    if (saving.current || !api.ordersEnabled || !canConfirm) return;
    // The screen may stay open across midnight: the shop's day is read again at the moment she confirms.
    const current = new Date();
    const effectiveDate = localDate(current);
    if (effectiveDate !== localDate(today)) setToday(current);
    if (input.deliveryDate < effectiveDate) {
      api.setMessage('');
      setDateBlurred(true);
      return;
    }
    saving.current = true;
    setBusy(true);
    setConfirmLeave(false);
    try {
      const cleanInput = buildCleanDeliveryInput({
        input,
        hasCard,
        shippingAmount,
        withoutAdvance,
        paid,
        method,
        effectiveDate,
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
  const visibleZones = zones.length > 4 && !showAllZones ? zones.slice(0, 3) : zones;
  const names = [title, client?.name].filter(Boolean).join(' · ');
  const deliverySummary = keepTogether([MODES[input.modality], input.deliveryTime?.trim(), shippingOrder ? selectedShift?.label : null, shippingOrder ? input.address?.trim() : null]
    .filter(Boolean).join(' · '));
  const backLabel = 'Cotización';

  return (
    <View style={styles.root}>
      <BackBar label={backLabel} onPress={back} controlRef={refOf('back')} />
      {/* #204: the house window of the bouquet sheet (#201), grown from the way back. */}
      <ConfirmWindow open={confirmLeave} anchor={() => controls.get('back')} label="¿Salir sin guardar este pedido?" disabled={busy}
        raised={<BackCopy label={backLabel} />}
        choices={[
          { label: 'Descartar el pedido', danger: true, onPress: () => { api.setMessage(''); onBack(); } },
          { label: 'Seguir aquí', onPress: () => undefined },
        ]}
        onClose={() => { setConfirmLeave(false); focusControl('back'); }} />
      <Screen contentStyle={styles.content}>
        <View style={styles.header}>
          <Title>Apartar el pedido</Title>
          {names && <Text style={type.small}>{names}</Text>}
        </View>
        {!api.ordersEnabled && <Notice>{ORDERS_PAUSED}</Notice>}
        <ShopDateWrite plainLabel inkControl multiline label="Fecha de entrega · obligatoria" emphasis="when" now={today} future
          placeholder="Elegir fecha" editable={!busy} value={input.deliveryDate}
          onFocus={() => setDateBlurred(false)} onBlur={() => setDateBlurred(true)}
          onDate={(date) => {
            setConfirmLeave(false);
            setInput((old) => date === old.deliveryDate ? old : { ...old, deliveryDate: date, shiftId: undefined });
          }} />
        {dateBlurred && !!input.deliveryDate.trim() && !validDate && <Notice tone="error">Escribe la fecha como 8 de diciembre.</Notice>}
        {pastDate && <Notice tone="error">{PAST_DATE}</Notice>}

        {openSection === 'payment' ? (
          <InPlaceRow controlRef={refOf('delivery')} label="Entrega" value={deliverySummary} placeholder="Configurar entrega" disabled={busy}
            onPress={() => setOpenSection('delivery')} />
        ) : (
          <>
            {openSection === 'when' ? (
              <View style={styles.panel}>
                <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('when')}>
                  <Heading>Hora acordada</Heading>
                </Tap>
                <OrderWrite plainLabel label="Hora acordada" accessibilityHint="24 horas, por ejemplo 15:30"
                  editable={!busy} value={input.deliveryTime ?? ''} onChangeText={(value) => set('deliveryTime', value)} />
              </View>
            ) : (
              <InPlaceRow controlRef={refOf('when')} label="Hora" value={input.deliveryTime ?? ''} placeholder="Acordar hora" disabled={busy}
                onPress={() => toggle('when')} />
            )}

            {openSection === 'delivery' ? (
              <View style={styles.panel}>
                <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('delivery')}>
                  <Heading>Entrega</Heading>
                </Tap>
                <View accessibilityRole="radiogroup" accessibilityLabel="Modalidad de entrega">
                  {(['envio', 'recoleccion'] as const).map((mode) => (
                    <PaperRow key={mode} plain label={MODES[mode]} selected={input.modality === mode} disabled={busy}
                      onPress={() => { set('modality', mode); closeSection('delivery'); }} />
                  ))}
                </View>
              </View>
            ) : (
              <InPlaceRow controlRef={refOf('delivery')} label="Entrega" value={MODES[input.modality]} disabled={busy} onPress={() => toggle('delivery')} />
            )}

            {shippingOrder && (openSection === 'shift' ? (
              <View style={styles.panel}>
                <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('shift')}>
                  <Heading>Turno</Heading>
                </Tap>
                {availableShifts.length === 0 ? <Notice tone="warn">No hay turnos de envío para esta fecha.</Notice> : (
                  <View accessibilityRole="radiogroup" accessibilityLabel="Turno de envío">
                    {availableShifts.map((shift) => (
                      <PaperRow key={shift.id} plain label={shift.label} detail={shiftHours(shift.start, shift.end)}
                        selected={input.shiftId === shift.id} disabled={busy}
                        onPress={() => { set('shiftId', shift.id); closeSection('shift'); }} />
                    ))}
                  </View>
                )}
              </View>
            ) : (
              <InPlaceRow controlRef={refOf('shift')} label="Turno"
                value={selectedShift ? `${selectedShift.label} (${shiftHours(selectedShift.start, selectedShift.end)})` : ''}
                placeholder="Elegir turno" disabled={busy} onPress={() => toggle('shift')} />
            ))}

            {shippingOrder && (openSection === 'address' ? (
              <View style={styles.panel}>
                <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('address')}>
                  <Heading>Dirección</Heading>
                </Tap>
                <OrderWrite plainLabel label="Domicilio de entrega" multiline editable={!busy}
                  value={input.address ?? ''} onChangeText={(text) => set('address', text)} />
                <OrderWrite plainLabel label="Cómo llegar" editable={!busy}
                  value={input.addressRefs ?? ''} onChangeText={(text) => set('addressRefs', text)} />
                {zones.length > 0 && <View accessibilityRole="radiogroup" accessibilityLabel="Zona de envío">
                  {visibleZones.map((zone) => (
                    <PaperRow key={zone.id} plain label={zone.name} detail={formatMoney(zone.suggestedCents)}
                      selected={input.zoneId === zone.id} disabled={busy}
                      onPress={() => { setConfirmLeave(false); set('zoneId', zone.id); setShipping(moneyInput(zone.suggestedCents)); }} />
                  ))}
                  {zones.length > 4 && (
                    <Button compact variant="quiet" disabled={busy}
                      label={showAllZones ? 'Ver menos zonas' : `Ver ${zones.length - 3} zonas más`}
                      onPress={() => setShowAllZones((all) => !all)} />
                  )}
                </View>}
                <OrderWrite plainLabel label="Costo del envío" inputMode="decimal" keyboardType="decimal-pad" suffix="MXN"
                  editable={!busy} value={shipping} onChangeText={(value) => { setConfirmLeave(false); setShipping(value); }}
                  onBlur={() => { if (amountOnBlur(shipping) !== shipping) setShipping(amountOnBlur(shipping)); }} />
                <OrderWrite plainLabel label="Teléfono de quien recibe" inputMode="tel" keyboardType="phone-pad"
                  editable={!busy} value={input.recipientPhone ?? ''} onChangeText={(text) => set('recipientPhone', text)} />
              </View>
            ) : (
              <InPlaceRow controlRef={refOf('address')} label="Dirección"
                value={input.address?.trim() ? [input.address.trim(), shippingAmount ? 'Envío ' + formatMoney(shippingAmount) : null].filter(Boolean).join(' · ') : ''}
                placeholder="Escribir dirección" disabled={busy} onPress={() => toggle('address')} />
            ))}

            {openSection === 'recipient' ? (
              <View style={styles.panel}>
                <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('recipient')}>
                  <Heading>Recibe</Heading>
                </Tap>
                <OrderWrite plainLabel label="Nombre de quien recibe" emphasis="name" placeholder="Nombre (opcional)"
                  editable={!busy} value={input.recipientName ?? ''} onChangeText={(text) => set('recipientName', text)} />
                {!shippingOrder && <Toggle label="Recoge otra persona" value={input.pickupByOther === true}
                  disabled={busy} onChange={(value) => set('pickupByOther', value)} />}
              </View>
            ) : (
              <InPlaceRow controlRef={refOf('recipient')} label="Recibe"
                value={input.recipientName?.trim() || (!shippingOrder && input.pickupByOther ? 'Recoge otra persona' : '')}
                placeholder="Nombre (opcional)" disabled={busy} onPress={() => toggle('recipient')} />
            )}

            {openSection === 'card' ? (
              <View style={styles.panel}>
                <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('card')}>
                  <Heading>Tarjeta</Heading>
                </Tap>
                <Toggle label="Incluir tarjeta" value={hasCard} disabled={busy} onChange={(value) => {
                  setConfirmLeave(false);
                  setHasCard(value);
                  if (!value) set('cardMessage', '');
                }} />
                {hasCard && <OrderWrite plainLabel label="Mensaje de la tarjeta" multiline editable={!busy}
                  value={input.cardMessage ?? ''} onChangeText={(text) => set('cardMessage', text)} />}
              </View>
            ) : (
              <InPlaceRow controlRef={refOf('card')} label="Tarjeta"
                value={hasCard ? summarizeCard(input.cardMessage) : 'Sin tarjeta'}
                disabled={busy} onPress={() => toggle('card')} />
            )}
          </>
        )}

        {openSection === 'payment' ? (
          <View style={styles.panel}>
            <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('payment')}>
              <Heading>Anticipo</Heading>
            </Tap>
            <OrderDepositFields
              deposit={deposit}
              onDeposit={(value) => { setConfirmLeave(false); setWithoutAdvance(false); setDeposit(value); }}
              total={total}
              advance={advance}
              method={method}
              onMethod={setMethod}
              disabled={busy}
            />
          </View>
        ) : (
          <Tap ref={refOf('payment')} wide instant expanded={false} disabled={busy}
            accessibilityLabel={`Anticipo: ${paid && paid > 0 ? formatMoney(paid) : depositHint} · Total ${formatMoney(total)}`}
            style={[styles.amountRow, stackedText && styles.stackedRow]} onPress={() => { setConfirmLeave(false); setOpenSection('payment'); }}>
            <Text style={[styles.rowLabel, stackedText && styles.stackedLabel]}>Anticipo</Text>
            <View style={[styles.amountSummary, stackedText && styles.stackedValue]}>
              <Text style={styles.amountValue}>{paid && paid > 0 ? formatMoney(paid) : depositHint}</Text>
              <Body muted>{formatMoney(total)} total</Body>
            </View>
          </Tap>
        )}

        {!paid && (openSection === 'withoutAdvance' ? (
          <View style={styles.panel}>
            <Tap wide instant expanded disabled={busy} style={styles.panelHeader} onPress={() => closeSection('withoutAdvance')}>
              <Heading>Continuar sin anticipo</Heading>
            </Tap>
            <OrderWrite plainLabel label="¿Por qué confirmas sin anticipo?" multiline editable={!busy}
              value={input.advanceReason ?? ''} onChangeText={(text) => set('advanceReason', text)} />
            <Button compact variant="quiet" label="Quitar excepción" disabled={busy}
              onPress={() => { setConfirmLeave(false); setWithoutAdvance(false); set('advanceReason', ''); closeSection('payment'); }} />
          </View>
        ) : withoutAdvance ? (
          <InPlaceRow controlRef={refOf('withoutAdvance')} label="Sin anticipo" value={input.advanceReason?.trim() ?? ''} placeholder="Motivo" disabled={busy}
            onPress={() => toggle('withoutAdvance')} />
        ) : openSection !== 'payment' && (
          <Button compact variant="quiet" label="Continuar sin anticipo" disabled={busy}
            onPress={() => { setConfirmLeave(false); setDeposit(''); setWithoutAdvance(true); setOpenSection('withoutAdvance'); }} />
        ))}
        {api.message !== '' && <Notice tone="error">{api.message}</Notice>}
        <Button label={busy ? 'Guardando…' : 'Confirmar pedido'} busy={busy}
          disabled={busy || !api.ordersEnabled || !canConfirm} onPress={() => void save()} />
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  content: { gap: space.xs },
  header: { marginBottom: space.xs },
  inPlaceRow: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.md, paddingVertical: space.xs },
  rowLabel: { minWidth: 84, maxWidth: '100%', fontFamily: fontAssets.sans, fontSize: 13, lineHeight: 19, color: color.muted },
  rowValueWrap: { flexGrow: 1, flexBasis: 112, minWidth: 0, borderBottomWidth: 1, borderBottomColor: color.clientEditable, paddingBottom: 2 },
  rowValue: { fontFamily: fontAssets.sans, fontSize: 15, lineHeight: 22, color: color.ink },
  rowPlaceholder: { color: color.muted },
  amountRow: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.md, paddingVertical: space.xs },
  stackedRow: { flexDirection: 'column', alignItems: 'stretch', gap: space.xs },
  stackedLabel: { width: 'auto' },
  stackedValue: { flexGrow: 0, flexBasis: 'auto' },
  amountSummary: { flexGrow: 1, flexBasis: 112, minWidth: 0, flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: space.sm },
  amountValue: { maxWidth: '100%', flexShrink: 1, fontFamily: fontAssets.serif, fontSize: 22, lineHeight: 28, color: color.ink, borderBottomWidth: 1, borderBottomColor: color.clientEditable, paddingBottom: 2 },
  panel: { gap: space.sm, paddingVertical: space.xs, borderTopWidth: 1, borderColor: color.line },
  panelHeader: { minHeight: TARGET, justifyContent: 'center' },
  depositBlock: { gap: space.sm },
});
