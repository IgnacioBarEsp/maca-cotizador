import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { WorkshopFrame117 } from './WorkshopFrame117.web';
import { QuoteHome117 } from './QuoteHomeScreen117';
import { CatalogScreen117 } from './CatalogScreen117';
import { BudgetScreen117 } from './BudgetScreen117';
import { EditorScreen117 } from './EditorScreen117';
import { SupplyPicker117, SecondPicker117 } from './SupplyPicker117.web';
import { EditorUndo117 } from './EditorUndo117';
import { Clients117 } from './Clients117';
import { DiscountSheet117 } from './DiscountSheet117';
import type { DiscountSheet117WebProps } from './DiscountSheet117.web';
const DiscountSheetWeb = DiscountSheet117 as unknown as (props: DiscountSheet117WebProps) => ReturnType<typeof DiscountSheet117>;
import { useQuoteWorkspaceController117, type QuoteWorkspace117Props } from './useQuoteWorkspaceController117';
import { event117 } from './editor117';
import type { Editor117, Event117 } from './editor117';
import { editorSeason117 } from '../quote/season117';
import { discountState117, type DiscountState117 } from '../quote/discountV2_117';
import { discountReviewMessage118 } from './discountReview118';
import { QuoteMotion118 } from './QuoteMotion118.web';

type EditorScreenWebProps117 = {
  draft: Editor117;
  night: boolean;
  textScale?: number;
  canBook?: boolean;
  onEvent: (e: Event117) => void;
  seasonAvailable?: boolean;
  season?: boolean;
  onSeasonChange?: (on: boolean) => void;
  publicPhoto?: string | null;
  publicPhotoLabel?: string;
  publicPhotos?: Readonly<Record<string, string | null>>;
  discountState?: DiscountState117 | null;
  discountReviewMessage?: string | null;
};
const EditorScreenWeb = EditorScreen117 as unknown as (props: EditorScreenWebProps117) => ReturnType<typeof EditorScreen117>;

