import type * as React from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { DraftList117, type DraftFilter117 } from './DraftList117';
import { LeaveSheet117 } from './LeaveSheet117';
import { QuoteWorkspace117 } from './QuoteWorkspace117';
import { WorkshopFrame117 } from './WorkshopFrame117';
import { listDrafts117 } from '../quote/listDrafts117';
import type { DraftRow117 } from '../quote/listDrafts117';
import { reopenWorkspace117, saveWorkspace117 } from '../quote/saveWorkspace117';
import type { SavedWorkspace117 } from '../quote/saveWorkspace117';
import { loadSentBase117 } from '../quote/saveEditor117';
import type { Port117 } from '../quote/saveEditor117';
import { begin117 } from '../quote/workspace117';
import { untouched117 } from '../quote/untouched117';
import type { Handoff117, Workspace117 } from '../quote/workspace117';
import { ReviewQuote117 } from './ReviewQuote117';
import { Answer117 } from './Answer117';
import type { ReviewProps117 } from './reviewProps117';
import { sameReviewScope117, type ReviewFactory117 } from '../shell/reviewFactory117';
import { acceptFromEditor117, undoFromEditor117 } from '../quote/bookFromEditor117';
import type { WorkshopTarget117 } from './workshopNav117';
import type { CatalogDeps } from '../catalog/repository';
import {
  canSellCounterQuote117,
  counterQuoteSaleInfo117,
  type CounterSale117Info,
} from '../order/counterQuote117';
import { CounterSale117 } from './CounterSale117';
import { CounterSaleMenuEntry117 } from './CounterSaleMenuEntry117';
import { COUNTER_SALE_117_MENU, counterSale117EntryEnabled } from './counterSale117Contract';
import { counterSale117EligibilityMessage } from './useCounterSale117';

type QuoteDeskProps117 = React.ComponentProps<typeof QuoteWorkspace117> & {
  port: Port117;
  commit?: typeof saveWorkspace117;
  reviewFactory?: ReviewFactory117;
  initialList?: boolean;
  /** #624 · P-129: permiso de pedidos y ejecutor con el guard de escritura de la sesión. */
  canCounterSale117?: boolean;
  runCounterSale117?: <T>(work: (deps: CatalogDeps) => Promise<T>) => Promise<T | null>;
  /** #624: abre el detalle del pedido canónico tras el ACK sin desmontar la hoja que conserva Deshacer. */
  onSaleOrder117?: (orderId: string, quoteId: string) => void;
  /** #624: cierra el detalle del pedido cuando la reversión vuelve al menú de origen. */
  onSaleClosed117?: () => void;
  /** #624: cierre externo (navegación desde el detalle) de la hoja de venta en mostrador. */
  counterSaleCloseToken?: number;
  /** Avisos (F-24): abre directamente la cotización concreta en lugar de «Mis cotizaciones». */
  initialQuoteId?: string;
  initialQuoteAction?: 'draft' | 'book';
  /** «Volver» de un borrador o Apartar abiertos desde Avisos regresa a la bandeja con el foco en el aviso. */
  onNoticeBack?: () => void;
};
type ListMode117 = { back: boolean; waiting: boolean; filter?: DraftFilter117 };
/** #597 · De dónde se abrió el borrador: su «Volver» regresa ahí (regla 9: retorno al origen). */
type Origin117 = { kind: 'home' } | { kind: 'list'; mode: ListMode117 } | { kind: 'clients' } | { kind: 'notices' };
/** #597 · A dónde lleva salir del borrador: «Volver» (su origen) o una pestaña. */
type Leave117 = WorkshopTarget117 | 'back';
type LeaveAsk117 = { leave: Leave117; fresh: boolean; incomplete: boolean };

/** #597 · Qué recibe el foco después de una transición (web). */
type Focus117 = 'book' | 'editor' | 'heading' | 'menu' | 'editorMenu';
type QuoteMenu117 = {
  state: Workspace117;
  current: () => Workspace117 | null;
  quoteId: string;
};
type Opened117 = {
  state: Workspace117;
  base: SavedWorkspace117['base'];
  key: string;
  baseVersion: number;
};
type Feed117 = { key: string; port: Port117; rows: DraftRow117[] };
type Toast117 = { id: number; text: string };

const EMPTY_DRAFTS117: DraftRow117[] = [];
const SAVED117 = 'Borrador guardado en Mis cotizaciones';
const UNDO_FAILED117 = 'No se pudo deshacer. Quedó en Falta apartar.';
const UNDO_WAITING117 = 'No se pudo deshacer. Quedó en Por responder.';
const BOOK_WAITING117 = 'No se pudo apartar. Quedó en Por responder.';
/** El pedido ya existe (se guardó mientras se salía de Apartar): no se deshizo nada. */
const BOOKED117 = 'El pedido ya quedó apartado.';
const UNAVAILABLE117 = 'Esta función aún no está disponible.';
const FOCUS117: Record<Focus117, string> = {
  book: '[data-testid="book-page"] h1',
  editor: '[data-testid="editor-book"], [data-testid="editor-preview"]',
  heading: 'h1, [role="heading"]',
  menu: '[data-testid="counter-sale-117-menu-entry"], [data-testid="editor-menu"], [data-testid="editor-more-117"], [data-testid="editor-options-117"], [data-testid="quote-options-117"], [data-testid="quote-menu-117"], [data-testid="quote-menu-panel-117"], [role="heading"], h1',
  editorMenu: '[data-testid="editor-menu"]',
};
/** Un `document` falso de pruebas puede existir sin los constructores del DOM. */
const isHTMLElement117 = (value: unknown): value is HTMLElement =>
  typeof HTMLElement !== 'undefined' && value instanceof HTMLElement;
const isNode117 = (value: unknown): value is Node =>
  typeof Node !== 'undefined' && value instanceof Node;
/** #597 · Destinos que la entrada sabe abrir; salir del borrador hacia ellos lo guarda primero. */
const LEAVE_TARGETS117: ReadonlySet<WorkshopTarget117> = new Set<WorkshopTarget117>(['home', 'agenda', 'clients', 'more', 'alerts']);
const TOAST_INK117 = '#132e52';
const TOAST_CREAM117 = '#ffffff';

export function QuoteDesk117(props: QuoteDeskProps117) {
  const [fontsLoaded] = useFonts({
    Jakarta400: require('../../assets/fonts/Jakarta400.ttf'),
    Jakarta600: require('../../assets/fonts/Jakarta600.ttf'),
    Caslon400: require('../../assets/fonts/Caslon400.ttf'),
  });
  const scopeRef = useRef({ store: props.port.deps.store, author: props.port.deps.author, serial: 0 });
  if (scopeRef.current.store !== props.port.deps.store || scopeRef.current.author !== props.port.deps.author) {
    scopeRef.current.store = props.port.deps.store;
    scopeRef.current.author = props.port.deps.author;
    scopeRef.current.serial += 1;
  }
  const scopeKey = JSON.stringify([props.ctx.data.workshop, props.ctx.data.sessionKey, scopeRef.current.serial]);
  return <QuoteDeskBody117 key={scopeKey} desk={props} fontsLoaded={fontsLoaded} />;
}

