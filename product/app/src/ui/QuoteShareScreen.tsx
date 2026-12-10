import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { Image, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { activeQuotePromo, DEFAULT_QUOTE_VALID_DAYS, isExpired, validUntilFor, type QuoteStatus } from '../../../shared/src/domain/quote';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { quoteOrder } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import { prepareQuoteImage, shareQuoteText } from '../platform/share';
import { shareFeedback, type PreparedQuoteImage, type ShareProblem } from '../platform/share-result';
import { canShareQuote, closeQuoteActions, confirmQuoteStatus, type ClosingStatus } from '../quote/actions';
import { useQuoteClock } from '../quote/useQuoteClock';
import { anotherVersion, saveQuoteAsModel, transitionQuote, type QuoteRecord } from '../quote/repository';
import { buildQuoteText, buildSharedQuote, cardPhotoKey, type SharedQuote } from '../quote/share';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, Notice, Row, Screen, scalableSize, Tap, Title, useBack } from './kit';
import { Icon } from './art';
import { webWriteStyle } from './OrderKit';
import { cappedSize, LARGE_TEXT, ONE_LINE_MAX_SCALE, useTextScale } from './textScale';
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

const STATUS_TITLES: Record<QuoteStatus | 'vencida', string> = {
  borrador: 'Lista para enviar',
  enviada: 'Cotización enviada',
  vencida: 'Cotización vencida',
  aceptada: 'Cotización aceptada',
  rechazada: 'Cotización rechazada',
  cancelada: 'Cotización cancelada',
};

const CLOSING_OPTIONS: readonly ClosingStatus[] = ['aceptada', 'rechazada', 'cancelada'];
type Feedback = { tone: 'info' | 'ok' | 'error'; message: string };
const DEFAULT_DEPOSIT = SEED_SETTINGS.depositPercent as number;