export function QuoteWorkspace117(props: QuoteWorkspace117Props) {
  const {
    ctx, night, textScale, accountName, alerts, late, reducedMotion, locked,
    flower, seasonLabel, people, canBook117, photos, onDesk, homeGestos, homeOrdersToday, homePhotos,
    drafts, editorBackLabel, command, onCommandDone, homeQuick,
  } = props;
  const {
    state, draft, editorDraft, activeOption, activeIndex, dialog, scale,
    undoVisible, undoLabel, undoKeyRef, photoMessage, clientPick, setClientPick,
    pickClient, run, close, renderKey, ctxEpochRef, sessionRef, token, mountedRef,
    lockedRef, currentRef, handlePhoto, onHandoffRef,
  } = useQuoteWorkspaceController117({ ...props, seasonOptIn117: true });

  const editorSeason = editorSeason117(state, ctx);
  const discount = state.page === 'editor' && state.binding !== null
    ? discountState117(state.binding, ctx, state.binding.pair.scope)
    : null;
  const discountReviewMessage = discountReviewMessage118(discount);
  const discountRemove = discount !== null && discount.canClear && discount.clearTarget !== null
    ? discount.clearTarget.kind === 'legacy'
      ? {
          kind: 'legacy' as const,
          leaveCents: discount.clearTarget.leaveCents,
          onRemove: () => run({ kind: 'clearDiscount' }) as boolean,
        }
      : {
          kind: 'normal' as const,
          onRemove: () => run({ kind: 'clearDiscount' }) as boolean,
        }
    : undefined;

  const editor = state.page === 'editor';
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [jobOpen, setJobOpen] = useState(false);
  const [channelOpen, setChannelOpen] = useState(false);
  const detailsHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailsReturnRef = useRef<HTMLElement | null>(null);
  const commandSeenRef = useRef<number | null>(null);

  useEffect(() => {
    const cmd = command;
    if (cmd === null || cmd === undefined || commandSeenRef.current === cmd.id) return;
    commandSeenRef.current = cmd.id;
    if (cmd.kind === 'details') {
      if (state.page === 'editor' && state.binding !== null) {
        setJobOpen(false);
        setChannelOpen(false);
        setDetailsOpen(true);
      }
      onCommandDone?.(cmd.id);
    }
  }, [command, onCommandDone, state.page, state.binding]);

  useEffect(() => {
    if (state.page !== 'editor' || state.binding === null || state.dialog !== null) {
      setDetailsOpen(false);
      setJobOpen(false);
      setChannelOpen(false);
    }
  }, [state.page, state.binding, state.dialog]);

  const closeDetails = (): void => {
    setDetailsOpen(false);
    setJobOpen(false);
    setChannelOpen(false);
    const back = detailsReturnRef.current;
    if (back !== null && back.isConnected) {
      try { back.focus({ preventScroll: true }); } catch { /* sin foco previo */ }
      return;
    }
    if (typeof document !== 'undefined') {
      const target = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="editor-menu"]'))
        .find((node) => node.offsetParent !== null);
      target?.focus({ preventScroll: true });
    }
  };

  useEffect(() => {
    if (!detailsOpen) return undefined;
    detailsReturnRef.current = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    detailsHeadingRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDetails();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [detailsOpen]);

  const handleEditorEvent = (event: Parameters<typeof run> extends never ? never : any): void => {
    if (event.kind === 'menu') {
      if (!mountedRef.current || lockedRef.current || token !== sessionRef.current) return;
      const menuState = currentRef.current;
      if (menuState.page !== 'editor' || menuState.binding === null) return;
      const handoff = { input: { kind: 'editor' as const, event }, state: menuState };
      if (onDesk !== undefined) {
        onDesk(handoff, () => (
          mountedRef.current && !lockedRef.current && token === sessionRef.current
            ? currentRef.current
            : null
        ));
      } else {
        onHandoffRef.current(handoff);
      }
      return;
    }
    if (
      photos !== undefined &&
      (event.kind === 'photo' || event.kind === 'noPhoto')
    ) {
      handlePhoto(event.kind);
      return;
    }
    run({ kind: 'editor', event });
  };

  const currentDraft = editorDraft ?? draft;
  const detailOption = currentDraft === null
    ? null
    : currentDraft.options.find((option) => option.id === currentDraft.active) ?? null;
  /* Foto pública de la tarjeta: misma lectura validada de catálogo que Compartir (modelo real),
     nunca la foto privada adjunta del taller. Si no hay modelo con foto, la tarjeta queda sin foto. */
  const publicPhotos: Record<string, string | null> = {};
  let publicPhoto: string | null = null;
  if (currentDraft !== null && state.binding !== null) {
    for (const option of currentDraft.options) {
      const part = state.binding.pair.parts.find((candidate) => candidate.id === option.id);
      const model = part?.model ?? null;
      const catalogPhoto = model !== null && homePhotos !== undefined ? homePhotos.get(model) ?? null : null;
      publicPhotos[option.id] = catalogPhoto;
      if (option.id === currentDraft.active) publicPhoto = catalogPhoto;
    }
  }
  const hasChannel = currentDraft !== null && currentDraft.channel.trim().length > 0;
  const emitDetail = (kind: 'job' | 'name' | 'description' | 'channel', id?: string | null, value?: string): void => {
    if (currentDraft === null) return;
    const ev = event117(currentDraft, kind, id, value);
    if (ev !== null) handleEditorEvent(ev);
  };
  const emitEditor = (kind: 'back' | 'menu'): void => {
    if (currentDraft === null) return;
    const ev = event117(currentDraft, kind);
    if (ev !== null) handleEditorEvent(ev);
  };
  const editorAppbar = editor && currentDraft !== null ? {
    backLabel: editorBackLabel ?? 'Cotizar',
    onBack: () => emitEditor('back'),
    right: (
      <button
        type="button"
        className="m118-kebab"
        data-testid="editor-menu"
        aria-label="Más acciones"
        aria-haspopup="menu"
        onClick={() => emitEditor('menu')}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6">
          <circle cx="12" cy="5" r="1.3" fill="currentColor" />
          <circle cx="12" cy="12" r="1.3" fill="currentColor" />
          <circle cx="12" cy="19" r="1.3" fill="currentColor" />
        </svg>
      </button>
    ),
  } : null;

  const detailsOverlay: CSSProperties = {
    position: 'fixed', inset: 0, zIndex: 70,
    background: night ? 'rgba(0,0,0,.72)' : 'rgba(24,40,58,.42)',
    display: 'grid', placeItems: 'center', padding: 16,
  };
  const detailsSheet: CSSProperties = {
    width: '100%', maxWidth: 520, maxHeight: 'min(86vh, 720px)', overflowY: 'auto',
    background: 'var(--m118-raised)', color: 'var(--m118-ink)', border: '1px solid var(--m118-rule)',
    borderRadius: 24, padding: 20, display: 'grid', gap: 16, fontFamily: 'var(--m118-sans)',
  };
  const detailsField: CSSProperties = {
    width: '100%', boxSizing: 'border-box', minHeight: 48, borderRadius: 12,
    border: '1px solid var(--m118-rule2)', background: night ? '#1B2A3D' : '#fffdf7',
    color: 'var(--m118-ink)', padding: '10px 12px', fontFamily: 'var(--m118-sans)', fontSize: 16,
  };
  const detailsButton: CSSProperties = {
    minHeight: 48, borderRadius: 12, border: '1px solid var(--m118-rule2)', background: 'none',
    color: 'var(--m118-ink)', padding: '10px 14px', fontWeight: 600,
    fontFamily: 'var(--m118-sans)', textAlign: 'left',
  };

  return (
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
      corner={state.page === 'home' || state.page === 'catalog' || state.page === 'budget'}
      detail={editor}
      wide
      appbar={editorAppbar}
    >
      {state.page === 'home' ? (
        <QuoteHome117
          data={{
            ...ctx.data,
            photos: props.homePhotos ?? ctx.data.photos,
            ...(homeQuick !== undefined ? { homeQuick } : {}),
            feed: {
              ...ctx.data.feed,
              ...(homeOrdersToday !== undefined ? { today: homeOrdersToday } : {}),
              ...(drafts !== undefined ? {
                drafts: drafts.filter((row) => row.sent !== true),
                waiting: drafts.filter((row) => row.sent === true && row.answer === undefined),
                recent: drafts,
              } : {}),
            },
          }}
          night={night}
          textScale={scale}
          onOpen={(action) => {
            run({ kind: 'home', action });
          }}
          flower={flower}
          {...(homeGestos !== undefined ? { gestos: homeGestos } : {})}
        />
      ) : state.page === 'catalog' ? (
        <CatalogScreen117
          data={{ ...ctx.data, photos: props.homePhotos ?? ctx.data.photos }}
          night={night}
          textScale={scale}
          onOpen={(action) => {
            run({ kind: 'home', action });
          }}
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
        <EditorScreenWeb
          draft={editorDraft ?? draft}
          night={night}
          textScale={scale}
          canBook={canBook117}
          onEvent={handleEditorEvent}
          seasonAvailable={editorSeason.seasonAvailable}
          season={editorSeason.season}
          onSeasonChange={(on) => {
            run({ kind: 'season', on });
          }}
          publicPhoto={publicPhoto}
          publicPhotos={publicPhotos}
          discountState={discount}
          discountReviewMessage={discountReviewMessage}
        />
      ) : null}

      {editor && currentDraft !== null && detailsOpen ? (
        <div
          style={detailsOverlay}
          role="presentation"
          onClick={(event) => { if (event.target === event.currentTarget) closeDetails(); }}
        >
          <div
            style={detailsSheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby="m118-details-title"
            data-testid="editor-details-sheet"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <h2
                id="m118-details-title"
                ref={detailsHeadingRef}
                tabIndex={-1}
                style={{ margin: 0, fontFamily: 'var(--m118-serif)', fontWeight: 400, fontSize: 24, lineHeight: '30px', outline: 'none' }}
              >
                Detalles de la cotización
              </h2>
              <button
                type="button"
                data-testid="editor-details-close"
                onClick={closeDetails}
                style={{ ...detailsButton, minHeight: 44, padding: '8px 12px' }}
              >
                Cerrar
              </button>
            </div>
            <div data-testid="editor-client-panel" style={{ display: 'grid', gap: 16 }}>
              <div style={{ display: 'grid', gap: 8 }}>
                <button
                  type="button"
                  data-testid="editor-job-toggle"
                  aria-expanded={jobOpen}
                  onClick={() => setJobOpen((open) => !open)}
                  style={{ ...detailsButton, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                >
                  <span>{currentDraft.job.trim().length > 0 ? currentDraft.job : 'Nombre del encargo'}</span>
                  <span aria-hidden="true" style={{ transform: jobOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease' }}>▾</span>
                </button>
                {jobOpen ? (
                  <label style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 600 }}>
                    Solo para el taller (opcional)
                    <input
                      data-testid="editor-job"
                      type="text"
                      maxLength={60}
                      value={currentDraft.job}
                      placeholder="Nombre del encargo"
                      onChange={(event) => emitDetail('job', null, event.target.value.slice(0, 60))}
                      style={detailsField}
                    />
                  </label>
                ) : null}
              </div>
              {detailOption?.custom === true ? (
                <label style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 600 }}>
                  Nombre del ramo
                  <input
                    data-testid="editor-name"
                    type="text"
                    value={detailOption.name}
                    placeholder="Ramo a medida"
                    onChange={(event) => emitDetail('name', null, event.target.value)}
                    style={detailsField}
                  />
                </label>
              ) : null}
              <div style={{ display: 'grid', gap: 8 }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>Canal</span>
                <button
                  type="button"
                  data-testid="editor-channel"
                  aria-label={hasChannel ? `Canal: ${currentDraft.channel}` : 'Canal'}
                  aria-expanded={channelOpen}
                  onClick={() => setChannelOpen((open) => !open)}
                  style={{ ...detailsButton, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                >
                  <span>{hasChannel ? currentDraft.channel : 'Elegir canal'}</span>
                  <span aria-hidden="true" style={{ transform: channelOpen ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease' }}>▾</span>
                </button>
                {channelOpen ? (
                  <div role="group" aria-label="Canales" style={{ display: 'grid', gap: 8 }}>
                    {currentDraft.channels.map((channel, index) => {
                      const selected = channel === currentDraft.channel;
                      return (
                        <button
                          key={`${channel}-${index}`}
                          type="button"
                          data-testid={`editor-channel-${index}`}
                          aria-pressed={selected}
                          onClick={() => {
                            emitDetail('channel', channel);
                            setChannelOpen(false);
                          }}
                          style={{
                            ...detailsButton,
                            borderColor: selected ? 'var(--m118-link)' : 'var(--m118-rule2)',
                            background: selected ? 'var(--m118-selBg)' : night ? '#243447' : '#FFFFFF',
                          }}
                        >
                          {channel}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
              <label style={{ display: 'grid', gap: 6, fontSize: 14, fontWeight: 600 }}>
                Descripción para el cliente
                <textarea
                  data-testid="editor-description"
                  rows={3}
                  value={detailOption?.description ?? ''}
                  placeholder="Diseño floral a medida"
                  onChange={(event) => emitDetail('description', null, event.target.value)}
                  style={{ ...detailsField, minHeight: 96, resize: 'vertical' }}
                />
              </label>
              <div data-testid="editor-photo-panel" style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'grid', gap: 4 }}>
                  <span style={{ fontFamily: 'var(--m118-serif)', fontSize: 20, lineHeight: '24px', fontWeight: 400 }}>Foto del ramo</span>
                  <span style={{ fontSize: 13, lineHeight: '18px', color: 'var(--m118-dim)' }}>
                    La foto adjunta es privada. Puedes incluirla al revisar el mensaje.
                  </span>
                </div>
                <div style={{ display: 'grid', placeItems: 'center' }}>
                  <div style={{ width: '100%', maxWidth: 240, padding: 6, paddingBottom: 14, borderRadius: 3, border: '1px solid var(--m118-rule)', background: night ? '#f4ecdf' : '#fffdf8', boxSizing: 'border-box' }}>
                    <div style={{ width: '100%', aspectRatio: '4 / 5', overflow: 'hidden', borderRadius: 1, background: '#efe5d8', display: 'grid', placeItems: 'center' }}>
                      {detailOption?.attached === true && typeof detailOption.photo === 'string' && detailOption.photo.length > 0 ? (
                        <img
                          data-testid="editor-photo-preview"
                          src={detailOption.photo}
                          alt="Foto del ramo adjunta"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <span style={{ fontSize: 13, lineHeight: '18px', color: '#56432b', padding: '0 12px', textAlign: 'center' }}>
                          {detailOption?.attached === true ? 'Foto guardada' : 'Sin foto todavía'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {detailOption?.attached === true && !(typeof detailOption.photo === 'string' && detailOption.photo.length > 0) && detailOption.retryPhoto !== undefined ? (
                  <div style={{ display: 'grid', gap: 6 }}>
                    <span style={{ fontSize: 13, lineHeight: '18px', color: 'var(--m118-dim)' }}>
                      Foto guardada. No se pudo cargar la vista previa.
                    </span>
                    <button
                      type="button"
                      data-testid="editor-photo-retry"
                      onClick={() => detailOption.retryPhoto?.()}
                      style={{ ...detailsButton, textAlign: 'center' }}
                    >
                      Reintentar
                    </button>
                  </div>
                ) : null}
                {photoMessage !== null ? (
                  <p role="alert" style={{ margin: 0, fontSize: 13, lineHeight: '18px', color: 'var(--m118-red)', fontWeight: 600 }}>
                    {photoMessage}
                  </p>
                ) : null}
                {detailOption?.attached === true ? (
                  <button
                    type="button"
                    data-testid="editor-noPhoto"
                    aria-label="Quitar foto"
                    onClick={() => handlePhoto('noPhoto')}
                    style={{ ...detailsButton, textAlign: 'center' }}
                  >
                    Quitar foto
                  </button>
                ) : null}
                <button
                  type="button"
                  data-testid="editor-photo"
                  aria-label={detailOption?.attached === true ? 'Cambiar foto privada' : 'Adjuntar foto privada'}
                  onClick={() => handlePhoto('photo')}
                  style={{ ...detailsButton, textAlign: 'center' }}
                >
                  {detailOption?.attached === true ? 'Cambiar foto' : 'Adjuntar foto'}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <QuoteMotion118 kind="sheet" allowExit={editor && !locked}>
        {dialog !== null && draft !== null && activeOption !== undefined && !locked ? (
          <DiscountSheetWeb
            locked={locked}
            night={night}
            textScale={scale}
            price={discount !== null ? discount.finalCents : activeOption.final}
            reason={discount?.reason ?? ''}
            discountAmount={discount?.amount ?? ''}
            discounted={discount?.discounted ?? false}
            canApply={discount?.canApply ?? true}
            {...(discountReviewMessage !== null ? { reviewMessage: discountReviewMessage } : {})}
            {...(discountRemove !== undefined ? { remove: discountRemove } : {})}
            onClose={() => {
              close(dialog);
            }}
            onApply={(amount, reason) => {
              return run({ kind: 'applyDiscount', amount, reason }) as boolean;
            }}
            {...(dialog === 'missing' ? { missing: activeIndex + 1 } : {})}
          />
        ) : null}
      </QuoteMotion118>

      <QuoteMotion118 kind="sheet" allowExit={editor && !locked}>
        {state.page === 'editor' && state.binding !== null && state.dialog === 'supply' && !locked ? (
          <SupplyPicker117
            state={state.binding}
            ctx={ctx}
            night={night}
            textScale={scale}
            onClose={() => close('supply')}
            onPick={(choice, qty) => run({ kind: 'pick', choice, qty })}
            onCreate={() => {
              run({ kind: 'create' });
            }}
            seasonLabel={seasonLabel}
          />
        ) : null}
      </QuoteMotion118>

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
        <div
          role="alert"
          aria-live="polite"
          style={{
            backgroundColor: '#153253', color: '#ffffff', borderRadius: 12,
            padding: '8px 12px', margin: '8px 0',
          }}
        >
          {photoMessage}
        </div>
      ) : null}

      <QuoteMotion118 kind="ticket" allowExit={editor && !locked}>
        {state.page === 'editor' && undoVisible && state.undo !== null && !locked ? (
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
      </QuoteMotion118>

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
          cancel={() => {
            setClientPick(null);
          }}
        />
      ) : null}
    </WorkshopFrame117>
  );
}
