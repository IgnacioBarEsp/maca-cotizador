import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { PlatformOrderProps117 } from './usePlatformOrder117';
import {
  PLATFORM_ORDER_LOCAL_NOTICE_117,
  PLATFORM_ORDER_PENDING_NOTICE_117,
  usePlatformOrder117,
  type PlatformOrderSaved117,
} from './usePlatformOrder117';
import { CheckField, Field, Photo } from './Booking117.web';
import { answerStyle117 } from './answerStyle117';
import { bookingStyle117 } from './bookingStyle117';
import { platformOrderStyle117 } from './platformOrderStyle117';
import { money117 } from '../quote/publicCard117';
import { shownShifts } from '../../../shared/src/domain/delivery';

export type PlatformOrder117Props = PlatformOrderProps117 & {
  close?: () => void;
};

function ErrorRegion117({ message }: { message: string }) {
  return (
    <div
      id="err"
      role="alert"
      tabIndex={-1}
      className="platformError117"
      data-testid="platform-error"
    >
      {message}
    </div>
  );
}

const PLATFORM_REASON_REQUIRED_MESSAGE_117 =
  'Cambiaron las reglas de compra: el taller ahora pide el motivo de la excepción. Escribe el motivo para continuar.';

function focusElement117(root: HTMLElement | null, target: string): void {
  if (root === null) return;
  let element: HTMLElement | null = null;
  if (target === 'err' || target === '') {
    element = root.querySelector<HTMLElement>('#err');
  } else {
    element = root.querySelector<HTMLElement>(`[data-k="${target}"]`)
      ?? root.querySelector<HTMLElement>(`[id="${target}"]`);
  }
  if (element === null) element = root.querySelector<HTMLElement>('#err');
  if (element === null) return;
  try {
    element.focus();
  } catch {
    /* jsdom u otros entornos sin focus */
  }
  try {
    if (typeof element.scrollIntoView === 'function') {
      element.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
  } catch {
    /* scrollIntoView no existe en todos los entornos */
  }
  /* Refuerzo explícito sobre el panel desplazable: algunos motores no desplazan bien dentro del top layer. */
  try {
    let scroller: HTMLElement | null = element.parentElement;
    while (scroller !== null && scroller !== root) {
      const style = typeof window !== 'undefined' && typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(scroller)
        : null;
      const overflowY = style?.overflowY ?? '';
      if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
        && scroller.scrollHeight > scroller.clientHeight + 1) break;
      scroller = scroller.parentElement;
    }
    if (scroller === null) scroller = root;
    const panelRect = scroller.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();
    const viewportHeight = typeof window !== 'undefined' && window.innerHeight > 0
      ? window.innerHeight
      : panelRect.height;
    const visibleTop = Math.max(panelRect.top, 0);
    let visibleBottom = Math.min(panelRect.bottom, viewportHeight);
    const footer = scroller.querySelector<HTMLElement>('.platformDrawerFooter117');
    if (footer !== null) {
      const footerRect = footer.getBoundingClientRect();
      if (footerRect.height > 0 && footerRect.top > visibleTop && footerRect.top < visibleBottom) {
        visibleBottom = Math.min(visibleBottom, footerRect.top - 8);
      }
    }
    const margin = 16;
    if (elementRect.height > 0 || elementRect.top > 0) {
      if (elementRect.top < visibleTop + margin) {
        scroller.scrollTop += elementRect.top - (visibleTop + margin);
      } else if (elementRect.bottom > visibleBottom - margin) {
        scroller.scrollTop += elementRect.bottom - (visibleBottom - margin);
      }
    }
  } catch {
    /* Sin medidas disponibles, el foco ya quedó en el elemento. */
  }
}

