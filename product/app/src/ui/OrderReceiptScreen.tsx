import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { projectReceipt, receiptBreakdownLines, receiptPhotoKey, receiptText, type PublicReceipt } from '../order/receipt';
import type { OrderRecord } from '../order/repository';
import { prepareQuoteImage, shareQuoteText } from '../platform/share';
import { shareFeedback, type PreparedQuoteImage, type ShareProblem } from '../platform/share-result';
import { StaleViewNotice } from './StaleViewNotice';
import type { SessionApi } from '../shell/useSession';
import { useImageSource } from './useImage';
import { AmountPanel, BackBar, Body, Button, Screen, Title, useBack } from './kit';
import { EditorialFolio, GoldDrawing } from './OrderKit';
import { color, fontAssets, radius, space, TARGET, type } from './theme';

export function OrderReceiptScreen({ api, order, onBack }: { api: SessionApi; order: OrderRecord; onBack: () => void }) {
  const [selection, setSelection] = useState({ checked: false, token: 0 });
  const selected = selection.checked;
  const selectionToken = selection.token;
  const [layout, setLayout] = useState('');
  const [loaded, setLoaded] = useState<{ token: number; uri: string } | null>(null);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const mounted = useRef(true);
  const activeSelectionRef = useRef(0);
  const captureVersion = useRef(0);
  const [prepared, setPrepared] = useState<{ token: number; receipt: PublicReceipt; layout: string; uri: string | null; result: PreparedQuoteImage | ShareProblem } | null>(null);
  const card = useRef<View>(null);
  const quote = api.quoteData?.quotes.find((item) => item.id === order.quoteId);
  const photo = receiptPhotoKey(order, quote);
  const { uri, pending: photoPending } = useImageSource(api, selected ? photo : null);
  const includePhoto = selected && photo !== null;
  const visiblePhoto = includePhoto ? uri : null;
  const ready = !includePhoto || Boolean(visiblePhoto && loaded?.token === selectionToken && loaded.uri === visiblePhoto);
  const shift = api.orderData?.shifts.find((item) => item.id === order.shiftId)?.label;
  const allPayments = api.orderData?.payments;
  const receipt = useMemo(() => projectReceipt(order, (allPayments ?? []).filter((payment) => payment.orderId === order.id),
    shift, includePhoto ? photo : null), [order, allPayments, shift, includePhoto, photo]);
  const result = prepared?.token === selectionToken && prepared.receipt === receipt && prepared.layout === layout && prepared.uri === visiblePhoto
    ? prepared.result : null;
  useBack(onBack, api.phase === 'lista');

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (includePhoto && !photoPending && !uri && activeSelectionRef.current === selectionToken) {
      const nextToken = activeSelectionRef.current + 1;
      activeSelectionRef.current = nextToken;
      setSelection((current) => (current.token === selectionToken ? { checked: false, token: nextToken } : current));
      setLoaded(null);
      setFeedback('No pude abrir esa foto.');
    }
  }, [includePhoto, photoPending, uri, selectionToken]);

  useEffect(() => {
    const token = ++captureVersion.current;
    if (!card.current || !layout || !ready) return;
    const selToken = selectionToken;
    const targetReceipt = receipt;
    const targetLayout = layout;
    const targetUri = visiblePhoto;
    let disposed = false;
    let resource: PreparedQuoteImage | null = null;
    void prepareQuoteImage(card.current, { name: 'comprobante-maca.png' }).then((captured) => {
      if ('share' in captured) resource = captured;
      if (disposed || token !== captureVersion.current) resource?.release();
      else setPrepared({ token: selToken, receipt: targetReceipt, layout: targetLayout, uri: targetUri, result: captured });
    });
    return () => {
      disposed = true;
      resource?.release();
    };
  }, [selectionToken, receipt, layout, ready, visiblePhoto]);

  const togglePhoto = () => {
    if (!photo || sending.current) return;
    const nextToken = activeSelectionRef.current + 1;
    activeSelectionRef.current = nextToken;
    setFeedback('');
    setLoaded(null);
    setSelection((current) => ({ checked: !current.checked, token: nextToken }));
  };

  const share = async () => {
    if (!result || sending.current) return;
    const startCapture = captureVersion.current;
    const startSelection = selectionToken;
    const startReceipt = receipt;
    const startLayout = layout;
    const startUri = visiblePhoto;
    sending.current = true;
    setBusy(true);
    try {
      const text = receiptText(receipt);
      const outcome = 'share' in result ? await result.share(text) : await shareQuoteText(text);
      if (!mounted.current) return;
      if (typeof outcome === 'object' && outcome.problem.includes('preparar la imagen')) {
        if (captureVersion.current === startCapture) {
          setPrepared({ token: startSelection, receipt: startReceipt, layout: startLayout, uri: startUri, result: outcome });
          setFeedback(shareFeedback(outcome));
        }
        return;
      }
      setFeedback(shareFeedback(outcome));
    } finally {
      sending.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  const openingPhoto = includePhoto && !ready;
  const preparingImage = !openingPhoto && layout !== '' && result === null;
  const captureProblem = !openingPhoto && !preparingImage && result !== null && 'problem' in result;
  const shareDisabled = busy || openingPhoto || preparingImage || (layout !== '' && result === null);
  const shareLabel = openingPhoto
    ? 'Abriendo la foto…'
    : preparingImage
      ? 'Preparando…'
      : captureProblem
        ? 'Compartir texto'
        : 'Compartir';
  const webSpace = Platform.OS === 'web' ? {
    onKeyDown: (event: { key?: string; repeat?: boolean; preventDefault?: () => void }) => {
      if (event.repeat) return;
      if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault?.();
        togglePhoto();
      }
    },
  } : {};

  const footer = (
    <View style={styles.footer}>
      <Button
        compact
        variant="quiet"
        label={shareLabel}
        accessibilityLabel={shareLabel}
        disabled={shareDisabled}
        onPress={() => void share()}
        style={styles.footerAction}
      />
    </View>
  );

  // R2 de Astra (A): after a write whose view was not read again, the payments here may be old. Nothing is projected or
  // shared until a read works: a receipt with an old balance would go to the client.
  if (api.viewStale) return (
    <View style={styles.root}>
      <BackBar label="Pedido" onPress={onBack} />
      <Screen contentStyle={styles.content}>
        <Title>Comprobante del pedido</Title>
        <StaleViewNotice api={api} label="Volver a leer el pedido" />
        <Body>El comprobante se ve al volver a leer el pedido.</Body>
      </Screen>
    </View>
  );

  return (
    <View style={styles.root}>
      <BackBar label="Pedido" onPress={onBack} />
      <Screen footer={footer} contentStyle={styles.content}>
        <Title>Comprobante del pedido</Title>
        <View ref={card} testID="receipt-card" collapsable={false} style={styles.card}
          onLayout={({ nativeEvent: { layout: { width, height } } }) => setLayout(width + 'x' + height)}>
          <View style={styles.header}>
            <Text style={styles.brand}>{receipt.brand}</Text>
            <GoldDrawing kind="gift" size={36} />
            <EditorialFolio value={receipt.folio} />
            <Title size="title">{receipt.title}</Title>
            <Body muted center>{receipt.state}</Body>
          </View>
          {visiblePhoto && (
            <Image
              key={selectionToken}
              source={{ uri: visiblePhoto }}
              accessibilityLabel="Foto elegida para el comprobante"
              resizeMode="cover"
              style={styles.photo}
              onLoad={() => {
                if (activeSelectionRef.current === selectionToken) setLoaded({ token: selectionToken, uri: visiblePhoto });
              }}
              onError={() => {
                if (activeSelectionRef.current !== selectionToken) return;
                const nextToken = activeSelectionRef.current + 1;
                activeSelectionRef.current = nextToken;
                setSelection((current) => (current.token === selectionToken ? { checked: false, token: nextToken } : current));
                setLoaded(null);
                setFeedback('No pude abrir esa foto.');
              }}
            />
          )}
          <Body center>{receipt.delivery}</Body>
          {receiptBreakdownLines(receipt).length > 0 && (
            <View testID="receipt-breakdown">
              {receiptBreakdownLines(receipt).map((line) => {
                const [label, amount] = line.split(' · ');
                return (
                  <View key={line} accessible style={styles.sumRow}>
                    <Body muted>{label}</Body>
                    <View style={styles.sumAmount}><Body>{amount}</Body></View>
                  </View>
                );
              })}
            </View>
          )}
          <AmountPanel plain label="Total" amount={receipt.total} />
          <View style={styles.paymentRow}>
            <Body>{receipt.paid}</Body>
            <Body>{receipt.balance}</Body>
          </View>
        </View>
        {photo && (
          <Pressable
            accessibilityRole="checkbox"
            aria-checked={selected}
            accessibilityLabel="Incluir la foto del ramo"
            disabled={busy}
            onPress={togglePhoto}
            {...webSpace}
            style={({ pressed }) => [styles.checkboxRow, pressed && styles.pressed]}
          >
            <Text style={styles.checkboxLabel}>Incluir la foto del ramo</Text>
            <View aria-hidden importantForAccessibility="no-hide-descendants" style={styles.checkboxBox}>
              {selected && <Text style={styles.checkboxMark}>✓</Text>}
            </View>
          </Pressable>
        )}
        {feedback !== '' ? (
          <Text accessibilityLiveRegion="polite" style={feedback.startsWith('No pude') ? styles.errorText : styles.statusText}>
            {feedback}
          </Text>
        ) : captureProblem ? (
          <Text accessibilityLiveRegion="polite" style={styles.errorText}>No pude preparar la imagen.</Text>
        ) : null}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  content: { paddingBottom: space.xxl },
  card: { backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, borderRadius: radius.xl, padding: space.lg, gap: space.sm },
  header: { alignItems: 'center', gap: space.xs, borderBottomWidth: 1, borderBottomColor: color.line, paddingBottom: space.md },
  brand: { ...type.heading, textAlign: 'center', color: color.ink, fontFamily: fontAssets.serif },
  photo: { width: '100%', height: 126, borderRadius: radius.md },
  // The amounts line up with the total below, so the card reads as a sum (P-15). The labels take the size of
  // «Total» and share its baseline, so the parts never look stronger than the result (review of #281).
  sumRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: space.sm },
  // A long amount that drops to its own line stays at the right edge, under the total (review of #281, Q).
  sumAmount: { marginLeft: 'auto' },
  paymentRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm },
  checkboxRow: {
    minHeight: TARGET, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md,
    borderTopWidth: 1, borderTopColor: color.line, paddingVertical: space.xs,
  },
  checkboxLabel: { ...type.strong, flex: 1 },
  checkboxBox: {
    width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: color.ink,
    alignItems: 'center', justifyContent: 'center', backgroundColor: color.paper,
  },
  checkboxMark: { fontFamily: fontAssets.sansBold, fontSize: 13, lineHeight: 16, color: color.ink },
  footer: {
    minHeight: 56, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.cream,
    paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end',
  },
  footerAction: { minHeight: TARGET, minWidth: TARGET, paddingHorizontal: space.xs },
  errorText: { ...type.small, color: color.danger },
  statusText: { ...type.small, color: color.muted },
  pressed: { opacity: 0.8 },
});
