import type * as React from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Modal } from './sheet';
import { DraftList117, type DraftFilter117 } from './DraftList117';
import { LeaveSheet117 } from './LeaveSheet117';
import { QuoteWorkspace117 } from './QuoteWorkspace117';
import type { GestosInicioPort118, AvisoPedidoInicio118, AccionesPedidoInicio118 } from './gestosInicio118';
import { usePedidosInicio118, accionesPedidoInicioReal118 } from './pedidosInicio118';
import { useAppLocked117 } from './appLock117';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import type { OrderDetailIntentKind118 } from '../order/orderIntent118';
import { crearReciboAvance118, type AdvanceUndoReceipt118 } from '../order/advanceReceipt118';
import { agendaAdvancePlan118 } from '../order/agendaAdvance118';
import { archiveOrder118, unarchiveOrder118 } from '../order/marks118';
import { WorkshopFrame117 } from './WorkshopFrame117';
import { listDrafts117 } from '../quote/listDrafts117';
import type { DraftRow117 } from '../quote/listDrafts117';
import {
  archiveQuote118,
  moveQuoteToBin118,
  quoteMarks118WriterEnabled,
  undoMoveQuoteToBin118,
} from '../quote/marks118';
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
import type { QuoteGestureIntent118, QuoteGestureIntentKind118 } from './quoteIntent118';
import { alcanceCotizacion118 } from './quoteIntent118';
import type { Catalog117 } from '../quote/openEditor117';
import type { Fields, Operation } from '../../../shared/src/protocol/types';
import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import {
  META,
  quoteDiscard117Op117,
  readQuoteDiscard117Outcomes117,
  type QuoteDraftDiscard117Input,
} from '../../../shared/src/protocol/engine';
import type { Discard117 } from '../../../shared/src/domain/dictionary';
import {
  DISCARD_117_FIELD, encodeDiscard117, hasDiscard117, parseDiscard117, readDiscard117, withoutDiscard117,
} from '../../../shared/src/domain/dictionary';
import { readOwnCurrentPairedDraft117, withdrawDiscard117 } from '../../../shared/src/domain/paired-quote117';
import {
  canSellCounterQuote117,
  counterQuoteSaleInfo117,
  type CounterSale117Info,
} from '../order/counterQuote117';
import { CounterSale117 } from './CounterSale117';
import { CounterSaleMenuEntry117 } from './CounterSaleMenuEntry117';
import { COUNTER_SALE_117_MENU, counterSale117EntryEnabled } from './counterSale117Contract';
import { counterSale117EligibilityMessage } from './useCounterSale117';

// #635 · P-132 (v1.17): descarte reversible de un borrador pareado propio desde Opciones de cotización.

