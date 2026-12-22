// «Seguimiento · Activo/Desactivado» en el detalle del pedido de la web v1.17 (#560, P-116): activar, elegir la foto que
// verá el cliente, ver como cliente y copiar el enlace. Réplica del bloque `.followOrder` de v1.17; apagar pide confirmar
// porque el enlace compartido deja de abrir y volver a encender cambia el código (descartadas.md).
import { useEffect, useRef, useState } from 'react';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { buildPublicTrack117, shiftNames117, trackPublicPhotoKey117, type PublicTrack117 as PublicTrackData117, type Track117 } from '../../../shared/src/domain/tracking117';
import type { Fields } from '../../../shared/src/protocol/types';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import {
  orderExtensions117Enabled,
  orderTrack117,
  saveOrderTrack117,
  trackCanShare117,
  trackChoice117,
  trackPending117,
  trackPhotos117,
  trackShareLink117,
} from '../order/track117';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import { PUBLIC_TRACK_CSS117, TrackCard117 } from './PublicTrack117.web';
import { trackV118Style } from './trackV118Style';

const ARROW = 'M4 12h16m-7-7 7 7-7 7';
const COPY = 'M8 8h13v13H8zM15 5V3H3v12h2';
const BOUQUET = 'Foto del ramo';
const NONE = 'Sin foto';

/** Shared with the public Worker routes: preview shows a photo only for an active opted-in order and allowed source. */
export function trackPreviewPhotoKey117(fields: Fields, allowed: ReadonlySet<string>): string | null {
  return trackPublicPhotoKey117(fields, new Set(), allowed);
}

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function origin117(): string {
  try {
    return typeof location !== 'undefined' && typeof location.origin === 'string' ? location.origin : '';
  } catch {
    return '';
  }
}

