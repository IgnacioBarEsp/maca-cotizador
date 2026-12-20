import { useCallback, useEffect, useRef, useState } from 'react';
import { PAYMENT_METHODS, type PaymentMethod } from '../../../shared/src/domain/order';
import type { CatalogDeps } from '../catalog/repository';
import {
  COUNTER_SALE_117_CONFIRMATIONS,
  acknowledgeCounterQuoteReversal117,
  acknowledgeCounterQuoteSale117,
  canSellCounterQuote117,
  confirmCounterQuoteSale117,
  counterQuoteSaleInfo117,
  counterSale117ConflictFeedback,
  undoCounterQuoteSale117,
  type CounterSale117ConfirmResult,
  type CounterSale117Info,
  type CounterSale117Input,
  type CounterSale117Retained,
} from '../order/counterQuote117';
import { COUNTER_SALE_117_LABELS } from './counterSale117Contract';

export type CounterSale117Port = { deps: CatalogDeps };
export type CounterSale117Run = <T>(work: (deps: CatalogDeps) => Promise<T>) => Promise<T | null>;
export type CounterSale117Exit = { notice: string | null; focus: 'menu'; returnTo: 'menu' };
export type CounterSale117Status = 'idle' | 'pending_ack' | 'confirmed' | 'conflict';
export type CounterSale117Tone = 'verde' | 'terracota' | 'ocre';
export type CounterSale117Feedback = { tone: CounterSale117Tone; message: string };
export type CounterSaleUndoAction117 = NonNullable<CounterSale117ConfirmResult['action']>;

type CounterSale117ExecuteOutcome<T> =
  | { ok: true; value: T }
  | { ok: false; error: unknown };

export type CounterSale117Props = {
  port: CounterSale117Port;
  quoteId: string;
  permission?: boolean | (() => boolean);
  scope?: string;
  nextId?: () => string;
  run?: CounterSale117Run;
  initialInfo?: CounterSale117Info | null;
  night?: boolean;
  textScale?: number;
  onClose?: (notice?: string) => void;
  onReturn?: (exit: CounterSale117Exit) => void;
  /** Called only after the canonical sale ACK, so the shell can open the real order detail behind Deshacer. */
  onConfirmed?: (order: NonNullable<CounterSale117ConfirmResult['order']>) => void;
};

export type CounterSaleLayout117 = {
  compact: boolean;
  gutter: number;
  sheetMaxWidth: number;
  minTarget: number;
  scale: number;
};

/** Patrón v1.17: margen de 20 px, controles de 48 px y una sola columna sin desborde a partir de 360 px. */
export function counterSaleLayout117(width: number, textScale = 1): CounterSaleLayout117 {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 360;
  const safeScale = Number.isFinite(textScale) ? Math.min(2, Math.max(1, textScale)) : 1;
  return {
    compact: safeWidth <= 560,
    gutter: 20,
    sheetMaxWidth: 480,
    minTarget: 48,
    scale: safeScale,
  };
}

/** UI copy for ineligible drafts; eligibility itself always comes from counterQuoteSaleInfo117. */
export function counterSale117EligibilityMessage(reason: string | null | undefined): string {
  switch (reason) {
    case 'sin_permiso': return 'No tienes permiso para vender desde mostrador.';
    case 'borrador_no_v117': return 'Esta cotización no es un borrador v1.17.';
    case 'no_es_borrador': return 'Abre un borrador para vender en mostrador.';
    case 'borrador_ajeno': return 'Solo puedes vender tus propios borradores.';
    case 'origen_no_propio': return 'La venta en mostrador solo está disponible para cotizaciones propias.';
    case 'borrador_enviado': return 'La hoja no está disponible para cotizaciones enviadas o con apartado vigente.';
    case 'borrador_ya_vendido': return 'Este borrador ya se vendió. Deshaz la venta si fue un error.';
    case 'revision_cambiada': return 'La cotización cambió. Vuelve a abrirla para vender.';
    case 'precio_invalido': return 'Revisa el precio de la venta antes de guardarla.';
    case 'ya_convertida': return 'Esta cotización ya tiene un pedido activo.';
    case 'con_apartado': return 'La hoja no está disponible para cotizaciones con apartado vigente.';
    default: return 'No se puede vender este borrador en mostrador.';
  }
}

