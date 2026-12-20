import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState, Pressable, Text, View, type ImageSourcePropType } from 'react-native';
import { WorkshopFrame117 } from './WorkshopFrame117';
import { QuoteHome117 } from './QuoteHomeScreen117';
import { BudgetScreen117 } from './BudgetScreen117';
import { EditorScreen117 } from './EditorScreen117';
import { SupplyPicker117, SecondPicker117 } from './SupplyPicker117';
import { EditorUndo117 } from './EditorUndo117';
import { Clients117 } from './Clients117';
import type { ClientPort117 } from '../quote/clientTypes117';
import { useSecondFocus117 } from './useSecondFocus117';
import { useQuotePhoto117 } from './useQuotePhoto117';
import { read117, type Head117 } from '../quote/readEditor117';
import { begin117, step117 } from '../quote/workspace117';
import type { Handoff117, Input117, Offers117, Workspace117 } from '../quote/workspace117';
import { DiscountSheet117 } from './DiscountSheet117';
import { validPromos117 } from '../quote/discount117';
import type { Catalog117 } from '../quote/openEditor117';
import type { DraftRow117 } from '../quote/listDrafts117';
import type { CatalogDeps } from '../catalog/repository';
import type { CounterSale117Info } from '../order/counterQuote117';
import { CounterSaleMenuEntry117 } from './CounterSaleMenuEntry117';
import { COUNTER_SALE_117_LABELS, COUNTER_SALE_117_MENU } from './counterSale117Contract';

type Draft117 = ReturnType<typeof read117>;

function removedLine(prev: NonNullable<Draft117>, next: NonNullable<Draft117>): string | null {
  const oldOption = prev.options.find((option) => option.id === prev.active);
  if (oldOption === undefined) return null;
  const newOption = next.options.find((option) => option.id === next.active);
  const nextIds = new Set((newOption?.lines ?? []).map((line) => line.id));
  const removed = oldOption.lines.filter((line) => !nextIds.has(line.id));
  if (removed.length !== 1) return null;
  const line = removed[0];
  return line === undefined ? null : line.name;
}

function isRemoval(prev: NonNullable<Draft117>, next: NonNullable<Draft117>): boolean {
  if (prev.active === next.active && removedLine(prev, next) !== null) return true;
  return !next.options.some((option) => option.id === prev.active);
}

import { useLayoutEffect as useLayoutEffect117 } from 'react';

type QuoteWorkspace117Props = {
  ctx: Catalog117;
  night: boolean;
  textScale?: number;
  accountName: string | null;
  alerts: number;
  late: number;
  reducedMotion: boolean;
  locked: boolean;
  head: Head117;
  nextId: () => string;
  onHandoff: (handoff: Handoff117) => void;
  onSuspend: (previous: Workspace117) => void;
  flower?: ImageSourcePropType;
  seasonLabel?: (id: string) => string | null;
  initialEditor?: Workspace117;
  drafts?: readonly DraftRow117[];
  busy?: boolean;
  people?: ClientPort117;
  presetClient?: string;
  presetModel?: { id: string; sizeId: string | null };
  startRecipe?: { id: string; sizeId: string | null } | null;
  homePhotos?: ReadonlyMap<string, string>;
  onDesk?: (handoff: Handoff117, current: () => Workspace117 | null) => void;
  offers?: Offers117;
  onEditing117?: (editing: boolean) => void;
  /** #597 · `false` oculta «Apartar pedido» del borrador: la cuenta no puede apartar pedidos. */
  canBook117?: boolean;
  /** #624 · P-129: puerto y permiso para la entrada de venta en mostrador en el menú de la cotización v1.17. */
  counterSalePort?: { deps: CatalogDeps };
  canCounterSale117?: boolean;
  counterSaleRefreshKey?: number;
  onCounterSale117?: (quoteId: string, info: CounterSale117Info) => void;
  photos?: Parameters<typeof useQuotePhoto117>[0]['photos'];
};