export function TrackOrder117({ props, item, refresh, initialOpen = false }: {
  props: OrdersProps117;
  item: AgendaItem117;
  refresh: () => void;
  initialOpen?: boolean;
}) {
  const { order } = item;
  const enabled117 = orderExtensions117Enabled();
  const [setting, setSetting] = useState<Fields | null | undefined>(undefined);
  const [photos, setPhotos] = useState<{ bouquet: string | null; allowed: string }>({ bouquet: null, allowed: '' });
  const [thumb, setThumb] = useState<string | null>(null);
  const [open, setOpen] = useState(initialOpen);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmOff, setConfirmOff] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<string | null>(null);
  const [preview, setPreview] = useState<PublicTrackData117 | null>(null);
  const alive = useRef(true);
  const busyRef = useRef(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previewTriggerRef = useRef<HTMLButtonElement | null>(null);
  const focusReturnRef = useRef<{ trigger: HTMLButtonElement; workshop: string } | null>(null);
  const workshop = (props.ctx as { data?: { workshop?: string } } | undefined)?.data?.workshop ?? '';
  const workshopRef = useRef(workshop);
  workshopRef.current = workshop;
  const deps = props.port.deps;

  const restorePreviewFocus = (): void => {
    const entry = focusReturnRef.current;
    focusReturnRef.current = null;
    if (!entry || !alive.current) return;
    if (entry.workshop !== workshopRef.current) return;
    const trigger = entry.trigger;
    if (!trigger || typeof trigger.focus !== 'function') return;
    if (typeof trigger.isConnected === 'boolean' && !trigger.isConnected) return;
    try {
      trigger.focus();
    } catch {
      // Sin foco disponible, no hay nada que restaurar.
    }
  };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Re-check the allowed photo when the order or its bouquet changes (#560 review M2, m2). The setting and the
  // allowed sources live in the local store, so each change of the order reads them again instead of every render.
  useEffect(() => {
    let active = true;
    if (!enabled117) return () => { active = false; };
    void (async () => {
      try {
        const [record, fresh] = await Promise.all([deps.store.getRecord('setting', SETTING_ID), trackPhotos117(deps, order.fields)]);
        if (!active) return;
        const nextSetting = record && !record.deleted ? record.fields : null;
        setSetting((prev) => (prev !== undefined && JSON.stringify(prev) === JSON.stringify(nextSetting) ? prev : nextSetting));
        const allowed = [...fresh.allowed].sort().join(',');
        setPhotos((prev) => (prev.bouquet === fresh.bouquet && prev.allowed === allowed ? prev : { bouquet: fresh.bouquet, allowed }));
      } catch {
        if (active) {
          setSetting((prev) => (prev === null ? prev : null));
          setPhotos((prev) => (prev.bouquet === null && prev.allowed === '' ? prev : { bouquet: null, allowed: '' }));
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [deps, enabled117, order.fields, order.modelId, order.quoteId]);

  const days = setting?.retentionRecipientDays;
  const recipientDays = Number.isInteger(days) && (days as number) >= 1 ? (days as number) : null;
  const track = orderTrack117(order.fields, recipientDays, new Date());
  const bouquet = photos.bouquet;
  const allowedKeys = new Set(photos.allowed ? photos.allowed.split(',') : []);
  const shown = trackPreviewPhotoKey117(order.fields, allowedKeys);

  useEffect(() => {
    let active = true;
    let owned: string | null = null;
    setThumb(null);
    if (!enabled117 || shown === null) return () => { active = false; };
    void (async () => {
      try {
        const url = await props.photos.preview(shown);
        if (!active) {
          if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
          return;
        }
        owned = url;
        setThumb(url);
      } catch {
        // Sin miniatura; la elección sigue.
      }
    })();
    return () => {
      active = false;
      if (owned && owned.startsWith('blob:')) {
        try { URL.revokeObjectURL(owned); } catch { /* nada */ }
      }
    };
  }, [enabled117, shown, props.photos]);

  // Apagar y volver a encender invalida el enlace anterior: no se conserva el aviso ni el enlace manual.
  useEffect(() => {
    setCopied(false);
    setManual(null);
  }, [order.id, track.on, track.code]);

  useEffect(() => {
    if (!preview) return;
    const dialog = dialogRef.current;
    const modal = Boolean(dialog && typeof dialog.showModal === 'function');
    if (dialog && modal && !dialog.open) dialog.showModal();
    return () => {
      if (dialog && dialog.open && typeof dialog.close === 'function') dialog.close();
      restorePreviewFocus();
    };
  }, [preview]);

  if (!enabled117 || setting === undefined || track.expired) return null;

  const canOrders = props.canWrite ? props.canWrite('pedidos') : true;
  const cancelled = order.state === 'cancelado';
  const choices = bouquet !== null && !cancelled ? [BOUQUET, NONE] : [NONE];

  const write = async (next: Track117): Promise<boolean> => {
    if (busyRef.current) return false;
    if (!canOrders) {
      setError(NO_PEDIDOS_PERMISSION117);
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const ok = await props.mutate((d, live) => saveOrderTrack117(d, live ?? (() => true), order, next));
      if (ok !== true) throw new Error(props.canWrite && !props.canWrite('pedidos') ? NO_PEDIDOS_PERMISSION117 : 'No se pudo guardar. Intenta de nuevo.');
      refresh();
      return true;
    } catch (reason) {
      if (alive.current) setError(reason instanceof Error && reason.message ? reason.message : 'No se pudo guardar. Intenta de nuevo.');
      return false;
    } finally {
      busyRef.current = false;
      if (alive.current) setBusy(false);
    }
  };

  const toggle = (on: boolean): void => {
    if (!canOrders) {
      setError(NO_PEDIDOS_PERMISSION117);
      return;
    }
    if (!on) {
      setConfirmOff(true);
      return;
    }
    void write(trackChoice117(true, shown));
  };

  const choose = (value: string): void => {
    if (!canOrders) {
      setError(NO_PEDIDOS_PERMISSION117);
      return;
    }
    const photoKey = value === BOUQUET ? bouquet : null;
    void write(trackChoice117(track.on, photoKey));
  };

  const copy = async (): Promise<void> => {
    if (!canOrders) return;
    const url = trackShareLink117(origin117(), track);
    if (url === null) return;
    let ok = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        ok = true;
      }
    } catch {
      ok = false;
    }
    setCopied(ok);
    setManual(ok ? null : url);
  };

  const showPreview = (): void => {
    try {
      const next = buildPublicTrack117(order.fields, shiftNames117(setting ?? null), new Set(), allowedKeys);
      focusReturnRef.current = previewTriggerRef.current
        ? { trigger: previewTriggerRef.current, workshop: workshopRef.current }
        : null;
      setPreview(next);
    } catch {
      setError('No se pudo abrir la vista del cliente.');
    }
  };

  return (
    <>
    <details
      className="followOrder"
      data-testid="track-order-block"
      open={open}
      onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary>Seguimiento · {track.on ? 'Activo' : 'Desactivado'}</summary>
      <div className="stack">
        <label className="spread toggle">
          Activar para este pedido
          <input
            type="checkbox"
            role="switch"
            data-testid="track-order-switch"
            checked={track.on}
            disabled={busy || confirmOff}
            aria-disabled={!canOrders || undefined}
            onChange={(event) => toggle(event.target.checked)}
          />
        </label>
        {confirmOff ? (
          <div className="track560-confirm" role="group" aria-label="Desactivar seguimiento de este pedido">
            <small>¿Desactivar el seguimiento de {order.folio}? El enlace que compartiste dejará de abrir. Si lo vuelves a activar, tendrá un enlace nuevo.</small>
            <div className="track560-confirmActions">
              <button
                type="button"
                className="btn"
                data-testid="track-order-off"
                disabled={busy}
                onClick={() => {
                  void (async () => {
                    const ok = await write(trackChoice117(false, shown));
                    if (ok && alive.current) setConfirmOff(false);
                  })();
                }}
              >
                Desactivar seguimiento
              </button>
              <button type="button" className="btn light" data-testid="track-order-keep" disabled={busy} onClick={() => setConfirmOff(false)}>
                Cancelar
              </button>
            </div>
          </div>
        ) : null}
        <div className="row">
          {thumb ? <img className="thumb" src={thumb} alt="Foto visible en seguimiento" /> : null}
          <div className="grow">
            {choices.length > 1 ? (
              canOrders ? (
                <label>
                  Foto que verá tu cliente
                  <select
                    data-testid="track-order-photo"
                    value={shown ? BOUQUET : NONE}
                    disabled={busy}
                    onChange={(event) => choose(event.target.value)}
                  >
                    {choices.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
                  </select>
                </label>
              ) : (
                <p>Foto que verá tu cliente: <strong>{shown ? BOUQUET : NONE}</strong></p>
              )
            ) : (
              <small>Este ramo no tiene foto.</small>
            )}
          </div>
        </div>
        <small>{track.on ? 'Quien tenga el enlace y el folio verá el avance y la foto que elijas.' : 'Puedes probar la vista sin compartir el pedido.'}</small>
        <div className="row wrap">
          <button ref={previewTriggerRef} type="button" className="link" data-testid="track-order-preview" onClick={showPreview}>
            <Icon d={ARROW} />
            Ver como cliente
          </button>
          {canOrders && trackCanShare117(track) ? (
            <button type="button" className="link" data-testid="track-order-copy" onClick={() => { void copy(); }}>
              <Icon d={COPY} />
              Copiar enlace
            </button>
          ) : null}
        </div>
        {trackPending117(track) ? <small data-testid="track-order-pending">El enlace estará listo cuando el pedido llegue al taller.</small> : null}
        {copied ? <span role="status" data-testid="track-order-copied">Enlace copiado · Comparte también el folio</span> : null}
        {manual ? (
          <label>
            Comparte este enlace y el folio
            <input readOnly value={manual} onFocus={(event) => event.currentTarget.select()} data-testid="track-order-manual" />
          </label>
        ) : null}
        {error ? <p className="track560-error" role="alert" data-testid="track-order-error">{error}</p> : null}
      </div>
    </details>
      {preview ? (
        <dialog
          ref={dialogRef}
          className="track560pub"
          aria-label="Vista del cliente"
          data-testid="track-order-dialog"
          onCancel={(event) => {
            event.preventDefault();
            setPreview(null);
          }}
          style={{ width: 'min(34rem, calc(100vw - 2rem))', maxHeight: 'calc(100vh - 2rem)', overflowY: 'auto', margin: 'auto', padding: 0, border: 0, borderRadius: 24, minHeight: 0 }}
        >
          <style>{PUBLIC_TRACK_CSS117 + trackV118Style}</style>
          <div className="wrap">
            <p className="eyebrow">Tu ramo · MACA</p>
            <h1>¿Cómo va tu ramo?</h1>
            <TrackCard117 data={preview} photoUrl={shown ? thumb : null} live={false} />
            <button type="button" className="btn" data-testid="track-order-close" style={{ borderRadius: 4 }} onClick={() => setPreview(null)}>
              Listo
            </button>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