export function QuoteShareScreen({ api, quote, description, photoKey, backLabel, onBack, onUpdated, onVersion, onConvert, onOrder }: Props) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [copyName, setCopyName] = useState<string | null>(null);
  const [copyFocused, setCopyFocused] = useState(false);
  const copyAction = useRef<View>(null);
  const restoreCopyFocus = useRef(false);
  const [closing, setClosing] = useState<ClosingStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const closeRefs = useRef(new Map<ClosingStatus, View>()).current;
  const lastClosingTrigger = useRef<ClosingStatus | null>(null);
  const restoreClosingFocus = useRef<ClosingStatus | null>(null);
  const restoreFallbackFocus = useRef(false);
  const backControlRef = useRef<View>(null);
  const confirmButtonRef = useRef<View>(null);

  const closeCopy = () => {
    restoreCopyFocus.current = true;
    setCopyName(null);
    setCopyFocused(false);
  };

  useLayoutEffect(() => {
    if (copyName === null && restoreCopyFocus.current && !busy) {
      restoreCopyFocus.current = false;
      copyAction.current?.focus();
    }
  }, [copyName, busy]);

  useLayoutEffect(() => {
    if (closing !== null) {
      confirmButtonRef.current?.focus();
      return;
    }
    const target = restoreClosingFocus.current;
    if (target && !busy) {
      restoreClosingFocus.current = null;
      closeRefs.get(target)?.focus();
    }
  }, [closing, busy, closeRefs]);

  useLayoutEffect(() => {
    if (restoreFallbackFocus.current && copyName === null && closing === null && !busy) {
      restoreFallbackFocus.current = false;
      backControlRef.current?.focus();
    }
  }, [copyName, closing, busy]);

  const writing = useRef(false);
  const card = useRef<View>(null);
  const [cardLayout, setCardLayout] = useState('');
  const [image, setImage] = useState<{ content: SharedQuote; layout: string; photo: string | null; result: PreparedQuoteImage | ShareProblem } | null>(null);
  const current = api.quoteData?.quotes.find((item) => item.id === quote.id) ?? quote;
  const activePhotoKey = cardPhotoKey(current, photoKey);
  const { uri: photoUri, pending: photoPending } = useImageSource(api, activePhotoKey);
  // A photo still downloading from the other phone must not block the image for long (review 2, Minor 3).
  const [photoGaveUpKey, setPhotoGaveUpKey] = useState<string | null>(null);
  useEffect(() => {
    if (!photoPending || !activePhotoKey) return undefined;
    const key = activePhotoKey;
    const timer = setTimeout(() => setPhotoGaveUpKey(key), 4000);
    return () => clearTimeout(timer);
  }, [activePhotoKey, photoPending]);
  const photoGaveUp = activePhotoKey !== null && photoGaveUpKey === activePhotoKey;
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
  const now = useQuoteClock(draft || waiting);
  // With 150 % text or more, the total stacks «Total», the price and the validity, so no word breaks (#190).
  const stackedTotal = useTextScale() >= LARGE_TEXT;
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
  const imageProblem = Boolean(shareable && prepared && 'problem' in prepared);
  const [brand, ...tagline] = shared?.shopName.split(' ') ?? [];

  useEffect(() => {
    let closedConcurrently = false;
    if (!draft && copyName !== null) {
      restoreCopyFocus.current = false;
      setCopyName(null);
      setCopyFocused(false);
      closedConcurrently = true;
    }
    if (!waiting && closing !== null) {
      restoreClosingFocus.current = null;
      setClosing(null);
      closedConcurrently = true;
    }
    if (closedConcurrently) {
      restoreFallbackFocus.current = true;
    }
  }, [draft, waiting, copyName, closing]);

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
    if (writing.current) return;
    if (copyName !== null) {
      closeCopy();
      return;
    }
    onBack();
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
        if (JSON.stringify(next) !== JSON.stringify(shared)
          || (candidate.sharePhotoKey ?? null) !== (cardPhotoKey(current, photoKey) ?? null)) {
          throw new Error('La tarjeta cambió. Revísala antes de compartir.');
        }
      } : undefined,
    }));
    if (updated) {
      onUpdated(updated);
      if (status === 'enviada' || status === 'aceptada') successHaptic();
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
      if (draft) playSound('firma');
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
    // The pluck waits for the share sheet to close: opening it pauses the app and would cut the sound (#116 review C2).
    if (draft && (result === 'shared' || result === 'cancelled')) playSound('firma');
    if (message) setFeedback({ tone: typeof result === 'object' ? 'error' : 'ok', message });
    else if (result === 'shared' && draft) setFeedback({ tone: 'ok', message: 'La cotización quedó marcada como enviada.' });
    else if (result === 'cancelled' && draft) setFeedback({ tone: 'info', message: 'La cotización quedó marcada como enviada. Puedes compartirla de nuevo.' });
  });

  const copyForEditing = () => perform(async () => {
    const version = await api.change((deps) => anotherVersion(deps, current));
    if (version) onVersion(version);
  });

  const displayTitle = STATUS_TITLES[waiting && expired ? 'vencida' : current.status];
  const primaryAction = shareable ? (
    <Button
      variant="secondary"
      style={styles.outlinePrimary}
      label={imageProblem ? 'Compartir texto' : 'Compartir'}
      onPress={() => share()}
      disabled={busy || !prepared}
    />
  ) : conversion ? (
    linkedOrder ? (
      <Button
        variant="secondary"
        style={styles.outlinePrimary}
        label={`Ver pedido ${linkedOrder.folio}`}
        onPress={() => onOrder(linkedOrder.id)}
        disabled={busy}
      />
    ) : conversion.blocked ? (
      <Notice tone="info">Revisa el aviso de este pedido. Si necesitas otro, haz una nueva versión de la cotización.</Notice>
    ) : api.ordersEnabled ? (
      <Button
        variant="secondary"
        style={styles.outlinePrimary}
        label="Convertir en pedido"
        onPress={() => onConvert(current.id)}
        disabled={busy}
      />
    ) : (
      <Notice>{ORDERS_PAUSED}</Notice>
    )
  ) : waiting && expired ? (
    <Button
      variant="secondary"
      style={styles.outlinePrimary}
      label="Hacer otra versión"
      onPress={copyForEditing}
      disabled={busy}
    />
  ) : null;

  const secondaryRows: Array<{ key: string; node: React.ReactNode }> = [];
  if (draft) {
    secondaryRows.push({
      key: 'sent',
      node: (
        <Tap wide instant style={styles.actionRow} disabled={busy} accessibilityLabel="Ya la envié" onPress={() => share(true)}>
          <Text style={styles.actionRowText}>Ya la envié</Text>
        </Tap>
      ),
    });
    if (copyName === null) {
      secondaryRows.push({
        key: 'save-model',
        node: (
          <Tap ref={copyAction} wide instant style={styles.actionRow} disabled={busy} accessibilityLabel="Guardar como ramo nuevo"
            onPress={() => setCopyName(current.title)}>
            <Text style={styles.actionRowText}>Guardar como ramo nuevo</Text>
          </Tap>
        ),
      });
    } else {
      secondaryRows.push({
        key: 'save-model-inline',
        node: (
          <View style={styles.inlinePanel}>
            <View style={styles.copyNameRow}>
              <TextInput
                autoFocus
                selectTextOnFocus
                accessibilityLabel="Nombre del ramo nuevo"
                value={copyName}
                onChangeText={setCopyName}
                style={[styles.copyInput, copyFocused && styles.copyInputFocused, Platform.OS === 'web' && webWriteStyle]}
                editable={!busy}
                onFocus={() => setCopyFocused(true)}
                onBlur={() => setCopyFocused(false)}
                onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Escape' && !writing.current) closeCopy(); }}
                onAccessibilityEscape={() => { if (!writing.current) closeCopy(); }}
              />
              <Icon name="pencil" size={14} />
            </View>
            <Row style={styles.inlineButtons}>
              <Tap instant style={styles.inlineBtn} disabled={busy || !copyName.trim()} accessibilityLabel="Guardar"
                onKeyDown={(event) => { if (event.key === 'Escape' && !writing.current) closeCopy(); }}
                onPress={() => perform(async () => {
                  const result = await api.change((deps) => saveQuoteAsModel(deps, current, copyName.trim(), description ?? ''));
                  if (result) {
                    closeCopy();
                    setFeedback({ tone: 'ok', message: 'El ramo nuevo ya está en tu catálogo.' });
                  }
                })}>
                <Text style={styles.inlineBtnPrimary}>Guardar</Text>
              </Tap>
              <Tap instant style={styles.inlineBtn} disabled={busy} accessibilityLabel="Cancelar"
                onKeyDown={(event) => { if (event.key === 'Escape' && !writing.current) closeCopy(); }}
                onPress={closeCopy}>
                <Text style={styles.inlineBtnMuted}>Cancelar</Text>
              </Tap>
            </Row>
          </View>
        ),
      });
    }
  } else if (!expired) {
    secondaryRows.push({
      key: 'another-version',
      node: (
        <Tap wide instant style={styles.actionRow} disabled={busy} accessibilityLabel="Hacer otra versión" onPress={copyForEditing}>
          <Text style={styles.actionRowText}>Hacer otra versión</Text>
        </Tap>
      ),
    });
  }

  if (waiting && confirming === null) {
    for (const status of CLOSING_OPTIONS) {
      secondaryRows.push({
        key: `close-${status}`,
        node: (
          <Tap
            ref={(node) => { if (node) closeRefs.set(status, node); else closeRefs.delete(status); }}
            wide
            instant
            style={styles.actionRow}
            disabled={busy}
            accessibilityLabel={closeQuoteActions[status].label}
            onPress={() => {
              lastClosingTrigger.current = status;
              setClosing(status);
            }}
          >
            <Text style={[styles.actionRowText, status === 'cancelada' && styles.actionRowDanger]}>
              {closeQuoteActions[status].label}
            </Text>
          </Tap>
        ),
      });
    }
  } else if (waiting && confirming) {
    secondaryRows.push({
      key: `confirm-${confirming}`,
      node: (
        <View style={styles.inlinePanel}>
          <Body>{closeQuoteActions[confirming].question}</Body>
          <Row style={styles.inlineButtons}>
            <Tap
              ref={confirmButtonRef}
              instant
              style={styles.inlineBtn}
              disabled={busy}
              accessibilityLabel={closeQuoteActions[confirming].confirm}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !writing.current) {
                  restoreClosingFocus.current = confirming;
                  setClosing(null);
                }
              }}
              onPress={() => perform(async () => { await changeStatus(confirming); })}
            >
              <Text style={[styles.inlineBtnStrong, confirming === 'cancelada' && styles.actionRowDanger]}>
                {closeQuoteActions[confirming].confirm}
              </Text>
            </Tap>
            <Tap
              instant
              style={styles.inlineBtn}
              disabled={busy}
              accessibilityLabel="No, volver"
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !writing.current) {
                  restoreClosingFocus.current = confirming;
                  setClosing(null);
                }
              }}
              onPress={() => {
                restoreClosingFocus.current = confirming;
                setClosing(null);
              }}
            >
              <Text style={styles.inlineBtnMuted}>No, volver</Text>
            </Tap>
          </Row>
        </View>
      ),
    });
  }

  return (
    <View style={styles.root}>
      <BackBar controlRef={backControlRef} label={backLabel} onPress={back} />
      <Screen>
        <View style={styles.intro}>
          <Title>{displayTitle}</Title>
          {client ? <Body muted>{`Para ${client.name}`}</Body> : null}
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
            <View style={[styles.total, stackedTotal && styles.totalStacked]}>
              <View style={[styles.amountLabel, stackedTotal && styles.amountLabelStacked]}>
                <Text style={styles.totalLabel}>Total</Text>
                {!stackedTotal && <Text style={styles.validity}>{`Válida hasta el ${shared.validity}`}</Text>}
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
                <Text maxFontSizeMultiplier={ONE_LINE_MAX_SCALE} style={styles.finalPrice}>{shared.finalPrice}</Text>
              </View>
              {stackedTotal && <Text style={styles.validity}>{`Válida hasta el ${shared.validity}`}</Text>}
            </View>
            {shared.promo && <Text style={styles.promoLabel}>{shared.promo.label}</Text>}
            {shared.deposit !== '' && <Text style={styles.description}>{`Anticipo para reservar: ${shared.deposit}`}</Text>}
          </View>
        ) : (
          <View style={styles.card}><Title size="title">{title}</Title></View>
        )}
        {primaryAction}
        {imageProblem && (
          <Text accessibilityLiveRegion="polite" style={styles.prepError}>No pude preparar la imagen.</Text>
        )}
        {feedback && <Notice animated tone={feedback.tone}>{feedback.message}</Notice>}
        {api.message !== '' && <Notice animated tone="error">{api.message}</Notice>}
        {secondaryRows.length > 0 && (
          <View style={styles.actionList}>
            {secondaryRows.map(({ key, node }, index) => (
              <View key={key} style={index > 0 ? styles.actionDivider : undefined}>{node}</View>
            ))}
          </View>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.cream },
  intro: { gap: space.xs },
  card: { backgroundColor: color.paper, borderColor: color.line, borderWidth: 1, borderRadius: radius.xl, padding: space.lg, gap: space.md },
  wordmark: { ...type.heading, letterSpacing: 3, textAlign: 'center' },
  tagline: { ...type.small, fontFamily: fontAssets.serifItalic, color: color.blue, textAlign: 'center' },
  title: { ...type.title, textAlign: 'center' },
  photo: { width: '100%', height: 160, borderRadius: radius.md },
  description: { ...type.body, textAlign: 'center' },
  total: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.md, backgroundColor: color.softGold, borderRadius: radius.md, padding: space.md },
  priceGroup: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm, flexWrap: 'wrap' },
  totalStacked: { flexDirection: 'column', alignItems: 'flex-start', gap: space.xs },
  amountLabelStacked: { flexGrow: 0, flexBasis: 'auto' },
  // The price grows at most to 1.2× so a five-digit total stays on one line inside the gold total at 320 px (#190).
  finalPrice: { ...type.bigPrice, fontSize: cappedSize(type.bigPrice.fontSize, ONE_LINE_MAX_SCALE), lineHeight: cappedSize(type.bigPrice.lineHeight, ONE_LINE_MAX_SCALE) },
  regularPrice: { fontFamily: fontAssets.serif, fontSize: scalableSize(18), color: color.muted, textDecorationLine: 'line-through' },
  validity: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight) },
  promoLabel: { ...type.small, color: color.goldText, textAlign: 'center' },
  amountLabel: { flexGrow: 1, flexShrink: 1, flexBasis: 140 },
  totalLabel: { ...type.small, fontSize: scalableSize(type.small.fontSize), lineHeight: scalableSize(type.small.lineHeight), color: color.goldText },
  prepError: { ...type.small, color: color.danger },
  outlinePrimary: { minHeight: TARGET, borderRadius: radius.lg, borderWidth: 1.5, borderColor: color.ink, backgroundColor: 'transparent' },
  actionList: { width: '100%' },
  actionDivider: { borderTopWidth: 1, borderTopColor: color.line },
  actionRow: { minHeight: TARGET, justifyContent: 'center', width: '100%' },
  actionRowText: { ...type.button, color: color.blue },
  actionRowDanger: { color: color.danger },
  inlinePanel: { paddingTop: space.sm, paddingBottom: space.xs, gap: space.xs },
  copyNameRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  copyInput: { ...type.heading, flex: 1, minHeight: TARGET, padding: 0, borderBottomWidth: 1, borderBottomColor: color.clientEditable },
  copyInputFocused: { borderBottomWidth: 2, borderBottomColor: color.blue },
  inlineButtons: { columnGap: space.lg + space.sm, rowGap: 0 },
  inlineBtn: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center' },
  inlineBtnPrimary: { ...type.button, color: color.blue },
  inlineBtnStrong: { ...type.button, color: color.ink },
  inlineBtnMuted: { ...type.strong, color: color.muted },
});
