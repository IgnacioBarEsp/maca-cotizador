// Ajustes del taller › «Seguimiento de pedidos» de la web v1.17 (#560, P-116). Réplica del HTML v1.17 con las
// diferencias de descartadas.md: el small dice «el enlace y el folio», el placeholder usa el folio real y apagar un
// pedido pide confirmar. Lo demás de Ajustes del taller llega con #557.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Track117 } from '../../../shared/src/domain/tracking117';
import type { OrderRecord } from '../order/repository';
import {
  NO_CATALOGO_PERMISSION117,
  findTrackOrder117,
  orderExtensions117Enabled,
  orderTrack117,
  trackCanShare117,
  trackChoice117,
  trackPending117,
  trackStateLabel117,
  trackViewLink117,
  type TrackSetting117,
} from '../order/track117';
import { NO_PEDIDOS_PERMISSION117 } from '../shell/writeLive117';
import { loadPrefs117, resolveTheme117 } from './prefs117';
import { prefsStyle117 } from './prefsStyle117';
import { purchaseStyle117 } from './purchaseStyle117';
import { trackStyle117 } from './trackStyle117';

export type TrackSettingsProps117 = {
  canEditSetting: boolean;
  canEditOrders: boolean;
  orders: readonly OrderRecord[];
  now: () => Date;
  load: () => Promise<TrackSetting117>;
  saveNew: (base: TrackSetting117, on: boolean) => Promise<TrackSetting117>;
  saveOrder: (order: OrderRecord, next: Track117) => Promise<void>;
  /** «Ver pedido y elegir foto»: abre el pedido con su bloque de seguimiento abierto. */
  openOrder: (id: string) => void;
  /** «Ver seguimiento de …» con folio y código, o «Abrir consulta de folio» sin ellos. */
  openTracker: (folio: string | null, code: string | null) => void;
  /** Solo en la pantalla suelta de pruebas; integrada como sección no se dibuja. */
  back?: () => void;
  initialSearch?: string;
  /** Integrada como sección dentro de «Ajustes del taller»: sin encabezado ni pantalla alternativa. */
  embedded?: boolean;
};

/** Lo que «Ajustes del taller» incrusta como sección entre Compras y Reglas. */
export type TrackSettingsSection117Props = Omit<TrackSettingsProps117, 'back' | 'initialSearch' | 'embedded'>;

const ARROW = 'M4 12h16m-7-7 7 7-7 7';
const CAMERA = 'M2 7h5l2-3h6l2 3h5v13H2zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0';

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Abre la consulta pública en otra pestaña, sin `opener` ni `Referer`: el código viaja solo en el fragmento. */
export function openTrackerWindow117(folio: string | null, code: string | null): void {
  if (typeof window === 'undefined' || typeof window.open !== 'function') return;
  const origin = typeof location !== 'undefined' && typeof location.origin === 'string' ? location.origin : '';
  window.open(trackViewLink117(origin, folio, code), '_blank', 'noopener,noreferrer');
}

function themeNow(): 'day' | 'night' {
  const prefs = loadPrefs117();
  let dark = false;
  try {
    dark = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    dark = false;
  }
  return resolveTheme117(prefs.appearance, dark) === 'night' ? 'night' : 'day';
}

