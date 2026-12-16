// Comprobante del pedido (#416, paso 10): el documento que recibe la clienta, con el mismo papel que su cotización, y un
// solo botón para enviarlo. Nada privado entra aquí: solo lo que deja pasar `projectReceipt`.
import { Check, Share2 } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { projectReceipt, receiptBreakdownLines, receiptPhotoKey, receiptText, type PublicReceipt } from '../order/receipt';
import type { OrderRecord } from '../order/repository';
import { prepareQuoteImage, shareQuoteText } from '../platform/share';
import { shareFeedback, type PreparedQuoteImage, type ShareProblem } from '../platform/share-result';
import { StaleViewNotice } from './StaleViewNotice';
import type { SessionApi } from '../shell/useSession';
import { useImageSource } from './useImage';
import { useBack } from './kit';
import { ActionFooter } from './system/ActionFooter';
import { Bow } from './system/Bow';
import { Notice } from './system/Notice';
import { SystemProvider, useSystem } from './system/SystemProvider';
import { heights, radii, spacing } from './system/tokens';
import { TopBar } from './system/TopBar';

type Props = { api: SessionApi; order: OrderRecord; backLabel?: string; onBack: () => void };

// El documento siempre sale en papel claro, así que la pantalla también.
export function OrderReceiptScreen(props: Props) {
  return <SystemProvider scheme="dia"><Receipt {...props} /></SystemProvider>;
}

function Receipt({ api, order, backLabel = 'Pedido', onBack }: Props) {
  const { c, t } = useSystem();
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
        ? 'Enviar texto'
        : 'Enviar';
  const webSpace = Platform.OS === 'web' ? {
    onKeyDown: (event: { key?: string; repeat?: boolean; preventDefault?: () => void }) => {
      if (event.repeat) return;
      if (event.key === ' ' || event.key === 'Spacebar') {
        event.preventDefault?.();
        togglePhoto();
      }
    },
  } : {};

  const problem = feedback.startsWith('No pude') ? feedback : feedback === '' && captureProblem ? 'No pude preparar la imagen.' : '';
  const totals = receiptBreakdownLines(receipt);

  // R2 de Astra (A): after a write whose view was not read again, the payments here may be old. Nothing is projected or
  // shared until a read works: a receipt with an old balance would go to the client.
  if (api.viewStale) return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <View style={styles.content}>
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Comprobante</Text>
        <StaleViewNotice api={api} label="Volver a leer el pedido" />
        <Text style={[t.body, { color: c.ink }]}>El comprobante se ve al volver a leer el pedido.</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <TopBar backLabel={backLabel} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[t.screenTitle, { color: c.ink }]}>Comprobante</Text>
        {problem !== '' ? <Notice tone="terracota" text={problem} /> : feedback !== '' ? <Notice tone="pizarra" text={feedback} /> : null}
        <View ref={card} testID="receipt-card" collapsable={false} style={[styles.card, { backgroundColor: c.surface }]}
          onLayout={({ nativeEvent: { layout: { width, height } } }) => setLayout(width + 'x' + height)}>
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
          <View style={styles.paper}>
            <Text style={[t.cardTitle, styles.center, { color: c.ink }]}>{receipt.title}</Text>
            <Text style={[t.rowTitle, styles.center, { color: c.ink }]}>{receipt.delivery}</Text>
            <Text style={[t.meta, styles.center, { color: c.meta }]}>{receipt.state}</Text>
            <View style={[styles.sums, { borderColor: c.line }]}>
              {totals.length > 0 && (
                <View testID="receipt-breakdown" style={styles.breakdown}>
                  {totals.map((line) => {
                    const [label, amount] = line.split(' · ');
                    return (
                      <View key={line} accessible style={styles.sumRow}>
                        <Text style={[t.body, { color: c.meta }]}>{label}</Text>
                        <Text style={[t.body, t.money, styles.amount, { color: c.ink }]}>{amount}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
              <View accessible style={styles.sumRow}>
                <Text style={[t.rowTitle, { color: c.ink }]}>Total</Text>
                <Text style={[t.footerFigure, styles.amount, { color: c.ink }]}>{receipt.total}</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={[t.body, t.money, { color: c.ink }]}>{receipt.paid}</Text>
                <Text style={[t.rowTitle, t.money, styles.amount, { color: c.ink }]}>{receipt.balance}</Text>
              </View>
            </View>
            <Bow size={32} />
            <Text style={[t.sheetTitle, styles.center, { color: c.ink }]}>{receipt.brand}</Text>
            <Text style={[t.meta, styles.center, { color: c.meta }]}>Pedido {receipt.folio}</Text>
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
            style={({ pressed }) => [styles.checkboxRow, pressed && { backgroundColor: c.selected }]}
          >
            <Text style={[t.body, styles.checkboxLabel, { color: c.ink }]}>Incluir la foto del ramo</Text>
            <View aria-hidden importantForAccessibility="no-hide-descendants"
              style={[styles.checkboxBox, { borderColor: selected ? c.primary : c.fieldBorder, backgroundColor: selected ? c.primary : c.surface }]}>
              {selected && <Check size={16} strokeWidth={3} color={c.onPrimary} />}
            </View>
          </Pressable>
        )}
      </ScrollView>
      <ActionFooter action={{ label: shareLabel, icon: Share2, haptic: true, disabled: shareDisabled, onPress: () => void share() }} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: spacing.page, paddingBottom: spacing.s32, gap: spacing.s16 },
  card: { overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: 4 / 5 },
  paper: { alignItems: 'center', gap: spacing.s8, paddingHorizontal: spacing.page, paddingVertical: spacing.s24 },
  center: { textAlign: 'center' },
  sums: { alignSelf: 'stretch', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: spacing.s16, marginVertical: spacing.s8, gap: spacing.s8 },
  breakdown: { gap: spacing.s8 },
  // Los importes quedan a la derecha, en columna con el total; uno muy largo baja a su renglón sin perder esa orilla.
  sumRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: spacing.s8 },
  amount: { marginLeft: 'auto' },
  checkboxRow: { minHeight: heights.row, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.s12 },
  checkboxLabel: { flex: 1 },
  checkboxBox: { width: 24, height: 24, borderRadius: radii.control, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
