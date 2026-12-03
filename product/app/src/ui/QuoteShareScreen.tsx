import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { Image, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { activeQuotePromo, DEFAULT_QUOTE_VALID_DAYS, isExpired, validUntilFor, type QuoteStatus } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { quoteOrder } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import { prepareQuoteImage, shareQuoteText } from '../platform/share';
import { shareFeedback, type PreparedQuoteImage, type ShareProblem } from '../platform/share-result';
import { canShareQuote, closeQuoteActions, confirmQuoteStatus, type ClosingStatus } from '../quote/actions';
import { useQuoteClock } from '../quote/useQuoteClock';
import { anotherVersion, saveQuoteAsModel, transitionQuote, type QuoteRecord } from '../quote/repository';
import { buildQuoteText, buildSharedQuote, cardPhotoKey, type SharedQuote } from '../quote/share';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, Card, Notice, Row, Screen, Tag, Tap, Title, useBack } from './kit';
import { Icon } from './art';
import { webWriteStyle } from './OrderKit';
import { color, fontAssets, radius, space, TARGET, type } from './theme';
import { useImageSource } from './useImage';

interface Props {
  api: SessionApi;
  quote: QuoteRecord;
  description?: string | null;
  photoKey?: string | null;
  backLabel: string;
  onBack: () => void;
  onUpdated: (quote: QuoteRecord) => void;
  onVersion: (quote: QuoteRecord) => void;
  onConvert: (id: string) => void;
  onOrder: (id: string) => void;
}

const STATUS: Record<QuoteStatus, string> = {
  borrador: 'Borrador',
  enviada: 'Enviada',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
};

type Feedback = { tone: 'info' | 'ok' | 'error'; message: string };
const DEFAULT_DEPOSIT = SEED_SETTINGS.depositPercent as number;