function permissionValue(permission: CounterSale117Props['permission']): boolean {
  return typeof permission === 'function' ? permission() !== false : permission !== false;
}

function defaultUndoAction(durationMs = 7000): CounterSaleUndoAction117 {
  return {
    label: COUNTER_SALE_117_LABELS.undo,
    target: 'undo',
    durationMs: Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 7000,
  };
}

export function useCounterSale117(props: CounterSale117Props) {
  const { port, quoteId, initialInfo } = props;
  const portDeps = port.deps;
  const allowed = permissionValue(props.permission);

  const propsRef = useRef(props);
  propsRef.current = props;
  const portDepsRef = useRef(portDeps);
  portDepsRef.current = portDeps;
  const allowedRef = useRef(allowed);
  allowedRef.current = allowed;
  const mountedRef = useRef(true);
  const submittingRef = useRef(false);
  const undoBusyRef = useRef(false);
  const attemptIdRef = useRef<string | null>(null);
  const undoAttemptedRef = useRef(false);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const methodTouchedRef = useRef(false);
  const previousScopeRef = useRef<{ deps: CatalogDeps; quoteId: string } | null>(null);
  const revisionsRef = useRef<{ orderRevision: number; quoteRevision: number } | null>(null);

  const [reloadNonce, setReloadNonce] = useState(0);
  const [info, setInfo] = useState<CounterSale117Info | null>(() => initialInfo ?? null);
  const [loading, setLoading] = useState(initialInfo == null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<CounterSale117Status>('idle');
  const [feedback, setFeedback] = useState<CounterSale117Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [checkingAck, setCheckingAck] = useState(false);
  const [undoBusy, setUndoBusy] = useState(false);
  const [method, setMethodState] = useState<PaymentMethod>('efectivo');
  const [knownOrderId, setKnownOrderId] = useState<string | null>(initialInfo?.saleOrderId ?? null);
  const [undoAction, setUndoAction] = useState<CounterSaleUndoAction117 | null>(null);
  const [undoExpired, setUndoExpired] = useState(false);
  const [undoFocusToken, setUndoFocusToken] = useState(0);
  const [detailOpen, setDetailOpen] = useState(false);

  const infoRef = useRef<CounterSale117Info | null>(info);
  infoRef.current = info;
  const statusRef = useRef<CounterSale117Status>(status);
  statusRef.current = status;
  const knownOrderIdRef = useRef<string | null>(knownOrderId);
  knownOrderIdRef.current = knownOrderId;
  const methodRef = useRef<PaymentMethod>(method);
  methodRef.current = method;

  const clearUndoTimer = useCallback((): void => {
    if (undoTimerRef.current !== null) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (undoTimerRef.current !== null) {
        clearTimeout(undoTimerRef.current);
        undoTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const previous = previousScopeRef.current;
    previousScopeRef.current = { deps: portDeps, quoteId };
    if (previous === null || (previous.deps === portDeps && previous.quoteId === quoteId)) return;
    attemptIdRef.current = null;
    undoAttemptedRef.current = false;
    methodTouchedRef.current = false;
    revisionsRef.current = null;
    clearUndoTimer();
    setUndoAction(null);
    setUndoExpired(false);
    setDetailOpen(false);
    setStatus('idle');
    statusRef.current = 'idle';
    setFeedback(null);
    setInfo(null);
    setKnownOrderId(null);
    knownOrderIdRef.current = null;
    setLoadError(null);
    setLoading(true);
  }, [clearUndoTimer, portDeps, quoteId]);

  const applyRetained = useCallback((retained: CounterSale117Retained | undefined): void => {
    if (!retained) return;
    const methods = infoRef.current?.methods ?? PAYMENT_METHODS;
    if (retained.method && methods.includes(retained.method)) {
      methodRef.current = retained.method;
      setMethodState(retained.method);
    }
  }, []);

  const startUndoWindow = useCallback((action: CounterSaleUndoAction117 | null | undefined): void => {
    clearUndoTimer();
    const resolved = action && action.target === 'undo'
      ? defaultUndoAction(action.durationMs)
      : defaultUndoAction();
    setUndoAction(resolved);
    setUndoExpired(false);
    setUndoFocusToken((token) => token + 1);
    undoTimerRef.current = setTimeout(() => {
      undoTimerRef.current = null;
      if (mountedRef.current) setUndoExpired(true);
    }, resolved.durationMs);
  }, [clearUndoTimer]);

  const execute = useCallback(async <T,>(work: (deps: CatalogDeps) => Promise<T>): Promise<T> => {
    const runner = propsRef.current.run;
    if (runner) {
      const outcome = await runner(async (deps): Promise<CounterSale117ExecuteOutcome<T>> => {
        try {
          return { ok: true, value: await work(deps) };
        } catch (error) {
          return { ok: false, error };
        }
      });
      if (outcome === null) throw new Error('No tienes permiso para vender en mostrador.');
      if (!outcome.ok) throw outcome.error;
      return outcome.value;
    }
    return await work(portDepsRef.current);
  }, []);

  const returnToMenu = useCallback((notice: string | null): void => {
    propsRef.current.onClose?.(notice ?? undefined);
    propsRef.current.onReturn?.({ notice, focus: 'menu', returnTo: 'menu' });
  }, []);

  const scopeNow = useCallback((): string => {
    const raw = propsRef.current.scope ?? 'default';
    return raw.length > 0 ? raw.slice(0, 120) : 'default';
  }, []);

  const captureRevisions = useCallback((
    revisions: { orderRevision: number; quoteRevision: number } | null | undefined,
  ): void => {
    revisionsRef.current = revisions == null
      ? null
      : { orderRevision: revisions.orderRevision, quoteRevision: revisions.quoteRevision };
  }, []);

  const ensureAttemptId = useCallback((): string => {
    if (attemptIdRef.current !== null) return attemptIdRef.current;
    const generate = propsRef.current.nextId ?? (() => portDepsRef.current.newId());
    let generated = '';
    try {
      generated = String(generate());
    } catch {
      generated = '';
    }
    const cleaned = generated.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
    attemptIdRef.current = cleaned.length > 0
      ? cleaned
      : `cs117_${Date.now().toString(36)}`;
    return attemptIdRef.current;
  }, []);

  useEffect(() => {
    const preset = propsRef.current.initialInfo;
    if (reloadNonce === 0 && preset != null && preset.quoteId === quoteId) {
      setInfo(preset);
      setLoading(false);
      setLoadError(null);
      const presetMethods = Array.isArray(preset.methods) ? preset.methods : PAYMENT_METHODS;
      if (!methodTouchedRef.current && presetMethods.includes(preset.defaultMethod)) {
        methodRef.current = preset.defaultMethod;
        setMethodState(preset.defaultMethod);
      }
      if (preset.saleOrderId) {
        knownOrderIdRef.current = preset.saleOrderId;
        setKnownOrderId(preset.saleOrderId);
      }
      return;
    }
    let alive = true;
    setLoading(true);
    setLoadError(null);
    setInfo(null);
    void (async () => {
      try {
        const next = await counterQuoteSaleInfo117(portDeps, quoteId, { permission: allowed });
        if (!alive) return;
        setInfo(next);
        const nextMethods = Array.isArray(next.methods) ? next.methods : PAYMENT_METHODS;
        if (!methodTouchedRef.current && nextMethods.includes(next.defaultMethod)) {
          methodRef.current = next.defaultMethod;
          setMethodState(next.defaultMethod);
        } else if (!nextMethods.includes(methodRef.current) && nextMethods.includes(next.defaultMethod)) {
          methodRef.current = next.defaultMethod;
          setMethodState(next.defaultMethod);
        }
      } catch (error) {
        if (!alive) return;
        setLoadError(error instanceof Error && error.message.trim() ? error.message : 'No se pudo abrir la venta en mostrador.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [allowed, portDeps, quoteId, reloadNonce]);

  const reloadInfo = useCallback((): void => {
    setReloadNonce((nonce) => nonce + 1);
  }, []);

  const chooseMethod = useCallback((next: PaymentMethod): void => {
    if (!(PAYMENT_METHODS as readonly string[]).includes(next)) return;
    methodTouchedRef.current = true;
    methodRef.current = next;
    setMethodState(next);
  }, []);

  const applyResult = useCallback((result: CounterSale117ConfirmResult): void => {
    if (result.retained) applyRetained(result.retained);
    if (result.info) setInfo(result.info);
    if (result.order) {
      knownOrderIdRef.current = result.order.id;
      setKnownOrderId(result.order.id);
    }
    if (result.status === 'confirmed' && result.acknowledged) {
      undoAttemptedRef.current = false;
      captureRevisions(result.ack?.revisions);
      statusRef.current = 'confirmed';
      setStatus('confirmed');
      setFeedback({ tone: 'verde', message: result.message });
      startUndoWindow(result.action);
      if (result.order) {
        if (typeof propsRef.current.onConfirmed === 'function') setDetailOpen(true);
        propsRef.current.onConfirmed?.(result.order);
      }
      return;
    }
    clearUndoTimer();
    setUndoAction(null);
    setUndoExpired(false);
    if (result.status === 'pending_ack') {
      statusRef.current = 'pending_ack';
      setStatus('pending_ack');
      setFeedback({ tone: result.tone, message: result.message });
      return;
    }
    const failed = result.status === 'conflict';
    statusRef.current = failed ? 'conflict' : 'idle';
    setStatus(failed ? 'conflict' : 'idle');
    setFeedback({ tone: result.tone, message: result.message });
  }, [applyRetained, captureRevisions, clearUndoTimer, startUndoWindow]);

  const submit = useCallback(async (deliverNow: boolean): Promise<void> => {
    if (submittingRef.current || undoBusyRef.current) return;
    const currentStatus = statusRef.current;
    if (currentStatus === 'pending_ack' || currentStatus === 'confirmed') return;
    const currentInfo = infoRef.current;
    if (!allowedRef.current || !currentInfo || !canSellCounterQuote117(currentInfo)) return;
    submittingRef.current = true;
    setBusy(true);
    const retained = {
      deliverNow,
      method: methodRef.current,
    };
    try {
      const input: CounterSale117Input = {
        deliverNow,
        method: retained.method,
        permission: allowedRef.current,
        expectedRevision: currentInfo.revision,
        attemptId: ensureAttemptId(),
        scope: scopeNow(),
      };
      const result = await execute((deps) => confirmCounterQuoteSale117(deps, quoteId, input));
      if (!mountedRef.current) return;
      applyResult(result);
    } catch (error) {
      if (!mountedRef.current) return;
      const feedback = counterSale117ConflictFeedback(error, retained);
      clearUndoTimer();
      setUndoAction(null);
      setUndoExpired(false);
      statusRef.current = 'idle';
      setStatus('idle');
      setFeedback({ tone: feedback.tone, message: feedback.message });
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setBusy(false);
    }
  }, [applyResult, clearUndoTimer, ensureAttemptId, execute, quoteId, scopeNow]);

  const checkAck = useCallback(async (): Promise<void> => {
    if (submittingRef.current || undoBusyRef.current) return;
    const orderId = knownOrderIdRef.current;
    if (!orderId) return;
    submittingRef.current = true;
    setBusy(true);
    setCheckingAck(true);
    try {
      if (undoAttemptedRef.current) {
        const ack = await execute((deps) => acknowledgeCounterQuoteReversal117(deps, orderId, quoteId));
        if (!mountedRef.current) return;
        if (ack.order) {
          knownOrderIdRef.current = ack.order.id;
          setKnownOrderId(ack.order.id);
        }
        if (ack.acknowledged) {
          clearUndoTimer();
          setUndoAction(null);
          setUndoExpired(false);
          knownOrderIdRef.current = null;
          setKnownOrderId(null);
          attemptIdRef.current = null;
          undoAttemptedRef.current = false;
          revisionsRef.current = null;
          statusRef.current = 'idle';
          setStatus('idle');
          setFeedback({ tone: 'verde', message: ack.message });
          returnToMenu(ack.message);
          try {
            const refreshed = await execute((deps) => counterQuoteSaleInfo117(deps, quoteId, { permission: allowedRef.current }));
            if (mountedRef.current && refreshed) setInfo(refreshed);
          } catch {
            // El menú de origen ya recibió el aviso de reversión.
          }
        } else {
          const failed = ack.conflict || ack.failed;
          statusRef.current = failed ? 'conflict' : 'pending_ack';
          setStatus(failed ? 'conflict' : 'pending_ack');
          setFeedback({ tone: failed ? 'terracota' : 'ocre', message: ack.message });
        }
        return;
      }
      const ack = await execute((deps) => acknowledgeCounterQuoteSale117(deps, orderId, quoteId, { resume: true }));
      if (!mountedRef.current) return;
      if (ack.order) {
        knownOrderIdRef.current = ack.order.id;
        setKnownOrderId(ack.order.id);
      }
      if (ack.acknowledged) {
        undoAttemptedRef.current = false;
        captureRevisions(ack.revisions);
        statusRef.current = 'confirmed';
        setStatus('confirmed');
        setFeedback({ tone: 'verde', message: ack.message });
        startUndoWindow(defaultUndoAction());
        if (ack.order) {
          if (typeof propsRef.current.onConfirmed === 'function') setDetailOpen(true);
          propsRef.current.onConfirmed?.(ack.order);
        }
        try {
          const refreshed = await execute((deps) => counterQuoteSaleInfo117(deps, quoteId, { permission: allowedRef.current }));
          if (mountedRef.current && refreshed) setInfo(refreshed);
        } catch {
          // La venta ya quedó confirmada: el aviso y Deshacer siguen disponibles.
        }
      } else {
        const failed = ack.conflict || ack.failed;
        statusRef.current = failed ? 'conflict' : 'pending_ack';
        setStatus(failed ? 'conflict' : 'pending_ack');
        setFeedback({ tone: failed ? 'terracota' : 'ocre', message: ack.message });
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setFeedback({
        tone: 'terracota',
        message: error instanceof Error && error.message.trim() ? error.message : 'No se pudo revisar el cobro.',
      });
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) {
        setBusy(false);
        setCheckingAck(false);
      }
    }
  }, [captureRevisions, clearUndoTimer, execute, quoteId, returnToMenu, startUndoWindow]);

  const undo = useCallback(async (): Promise<void> => {
    if (submittingRef.current || undoBusyRef.current) return;
    if (statusRef.current !== 'confirmed') return;
    const orderId = knownOrderIdRef.current;
    if (!orderId) {
      setFeedback({ tone: 'terracota', message: 'No pude encontrar el pedido de la venta.' });
      return;
    }
    const revisions = revisionsRef.current;
    if (!revisions) {
      setFeedback({ tone: 'terracota', message: 'No pude verificar las revisiones de la venta.' });
      return;
    }
    undoBusyRef.current = true;
    undoAttemptedRef.current = true;
    setUndoBusy(true);
    try {
      const permissionNow = allowedRef.current;
      const result = await execute((deps) => undoCounterQuoteSale117(deps, orderId, {
        quoteId,
        permission: permissionNow,
        scope: scopeNow(),
        attemptId: ensureAttemptId(),
        expectedOrderRevision: revisions.orderRevision,
        expectedQuoteRevision: revisions.quoteRevision,
      }));
      if (!mountedRef.current) return;
      clearUndoTimer();
      if (result.status === 'undone' && result.acknowledged) {
        setUndoAction(null);
        setUndoExpired(false);
        knownOrderIdRef.current = null;
        setKnownOrderId(null);
        attemptIdRef.current = null;
        undoAttemptedRef.current = false;
        revisionsRef.current = null;
        statusRef.current = 'idle';
        setStatus('idle');
        setFeedback({ tone: 'verde', message: result.notice });
        returnToMenu(result.notice);
        try {
          const refreshed = await execute((deps) => counterQuoteSaleInfo117(deps, quoteId, { permission: permissionNow }));
          if (mountedRef.current && refreshed) setInfo(refreshed);
        } catch {
          // El menú de origen ya recibió el aviso de reversión.
        }
        return;
      }
      setUndoAction(null);
      setUndoExpired(false);
      statusRef.current = result.status === 'conflict' ? 'conflict' : 'pending_ack';
      setStatus(result.status === 'conflict' ? 'conflict' : 'pending_ack');
      setFeedback({ tone: result.tone, message: result.message });
    } catch (error) {
      if (!mountedRef.current) return;
      clearUndoTimer();
      setUndoAction(null);
      setUndoExpired(false);
      statusRef.current = 'conflict';
      setStatus('conflict');
      setFeedback({
        tone: 'terracota',
        message: error instanceof Error && error.message.trim() ? error.message : 'No se pudo deshacer la venta.',
      });
    } finally {
      undoBusyRef.current = false;
      if (mountedRef.current) setUndoBusy(false);
    }
  }, [clearUndoTimer, ensureAttemptId, execute, quoteId, returnToMenu, scopeNow]);

  const close = useCallback((): void => {
    if (submittingRef.current || undoBusyRef.current || statusRef.current === 'pending_ack') return;
    revisionsRef.current = null;
    returnToMenu(null);
  }, [returnToMenu]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      if (submittingRef.current || undoBusyRef.current || statusRef.current === 'pending_ack') return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [close]);

  const confirmations = info?.confirmations ?? COUNTER_SALE_117_CONFIRMATIONS;
  const eligible = allowed && info !== null && info.eligible && canSellCounterQuote117(info);
  const undoVisible = status === 'confirmed' && undoAction !== null && !undoExpired;
  const canConfirm = !loading && !busy && !undoBusy && eligible
    && status !== 'pending_ack' && status !== 'confirmed';
  const canReviewAck = !loading && !busy && !undoBusy && knownOrderId !== null
    && (status === 'pending_ack' || status === 'conflict');
  const canClose = !busy && !undoBusy && status !== 'pending_ack';
  const totalCents = info?.totalCents ?? null;

  return {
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
    selectedMethods: info?.methods ?? PAYMENT_METHODS,
    defaultMethod: info?.defaultMethod ?? 'efectivo',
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
    detailOpen,
    bouquet: info?.bouquet || info?.title || '',
    size: info?.size || info?.sizeLabel || '',
    ineligibleMessage: info
      ? counterSale117EligibilityMessage(!allowed && info.eligible ? 'sin_permiso' : info.reason)
      : null,
    reloadInfo,
    setMethod: chooseMethod,
    submit,
    checkAck,
    undo,
    close,
  };
}

export type CounterSale117Controller = ReturnType<typeof useCounterSale117>;