function QuoteDeskBody117({ desk, fontsLoaded }: { desk: QuoteDeskProps117; fontsLoaded: boolean }) {
  const props = desk;
  const [list, setList] = useState<ListMode117 | null>(
    props.initialQuoteId !== undefined ? null : props.initialList ? { back: true, waiting: false } : null,
  );
  const [opened, setOpened] = useState<Opened117 | null>(null);
  const [editorSeq, setEditorSeq] = useState(0);
  const [rowsState, setRowsState] = useState<Feed117 | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState<Toast117 | null>(null);
  const [review, setReview] = useState<ReviewProps117 | null>(null);
  const [toastBottom, setToastBottom] = useState<number | null>(null);
  const [leaveAsk, setLeaveAsk] = useState<LeaveAsk117 | null>(null);
  const [counterSale, setCounterSale] = useState<{ key: number; quoteId: string } | null>(null);
  const [counterSaleRefreshKey, setCounterSaleRefreshKey] = useState(0);
  const [quoteMenu, setQuoteMenu] = useState<QuoteMenu117 | null>(null);
  const [menuSaving, setMenuSaving] = useState(false);
  const [menuCheck, setMenuCheck] = useState<{ quoteId: string; saved: boolean } | null>(null);
  const rootRef = useRef<View>(null);
  const mainRef = useRef<View>(null);
  const menuPanelRef = useRef<View>(null);
  const quoteMenuRef = useRef<QuoteMenu117 | null>(quoteMenu);
  quoteMenuRef.current = quoteMenu;
  const menuSavingRef = useRef(menuSaving);
  menuSavingRef.current = menuSaving;
  const counterSaleRef = useRef(counterSale);
  counterSaleRef.current = counterSale;
  const menuOriginRef = useRef<HTMLElement | null>(null);
  const listRef = useRef(list);
  listRef.current = list;
  const originRef = useRef<Origin117>(
    props.initialQuoteId !== undefined ? { kind: 'notices' } : props.presetClient !== undefined ? { kind: 'clients' } : { kind: 'home' },
  );
  const onNoticeBackRef = useRef(props.onNoticeBack);
  onNoticeBackRef.current = props.onNoticeBack;
  const initialNoticeOpenedRef = useRef<string | null>(null);
  const bookDraftRef = useRef<NonNullable<ReviewProps117['bookDraft']>['current']>(null);
  const bookOptionRef = useRef<string | null>(null);
  const focusRef = useRef<Focus117 | null>(null);
  const bookLeaveRef = useRef<((target: WorkshopTarget117) => void) | null>(null);
  const canBookRef = useRef(props.canBook117);
  canBookRef.current = props.canBook117;
  const canCounterSaleRef = useRef(props.canCounterSale117);
  canCounterSaleRef.current = props.canCounterSale117;
  const counterSaleOriginRef = useRef<HTMLElement | null>(null);
  const counterSaleSeqRef = useRef(0);
  const counterSaleCloseTokenRef = useRef(props.counterSaleCloseToken ?? 0);

  const propsRef = useRef(props);
  propsRef.current = props;
  const ctxRef = useRef(props.ctx);
  const portRef = useRef(props.port);
  const lockedRef = useRef(props.locked);
  const onHandoffRef = useRef(props.onHandoff);
  const commitRef = useRef(props.commit);
  const openedRef = useRef<Opened117 | null>(null);
  const mountedRef = useRef(true);
  const generationRef = useRef(0);
  const baseVersionRef = useRef(0);
  const ticketRef = useRef(0);
  const readSeqRef = useRef(0);
  const busyRef = useRef(false);
  const toastSeqRef = useRef(0);
  const reviewFactoryRef = useRef(props.reviewFactory);
  const reviewTokenRef = useRef(0);

  const prevCtxRef = useRef(props.ctx);
  const prevKeyRef = useRef(props.ctx.key);
  const prevPortRef = useRef(props.port);
  const prevLockedRef = useRef(props.locked);

  const setOpenedSafe = useCallback((next: Opened117 | null): void => {
    openedRef.current = next;
    setOpened(next);
  }, []);

  const showToast = useCallback((text: string): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const id = ++toastSeqRef.current;
    setToast({ id, text });
  }, []);

  /** #624 · Abre la hoja P-129 sobre el borrador sin desmontar el menú de origen. */
  const openCounterSale = useCallback((quoteId: string, info?: CounterSale117Info): void => {
    if (!counterSale117EntryEnabled()) return;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (quoteId.length === 0) return;
    if (!portRef.current.current(ctxRef.current)) return;
    if (info !== undefined && !canSellCounterQuote117(info)) return;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const active = document.activeElement;
      counterSaleOriginRef.current = isHTMLElement117(active) && active !== document.body
        ? active
        : null;
    }
    setToast(null);
    setCounterSale((previous) => {
      if (previous !== null) return previous;
      counterSaleSeqRef.current += 1;
      return { key: counterSaleSeqRef.current, quoteId };
    });
  }, []);

  /** #624 · Cierra P-129, avisa si hubo reversión y devuelve el foco al menú de origen. */
  const closeCounterSale = useCallback((notice?: string): void => {
    setCounterSale(null);
    setCounterSaleRefreshKey((key) => key + 1);
    propsRef.current.onSaleClosed117?.();
    if (notice !== undefined && notice.trim().length > 0) showToast(notice);
    focusRef.current = 'menu';
  }, [showToast]);

  /** #624 · Abre el menú real de opciones desde el único ⋮ del editor (QuoteWorkspace → QuoteDesk). */
  const openQuoteMenu = useCallback((state: Workspace117, current: () => Workspace117 | null, quoteId: string): void => {
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (quoteMenuRef.current !== null) return;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const active = document.activeElement;
      menuOriginRef.current = isHTMLElement117(active) && active !== document.body
        ? active
        : null;
    }
    setMenuCheck(null);
    setQuoteMenu({ state, current, quoteId });
  }, []);

  const closeQuoteMenu = useCallback((): void => {
    if (menuSavingRef.current) return;
    setQuoteMenu(null);
    setMenuCheck(null);
    setMenuSaving(false);
    menuSavingRef.current = false;
    focusRef.current = 'editorMenu';
  }, []);

  /** #624 · «Venta en mostrador» desde el menú: guarda el borrador propio si aún no existe y abre P-129. */
  const openCounterSaleFromMenu = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (canCounterSaleRef.current === false) {
      showToast('Tu cuenta no puede vender en mostrador.');
      return;
    }
    const menu = quoteMenuRef.current;
    if (menu === null) return;
    const state = menu.current() ?? menu.state;
    const quoteId = state.binding?.pair.scope.proposal ?? menu.quoteId;
    if (quoteId.length === 0 || quoteId !== menu.quoteId) return;
    const portNow = portRef.current;
    const ctxNow = ctxRef.current;
    if (!portNow.current(ctxNow)) return;
    const generation = generationRef.current;
    const key = ctxNow.key;
    const ticket = ++ticketRef.current;
    const openedNow = openedRef.current;
    const base = openedNow !== null && openedNow.baseVersion === baseVersionRef.current && openedNow.key === key
      ? openedNow.base
      : null;
    busyRef.current = true;
    setBusy(true);
    setMenuSaving(true);
    menuSavingRef.current = true;
    setToast(null);
    const release = (): void => {
      busyRef.current = false;
      if (mountedRef.current) {
        setBusy(false);
        setMenuSaving(false);
      }
      menuSavingRef.current = false;
    };
    const stale = (): boolean => (
      ticketRef.current !== ticket
      || generationRef.current !== generation
      || ctxRef.current !== ctxNow
      || ctxRef.current.key !== key
      || portRef.current !== portNow
    );
    void (async () => {
      try {
        let recordExists = false;
        try {
          const record = await portNow.deps.store.getRecord('quote', quoteId);
          recordExists = record !== null && !record.deleted;
        } catch {
          recordExists = false;
        }
        if (stale()) return;
        if (!mountedRef.current || lockedRef.current) {
          release();
          return;
        }
        if (!portNow.current(ctxNow)) {
          release();
          return;
        }
        let currentQuoteId = quoteId;
        if (!recordExists) {
          let saved: SavedWorkspace117 | null;
          try {
            const commit = commitRef.current ?? saveWorkspace117;
            saved = await commit(portNow, state, menu.current, base);
          } catch {
            saved = null;
          }
          if (stale()) return;
          if (!mountedRef.current) return;
          if (lockedRef.current) {
            release();
            return;
          }
          if (!portNow.current(ctxNow)) {
            release();
            return;
          }
          if (saved === null) {
            release();
            showToast('Sin guardar');
            return;
          }
          currentQuoteId = saved.state.binding?.pair.scope.proposal ?? quoteId;
          const nextLast = saved.state.binding?.pair.scope.proposal ?? null;
          if (typeof nextLast === 'string') setLastId(nextLast);
          setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion: baseVersionRef.current });
          setMenuCheck({ quoteId, saved: true });
          setCounterSaleRefreshKey((value) => value + 1);
          setQuoteMenu((previous) => (previous === null ? previous : { ...previous, state: saved.state }));
        }
        let info: CounterSale117Info;
        try {
          info = await counterQuoteSaleInfo117(portNow.deps, currentQuoteId, {
            permission: canCounterSaleRef.current !== false,
          });
        } catch (error) {
          release();
          if (mountedRef.current && !lockedRef.current) {
            showToast(error instanceof Error && error.message.trim()
              ? error.message
              : counterSale117EligibilityMessage(null));
          }
          return;
        }
        if (stale()) return;
        if (!mountedRef.current || lockedRef.current) {
          release();
          return;
        }
        if (!portNow.current(ctxNow)) {
          release();
          return;
        }
        if (!canSellCounterQuote117(info)) {
          release();
          setCounterSaleRefreshKey((value) => value + 1);
          showToast(counterSale117EligibilityMessage(info.reason));
          return;
        }
        release();
        openCounterSale(currentQuoteId, info);
      } catch (error) {
        release();
        if (mountedRef.current && !lockedRef.current) {
          showToast(error instanceof Error && error.message.trim()
            ? error.message
            : counterSale117EligibilityMessage(null));
        }
      }
    })();
  }, [openCounterSale, setOpenedSafe, showToast]);

  const loadDrafts = useCallback(async (): Promise<void> => {
    const read = ++readSeqRef.current;
    if (!mountedRef.current || lockedRef.current) return;
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) {
      setRowsState(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    const generation = generationRef.current;
    const key = ctx.key;
    setLoading(true);
    setFailed(false);
    let result: DraftRow117[] | null;
    try {
      result = await listDrafts117(port, ctx);
    } catch {
      result = null;
    }
    if (readSeqRef.current !== read) return;
    if (!mountedRef.current || lockedRef.current) return;
    const nowCtx = ctxRef.current;
    const nowPort = portRef.current;
    if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== port) return;
    if (!nowPort.current(nowCtx)) {
      setRowsState(null);
      setLoading(false);
      setFailed(false);
      return;
    }
    if (result === null) {
      setLoading(false);
      setFailed(true);
      setRowsState(null);
      return;
    }
    setRowsState({ key, port, rows: result });
    setLoading(false);
    setFailed(false);
  }, []);

  const openList = useCallback((back: boolean, waiting: boolean, filter?: DraftFilter117): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) return;
    ticketRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setOpenedSafe(null);
    setList(filter !== undefined ? { back, waiting, filter } : { back, waiting });
    void loadDrafts();
  }, [loadDrafts, setOpenedSafe]);

  const openReview = useCallback((
    factory: ReviewFactory117,
    proposal: string,
    base: ReviewProps117['base'],
    ctx: QuoteDeskProps117['ctx'],
    port: Port117,
    generation: number,
    key: string,
  ): boolean => {
    if (!mountedRef.current || lockedRef.current) return false;
    if (generationRef.current !== generation || ctxRef.current !== ctx || ctxRef.current.key !== key || portRef.current !== port) return false;
    if (!port.current(ctx)) return false;
    const token = ++reviewTokenRef.current;
    const active = (): boolean => mountedRef.current
      && !lockedRef.current
      && reviewTokenRef.current === token
      && sameReviewScope117(ctxRef.current, portRef.current, ctx, port);
    const close = (result: 'draft' | 'sent' | 'undo' | 'answered'): void => {
      if (!active()) return;
      reviewTokenRef.current += 1;
      setReview(null);
      if (originRef.current.kind === 'notices' && onNoticeBackRef.current) {
        onNoticeBackRef.current();
        return;
      }
      if (result === 'sent') openList(false, true);
      else if (result === 'undo' || result === 'answered') openList(false, false);
    };
    let made: ReviewProps117;
    try {
      made = factory(proposal, base, active, close);
    } catch {
      reviewTokenRef.current += 1;
      return false;
    }
    setToast(null);
    setReview({ ...made, ctx, proposal, base, current: () => active() && made.current(), close });
    return true;
  }, [openList]);

  /** `then` corre una vez cuando termina, antes de mostrar el borrador: Apartar se cierra sin dejar ver Cotizar. */
  const openDraft = useCallback((id: string, keepOrigin = false, then?: () => void): boolean => {
    if (id.length === 0) return false;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return false;
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) return false;
    let settled = false;
    const settle = (): void => {
      if (settled) return;
      settled = true;
      then?.();
    };
    const ticket = ++ticketRef.current;
    busyRef.current = true;
    setBusy(true);
    const generation = generationRef.current;
    const key = ctx.key;
    const baseVersion = baseVersionRef.current;
    const run = async (): Promise<void> => {
      let saved: SavedWorkspace117 | null;
      try {
        saved = await reopenWorkspace117(port, ctx, id);
      } catch {
        saved = null;
      }
      if (ticketRef.current !== ticket) return;
      if (!mountedRef.current || lockedRef.current) return;
      const nowCtx = ctxRef.current;
      const nowPort = portRef.current;
      if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== port) return;
      if (!nowPort.current(nowCtx)) {
        busyRef.current = false;
        setBusy(false);
        return;
      }
      if (saved === null) {
        const factory = reviewFactoryRef.current;
        if (factory !== undefined) {
          let sentBase: ReviewProps117['base'] | null = null;
          try {
            sentBase = await loadSentBase117(nowPort, nowCtx, id);
          } catch {
            sentBase = null;
          }
          if (ticketRef.current !== ticket) return;
          if (!mountedRef.current || lockedRef.current) return;
          const afterCtx = ctxRef.current;
          const afterPort = portRef.current;
          if (generationRef.current !== generation || afterCtx !== nowCtx || afterCtx.key !== key || afterPort !== nowPort) return;
          busyRef.current = false;
          setBusy(false);
          if (!afterPort.current(afterCtx)) return;
          settle();
          if (sentBase !== null && openReview(factory, id, sentBase, afterCtx, afterPort, generation, key)) {
            setLastId(id);
            return;
          }
          showToast('No se pudo abrir el borrador. Revisa los precios.');
          return;
        }
      }
      busyRef.current = false;
      setBusy(false);
      if (saved === null) {
        showToast('No se pudo abrir el borrador. Revisa los precios.');
        return;
      }
      settle();
      setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion });
      setLastId(id);
      setEditorSeq((seq) => seq + 1);
      if (keepOrigin) focusRef.current = 'editor';
      else {
        const from = listRef.current;
        originRef.current = from !== null ? { kind: 'list', mode: from } : { kind: 'home' };
      }
      setList(null);
    };
    void run().finally(settle);
    return true;
  }, [openReview, setOpenedSafe, showToast]);

  const goHome = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current) return;
    ticketRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setOpenedSafe(null);
    setList(null);
    setEditorSeq((seq) => seq + 1);
    originRef.current = { kind: 'home' };
  }, [setOpenedSafe]);

  // Avisos (F-24): abrir la cotización concreta (borrador) o su Apartar (aceptada) sin pasar por Mis cotizaciones.
  useEffect(() => {
    const id = props.initialQuoteId;
    if (id === undefined || id.length === 0 || props.locked) return;
    if (initialNoticeOpenedRef.current === id) return;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    if (!portRef.current.current(ctxRef.current)) return;
    initialNoticeOpenedRef.current = id;
    originRef.current = { kind: 'notices' };
    if (props.initialQuoteAction !== 'book') {
      if (!openDraft(id, true)) initialNoticeOpenedRef.current = null;
      return;
    }
    const key = ctxRef.current.key;
    const port = portRef.current;
    const generation = generationRef.current;
    const ticket = ++ticketRef.current;
    busyRef.current = true;
    setBusy(true);
    void (async () => {
      let sentBase: ReviewProps117['base'] | null = null;
      try {
        sentBase = await loadSentBase117(port, ctxRef.current, id);
      } catch {
        sentBase = null;
      }
      if (ticketRef.current !== ticket) return;
      if (!mountedRef.current || lockedRef.current) return;
      const nowCtx = ctxRef.current;
      const nowPort = portRef.current;
      if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== port) return;
      busyRef.current = false;
      setBusy(false);
      if (!nowPort.current(nowCtx)) return;
      const factory = reviewFactoryRef.current;
      if (factory !== undefined && sentBase !== null && openReview(factory, id, sentBase, nowCtx, nowPort, generation, key)) {
        setLastId(id);
        return;
      }
      initialNoticeOpenedRef.current = null;
      if (!openDraft(id, true)) showToast('No se pudo abrir el apartado.');
    })();
  }, [openDraft, openReview, props.initialQuoteAction, props.initialQuoteId, props.locked, showToast]);

  /**
   * #597 · Sale del borrador (o de Apartar abierto desde él) hacia `leave`. «Volver» regresa al origen del borrador:
   * Mis cotizaciones con su filtro, la ficha de clientes o el inicio de Cotizar. `filter` abre la lista donde quedó la
   * cotización cuando no se pudo deshacer («Falta apartar» o «Por responder»).
   */
  const goLeave = useCallback((leave: Leave117, notice: string | null, filter?: DraftFilter117): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const origin = originRef.current;
    if (leave === 'back' && origin.kind === 'notices') {
      onNoticeBackRef.current?.();
      return;
    }
    if (leave === 'back' && origin.kind === 'list') {
      openList(origin.mode.back, origin.mode.waiting, filter ?? origin.mode.filter);
      focusRef.current = 'heading';
      if (notice !== null) showToast(notice);
      return;
    }
    if (leave === 'home' || (leave === 'back' && origin.kind === 'home')) {
      if (filter !== undefined) openList(false, false, filter);
      else goHome();
      focusRef.current = 'heading';
      if (notice !== null) showToast(notice);
      return;
    }
    const target: WorkshopTarget117 = leave === 'back' ? 'clients' : leave;
    goHome();
    onHandoffRef.current({
      input: { kind: 'navigation', target },
      state: begin117(ctxRef.current),
      ...(notice !== null ? { notice117: notice } : {}),
    });
  }, [goHome, openList, showToast]);

  /** #597 · «Apartar pedido» del borrador ya guardado: lo anota enviado y aceptado y abre Apartar (P-122 A-R2). */
  const startBook = useCallback(async (
    factory: ReviewFactory117,
    proposal: string,
    option: string,
    label: string | undefined,
    base: ReviewProps117['base'],
    ctx: QuoteDeskProps117['ctx'],
    port: Port117,
    generation: number,
    key: string,
    ticket: number,
  ): Promise<void> => {
    const release = (): void => {
      busyRef.current = false;
      setBusy(false);
    };
    const same = (): boolean => mountedRef.current
      && !lockedRef.current
      && ticketRef.current === ticket
      && generationRef.current === generation
      && ctxRef.current === ctx
      && ctxRef.current.key === key
      && portRef.current === port
      && port.current(ctx);
    if (!same()) return;
    const token = ++reviewTokenRef.current;
    const active = (): boolean => mountedRef.current
      && !lockedRef.current
      && reviewTokenRef.current === token
      && sameReviewScope117(ctxRef.current, portRef.current, ctx, port);
    const close = (result: 'draft' | 'sent' | 'undo' | 'answered'): void => {
      if (!active()) return;
      reviewTokenRef.current += 1;
      setReview(null);
      if (result === 'sent') openList(false, true);
      else if (result === 'undo' || result === 'answered') openList(false, false);
    };
    let made: ReviewProps117;
    try {
      made = factory(proposal, base, active, close);
    } catch {
      reviewTokenRef.current += 1;
      release();
      showToast('No se pudo apartar. Vuelve a intentarlo.');
      return;
    }
    if (made.canWrite !== undefined && !made.canWrite('pedidos')) {
      reviewTokenRef.current += 1;
      release();
      showToast('Tu cuenta no puede apartar pedidos.');
      return;
    }
    const props: ReviewProps117 = { ...made, ctx, proposal, base, current: () => active() && made.current(), close };
    let started: Awaited<ReturnType<typeof acceptFromEditor117>>;
    try {
      started = await acceptFromEditor117(props, option, () => active() && same());
    } catch {
      started = { kind: 'draft' };
    }
    if (!active() || !same()) {
      // Quedó anotada sin pantalla viva (bloqueo, otra cuenta): el borrador abierto ya es viejo y no se vuelve a él.
      if (mountedRef.current) {
        if (started.kind !== 'draft' || started.wrote === true) setOpenedSafe(null);
        if (ticketRef.current === ticket) release();
      }
      return;
    }
    release();
    if (started.kind === 'draft') {
      reviewTokenRef.current += 1;
      const say = (): void => showToast('No se pudo apartar. Vuelve a intentarlo.');
      // Se anotó el envío y se quitó: el borrador se reabre desde lo guardado para que el siguiente guardado no choque
      // con una versión vieja (re-revisión #597, Major 1).
      if (started.wrote === true) {
        if (!openDraft(proposal, true, say)) say();
        return;
      }
      say();
      return;
    }
    if (started.kind === 'waiting') {
      reviewTokenRef.current += 1;
      setOpenedSafe(null);
      openList(false, false, 'Por responder');
      focusRef.current = 'heading';
      showToast(BOOK_WAITING117);
      return;
    }
    const booked = started.base;
    // El formulario de Apartar vuelve tal cual si se aparta otra vez la misma opción del mismo borrador.
    const kept = bookDraftRef.current;
    bookDraftRef.current = kept !== null
      && bookOptionRef.current === option
      && kept.proposal === proposal
      && kept.workshop === ctx.data.workshop
      && kept.session === ctx.data.sessionKey
      ? { ...kept, base: booked }
      : null;
    bookOptionRef.current = option;
    let leaving = false;
    type Left117 = Awaited<ReturnType<typeof undoFromEditor117>>;
    const undo = (latest: ReviewProps117['base'], after: (left: Left117, clear: () => void) => void): void => {
      if (leaving || !active()) return;
      leaving = true;
      setReview((prev) => (prev !== null && prev.fromEditor117 !== undefined
        ? { ...prev, fromEditor117: { ...prev.fromEditor117, leaving: true } }
        : prev));
      void (async () => {
        let left: Left117;
        try {
          left = await undoFromEditor117({ ...props, base: latest }, latest);
        } catch {
          left = 'accepted';
        }
        if (!active()) return;
        const clear = (): void => {
          reviewTokenRef.current += 1;
          setReview(null);
        };
        after(left, clear);
      })();
    };
    const back = (latest: ReviewProps117['base']): void => {
      undo(latest, (left, clear) => {
        // Apartar sigue ocupado hasta que el borrador está listo: no asoma el inicio de Cotizar en medio.
        if (left === 'draft') {
          if (!openDraft(proposal, true, clear)) clear();
          return;
        }
        clear();
        if (left === 'booked') {
          openList(false, false);
          showToast(BOOKED117);
        } else {
          openList(false, false, left === 'waiting' ? 'Por responder' : 'Falta apartar');
          focusRef.current = 'heading';
          showToast(left === 'waiting' ? UNDO_WAITING117 : UNDO_FAILED117);
        }
      });
    };
    // Una pestaña tocada en Apartar también deshace: lo anotado solo queda si se apartó el pedido (revisión #597, M3).
    bookLeaveRef.current = (target: WorkshopTarget117): void => {
      undo(booked, (left, clear) => {
        clear();
        if (left === 'draft') goLeave(target, SAVED117);
        else if (left === 'accepted') goLeave(target, UNDO_FAILED117, 'Falta apartar');
        else if (left === 'waiting') goLeave(target, UNDO_WAITING117, 'Por responder');
        else goLeave(target, BOOKED117);
      });
    };
    setToast(null);
    setOpenedSafe(null);
    focusRef.current = 'book';
    setReview({
      ...props,
      base: booked,
      fromEditor117: { back, bookDraft: bookDraftRef, ...(label !== undefined ? { label } : {}) },
    });
  }, [goLeave, openDraft, openList, setOpenedSafe, showToast]);

  const retryLoad = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current) return;
    void loadDrafts();
  }, [loadDrafts]);

  const receive = useCallback((handoff: Handoff117, current: () => Workspace117 | null): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const input = handoff.input;
    if (input.kind === 'editor' && input.event.kind === 'menu') {
      if (busyRef.current) return;
      const currentState = current();
      const state = currentState ?? handoff.state;
      if (state.page !== 'editor' || state.binding === null) return;
      const quoteId = state.binding.pair.scope.proposal;
      if (quoteId.length === 0) return;
      openQuoteMenu(state, current, quoteId);
      return;
    }
    const editorEventKind = input.kind === 'editor'
      ? String((input.event as { kind?: unknown }).kind ?? '')
      : '';
    if (counterSale117EntryEnabled() && input.kind === 'editor' && /counter|mostrador|store.?sale/i.test(editorEventKind)) {
      if (busyRef.current) return;
      if (canCounterSaleRef.current === false) {
        showToast('Tu cuenta no puede vender en mostrador.');
        return;
      }
      const quoteId = handoff.state.binding?.pair.scope.proposal
        ?? openedRef.current?.state.binding?.pair.scope.proposal
        ?? '';
      if (quoteId.length > 0) {
        const deps = portRef.current.deps;
        void (async () => {
          try {
            const info = await counterQuoteSaleInfo117(deps, quoteId, {
              permission: canCounterSaleRef.current !== false,
            });
            if (!mountedRef.current || lockedRef.current) return;
            if (!canSellCounterQuote117(info)) {
              showToast(counterSale117EligibilityMessage(info.reason));
              return;
            }
            openCounterSale(quoteId, info);
          } catch (error) {
            if (!mountedRef.current || lockedRef.current) return;
            showToast(error instanceof Error && error.message.trim()
              ? error.message
              : counterSale117EligibilityMessage(null));
          }
        })();
      }
      return;
    }
    if (input.kind === 'home') {
      const action = input.action;
      if (action.kind === 'quotes' || action.kind === 'waiting') {
        openList(true, action.kind === 'waiting');
        return;
      }
      if (action.kind === 'quote') {
        if (
          rowsState?.key === ctxRef.current.key &&
          rowsState?.port === portRef.current &&
          rowsState?.rows.some(row => row.id === action.id)
        ) {
          openDraft(action.id);
        } else {
          onHandoffRef.current(handoff);
        }
        return;
      }
      onHandoffRef.current(handoff);
      return;
    }
    // #597 (P-122 S1-R2) · Salir del borrador por «Volver» o por la barra guarda como «Guardar y salir» y va a donde se tocó.
    const leaveTo: Leave117 | null = input.kind === 'navigation' && handoff.state.page === 'editor' && LEAVE_TARGETS117.has(input.target)
      ? input.target
      : input.kind === 'editor' && input.event.kind === 'back' ? 'back' : null;
    if (input.kind === 'editor' || leaveTo !== null) {
      const kind = input.kind === 'editor' ? input.event.kind : 'leave';
      const factory = kind === 'preview' || kind === 'book' ? reviewFactoryRef.current : undefined;
      const preview = kind === 'preview' && factory !== undefined;
      const book = kind === 'book' && factory !== undefined;
      if (kind !== 'save' && !preview && !book && leaveTo === null) {
        onHandoffRef.current(handoff);
        return;
      }
      if (busyRef.current) return;
      if (handoff.state.undo !== null) { showToast('Espera a que termine Deshacer.'); return; }
      // Sin permiso de pedidos el botón no se muestra; si el evento llega igual, no se guarda ni se anota nada.
      if (book && canBookRef.current === false) { showToast('Tu cuenta no puede apartar pedidos.'); return; }
      const label = input.kind === 'editor' && input.event.kind === 'book' ? input.event.value : undefined;
      const portNow = portRef.current;
      const ctxNow = ctxRef.current;
      if (!portNow.current(ctxNow)) return;
      const generation = generationRef.current;
      const key = ctxNow.key;
      const ticket = ++ticketRef.current;
      const openedNow = openedRef.current;
      const base = openedNow !== null && openedNow.baseVersion === baseVersionRef.current && openedNow.key === key
        ? openedNow.base
        : null;
      busyRef.current = true;
      setBusy(true);
      const run = async (): Promise<void> => {
        let saved: SavedWorkspace117 | null;
        try {
          const commit = commitRef.current ?? saveWorkspace117;
          saved = await commit(portNow, handoff.state, current, base);
        } catch {
          saved = null;
        }
        if (ticketRef.current !== ticket) return;
        if (!mountedRef.current) return;
        if (lockedRef.current) {
          busyRef.current = false;
          setBusy(false);
          return;
        }
        const nowCtx = ctxRef.current;
        const nowPort = portRef.current;
        if (generationRef.current !== generation || nowCtx.key !== key || nowPort !== portNow) return;
        if (!nowPort.current(nowCtx)) {
          busyRef.current = false;
          setBusy(false);
          return;
        }
        busyRef.current = false;
        setBusy(false);
        if (saved === null) {
          if (leaveTo !== null) {
            // Salir sin poder guardar: un borrador nuevo sin tocar sale; cualquier otro pregunta (lo perdido no vuelve).
            const fresh = openedNow === null;
            const state = handoff.state;
            if (fresh && untouched117(state)) goLeave(leaveTo, null);
            else {
              const incomplete = (state.binding?.pair.parts ?? []).some((part) => part.recipe.rows.length === 0);
              setLeaveAsk({ leave: leaveTo, fresh, incomplete });
            }
            return;
          }
          showToast('Sin guardar');
          return;
        }
        const binding = saved.state.binding;
        const nextLast = binding !== null && binding !== undefined ? binding.pair.scope.proposal : null;
        if (typeof nextLast === 'string') setLastId(nextLast);
        if ((preview || book) && factory !== undefined) {
          const proposal = typeof nextLast === 'string' ? nextLast : (openedNow?.state.binding?.pair.scope.proposal ?? '');
          setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion: baseVersionRef.current });
          setEditorSeq((seq) => seq + 1);
          setList(null);
          if (book) {
            const option = saved.state.binding?.pair.scope.option ?? '';
            busyRef.current = true;
            setBusy(true);
            void startBook(factory, proposal, option, label, saved.base, ctxNow, portNow, generation, key, ticket);
            return;
          }
          openReview(factory, proposal, saved.base, ctxNow, portNow, generation, key);
          return;
        }
        if (leaveTo !== null) {
          goLeave(leaveTo, SAVED117);
          return;
        }
        setOpenedSafe(null);
        setList({ back: false, waiting: false });
        void loadDrafts();
        showToast(SAVED117);
      };
      void run();
      return;
    }
    onHandoffRef.current(handoff);
  }, [goLeave, loadDrafts, openCounterSale, openDraft, openList, openQuoteMenu, openReview, rowsState, setOpenedSafe, showToast, startBook]);

  useLayoutEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
      ticketRef.current += 1;
      readSeqRef.current += 1;
      busyRef.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    const previousCtx = prevCtxRef.current;
    const previousKey = prevKeyRef.current;
    const previousPort = prevPortRef.current;
    const ctxChanged = previousCtx !== props.ctx || previousKey !== props.ctx.key;
    const keyChanged = previousKey !== props.ctx.key;
    const storeChanged =
      previousPort.deps.store !== props.port.deps.store ||
      previousPort.deps.author !== props.port.deps.author;
    const portChanged = previousPort !== props.port;
    const lockEngaged = props.locked && !prevLockedRef.current;
    const reviewScopeKept = sameReviewScope117(previousCtx, previousPort, props.ctx, props.port);

    prevCtxRef.current = props.ctx;
    prevKeyRef.current = props.ctx.key;
    prevPortRef.current = props.port;
    prevLockedRef.current = props.locked;

    ctxRef.current = props.ctx;
    portRef.current = props.port;
    lockedRef.current = props.locked;
    onHandoffRef.current = props.onHandoff;
    commitRef.current = props.commit;
    reviewFactoryRef.current = props.reviewFactory;

    if (keyChanged || storeChanged) baseVersionRef.current += 1;

    if (ctxChanged || portChanged) {
      generationRef.current += 1;
      ticketRef.current += 1;
      readSeqRef.current += 1;
      if (reviewScopeKept) {
        setReview(prev => prev === null ? null : { ...prev, ctx: props.ctx });
      } else {
        reviewTokenRef.current += 1;
        setReview(null);
      }
      busyRef.current = false;
      setBusy(false);
      setToast(null);
      setLeaveAsk(null);
      setQuoteMenu(null);
      quoteMenuRef.current = null;
      menuOriginRef.current = null;
      setMenuCheck(null);
      setMenuSaving(false);
      menuSavingRef.current = false;
      setLoading(false);
      setFailed(false);
      setRowsState(null);
      if (keyChanged || storeChanged) {
        setLastId(null);
        setOpenedSafe(null);
        if (storeChanged) {
          setList(null);
          setEditorSeq(seq => seq + 1);
        }
      }
    }

    if (lockEngaged) {
      ticketRef.current += 1;
      readSeqRef.current += 1;
      reviewTokenRef.current += 1;
      setReview(null);
      busyRef.current = false;
      setBusy(false);
      setToast(null);
      setLeaveAsk(null);
      setCounterSale(null);
      propsRef.current.onSaleClosed117?.();
      counterSaleOriginRef.current = null;
      setQuoteMenu(null);
      quoteMenuRef.current = null;
      menuOriginRef.current = null;
      setMenuCheck(null);
      setMenuSaving(false);
      menuSavingRef.current = false;
      setLoading(false);
      setFailed(false);
      setRowsState(null);
    }
  }, [props.ctx, props.ctx.key, props.port, props.locked, props.onHandoff, props.commit, props.reviewFactory]);

  useEffect(() => {
    if (props.locked) return;
    void loadDrafts();
  }, [props.ctx, props.ctx.key, props.port, props.locked, loadDrafts]);

  useEffect(() => {
    const token = props.counterSaleCloseToken ?? 0;
    if (token === counterSaleCloseTokenRef.current) return;
    counterSaleCloseTokenRef.current = token;
    setCounterSale(null);
    counterSaleOriginRef.current = null;
    setCounterSaleRefreshKey((key) => key + 1);
    setQuoteMenu(null);
    quoteMenuRef.current = null;
    menuOriginRef.current = null;
    setMenuCheck(null);
    setMenuSaving(false);
    menuSavingRef.current = false;
  }, [props.counterSaleCloseToken]);

  // #624 · El menú real consulta si el borrador ya existe para ofrecer la fila solo cuando corresponde.
  useEffect(() => {
    if (quoteMenu === null) {
      setMenuCheck(null);
      return;
    }
    const quoteId = quoteMenu.quoteId;
    let alive = true;
    const openedNow = openedRef.current;
    const knownSaved = openedNow !== null && openedNow.key === ctxRef.current.key;
    setMenuCheck((previous) => (
      previous !== null && previous.quoteId === quoteId ? previous : { quoteId, saved: knownSaved }
    ));
    void (async () => {
      let saved = false;
      try {
        const record = await portRef.current.deps.store.getRecord('quote', quoteId);
        saved = record !== null && !record.deleted;
      } catch {
        saved = false;
      }
      if (!alive) return;
      setMenuCheck((previous) => (
        previous !== null && previous.quoteId === quoteId && previous.saved === saved
          ? previous
          : { quoteId, saved }
      ));
    })();
    return () => {
      alive = false;
    };
  }, [quoteMenu]);

  // #624 · La hoja y el menú son modales: el fondo queda inerte y el foco no se escapa a la pantalla de atrás.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const main = mainRef.current as unknown as HTMLElement | null;
    const panel = menuPanelRef.current as unknown as HTMLElement | null;
    const toggle = (el: HTMLElement | null, on: boolean): void => {
      if (el === null) return;
      if (on) {
        el.setAttribute('inert', '');
        el.setAttribute('aria-hidden', 'true');
      } else {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      }
    };
    const menuOpen = quoteMenu !== null;
    const saleOpen = counterSale !== null && !props.locked;
    toggle(main, menuOpen || saleOpen);
    toggle(panel, menuOpen && saleOpen);
    return () => {
      toggle(main, false);
      toggle(panel, false);
    };
  }, [quoteMenu !== null, counterSale !== null, props.locked]);

  // #624 · Al abrir el menú desde ⋮ el foco entra en la opción (o en el propio panel si aún no hay fila).
  useEffect(() => {
    if (quoteMenu === null || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const hasRaf = typeof requestAnimationFrame === 'function';
    let cancelled = false;
    let frame = 0;
    let placed = false;
    let tries = 0;
    const place = (): void => {
      if (cancelled) return;
      const panel = menuPanelRef.current as unknown as HTMLElement | null;
      if (panel === null) return;
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      const row = panel.querySelector<HTMLElement>('[data-testid="counter-sale-117-menu-entry"]');
      const close = panel.querySelector<HTMLElement>('[data-testid="quote-menu-close-117"]');
      const active = document.activeElement;
      if (row !== null) {
        if (!placed || active === panel || active === close || active === document.body || active === null) {
          row.focus();
          placed = true;
        }
        return;
      }
      if (placed && isHTMLElement117(active) && panel.contains(active)) {
        if (tries < 10 && hasRaf) {
          tries += 1;
          frame = requestAnimationFrame(place);
        }
        return;
      }
      const target = close ?? panel;
      if (target === panel && !panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      target.focus();
      placed = true;
      if (tries < 10 && hasRaf) {
        tries += 1;
        frame = requestAnimationFrame(place);
      }
    };
    place();
    return () => {
      cancelled = true;
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [quoteMenu !== null]);

  // #624 · Si la fila se actualiza o desaparece, el foco modal nunca cae al fondo: vuelve a la fila o al panel.
  useEffect(() => {
    if (quoteMenu === null || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const panel = menuPanelRef.current as unknown as HTMLElement | null;
    if (panel === null) return;
    let frame = 0;
    const keepFocusInside = (): void => {
      if (counterSaleRef.current !== null) return;
      const active = document.activeElement;
      if (isHTMLElement117(active) && panel.contains(active)) return;
      const row = panel.querySelector<HTMLElement>('[data-testid="counter-sale-117-menu-entry"]');
      const close = panel.querySelector<HTMLElement>('[data-testid="quote-menu-close-117"]');
      const target = row ?? close ?? panel;
      if (target === panel && !panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      target.focus();
    };
    const schedule = (): void => {
      if (typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(keepFocusInside);
      else keepFocusInside();
    };
    const onFocusOut = (event: FocusEvent): void => {
      if (counterSaleRef.current !== null || menuSavingRef.current) return;
      const next = event.relatedTarget;
      if (isNode117(next) && panel.contains(next)) return;
      schedule();
    };
    panel.addEventListener('focusout', onFocusOut);
    const observer = typeof MutationObserver === 'function'
      ? new MutationObserver(() => { schedule(); })
      : null;
    observer?.observe(panel, { childList: true, subtree: true });
    return () => {
      panel.removeEventListener('focusout', onFocusOut);
      observer?.disconnect();
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [quoteMenu !== null]);

  // #624 · Escape cierra el menú y Tab/Shift+Tab recorre solo sus acciones; con P-129 abierta manda la hoja.
  useEffect(() => {
    if (quoteMenu === null || Platform.OS !== 'web' || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (counterSaleRef.current !== null) return;
      if (event.key === 'Escape') {
        if (menuSavingRef.current || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        closeQuoteMenu();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = menuPanelRef.current as unknown as HTMLElement | null;
      if (panel === null) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])',
      )).filter((el) => !el.hasAttribute('disabled')
        && el.getAttribute('aria-disabled') !== 'true'
        && el.closest('[inert]') === null);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const active = document.activeElement;
      const index = isHTMLElement117(active) ? focusables.indexOf(active) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          focusables[focusables.length - 1]!.focus();
        }
      } else if (index === -1 || index === focusables.length - 1) {
        event.preventDefault();
        focusables[0]!.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [quoteMenu !== null, closeQuoteMenu]);

  // #597 · Regla 08 de avisos breves: con el borrador a la vista el aviso no tapa su pie; se apoya justo encima.
  useLayoutEffect(() => {
    if (toast === null || Platform.OS !== 'web' || typeof document === 'undefined' || typeof document.querySelector !== 'function') {
      setToastBottom(null);
      return;
    }
    const root = rootRef.current as unknown as HTMLElement | null;
    const foot = document.querySelector('[data-testid="editor-footer"]');
    if (root === null || typeof root.getBoundingClientRect !== 'function' || foot === null || !root.contains(foot)) {
      setToastBottom(null);
      return;
    }
    const space = root.getBoundingClientRect().bottom - foot.getBoundingClientRect().top + 8;
    setToastBottom(Number.isFinite(space) && space > 96 ? space : null);
  }, [toast]);

  useEffect(() => {
    if (toast === null || props.locked) return;
    const timer = setTimeout(() => {
      setToast((cur) => (cur !== null && cur.id === toast.id ? null : cur));
    }, 3000);
    return () => clearTimeout(timer);
  }, [toast, props.locked]);

  // #597 · Regla 9: el foco va a la pantalla nueva (Apartar, el borrador o el título del destino) y no al inicio.
  useEffect(() => {
    const want = focusRef.current;
    if (want === null || props.locked || Platform.OS !== 'web') return;
    const hasRaf = typeof requestAnimationFrame === 'function';
    let frames = 0;
    let frame = 0;
    const tick = (): void => {
      if (focusRef.current !== want) return;
      const root = rootRef.current as unknown as HTMLElement | null;
      let el: HTMLElement | null = null;
      let deferForMenuRow = false;
      if (want === 'menu' && quoteMenuRef.current !== null) {
        const panel = menuPanelRef.current as unknown as HTMLElement | null;
        if (panel !== null) {
          const origin = counterSaleOriginRef.current;
          if (origin !== null && origin.isConnected && panel.contains(origin)) el = origin;
          if (el === null) el = panel.querySelector<HTMLElement>('[data-testid="counter-sale-117-menu-entry"]');
          if (el === null && hasRaf && frames < 30) deferForMenuRow = true;
          if (!deferForMenuRow && el === null) {
            el = panel.querySelector<HTMLElement>('[data-testid="quote-menu-close-117"]');
            if (el === null) {
              if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
              el = panel;
            }
          }
        }
      } else if (want === 'menu' || want === 'editorMenu') {
        const origin = want === 'menu' ? counterSaleOriginRef.current : menuOriginRef.current;
        if (origin !== null && origin.isConnected && origin !== document.body && origin !== document.documentElement) el = origin;
      }
      if (deferForMenuRow) {
        frames += 1;
        frame = requestAnimationFrame(tick);
        return;
      }
      if (el === null && root !== null && typeof root.querySelector === 'function') {
        el = root.querySelector<HTMLElement>(FOCUS117[want]);
      }
      if (el !== null) {
        focusRef.current = null;
        if (want === 'menu') counterSaleOriginRef.current = null;
        if (want === 'editorMenu') menuOriginRef.current = null;
        const originControl = (want === 'menu' || want === 'editorMenu') && (
          el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'INPUT'
          || el.tagName === 'TEXTAREA' || el.getAttribute('role') === 'button'
        );
        if (!originControl && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
        el.focus();
        return;
      }
      frames += 1;
      if (frames < 60 && hasRaf) frame = requestAnimationFrame(tick);
      else focusRef.current = null;
    };
    tick();
    return () => {
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  });

  const rows = rowsState !== null && rowsState.key === props.ctx.key && rowsState.port === props.port
    ? rowsState.rows
    : EMPTY_DRAFTS117;

  const answering = review !== null && review.base.sent117 != null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current() ? review : null;

  const rawScale = props.textScale;
  const scale = Platform.OS === 'web' && typeof rawScale === 'number' && Number.isFinite(rawScale) && rawScale > 0
    ? rawScale
    : 1;
  const menuQuoteId = quoteMenu?.quoteId ?? '';
  const menuRecordSaved = quoteMenu !== null && (
    menuCheck !== null && menuCheck.quoteId === menuQuoteId
      ? menuCheck.saved
      : openedRef.current !== null && openedRef.current.key === props.ctx.key
  );
  const menuPending = quoteMenu !== null && !menuRecordSaved && props.canCounterSale117 !== false;
  const menuBg = props.night ? '#101C2C' : '#FFF9EF';
  const menuInk = props.night ? '#FFF9EF' : '#153253';
  const menuBorder = props.night ? '#94A3B8' : '#5B6B7E';
  const menuCloseBg = props.night ? '#1B2A3D' : '#FFFFFF';

  return (
    <View
      ref={rootRef}
      style={[styles.root, props.locked ? { display: 'none' } : null]}
      pointerEvents={props.locked ? 'none' : 'auto'}
      accessibilityElementsHidden={props.locked}
      importantForAccessibility={props.locked ? 'no-hide-descendants' : 'auto'}
    >
      <View ref={mainRef} style={styles.main}>
      {list !== null || answering !== null ? (
        <WorkshopFrame117
          current="home"
          onOpen={(target) => {
            if (lockedRef.current) return;
            if (answering !== null && answering.fromEditor117 !== undefined && bookLeaveRef.current !== null) {
              // Solo una salida real deshace; lo que la entrada aún no abre (la cuenta) se queda en Apartar.
              if (LEAVE_TARGETS117.has(target)) bookLeaveRef.current(target);
              else showToast(UNAVAILABLE117);
              return;
            }
            if (answering !== null) {
              reviewTokenRef.current += 1;
              setReview(null);
            }
            if (target === 'home') {
              if (answering !== null) openList(true, true);
              else goHome();
              return;
            }
            ticketRef.current += 1;
            busyRef.current = false;
            setBusy(false);
            onHandoffRef.current({
              input: { kind: 'navigation', target },
              state: begin117(ctxRef.current),
            });
          }}
          night={props.night}
          reducedMotion={props.reducedMotion}
          textScale={props.textScale ?? 1}
          accountName={props.accountName}
          alerts={props.alerts}
          late={props.late}
        >
          {answering !== null ? (
            <Answer117 {...answering} />
          ) : list !== null ? (
            <DraftList117
              rows={rows}
              lastId={lastId}
              night={props.night}
              textScale={props.textScale ?? 1}
              back={list.back}
              waiting={list.waiting}
              {...(list.filter !== undefined ? { filter: list.filter } : {})}
              loading={loading}
              failed={failed}
              onRetry={retryLoad}
              onFilter={(filter) => {
                if (busyRef.current) { ticketRef.current += 1; busyRef.current = false; setBusy(false); }
                // «Volver» del borrador regresa a la pestaña de la lista que la florista eligió (revisión #597, m2).
                if (filter !== undefined) setList((prev) => (prev !== null ? { ...prev, filter } : prev));
              }}
              onHome={goHome}
              onPick={openDraft}
            />
          ) : null}
        </WorkshopFrame117>
      ) : (
        <QuoteWorkspace117
          key={editorSeq}
          {...props}
          initialEditor={opened?.state}
          busy={busy}
          drafts={rows}
          onDesk={receive}
        />
      )}
      </View>
      {quoteMenu !== null && !props.locked ? (
        <View style={[styles.menuOverlay, props.night ? { backgroundColor: 'rgba(0,0,0,.72)' } : null]}>
          <Pressable
            accessible={false}
            focusable={false}
            importantForAccessibility="no-hide-descendants"
            onPress={closeQuoteMenu}
            style={StyleSheet.absoluteFill}
          />
          <View
            ref={menuPanelRef}
            testID={COUNTER_SALE_117_MENU}
            accessibilityLabel="Opciones de cotización"
            accessibilityViewIsModal
            style={[styles.menuPanel, { backgroundColor: menuBg, borderColor: menuBorder }]}
          >
            <View style={styles.menuHeader}>
              <Text
                accessibilityRole="header"
                allowFontScaling={Platform.OS !== 'web'}
                style={[
                  styles.menuTitle,
                  {
                    color: menuInk,
                    fontFamily: fontsLoaded ? 'Caslon400' : undefined,
                    fontSize: 24 * scale,
                    lineHeight: 30 * scale,
                  },
                ]}
              >
                Opciones de cotización
              </Text>
              <Pressable
                testID="quote-menu-close-117"
                accessibilityRole="button"
                accessibilityLabel="Cerrar menú"
                accessibilityState={{ disabled: menuSaving }}
                disabled={menuSaving}
                onPress={closeQuoteMenu}
                style={({ pressed }) => [
                  styles.menuClose,
                  {
                    backgroundColor: menuCloseBg,
                    borderColor: menuBorder,
                    opacity: menuSaving ? 0.5 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text
                  allowFontScaling={Platform.OS !== 'web'}
                  style={{
                    color: menuInk,
                    fontFamily: fontsLoaded ? 'Jakarta600' : undefined,
                    fontSize: 14 * scale,
                    lineHeight: 19 * scale,
                    fontWeight: '600',
                    textAlign: 'center',
                  }}
                >
                  Cerrar
                </Text>
              </Pressable>
            </View>
            <CounterSaleMenuEntry117
              port={props.port}
              quoteId={quoteMenu.quoteId}
              permission={props.canCounterSale117 !== false}
              refreshKey={counterSaleRefreshKey}
              disabled={menuSaving || busy}
              night={props.night}
              textScale={props.textScale ?? 1}
              pending={menuPending}
              onOpenPending={openCounterSaleFromMenu}
              onOpen={(info) => {
                if (!mountedRef.current || lockedRef.current || busyRef.current) return;
                openCounterSale(info.quoteId || quoteMenu.quoteId, info);
              }}
            />
          </View>
        </View>
      ) : null}
      {answering === null && review !== null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current() ? (
        <ReviewQuote117 {...review} />
      ) : null}
      {leaveAsk !== null && !props.locked ? (
        <LeaveSheet117
          night={props.night}
          textScale={props.textScale ?? 1}
          fresh={leaveAsk.fresh}
          incomplete={leaveAsk.incomplete}
          onStay={() => setLeaveAsk(null)}
          onLeave={() => {
            const ask = leaveAsk;
            setLeaveAsk(null);
            goLeave(ask.leave, null);
          }}
        />
      ) : null}
      {!props.locked && toast !== null ? (
        <View
          pointerEvents="none"
          style={[
            styles.toast,
            toast.text === 'Espera a que termine Deshacer.'
              ? { top: 80, bottom: undefined }
              : toastBottom !== null ? { bottom: toastBottom } : null,
          ]}
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          accessibilityLabel={toast.text}
        >
          <Text
            allowFontScaling={Platform.OS !== 'web'}
            style={[
              styles.toastText,
              {
                fontFamily: fontsLoaded ? 'Jakarta600' : undefined,
                fontSize: 14 * scale,
                lineHeight: 20 * scale,
              },
            ]}
          >
            {toast.text}
          </Text>
        </View>
      ) : null}
      {counterSale117EntryEnabled() && counterSale !== null && !props.locked ? (
        <CounterSale117
          key={`${counterSale.quoteId}:${counterSale.key}`}
          port={props.port}
          quoteId={counterSale.quoteId}
          permission={props.canCounterSale117 !== false}
          scope={`${props.ctx.data.workshop}:${props.ctx.data.sessionKey}`.length > 0
            ? `${props.ctx.data.workshop}:${props.ctx.data.sessionKey}`.slice(0, 120)
            : 'default'}
          nextId={props.nextId}
          {...(props.runCounterSale117 !== undefined ? { run: props.runCounterSale117 } : {})}
          night={props.night}
          textScale={props.textScale ?? 1}
          onClose={closeCounterSale}
          onConfirmed={(order) => {
            propsRef.current.onSaleOrder117?.(order.id, order.quoteId || counterSale.quoteId);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  main: {
    flex: 1,
  },
  menuOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 30,
    elevation: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(19,46,82,.5)',
  },
  menuPanel: {
    width: '100%',
    maxWidth: 480,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  menuHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  menuTitle: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  menuClose: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    maxWidth: '92%',
    bottom: 96,
    zIndex: 20,
    elevation: 8,
    borderRadius: 15,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: TOAST_INK117,
  },
  toastText: {
    color: TOAST_CREAM117,
    textAlign: 'center',
  },
});