export function TrackSettings117(props: TrackSettingsProps117) {
  const enabled117 = orderExtensions117Enabled();
  const [setting, setSetting] = useState<TrackSetting117 | null>(null);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState(props.initialSearch ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmOff, setConfirmOff] = useState<string | null>(null);
  const [theme] = useState(themeNow);
  const alive = useRef(true);
  const busyRef = useRef(false);

  useEffect(() => {
    alive.current = true;
    if (!enabled117) return () => { alive.current = false; };
    void (async () => {
      try {
        const loaded = await props.load();
        if (alive.current) setSetting(loaded);
      } catch (reason) {
        if (alive.current) setLoadError(reason instanceof Error ? reason.message : 'No se pudieron cargar los ajustes del taller.');
      }
    })();
    return () => {
      alive.current = false;
    };
  }, [enabled117]);

  if (!enabled117) return null;

  const run = async (work: () => Promise<void>): Promise<void> => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (reason) {
      if (alive.current) setError(reason instanceof Error && reason.message ? reason.message : 'No se pudo guardar. Intenta de nuevo.');
    } finally {
      busyRef.current = false;
      if (alive.current) setBusy(false);
    }
  };

  const toggleNew = (on: boolean): void => {
    if (!props.canEditSetting) {
      setError(NO_CATALOGO_PERMISSION117);
      return;
    }
    const base = setting;
    if (base === null) return;
    void run(async () => {
      const saved = await props.saveNew(base, on);
      if (alive.current) setSetting(saved);
    });
  };

  const typed = search.trim();
  const found = typed ? findTrackOrder117(search, props.orders) : null;
  const recipientDays = setting?.recipientDays ?? null;
  const track = found ? orderTrack117(found.fields, recipientDays, props.now()) : null;

  const toggleOrder = (order: OrderRecord, on: boolean): void => {
    if (!props.canEditOrders) {
      setError(NO_PEDIDOS_PERMISSION117);
      return;
    }
    const current = orderTrack117(order.fields, recipientDays, props.now());
    if (current.expired) return;
    if (!on) {
      setConfirmOff(order.id);
      return;
    }
    void run(async () => {
      await props.saveOrder(order, trackChoice117(true, current.photoKey));
    });
  };

  const turnOff = (order: OrderRecord): void => {
    if (!props.canEditOrders) {
      setConfirmOff(null);
      setError(NO_PEDIDOS_PERMISSION117);
      return;
    }
    const current = orderTrack117(order.fields, recipientDays, props.now());
    void run(async () => {
      await props.saveOrder(order, trackChoice117(false, current.photoKey));
      if (alive.current) setConfirmOff(null);
    });
  };

  let result: ReactNode = null;
  if (typed) {
    if (found === null || track === null) {
      result = <small data-testid="track-missing">Escribe el folio completo tal como aparece en Agenda.</small>;
    } else {
      const label = (
        <p data-testid="track-found">
          <b>{found.folio}</b> · {trackStateLabel117(found.state, found.modality)}
        </p>
      );
      if (track.expired) {
        result = (
          <>
            {label}
            <small>El plazo de seguimiento terminó. Ya no se puede activar.</small>
          </>
        );
      } else {
        result = (
          <>
            {label}
            <label className="spread toggle">
              <span className="toggleCopy">
                <span>Activar para {found.folio}</span>
              </span>
              <input
                type="checkbox"
                role="switch"
                data-testid="track-existing"
                checked={track.on}
                disabled={busy || confirmOff === found.id}
                aria-disabled={!props.canEditOrders || undefined}
                onChange={(event) => toggleOrder(found, event.target.checked)}
              />
            </label>
            {confirmOff === found.id ? (
              <div className="track560-confirm" role="group" aria-label={`Desactivar seguimiento de ${found.folio}`}>
                <small>¿Desactivar el seguimiento de {found.folio}? El enlace que compartiste dejará de abrir. Si lo vuelves a activar, tendrá un enlace nuevo.</small>
                <div className="track560-confirmActions">
                  <button type="button" className="btn" data-testid="track-off-confirm" disabled={busy} onClick={() => turnOff(found)}>
                    Desactivar seguimiento
                  </button>
                  <button type="button" className="btn light" data-testid="track-off-keep" disabled={busy} onClick={() => setConfirmOff(null)}>
                    Cancelar
                  </button>
                </div>
              </div>
            ) : null}
            {trackCanShare117(track) ? (
              <button type="button" className="link guide" data-testid="track-view" onClick={() => props.openTracker(found.folio, track.code)}>
                <Icon d={ARROW} />
                Ver seguimiento de {found.folio}
              </button>
            ) : null}
            {trackPending117(track) ? <small data-testid="track-pending">El enlace estará listo cuando el pedido llegue al taller.</small> : null}
            <button type="button" className="link guide" data-testid="track-order" onClick={() => props.openOrder(found.id)}>
              <Icon d={CAMERA} />
              Ver pedido y elegir foto
            </button>
          </>
        );
      }
    }
  }

  const panel = (
    <section className="panel stack" aria-labelledby="track560-title">
      <h2 id="track560-title">Seguimiento de pedidos</h2>
      {loadError ? <p className="track560-error" role="alert">{loadError}</p> : null}
      <label className="spread toggle">
        <span className="toggleCopy">
          <span>Activar en pedidos nuevos</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          data-testid="track-new"
          checked={setting?.on === true}
          disabled={setting === null || busy}
          aria-disabled={!props.canEditSetting || undefined}
          onChange={(event) => toggleNew(event.target.checked)}
        />
      </label>
      <small>Quien tenga el enlace y el folio verá el avance y la foto elegida. Activa cada pedido anterior por separado.</small>
      <label className="field">
        <span>Folio de un pedido anterior</span>
        <input
          type="search"
          data-testid="track-search"
          value={search}
          placeholder="Ej. D3-0142"
          autoComplete="off"
          maxLength={36}
          autoCapitalize="characters"
          onChange={(event) => {
            setSearch(event.target.value);
            setConfirmOff(null);
            setError('');
          }}
        />
      </label>
      <div className="track560-result" aria-live="polite" data-testid="track-result">{result}</div>
      {error ? <p className="track560-error" role="alert" data-testid="track-error">{error}</p> : null}
      <button type="button" className="link guide" data-testid="track-lookup" onClick={() => props.openTracker(null, null)}>
        <Icon d={ARROW} />
        Abrir consulta de folio
      </button>
    </section>
  );
  const styles = `${purchaseStyle117}\n${prefsStyle117}\n${trackStyle117}`;

  if (props.embedded) {
    return (
      <div className="prefs548 track560 track560-section" data-workshop-screen="TrackSettings117" data-testid="track-settings" data-theme={theme} data-embedded="true">
        <style>{styles}</style>
        {panel}
      </div>
    );
  }

  return (
    <div className="buy117 prefs548 track560" data-workshop-screen="TrackSettings117" data-testid="track-settings" data-theme={theme}>
      <style>{styles}</style>
      <main className="wrap">
        <header className="head">
          <button type="button" className="link back" data-testid="track-back" onClick={() => props.back?.()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 12H4m7-7-7 7 7 7" />
            </svg>
            Volver
          </button>
          <h1>Ajustes del taller</h1>
        </header>
        {panel}
      </main>
    </div>
  );
}
