import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AppState, type ImageSourcePropType } from 'react-native';
import type { ClientPort117 } from '../quote/clientTypes117';
import { useSecondFocus117 } from './useSecondFocus117';
import { useQuotePhoto117 } from './useQuotePhoto117';
import { read117, type Head117 } from '../quote/readEditor117';
import { begin117, step117 } from '../quote/workspace117';
import type { Handoff117, Input117, Offers117, Workspace117 } from '../quote/workspace117';
import { validPromos117 } from '../quote/discount117';
import { discountState117 } from '../quote/discountV2_117';
import { draftEditNotice117 } from '../quote/draftEditUndo117';
import type { GestosInicioPort118 } from './gestosInicio118';
import type { HomeRow117 } from './quoteHome117';
import type { Catalog117 } from '../quote/openEditor117';
import type { DraftRow117 } from '../quote/listDrafts117';
import type { Event117 } from './editor117';
import { readPaired117 } from '../../../shared/src/domain/paired-quote117';
import { staleLines } from '../../../shared/src/domain/quote';
import type { Material } from '../../../shared/src/domain/catalog';
import type { Fields } from '../../../shared/src/protocol/types';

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

export type QuoteWorkspace117Props = {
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
  /** Snapshot base del borrador abierto, antes de reconciliar; sirve para staleLines real. */
  initialBase?: Fields;
  /** Opt-in explícito de temporada por borrador; solo la vista web lo activa. */
  seasonOptIn117?: boolean;
  /** Guardar y salir en web vuelve a Cotizar (home); Android conserva lista. */
  webSaveToHome117?: boolean;
  drafts?: readonly DraftRow117[];
  busy?: boolean;
  people?: ClientPort117;
  presetClient?: string;
  presetModel?: { id: string; sizeId: string | null };
  startRecipe?: { id: string; sizeId: string | null } | null;
  homePhotos?: ReadonlyMap<string, string>;
  onDesk?: (handoff: Handoff117, current: () => Workspace117 | null) => void;
  command?: { id: number; kind: 'newModel' | 'preview' | 'details' } | null;
  onCommandDone?: (id: number) => void;
  offers?: Offers117;
  onEditing117?: (editing: boolean) => void;
  /** #597 · `false` oculta «Apartar pedido» del borrador: la cuenta no puede apartar pedidos. */
  canBook117?: boolean;
  photos?: Parameters<typeof useQuotePhoto117>[0]['photos'];
  /** #657 · puerto mínimo de acciones existentes de QuoteDesk para las filas de Inicio. */
  homeGestos?: GestosInicioPort118;
  /** #657 · Agenda de hoy real desde `readAgenda117` (solo pedidos vigentes de hoy). */
  homeOrdersToday?: readonly HomeRow117[];
  /** Orden canónico de Cotizar: ventas reales por ramo y orden de catálogo (para empates). */
  homeQuick?: { sold: Readonly<Record<string, number>>; order: readonly string[] };
  editorBackLabel?: string;
};