export function QuoteWorkspace117({
  ctx,
  night,
  offers,
  photos,
  textScale,
  accountName,
  alerts,
  late,
  reducedMotion,
  locked,
  head,
  nextId,
  onHandoff,
  onSuspend,
  flower,
  seasonLabel,
  initialEditor,
  drafts,
  busy,
  onDesk,
  onEditing117,
  canBook117,
  counterSalePort,
  canCounterSale117,
  counterSaleRefreshKey,
  onCounterSale117,
  people,
  presetClient,
  presetModel,
  startRecipe,
  homePhotos,
}: QuoteWorkspace117Props) {
  const [shown, setShown] = useState<Workspace117>(() => {
    const editor = initialEditor;
    const binding = editor?.binding;
    if (
      editor !== undefined &&
      editor.ctx === ctx &&
      editor.page === 'editor' &&
      editor.dialog === null &&
      binding !== undefined &&
      binding !== null &&
      binding.catalogKey === ctx.key &&
      binding.pair.scope.workshop === ctx.data.workshop &&
      binding.pair.scope.session === ctx.data.sessionKey
    ) {
      return editor;
    }
    const base = begin117(ctx);
    if (startRecipe !== undefined && presetClient === undefined) {
      const started = step117(
        base,
        base,
        ctx,
        { kind: 'home', action: startRecipe ? { kind: 'bouquet', id: startRecipe.id, sizeId: startRecipe.sizeId } : { kind: 'start' } },
        nextId,
      );
      if (started !== null && started.handoff === null && started.state.page === 'editor') {
        return started.state;
      }
    }
    if (
      presetClient !== undefined &&
      people !== undefined &&
      people.clients.some((client) => client.id === presetClient)
    ) {
      const started = step117(
        base,
        base,
        ctx,
        { kind: 'home', action: presetModel ? { kind: 'bouquet', id: presetModel.id, sizeId: presetModel.sizeId } : { kind: 'start' } },
        nextId,
      );
      if (started !== null && started.handoff === null && started.state.page === 'editor') {
        const presetPickedClient = people.clients.find((client) => client.id === presetClient);
        const presetMappedChannel =
          presetPickedClient?.channel === 'whatsapp' ? 'WhatsApp'
          : presetPickedClient?.channel === 'instagram' ? 'Instagram'
          : presetPickedClient?.channel === 'visita' ? 'Mostrador'
          : presetPickedClient?.channel === 'telefono' ? 'Teléfono'
          : undefined;
        return {
          ...started.state,
          clientId: presetClient,
          ...(presetMappedChannel === undefined ? {} : { channel: presetMappedChannel }),
        };
      }
    }
    return base;
  });
  const [clientPick, setClientPick] = useState<{
    ctx: typeof ctx;
    proposal: string;
    token: number;
    history: boolean;
  } | null>(null);
  const [quoteMenuOpen, setQuoteMenuOpen] = useState(false);

  useLayoutEffect117(() => {
    const editing = shown.page === 'editor';
    onEditing117?.(editing);
    return () => { onEditing117?.(false); };
  }, [shown.page, onEditing117]);

  useEffect(() => {
    if (shown.page !== 'editor' || shown.binding === null || shown.dialog !== null || locked) {
      setQuoteMenuOpen(false);
    }
  }, [shown.page, shown.binding, shown.dialog, locked]);
  const offersRef = useRef<Offers117 | undefined>(offers);
  offersRef.current = offers;
  const currentRef = useRef<Workspace117>(shown);
  const sessionRef = useRef(0);
  const ctxEpochRef = useRef(0);
  const mountedRef = useRef(true);
  const [, setTick] = useState(0);
  const lockedRef = useRef(locked);
  const prevLockedRef = useRef(locked);
  const busyRef = useRef(busy === true);
  busyRef.current = busy === true;
  const onHandoffRef = useRef(onHandoff);
  const nextIdRef = useRef(nextId);
  const lastDraftRef = useRef<Draft117>(null);
  const pendingSuspendRef = useRef<Workspace117 | null>(null);
  const undoLabelRef = useRef('Opción retirada');
  const lastUndoKindRef = useRef<'line' | 'option' | 'size' | 'photo' | null>(null);
  const undoKeyRef = useRef(0);

  useLayoutEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    const pending = pendingSuspendRef.current;
    if (pending === null) return;
    pendingSuspendRef.current = null;
    if (
      pending.ctx.data.workshop === ctx.data.workshop &&
      pending.ctx.data.sessionKey === ctx.data.sessionKey
    ) {
      onSuspend(pending);
    }
  });

  onHandoffRef.current = onHandoff;
  nextIdRef.current = nextId;

  let state = shown;
  if (shown.ctx !== ctx) {
    const previous = currentRef.current;
    const sameScope =
      previous.ctx.data.workshop === ctx.data.workshop &&
      previous.ctx.data.sessionKey === ctx.data.sessionKey;
    if (sameScope && previous.ctx.key === ctx.key) {
      state = { ...currentRef.current, ctx, dialog: null };
      currentRef.current = state;
      setShown(state);
      ctxEpochRef.current += 1;
      sessionRef.current += 1;
    } else {
      if (sameScope && previous.ctx.key !== ctx.key && previous.page === 'editor' && previous.binding !== null) {
        pendingSuspendRef.current = previous;
      }
      state = begin117(ctx);
      currentRef.current = state;
      setShown(state);
      ctxEpochRef.current += 1;
      sessionRef.current += 1;
      lastDraftRef.current = null;
      undoLabelRef.current = 'Opción retirada';
      lastUndoKindRef.current = null;
      undoKeyRef.current = 0;
    }
  }

  if (prevLockedRef.current !== locked) {
    prevLockedRef.current = locked;
    sessionRef.current += 1;
  }
  lockedRef.current = locked;
  const token = sessionRef.current;

  useEffect(() => {
    if (clientPick === null) return;
    const current = currentRef.current;
    const proposal =
      current.page === 'editor' && current.binding !== null
        ? current.binding.pair.scope.proposal
        : null;
    if (
      clientPick.token !== token ||
      clientPick.token !== sessionRef.current ||
      clientPick.ctx !== ctx ||
      current.ctx !== ctx ||
      proposal !== clientPick.proposal
    ) {
      setClientPick(null);
    }
  }, [clientPick, ctx, token, state]);

  const pickClient = (id: string | null, channel?: ClientPort117['clients'][number]['channel']): void => {
    const gate = clientPick;
    if (gate === null) return;
    if (!mountedRef.current) return;
    const current = currentRef.current;
    const stale =
      gate.token !== token ||
      gate.token !== sessionRef.current ||
      token !== sessionRef.current ||
      gate.ctx !== ctx ||
      current.ctx !== ctx ||
      current.page !== 'editor' ||
      current.binding === null ||
      current.binding.pair.scope.proposal !== gate.proposal;
    if (stale) {
      setClientPick(null);
      return;
    }
    if (lockedRef.current || busyRef.current) return;
    const pickedClientForChannel = channel ? {channel} : people?.clients.find((client) => client.id === id);
    const mappedWorkspaceChannel =
      pickedClientForChannel?.channel === 'whatsapp' ? 'WhatsApp'
      : pickedClientForChannel?.channel === 'instagram' ? 'Instagram'
      : pickedClientForChannel?.channel === 'visita' ? 'Mostrador'
      : pickedClientForChannel?.channel === 'telefono' ? 'Teléfono'
      : undefined;
    const next = {
      ...current,
      clientId: id,
      ...(mappedWorkspaceChannel === undefined ? {} : { channel: mappedWorkspaceChannel }),
    };
    currentRef.current = next;
    setShown(next);
    setClientPick(null);
  };

  const draft = (() => {
    if (state.page !== 'editor' || state.binding === null) return null;
    const next = read117(state.binding, ctx, state.binding.pair.scope, {
    ...head,
    ...(people
      ? {
          clientName:
            people.clients.find((c) => c.id === state.clientId)?.name ?? null,
        }
      : {}),
      channels: ['WhatsApp','Instagram','Mostrador','Teléfono'],
      ...(state.job !== undefined ? { job: state.job } : {}),
      ...(state.channel !== undefined ? { channel: state.channel } : {}),
    });
    if (!next) return null;
    let promos: ReturnType<typeof validPromos117> = [];
    if (
      offers !== undefined &&
      offers.workshop === ctx.data.workshop &&
      offers.sessionKey === ctx.data.sessionKey &&
      offers.catalogKey === ctx.key
    ) {
      try {
        promos = validPromos117(offers.items, offers.today()).map((promo) => ({ ...promo }));
      } catch {
        promos = [];
      }
    }
    const activeId = state.binding.pair.scope.option;
    const discounted = state.binding.pair.parts.some(
      (part) =>
        part.id === activeId &&
        part.intent.kind === 'fixed' &&
      (part.intent.source === 'discount' || part.intent.source === 'promo'),
    );
    return {
      ...next,
      promos,
      discounted,
      options: next.options.map((option) => ({
        ...option,
        name: state.names?.get(option.id) ?? option.name,
      })),
    };
  })();
  const scale = textScale ?? 1;
  const undoVisible = state.undo !== null && state.dialog === null && !locked;
  const dialog =
    (state.dialog === 'discount' || state.dialog === 'missing')
      ? state.dialog
      : null;
  const activeOption =
    dialog !== null && draft !== null
      ? draft.options.find((option) => option.id === draft.active)
      : undefined;
  const activeIndex =
    activeOption !== undefined && draft !== null
      ? draft.options.indexOf(activeOption)
      : -1;

  let undoLabel = 'Opción retirada';
  if (state.undo === null) {
    undoLabelRef.current = undoLabel;
    lastUndoKindRef.current = null;
  } else {
    if (lastUndoKindRef.current !== state.undo) {
      undoLabelRef.current = undoLabel;
      lastUndoKindRef.current = state.undo;
    }
    const prevDraft = lastDraftRef.current;
    if (prevDraft !== null && draft !== null) {
      if (state.undo === 'line') {
        const name = removedLine(prevDraft, draft);
        if (name !== null) undoLabelRef.current = `Quitaste ${name}`;
      }
      if (state.undo === 'photo') {
        const option = draft.options.find((option) => option.id === draft.active);
        const prevOption = prevDraft.options.find((option) => option.id === prevDraft.active);
        undoLabelRef.current =
          option?.attached === true ? 'Foto cambiada' : 'Foto retirada';
        if (prevOption?.attached !== option?.attached) undoKeyRef.current += 1;
      } else if (state.undo === 'size') {
        const option = draft.options.find((option) => option.id === draft.active);
        if (option !== undefined) undoLabelRef.current = `Receta de tamaño ${option.size}`;
        const prevOption = prevDraft.options.find((option) => option.id === prevDraft.active);
        if (prevOption?.sizeId !== option?.sizeId) undoKeyRef.current += 1;
      } else if (isRemoval(prevDraft, draft)) {
        undoKeyRef.current += 1;
      }
    }
    undoLabel = undoLabelRef.current;
  }
  lastDraftRef.current = draft;

  useSecondFocus117(draft, undoVisible, locked);
  useEffect(() => {
    if (offers === undefined || state.page !== 'editor' || locked) return;
    const currentOffers = offers;
    let day: string | undefined;
    let checked = false;
    const refresh = () => {
      try {
        const nextDay = currentOffers.today();
        if (checked && nextDay !== day) setTick((tick) => tick + 1);
        day = nextDay;
        checked = true;
      } catch {
        checked = true;
      }
    };
    refresh();
    const timer = setInterval(refresh, 1000);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [offers, locked, state.page]);
  const run = (input: Input117): boolean => {
    if (!mountedRef.current || lockedRef.current || busyRef.current || token !== sessionRef.current) return false;
    const promoId = input.kind === 'editor' && input.event.kind === 'promo' ? input.event.id : undefined;
    const refresh = () => setTick((tick) => tick + 1);
    let stepOffers = offers;
    if (promoId !== undefined) {
      if (offers === undefined || offersRef.current !== offers) {
        refresh();
        return false;
      }
      try {
        const day = offers.today();
        const fresh = validPromos117(offers.items, day).find((promo) => promo.id === promoId);
        const shown = draft?.promos.find((promo) => promo.id === promoId);
        if (
          fresh === undefined ||
          shown === undefined ||
          shown.pct !== fresh.pct ||
          shown.name !== fresh.name ||
          shown.from !== fresh.from ||
          shown.to !== fresh.to
        ) {
          refresh();
          return false;
        }
        stepOffers = {
          ...offers,
          items: offers.items.map((item) => ({ ...item })),
          today: () => day,
        };
      } catch {
        refresh();
        return false;
      }
    }
    if (
      people !== undefined &&
      input.kind === 'editor' &&
      (input.event.kind === 'client' || input.event.kind === 'history')
    ) {
      const latest = currentRef.current;
      if (
        latest.ctx === ctx &&
        latest.page === 'editor' &&
        latest.binding !== null &&
        latest.dialog === null
      ) {
        setClientPick({
          ctx: latest.ctx,
          proposal: latest.binding.pair.scope.proposal,
          token,
          history: input.event.kind === 'history',
        });
        return true;
      }
    }
    const result = step117(currentRef.current, state, ctx, input, nextIdRef.current, stepOffers);
    if (result === null) {
      if (promoId !== undefined) refresh();
      return false;
    }
    const nextState =
      result.handoff === null && state.page !== 'editor' && result.state.page === 'editor'
        ? { ...result.state, job: result.state.job ?? head.job, channel: result.state.channel ?? head.channel }
        : result.state;
    currentRef.current = nextState;
    setShown(nextState);
    if (result.handoff !== null) {
      const handoff =
        input.kind === 'editor' && input.event.kind === 'newModel'
          ? {
              ...result.handoff,
              savedName117: (name: string) => {
                if (
                  !mountedRef.current ||
                  lockedRef.current ||
                  token !== sessionRef.current ||
                  ctx !== currentRef.current.ctx
                ) {
                  return;
                }
                const cur = currentRef.current;
                if (cur !== nextState) return;
                const scope = cur.binding?.pair.scope.option;
                const activeOption =
                  scope === undefined ? undefined : cur.binding?.pair.parts.find((option) => option.id === scope);
                if (!cur.binding || activeOption === undefined) return;
                const trimmed = name.trim();
                if (trimmed === '') return;
                const names = new Map(cur.names);
                names.set(activeOption.id, trimmed);
                const updated = { ...cur, names };
                currentRef.current = updated;
                setShown(updated);
              },
            }
          : result.handoff;
      if (onDesk !== undefined) {
        onDesk(handoff, () =>
          mountedRef.current && !lockedRef.current && token === sessionRef.current
            ? currentRef.current
            : null,
        );
      } else {
        onHandoffRef.current(handoff);
      }
    }
    return true;
  };

  const {
    uri: photoUri,
    handle: handlePhoto,
    message: photoMessage,
    retry: retryPhoto,
  } = useQuotePhoto117({
    photos,
    state,
    live: () =>
      mountedRef.current && !lockedRef.current ? currentRef.current : null,
    locked,
    busy,
    run,
  });
  const editorDraft =
    photos !== undefined && draft !== null
      ? {
          ...draft,
          options: draft.options.map((option) =>
            option.id === draft.active
              ? {
                  ...option,
                  photo: photoUri,
                  ...(retryPhoto ? { retryPhoto } : {}),
                }
              : option,
          ),
        }
      : draft;

  const close = (dialog: 'supply' | 'second' | 'discount' | 'missing'): void => {
    if (currentRef.current.dialog !== dialog) return;
    run({ kind: 'close' });
  };

  const renderKey = JSON.stringify([ctx.key, ctx.data.workshop, ctx.data.sessionKey]) ?? '';
  const counterSaleQuoteId = state.page === 'editor' && state.binding !== null
    ? state.binding.pair.scope.proposal
    : null;
  const menuScale = Math.min(2, Math.max(1, Number.isFinite(scale) ? scale : 1));
  const menuInk = night ? '#FFF9EF' : '#153253';
  const menuSurface = night ? '#1F2937' : '#FFF9EF';
  const menuBorder = night ? '#94A3B8' : '#153253';

  return (
    <View
      style={{ flex: 1, minHeight: 0, display: locked ? 'none' : 'flex' }}
      accessibilityElementsHidden={locked}
      importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
      pointerEvents={locked ? 'none' : 'auto'}
    >
    <WorkshopFrame117
      key={`${renderKey}:${ctxEpochRef.current}`}
      current="home"
      onOpen={(target) => {
        run({ kind: 'navigation', target });
      }}
      night={night}
      reducedMotion={reducedMotion}
      textScale={scale}
      accountName={accountName}
      alerts={alerts}
      late={late}
    >
      {state.page === 'home' ? (
        <QuoteHome117
          data={drafts !== undefined ? {
            ...ctx.data,
            photos: homePhotos ?? ctx.data.photos,
            feed: {
              ...ctx.data.feed,
              drafts: drafts.filter((row) => row.sent !== true),
              waiting: drafts.filter((row) => row.sent === true && row.answer === undefined),
            },
          } : { ...ctx.data, photos: homePhotos ?? ctx.data.photos }}
          night={night}
          textScale={scale}
          onOpen={(action) => {
            run({ kind: 'home', action });
          }}
          flower={flower}
        />
      ) : state.page === 'budget' ? (
        <BudgetScreen117
          data={ctx.data}
          night={night}
          textScale={scale}
          onOpen={(action) => {
            run({ kind: 'budget', action });
          }}
        />
      ) : draft !== null ? (
        <EditorScreen117
          draft={editorDraft ?? draft}
          night={night}
          textScale={scale}
          canBook={canBook117}
          onEvent={(event) => {
            if (
              photos !== undefined &&
              (event.kind === 'photo' || event.kind === 'noPhoto')
            ) {
              handlePhoto(event.kind);
              return;
            }
            run({ kind: 'editor', event });
          }}
        />
      ) : null}

      {dialog !== null && draft !== null && activeOption !== undefined ? (
        <DiscountSheet117
          locked={locked}
          night={night}
          textScale={scale}
          price={activeOption.final}
          reason={activeOption.reason}
          onClose={() => {
            close(dialog);
          }}
          onApply={(amount, reason) => {
            return run({ kind: 'applyDiscount', amount, reason }) as boolean;
          }}
          {...(dialog === 'missing' ? { missing: activeIndex + 1 } : {})}
        />
      ) : null}

      {state.page === 'editor' && state.binding !== null && state.dialog === 'supply' ? (
        <SupplyPicker117
          state={state.binding}
          ctx={ctx}
          night={night}
          textScale={scale}
          onClose={() => close('supply')}
          onPick={(choice) => run({ kind: 'pick', choice })}
          onCreate={() => {
            run({ kind: 'create' });
          }}
          seasonLabel={seasonLabel}
        />
      ) : null}

      {state.page === 'editor' && state.binding !== null && state.dialog === 'second' ? (
        <SecondPicker117
          state={state.binding}
          ctx={ctx}
          night={night}
          textScale={scale}
          onClose={() => close('second')}
          onPick={(choice) => run({ kind: 'second', choice })}
        />
      ) : null}

      {photoMessage !== null && !locked ? (
        <View
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={{
            backgroundColor: '#153253',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
            marginHorizontal: 16,
            marginBottom: 8,
          }}
        >
          <Text style={{ color: '#ffffff' }}>{photoMessage}</Text>
        </View>
      ) : null}

      {state.page === 'editor' && undoVisible && state.undo !== null ? (
        <EditorUndo117
          key={`${state.undo}:${undoKeyRef.current}`}
          label={undoLabel}
          onUndo={() => {
            run({ kind: 'undo' });
          }}
          onExpire={() => {
            run({ kind: 'expire' });
          }}
          night={night}
          textScale={scale}
        />
      ) : null}

      {counterSaleQuoteId !== null && counterSalePort !== undefined && onCounterSale117 !== undefined && !locked && state.dialog === null ? (
        <View
          pointerEvents="box-none"
          style={{ position: 'absolute', top: 12, right: 16, zIndex: 25, alignItems: 'flex-end', maxWidth: '92%' }}
        >
          <Pressable
            testID={COUNTER_SALE_117_MENU}
            accessibilityRole="button"
            accessibilityLabel={COUNTER_SALE_117_LABELS.menuLabel}
            accessibilityState={{ expanded: quoteMenuOpen }}
            onPress={() => setQuoteMenuOpen((open) => !open)}
            style={({ pressed }) => [{
              minHeight: 48,
              minWidth: 48,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: '#153253',
              backgroundColor: '#153253',
              paddingHorizontal: 16,
              paddingVertical: 10,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.78 : 1,
            }]}
          >
            <Text
              allowFontScaling={false}
              style={{ color: '#FFFFFF', fontSize: 15 * menuScale, lineHeight: 20 * menuScale, fontWeight: '700', textAlign: 'center' }}
            >
              {COUNTER_SALE_117_LABELS.menuButton}
            </Text>
          </Pressable>
          {quoteMenuOpen ? (
            <View
              testID="quote-menu-panel-117"
              accessibilityLabel={COUNTER_SALE_117_LABELS.menuLabel}
              style={{
                marginTop: 8,
                minWidth: 220,
                maxWidth: '100%',
                borderRadius: 16,
                borderWidth: 1,
                borderColor: menuBorder,
                backgroundColor: menuSurface,
                padding: 12,
                gap: 8,
                shadowColor: '#000000',
                shadowOpacity: 0.18,
                shadowRadius: 12,
                shadowOffset: { width: 0, height: 4 },
                elevation: 12,
              }}
            >
              <CounterSaleMenuEntry117
                port={counterSalePort}
                quoteId={counterSaleQuoteId}
                permission={canCounterSale117 !== false}
                refreshKey={`${counterSaleQuoteId}:${counterSaleRefreshKey ?? 0}`}
                night={night}
                textScale={menuScale}
                onOpen={(info) => onCounterSale117(counterSaleQuoteId, info)}
              />
              <Pressable
                testID="quote-menu-close-117"
                accessibilityRole="button"
                accessibilityLabel="Cerrar menú"
                onPress={() => setQuoteMenuOpen(false)}
                style={({ pressed }) => [{
                  minHeight: 48,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: menuBorder,
                  backgroundColor: 'transparent',
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed ? 0.78 : 1,
                }]}
              >
                <Text
                  allowFontScaling={false}
                  style={{ color: menuInk, fontSize: 14 * menuScale, lineHeight: 19 * menuScale, fontWeight: '600', textAlign: 'center' }}
                >
                  Cerrar menú
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </WorkshopFrame117>
    {people !== undefined &&
    clientPick !== null &&
    !locked &&
    clientPick.ctx === ctx &&
    clientPick.token === token &&
    clientPick.token === sessionRef.current &&
    state.ctx === ctx &&
    state.page === 'editor' &&
    state.binding !== null &&
    state.dialog === null &&
    state.binding.pair.scope.proposal === clientPick.proposal ? (
      <Clients117
        people={people}
        {...(!clientPick.history ? { pick: pickClient } : {})}
        selectedId={state.clientId ?? null}
        cancel={() => { setClientPick(null); }}
      />
    ) : null}
    </View>
  );
}
