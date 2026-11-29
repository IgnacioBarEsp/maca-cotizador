import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { projectReceipt, receiptPhotoKey, receiptText, type PublicReceipt } from '../order/receipt';
import type { OrderRecord } from '../order/repository';
import { prepareQuoteImage, shareQuoteText, type PreparedQuoteImage, type ShareProblem, type ShareResult } from '../platform/share';
import type { SessionApi } from '../shell/useSession';
import { useImageSource } from './useImage';
import { AmountPanel, BackBar, Body, Button, Eyebrow, Notice, Screen, Title, Toggle, useBack } from './kit';
import { EditorialFolio, GoldDrawing } from './OrderKit';
import { color, fontAssets, radius, space, type } from './theme';

export function OrderReceiptScreen({ api, order, onBack }: { api: SessionApi; order: OrderRecord; onBack: () => void }) {
  const [selected, setSelected] = useState(false);
  const [layout, setLayout] = useState('');
  const [loadedUri, setLoadedUri] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [prepared, setPrepared] = useState<{ receipt: PublicReceipt; layout: string; uri: string | null; result: PreparedQuoteImage | ShareProblem } | null>(null);
  const card = useRef<View>(null);
  const quote = api.quoteData?.quotes.find((item) => item.id === order.quoteId);
  const photo = receiptPhotoKey(order, quote?.shareImage === true);
  const { uri } = useImageSource(api, selected ? photo : null);
  const includePhoto = selected && photo !== null;
  const visiblePhoto = includePhoto ? uri : null;
  const ready = !includePhoto || Boolean(visiblePhoto && loadedUri === visiblePhoto);
  const shift = api.orderData?.shifts.find((item) => item.id === order.shiftId)?.label;
  const allPayments = api.orderData?.payments;
  const receipt = useMemo(() => projectReceipt(order, (allPayments ?? []).filter((payment) => payment.orderId === order.id),
    shift, includePhoto ? photo : null), [order, allPayments, shift, includePhoto, photo]);
  const result = prepared?.receipt === receipt && prepared.layout === layout && prepared.uri === visiblePhoto ? prepared.result : null;
  useBack(onBack, api.phase === 'lista');

  useEffect(() => {
    if (!card.current || !layout || !ready) return;
    let disposed = false;
    let resource: PreparedQuoteImage | null = null;
    void prepareQuoteImage(card.current, { name: 'comprobante-maca.png', download: true }).then((captured) => {
      if ('share' in captured) resource = captured;
      if (disposed) resource?.release();
      else setPrepared({ receipt, layout, uri: visiblePhoto, result: captured });
    });
    return () => { disposed = true; resource?.release(); };
  }, [receipt, layout, ready, visiblePhoto]);

  const share = async (work: Promise<ShareResult>) => {
    const outcome = await work;
    if (outcome === 'copied') setFeedback('Texto copiado. Pégalo en el chat de tu cliente.');
    else if (typeof outcome === 'object') setFeedback(outcome.problem);
    else setFeedback('');
  };

  return <View style={styles.root}>
    <BackBar label="Pedido" onPress={onBack} />
    <Screen>
      <Title>Comprobante del pedido</Title>
      <View ref={card} collapsable={false} style={styles.card}
        onLayout={({ nativeEvent: { layout: { width, height } } }) => setLayout(width + 'x' + height)}>
        <View style={styles.header}>
          <Text style={styles.brand}>{receipt.brand}</Text>
          <GoldDrawing kind="gift" size={41} />
          <Eyebrow>Folio del pedido</Eyebrow>
          <EditorialFolio value={receipt.folio} />
          <Title size="title">{receipt.title}</Title>
          <Body center>{receipt.state}</Body>
        </View>
        {visiblePhoto && <Image source={{ uri: visiblePhoto }} accessibilityLabel="Foto elegida para el comprobante"
          style={styles.photo} onLoad={() => setLoadedUri(visiblePhoto)} onError={() => { setSelected(false); setFeedback('No pude abrir esa foto.'); }} />}
        <Body center>{receipt.delivery}</Body>
        <AmountPanel label="Total" amount={receipt.total} />
        <Body>{receipt.paid}</Body>
        <Body>{receipt.balance}</Body>
      </View>
      {photo && <Toggle label="Incluir la foto de referencia" value={selected} onChange={setSelected} />}
      {includePhoto && !ready && <Notice tone="info">Abriendo la foto…</Notice>}
      {includePhoto && <Body muted>Para compartir la foto, usa la imagen del comprobante.</Body>}
      {feedback !== '' && <Notice>{feedback}</Notice>}
      {!includePhoto && <Button label="Compartir texto" icon="whatsapp" onPress={() => void share(shareQuoteText(receiptText(receipt)))} />}
      <Button label={Platform.OS === 'web' ? 'Guardar imagen del comprobante' : 'Compartir imagen'} variant={includePhoto ? 'primary' : 'secondary'}
        disabled={!result || !('share' in result)} onPress={() => { if (result && 'share' in result) void share(result.share()); }} />
      {result && 'problem' in result && <Body muted>{result.problem}</Body>}
    </Screen>
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  card: { backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, borderRadius: radius.xl, padding: space.lg, gap: space.sm },
  header: { alignItems: 'center', gap: space.xs, borderBottomWidth: 1, borderBottomColor: color.line, paddingBottom: space.md },
  brand: { ...type.heading, textAlign: 'center', color: color.ink, fontFamily: fontAssets.serif },
  photo: { width: '100%', height: 160, borderRadius: radius.md },
});