export function useQuoteWorkspaceController117({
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
  initialBase,
  seasonOptIn117,
  drafts,
  busy,
  onDesk,
  command,
  onCommandDone,
  onEditing117,
  canBook117,
  people,
  presetClient,
  presetModel,
  startRecipe,
  homePhotos,
  homeGestos,
  homeOrdersToday,
}: QuoteWorkspace117Props) {
  const seasonOptions = seasonOptIn117 === true ? { seasonOptIn117: true as const } : undefined;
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
    const base = begin117(ctx, seasonOptions);
    if (startRecipe !== undefined && presetClient === undefined) {
      const started = step117(
        base,
        base,
        ctx,
        { kind: 'home', action: startRecipe ? { kind: 'bouquet', id: startRecipe.id, sizeId: startRecipe.sizeId } : { kind: 'start' } },
        nextId,
        undefined,
        seasonOptions,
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
        undefined,
        seasonOptions,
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

  useLayoutEffect(() => {
    const editing = shown.page === 'editor';
    onEditing117?.(editing);
    return () => { onEditing117?.(false); };
  }, [shown.page, onEditing117]);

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
  const lastUndoKindRef = useRef<Workspace117['undo']>(null);
  const lastDraftNoticeRef = useRef<ReturnType<typeof draftEditNotice117>>(undefined);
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
      state = begin117(ctx, seasonOptions);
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
    const enteredUndo = lastUndoKindRef.current !== state.undo;
    if (enteredUndo) {
      undoLabelRef.current = undoLabel;
      lastUndoKindRef.current = state.undo;
    }
    const prevDraft = lastDraftRef.current;
    if (state.undo === 'discountApplied' || state.undo === 'supplyAdded') {
      const notice = draftEditNotice117(state.binding);
      if (notice) {
        undoLabelRef.current = notice.label;
        if (lastDraftNoticeRef.current !== notice) undoKeyRef.current += 1;
      }
      lastDraftNoticeRef.current = notice;
    } else if (prevDraft !== null && draft !== null) {
      if (state.undo === 'line') {
        const name = removedLine(prevDraft, draft);
        if (name !== null) undoLabelRef.current = `Quitaste ${name}`;
      }
      if (state.undo === 'discount') {
        undoLabelRef.current = 'Descuento quitado';
        if (enteredUndo) undoKeyRef.current += 1;
      } else if (state.undo === 'photo') {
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
    let stepInput: Input117 = input;
    if (input.kind === 'editor' && (input.event.kind === 'preview' || input.event.kind === 'book')) {
      const latest = currentRef.current;
      const activeBinding = latest.binding;
      if (
        latest.page === 'editor'
        && latest.dialog === null
        && activeBinding !== null
        && activeBinding.catalogKey === ctx.key
        && activeBinding.pair.scope.workshop === ctx.data.workshop
        && activeBinding.pair.scope.session === ctx.data.sessionKey
      ) {
        const discount = discountState117(activeBinding, ctx, activeBinding.pair.scope);
        if (discount?.reviewPrice === true) {
          const scope = activeBinding.pair.scope;
          stepInput = {
            kind: 'editor',
            event: {
              sessionKey: scope.session,
              workshop: scope.workshop,
              proposal: scope.proposal,
              option: scope.option,
              kind: 'discount',
            },
          };
        }
      }
    }
    const result = step117(currentRef.current, state, ctx, stepInput, nextIdRef.current, stepOffers, seasonOptions);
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

  const runRef = useRef(run);
  runRef.current = run;
  const commandSeenRef = useRef<number | null>(null);
  useEffect(() => {
    if (command === null || command === undefined || commandSeenRef.current === command.id) return;
    commandSeenRef.current = command.id;
    if (command.kind === 'newModel' || command.kind === 'preview') {
      const latest = currentRef.current;
      if (
        latest.page === 'editor' &&
        latest.binding !== null &&
        latest.dialog === null &&
        !lockedRef.current &&
        !busyRef.current &&
        token === sessionRef.current
      ) {
        const scope = latest.binding.pair.scope;
        const event: Event117 = {
          sessionKey: scope.session,
          workshop: scope.workshop,
          proposal: scope.proposal,
          option: scope.option,
          kind: command.kind,
        };
        runRef.current({ kind: 'editor', event });
      }
    }
    if (command.kind !== 'details') onCommandDone?.(command.id);
  }, [command, onCommandDone, token]);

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
  const savedStale = useMemo(() => {
    if (initialBase === undefined || initialEditor === undefined) return false;
    const proposal = initialEditor.binding?.pair.scope.proposal;
    if (typeof proposal !== 'string' || proposal.length === 0) return false;
    try {
      const pair = readPaired117(initialBase, {
        workshop: ctx.data.workshop,
        proposal,
        session: ctx.data.sessionKey,
      });
      if (pair === null) return false;
      const materials = new Map<string, Material>(ctx.data.supplies);
      const useSeason = initialBase['useSeasonPrices'] === true;
      return pair.parts.some((part) =>
        staleLines(part.recipe.rows.map((row) => row.line), materials, useSeason).length > 0,
      );
    } catch {
      return false;
    }
  }, [ctx.data.sessionKey, ctx.data.supplies, ctx.data.workshop, initialBase, initialEditor]);
  const staleDraft = draft !== null && savedStale ? { ...draft, stale: true } : draft;
  const editorDraft = staleDraft !== null
    ? {
        ...staleDraft,
        options: staleDraft.options.map((option) => {
          const part = state.binding?.pair.parts.find((candidate) => candidate.id === option.id);
          const privateAttached = part !== undefined
            ? part.photoKey !== null && part.photoKey !== ''
            : option.attached;
          const catalogPhoto = !privateAttached && part !== undefined && part.model !== null
            ? homePhotos?.get(part.model) ?? null
            : null;
          if (option.id === staleDraft.active) {
            return {
              ...option,
              photo: privateAttached
                ? (photos !== undefined ? photoUri : option.photo ?? null)
                : (catalogPhoto ?? option.photo ?? null),
              ...(retryPhoto ? { retryPhoto } : {}),
            };
          }
          return {
            ...option,
            photo: privateAttached ? (option.photo ?? null) : (catalogPhoto ?? option.photo ?? null),
          };
        }),
      }
    : null;

  const close = (dialog: 'supply' | 'second' | 'discount' | 'missing'): void => {
    if (currentRef.current.dialog !== dialog) return;
    run({ kind: 'close' });
  };

  const renderKey = JSON.stringify([ctx.key, ctx.data.workshop, ctx.data.sessionKey]) ?? '';
  return {
    state,
    draft,
    editorDraft,
    activeOption,
    activeIndex,
    dialog,
    scale,
    undoVisible,
    undoLabel,
    undoKeyRef,
    photoMessage,
    clientPick,
    setClientPick,
    pickClient,
    run,
    close,
    renderKey,
    ctxEpochRef,
    sessionRef,
    token,
    mountedRef,
    lockedRef,
    currentRef,
    handlePhoto,
    onHandoffRef,
  };
}
