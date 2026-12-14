import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { AppState, Image, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { activeQuotePromo, DEFAULT_QUOTE_VALID_DAYS, isExpired, localDate, validUntilFor, type QuoteStatus } from '../../../shared/src/domain/quote';
import { NOTE_MAX } from '../../../shared/src/domain/dictionary';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { formatShopDate, keepTogether } from '../catalog/format';
import { quoteOrder } from '../order/repository';
import { successHaptic } from '../platform/haptics';
import { playSound } from '../platform/sounds';
import { onShareSheetOpen, prepareQuoteImage, shareQuoteText } from '../platform/share';
import { shareFeedback, type PreparedQuoteImage, type ShareProblem } from '../platform/share-result';
import { cancelQuoteAction, canShareQuote, quoteAnswers, sentAfterAllAction, STEP_SETTLE_MS, type QuoteAnswer } from '../quote/actions';
import { sendDraft } from '../quote/send';
import { useQuoteClock } from '../quote/useQuoteClock';
import { anotherVersion, draftPricesChanged, draftStaleLines, saveQuoteAsModel, transitionQuote, type QuoteRecord } from '../quote/repository';
import { buildQuoteText, buildSharedQuote, cardPhotoKey, type SharedQuote } from '../quote/share';
import type { SessionApi } from '../shell/useSession';
import { BackBar, Body, Button, ConfirmWindow, Notice, Row, Screen, scalableSize, Tap, TextAction, Title, useBack } from './kit';
import { Icon } from './art';
import { webWriteStyle } from './OrderKit';
import { cappedSize, LARGE_TEXT, ONE_LINE_MAX_SCALE, useTextScale } from './textScale';
import { color, fontAssets, radius, space, TARGET, type } from './theme';
import { quoteStaleNotice } from './pricingPreview';
import { useImageSource } from './useImage';

interface Props {
  api: SessionApi;
  quote: QuoteRecord;
  description?: string | null;
  /** «Ramo especial» (#49): the list of flowers on the card can be changed before sending. */
  onChangeDescription?: (text: string) => void;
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
  enviada: 'Por responder',
  vencida: 'Vencida',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
};

type Feedback = { tone: 'info' | 'ok' | 'error'; message: string };
// No text here says that the message went out: the phone cannot know it (P-06).
const SENT_NOTE = 'Quedó por responder.';
const DEFAULT_DEPOSIT = SEED_SETTINGS.depositPercent as number;

/** «aceptó hoy», «contestó el 6 de diciembre». */
function onDay(instant: string | null, now: Date): string {
  if (!instant) return '';
  return localDate(new Date(instant)) === localDate(now) ? ' hoy' : ` el ${formatShopDate(new Date(instant), now)}`;
}

export function QuoteShareScreen({ api, quote, description, onChangeDescription, photoKey, backLabel, onBack, onUpdated, onVersion, onConvert, onOrder }: Props) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [copyName, setCopyName] = useState<string | null>(null);
  // The list of flowers being changed, while its box is open (#49).
  const [listText, setListText] = useState<string | null>(null);
  const listAction = useRef<View>(null);
  const restoreListFocus = useRef(false);
  const [copyFocused, setCopyFocused] = useState(false);
  const copyAction = useRef<View>(null);
  const restoreCopyFocus = useRef(false);
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);
  // Right after sending, «No la mandé» sits under the button. Later it is a quiet row, for as long as nobody answered (P-06).
  const [sentNote, setSentNote] = useState<{ text: string; undo: boolean } | null>(null);
  // After «No la mandé», its opposite takes its place under the finger: in this visit it asks first, and it only undoes that
  // correction, so a mistake does not change the date, the validity, the deposit or the photo that the client has (P-06).
  const [unsent, setUnsent] = useState<QuoteRecord | null>(null);
  const [askingSent, setAskingSent] = useState(false);
  const askSentButton = useRef<View>(null);
  const sentAction = useRef<View>(null);
  const restoreSentFocus = useRef(false);
  // The model cannot go back from an answer, so it waits here, with «Deshacer», until the florist moves on (P-06).
  const [answer, setAnswer] = useState<QuoteAnswer | null>(null);
  const answerToWrite = useRef<QuoteAnswer | null>(null);
  const cancelAction = useRef<View>(null);
  const restoreCancelFocus = useRef(false);
  // P-37 (AG-370): while it waits, the card shows one way out, «No le interesó»; «No la mandé» and «Cancelar cotización» live in ⋮.
  const [menuOpen, setMenuOpen] = useState(false);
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
    if (listText === null && restoreListFocus.current) {
      restoreListFocus.current = false;
      listAction.current?.focus();
    }
  }, [listText]);

  const closeList = () => {
    restoreListFocus.current = true;
    setListText(null);
  };

  useLayoutEffect(() => {
    if (cancelling) {
      confirmButtonRef.current?.focus();
      return;
    }
    if (restoreCancelFocus.current && !busy) {
      restoreCancelFocus.current = false;
      cancelAction.current?.focus();
    }
  }, [cancelling, busy]);

  useLayoutEffect(() => {
    if (askingSent) askSentButton.current?.focus();
    else if (restoreSentFocus.current) {
      restoreSentFocus.current = false;
      sentAction.current?.focus();
    }
  }, [askingSent]);

  useLayoutEffect(() => {
    if (restoreFallbackFocus.current && copyName === null && !cancelling && !busy) {
      restoreFallbackFocus.current = false;
      backControlRef.current?.focus();
    }
  }, [copyName, cancelling, busy, answer]);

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
  const status: QuoteStatus = answer ?? current.status;
  const draft = status === 'borrador';
  const waiting = status === 'enviada';
  const conversion = current.status === 'aceptada'
    ? quoteOrder(current.id, api.orderData?.orders ?? [], api.conflicts, api.failed) : null;
  const linkedOrder = conversion?.order;
  const now = useQuoteClock(draft || waiting);
  // With 150 % text or more, the total stacks «Total», the price and the validity, so no word breaks (#190).
  const stackedTotal = useTextScale() >= LARGE_TEXT;
  const expired = waiting && isExpired(current, now);
  const validDays = api.quoteData?.validDays ?? DEFAULT_QUOTE_VALID_DAYS;
  const depositPercent = (draft ? api.quoteData?.depositPercent : current.shareDepositPercent) ?? DEFAULT_DEPOSIT;
  const sharedDescription = draft ? description : current.shareDescription;
  const validUntil = draft ? validUntilFor(now, validDays) : current.validUntil;
  const { title, finalPriceCents } = current;
  const promo = useMemo(() => activeQuotePromo({ references: current.references, finalPriceCents }), [current.references, finalPriceCents]);
  const shared = useMemo(() => finalPriceCents !== null && validUntil
    ? buildSharedQuote({ title, finalPriceCents, validUntil }, { description: sharedDescription, depositPercent, promo })
    : null, [title, finalPriceCents, validUntil, sharedDescription, depositPercent, promo]);
  // The editor shows this notice before «Ver la cotización para enviar». A quote that was waiting for an answer and is a draft again skipped
  // the editor, so with other prices today the next step is to look at them there and decide, not to send (P-06).
  const wasWaiting = useRef(false);
  if (waiting) wasWaiting.current = true;
  const { catalog } = api;
  const staleNotice = wasWaiting.current && catalog ? quoteStaleNotice(
    draftPricesChanged(current, catalog.factors, catalog.pricing.mode),
    draftStaleLines({ ...current, status: 'borrador' }, catalog.materials).length,
  ) : null;
  const toReview = draft && staleNotice !== null;
  // #262 (q1): without the catalog loaded nobody compared the prices. Sending stays possible, but the screen says so.
  const unchecked = wasWaiting.current && !catalog;
  const UNCHECKED_NOTICE = 'No pude revisar si cambiaron tus precios porque tu catálogo no ha cargado. Puedes enviarla igual.';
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
    if (!draft && askingSent) setAskingSent(false);
    if (!waiting && cancelling) {
      restoreCancelFocus.current = false;
      setCancelling(false);
      closedConcurrently = true;
    }
    if (closedConcurrently) {
      restoreFallbackFocus.current = true;
    }
  }, [draft, waiting, copyName, cancelling, askingSent]);

  // The partner changed this quote while an answer was waiting to be written: her change stands and the florist is told.
  useEffect(() => {
    if (answer === null || writing.current || current.status === 'enviada') return;
    const same = current.status === answer;
    answerToWrite.current = null;
    setAnswer(null);
    if (!same) setFeedback({ tone: 'info', message: 'Tu socia cambió esta cotización. Revísala.' });
  }, [answer, current.status]);

  const shownStatus = useRef(status);
  const changedAt = useRef(0);
  useLayoutEffect(() => {
    if (shownStatus.current === status) return;
    shownStatus.current = status;
    changedAt.current = Date.now();
  }, [status]);
  /** Where an action is replaced by the next one in the same place, the second tap of a double tap does nothing. */
  const step = (task: () => void) => () => {
    if (Date.now() - changedAt.current >= STEP_SETTLE_MS) task();
  };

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
    if (answer === null) onBack();
    else perform(async () => { if (await writeAnswer()) onBack(); });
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
  const changeStatus = async (status: QuoteStatus, { expected = current, at, restore }: { expected?: QuoteRecord; at?: string; restore?: QuoteRecord } = {}) => {
    const updated = await api.change((deps) => transitionQuote(deps, current.id, status, {
      expected,
      at,
      restore,
      // A «Ramo especial» has no bouquet: what is stored is the list the card showed (revisión nube #49, B1).
      description: sharedDescription,
      checkPreview: status === 'enviada' && shared && !restore ? (candidate) => {
        const { title, finalPriceCents, validUntil, references } = candidate;
        const candidatePromo = activeQuotePromo({ references, finalPriceCents });
        const next = finalPriceCents !== null && validUntil ? buildSharedQuote(
          { title, finalPriceCents, validUntil },
          { description: candidate.shareDescription, depositPercent: candidate.shareDepositPercent ?? DEFAULT_DEPOSIT, promo: candidatePromo },
        ) : null;
        if (JSON.stringify(next) !== JSON.stringify(shared)
          || (candidate.sharePhotoKey ?? null) !== (cardPhotoKey(current, photoKey) ?? null)) {
          throw new Error('Esta cotización cambió mientras la enviabas. Revísala y envíala otra vez.');
        }
      } : undefined,
    }));
    if (updated) {
      onUpdated(updated);
      setCancelling(false);
    }
    return updated;
  };

  const writeAnswer = async (): Promise<boolean> => {
    const pending = answerToWrite.current;
    if (!pending) return true;
    answerToWrite.current = null;
    const updated = await changeStatus(pending);
    setAnswer(null);
    return updated !== null;
  };

  const give = (next: QuoteAnswer) => {
    if (writing.current) return;
    setFeedback(null);
    setCancelling(false);
    api.setMessage('');
    answerToWrite.current = next;
    setAnswer(next);
    if (next === 'aceptada') successHaptic();
  };

  const undoAnswer = () => {
    if (writing.current) return;
    answerToWrite.current = null;
    restoreFallbackFocus.current = true;
    setAnswer(null);
  };

  // The answer is also written when the phone sends the app to the background, where Android may close it.
  const onBackground = useRef(() => {});
  onBackground.current = () => { if (answerToWrite.current) perform(async () => { await writeAnswer(); }); };
  const onLeave = useRef(() => {});
  const dataScope = useRef(api.session?.dataScope).current;
  onLeave.current = () => {
    const pending = answerToWrite.current;
    if (!pending) return;
    answerToWrite.current = null;
    void api.change((deps) => transitionQuote(deps, current.id, pending, { expected: current }), dataScope).catch(() => {});
  };
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'background') onBackground.current(); });
    return () => {
      subscription.remove();
      onLeave.current();
    };
  }, []);

  const markSent = (text: string, undo: boolean) => {
    setUnsent(null);
    setSentNote({ text, undo });
  };

  // No platform tells that the message went out, and Android does not even tell that its sheet was closed: every return
  // leaves the quote «Por responder», with «No la mandé» to correct it. The dates are those of the tap (P-06).
  const send = () => perform(async () => {
    if (!shareable || !shared || !prepared || !canShareQuote(current, new Date())) return;
    const text = buildQuoteText(shared);
    const share = () => 'share' in prepared ? prepared.share(text) : shareQuoteText(text);
    // Within seconds after midnight the card may still show yesterday's validity: the date that counts is the card's.
    const tapped = new Date();
    const at = (localDate(tapped) === localDate(now) ? tapped : now).toISOString();
    const { result, quote: written } = draft
      ? await sendDraft({
        share, onSheetOpen: onShareSheetOpen,
        write: () => changeStatus('enviada', { at }),
        undo: (sent) => changeStatus('borrador', { expected: sent }),
      })
      : { result: await share(), quote: null };
    const message = shareFeedback(result);
    if (written && (typeof result === 'object' || result === 'cancelled')) markSent(SENT_NOTE, true);
    if (typeof result === 'object') setFeedback({ tone: 'error', message });
    else if (result === 'cancelled') setFeedback({ tone: 'info', message: draft ? 'No se envió. Sigue lista.' : 'No se envió otra vez.' });
    else if (draft) {
      if (written) markSent(message || SENT_NOTE, true);
    }
    else if (message) setFeedback({ tone: 'ok', message });
  });

  const sentElsewhere = () => perform(async () => {
    const tapped = new Date();
    const at = (localDate(tapped) === localDate(now) ? tapped : now).toISOString();
    if (!shareable || !await changeStatus('enviada', { at })) return;
    // Only her word is an achievement: the return of the share sheet tells nothing, so it stays silent (#116, P-06).
    successHaptic();
    playSound('firma');
    // «No la mandé» waits in its row below, not here, where her finger just was.
    markSent(SENT_NOTE, false);
  });

  const sentAfterAll = () => perform(async () => {
    if (!unsent || !await changeStatus('enviada', { restore: unsent })) return;
    markSent(SENT_NOTE, false);
  });

  const unsend = () => perform(async () => {
    if (!await changeStatus('borrador')) return;
    restoreFallbackFocus.current = true;
    setSentNote(null);
    setUnsent(current);
    if (staleNotice === null && !unchecked) setFeedback({ tone: 'info', message: expired ? 'Quedó lista para enviar, con vigencia nueva.' : 'Quedó lista para enviar.' });
  });

  const copyForEditing = () => perform(async () => {
    if (!await writeAnswer()) return;
    const version = await api.change((deps) => anotherVersion(deps, current));
    if (version) onVersion(version);
  });

  const displayTitle = toReview ? 'Por revisar' : STATUS_TITLES[expired ? 'vencida' : status];
  // «desde hoy» or «del 6 de diciembre»: how long it has waited, without saying that the message went out.
  const happened = waiting ? (current.sentAt ? `${expired ? 'de' : 'desde'}${onDay(current.sentAt, now)}`.replace(/^de el /, 'del ') : '')
    : status === 'aceptada' ? `aceptó${onDay(answer ? now.toISOString() : current.acceptedAt, now)}`
      : status === 'rechazada' ? `contestó${onDay(answer ? now.toISOString() : current.closedAt, now)}`
        : `cancelada${onDay(current.closedAt, now)}`;
  const context = draft ? (client ? `Para ${client.name}` : '') : [client?.name, keepTogether(happened)].filter(Boolean).join(' · ');
  const nextStep = (label: string, onPress: () => void, disabled = busy) => (
    <Button variant="secondary" style={styles.outlinePrimary} label={label} onPress={step(onPress)} disabled={disabled} />
  );
  const convert = () => perform(async () => { if (await writeAnswer()) onConvert(current.id); });
  const primaryAction = draft ? (toReview ? nextStep('Ajustar la cotización', onBack) : shareable ? nextStep(imageProblem ? 'Enviar texto' : 'Enviar', send, busy || !prepared) : null)
    : waiting ? (expired ? nextStep('Hacer otra versión', copyForEditing) : nextStep(quoteAnswers.aceptada.label, () => give('aceptada')))
      : status !== 'aceptada' ? null
        : linkedOrder ? nextStep(`Ver pedido ${linkedOrder.folio}`, () => onOrder(linkedOrder.id))
          : conversion?.blocked ? (
            <Notice tone="info">Revisa el aviso de este pedido. Si necesitas otro, haz una nueva versión de la cotización.</Notice>
          ) : api.ordersEnabled ? nextStep('Apartar el pedido', convert) : <Notice>{ORDERS_PAUSED}</Notice>;

  // What was just done and its way back, next to the button that did it.
  const undo: { text: string; label?: string; onPress?: () => void } | null = answer ? { text: quoteAnswers[answer].done, label: 'Deshacer', onPress: undoAnswer }
    : waiting && !expired && sentNote !== null
      ? { text: sentNote.text, ...(sentNote.undo ? { label: 'No la mandé', onPress: step(unsend) } : {}) } : null;

  const closeCancel = () => {
    restoreCancelFocus.current = true;
    setCancelling(false);
  };

  const closeAskSent = () => {
    restoreSentFocus.current = true;
    setAskingSent(false);
  };

  const secondaryRows: Array<{ key: string; node: React.ReactNode }> = [];
  const addRow = (key: string, label: string, onPress: () => void, options: { ref?: React.Ref<View>; danger?: boolean; disabled?: boolean } = {}) => {
    secondaryRows.push({
      key,
      node: (
        <Tap ref={options.ref} wide instant style={styles.actionRow} disabled={busy || options.disabled} accessibilityLabel={label} onPress={onPress}>
          <Text style={[styles.actionRowText, options.danger && styles.actionRowDanger]}>{label}</Text>
        </Tap>
      ),
    });
  };
  const addQuestion = (key: string, words: { question: string; confirm: string; danger?: boolean }, ref: React.Ref<View>, onConfirm: () => void, onClose: () => void) => {
    const closeOnEscape = (event: { key: string }) => { if (event.key === 'Escape' && !writing.current) onClose(); };
    secondaryRows.push({
      key,
      node: (
        <View style={styles.inlinePanel}>
          <Body>{words.question}</Body>
          <Row style={styles.inlineButtons}>
            <Tap ref={ref} instant style={styles.inlineBtn} disabled={busy} accessibilityLabel={words.confirm}
              onKeyDown={closeOnEscape} onPress={onConfirm}>
              <Text style={[styles.inlineBtnStrong, words.danger && styles.actionRowDanger]}>{words.confirm}</Text>
            </Tap>
            <Tap instant style={styles.inlineBtn} disabled={busy} accessibilityLabel="No, volver"
              onKeyDown={closeOnEscape} onPress={onClose}>
              <Text style={styles.inlineBtnMuted}>No, volver</Text>
            </Tap>
          </Row>
        </View>
      ),
    });
  };
  if (draft && onChangeDescription) {
    if (listText === null) {
      addRow('card-list', 'Cambiar la lista de flores', () => setListText(description ?? ''), { ref: listAction });
    } else {
      const closeOnEscape = (event: { key: string }) => { if (event.key === 'Escape') closeList(); };
      secondaryRows.push({
        key: 'card-list-inline',
        node: (
          <View style={styles.inlinePanel}>
            <TextInput autoFocus multiline maxLength={NOTE_MAX} accessibilityLabel="Lista de flores de la tarjeta" value={listText}
              onChangeText={setListText} editable={!busy} onAccessibilityEscape={closeList}
              onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Escape') closeList(); }}
              style={[styles.listInput, Platform.OS === 'web' && webWriteStyle]} />
            <Row style={styles.inlineButtons}>
              <Tap instant style={styles.inlineBtn} disabled={busy} accessibilityLabel="Listo" onKeyDown={closeOnEscape}
                onPress={() => { onChangeDescription(listText.trim()); closeList(); }}>
                <Text style={styles.inlineBtnPrimary}>Listo</Text>
              </Tap>
              <Tap instant style={styles.inlineBtn} disabled={busy} accessibilityLabel="Cancelar" onKeyDown={closeOnEscape} onPress={closeList}>
                <Text style={styles.inlineBtnMuted}>Cancelar</Text>
              </Tap>
            </Row>
          </View>
        ),
      });
    }
  }
  if (draft) {
    if (shareable && askingSent) addQuestion('confirm-sent', sentAfterAllAction, askSentButton, sentAfterAll, closeAskSent);
    else if (shareable) addRow('sent', sentAfterAllAction.label, unsent ? step(() => setAskingSent(true)) : sentElsewhere, { ref: sentAction });
    if (copyName === null) {
      addRow('save-model', 'Guardar como ramo nuevo', () => setCopyName(current.title), { ref: copyAction });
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
  } else if (waiting) {
    if (expired) addRow('accepted', quoteAnswers.aceptada.label, () => give('aceptada'));
    addRow('rejected', quoteAnswers.rechazada.label, () => give('rechazada'));
    if (!expired) {
      if (shareable) addRow('again', imageProblem ? 'Enviar texto otra vez' : 'Enviar otra vez', send, { disabled: !prepared });
      addRow('another-version', 'Hacer otra versión', copyForEditing);
    }
    if (cancelling) {
      addQuestion('confirm-cancel', { ...cancelQuoteAction, danger: true }, confirmButtonRef, () => perform(async () => { await changeStatus('cancelada'); }), closeCancel);
    }
  } else {
    addRow('another-version', 'Hacer otra versión', copyForEditing);
  }

  return (
    <View style={styles.root}>
      <BackBar controlRef={backControlRef} label={backLabel} onPress={back} right={waiting ? (
        <Tap ref={cancelAction} instant disabled={busy} accessibilityLabel="Cancelar la cotización o regresarla a borrador" expanded={menuOpen || cancelling}
          onPress={() => { setCancelling(false); setMenuOpen(true); }} style={styles.menuTap}>
          <Icon name="menu" size={22} />
        </Tap>
      ) : undefined} />
      {waiting && (
        <ConfirmWindow open={menuOpen} anchor={() => cancelAction.current} label="Cancelar la cotización o regresarla a borrador" disabled={busy}
          raised={<View style={styles.menuTap}><Icon name="menu" size={22} /></View>}
          choices={[
            ...(undo?.label !== 'No la mandé' ? [{ label: 'No la mandé', onPress: step(unsend) }] : []),
            { label: cancelQuoteAction.label, danger: true, onPress: () => requestAnimationFrame(() => setCancelling(true)) },
          ]}
          onClose={() => { setMenuOpen(false); cancelAction.current?.focus(); }} />
      )}
      <Screen>
        <View style={styles.intro}>
          <Title>{displayTitle}</Title>
          {context ? <Body muted>{context}</Body> : null}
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
        {toReview && <Text accessibilityLiveRegion="polite" style={type.body}>{staleNotice}</Text>}
        {draft && unchecked && <Text accessibilityLiveRegion="polite" style={type.body}>{UNCHECKED_NOTICE}</Text>}
        {undo && (
          <View style={styles.undoLine}>
            <Text style={styles.undoText} accessibilityLiveRegion="polite">{undo.text}</Text>
            {undo.label && undo.onPress ? <TextAction label={undo.label} disabled={busy} onPress={undo.onPress} /> : null}
          </View>
        )}
        {draft && imageProblem && !toReview && (
          <Text accessibilityLiveRegion="polite" style={styles.prepError}>No pude preparar la imagen.</Text>
        )}
        {feedback && <Notice animated tone={feedback.tone}>{feedback.message}</Notice>}
        {api.message !== '' && <Notice animated tone="error">{api.message}</Notice>}
        {secondaryRows.length > 0 && (
          <View style={styles.actionList}>
            {secondaryRows.map(({ key, node }, index) => (
              <View key={key} style={index > 0 && secondaryRows.length > 3 ? styles.actionDivider : undefined}>{node}</View>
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
  undoLine: { minHeight: TARGET, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md },
  undoText: { ...type.body, flexShrink: 1 },
  actionList: { width: '100%' },
  actionDivider: { borderTopWidth: 1, borderTopColor: color.line },
  actionRow: { minHeight: TARGET, justifyContent: 'center', width: '100%' },
  menuTap: { minHeight: TARGET, minWidth: TARGET, alignItems: 'center', justifyContent: 'center' },
  actionRowText: { ...type.button, color: color.blue },
  actionRowDanger: { color: color.danger },
  inlinePanel: { paddingTop: space.sm, paddingBottom: space.xs, gap: space.xs },
  copyNameRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  copyInput: { ...type.heading, flex: 1, minHeight: TARGET, padding: 0, borderBottomWidth: 1, borderBottomColor: color.clientEditable },
  copyInputFocused: { borderBottomWidth: 2, borderBottomColor: color.blue },
  listInput: { ...type.body, minHeight: TARGET * 2, padding: space.xs, borderBottomWidth: 1, borderBottomColor: color.clientEditable, textAlignVertical: 'top' },
  inlineButtons: { columnGap: space.lg + space.sm, rowGap: 0 },
  inlineBtn: { minHeight: TARGET, minWidth: TARGET, justifyContent: 'center' },
  inlineBtnPrimary: { ...type.button, color: color.blue },
  inlineBtnStrong: { ...type.button, color: color.ink },
  inlineBtnMuted: { ...type.strong, color: color.muted },
});
