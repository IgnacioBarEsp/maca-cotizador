import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { DraftList117, type DraftFilter117 } from './DraftList117';
const DraftListWeb = DraftList117 as unknown as (props: any) => any;
import { LeaveSheet117 } from './LeaveSheet117';
import { QuoteWorkspace117 } from './QuoteWorkspace117';
import { readOrders } from '../order/repository';
import { ReviewQuote117 } from './ReviewQuote117';
import { SentQuoteScene118 } from './SentQuoteScene118.web';
import { Answer117 } from './Answer117';
import { CounterSale117 } from './CounterSale117';
import { CounterSaleMenuEntry117 } from './CounterSaleMenuEntry117';
import { WorkshopFrame117 } from './WorkshopFrame117.web';
import { QuoteMotion118 } from './QuoteMotion118.web';
import { begin117 } from '../quote/workspace117';
import { sameReviewScope117 } from '../shell/reviewFactory117';
import { alcanceCotizacion118 } from './quoteIntent118';
import { COUNTER_SALE_117_MENU } from './counterSale117Contract';
import {
  useQuoteDeskController117,
  type QuoteDeskProps117,
  QUOTE_DESK_DISCARD_117_LABELS,
  QUOTE_DESK_DISCARD_117_MENU_ENTRY,
  QUOTE_DESK_DISCARD_117_SHEET,
  QUOTE_DESK_DISCARD_117_CONFIRM,
  QUOTE_DESK_DISCARD_117_BACK,
  QUOTE_DESK_DISCARD_117_MESSAGE,
  QUOTE_DESK_DISCARD_117_NOTICE,
  QUOTE_DESK_DISCARD_117_UNDO,
  QUOTE_DESK_DISCARD_117_CLOSE,
} from './useQuoteDeskController117';
export * from './useQuoteDeskController117';

const LEAVE_TARGETS117: ReadonlySet<string> = new Set(['home', 'agenda', 'clients', 'more', 'alerts']);
const UNAVAILABLE117 = 'Esta función aún no está disponible.';

type MenuIconId118 = 'flower' | 'copy' | 'down' | 'print' | 'pen' | 'trash';

function MenuIcon118({ id }: { id: MenuIconId118 }): ReactElement {
  if (id === 'flower') {
    return (
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="2.2" />
        <g>
          <ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" />
          <ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(72 12 12)" />
          <ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(144 12 12)" />
          <ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(216 12 12)" />
          <ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(288 12 12)" />
        </g>
      </svg>
    );
  }
  if (id === 'copy') {
    return (
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="8" y="8" width="12" height="12" rx="1.5" />
        <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
      </svg>
    );
  }
  if (id === 'down') {
    return (
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14" />
      </svg>
    );
  }
  if (id === 'print') {
    return (
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 9V3.5h10V9M7 17H4.5V10a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v7H17" />
        <rect x="7" y="14" width="10" height="6.5" />
      </svg>
    );
  }
  if (id === 'pen') {
    return (
      <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />
      </svg>
    );
  }
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 7h14M10 7V4.5h4V7m-7 0 1 13h8l1-13M10 11v6M14 11v6" />
    </svg>
  );
}

export function QuoteDesk117(props: QuoteDeskProps117) {
  const scopeRef = useRef({ store: props.port.deps.store, author: props.port.deps.author, serial: 0 });
  if (scopeRef.current.store !== props.port.deps.store || scopeRef.current.author !== props.port.deps.author) {
    scopeRef.current.store = props.port.deps.store;
    scopeRef.current.author = props.port.deps.author;
    scopeRef.current.serial += 1;
  }
  const scopeKey = JSON.stringify([props.ctx.data.workshop, props.ctx.data.sessionKey, scopeRef.current.serial]);
  return <QuoteDeskWebBody117 key={scopeKey} desk={props} />;
}

