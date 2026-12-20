import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  findNodeHandle,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { formatMoney } from '../catalog/format';
import { PAYMENT_NAMES } from '../order/payments';
import { COUNTER_SALE_117_LABELS, COUNTER_SALE_117_METHOD_ORDER, COUNTER_SALE_117_SCREEN } from './counterSale117Contract';
import {
  counterSaleLayout117,
  useCounterSale117,
  type CounterSale117Props,
  type CounterSale117Tone,
} from './useCounterSale117';

export type { CounterSale117Props } from './useCounterSale117';
export { COUNTER_SALE_117_LABELS, COUNTER_SALE_117_SCREEN, COUNTER_SALE_117_SCREEN_NAMES, COUNTER_SALE_117_ACTION_NAMES, COUNTER_SALE_117_ACTIONS, COUNTER_SALE_117_MENU } from './counterSale117Contract';
export { CounterSaleMenuEntry117 } from './CounterSaleMenuEntry117';
export type { CounterSaleMenuEntry117Props } from './CounterSaleMenuEntry117';

const INK = '#153253';
const CREAM = '#FFF9EF';

function noticePalette(tone: CounterSale117Tone, night: boolean) {
  if (tone === 'verde') {
    return {
      background: night ? '#123B2A' : '#DCFCE7',
      border: night ? '#4ADE80' : '#166534',
      text: night ? '#ECFDF5' : '#14532D',
    };
  }
  if (tone === 'terracota') {
    return {
      background: night ? '#4A1F18' : '#FDE8E2',
      border: night ? '#FCA5A5' : '#9A3412',
      text: night ? '#FFF1EC' : '#7A271A',
    };
  }
  return {
    background: night ? '#4A3406' : '#FEF3C7',
    border: night ? '#FCD34D' : '#92400E',
    text: night ? '#FFF8E1' : '#5C3B00',
  };
}