export function QuoteShareScreen({ api, quote, description, photoKey, backLabel, onBack, onUpdated, onVersion, onConvert, onOrder }: Props) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [more, setMore] = useState(false);
  const [copyName, setCopyName] = useState<string | null>(null);
  const [copyFocused, setCopyFocused] = useState(false);
  const copyAction = useRef<View>(null);
  const restoreCopyFocus = useRef(false);
  const closeCopy = () => {
    restoreCopyFocus.current = true;
    setCopyName(null);
    setCopyFocused(false);
  };

  const [closing, setClosing] = useState<ClosingStatus | null>(null);
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    if (copyName === null && restoreCopyFocus.current && !busy) {
      restoreCopyFocus.current = false;
      copyAction.current?.focus();
    }
  }, [copyName, busy]);
  const writing = useRef(false);
  const card = useRef<View>(null);
  const [cardLayout, setCardLayout] = useState('');
  const [image, setImage] = useState<{ content: SharedQuote; layout: string; photo: string | null; result: PreparedQuoteImage | ShareProblem } | null>(null);
  const current = api.quoteData?.quotes.find((item) => item.id === quote.id) ?? quote;
  const { uri: photoUri, pending: photoPending } = useImageSource(api, cardPhotoKey(current, photoKey));
  // A photo still downloading from the other phone must not block the image for long (review 2, Minor 3).
  const [photoGaveUp, setPhotoGaveUp] = useState(false);
  useEffect(() => {
    if (!photoPending) return undefined;
    const timer = setTimeout(() => setPhotoGaveUp(true), 4000);
    return () => clearTimeout(timer);
  }, [photoPending]);
  const [photoLoad, setPhotoLoad] = useState<{ uri: string; failed: boolean } | null>(null);
  const photoSettled = (photoGaveUp && !photoUri) || (!photoPending && (!photoUri || photoLoad?.uri === photoUri));
  const cardPhoto = photoLoad?.uri === photoUri && photoLoad?.failed ? null : photoUri;

  const client = api.quoteData?.clients.find((item) => item.id === current.clientId);
  const draft = current.status === 'borrador';
  const waiting = current.status === 'enviada';
  const conversion = current.status === 'aceptada'
    ? quoteOrder(current.id, api.orderData?.orders ?? [], api.conflicts, api.failed) : null;
  const linkedOrder = conversion?.order;
  const confirming = confirmQuoteStatus(closing, current.status);
  const now = useQuoteClock(waiting);
  const expired = isExpired(current, now);
  const validDays = api.quoteData?.validDays ?? DEFAULT_QUOTE_VALID_DAYS;
  const depositPercent = (draft ? api.quoteData?.depositPercent : current.shareDepositPercent) ?? DEFAULT_DEPOSIT;
  const sharedDescription = draft ? description : current.shareDescription;
  const validUntil = draft ? validUntilFor(now, validDays) : current.validUntil;
  const { title, finalPriceCents } = current;
  const promo = useMemo(() => activeQuotePromo({ references: current.references, finalPriceCents }), [current.references, finalPriceCents]);
  const shared = useMemo(() => finalPriceCents !== null && validUntil
    ? buildSharedQuote({ title, finalPriceCents, validUntil }, { description: sharedDescription, depositPercent, promo })
    : null, [title, finalPriceCents, validUntil, sharedDescription, depositPercent, promo]);
  const shareable = Boolean(current.clientId && shared && canShareQuote(current, now));
  const prepared = photoSettled && image && image.content === shared && image.layout === cardLayout && image.photo === cardPhoto
    ? image.result
    : null;
  const [brand, ...tagline] = shared?.shopName.split(' ') ?? [];

  useEffect(() => {
    if (!shareable || !shared || !card.current || !cardLayout || !photoSettled) return;
    let disposed = false;
    let capture: PreparedQuoteImage | null = null;
    void prepareQuoteImage(card.current).then((result) => {
      if ('share' in result) capture = result;
      if (disposed) capture?.release();
      else setImage({ content: shared, layout: cardLayout, photo: cardPhoto, result });
    });
    return () => {
      disposed = true;
      capture?.release();
    };
  }, [shareable, shared, cardLayout, cardPhoto, photoSettled]);

  const back = () => {
    if (!writing.current) onBack();
  };
  useBack(back, api.phase !== 'bloqueada' && api.phase !== 'frase');

  const perform = (task: () => Promise<void>) => {
    if (writing.current) return;
    writing.current = true;
    setBusy(true);
    setFeedback(null);
    api.setMessage('');
    void task().catch(() => {
      setFeedback({ tone: 'error', message: 'No pudimos completar este cambio. Intenta de nuevo.' });
    }).finally(() => {
      writing.current = false;
      setBusy(false);
    });
  };

  // Sharing as an image never touches `shareImage`: that field is the client's consent for her reference image (D-022).
  const changeStatus = async (status: Exclude<QuoteStatus, 'borrador'>) => {
    const updated = await api.change((deps) => transitionQuote(deps, current.id, status, {
      expected: current,
      checkPreview: status === 'enviada' && shared ? (candidate) => {
        const { title, finalPriceCents, validUntil, references } = candidate;
        const candidatePromo = activeQuotePromo({ references, finalPriceCents });
        const next = finalPriceCents !== null && validUntil ? buildSharedQuote(
          { title, finalPriceCents, validUntil },
          { description: candidate.shareDescription, depositPercent: candidate.shareDepositPercent ?? DEFAULT_DEPOSIT, promo: candidatePromo },
        ) : null;
        if (JSON.stringify(next) !== JSON.stringify(shared)) {
          throw new Error('La tarjeta cambió. Revísala antes de compartir.');
        }
      } : undefined,
    }));
    if (updated) {
      onUpdated(updated);
      if (status === 'enviada' || status === 'aceptada') successHaptic();
      setMore(false);
      setClosing(null);
    }
    return updated;
  };

  const share = (manual = false) => perform(async () => {
    if (!shareable || !shared || !canShareQuote(current, new Date())) return;
    if (!manual && !prepared) return;
    const updated = draft ? await changeStatus('enviada') : current;
    if (!updated || updated.finalPriceCents === null || !updated.validUntil) return;
    if (manual) {
      setFeedback({ tone: 'ok', message: 'La cotización quedó marcada como enviada.' });
      return;
    }
    // The preview already matched the frozen record. When the browser loses
    // activation during that write, the next tap can open sharing directly.
    if (Platform.OS === 'web' && navigator.userActivation?.isActive === false) {
      setFeedback({ tone: 'info', message: 'La cotización quedó guardada. Vuelve a tocar Compartir.' });
      return;
    }
    const text = buildQuoteText(shared);
    const result = prepared && 'share' in prepared ? await prepared.share(text) : await shareQuoteText(text);
    const message = shareFeedback(result);
    if (message) setFeedback({ tone: typeof result === 'object' ? 'error' : 'ok', message });
    else if (result === 'shared' && draft) setFeedback({ tone: 'ok', message: 'La cotización quedó marcada como enviada.' });
    else if (result === 'cancelled' && draft) setFeedback({ tone: 'info', message: 'La cotización quedó marcada como enviada. Puedes compartirla de nuevo.' });
  });

  const copyForEditing = () => perform(async () => {
    const version = await api.change((deps) => anotherVersion(deps, current));
    if (version) onVersion(version);
  });
  const statusLabel = expired ? 'Vencida' : STATUS[current.status];

  return (
    <View style={styles.root}>
      <BackBar label={backLabel} onPress={back} />
      <Screen>
        <View style={styles.intro}>
          <Title>{draft ? 'Lista para enviar' : 'Cotización'}</Title>
          {client ? <Body muted>{`Para ${client.name}`}</Body> : null}
          {shared && <Body>Así la verá tu cliente.</Body>}
          {!draft && <Row><Tag tone={current.status === 'aceptada' ? 'sage' : statusLabel === 'Vencida' ? 'gold' : 'neutral'}>{statusLabel}</Tag></Row>}
        </View>
        {shared ? (
          <View ref={card} collapsable={false} style={styles.card}
            onLayout={({ nativeEvent: { layout: { width, height } } }) => setCardLayout(`${width}x${height}`)}>
            <View>
              <Text style={styles.wordmark}>{brand}</Text>
              <Text style={styles.tagline}>{tagline.join(' ')}</Text>
            </View>
            <Text style={styles.title}>{shared.title}</Text>
            {cardPhoto && (
              <Image
                key={cardPhoto}
                source={{ uri: cardPhoto }}
                accessibilityLabel="Foto del ramo del catálogo"
                resizeMode="cover"
                style={styles.photo}
                onLoad={() => setPhotoLoad({ uri: cardPhoto, failed: false })}
                onError={() => setPhotoLoad({ uri: cardPhoto, failed: true })}
              />
            )}
            {shared.description ? <Text style={styles.description}>{shared.description}</Text> : null}
            <View style={styles.total}>
              <View style={styles.amountLabel}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={type.small}>{`Válida hasta el ${shared.validity}`}</Text>
              </View>
              <View style={styles.priceGroup}>
                {shared.promo && (
                  <Text
                    style={styles.regularPrice}
                    accessibilityLabel={`Precio anterior ${shared.promo.regularPrice}`}
                  >
                    {shared.promo.regularPrice}
                  </Text>
                )}
                <Text style={type.bigPrice}>{shared.finalPrice}</Text>
              </View>
            </View>
            {shared.promo && <Text style={styles.promoLabel}>{shared.promo.label}</Text>}
            <Text style={styles.description}>{`Anticipo para reservar: ${shared.deposit}`}</Text>
          </View>
        ) : (
          <Card><Title size="title">{title}</Title></Card>
        )}
        {shared && <Notice tone="ok">No incluye tus costos ni tus precios de referencia.</Notice>}
        {feedback && <Notice animated tone={feedback.tone}>{feedback.message}</Notice>}
        {api.message !== '' && <Notice animated tone="error">{api.message}</Notice>}
        {expired && <Notice tone="warn">Ya venció. Haz otra versión para enviarla con una nueva vigencia.</Notice>}
        {(shareable || draft) && (
          <View style={styles.actions}>
            {shareable && (
              <>
                <Button label="Compartir" variant={shared?.promo ? 'secondary' : 'primary'}
                  style={shared?.promo && { borderColor: color.ink }} onPress={() => share()} disabled={busy || !prepared} />
                {prepared && 'problem' in prepared && <Body muted>{prepared.problem}</Body>}
                {draft && <Button label="Ya la envié" variant="quiet" onPress={() => share(true)} disabled={busy} />}
              </>
            )}
            {draft && (copyName === null ? (
              <Tap ref={copyAction} style={styles.copyAction} disabled={busy} onPress={() => setCopyName(current.title)}>
                <Text style={styles.copyActionText}>Guardar como ramo nuevo</Text>
              </Tap>
            ) : (
              <>
                <View style={styles.copyNameRow}>
                  <TextInput autoFocus selectTextOnFocus accessibilityLabel="Nombre del ramo nuevo" value={copyName} onChangeText={setCopyName}
                    style={[styles.copyInput, copyFocused && styles.copyInputFocused, Platform.OS === 'web' && webWriteStyle]} editable={!busy}
                    onFocus={() => setCopyFocused(true)} onBlur={() => setCopyFocused(false)}
                    onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Escape' && !writing.current) closeCopy(); }}
                    onAccessibilityEscape={() => { if (!writing.current) closeCopy(); }} />
                  <Icon name="pencil" size={14} />
                </View>
                <Row>
                  <Button variant="quiet" label="Guardar" disabled={busy || !copyName.trim()} onPress={() => perform(async () => {
                    const result = await api.change((deps) => saveQuoteAsModel(deps, current, copyName.trim(), description ?? ''));
                    if (result) {
                      closeCopy();
                      setFeedback({ tone: 'ok', message: 'El ramo nuevo ya está en tu catálogo.' });
                    }
                  })} />
                  <Button variant="quiet" label="Cancelar" disabled={busy} onPress={closeCopy} />
                </Row>
              </>
            ))}
          </View>
        )}
        {conversion?.recovered && <Notice tone="info">Esta cotización ya tiene un pedido. Usa el folio que quedó en la cuenta.</Notice>}
        {conversion && (linkedOrder ? (
          <Button label={`Ver pedido ${linkedOrder.folio}`} onPress={() => onOrder(linkedOrder.id)} />
        ) : conversion.blocked ? (
          <Notice tone="warn">Revisa el aviso de este pedido. Si necesitas otro, haz una nueva versión de la cotización.</Notice>
        ) : api.ordersEnabled ? <Button label="Convertir en pedido" onPress={() => onConvert(current.id)} disabled={busy} />
          : <Notice>{ORDERS_PAUSED}</Notice>)}
        {!draft && <Button label="Hacer otra versión" variant={expired ? 'primary' : 'quiet'} onPress={copyForEditing} disabled={busy} />}
        {waiting && confirming === null && (
          <View style={styles.actions}>
            <Button label={closeQuoteActions.aceptada.label} icon="check" onPress={() => setClosing('aceptada')} disabled={busy} />
            <Button label={closeQuoteActions.rechazada.label} variant="secondary" onPress={() => setClosing('rechazada')} disabled={busy} />
            <Button label="Otras opciones" icon="mas" variant="quiet" onPress={() => setMore((open) => !open)} disabled={busy} />
            {more && <Button label={closeQuoteActions.cancelada.label} variant="danger" onPress={() => setClosing('cancelada')} disabled={busy} />}
          </View>
        )}
        {confirming && (
          <Card>
            <Body>{closeQuoteActions[confirming].question}</Body>
            <Row>
              <Button label={closeQuoteActions[confirming].confirm} variant={confirming === 'cancelada' ? 'danger' : 'primary'} disabled={busy}
                onPress={() => perform(async () => { await changeStatus(confirming); })} />
              <Button label="No, volver" variant="quiet" disabled={busy} onPress={() => setClosing(null)} />
            </Row>
          </Card>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  intro: { gap: space.sm },
  card: { backgroundColor: color.paper, borderColor: color.line, borderWidth: 1, borderRadius: radius.xl, padding: space.lg, gap: space.md },
  wordmark: { ...type.heading, letterSpacing: 3, textAlign: 'center' },
  tagline: { ...type.small, fontFamily: fontAssets.serifItalic, color: color.blue, textAlign: 'center' },
  title: { ...type.title, textAlign: 'center' },
  photo: { width: '100%', height: 160, borderRadius: radius.md },
  description: { ...type.body, textAlign: 'center' },
  total: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.md, backgroundColor: color.softGold, borderRadius: radius.md, padding: space.md },
  priceGroup: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' },
  regularPrice: { fontFamily: fontAssets.serif, fontSize: 18, color: color.muted, textDecorationLine: 'line-through' },
  promoLabel: { ...type.small, color: color.goldText, textAlign: 'center' },
  amountLabel: { flexGrow: 1, flexShrink: 1, flexBasis: 140 },
  totalLabel: { ...type.label, color: color.goldText },
  actions: { gap: space.sm },
  copyAction: { minHeight: TARGET, justifyContent: 'center', alignItems: 'center' },
  copyActionText: { ...type.button, color: color.blue },
  copyNameRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  copyInput: { ...type.heading, flex: 1, minHeight: TARGET, padding: 0, borderBottomWidth: 1, borderBottomColor: color.clientEditable },
  copyInputFocused: { borderBottomWidth: 2, borderBottomColor: color.blue },
});