function DiscardSheetWeb117({
  busy, pending, message, onBack, onDiscard,
}: {
  busy: boolean; pending: boolean; message: string | null; onBack: () => void; onDiscard: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) { event.preventDefault(); onBack(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [busy, onBack]);
  const overlay: CSSProperties = { position: 'fixed', inset: 0, zIndex: 70, background: 'rgba(24,40,58,.42)', display: 'grid', placeItems: 'center', padding: 16 };
  const sheet: CSSProperties = { width: '100%', maxWidth: 440, background: 'var(--m118-raised)', color: 'var(--m118-ink)', border: '1px solid var(--m118-rule)', borderRadius: 24, padding: 20, display: 'grid', gap: 14, fontFamily: 'var(--m118-sans)' };
  const btn: CSSProperties = { minHeight: 48, borderRadius: 14, border: '1px solid var(--m118-rule2)', background: 'none', color: 'var(--m118-ink)', padding: '10px 14px', fontWeight: 600, fontFamily: 'var(--m118-sans)' };
  return (
    <div style={overlay} role="presentation" onClick={(e) => { if (e.target === e.currentTarget && !busy) onBack(); }}>
      <div style={sheet} role="dialog" aria-modal="true" aria-label="Descartar el borrador" data-testid={QUOTE_DESK_DISCARD_117_SHEET}>
        <h2 style={{ fontFamily: 'var(--m118-serif)', fontSize: 24, fontWeight: 400, margin: 0 }}>¿Descartar el borrador?</h2>
        <p style={{ margin: 0 }}>Se quitará de Mis cotizaciones.</p>
        {message ? <p style={{ margin: 0, color: 'var(--m118-red)', fontWeight: 600 }} data-testid={QUOTE_DESK_DISCARD_117_MESSAGE}>{message}</p> : null}
        <div style={{ display: 'grid', gap: 8 }}>
          <button type="button" style={{ ...btn, background: 'var(--m118-fill)', color: 'var(--m118-fillInk)', borderColor: 'transparent' }} disabled={busy || pending} onClick={onDiscard} data-testid={QUOTE_DESK_DISCARD_117_CONFIRM}>
            {busy || pending ? 'Descartando…' : 'Descartar'}
          </button>
          <button type="button" style={btn} disabled={busy} onClick={onBack} data-testid={QUOTE_DESK_DISCARD_117_BACK}>Volver</button>
        </div>
      </div>
    </div>
  );
}

function DiscardNoticeWeb117({
  label, actionLabel, message, pending, busy, onAction, testID, actionTestID,
}: {
  label: string; actionLabel: string; message: string | null; pending: boolean; busy: boolean;
  onAction: () => void; testID: string; actionTestID: string;
}) {
  return (
    <div role="status" aria-live="polite" data-testid={testID} style={{ position: 'fixed', left: 16, right: 16, bottom: 92, zIndex: 75, margin: '0 auto', maxWidth: 640, background: 'var(--m118-toast)', color: 'var(--m118-toastInk)', borderRadius: 12, padding: '10px 14px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, fontFamily: 'var(--m118-sans)' }}>
      <span style={{ fontWeight: 600 }}>{label}</span>
      {message ? <span style={{ fontSize: 13 }}>{message}</span> : null}
      <button type="button" data-testid={actionTestID} disabled={pending || busy} onClick={onAction} style={{ marginLeft: 'auto', minHeight: 44, background: 'none', border: 0, color: 'var(--m118-toastLink)', fontWeight: 600, fontFamily: 'var(--m118-sans)' }}>
        {actionLabel}
      </button>
    </div>
  );
}

function useHomeQuick117(desk: QuoteDeskProps117): { sold: Readonly<Record<string, number>>; order: readonly string[] } | undefined {
  const hasOrders = desk.homeOrders !== undefined;
  const snapshot = desk.homeOrders?.snapshot;
  const [quick, setQuick] = useState<{ sold: Readonly<Record<string, number>>; order: readonly string[] } | undefined>(undefined);
  useEffect(() => {
    if (desk.locked || !hasOrders) {
      setQuick(undefined);
      return undefined;
    }
    let alive = true;
    void (async () => {
      try {
        const records = await desk.port.deps.store.listRecords();
        if (!alive) return;
        const sold: Record<string, number> = {};
        const { orders } = readOrders([...records]);
        for (const order of orders) {
          if (order.state === 'cancelado' || order.practice || order.cancelledAt118 || !order.modelId) continue;
          sold[order.modelId] = (sold[order.modelId] ?? 0) + 1;
        }
        const order = records
          .filter((record) => record.entity === 'model' && !record.deleted)
          .slice()
          .sort((a, b) => {
            const sa = a.seq > 0 ? a.seq : Number.MAX_SAFE_INTEGER;
            const sb = b.seq > 0 ? b.seq : Number.MAX_SAFE_INTEGER;
            return sa - sb || a.id.localeCompare(b.id);
          })
          .map((record) => record.id);
        if (alive) setQuick({ sold, order });
      } catch {
        if (alive) setQuick(undefined);
      }
    })();
    return () => { alive = false; };
  }, [desk.locked, hasOrders, desk.port, desk.ctx.key, snapshot]);
  return quick;
}

function QuoteDeskWebBody117({ desk }: { desk: QuoteDeskProps117 }) {
  const props = desk;
  const homeQuick = useHomeQuick117(props);
  const h = useQuoteDeskController117({ ...desk, seasonOptIn117: true, webSaveToHome117: true });
  const {
    list, answering, rows, lastId, loading, failed, retryLoad, goHome, archiveRow118,
    moveRowToBin118, undoMoveRow118, beginQuoteIntent, openDraft, cancelQuoteIntent,
    showToast, goLeave, closeQuoteMenu, menuSaving, menuBg, menuInk, menuBorder,
    menuCloseBg, scale, openSaveModelFromMenu, openCounterSaleFromMenu,
    openDetailsFromMenu, runQuoteMenuExport,
    discardMenuReady, openDiscardConfirm, counterSale, closeCounterSale, review,
    finishCopyIntent, finishShareIntent, openCounterSale, discardConfirm,
    closeDiscardConfirm, confirmDiscard117, discardUndo, undoDiscard117, leaveAsk,
    toast, toastBottom, menuPanelRef, clearWorkspaceCommand, receive, homeGestos118,
    setLeaveAsk, setReview, setList, setBusy, counterSaleRefreshKey, menuPending,
    workspaceCommand, answerShareIntent, reviewCopyIntent, quoteMenu, opened,
    editorSeq, rootRef, mainRef, busy, pedidosInicio, rowsState, quoteMenuRef,
  } = h;

  const [sentShareFor, setSentShareFor] = useState<unknown>(null);
  const [sentMenuFor, setSentMenuFor] = useState<unknown>(null);
  const [sentAnswerFor, setSentAnswerFor] = useState<unknown>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({ top: 62, right: 8 });

  useLayoutEffect(() => {
    if (quoteMenu === null || props.locked) return undefined;
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;
    const update = (): void => {
      const buttons = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="editor-menu"]'));
      const kebab = buttons.find((node) => node.offsetParent !== null) ?? buttons[0] ?? null;
      if (kebab === null) {
        setMenuPos({ top: 62, right: 8 });
        return;
      }
      const rect = kebab.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 4,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [quoteMenu !== null, props.locked]);

  useEffect(() => {
    if (!props.locked) return;
    setReview(null);
    setSentShareFor(null);
    setSentMenuFor(null);
    setSentAnswerFor(null);
  }, [props.locked, setReview]);

  useEffect(() => {
    if (review !== null) return;
    setSentShareFor(null);
    setSentMenuFor(null);
    setSentAnswerFor(null);
  }, [review]);

  useEffect(() => {
    if (sentMenuFor === null) return undefined;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setSentMenuFor(null);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [sentMenuFor]);

  const reviewScopeOk = review !== null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current();
  const showSentScene = reviewScopeOk && review !== null && review.base.status === 'enviada' && review.fromEditor117 === undefined;

  const sentMenuOverlay: CSSProperties = { position: 'fixed', inset: 0, zIndex: 82, background: props.night ? 'rgba(0,0,0,.72)' : 'rgba(24,40,58,.42)', display: 'grid', placeItems: 'center', padding: 16 };
  const sentMenuPanel: CSSProperties = { position: 'relative', zIndex: 1, width: '100%', maxWidth: 416, background: menuBg, color: menuInk, border: `1px solid ${menuBorder}`, borderRadius: 20, padding: 18, display: 'grid', gap: 10, fontFamily: 'var(--m118-sans)' };
  const menuEntry: CSSProperties = { minHeight: 48, border: `1px solid ${menuInk}`, borderRadius: 14, background: props.night ? '#243447' : '#FFFFFF', color: menuInk, padding: '10px 14px', textAlign: 'left', fontWeight: 600, fontFamily: 'var(--m118-sans)' };
  const menuLayerVars = {
    ['--t' as string]: String(scale),
    ['--raised' as string]: props.night ? '#263946' : '#fffdf8',
    ['--ink' as string]: props.night ? '#f2e6d2' : '#183551',
    ['--hover' as string]: props.night ? '#2c4250' : '#f3ede2',
    ['--rule' as string]: props.night ? '#3b4f5c' : '#e1d9ca',
    ['--focus' as string]: props.night ? '#c8dfee' : '#204766',
    ['--fBody' as string]: '"MFranklin","Segoe UI",system-ui,sans-serif',
  } as CSSProperties;

  const draftPhotoMap = new Map<string, string>();
  if (props.homePhotos !== undefined) {
    const norm = (value: string): string => {
      try { return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim(); }
      catch { return value.toLowerCase().trim(); }
    };
    const byName = new Map<string, string>();
    for (const bouquet of props.ctx.data.bouquets) byName.set(norm(bouquet.name), bouquet.id);
    for (const row of rows) {
      const direct = props.homePhotos.get(row.id);
      const name = row.title.split('·')[0]?.trim() ?? '';
      const bouquetId = byName.get(norm(name));
      const uri = direct ?? (bouquetId !== undefined ? props.homePhotos.get(bouquetId) : undefined);
      if (uri !== undefined) draftPhotoMap.set(row.id, uri);
    }
  }

  const answerModel = answering !== null && !showSentScene ? answering : null;
  const showReviewOverlay = reviewScopeOk && review !== null && (answering === null || showSentScene);

  const root = (
    <div
      ref={(el) => { rootRef.current = el; }}
      style={props.locked ? { display: 'none' } : { display: 'contents' }}
      data-testid="quote-desk-root"
    >
      <div
        ref={(el) => { mainRef.current = el; }}
        style={{ display: 'contents' }}
        data-testid="quote-desk-main"
      >
        {showSentScene && review !== null ? (
          <WorkshopFrame117
            current="home"
            onOpen={(target) => {
              if (h.lockedRef.current) return;
              cancelQuoteIntent();
              setSentMenuFor(null);
              setSentShareFor(null);
              setSentAnswerFor(null);
              review.close('sent');
              if (target === 'home') {
                goHome();
                return;
              }
              h.ticketRef.current += 1;
              h.busyRef.current = false;
              setBusy(false);
              h.onHandoffRef.current({
                input: { kind: 'navigation', target },
                state: begin117(h.ctxRef.current, { seasonOptIn117: true }),
              });
            }}
            night={props.night}
            reducedMotion={props.reducedMotion}
            textScale={props.textScale ?? 1}
            accountName={props.accountName}
            alerts={props.alerts}
            late={props.late}
            detail
            wide
          >
            <SentQuoteScene118
              {...review}
              night={props.night}
              backLabel={list !== null || h.originRef.current.kind === 'list' ? 'Cotizaciones' : 'Cotizar'}
              onBack={() => {
                setSentMenuFor(null);
                setSentShareFor(null);
                setSentAnswerFor(null);
                cancelQuoteIntent();
                review.close('sent');
              }}
              onMenu={() => {
                setSentShareFor(null);
                setSentAnswerFor(null);
                setSentMenuFor(review);
              }}
              onShare={() => {
                setSentMenuFor(null);
                setSentAnswerFor(null);
                setSentShareFor(review);
              }}
              onBook={() => {
                if (!review.current()) return;
                setSentMenuFor(null);
                setSentShareFor(null);
                setSentAnswerFor(review);
              }}
            />
          </WorkshopFrame117>
        ) : list !== null || answerModel !== null ? (
          <WorkshopFrame117
          current="home"
          onOpen={(target) => {
            if (h.lockedRef.current) return;
            cancelQuoteIntent();
            if (answerModel !== null && answerModel.fromEditor117 !== undefined && h.bookLeaveRef.current !== null) {
              if (LEAVE_TARGETS117.has(target)) h.bookLeaveRef.current(target);
              else showToast(UNAVAILABLE117);
              return;
            }
            if (answerModel !== null) {
              h.reviewTokenRef.current += 1;
              setReview(null);
            }
            if (target === 'home') {
              if (answerModel !== null) h.openList(true, true);
              else goHome();
              return;
            }
            h.ticketRef.current += 1;
            h.busyRef.current = false;
            setBusy(false);
            h.onHandoffRef.current({
              input: { kind: 'navigation', target },
              state: begin117(h.ctxRef.current, { seasonOptIn117: true }),
            });
          }}
          night={props.night}
          reducedMotion={props.reducedMotion}
          textScale={props.textScale ?? 1}
          accountName={props.accountName}
          alerts={props.alerts}
          late={props.late}
          detail
          wide
          appbar={{
            backLabel: 'Cotizar',
            onBack: () => { cancelQuoteIntent(); goHome(); },
          }}
        >
          {answerModel !== null ? (
            <Answer117
              {...answerModel}
              shareIntent118={answerShareIntent !== null && answerShareIntent.quoteId === answerModel.proposal && answerShareIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
                ? { token: answerShareIntent.token, kind: answerShareIntent.kind }
                : null}
              onShareIntentDone118={finishShareIntent}
              copyIntent118={reviewCopyIntent !== null && reviewCopyIntent.quoteId === answerModel.proposal && reviewCopyIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
                ? { token: reviewCopyIntent.token }
                : null}
              onCopyIntentDone118={finishCopyIntent}
              close={(result) => {
                cancelQuoteIntent();
                answerModel.close(result);
              }}
            />
          ) : list !== null ? (
            <DraftListWeb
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
              onFilter={(filter: DraftFilter117 | undefined) => {
                if (h.busyRef.current) { h.ticketRef.current += 1; h.busyRef.current = false; setBusy(false); }
                if (filter !== undefined) setList((prev) => (prev !== null ? { ...prev, filter } : prev));
              }}
              onHome={goHome}
              onPick={(id: string) => { cancelQuoteIntent(); openDraft(id); }}
              onArchive={archiveRow118}
              onMoveToBin={moveRowToBin118}
              onUndoMoveToBin={undoMoveRow118}
              canSaveModel117={props.canSaveModel117 === true}
              onGestureIntent118={beginQuoteIntent}
              {...(props.onOpenOrder118 !== undefined ? { onOpenOrder118: props.onOpenOrder118 } : {})}
              photos={draftPhotoMap}
              bouquets={props.ctx.data.bouquets}
            />
          ) : null}
        </WorkshopFrame117>
      ) : (
        <QuoteWorkspace117
          key={editorSeq}
          {...props}
          initialEditor={opened?.state}
          initialBase={opened?.base}
          busy={busy}
          drafts={rows}
          command={workspaceCommand}
          onCommandDone={clearWorkspaceCommand}
          onDesk={receive}
          homeGestos={homeGestos118}
          {...(homeQuick !== undefined ? { homeQuick } : {})}
          editorBackLabel={h.originRef.current.kind === 'list' ? 'Cotizaciones' : 'Cotizar'}
          {...(props.homeOrders !== undefined ? { homeOrdersToday: pedidosInicio.feed } : {})}
        />
      )}
      </div>

      <QuoteMotion118 kind="menu" allowExit={!props.locked}>
        {quoteMenu !== null && !props.locked ? (
          <div
            className="m118-menu-layer"
            data-night={props.night ? 'true' : 'false'}
            data-testid="quote-menu-layer"
            style={menuLayerVars}
          >
            <button
              type="button"
              className="m118-menu-backdrop"
              aria-label="Cerrar opciones"
              tabIndex={-1}
              onClick={closeQuoteMenu}
            />
            <div
              ref={(el) => { menuPanelRef.current = el; }}
              className="m118-menu"
              data-q118-motion="menu"
              data-testid={COUNTER_SALE_117_MENU}
              role="menu"
              aria-label="Opciones de cotización"
              style={{ top: menuPos.top, right: menuPos.right }}
            >
              {h.saveModelMenuReady ? (
                <button
                  type="button"
                  role="menuitem"
                  data-testid="quote-menu-save-model-117"
                  aria-label="Guardar como ramo nuevo"
                  disabled={menuSaving || busy}
                  onClick={openSaveModelFromMenu}
                >
                  <MenuIcon118 id="flower" />
                  Guardar como ramo nuevo
                </button>
              ) : null}
              <button
                type="button"
                role="menuitem"
                data-testid="quote-menu-copy-117"
                aria-label="Copiar mensaje"
                disabled={menuSaving || busy}
                onClick={() => runQuoteMenuExport('copyMessage')}
              >
                <MenuIcon118 id="copy" />
                Copiar mensaje
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="quote-menu-download-117"
                aria-label="Descargar imagen"
                disabled={menuSaving || busy}
                onClick={() => runQuoteMenuExport('download')}
              >
                <MenuIcon118 id="down" />
                Descargar imagen
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="quote-menu-print-117"
                aria-label="Imprimir o guardar PDF"
                disabled={menuSaving || busy}
                onClick={() => runQuoteMenuExport('print')}
              >
                <MenuIcon118 id="print" />
                Imprimir o guardar PDF
              </button>
              <div className="m118-menu-sep" role="separator" aria-hidden="true" />
              <button
                type="button"
                role="menuitem"
                data-testid="quote-menu-details-117"
                aria-label="Detalles de la cotización"
                disabled={menuSaving || busy}
                onClick={openDetailsFromMenu}
              >
                <MenuIcon118 id="pen" />
                Detalles de la cotización
              </button>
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
                  if (!h.mountedRef.current || h.lockedRef.current || h.busyRef.current) return;
                  openCounterSale(info.quoteId || quoteMenu.quoteId, info);
                }}
              />
              {discardMenuReady ? (
                <button
                  type="button"
                  role="menuitem"
                  data-testid={QUOTE_DESK_DISCARD_117_MENU_ENTRY}
                  aria-label={QUOTE_DESK_DISCARD_117_LABELS.menuEntry}
                  disabled={menuSaving || busy}
                  onClick={openDiscardConfirm}
                >
                  <MenuIcon118 id="trash" />
                  {QUOTE_DESK_DISCARD_117_LABELS.menuEntry}
                </button>
              ) : null}
              <button
                type="button"
                className="m118-sr-only"
                data-testid="quote-menu-close-117"
                aria-label="Cerrar menú"
                aria-hidden="true"
                tabIndex={-1}
                disabled={menuSaving}
                onClick={closeQuoteMenu}
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : null}
      </QuoteMotion118>

      <QuoteMotion118 kind="sheet" allowExit={!props.locked}>
        {showReviewOverlay && review !== null && !(showSentScene && sentShareFor !== review) ? (
          <ReviewQuote117
            {...review}
            night={props.night}
            copyIntent118={reviewCopyIntent !== null && reviewCopyIntent.quoteId === review.proposal && reviewCopyIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
              ? { token: reviewCopyIntent.token }
              : null}
            onCopyIntentDone118={finishCopyIntent}
            close={(result) => {
              cancelQuoteIntent();
              const overSentScene = showSentScene && sentShareFor === review;
              if (overSentScene && result === 'sent') {
                setSentShareFor(null);
                return;
              }
              setSentShareFor(null);
              setSentMenuFor(null);
              setSentAnswerFor(null);
              review.close(result);
            }}
          />
        ) : null}
      </QuoteMotion118>

      <QuoteMotion118 kind="menu" allowExit={showSentScene && !props.locked}>
        {showSentScene && review !== null && sentMenuFor === review ? (
          <div
            style={sentMenuOverlay}
            role="presentation"
            onClick={(event) => { if (event.target === event.currentTarget) setSentMenuFor(null); }}
          >
            <div
              style={sentMenuPanel}
              data-q118-motion="menu"
              role="dialog"
              aria-modal="true"
              aria-label="Opciones de la cotización enviada"
              data-testid="sent-scene-menu"
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--m118-serif)', fontWeight: 400, fontSize: 24 * scale, lineHeight: `${30 * scale}px` }}>Opciones de la cotización</h2>
                <button
                  type="button"
                  data-testid="sent-scene-menu-close"
                  onClick={() => setSentMenuFor(null)}
                  style={{ ...menuEntry, minHeight: 44, padding: '8px 12px' }}
                >
                  Cerrar
                </button>
              </div>
              <button
                type="button"
                data-testid="sent-scene-share"
                onClick={() => {
                  setSentMenuFor(null);
                  setSentShareFor(review);
                }}
                style={menuEntry}
              >
                Volver a compartir
              </button>
              <button
                type="button"
                data-testid="sent-scene-answer"
                onClick={() => {
                  setSentMenuFor(null);
                  setSentAnswerFor(review);
                }}
                style={menuEntry}
              >
                Respuesta de la clienta
              </button>
            </div>
          </div>
        ) : null}
      </QuoteMotion118>

      {showSentScene && review !== null && sentAnswerFor === review ? (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 78, overflow: 'auto', background: 'var(--m118-bg)' }}
          data-testid="sent-answer-layer"
        >
          <Answer117
            {...review}
            night={props.night}
            shareIntent118={answerShareIntent !== null && answerShareIntent.quoteId === review.proposal && answerShareIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
              ? { token: answerShareIntent.token, kind: answerShareIntent.kind }
              : null}
            onShareIntentDone118={finishShareIntent}
            copyIntent118={reviewCopyIntent !== null && reviewCopyIntent.quoteId === review.proposal && reviewCopyIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
              ? { token: reviewCopyIntent.token }
              : null}
            onCopyIntentDone118={finishCopyIntent}
            close={(result) => {
              if (result === 'sent') {
                setSentAnswerFor(null);
                return;
              }
              setSentAnswerFor(null);
              cancelQuoteIntent();
              review.close(result);
            }}
          />
        </div>
      ) : null}

      {discardConfirm !== null && !props.locked ? (
        <DiscardSheetWeb117
          busy={discardConfirm.phase === 'busy'}
          pending={discardConfirm.phase === 'pending'}
          message={discardConfirm.message}
          onBack={closeDiscardConfirm}
          onDiscard={() => { void confirmDiscard117(); }}
        />
      ) : null}

      {!props.locked && discardUndo !== null ? (
        <DiscardNoticeWeb117
          label={QUOTE_DESK_DISCARD_117_LABELS.discarded}
          actionLabel={QUOTE_DESK_DISCARD_117_LABELS.undo}
          message={discardUndo.message}
          pending={discardUndo.phase === 'pending'}
          busy={discardUndo.phase === 'busy'}
          onAction={() => { void undoDiscard117(); }}
          testID={QUOTE_DESK_DISCARD_117_NOTICE}
          actionTestID={QUOTE_DESK_DISCARD_117_UNDO}
        />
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
        <div
          role="alert"
          aria-live="assertive"
          aria-label={toast.text}
          style={{
            position: 'fixed', left: '50%', transform: 'translateX(-50%)',
            top: toast.text === 'Espera a que termine Deshacer.' ? 80 : undefined,
            bottom: toast.text === 'Espera a que termine Deshacer.' ? undefined : toastBottom !== null ? toastBottom : 24,
            zIndex: 80, background: '#132e52', color: '#ffffff', borderRadius: 12, padding: '8px 14px',
            fontFamily: 'var(--m118-sans)', fontWeight: 600, fontSize: 14 * scale, lineHeight: `${20 * scale}px`, maxWidth: 'calc(100% - 32px)',
            pointerEvents: 'none', textAlign: 'center',
          }}
        >
          {toast.text}
        </div>
      ) : null}

      {counterSale !== null && !props.locked ? (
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
            h.propsRef.current.onSaleOrder117?.(order.id, order.quoteId || counterSale.quoteId);
          }}
        />
      ) : null}
    </div>
  );
  return root;
}