/** P-129 · Hoja real v1.17 para registrar una venta en mostrador desde un borrador emparejado. */
export function CounterSale117(props: CounterSale117Props) {
  const win = useWindowDimensions();
  const rawScale = props.textScale ?? 1;
  const scale = Math.min(2, Math.max(1, Number.isFinite(rawScale) ? rawScale : 1));
  const layout = counterSaleLayout117(win.width, scale);
  const night = props.night === true;
  const ink = night ? CREAM : INK;
  const muted = night ? '#CBD5E1' : '#465568';
  const border = night ? '#94A3B8' : '#5B6B7E';
  const inputBackground = night ? '#16263A' : '#FFFFFF';
  const sheetBackground = night ? '#101C2C' : CREAM;

  const {
    info,
    loading,
    loadError,
    status,
    feedback,
    busy,
    checkingAck,
    undoBusy,
    method,
    knownOrderId,
    selectedMethods,
    confirmations,
    eligible,
    canConfirm,
    canReviewAck,
    canClose,
    undoAction,
    undoVisible,
    undoExpired,
    undoFocusToken,
    totalCents,
    bouquet,
    size,
    ineligibleMessage,
    reloadInfo,
    setMethod,
    submit,
    checkAck,
    undo,
    close,
  } = useCounterSale117(props);

  const undoRef = useRef<View>(null);
  useEffect(() => {
    if (undoFocusToken === 0 || !undoVisible || busy || undoBusy) return;
    let cancelled = false;
    let frame = 0;
    const focusUndo = (): void => {
      if (cancelled) return;
      const node = undoRef.current as unknown as { focus?: () => void } | null;
      if (node && typeof node.focus === 'function') {
        node.focus();
        return;
      }
      if (Platform.OS !== 'web') {
        const tag = findNodeHandle(undoRef.current);
        if (tag !== null) AccessibilityInfo.setAccessibilityFocus(tag);
      }
    };
    focusUndo();
    if (Platform.OS === 'web' && typeof requestAnimationFrame === 'function') {
      frame = requestAnimationFrame(focusUndo);
      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [undoFocusToken, undoVisible, busy, undoBusy]);

  const fieldsEditable = eligible && !busy && !undoBusy && status !== 'pending_ack' && status !== 'confirmed';
  const showConfirmations = info !== null && (eligible || status !== 'idle' || busy || undoBusy);
  const showAck = canReviewAck && knownOrderId !== null;
  const palette = feedback ? noticePalette(feedback.tone, night) : null;
  const totalLabel = totalCents === null ? 'Sin precio' : formatMoney(totalCents);
  const statusCopy = busy
    ? checkingAck ? COUNTER_SALE_117_LABELS.reviewingAck : COUNTER_SALE_117_LABELS.busy
    : undoBusy ? COUNTER_SALE_117_LABELS.undoing
    : null;

  // La hoja no aparece en borradores externos, enviados o con apartado vigente.
  if (!loading && info !== null && !eligible && status === 'idle' && !busy && !undoBusy) return null;

  const orderedMethods = [...selectedMethods].sort((a, b) => {
    const order = COUNTER_SALE_117_METHOD_ORDER as readonly string[];
    return order.indexOf(a) - order.indexOf(b);
  });

  // After the canonical ACK only the compact notice with Deshacer stays visible over the real order detail.
  if (status === 'confirmed' && feedback !== null && palette !== null) {
    return (
      <View testID="counter-sale-117-sheet" style={[styles.overlay, { backgroundColor: 'transparent', justifyContent: 'flex-end' }]} pointerEvents="box-none">
        <View
          testID="counter-sale-117-notice"
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          style={[
            styles.notice,
            {
              backgroundColor: palette.background,
              borderColor: palette.border,
              width: '100%',
              maxWidth: layout.sheetMaxWidth,
              alignSelf: 'center',
              margin: layout.gutter,
            },
          ]}
        >
          <Text
            allowFontScaling={Platform.OS !== 'web'}
            style={{ color: palette.text, fontSize: 15 * scale, lineHeight: 21 * scale, fontWeight: '600' }}
          >
            {feedback.message}
          </Text>
          {undoVisible && undoAction !== null ? (
            <Pressable
              ref={undoRef}
              testID="counter-sale-117-undo"
              accessibilityRole="button"
              accessibilityLabel={undoAction.label}
              accessibilityState={{ disabled: busy || undoBusy }}
              disabled={busy || undoBusy}
              onPress={() => {
                void undo();
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  minHeight: layout.minTarget,
                  alignSelf: 'flex-start',
                  opacity: busy || undoBusy ? 0.55 : pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text allowFontScaling={Platform.OS !== 'web'} style={[styles.primaryText, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>
                {undoBusy ? COUNTER_SALE_117_LABELS.undoing : undoAction.label}
              </Text>
            </Pressable>
          ) : null}
          {undoBusy ? (
            <Text testID="counter-sale-117-busy" accessibilityRole="alert" style={{ color: palette.text, fontSize: 14 * scale, lineHeight: 20 * scale }}>
              {COUNTER_SALE_117_LABELS.undoing}
            </Text>
          ) : null}
          {undoExpired ? (
            <Pressable
              testID="counter-sale-117-return"
              accessibilityRole="button"
              accessibilityLabel={COUNTER_SALE_117_LABELS.returnToMenu}
              disabled={!canClose}
              onPress={close}
              style={({ pressed }) => [
                styles.secondaryButton,
                {
                  minHeight: layout.minTarget,
                  borderColor: border,
                  backgroundColor: night ? '#1B2A3D' : '#FFFFFF',
                  opacity: !canClose ? 0.5 : pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text allowFontScaling={Platform.OS !== 'web'} style={[styles.secondaryText, { color: ink, fontSize: 15 * scale, lineHeight: 20 * scale }]}>
                {COUNTER_SALE_117_LABELS.returnToMenu}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.overlay,
        {
          backgroundColor: night ? 'rgba(0, 0, 0, 0.72)' : 'rgba(19, 46, 82, 0.5)',
          justifyContent: layout.compact ? 'flex-end' : 'center',
          paddingHorizontal: layout.compact ? 0 : layout.gutter,
          paddingTop: layout.compact ? layout.gutter : layout.gutter,
        },
      ]}
      pointerEvents="auto"
    >
      <View
        testID="counter-sale-117-sheet"
        nativeID={COUNTER_SALE_117_SCREEN}
        accessibilityLabel={COUNTER_SALE_117_LABELS.title}
        accessibilityViewIsModal
        style={[
          styles.sheet,
          {
            maxWidth: layout.sheetMaxWidth,
            maxHeight: layout.compact ? '96%' : '92%',
            padding: layout.gutter,
            backgroundColor: sheetBackground,
            borderColor: border,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderBottomLeftRadius: layout.compact ? 0 : 24,
            borderBottomRightRadius: layout.compact ? 0 : 24,
          },
        ]}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ gap: 16, paddingBottom: 4 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerRow}>
            <Text
              testID="counter-sale-117-title"
              accessibilityRole="header"
              allowFontScaling={Platform.OS !== 'web'}
              style={{
                color: ink,
                fontSize: 24 * scale,
                lineHeight: 30 * scale,
                fontWeight: '700',
                flexShrink: 1,
                minWidth: 0,
              }}
            >
              {COUNTER_SALE_117_LABELS.title}
            </Text>
            <Pressable
              testID="counter-sale-117-close"
              accessibilityRole="button"
              accessibilityLabel={COUNTER_SALE_117_LABELS.close}
              accessibilityState={{ disabled: !canClose }}
              disabled={!canClose}
              onPress={close}
              style={({ pressed }) => [
                styles.secondaryButton,
                {
                  minHeight: layout.minTarget,
                  borderColor: border,
                  backgroundColor: night ? '#1B2A3D' : '#FFFFFF',
                  opacity: !canClose ? 0.5 : pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text
                allowFontScaling={Platform.OS !== 'web'}
                style={{
                  color: ink,
                  fontSize: 14 * scale,
                  lineHeight: 19 * scale,
                  fontWeight: '600',
                  textAlign: 'center',
                }}
              >
                {COUNTER_SALE_117_LABELS.close}
              </Text>
            </Pressable>
          </View>

          {loading ? (
            <Text testID="counter-sale-117-loading" accessibilityRole="alert" style={{ color: muted, fontSize: 15 * scale, lineHeight: 21 * scale }}>
              {COUNTER_SALE_117_LABELS.loading}
            </Text>
          ) : null}

          {loadError !== null ? (
            <View style={{ gap: 12 }}>
              <Text testID="counter-sale-117-error" accessibilityRole="alert" style={{ color: night ? '#FCA5A5' : '#7A271A', fontSize: 15 * scale, lineHeight: 21 * scale }}>
                {loadError}
              </Text>
              <Pressable
                testID="counter-sale-117-retry"
                accessibilityRole="button"
                accessibilityLabel="Reintentar"
                onPress={reloadInfo}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { minHeight: layout.minTarget, opacity: pressed ? 0.78 : 1 },
                ]}
              >
                <Text allowFontScaling={Platform.OS !== 'web'} style={[styles.primaryText, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>Reintentar</Text>
              </Pressable>
            </View>
          ) : null}

          {!loading && info !== null ? (
            <>
              <View
                testID="counter-sale-117-summary"
                style={[styles.summary, { borderColor: border, backgroundColor: inputBackground }]}
              >
                <View style={styles.summaryRow}>
                  <Text style={{ color: muted, fontSize: 14 * scale, lineHeight: 20 * scale, flexShrink: 1 }}>
                    {COUNTER_SALE_117_LABELS.bouquet}
                  </Text>
                  <Text style={{ color: ink, fontSize: 16 * scale, lineHeight: 22 * scale, fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>
                    {bouquet || 'Ramo'}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={{ color: muted, fontSize: 14 * scale, lineHeight: 20 * scale, flexShrink: 1 }}>
                    {COUNTER_SALE_117_LABELS.size}
                  </Text>
                  <Text style={{ color: ink, fontSize: 16 * scale, lineHeight: 22 * scale, fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>
                    {size || 'Original'}
                  </Text>
                </View>
                <View style={[styles.summaryRow, { alignItems: 'flex-end' }]}>
                  <Text style={{ color: muted, fontSize: 14 * scale, lineHeight: 20 * scale, flexShrink: 1 }}>
                    {COUNTER_SALE_117_LABELS.total}
                  </Text>
                  <Text style={{ color: ink, fontSize: 26 * scale, lineHeight: 32 * scale, fontWeight: '700', flexShrink: 1, textAlign: 'right' }}>
                    {totalLabel}
                  </Text>
                </View>
              </View>

              {!eligible && status === 'idle' ? (
                <Text testID="counter-sale-117-ineligible" accessibilityRole="alert" style={{ color: palette?.text ?? (night ? '#FCA5A5' : '#7A271A'), fontSize: 15 * scale, lineHeight: 21 * scale }}>
                  {ineligibleMessage ?? 'No se puede vender este borrador en mostrador.'}
                </Text>
              ) : null}

              <View style={{ gap: 8 }}>
                <Text style={{ color: ink, fontSize: 15 * scale, lineHeight: 21 * scale, fontWeight: '600' }}>
                  {COUNTER_SALE_117_LABELS.method}
                </Text>
                <View accessibilityRole="radiogroup" accessibilityLabel={COUNTER_SALE_117_LABELS.method} style={styles.methods}>
                  {orderedMethods.map((item) => {
                    const selected = method === item;
                    return (
                      <Pressable
                        key={item}
                        testID={`counter-sale-117-method-${item}`}
                        accessibilityRole="radio"
                        accessibilityLabel={PAYMENT_NAMES[item]}
                        accessibilityState={{ selected, disabled: !fieldsEditable }}
                        disabled={!fieldsEditable}
                        onPress={() => setMethod(item)}
                        style={({ pressed }) => [
                          styles.chip,
                          {
                            minHeight: layout.minTarget,
                            borderColor: selected ? INK : border,
                            backgroundColor: selected ? INK : inputBackground,
                            opacity: !fieldsEditable ? 0.55 : pressed ? 0.78 : 1,
                          },
                        ]}
                      >
                        <Text
                          allowFontScaling={Platform.OS !== 'web'}
                          style={{
                            color: selected ? '#FFFFFF' : ink,
                            fontSize: 15 * scale,
                            lineHeight: 20 * scale,
                            fontWeight: selected ? '700' : '600',
                            textAlign: 'center',
                            flexShrink: 1,
                          }}
                        >
                          {PAYMENT_NAMES[item]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {feedback !== null && palette !== null ? (
                <View
                  testID={status === 'pending_ack' ? 'counter-sale-117-pending' : 'counter-sale-117-notice'}
                  accessible
                  accessibilityRole="alert"
                  accessibilityLiveRegion="assertive"
                  style={[styles.notice, { backgroundColor: palette.background, borderColor: palette.border }]}
                >
                  <Text
                    allowFontScaling={Platform.OS !== 'web'}
                    style={{ color: palette.text, fontSize: 15 * scale, lineHeight: 21 * scale, fontWeight: '600' }}
                  >
                    {feedback.message}
                  </Text>
                  {status === 'pending_ack' ? (
                    <Text style={{ color: palette.text, fontSize: 14 * scale, lineHeight: 20 * scale }}>
                      El cobro aún no se confirma en la cuenta. Revisa el cobro antes de intentar otro.
                    </Text>
                  ) : null}
                  {undoVisible && undoAction !== null ? (
                    <Pressable
                      ref={undoRef}
                      testID="counter-sale-117-undo"
                      accessibilityRole="button"
                      accessibilityLabel={undoAction.label}
                      accessibilityState={{ disabled: busy || undoBusy }}
                      disabled={busy || undoBusy}
                      onPress={() => {
                        void undo();
                      }}
                      style={({ pressed }) => [
                        styles.primaryButton,
                        {
                          minHeight: layout.minTarget,
                          alignSelf: 'flex-start',
                          opacity: busy || undoBusy ? 0.55 : pressed ? 0.78 : 1,
                        },
                      ]}
                    >
                      <Text allowFontScaling={Platform.OS !== 'web'} style={[styles.primaryText, { fontSize: 15 * scale, lineHeight: 20 * scale }]}>
                        {undoBusy ? COUNTER_SALE_117_LABELS.undoing : undoAction.label}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {statusCopy !== null ? (
                <Text testID="counter-sale-117-busy" accessibilityRole="alert" style={{ color: muted, fontSize: 14 * scale, lineHeight: 20 * scale }}>
                  {statusCopy}
                </Text>
              ) : null}

              {showAck ? (
                <Pressable
                  testID="counter-sale-117-check-ack"
                  accessibilityRole="button"
                  accessibilityLabel={COUNTER_SALE_117_LABELS.reviewAck}
                  accessibilityState={{ disabled: busy || undoBusy }}
                  disabled={busy || undoBusy}
                  onPress={() => {
                    void checkAck();
                  }}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    {
                      minHeight: layout.minTarget,
                      opacity: busy || undoBusy ? 0.55 : pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text allowFontScaling={Platform.OS !== 'web'} style={[styles.primaryText, { fontSize: 16 * scale, lineHeight: 22 * scale }]}>
                    {checkingAck ? COUNTER_SALE_117_LABELS.reviewingAck : COUNTER_SALE_117_LABELS.reviewAck}
                  </Text>
                </Pressable>
              ) : null}

              {showConfirmations ? (
                <>
                  <Text
                    testID="counter-sale-117-question"
                    accessibilityRole="header"
                    allowFontScaling={Platform.OS !== 'web'}
                    style={{ color: ink, fontSize: 17 * scale, lineHeight: 23 * scale, fontWeight: '700' }}
                  >
                    {COUNTER_SALE_117_LABELS.question}
                  </Text>
                  <View style={{ gap: 10 }}>
                    {confirmations.map((confirmation) => {
                      const isDeliver = confirmation.deliverNow === true;
                      const label = isDeliver
                        ? COUNTER_SALE_117_LABELS.confirmDeliver
                        : COUNTER_SALE_117_LABELS.confirmReady;
                      const disabled = !canConfirm;
                      const primary = isDeliver;
                      return (
                        <Pressable
                          key={String(confirmation.deliverNow)}
                          testID={isDeliver ? 'counter-sale-117-confirm-deliver' : 'counter-sale-117-confirm-ready'}
                          accessibilityRole="button"
                          accessibilityLabel={label}
                          accessibilityState={{ disabled, busy: busy && !checkingAck }}
                          disabled={disabled}
                          onPress={() => {
                            void submit(confirmation.deliverNow);
                          }}
                          style={({ pressed }) => [
                            primary ? styles.primaryButton : styles.secondaryButton,
                            {
                              minHeight: layout.minTarget,
                              borderColor: primary ? INK : border,
                              backgroundColor: primary ? INK : night ? '#1B2A3D' : '#FFFFFF',
                              opacity: disabled ? 0.5 : pressed ? 0.78 : 1,
                            },
                          ]}
                        >
                          <Text
                            allowFontScaling={Platform.OS !== 'web'}
                            style={[
                              primary ? styles.primaryText : styles.secondaryText,
                              {
                                color: primary ? '#FFFFFF' : ink,
                                fontSize: 16 * scale,
                                lineHeight: 22 * scale,
                              },
                            ]}
                          >
                            {label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text
                    testID="counter-sale-117-note-text"
                    allowFontScaling={Platform.OS !== 'web'}
                    style={{ color: muted, fontSize: 13 * scale, lineHeight: 18 * scale }}
                  >
                    {COUNTER_SALE_117_LABELS.noteText}
                  </Text>
                </>
              ) : null}

              {status === 'confirmed' && undoExpired ? (
                <Pressable
                  testID="counter-sale-117-return"
                  accessibilityRole="button"
                  accessibilityLabel={COUNTER_SALE_117_LABELS.returnToMenu}
                  disabled={!canClose}
                  onPress={close}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    {
                      minHeight: layout.minTarget,
                      borderColor: border,
                      backgroundColor: night ? '#1B2A3D' : '#FFFFFF',
                      opacity: !canClose ? 0.5 : pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Text allowFontScaling={Platform.OS !== 'web'} style={[styles.secondaryText, { color: ink, fontSize: 15 * scale, lineHeight: 20 * scale }]}>
                    {COUNTER_SALE_117_LABELS.returnToMenu}
                  </Text>
                </Pressable>
              ) : null}
            </>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}

export const CounterSale117Sheet = CounterSale117;
export const P129CounterSale117 = CounterSale117;

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 60,
    elevation: 24,
  },
  sheet: {
    width: '100%',
    alignSelf: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  scroll: {
    flexGrow: 0,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summary: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  methods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 0,
    flexShrink: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    width: '100%',
  },
  multiline: {
    minHeight: 84,
  },
  notice: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: INK,
    backgroundColor: INK,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  secondaryButton: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: INK,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
  secondaryText: {
    color: INK,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
});