import { useQuoteDeskController117, type QuoteDeskProps117, LEAVE_TARGETS117, UNAVAILABLE117, QUOTE_DESK_DISCARD_117_LABELS, QUOTE_DESK_DISCARD_117_MENU_ENTRY, QUOTE_DESK_DISCARD_117_SHEET, QUOTE_DESK_DISCARD_117_CONFIRM, QUOTE_DESK_DISCARD_117_BACK, QUOTE_DESK_DISCARD_117_CLOSE, QUOTE_DESK_DISCARD_117_MESSAGE, QUOTE_DESK_DISCARD_117_NOTICE, QUOTE_DESK_DISCARD_117_UNDO, TOAST_INK117, TOAST_CREAM117 } from './useQuoteDeskController117';
export * from './useQuoteDeskController117';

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
  const {
    answerShareIntent, answering, archiveRow118, beginQuoteIntent, bookLeaveRef, busy, busyRef, cancelQuoteIntent, clearWorkspaceCommand, closeCounterSale, closeDiscardConfirm, closeQuoteMenu, confirmDiscard117, counterSale, counterSaleRefreshKey, ctxRef, discardConfirm, discardMenuReady, discardUndo, editorSeq, failed, finishCopyIntent, finishShareIntent, goHome, goLeave, homeGestos118, lastId, leaveAsk, list, loading, lockedRef, mainRef, menuBg, menuBorder, menuCloseBg, menuInk, menuPanelRef, menuPending, menuSaving, mountedRef, moveRowToBin118, onHandoffRef, openCounterSale, openCounterSaleFromMenu, openDiscardConfirm, openDraft, openList, openSaveModelFromMenu, opened, pedidosInicio, propsRef, quoteMenu, receive, retryLoad, review, reviewCopyIntent, reviewTokenRef, rootRef, rows, saveModelMenuReady, scale, setBusy, setLeaveAsk, setList, setReview, showToast, ticketRef, toast, toastBottom, undoDiscard117, undoMoveRow118, workspaceCommand,
  } = useQuoteDeskController117(desk);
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
            cancelQuoteIntent();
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
            <Answer117
              {...answering}
              shareIntent118={answerShareIntent !== null && answerShareIntent.quoteId === answering.proposal && answerShareIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
                ? { token: answerShareIntent.token, kind: answerShareIntent.kind }
                : null}
              onShareIntentDone118={finishShareIntent}
              copyIntent118={reviewCopyIntent !== null && reviewCopyIntent.quoteId === answering.proposal && reviewCopyIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
                ? { token: reviewCopyIntent.token }
                : null}
              onCopyIntentDone118={finishCopyIntent}
              close={(result) => {
                cancelQuoteIntent();
                answering.close(result);
              }}
            />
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
              onPick={(id) => { cancelQuoteIntent(); openDraft(id); }}
              onArchive={archiveRow118}
              onMoveToBin={moveRowToBin118}
              onUndoMoveToBin={undoMoveRow118}
              canSaveModel117={props.canSaveModel117 === true}
              onGestureIntent118={beginQuoteIntent}
              {...(props.onOpenOrder118 !== undefined ? { onOpenOrder118: props.onOpenOrder118 } : {})}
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
          command={workspaceCommand}
          onCommandDone={clearWorkspaceCommand}
          onDesk={receive}
          homeGestos={homeGestos118}
          {...(props.homeOrders !== undefined ? { homeOrdersToday: pedidosInicio.feed } : {})}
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
            {saveModelMenuReady ? (
              <Pressable
                testID="quote-menu-save-model-117"
                accessibilityRole="button"
                accessibilityLabel="Guardar como ramo nuevo"
                accessibilityState={{ disabled: menuSaving || busy }}
                disabled={menuSaving || busy}
                onPress={openSaveModelFromMenu}
                style={({ pressed }) => [
                  styles.menuEntry,
                  {
                    borderColor: menuInk,
                    backgroundColor: props.night ? '#243447' : '#FFFFFF',
                    opacity: menuSaving || busy ? 0.5 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text
                  allowFontScaling={Platform.OS !== 'web'}
                  style={{
                    color: menuInk,
                    fontSize: 15 * scale,
                    lineHeight: 20 * scale,
                    fontWeight: '600',
                    textAlign: 'left',
                    flexShrink: 1,
                  }}
                >
                  Guardar como ramo nuevo
                </Text>
              </Pressable>
            ) : null}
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
            {discardMenuReady ? (
              <Pressable
                testID={QUOTE_DESK_DISCARD_117_MENU_ENTRY}
                accessibilityRole="button"
                accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.menuEntry}
                accessibilityState={{ disabled: menuSaving || busy }}
                disabled={menuSaving || busy}
                onPress={openDiscardConfirm}
                style={({ pressed }) => [
                  styles.menuEntry,
                  {
                    borderColor: menuInk,
                    backgroundColor: props.night ? '#243447' : '#FFFFFF',
                    opacity: menuSaving || busy ? 0.5 : pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text
                  allowFontScaling={Platform.OS !== 'web'}
                  style={{
                    color: menuInk,
                    fontSize: 15 * scale,
                    lineHeight: 20 * scale,
                    fontWeight: '600',
                    textAlign: 'left',
                    flexShrink: 1,
                  }}
                >
                  {QUOTE_DESK_DISCARD_117_LABELS.menuEntry}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
      {answering === null && review !== null && !props.locked && sameReviewScope117(props.ctx, props.port, review.ctx, review.port) && review.current() ? (
        <ReviewQuote117
          {...review}
          copyIntent118={reviewCopyIntent !== null && reviewCopyIntent.quoteId === review.proposal && reviewCopyIntent.scope === alcanceCotizacion118(props.port.deps.author, props.ctx)
            ? { token: reviewCopyIntent.token }
            : null}
          onCopyIntentDone118={finishCopyIntent}
          close={(result) => {
            cancelQuoteIntent();
            review.close(result);
          }}
        />
      ) : null}
      {discardConfirm !== null && !props.locked ? (
        <DiscardDraftSheet117
          night={props.night}
          textScale={scale}
          busy={discardConfirm.phase === 'busy'}
          pending={discardConfirm.phase === 'pending'}
          message={discardConfirm.message}
          onBack={closeDiscardConfirm}
          onDiscard={() => { void confirmDiscard117(); }}
        />
      ) : null}
      {!props.locked && discardUndo !== null ? (
        <DiscardDraftNotice117
          label={QUOTE_DESK_DISCARD_117_LABELS.discarded}
          actionLabel={QUOTE_DESK_DISCARD_117_LABELS.undo}
          message={discardUndo.message}
          pending={discardUndo.phase === 'pending'}
          busy={discardUndo.phase === 'busy'}
          night={props.night}
          textScale={scale}
          actionTestID={QUOTE_DESK_DISCARD_117_UNDO}
          testID={QUOTE_DESK_DISCARD_117_NOTICE}
          onAction={() => { void undoDiscard117(); }}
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

type DiscardDraftSheet117Props = {
  night: boolean;
  textScale: number;
  busy: boolean;
  pending: boolean;
  message: string | null;
  onBack: () => void;
  onDiscard: () => void;
};

const DiscardDialogView117 = View as unknown as React.ComponentType<
  Omit<React.ComponentProps<typeof View>, 'role' | 'aria-modal'> & { role?: 'dialog'; 'aria-modal'?: boolean }
>;
const DISCARD_FOCUS_RING117 = Platform.OS === 'web'
  ? ({ outlineWidth: 2, outlineStyle: 'solid', outlineColor: '#b7873f', outlineOffset: 2 } as unknown as TextStyle)
  : null;
const DISCARD_BLUR117 = Platform.OS === 'web'
  ? ({ backdropFilter: 'blur(2px)', WebkitBackdropFilter: 'blur(2px)' } as unknown as ViewStyle)
  : null;

function DiscardDraftSheet117({
  night, textScale, busy, pending, message, onBack, onDiscard,
}: DiscardDraftSheet117Props) {
  const web = Platform.OS === 'web';
  const { width } = useWindowDimensions();
  const compact = width <= 600;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const [focused, setFocused] = useState<'close' | 'confirm' | 'back' | null>(null);
  const sz = (value: number): number => (Platform.OS === 'web' ? value * textScale : value);

  useEffect(() => {
    if (!web || typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        (event as unknown as { stopImmediatePropagation?: () => void }).stopImmediatePropagation?.();
        if (!busyRef.current) onBackRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      if (typeof document.querySelector !== 'function') return;
      const root = document.querySelector<HTMLElement>(`[data-testid="${QUOTE_DESK_DISCARD_117_SHEET}"]`);
      if (root === null) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])',
      )).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true');
      event.preventDefault();
      event.stopPropagation();
      (event as unknown as { stopImmediatePropagation?: () => void }).stopImmediatePropagation?.();
      if (focusables.length === 0) return;
      const active = document.activeElement;
      const index = typeof HTMLElement !== 'undefined' && active instanceof HTMLElement ? focusables.indexOf(active) : -1;
      const next = event.shiftKey
        ? (index <= 0 ? focusables.length - 1 : index - 1)
        : (index === -1 || index >= focusables.length - 1 ? 0 : index + 1);
      focusables[next]?.focus();
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [web]);

  useEffect(() => {
    if (!web || typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
    const focus = (): void => {
      const target = document.querySelector<HTMLElement>(`[data-testid="${QUOTE_DESK_DISCARD_117_BACK}"]`);
      if (target !== null && typeof target.focus === 'function') target.focus();
    };
    focus();
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(focus) : 0;
    return () => {
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [web]);

  const ink = night ? '#f2e6d2' : '#183551';
  const bodyBg = night ? '#101C2C' : '#FFF9EF';
  const border = night ? '#94A3B8' : '#5B6B7E';
  const danger = night ? '#e07a6f' : '#9B2C2C';
  const primaryLabel = busy
    ? QUOTE_DESK_DISCARD_117_LABELS.busy
    : pending
      ? QUOTE_DESK_DISCARD_117_LABELS.retry
      : QUOTE_DESK_DISCARD_117_LABELS.discard;

  return (
    <Modal visible transparent onRequestClose={() => { if (!busyRef.current) onBackRef.current(); }}>
      <View style={[styles.sheetOverlay, compact ? styles.sheetOverlayCompact : null]}>
        <Pressable
          accessible={false}
          focusable={false}
          onPress={busy ? undefined : onBack}
          style={[styles.sheetBackdrop, DISCARD_BLUR117]}
        />
        <DiscardDialogView117
          testID={QUOTE_DESK_DISCARD_117_SHEET}
          accessibilityViewIsModal
          importantForAccessibility="yes"
          accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.title}
          role={web ? 'dialog' : undefined}
          aria-modal={web ? true : undefined}
          style={[
            styles.discardSheet,
            compact ? styles.discardSheetCompact : null,
            { backgroundColor: bodyBg, borderColor: border, padding: 20 },
          ]}
        >
          <View style={styles.discardSheetHeader}>
            <Text
              accessibilityRole="header"
              allowFontScaling={!web}
              style={[styles.discardSheetTitle, { color: ink, fontSize: sz(28), lineHeight: sz(34) }]}
            >
              {QUOTE_DESK_DISCARD_117_LABELS.title}
            </Text>
            <Pressable
              testID={QUOTE_DESK_DISCARD_117_CLOSE}
              accessibilityRole="button"
              accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.close}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={onBack}
              onFocus={() => setFocused('close')}
              onBlur={() => setFocused((value) => (value === 'close' ? null : value))}
              style={({ pressed }) => [
                styles.discardSheetClose,
                {
                  borderColor: '#8a6a3b',
                  backgroundColor: night ? '#1B2A3D' : '#FFFFFF',
                  opacity: busy ? 0.5 : pressed ? 0.78 : 1,
                },
                focused === 'close' && DISCARD_FOCUS_RING117,
              ]}
            >
              <Text allowFontScaling={!web} style={{ color: ink, fontSize: sz(24), lineHeight: sz(26), textAlign: 'center' }}>
                ×
              </Text>
            </Pressable>
          </View>
          <Text
            allowFontScaling={!web}
            style={[styles.discardSheetCopy, { color: ink, fontSize: sz(15.36), lineHeight: sz(23.04) }]}
          >
            {QUOTE_DESK_DISCARD_117_LABELS.consequence}
          </Text>
          {message !== null && message.length > 0 ? (
            <Text
              testID={QUOTE_DESK_DISCARD_117_MESSAGE}
              accessibilityRole="alert"
              accessibilityLiveRegion="assertive"
              allowFontScaling={!web}
              style={[styles.discardSheetMessage, { color: ink, fontSize: sz(14.4), lineHeight: sz(20) }]}
            >
              {message}
            </Text>
          ) : null}
          <Pressable
            testID={QUOTE_DESK_DISCARD_117_CONFIRM}
            accessibilityRole="button"
            accessibilityLabel={primaryLabel}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onDiscard}
            onFocus={() => setFocused('confirm')}
            onBlur={() => setFocused((value) => (value === 'confirm' ? null : value))}
            style={({ pressed }) => [
              styles.discardSheetPrimary,
              { backgroundColor: danger, opacity: busy ? 0.6 : pressed ? 0.86 : 1 },
              focused === 'confirm' && DISCARD_FOCUS_RING117,
            ]}
          >
            <Text
              allowFontScaling={!web}
              style={[styles.discardSheetPrimaryText, { color: '#ffffff', fontSize: sz(17.12), lineHeight: sz(22.2) }]}
            >
              {primaryLabel}
            </Text>
          </Pressable>
          <Pressable
            testID={QUOTE_DESK_DISCARD_117_BACK}
            accessibilityRole="button"
            accessibilityLabel={QUOTE_DESK_DISCARD_117_LABELS.back}
            accessibilityState={{ disabled: busy }}
            disabled={busy}
            onPress={onBack}
            onFocus={() => setFocused('back')}
            onBlur={() => setFocused((value) => (value === 'back' ? null : value))}
            style={({ pressed }) => [
              styles.discardSheetBack,
              { opacity: busy ? 0.5 : pressed ? 0.7 : 1 },
              focused === 'back' && DISCARD_FOCUS_RING117,
            ]}
          >
            <Text
              allowFontScaling={!web}
              style={[styles.discardSheetBackText, { color: ink, fontSize: sz(15.36), lineHeight: sz(21.6) }]}
            >
              {QUOTE_DESK_DISCARD_117_LABELS.back}
            </Text>
          </Pressable>
        </DiscardDialogView117>
      </View>
    </Modal>
  );
}

type DiscardDraftNotice117Props = {
  label: string;
  actionLabel: string;
  message: string | null;
  pending: boolean;
  busy: boolean;
  night: boolean;
  textScale: number;
  actionTestID: string;
  testID: string;
  onAction: () => void;
};

function DiscardDraftNotice117({
  label, actionLabel, message, pending, busy, night, textScale, actionTestID, testID, onAction,
}: DiscardDraftNotice117Props) {
  const sz = (value: number): number => (Platform.OS === 'web' ? value * textScale : value);
  useEffect(() => {
    if (busy || Platform.OS !== 'web' || typeof document === 'undefined' || typeof document.querySelector !== 'function') return;
    const focus = (): void => {
      const target = document.querySelector<HTMLElement>(`[data-testid="${actionTestID}"]`);
      if (target !== null && typeof target.focus === 'function') target.focus();
    };
    focus();
    const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(focus) : 0;
    return () => {
      if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, [actionTestID, busy]);
  const statusText = message ?? (pending ? QUOTE_DESK_DISCARD_117_LABELS.pending : busy ? QUOTE_DESK_DISCARD_117_LABELS.undoBusy : null);
  return (
    <View testID={testID} style={[styles.discardNotice, { backgroundColor: night ? '#324854' : '#173653' }]}>
      <View style={styles.discardNoticeRow}>
        <Text
          accessibilityLiveRegion="assertive"
          allowFontScaling={Platform.OS !== 'web'}
          style={[styles.discardNoticeLabel, { color: '#ffffff', fontSize: sz(14.88), lineHeight: sz(22.32) }]}
        >
          {label}
        </Text>
        <Pressable
          testID={actionTestID}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onAction}
          style={({ pressed }) => [styles.discardNoticeAction, { opacity: busy ? 0.55 : pressed ? 0.7 : 1 }]}
        >
          <Text
            allowFontScaling={Platform.OS !== 'web'}
            style={[styles.discardNoticeActionText, { color: '#ffdf9e', fontSize: sz(14.88), lineHeight: sz(22.32) }]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      </View>
      {statusText !== null && statusText.length > 0 ? (
        <Text
          accessibilityLiveRegion="polite"
          allowFontScaling={Platform.OS !== 'web'}
          style={[styles.discardNoticeStatus, { color: '#ffffff', fontSize: sz(13.6), lineHeight: sz(19.2) }]}
        >
          {statusText}
        </Text>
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
  menuEntry: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: '100%',
  },
  sheetOverlay: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  sheetOverlayCompact: {
    justifyContent: 'flex-end',
    paddingHorizontal: 0,
  },
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#0e233e75',
  },
  discardSheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '92%',
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
    overflow: 'hidden',
  },
  discardSheetCompact: {
    maxWidth: 520,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
  },
  discardSheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  discardSheetTitle: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontFamily: 'Caslon400',
    fontWeight: '400',
  },
  discardSheetClose: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discardSheetCopy: {
    fontFamily: 'Jakarta400',
    fontWeight: '400',
  },
  discardSheetMessage: {
    fontFamily: 'Jakarta400',
    fontWeight: '400',
  },
  discardSheetPrimary: {
    width: '100%',
    minHeight: 56,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  discardSheetPrimaryText: {
    fontFamily: 'Caslon400',
    fontWeight: '400',
    textAlign: 'center',
  },
  discardSheetBack: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  discardSheetBackText: {
    fontFamily: 'Jakarta600',
    fontWeight: '600',
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  discardNotice: {
    position: 'absolute',
    left: '4%',
    right: '4%',
    bottom: 96,
    alignSelf: 'center',
    maxWidth: '92%',
    zIndex: 25,
    elevation: 12,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
  discardNoticeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 14,
  },
  discardNoticeLabel: {
    flexShrink: 1,
    fontFamily: 'Jakarta400',
  },
  discardNoticeAction: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discardNoticeActionText: {
    fontFamily: 'Jakarta600',
  },
  discardNoticeStatus: {
    fontFamily: 'Jakarta400',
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
