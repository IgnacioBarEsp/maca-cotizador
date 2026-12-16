// Tarjeta de cotización (lote 4, P-51, variante A de Fable) sobre el sistema base. La lógica de envío es la de P-06:
// compartir la deja «Por responder» porque el teléfono no sabe si el mensaje salió, y «Deshacer» o «No la mandé» lo
// corrigen. Lo que cambia es el dibujo: el documento en papel de Día, el pie estándar con el precio y el anticipo, y las
// acciones de la florista en «⋮» y en hojas (VEREDICTO-LOTES-3-4, P5 Tarjeta: A).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ORDERS_PAUSED } from '../../../shared/src/protocol/engine';
import { AppState, Image, ScrollView, StyleSheet, Text, View, type TextInput } from 'react-native';
import { Share2 } from 'lucide-react-native';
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
import { useBack } from './kit';
import { CardOptions, CardTopBar, QuoteDocument, type CardOption } from './quoteCardParts';
import { EDITOR_SCHEME } from './quoteScheme';
import { ActionFooter } from './system/ActionFooter';
import { SystemSheet } from './system/BottomSheet';
import { SystemButton, type ButtonProps } from './system/Button';
import { Paper } from './system/Paper';
import { ConfirmSheet } from './system/ConfirmSheet';
import { Notice } from './system/Notice';
import { SystemProvider, useSystem } from './system/SystemProvider';
import { SystemField } from './system/TextField';
import { TOAST_LIFE_MS, ToastProvider, toastCopyFits, useToast } from './system/Toast';
import { spacing } from './system/tokens';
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
  /** A la receta y el precio, o a elegir a la clienta que falta. */
  onAdjust: () => void;
  onClient: () => void;
  onUpdated: (quote: QuoteRecord) => void;
  onVersion: (quote: QuoteRecord) => void;
  onConvert: (id: string) => void;
  onOrder: (id: string) => void;
}

export const STATUS_TITLES: Record<QuoteStatus | 'vencida', string> = {
  borrador: 'Revisa y envía',
  enviada: 'Esperando respuesta',
  vencida: 'Vencida',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
};

// `onUndo`: el aviso que no cabe en el flotante conserva su «Deshacer» en la banda, el mismo tiempo (QA, m3 del #406).
type Feedback = { tone: 'pizarra' | 'terracota'; message: string; onUndo?: () => void };
type CardSheet = 'menu' | 'list' | 'copy' | 'sent' | 'cancel' | null;
// No text here says that the message went out: the phone cannot know it (P-06).
/** Lo que dice el aviso: si ella dijo que la mandó, se repite; al volver de compartir, la app no sabe si salió (P-06). */
export function sentNote(name: string | null | undefined, herWord: boolean): string {
  const first = name?.trim().split(/\s+/)[0];
  const said = herWord ? `Le mandaste la cotización a ${first}.` : `Queda esperando respuesta de ${first}.`;
  return first && toastCopyFits(said) ? said : herWord ? 'Mandaste la cotización.' : 'Queda esperando respuesta.';
}
const DEFAULT_DEPOSIT = SEED_SETTINGS.depositPercent as number;
const UNCHECKED_NOTICE = 'No pude revisar si cambiaron tus precios porque tu catálogo no ha cargado. Puedes enviarla igual.';
export const NOCHE_PREVIEW_NOTE = 'Vista previa de la imagen: siempre se exporta en papel claro.';

/** «aceptó hoy», «contestó el 6 de diciembre». */
function onDay(instant: string | null, now: Date): string {
  if (!instant) return '';
  return localDate(new Date(instant)) === localDate(now) ? ' hoy' : ` el ${formatShopDate(new Date(instant), now)}`;
}

/**
 * Lo que se hizo bien va al aviso flotante; si no cabe en él, a la banda. En los dos caminos conserva su «Deshacer»
 * (QA, m3 del #406: sin hoja de compartir, el aviso largo perdía la vuelta).
 */