function trapFocus117(
  container: HTMLElement | null,
  event: ReactKeyboardEvent<HTMLElement>,
): void {
  if (container === null) return;
  const focusable = Array.from(container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
  )).filter((element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true');
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (first === undefined || last === undefined) return;
  const active = document.activeElement as HTMLElement | null;
  if (active === null || !focusable.includes(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

const PLATFORM_PENDING_FOOTER_STYLE_117 = `
.platformOrder117 fieldset.platformFields117 {
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
  min-inline-size: 0;
}
.platformOrder117 .platformDrawerFooter117 .platformPendingStatus117 {
  flex: 1 1 100%;
  width: 100%;
  box-sizing: border-box;
  margin: 0 0 6px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #FFF9EF;
  color: #132e52;
  opacity: 1;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
@media (prefers-color-scheme: dark) {
  .platformOrder117 .platformDrawerFooter117 .platformPendingStatus117 {
    background: #132e52;
    color: #FFF9EF;
  }
}
:root[data-theme="dark"] .platformOrder117 .platformDrawerFooter117 .platformPendingStatus117,
[data-theme="dark"] .platformOrder117 .platformDrawerFooter117 .platformPendingStatus117,
.dark .platformOrder117 .platformDrawerFooter117 .platformPendingStatus117,
.theme-dark .platformOrder117 .platformDrawerFooter117 .platformPendingStatus117 {
  background: #132e52;
  color: #FFF9EF;
}
`;

function PendingStatus117() {
  return (
    <p
      className="platformPendingStatus117"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-testid="platform-saving-status"
    >
      {PLATFORM_ORDER_PENDING_NOTICE_117}
    </p>
  );
}

function SavedOrder117({
  saved,
  onOpenOrder,
}: {
  saved: PlatformOrderSaved117;
  onOpenOrder?: (id: string) => void;
}) {
  const pending = saved.pending || saved.order.pending;
  return (
    <div
      className="panel stack platformSaved117"
      data-testid="platform-saved"
      data-pending={pending ? 'true' : undefined}
      data-op-id={saved.opId}
    >
      <h1 id="platform-title" tabIndex={-1}>Pedido en la agenda</h1>
      <div className="spread"><span>Folio</span><b>{saved.folio}</b></div>
      <div className="spread"><span>Folio de la plataforma</span><b>{saved.externalId}</b></div>
      <div className="spread"><span>Cliente</span><b>{saved.buyer}</b></div>
      <div className="spread"><span>Ramo</span><b>{saved.name}</b></div>
      <div className="spread"><span>Entrega</span><b>{saved.delivery}</b></div>
      <div className="spread"><span>Fecha</span><b>{saved.day}</b></div>
      <div className="spread"><span>Total</span><b>{money117(saved.totalCents)}</b></div>
      <div className="spread"><span>Pagado</span><b>{money117(saved.paidCents)}</b></div>
      <div className="spread"><span>Saldo</span><b>{money117(saved.balanceCents)}</b></div>
      {pending ? (
        <p className="msg warn" role="status" data-testid="platform-pending">
          Guardado aquí · Falta enviar al taller. Se enviará al reconectar; no hace falta capturarlo otra vez.
        </p>
      ) : (
        <p className="msg">El pedido quedó confirmado en la agenda y en la lista de compras.</p>
      )}
      {onOpenOrder !== undefined ? (
        <button type="button" className="btn" onClick={() => onOpenOrder(saved.id)}>
          Ver pedido
        </button>
      ) : null}
    </div>
  );
}

export function PlatformOrder117(props: PlatformOrder117Props) {
  const h = usePlatformOrder117(props);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const duplicateDialogRef = useRef<HTMLDialogElement | null>(null);
  const duplicateReturnRef = useRef<HTMLElement | null>(null);
  const rootRef = useRef<HTMLElement | null>(null);
  const previousStageRef = useRef(h.stage);
  const hadSavedRef = useRef(false);
  const duplicate = h.duplicate;
  const duplicateOpen = duplicate !== null;
  const pending = h.pending ?? null;
  const fieldsDisabled = h.busy || pending !== null;
  const reasonRequired = h.rejectionReason === 'delivery_reason_required';
  const showReasonException = h.warnings.length > 0 || reasonRequired;
  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const close = (): void => {
    if (h.busy) return;
    if (props.close !== undefined) props.close();
    else if (props.onClose !== undefined) props.onClose();
  };

  /* Overlay modal nativo (mismo patrón que OrderDetail117): sin react-dom ni portal manual. */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    try {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else if (!dialog.open) {
        dialog.setAttribute('open', '');
      }
    } catch {
      dialog.setAttribute('open', '');
    }
    return () => {
      try {
        if (typeof dialog.close === 'function' && dialog.open) dialog.close();
        else dialog.removeAttribute('open');
      } catch {
        dialog.removeAttribute('open');
      }
    };
  }, []);

  /* Restaura el foco al disparador de Agenda al cerrar el drawer; no toca el layout original. */
  useEffect(() => {
    const previous = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    return () => {
      if (previous !== null && typeof previous.focus === 'function') {
        try {
          if (typeof document === 'undefined' || document.body.contains(previous)) previous.focus();
        } catch {
          /* el disparador pudo desmontarse */
        }
      }
    };
  }, []);

  useEffect(() => {
    if (previousStageRef.current === h.stage) return;
    previousStageRef.current = h.stage;
    const root = rootRef.current;
    if (root === null) return;
    const heading = root.querySelector<HTMLElement>('#platform-title');
    try {
      heading?.focus();
    } catch {
      /* sin foco */
    }
  }, [h.stage]);

  useEffect(() => {
    const root = rootRef.current;
    if (root === null) return;
    if (h.focusTarget === null) {
      if (reasonRequired) focusElement117(root, 'b.reason');
      return;
    }
    let target = h.focusTarget.id;
    if (reasonRequired && (target === '' || target === 'err' || target === 'b.reason')) {
      target = 'b.reason';
    }
    focusElement117(root, target);
  }, [h.focusTarget, reasonRequired]);

  /* Aviso de coincidencia en modal nativo top layer: el fondo queda inerte y el foco no sale. */
  useEffect(() => {
    if (!duplicateOpen) return;
    const dialog = duplicateDialogRef.current;
    if (dialog === null) return;
    const active = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    const root = rootRef.current;
    duplicateReturnRef.current = active !== null && root !== null && root.contains(active)
      ? active
      : root?.querySelector<HTMLElement>('#platform-submit') ?? null;
    try {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else if (!dialog.open) {
        dialog.setAttribute('open', '');
      }
    } catch {
      dialog.setAttribute('open', '');
    }
    const title = dialog.querySelector<HTMLElement>('#platform-duplicate-title');
    try {
      title?.focus();
    } catch {
      /* sin foco */
    }
    if (title !== null) {
      try {
        if (typeof title.scrollIntoView === 'function') title.scrollIntoView({ block: 'center', inline: 'nearest' });
      } catch {
        /* scrollIntoView no existe en todos los entornos */
      }
    }
    return () => {
      try {
        if (typeof dialog.close === 'function' && dialog.open) dialog.close();
        else dialog.removeAttribute('open');
      } catch {
        dialog.removeAttribute('open');
      }
      const previous = duplicateReturnRef.current;
      duplicateReturnRef.current = null;
      try {
        const target = previous !== null
          && typeof document !== 'undefined'
          && document.body.contains(previous)
          && !(previous as HTMLButtonElement).disabled
          ? previous
          : rootRef.current?.querySelector<HTMLElement>('#platform-title') ?? null;
        target?.focus();
      } catch {
        /* El siguiente destino de foco del hook puede reemplazar esta restauración. */
      }
    };
  }, [duplicateOpen]);

  useEffect(() => {
    const active = h.saved !== null;
    if (active && !hadSavedRef.current) {
      const root = rootRef.current;
      const title = root?.querySelector<HTMLElement>('#platform-title') ?? null;
      try {
        title?.focus();
      } catch {
        /* sin foco */
      }
    }
    hadSavedRef.current = active;
  }, [h.saved]);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    /* El aviso de duplicado es un dialog modal propio y gestiona su foco/escape. */
    if (duplicate !== null) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      h.goBack();
      return;
    }
    if (event.key !== 'Tab') return;
    trapFocus117(rootRef.current, event);
  };

  const delivery = h.delivery;
  const shifts = shownShifts(h.rules?.delivery.shifts ?? [])
    .filter((shift) => shift.off !== true && typeof shift.label === 'string' && shift.label !== '')
    .map((shift) => shift.label);
  const zones = (h.rules?.delivery.zones ?? [])
    .map((zone) => zone.name)
    .filter((name) => name !== '');
  const recipeLabel = h.recipe !== null
    ? [h.recipe.name, h.recipe.size].filter((part) => part !== '').join(' · ')
    : '';

  const titleText = h.saved !== null
    ? 'Pedido en la agenda'
    : h.stage === 'delivery'
      ? 'Agendar plataforma'
      : 'Pedido de plataforma';

  return (
    <dialog
      ref={dialogRef}
      className="platformDrawer117"
      data-testid="platform-drawer"
      aria-label={titleText}
      onCancel={(event) => {
        event.preventDefault();
        if (duplicate !== null) {
          if (!h.busy) h.goBack();
          return;
        }
        h.goBack();
      }}
    >
      <div
        className="platformDrawerBackdrop117"
        aria-hidden="true"
        onClick={() => {
          if (!h.busy) close();
        }}
      />
      <section
        ref={rootRef}
        className="platformOrder117 platformDrawerPanel117 answer117 book117"
        role="dialog"
        aria-modal="true"
        aria-labelledby="platform-title"
        data-testid="platform-order"
        onKeyDown={onKeyDown}
      >
        <style>{answerStyle117 + bookingStyle117 + platformOrderStyle117 + PLATFORM_PENDING_FOOTER_STYLE_117}</style>
        <div className="wrap" data-workshop-screen="PlatformOrder117">
          <div className="row platformDrawerTop117">
            <button
              type="button"
              className="back"
              data-testid="platform-back"
              onClick={h.goBack}
              disabled={h.busy}
              aria-label="Volver"
            >
              ← Volver
            </button>
            <button
              type="button"
              className="link"
              onClick={close}
              disabled={h.busy}
              aria-label="Cerrar pedido de plataforma"
              data-testid="platform-close"
            >
              Cerrar
            </button>
          </div>

          {!canOrders ? (
            <div className="panel stack">
              <h1 id="platform-title" tabIndex={-1}>Pedido de plataforma</h1>
              <p className="msg warn" role="alert">Tu cuenta no puede capturar pedidos.</p>
            </div>
          ) : h.saved !== null ? (
            <SavedOrder117 saved={h.saved} onOpenOrder={props.onOpenOrder} />
          ) : (
            <>
              {h.saved === null ? (
                <div className="spread wrap platformTitleRow117">
                  <div className="platformTitleRow117">
                    <h1 id="platform-title" tabIndex={-1}>{titleText}</h1>
                    {h.stage === 'capture' ? <span className="platformTag117">Captura manual</span> : null}
                  </div>
                </div>
              ) : null}

              {duplicate !== null ? (
                <dialog
                  ref={duplicateDialogRef}
                  className="platformDuplicate117 stack"
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="platform-duplicate-title"
                  aria-describedby="platform-duplicate-desc"
                  data-testid="platform-duplicate"
                  style={{
                    width: 'min(32rem, calc(100vw - 2rem))',
                    maxWidth: 'calc(100vw - 2rem)',
                    maxHeight: 'calc(100vh - 2rem)',
                    overflowY: 'auto',
                    margin: 'auto',
                    boxSizing: 'border-box',
                  }}
                  onCancel={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (!h.busy) h.goBack();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault();
                      event.stopPropagation();
                      if (!h.busy) h.goBack();
                      return;
                    }
                    if (event.key === 'Tab') trapFocus117(event.currentTarget, event);
                  }}
                >
                  <h2 id="platform-duplicate-title" tabIndex={-1}>¿Es el mismo pedido?</h2>
                  <p id="platform-duplicate-desc">
                    Ya existe <b>{duplicate.order.folio}</b> para <b>{duplicate.order.buyer}</b> por <b>{money117(duplicate.order.totalCents)}</b>.
                  </p>
                  {duplicate.order.externalId !== '' ? (
                    <div className="spread"><span>Folio de la plataforma</span><b>{duplicate.order.externalId}</b></div>
                  ) : null}
                  {duplicate.kind === 'exact' ? (
                    <p className="msg warn" role="alert">Corrige el folio para crear otro.</p>
                  ) : (
                    <p className="msg">Coincide la fecha, el comprador y el importe. Puedes confirmar otro pedido.</p>
                  )}
                  <div className="row">
                    <button
                      type="button"
                      className="btn"
                      data-testid="platform-view-existing"
                      onClick={() => h.openExisting(duplicate.order.id)}
                      disabled={h.busy}
                    >
                      Ver pedido existente
                    </button>
                    {duplicate.kind === 'exact' ? (
                      <button
                        type="button"
                        className="btn light"
                        data-testid="platform-correct-folio"
                        onClick={h.correctFolio}
                        disabled={h.busy}
                      >
                        Corregir folio
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn light"
                        data-testid="platform-create-another"
                        onClick={h.confirmAnother}
                        disabled={h.busy}
                      >
                        Crear otro pedido
                      </button>
                    )}
                    <button
                      type="button"
                      className="link"
                      onClick={h.goBack}
                      disabled={h.busy}
                    >
                      Volver
                    </button>
                  </div>
                </dialog>
              ) : null}

              {h.stage === 'capture' ? (
                <div className="stack" aria-busy={h.busy}>
                  <fieldset
                    className="platformFields117"
                    data-testid="platform-fields"
                    disabled={h.busy || pending !== null}
                  >
                    <div className="stack">
                  <div className="panel stack">
                    <h2>Receta</h2>
                    <div className="stack">
                      <label htmlFor="p.recipe">Receta</label>
                      <select
                        id="p.recipe"
                        data-k="p.recipe"
                        value={h.recipeId}
                        onChange={(event) => h.chooseRecipe(event.target.value)}
                        disabled={fieldsDisabled}
                        required
                        aria-required={true}
                        aria-invalid={h.errorField === 'p.recipe' ? true : undefined}
                        aria-describedby={h.errorField === 'p.recipe' ? 'err' : undefined}
                      >
                        <option value="">Elige una receta</option>
                        {h.recipes.map((entry) => {
                          const sameModel = h.recipes.filter((candidate) => candidate.modelId === entry.modelId).length;
                          const optionLabel = sameModel > 1 && entry.size !== '' ? `${entry.name} · ${entry.size}` : entry.name;
                          return (
                            <option key={entry.id} value={entry.id}>
                              {optionLabel}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    {h.recipe !== null ? (
                      <div className="stack" data-testid="platform-recipe">
                        <div className="row">
                          <Photo src={null} alt={h.recipe.name} />
                          <div>
                            <b>{h.recipe.name}</b>
                            <small>{h.recipe.size}</small>
                          </div>
                        </div>
                        {h.recipe.lines.length > 0 ? (
                          <div className="platformRecipeLines117" aria-label="Receta elegida">
                            {h.recipe.lines.map((line) => (
                              <div className="spread" key={line.id}>
                                <span>{line.name}{line.detail ? ` · ${line.detail}` : ''}</span>
                                <b>{line.qty}</b>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="panel stack">
                    <Field
                      id="p.amount"
                      dataKey="p.amount"
                      label="Importe de la plataforma"
                      type="number"
                      step="0.01"
                      min="0"
                      inputMode="decimal"
                      value={h.amount}
                      onChange={h.changeAmount}
                      disabled={fieldsDisabled}
                      required
                      ariaInvalid={h.errorField === 'p.amount'}
                      ariaDescribedBy={h.errorField === 'p.amount' ? 'err' : 'platform-amount-hint'}
                    />
                    <small id="platform-amount-hint">Importe fijo que pagó la plataforma. La receta viaja al pedido para Compras.</small>
                  </div>
                    </div>
                  </fieldset>

                  {h.rulesFailed ? (
                    <div className="panel stack">
                      <p className="msg warn" role="alert">No se pudieron cargar las reglas de compra.</p>
                      <button type="button" className="btn light" onClick={h.retryRules} disabled={h.busy || h.rulesLoading}>
                        Reintentar
                      </button>
                    </div>
                  ) : null}

                  <ErrorRegion117 message={h.error} />

                  <div className="sticky actions platformDrawerFooter117">
                    {pending !== null ? <PendingStatus117 /> : null}
                    <button
                      type="button"
                      className="btn"
                      data-testid="platform-continue"
                      onClick={() => { void h.continueToDelivery(); }}
                      disabled={h.busy || pending !== null}
                      aria-busy={h.busy || pending !== null}
                    >
                      Continuar con la entrega
                    </button>
                  </div>
                </div>
              ) : delivery === null ? (
                <div className="panel stack" role="status">
                  <p>{h.rulesFailed ? 'No se pudieron cargar las reglas de compra.' : 'Cargando reglas de compra…'}</p>
                  {h.rulesFailed ? (
                    <button type="button" className="btn light" onClick={h.retryRules} disabled={h.rulesLoading}>
                      Reintentar
                    </button>
                  ) : null}
                  <ErrorRegion117 message={h.error} />
                </div>
              ) : (
                <div className="stack" aria-busy={h.busy}>
                  <div className="panel spread wrap" data-testid="platform-summary">
                    <div className="row">
                      <Photo src={null} alt={h.recipe?.name ?? 'Ramo'} />
                      <div>
                        <b>{recipeLabel || 'Ramo'}</b>
                        <small>{delivery.buyer.trim() || 'Sin cliente'}</small>
                      </div>
                    </div>
                    <h2 id="platformTotal">{money117(h.totalCents)}</h2>
                  </div>

                  {h.rulesFailed ? (
                    <div className="panel stack">
                      <p className="msg warn" role="alert">No se pudieron cargar las reglas de compra.</p>
                      <button type="button" className="btn light" onClick={h.retryRules} disabled={h.busy || h.rulesLoading}>
                        Reintentar
                      </button>
                    </div>
                  ) : null}

                  {pending !== null ? (
                    <div
                      className="panel stack"
                      role="status"
                      aria-live="polite"
                      data-testid="platform-pending"
                      data-op-id={pending.opId}
                    >
                      <p className="msg warn">{PLATFORM_ORDER_PENDING_NOTICE_117}</p>
                      <p>{PLATFORM_ORDER_LOCAL_NOTICE_117}</p>
                    </div>
                  ) : null}

                  <fieldset
                    className="platformFields117"
                    data-testid="platform-fields"
                    disabled={h.busy || pending !== null}
                  >
                  <div className="split">
                    <div className="panel stack">
                      <details className="adjust job">
                        <summary>{delivery.job.trim() || 'Nombre del encargo'}</summary>
                        <Field
                          id="b.job"
                          label="Solo para el taller (opcional)"
                          value={delivery.job}
                          onChange={(value) => h.editDelivery({ job: value })}
                          disabled={fieldsDisabled}
                          maxLength={60}
                          placeholder="Ej. Aniversario de Sofía"
                        />
                      </details>

                      <h2>Entrega</h2>
                      <Field
                        id="b.day"
                        label="Fecha"
                        type="date"
                        value={delivery.day}
                        onChange={(value) => h.editDelivery({ day: value })}
                        disabled={fieldsDisabled}
                        required
                        ariaInvalid={h.errorField === 'b.day'}
                        ariaDescribedBy={h.errorField === 'b.day' ? 'err' : undefined}
                      />
                      <div className="chips" role="group" aria-label="Forma de entrega">
                        <button
                          type="button"
                          className={delivery.ship ? 'chip' : 'chip on'}
                          aria-pressed={!delivery.ship}
                          onClick={() => h.editDelivery({ ship: false })}
                          disabled={fieldsDisabled}
                        >
                          Recoge en tienda
                        </button>
                        <button
                          type="button"
                          className={delivery.ship ? 'chip on' : 'chip'}
                          aria-pressed={delivery.ship}
                          onClick={() => h.editDelivery({ ship: true })}
                          disabled={fieldsDisabled}
                        >
                          A domicilio
                        </button>
                      </div>

                      {delivery.ship ? (
                        <div className="stack">
                          <Field
                            id="b.shift"
                            label="Turno"
                            value={delivery.shift}
                            onChange={(value) => h.editDelivery({ shift: value })}
                            list="turnList"
                            disabled={fieldsDisabled}
                            required
                            ariaInvalid={h.errorField === 'b.shift'}
                            ariaDescribedBy={h.errorField === 'b.shift' ? 'err' : undefined}
                          />
                          <datalist id="turnList">
                            {shifts.map((shift, index) => (
                              <option key={`${shift}-${index}`} value={shift} />
                            ))}
                          </datalist>
                          {shifts.length > 0 ? (
                            <div className="row tiny">
                              {shifts.map((shift, index) => (
                                <button
                                  key={`${shift}-${index}`}
                                  type="button"
                                  className={delivery.shift === shift ? 'chip on' : 'chip'}
                                  aria-pressed={delivery.shift === shift}
                                  onClick={() => h.editDelivery({ shift })}
                                  disabled={fieldsDisabled}
                                >
                                  {shift}
                                </button>
                              ))}
                            </div>
                          ) : null}

                          <Field
                            id="b.dest"
                            label="Nombre del destinatario"
                            value={delivery.dest}
                            onChange={(value) => h.editDelivery({ dest: value })}
                            disabled={fieldsDisabled}
                            required
                            ariaInvalid={h.errorField === 'b.dest'}
                            ariaDescribedBy={h.errorField === 'b.dest' ? 'err' : undefined}
                          />
                          <Field
                            id="b.addr"
                            label="Calle y número"
                            value={delivery.addr}
                            onChange={(value) => h.editDelivery({ addr: value })}
                            disabled={fieldsDisabled}
                            required
                            ariaInvalid={h.errorField === 'b.addr'}
                            ariaDescribedBy={h.errorField === 'b.addr' ? 'err' : undefined}
                          />
                          <Field
                            id="b.zone"
                            label="Zona o colonia"
                            value={delivery.zone}
                            onChange={(value) => h.editDelivery({ zone: value })}
                            list="zoneList"
                            disabled={fieldsDisabled}
                            required
                            ariaInvalid={h.errorField === 'b.zone'}
                            ariaDescribedBy={h.errorField === 'b.zone' ? 'err' : undefined}
                          />
                          <datalist id="zoneList">
                            {zones.map((zone, index) => (
                              <option key={`${zone}-${index}`} value={zone} />
                            ))}
                          </datalist>
                          <Field
                            id="b.details"
                            label="Referencias del domicilio"
                            value={delivery.details}
                            onChange={(value) => h.editDelivery({ details: value })}
                            disabled={fieldsDisabled}
                          />
                          <Field
                            id="b.driver"
                            label="Quién reparte (opcional)"
                            value={delivery.driver}
                            onChange={(value) => h.editDelivery({ driver: value })}
                            disabled={fieldsDisabled}
                          />
                          <CheckField
                            id="b.surprise"
                            label="Es sorpresa"
                            checked={delivery.surprise}
                            onChange={(checked) => h.editDelivery({ surprise: checked })}
                            disabled={fieldsDisabled}
                          />
                          <Field
                            id="b.fee"
                            label="Costo de envío · MXN"
                            type="number"
                            step="0.01"
                            min="0"
                            inputMode="decimal"
                            value={delivery.fee}
                            onChange={(value) => h.editDelivery({ fee: value })}
                            disabled={fieldsDisabled}
                            ariaInvalid={h.errorField === 'b.fee'}
                            ariaDescribedBy={h.errorField === 'b.fee' ? 'err' : undefined}
                          />
                        </div>
                      ) : (
                        <Field
                          id="b.pickup"
                          label="Hora de recolección"
                          type="time"
                          value={delivery.pickup}
                          onChange={(value) => h.editDelivery({ pickup: value })}
                          disabled={fieldsDisabled}
                          ariaInvalid={h.errorField === 'b.pickup'}
                          ariaDescribedBy={h.errorField === 'b.pickup' ? 'err' : undefined}
                        />
                      )}

                      <Field
                        id="b.card"
                        label="Mensaje de la tarjeta"
                        multiline
                        value={delivery.card}
                        onChange={(value) => h.editDelivery({ card: value })}
                        disabled={fieldsDisabled}
                      />
                    </div>

                    <div className="stack">
                      <div className="panel stack">
                        <h2>Plataforma</h2>
                        <Field
                          id="b.buyer"
                          label="Nombre"
                          value={delivery.buyer}
                          onChange={(value) => h.editDelivery({ buyer: value })}
                          disabled={fieldsDisabled}
                          required
                          autoComplete="name"
                          ariaInvalid={h.errorField === 'b.buyer'}
                          ariaDescribedBy={h.errorField === 'b.buyer' ? 'err' : undefined}
                        />
                        <Field
                          id="b.externalId"
                          label="Folio de la plataforma"
                          value={delivery.externalId ?? ''}
                          onChange={(value) => h.editDelivery({ externalId: value })}
                          disabled={fieldsDisabled}
                          required
                          autoComplete="off"
                          placeholder="Ej. PLT-12345"
                          ariaInvalid={h.errorField === 'b.externalId'}
                          ariaDescribedBy={h.errorField === 'b.externalId' ? 'platform-folio-hint err' : 'platform-folio-hint'}
                        />
                        <small id="platform-folio-hint">
                          Folio externo obligatorio. Se compara aunque cambien mayúsculas, acentos o espacios.
                        </small>
                        <p className="msg" data-testid="platform-note">
                          Sin cotización ni anticipo. El pedido entra en la agenda y en tu lista de compras.
                        </p>
                      </div>

                      <div className="panel stack">
                        <h2>Reglas de compra</h2>
                        <div
                          id="rulesNote"
                          className="stack platformRulesNote117"
                          role="status"
                          aria-live="polite"
                          aria-atomic="true"
                        >
                          {h.warnings.length === 0 && !(h.calc?.error ?? '') && !reasonRequired ? (
                            <p>El pedido cumple las reglas de compra.</p>
                          ) : (
                            <>
                              <p>Revisa antes de continuar</p>
                              {h.warnings.length > 0 ? <p>Puedes hacer una excepción con motivo.</p> : null}
                              {h.warnings.map((warning, index) => (
                                <div className="msg warn" key={`${warning}-${index}`}>{warning}</div>
                              ))}
                            </>
                          )}
                        </div>

                        {showReasonException ? (
                          <div id="exception" className="stack">
                            {reasonRequired ? (
                              <p
                                id="platform-reason-required"
                                className="msg warn"
                                role="alert"
                                data-testid="platform-reason-required"
                              >
                                {PLATFORM_REASON_REQUIRED_MESSAGE_117}
                              </p>
                            ) : null}
                            <Field
                              id="b.reason"
                              label="Motivo de la excepción"
                              multiline
                              value={delivery.reason}
                              onChange={(value) => h.editDelivery({ reason: value })}
                              disabled={fieldsDisabled}
                              required
                              maxLength={200}
                              ariaInvalid={h.errorField === 'b.reason' || reasonRequired}
                              ariaDescribedBy={[
                                h.errorField === 'b.reason' ? 'err' : '',
                                reasonRequired ? 'platform-reason-required' : '',
                              ].filter(Boolean).join(' ') || undefined}
                            />
                          </div>
                        ) : null}

                        <ErrorRegion117 message={h.error} />
                      </div>
                    </div>
                  </div>
                  </fieldset>

                  <div className="sticky actions platformDrawerFooter117">
                    {pending !== null ? <PendingStatus117 /> : null}
                    <button
                      type="button"
                      className="btn"
                      data-testid="platform-submit"
                      onClick={() => {
                        if (duplicate !== null) return;
                        void h.save();
                      }}
                      disabled={h.busy || pending !== null}
                      {...(duplicate !== null ? { disabled: true } : {})}
                      aria-busy={h.busy || pending !== null}
                    >
                      {pending === null ? (
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : null}
                      <span style={{ marginInlineStart: pending === null ? 6 : 0 }}>
                        Agregar a la agenda
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </dialog>
  );
}

export default PlatformOrder117;
