import type * as React from 'react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { DraftList117 } from './DraftList117';
import { QuoteWorkspace117 } from './QuoteWorkspace117';
import { WorkshopFrame117 } from './WorkshopFrame117';
import { listDrafts117 } from '../quote/listDrafts117';
import type { DraftRow117 } from '../quote/listDrafts117';
import { reopenWorkspace117, saveWorkspace117 } from '../quote/saveWorkspace117';
import type { SavedWorkspace117 } from '../quote/saveWorkspace117';
import { loadSentBase117 } from '../quote/saveEditor117';
import type { Port117 } from '../quote/saveEditor117';
import { begin117 } from '../quote/workspace117';
import type { Handoff117, Workspace117 } from '../quote/workspace117';
import { ReviewQuote117 } from './ReviewQuote117';
import { Answer117 } from './Answer117';
import type { ReviewProps117 } from './reviewProps117';
import { sameReviewScope117, type ReviewFactory117 } from '../shell/reviewFactory117';

type QuoteDeskProps117 = React.ComponentProps<typeof QuoteWorkspace117> & { port: Port117; commit?: typeof saveWorkspace117; reviewFactory?: ReviewFactory117; initialList?: boolean };
type ListMode117 = { back: boolean; waiting: boolean };
type Opened117 = {
  state: Workspace117;
  base: SavedWorkspace117['base'];
  key: string;
  baseVersion: number;
};
type Feed117 = { key: string; port: Port117; rows: DraftRow117[] };
type Toast117 = { id: number; text: string };

const EMPTY_DRAFTS117: DraftRow117[] = [];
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
  const [list, setList] = useState<ListMode117 | null>(props.initialList ? { back: true, waiting: false } : null);
  const [opened, setOpened] = useState<Opened117 | null>(null);
  const [editorSeq, setEditorSeq] = useState(0);
  const [rowsState, setRowsState] = useState<Feed117 | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState<Toast117 | null>(null);
  const [review, setReview] = useState<ReviewProps117 | null>(null);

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

  const openList = useCallback((back: boolean, waiting: boolean): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) return;
    ticketRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setOpenedSafe(null);
    setList({ back, waiting });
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
    setReview({ ...made, port, ctx, proposal, base, current: () => active() && made.current(), close });
    return true;
  }, [openList]);

  const openDraft = useCallback((id: string): void => {
    if (id.length === 0) return;
    if (!mountedRef.current || lockedRef.current || busyRef.current) return;
    const ctx = ctxRef.current;
    const port = portRef.current;
    if (!port.current(ctx)) return;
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
      setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion });
      setLastId(id);
      setEditorSeq((seq) => seq + 1);
      setList(null);
    };
    void run();
  }, [openReview, setOpenedSafe, showToast]);

  const goHome = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current) return;
    ticketRef.current += 1;
    busyRef.current = false;
    setBusy(false);
    setOpenedSafe(null);
    setList(null);
    setEditorSeq((seq) => seq + 1);
  }, [setOpenedSafe]);

  const retryLoad = useCallback((): void => {
    if (!mountedRef.current || lockedRef.current) return;
    void loadDrafts();
  }, [loadDrafts]);

  const receive = useCallback((handoff: Handoff117, current: () => Workspace117 | null): void => {
    if (!mountedRef.current || lockedRef.current) return;
    const input = handoff.input;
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
    if (input.kind === 'editor') {
      const event = input.event;
      const factory = event.kind === 'preview' ? reviewFactoryRef.current : undefined;
      const preview = event.kind === 'preview' && factory !== undefined;
      if (event.kind !== 'save' && !preview) {
        onHandoffRef.current(handoff);
        return;
      }
      if (busyRef.current) return;
      if (handoff.state.undo !== null) { showToast('Espera a que termine Deshacer.'); return; }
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
          showToast('Sin guardar');
          return;
        }
        const binding = saved.state.binding;
        const nextLast = binding !== null && binding !== undefined ? binding.pair.scope.proposal : null;
        if (typeof nextLast === 'string') setLastId(nextLast);
        if (preview && factory !== undefined) {
          const proposal = typeof nextLast === 'string' ? nextLast : (openedNow?.state.binding?.pair.scope.proposal ?? '');
          setOpenedSafe({ state: saved.state, base: saved.base, key, baseVersion: baseVersionRef.current });
          setEditorSeq((seq) => seq + 1);
          setList(null);
          openReview(factory, proposal, saved.base, ctxNow, portNow, generation, key);
          return;
        }
        setOpenedSafe(null);
        setList({ back: false, waiting: false });
        void loadDrafts();
        showToast('Borrador guardado en Mis cotizaciones');
      };
      void run();
      return;
    }
    onHandoffRef.current(handoff);
  }, [loadDrafts, openDraft, openList, openReview, rowsState, setOpenedSafe, showToast]);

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
        setReview(prev => prev === null ? null : { ...prev, ctx: props.ctx, port: props.port });
      } else {
        reviewTokenRef.current += 1;
        setReview(null);
      }
      busyRef.current = false;
      setBusy(false);
      setToast(null);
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
    if (toast === null || props.locked) return;
    const timer = setTimeout(() => {
      setToast((cur) => (cur !== null && cur.id === toast.id ? null : cur));
    }, 3000);
    return () => clearTimeout(timer);
  }, [toast, props.locked]);

  const rows = rowsState !== null && rowsState.key === props.ctx.key && rowsState.port === props.port
    ? rowsState.rows
    : EMPTY_DRAFTS117;

  const answering = review !== null && review.base.sent117 != null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current() ? review : null;

  const rawScale = props.textScale;
  const scale = Platform.OS === 'web' && typeof rawScale === 'number' && Number.isFinite(rawScale) && rawScale > 0
    ? rawScale
    : 1;

  return (
    <View
      style={[styles.root, props.locked ? { display: 'none' } : null]}
      pointerEvents={props.locked ? 'none' : 'auto'}
      accessibilityElementsHidden={props.locked}
      importantForAccessibility={props.locked ? 'no-hide-descendants' : 'auto'}
    >
      {list !== null || answering !== null ? (
        <WorkshopFrame117
          current="home"
          onOpen={(target) => {
            if (lockedRef.current) return;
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
              loading={loading}
              failed={failed}
              onRetry={retryLoad}
              onFilter={() => { if (busyRef.current) { ticketRef.current += 1; busyRef.current = false; setBusy(false); } }}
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
      {answering === null && review !== null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current() ? (
        <ReviewQuote117 {...review} />
      ) : null}
      {!props.locked && toast !== null ? (
        <View
          pointerEvents="none"
          style={[styles.toast, toast.text === 'Espera a que termine Deshacer.' && { top: 80, bottom: undefined }]}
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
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