export function routeNotice(text: string, onUndo?: () => void): { toast: { text: string; onUndo?: () => void } } | { band: Feedback } {
  return toastCopyFits(text) ? { toast: { text, onUndo } } : { band: { tone: 'pizarra', message: text, onUndo } };
}

/** «¿Cancelar esta cotización? Ya no podrás enviarla.» → la pregunta y su consecuencia, para la hoja. */
function splitQuestion(text: string): { question: string; consequence: string } {
  const at = text.indexOf('?');
  return at < 0 ? { question: text, consequence: '' } : { question: text.slice(0, at + 1), consequence: text.slice(at + 1).trim() };
}

/** P-51: la tarjeta con su tema (Día fijo hasta el lote 7) y su aviso con «Deshacer». */
export function QuoteShareScreen(props: Props) {
  return (
    <SystemProvider scheme={EDITOR_SCHEME}>
      <CardPage><QuoteCard {...props} /></CardPage>
    </SystemProvider>
  );
}

function CardPage({ children }: { children: React.ReactNode }) {
  return <Paper style={styles.page}><ToastProvider>{children}</ToastProvider></Paper>;
}

function QuoteCard({ api, quote, description, onChangeDescription, photoKey, backLabel, onBack, onAdjust, onClient, onUpdated, onVersion, onConvert, onOrder }: Props) {
  const { scheme, c, t } = useSystem();
  const toast = useToast();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [sheet, setSheet] = useState<CardSheet>(null);
  const [copyName, setCopyName] = useState('');
  // The list of flowers being changed, while its sheet is open (#49).
  const [listText, setListText] = useState('');
  const [busy, setBusy] = useState(false);
  // After «No la mandé», its opposite asks first, and it only undoes that correction, so a mistake does not change the
  // date, the validity, the deposit or the photo that the client has (P-06).
  const [unsent, setUnsent] = useState<QuoteRecord | null>(null);
  // The model cannot go back from an answer, so it waits here, with «Deshacer», until the florist moves on (P-06).
  const [answer, setAnswer] = useState<QuoteAnswer | null>(null);
  const answerToWrite = useRef<QuoteAnswer | null>(null);
  const backControlRef = useRef<View>(null);
  const menuRef = useRef<View>(null);
  const restoreFocus = useRef<'menu' | 'back' | null>(null);

  // En la web la hoja retiene el foco mientras sale y, al desmontarse, lo suelta en la página: el destino se pide otra
  // vez cuando ya se fue (`onClosed`), como el editor (QA R2 del #406, m2). Abrir otra hoja olvida el destino anterior.
  const afterSheet = useRef<'menu' | 'back' | null>(null);
  useLayoutEffect(() => {
    if (sheet !== null) { afterSheet.current = null; return; }
    if (busy || restoreFocus.current === null) return;
    afterSheet.current = restoreFocus.current;
    const target = restoreFocus.current === 'menu' ? menuRef.current : backControlRef.current;
    restoreFocus.current = null;
    target?.focus?.();
  }, [sheet, busy]);
  const copyField = useRef<TextInput>(null);
  const sheetNow = useRef(sheet);
  sheetNow.current = sheet;
  const sheetGone = () => {
    // De «⋮» a «Guardar como ramo nuevo»: al irse, la hoja del menú le quita el foco al campo en la web.
    if (sheetNow.current === 'copy') { copyField.current?.focus(); return; }
    const kind = afterSheet.current;
    afterSheet.current = null;
    if (kind) (kind === 'menu' ? menuRef.current : backControlRef.current)?.focus?.();
  };

  const writing = useRef(false);
  const card = useRef<View>(null);
  const [cardLayout, setCardLayout] = useState('');
  const [image, setImage] = useState<{ content: SharedQuote; layout: string; photo: string | null; client: string | null; result: PreparedQuoteImage | ShareProblem } | null>(null);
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
  const clientName = client?.name ?? null;
  const status: QuoteStatus = answer ?? current.status;
  const draft = status === 'borrador';
  const waiting = status === 'enviada';
  const conversion = current.status === 'aceptada'
    ? quoteOrder(current.id, api.orderData?.orders ?? [], api.conflicts, api.failed) : null;
  const linkedOrder = conversion?.order;
  const now = useQuoteClock(draft || waiting);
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
  // A quote that was waiting for an answer and is a draft again skipped the editor, so with other prices today the next
  // step is to look at them there and decide, not to send (P-06).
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
  const shareable = Boolean(current.clientId && shared && canShareQuote(current, now));
  const prepared = photoSettled && image && image.content === shared && image.layout === cardLayout && image.photo === cardPhoto
    && image.client === clientName ? image.result : null;
  const imageProblem = Boolean(shareable && prepared && 'problem' in prepared);

  // A sheet whose action no longer exists closes: the partner answered or cancelled this quote meanwhile.
  useEffect(() => {
    const gone = (sheet === 'list' || sheet === 'copy' || sheet === 'sent') ? !draft : sheet === 'cancel' ? !waiting : false;
    if (gone) {
      restoreFocus.current = 'back';
      setSheet(null);
    }
  }, [draft, waiting, sheet]);

  // The partner changed this quote while an answer was waiting to be written: her change stands and the florist is told.
  useEffect(() => {
    if (answer === null || writing.current || current.status === 'enviada') return;
    const same = current.status === answer;
    answerToWrite.current = null;
    setAnswer(null);
    if (!same) setFeedback({ tone: 'pizarra', message: 'Tu socia cambió esta cotización. Revísala.' });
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
      else setImage({ content: shared, layout: cardLayout, photo: cardPhoto, client: clientName, result });
    });
    return () => {
      disposed = true;
      capture?.release();
    };
  }, [shareable, shared, cardLayout, cardPhoto, clientName, photoSettled]);

  const back = () => {
    if (writing.current) return;
    if (sheet !== null) {
      closeSheet();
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
      setFeedback({ tone: 'terracota', message: 'No pudimos completar este cambio. Intenta de nuevo.' });
    }).finally(() => {
      writing.current = false;
      setBusy(false);
    });
  };

  const tell = (text: string, onUndo?: () => void) => {
    const route = routeNotice(text, onUndo);
    if ('toast' in route) toast.show(route.toast);
    else setFeedback(route.band);
  };
  // «Deshacer» de la banda dura lo mismo que el del aviso flotante; después queda solo el texto.
  const feedbackUndo = feedback?.onUndo;
  useEffect(() => {
    if (!feedbackUndo) return undefined;
    const timer = setTimeout(() => setFeedback((now) => (now?.onUndo === feedbackUndo ? { tone: now.tone, message: now.message } : now)), TOAST_LIFE_MS);
    return () => clearTimeout(timer);
  }, [feedbackUndo]);

  // Sharing as an image never touches `shareImage`: that field is the client's consent for her reference image (D-022).
  const changeStatus = async (next: QuoteStatus, { expected = current, at, restore }: { expected?: QuoteRecord; at?: string; restore?: QuoteRecord } = {}) => {
    const updated = await api.change((deps) => transitionQuote(deps, current.id, next, {
      expected,
      at,
      restore,
      // A «Ramo especial» has no bouquet: what is stored is the list the card showed (revisión nube #49, B1).
      description: sharedDescription,
      checkPreview: next === 'enviada' && shared && !restore ? (candidate) => {
        const { title: candidateTitle, finalPriceCents: candidatePrice, validUntil: candidateValid, references } = candidate;
        const candidatePromo = activeQuotePromo({ references, finalPriceCents: candidatePrice });
        const following = candidatePrice !== null && candidateValid ? buildSharedQuote(
          { title: candidateTitle, finalPriceCents: candidatePrice, validUntil: candidateValid },
          { description: candidate.shareDescription, depositPercent: candidate.shareDepositPercent ?? DEFAULT_DEPOSIT, promo: candidatePromo },
        ) : null;
        if (JSON.stringify(following) !== JSON.stringify(shared)
          || (candidate.sharePhotoKey ?? null) !== (cardPhotoKey(current, photoKey) ?? null)) {
          throw new Error('Esta cotización cambió mientras la enviabas. Revísala y envíala otra vez.');
        }
      } : undefined,
    }));
    if (updated) onUpdated(updated);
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

  const undoAnswer = () => {
    if (writing.current) return;
    answerToWrite.current = null;
    restoreFocus.current = 'back';
    setAnswer(null);
  };

  const give = (next: QuoteAnswer) => {
    if (writing.current) return;
    setFeedback(null);
    api.setMessage('');
    answerToWrite.current = next;
    setAnswer(next);
    if (next === 'aceptada') successHaptic();
    tell(quoteAnswers[next].done, () => latest.current.undoAnswer());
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

  /** El aviso de enviada; con «Deshacer» solo si lo marcó compartir, que no sabe si salió (P-06). */
  const markSent = (text: string, undo: boolean) => {
    setUnsent(null);
    tell(text, undo ? () => latest.current.unsend() : undefined);
  };

  // No platform tells that the message went out, and Android does not even tell that its sheet was closed: every return
  // leaves the quote «Por responder», with «Deshacer» and «No la mandé» to correct it. The dates are those of the tap (P-06).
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
    if (typeof result === 'object') {
      if (written) markSent(sentNote(clientName, false), true);
      setFeedback({ tone: 'terracota', message });
    } else if (result === 'cancelled') {
      if (written) markSent(sentNote(clientName, false), true);
      setFeedback({ tone: 'pizarra', message: draft ? 'No se envió. Sigue lista.' : 'No se envió otra vez.' });
    } else if (draft) {
      if (written) markSent(message || sentNote(clientName, false), true);
    } else if (message) tell(message);
  });

  const sentElsewhere = () => perform(async () => {
    const tapped = new Date();
    const at = (localDate(tapped) === localDate(now) ? tapped : now).toISOString();
    if (!shareable || !await changeStatus('enviada', { at })) return;
    // Only her word is an achievement: the return of the share sheet tells nothing, so it stays silent (#116, P-06).
    successHaptic();
    playSound('firma');
    markSent(sentNote(clientName, true), false);
  });

  const sentAfterAll = () => perform(async () => {
    if (!unsent || !await changeStatus('enviada', { restore: unsent })) return;
    markSent(sentNote(clientName, true), false);
  });

  const unsend = () => perform(async () => {
    if (!await changeStatus('borrador')) return;
    restoreFocus.current = 'back';
    setUnsent(current);
    if (staleNotice === null && !unchecked) tell(expired ? 'Quedó lista para enviar, con vigencia nueva.' : 'Quedó lista para enviar.');
  });

  // «Deshacer» del aviso llega cuando la pantalla ya cambió: llama a la versión de hoy, no a la del toque.
  const latest = useRef({ unsend, undoAnswer });
  latest.current = { unsend, undoAnswer };

  const copyForEditing = () => perform(async () => {
    if (!await writeAnswer()) return;
    const version = await api.change((deps) => anotherVersion(deps, current));
    if (version) onVersion(version);
  });

  const saveCopy = () => perform(async () => {
    const name = copyName.trim();
    if (!name) return;
    const result = await api.change((deps) => saveQuoteAsModel(deps, current, name, description ?? ''));
    if (result) {
      closeSheet();
      tell('El ramo nuevo ya está en tu catálogo.');
    }
  });

  /** Quita el «Deshacer» vivo del aviso flotante y de la banda, que ya no tiene a dónde volver. */
  const dropUndo = () => {
    toast.dismiss();
    setFeedback((now) => (now?.onUndo ? { tone: now.tone, message: now.message } : now));
  };
  const cancelQuote = async () => {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    try {
      const done = await changeStatus('cancelada');
      // Lo que se podía deshacer ya no existe: una cotización cancelada no vuelve a «Por responder» (QA R2 del #406, m6).
      if (done) dropUndo();
      return done;
    } catch {
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };

  const closeSheet = () => {
    restoreFocus.current = sheet === null ? null : 'menu';
    setSheet(null);
  };
  /** Una opción de «⋮»: la hoja se cierra y la acción ocurre, o se abre su propia hoja. */
  const choose = (task: () => void) => () => {
    restoreFocus.current = 'menu';
    setSheet(null);
    requestAnimationFrame(task);
  };
  const openSheet = (next: CardSheet) => () => { setSheet(next); };

  const displayTitle = toReview ? 'Por revisar'
    : waiting && !expired && clientName ? `Esperando respuesta de ${clientName.trim().split(/\s+/)[0]}` : STATUS_TITLES[expired ? 'vencida' : status];
  // «desde hoy» or «del 6 de diciembre»: how long it has waited, without saying that the message went out.
  const happened = waiting ? (current.sentAt ? `${expired ? 'de' : 'desde'}${onDay(current.sentAt, now)}`.replace(/^de el /, 'del ') : '')
    : status === 'aceptada' ? `aceptó${onDay(answer ? now.toISOString() : current.acceptedAt, now)}`
      : status === 'rechazada' ? `contestó${onDay(answer ? now.toISOString() : current.closedAt, now)}`
        : `cancelada${onDay(current.closedAt, now)}`;
  const context = draft ? '' : [clientName, keepTogether(happened)].filter(Boolean).join(' · ');
  const convert = () => perform(async () => { if (await writeAnswer()) onConvert(current.id); });

  // Tras «Ya aceptó» dice qué falta; el pie lleva ahí (prueba en frío de F3).
  const nextStep = status === 'aceptada' && !linkedOrder && !conversion?.blocked && api.ordersEnabled ? 'Falta elegir el día de entrega.' : null;

  const anotherVersionAction: ButtonProps = { label: 'Hacer otra versión', onPress: step(copyForEditing), disabled: busy };
  // El único botón lleno, en el pie (E5). Lo demás vive en «⋮».
  const footerAction: ButtonProps = draft
    ? (!toReview && shared && !current.clientId ? { label: 'Elegir clienta', onPress: onClient, disabled: busy }
      : toReview || !shareable ? { label: 'Ajustar la cotización', onPress: onAdjust, disabled: busy }
        : { label: imageProblem ? 'Enviar texto' : 'Enviar', icon: Share2, haptic: true, onPress: step(send), disabled: busy || !prepared })
    : waiting ? (expired ? anotherVersionAction : { label: quoteAnswers.aceptada.label, onPress: step(() => give('aceptada')), disabled: busy })
      : status !== 'aceptada' ? anotherVersionAction
        : linkedOrder ? { label: `Ver pedido ${linkedOrder.folio}`, onPress: step(() => onOrder(linkedOrder.id)), disabled: busy }
          : conversion?.blocked || !api.ordersEnabled ? anotherVersionAction
            : { label: 'Apartar pedido', onPress: step(convert), disabled: busy };
  const footerNotice = status === 'aceptada' && !linkedOrder
    ? (conversion?.blocked ? 'Revisa el aviso de este pedido. Si necesitas otro, haz una nueva versión de la cotización.'
      : !api.ordersEnabled ? ORDERS_PAUSED : null)
    : null;

  const options: CardOption[] = [];
  if (draft) {
    if (onChangeDescription) options.push({ key: 'card-list', label: 'Cambiar la lista de flores', onPress: choose(() => { setListText(description ?? ''); setSheet('list'); }) });
    if (shareable) {
      options.push({ key: 'sent', label: sentAfterAllAction.label, onPress: choose(unsent ? () => setSheet('sent') : sentElsewhere) });
    }
    if (!toReview) options.push({ key: 'client', label: 'Cambiar clienta o fotos', onPress: choose(onClient) });
    options.push({ key: 'save-model', label: 'Guardar como ramo nuevo', onPress: choose(() => { setCopyName(current.title); setSheet('copy'); }) });
  } else if (waiting) {
    if (expired) options.push({ key: 'accepted', label: quoteAnswers.aceptada.label, onPress: choose(() => give('aceptada')) });
    options.push({ key: 'rejected', label: quoteAnswers.rechazada.label, onPress: choose(() => give('rechazada')) });
    if (!expired) {
      if (shareable) options.push({ key: 'again', label: imageProblem ? 'Enviar texto otra vez' : 'Enviar otra vez', onPress: choose(send) });
      options.push({ key: 'another-version', label: 'Hacer otra versión', onPress: choose(copyForEditing) });
      options.push({ key: 'unsend', label: 'No la mandé', onPress: choose(step(unsend)) });
    }
    options.push({ key: 'cancel', label: cancelQuoteAction.label, onPress: choose(() => setSheet('cancel')) });
  } else if (footerAction !== anotherVersionAction) {
    options.push({ key: 'another-version', label: 'Hacer otra versión', onPress: choose(copyForEditing) });
  }

  const notices: Array<{ key: string; text: string; tone: Feedback['tone'] | 'ocre'; onUndo?: () => void }> = [];
  if (scheme === 'noche') notices.push({ key: 'papel', text: NOCHE_PREVIEW_NOTE, tone: 'pizarra' });
  if (toReview && staleNotice) notices.push({ key: 'revisar', text: staleNotice, tone: 'ocre' });
  if (draft && unchecked) notices.push({ key: 'sin-revisar', text: UNCHECKED_NOTICE, tone: 'pizarra' });
  if (draft && !current.clientId) notices.push({ key: 'sin-clienta', text: 'Para enviarla, elige a la clienta. Ya quedó guardada.', tone: 'ocre' });
  if (draft && imageProblem && !toReview) notices.push({ key: 'imagen', text: 'No pude preparar la imagen. Puedes enviar el texto.', tone: 'terracota' });
  if (footerNotice) notices.push({ key: 'pedido', text: footerNotice, tone: 'pizarra' });
  if (feedback) notices.push({ key: 'aviso', text: feedback.message, tone: feedback.tone, onUndo: feedback.onUndo });
  if (api.message !== '') notices.push({ key: 'mensaje', text: api.message, tone: 'terracota' });

  const cancelWords = splitQuestion(cancelQuoteAction.question);
  const sentWords = splitQuestion(sentAfterAllAction.question);

  return (
    <View style={styles.root}>
      <CardTopBar backLabel={backLabel} onBack={back} backRef={backControlRef}
        menuLabel={options.length > 0 ? 'Acciones de la cotización' : undefined}
        onMenu={options.length > 0 ? openSheet('menu') : undefined} menuRef={menuRef} disabled={busy} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heading}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[t.screenTitle, { color: c.ink }]}>{displayTitle}</Text>
          {context ? <Text testID="estado" style={[t.body, { color: c.meta }]}>{context}</Text> : null}
          {nextStep ? <Text style={[t.body, { color: c.ink }]}>{nextStep}</Text> : null}
        </View>
        {notices.length > 0 ? (
          <View style={styles.notices}>
            {notices.map((notice) => <Notice key={notice.key} testID={`aviso-${notice.key}`} text={notice.text} tone={notice.tone}
              action={notice.onUndo ? { label: 'Deshacer', accessibilityLabel: `Deshacer: ${notice.text}`, onPress: () => { const undo = notice.onUndo; setFeedback(null); undo?.(); } } : undefined} />)}
          </View>
        ) : null}
        {shared ? (
          <QuoteDocument shared={shared} clientName={clientName} depositPercent={depositPercent} documentRef={card}
            onLayout={({ nativeEvent: { layout: { width, height } } }) => setCardLayout(`${width}x${height}`)}
            photo={cardPhoto ? (
              <Image key={cardPhoto} source={{ uri: cardPhoto }} accessibilityLabel="Foto del ramo del catálogo" resizeMode="cover"
                style={styles.photo}
                onLoad={() => setPhotoLoad({ uri: cardPhoto, failed: false })}
                onError={() => setPhotoLoad({ uri: cardPhoto, failed: true })} />
            ) : null} />
        ) : (
          <Notice testID="aviso-sin-precio" text={`${title || 'Esta cotización'} todavía no tiene precio. Ajústala para enviarla.`} tone="ocre" />
        )}
      </ScrollView>
      <ActionFooter figure={shared?.finalPrice} money="total" detail={shared && shared.deposit !== '' ? `Anticipo ${shared.deposit}` : undefined}
        action={footerAction} />

      <SystemSheet open={sheet === 'menu'} title="Acciones de la cotización" onClose={closeSheet} onClosed={sheetGone}>
        <CardOptions options={options} />
      </SystemSheet>

      <SystemSheet open={sheet === 'list'} title="Lista de flores de la tarjeta" dismissible={!busy} onClose={closeSheet} onClosed={sheetGone}
        footer={(
          <>
            <SystemButton label="Listo" disabled={busy} onPress={() => { onChangeDescription?.(listText.trim()); closeSheet(); }} />
            <SystemButton label="Cancelar" level="terciario" disabled={busy} onPress={closeSheet} />
          </>
        )}>
        <SystemField label="Lista de flores de la tarjeta" value={listText} onChangeText={setListText} multiline autoFocus
          maxLength={NOTE_MAX} editable={!busy} />
      </SystemSheet>

      <SystemSheet open={sheet === 'copy'} title="Guardar como ramo nuevo" dismissible={!busy} onClose={closeSheet} onClosed={sheetGone}
        footer={(
          <>
            <SystemButton label="Guardar" disabled={!copyName.trim()} reason={copyName.trim() ? undefined : 'Falta el nombre del ramo'}
              busy={busy} busyLabel="Guardando…" onPress={saveCopy} />
            <SystemButton label="Cancelar" level="terciario" disabled={busy} onPress={closeSheet} />
          </>
        )}>
        <SystemField label="Nombre del ramo nuevo" inputRef={copyField} value={copyName} onChangeText={setCopyName} autoFocus selectTextOnFocus editable={!busy} />
      </SystemSheet>

      <SystemSheet open={sheet === 'sent'} title={sentWords.question} dismissible={!busy} onClose={closeSheet} onClosed={sheetGone}
        footer={(
          <>
            <SystemButton label={sentAfterAllAction.confirm} busy={busy} busyLabel="Guardando…" onPress={() => { closeSheet(); sentAfterAll(); }} />
            <SystemButton label="No, volver" level="terciario" disabled={busy} onPress={closeSheet} />
          </>
        )}>
        <Text style={[t.body, { color: c.ink }]}>{sentWords.consequence}</Text>
      </SystemSheet>

      <ConfirmSheet open={sheet === 'cancel'} question={cancelWords.question} consequence={cancelWords.consequence}
        confirmLabel={cancelQuoteAction.confirm} busyLabel="Cancelando…" failedLabel="No se pudo cancelar. Intenta de nuevo."
        onConfirm={async () => { const done = await cancelQuote(); if (done) { restoreFocus.current = 'back'; setSheet(null); } return done; }}
        onCancel={closeSheet} onClosed={sheetGone} busy={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  root: { flex: 1 },
  scroll: { flex: 1 },
  content: { paddingBottom: spacing.s24 },
  heading: { paddingHorizontal: spacing.page, paddingBottom: spacing.s16, gap: spacing.s4 },
  notices: { gap: spacing.s8, paddingHorizontal: spacing.page, paddingBottom: spacing.s12 },
  photo: { width: '100%', height: '100%' },
});
