// «Seguimiento · Activo/Desactivado» en el detalle del pedido de la web v1.17 (#560, P-116): activar, elegir la foto que
// verá el cliente, ver como cliente y copiar el enlace. Réplica del bloque `.followOrder` de v1.17; apagar pide confirmar
// porque el enlace compartido deja de abrir y volver a encender cambia el código (descartadas.md).
import { useEffect, useRef, useState } from 'react';
import { SETTING_ID } from '../../../shared/src/domain/seed';
import { buildPublicTrack117, shiftNames117, type PublicTrack117 as PublicTrackData117, type Track117 } from '../../../shared/src/domain/tracking117';
import type { Fields } from '../../../shared/src/protocol/types';
import type { AgendaItem117, OrdersProps117 } from '../order/orderTypes117';
import { orderTrack117, saveOrderTrack117, trackLink117, trackPhotos117 } from '../order/track117';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import { TrackCard117 } from './PublicTrack117.web';

const ARROW = 'M4 12h16m-7-7 7 7-7 7';
const COPY = 'M8 8h13v13H8zM15 5V3H3v12h2';
const BOUQUET = 'Foto del ramo';
const NONE = 'Sin foto';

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
  const deps = props.port.deps;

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
  }, [deps, order.fields, order.modelId, order.quoteId]);

  const days = setting?.retentionRecipientDays;
  const recipientDays = Number.isInteger(days) && (days as number) >= 1 ? (days as number) : null;
  const track = orderTrack117(order.fields, recipientDays, new Date());
  const bouquet = photos.bouquet;
  const allowedKeys = new Set(photos.allowed ? photos.allowed.split(',') : []);
  const shown = track.photoKey !== null && allowedKeys.has(track.photoKey) ? track.photoKey : null;

  useEffect(() => {
    let active = true;
    let owned: string | null = null;
    setThumb(null);
    if (shown === null) return () => { active = false; };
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
  }, [shown, props.photos]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!preview || !dialog || typeof dialog.showModal !== 'function') return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [preview]);

  if (setting === undefined || track.expired) return null;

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
    const photoKey = shown;
    void write(photoKey ? { on: true, photoKey } : { on: true });
  };

  const choose = (value: string): void => {
    const photoKey = value === BOUQUET ? bouquet : null;
    void write(photoKey ? { on: track.on, photoKey } : { on: track.on });
  };

  const copy = async (): Promise<void> => {
    if (!track.on || !track.code) return;
    const url = trackLink117(origin117(), track.code);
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
      setPreview(buildPublicTrack117(order.fields, shiftNames117(setting ?? null), new Set(), allowedKeys));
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
                    const ok = await write(shown ? { on: false, photoKey: shown } : { on: false });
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
              <small>Este ramo no tiene foto.</small>
            )}
          </div>
        </div>
        <small>{track.on ? 'Quien tenga el enlace y el folio verá el avance y la foto que elijas.' : 'Puedes probar la vista sin compartir el pedido.'}</small>
        <div className="row wrap">
          <button type="button" className="link" data-testid="track-order-preview" onClick={showPreview}>
            <Icon d={ARROW} />
            Ver como cliente
          </button>
          {track.on && track.code ? (
            <button type="button" className="link" data-testid="track-order-copy" onClick={() => { void copy(); }}>
              <Icon d={COPY} />
              Copiar enlace
            </button>
          ) : null}
        </div>
        {track.on && !track.code ? <small data-testid="track-order-pending">El enlace estará listo cuando el pedido llegue al taller.</small> : null}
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
          style={{ width: 'min(34rem, calc(100vw - 2rem))', maxHeight: 'calc(100vh - 2rem)', overflowY: 'auto', margin: 'auto', padding: 0, border: 0, borderRadius: 18, minHeight: 0 }}
        >
          <div className="wrap">
            <p className="eyebrow">Tu ramo · MACA</p>
            <h1>¿Cómo va tu ramo?</h1>
            <TrackCard117 data={preview} photoUrl={shown ? thumb : null} live={track.on} />
            <button type="button" className="btn" data-testid="track-order-close" onClick={() => setPreview(null)}>
              Listo
            </button>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
