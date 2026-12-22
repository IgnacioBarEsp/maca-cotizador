// Ajustes único v1.18 (#651, P-134): una sola pantalla para apariencia, Agenda, sonido/movimiento,
// compras, seguimiento, PIN/teléfono, datos del taller y limpieza (solo lectura hasta el tramo de retención).
import { useEffect, useRef, useState } from 'react';
import type { Mode541 } from '../../../shared/src/domain/shelf117';
import { kitHaptic, kitPreview, kitReducedMotion } from '../platform/kitWeb';
import { soundsSupported } from '../platform/sounds';
import { loadPrefs117, savePrefs117, type Prefs117 } from './prefs117';
import { PinCreate117 } from './PinLock117.web';
import { clearPin117, hasPin117 } from './pinLock117';
import {
  AGENDA_STYLES_118,
  POST_IT_CHANGES_118,
  agendaStyleOption118,
  DEFAULT_WORKSHOP_STYLE_118,
  postItMechanism118,
  readWorkshopStyle118,
  saveWorkshopStyle118,
  type AgendaStyle118,
  type PostItChange118,
  type WorkshopStylePrefs118,
} from './workshopStyle118';
import { settingsStyle117 } from './settingsStyle117';
import { settingsStyle118 } from './settingsStyle118';
import { TrackSettings117, type TrackSettingsSection117Props } from './TrackSettings117.web';
import type { RetentionProjectionResponse118 } from '../../../shared/src/domain/retention-api118';
import type { RetentionUiPort118 } from './retentionUi118';
import { formatShopDate } from '../catalog/format';
import {
  APARIENCIAS117,
  AVISO_MODO_GUARDADO117,
  MODOS_DESCUENTO117,
  esModoDescuento117,
  type Apariencia117,
} from '../order/settings117';

export type Settings118Props = {
  admin: boolean;
  canCatalog: boolean;
  back: () => void;
  appearance: Apariencia117;
  onAppearance: (value: Apariencia117) => void;
  allowGuest: boolean;
  guestAccess: boolean;
  onGuestAccess: (on: boolean) => void;
  shelfMode: Mode541;
  onShelfMode: (mode: Mode541) => Promise<{ ok?: boolean; message?: string } | void> | { ok?: boolean; message?: string } | void;
  onStock: () => void;
  focusStockSignal?: number;
  track?: TrackSettingsSection117Props;
  onRules: () => void;
  onPreferences?: () => void;
  onAccount?: () => void;
  onHelp?: () => void;
  onLockNow?: () => void;
  prefs118?: Prefs117;
  onPrefs118?: (patch: Partial<Prefs117>) => void;
  stylePrefs118?: WorkshopStylePrefs118;
  onStylePrefs118?: (patch: Partial<WorkshopStylePrefs118>) => void;
  /** #651: authenticated cleaning port; absent in local/guest mode (read-only cause). */
  retention?: RetentionUiPort118 | null;
};

const DEVICE_APPEARANCE: Apariencia117 = APARIENCIAS117[2]!;

function cleanupFailureText118(reason: unknown): string {
  if (reason instanceof Error && reason.message && !/failed to fetch|networkerror|load failed/i.test(reason.message)) {
    return reason.message;
  }
  return 'Sin conexión. Revisa tu internet y vuelve a intentar.';
}

function cleanupDate118(value: string | null): string {
  if (!value) return '';
  return formatShopDate(value, new Date());
}

function cleanupLastRunLabel118(result: string | null): string {
  if (result === 'ok') return 'Correcta';
  if (result === 'partial') return 'Parcial';
  if (result === 'skipped') return 'Omitida';
  if (result === 'error') return 'Con error';
  return '';
}

const THEMES: ReadonlyArray<{ value: Apariencia117; label: string; testId: string }> = [
  { value: APARIENCIAS117[0]!, label: 'Día', testId: 'theme-day' },
  { value: APARIENCIAS117[1]!, label: 'Noche', testId: 'theme-night' },
  { value: DEVICE_APPEARANCE, label: 'Sistema', testId: 'theme-system' },
];

function StyleMini118({ style }: { style: AgendaStyle118 }) {
  const option = agendaStyleOption118(style);
  const ink = style === 'pizarra' ? '#f2efe6' : '#183551';
  const bg =
    style === 'corcho' ? '#c29466'
      : style === 'pizarra' ? '#27352e'
        : style === 'kraft' ? '#caa877'
          : style === 'casillas' ? '#f1ebdf'
            : '#fbf7ee';
  const note = style === 'pizarra' ? '#33423a' : style === 'kraft' ? '#fff6e4' : '#fff8df';
  const phoneInk = option.phone === 'pizarra' ? '#f2efe6' : ink;
  const phoneBg = option.phone === 'corcho' ? '#c29466' : option.phone === 'pizarra' ? '#27352e' : option.phone === 'kraft' ? '#caa877' : '#fbf7ee';
  return (
    <svg className="agenda-sample118" viewBox="0 0 100 64" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="98" height="62" rx="7" fill={style === 'corcho' || style === 'pizarra' ? bg : '#fffdf8'} stroke="#8e8474" strokeWidth="1" />
      <rect x="4" y="4" width="69" height="54" rx="4" fill={bg} />
      {style === 'pizarra' ? <path d="M9 15h22M9 25h28M9 35h18" stroke={ink} strokeWidth="2" strokeLinecap="round" opacity=".92" /> : null}
      {style === 'libreta' ? <><path d="M14 0v60" stroke="#e7a9a0" strokeWidth="1" /><path d="M20 15h45M20 26h45M20 37h45M20 48h45" stroke="#a8c0dc" strokeWidth=".8" /></> : null}
      {style === 'casillas' ? <><path d="M20 12h45M20 24h45M20 36h45M20 48h45" stroke="#b9c6d4" strokeWidth=".8" /><path d="M32 6v52M48 6v52" stroke="#b9c6d4" strokeWidth=".8" /></> : null}
      {style === 'corcho' || style === 'kraft' || style === 'pizarra' || style === 'foto' ? (
        <>
          <rect x="10" y="10" width="22" height="16" rx="1.5" fill={note} transform="rotate(-3 21 18)" />
          <rect x="34" y="13" width="22" height="16" rx="1.5" fill={style === 'pizarra' ? '#3b5045' : '#d3e3f7'} transform="rotate(2 45 21)" />
          {style === 'foto' ? <><rect x="10" y="30" width="28" height="22" rx="2" fill="#fff" stroke="#c9bfae" /><circle cx="24" cy="41" r="5" fill="#e9c27a" /></> : <rect x="10" y="31" width="46" height="16" rx="1.5" fill={style === 'pizarra' ? '#304036' : '#d0ebd4'} />}
        </>
      ) : null}
      {style === 'libreta' || style === 'casillas' ? <><rect x="22" y="10" width="16" height="4" rx="1" fill={ink} opacity=".72" /><rect x="22" y="21" width="16" height="4" rx="1" fill={ink} opacity=".72" /><rect x="22" y="33" width="16" height="4" rx="1" fill={ink} opacity=".72" /></> : null}
      <rect x="74" y="18" width="23" height="42" rx="4" fill="#2a3540" />
      <rect x="76.5" y="22" width="18" height="32" rx="2" fill={phoneBg} />
      {option.bigPhoto ? <rect x="79" y="26" width="13" height="18" rx="1" fill="#fff" stroke="#c9bfae" /> : <><rect x="80" y="26" width="11" height="5" rx="1" fill={option.phone === 'pizarra' ? '#f2efe6' : '#d3e3f7'} /><rect x="80" y="34" width="11" height="5" rx="1" fill={option.phone === 'pizarra' ? '#d8d4c8' : '#d0ebd4'} /><rect x="80" y="42" width="11" height="5" rx="1" fill={option.phone === 'pizarra' ? '#f2efe6' : '#fbe6a0'} /></>}
      <path d="M83.5 58h5" stroke="#fffdf8" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="20" cy="8" r="1.6" fill={phoneInk} />
    </svg>
  );
}

const SOUND_SAMPLES = [
  ['entrega', 'Entrega', 'Al entregar'],
  ['liston', 'Apartar', 'Al apartar un pedido'],
  ['pago', 'Anticipo', 'Al anotar un pago'],
  ['clienta', 'Clienta nueva', 'Al guardar una clienta'],
  ['firma', 'Firma', 'Al confirmar quién recibió'],
] as const;

export function Settings118(props: Settings118Props) {
  const [prefs, setPrefs] = useState<Prefs117>(() => props.prefs118 ?? loadPrefs117());
  const [style, setStyle] = useState<WorkshopStylePrefs118>(() => props.stylePrefs118 ?? readWorkshopStyle118());
  const [pinDialog, setPinDialog] = useState(false);
  const [confirmRemovePin, setConfirmRemovePin] = useState(false);
  const [hasPin, setHasPin] = useState(() => hasPin117());
  const [preview, setPreview] = useState<'entrega' | 'sonidos' | null>(null);
  const [delivered, setDelivered] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [modeSaving, setModeSaving] = useState(false);
  const [modeError, setModeError] = useState('');
  const [mode, setMode] = useState<Mode541>(props.shelfMode);
  const [vibrates, setVibrates] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  const [systemDark, setSystemDark] = useState(false);
  const [cleanup, setCleanup] = useState<RetentionProjectionResponse118 | null>(null);
  const [cleanupState, setCleanupState] = useState<'idle' | 'loading' | 'ready' | 'error'>(() =>
    props.admin && props.retention ? 'loading' : 'idle');
  const [cleanupError, setCleanupError] = useState('');
  const [cleanupBusy, setCleanupBusy] = useState(false);
  const [cleanupConfirm, setCleanupConfirm] = useState<'enable' | 'disable' | null>(null);
  const cleanupSeq = useRef(0);
  const cleanupAlive = useRef(true);
  const cleanupRetryRef = useRef<HTMLButtonElement | null>(null);
  const stockRef = useRef<HTMLButtonElement | null>(null);
  const previewReturnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => { setPrefs(props.prefs118 ?? loadPrefs117()); }, [props.prefs118]);
  useEffect(() => { setStyle(props.stylePrefs118 ?? readWorkshopStyle118()); }, [props.stylePrefs118]);
  useEffect(() => { setMode(props.shelfMode); }, [props.shelfMode]);
  useEffect(() => { setHasPin(hasPin117() && prefs.pin); }, [prefs.pin]);
  useEffect(() => {
    setVibrates(typeof navigator !== 'undefined' && typeof (navigator as Navigator & { vibrate?: unknown }).vibrate === 'function');
    let motion: MediaQueryList | null = null;
    let dark: MediaQueryList | null = null;
    const syncMotion = () => setSystemReduced(Boolean(motion?.matches));
    const syncDark = () => setSystemDark(Boolean(dark?.matches));
    try {
      motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      dark = window.matchMedia('(prefers-color-scheme: dark)');
      syncMotion();
      syncDark();
      motion.addEventListener?.('change', syncMotion);
      dark.addEventListener?.('change', syncDark);
    } catch {
      setSystemReduced(false);
      setSystemDark(false);
    }
    return () => {
      motion?.removeEventListener?.('change', syncMotion);
      dark?.removeEventListener?.('change', syncDark);
    };
  }, []);
  useEffect(() => {
    if (props.focusStockSignal) stockRef.current?.focus();
  }, [props.focusStockSignal]);

  useEffect(() => {
    cleanupAlive.current = true;
    return () => { cleanupAlive.current = false; };
  }, []);

  useEffect(() => {
    if (!props.admin || !props.retention) {
      cleanupSeq.current += 1;
      setCleanup(null);
      setCleanupState('idle');
      setCleanupError('');
      setCleanupConfirm(null);
      return;
    }
    void loadCleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.admin, props.retention]);

  async function loadCleanup() {
    const port = props.retention;
    if (!props.admin || !port) return;
    const seq = ++cleanupSeq.current;
    setCleanupState('loading');
    setCleanupError('');
    try {
      const result = await port.load();
      if (!cleanupAlive.current || seq !== cleanupSeq.current) return;
      setCleanup(result);
      setCleanupState('ready');
    } catch (reason) {
      if (!cleanupAlive.current || seq !== cleanupSeq.current) return;
      setCleanupState('error');
      setCleanupError(cleanupFailureText118(reason));
    }
  }

  async function changeCleanupPolicy(action: 'enable' | 'disable') {
    const port = props.retention;
    if (!port || !cleanup || cleanupBusy) return;
    setCleanupBusy(true);
    setCleanupError('');
    try {
      const result = await port.setPolicy(action, cleanup.policy.revision);
      if (!cleanupAlive.current) return;
      setCleanup(result);
      setCleanupConfirm(null);
      setSavedNotice(action === 'enable'
        ? 'Purga automática activada solo para elementos que entren desde ahora a la Papelera.'
        : 'Purga automática desactivada.');
    } catch (reason) {
      if (!cleanupAlive.current) return;
      setCleanupError(cleanupFailureText118(reason));
    } finally {
      if (cleanupAlive.current) setCleanupBusy(false);
    }
  }

  const updatePrefs = (patch: Partial<Prefs117>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (props.onPrefs118) props.onPrefs118(patch);
    else savePrefs117(next);
  };
  const updateStyle = (patch: Partial<WorkshopStylePrefs118>) => {
    const next = { ...style, ...patch };
    setStyle(next);
    if (props.onStylePrefs118) props.onStylePrefs118(patch);
    else saveWorkshopStyle118(patch);
  };
  const canShelf = props.admin || props.canCatalog;
  const errorMessage = (reason: unknown, fallback: string) => reason instanceof Error && reason.message ? reason.message : fallback;

  const changeMode = async (next: Mode541) => {
    if (!canShelf || modeSaving || !esModoDescuento117(next) || next === mode) return;
    const previous = mode;
    setMode(next);
    setModeSaving(true);
    setModeError('');
    setSavedNotice('');
    try {
      const result = await props.onShelfMode(next);
      if (result && result.ok === false) {
        setMode(previous);
        setModeError(result.message ?? 'No se pudo guardar el cambio. Inténtalo de nuevo.');
        return;
      }
      setSavedNotice(AVISO_MODO_GUARDADO117);
    } catch (reason) {
      setMode(previous);
      setModeError(errorMessage(reason, 'No se pudo guardar el cambio. Inténtalo de nuevo.'));
    } finally {
      setModeSaving(false);
    }
  };

  const notifyStyleSaved = (patch: Partial<WorkshopStylePrefs118>) => {
    updateStyle(patch);
    setSavedNotice('Preferencia guardada en este teléfono.');
  };

  const openPreview = (kind: 'entrega' | 'sonidos') => {
    previewReturnRef.current =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLButtonElement
        ? document.activeElement
        : null;
    setPreview(kind);
    setDelivered(false);
  };

  const closePreview = () => {
    setPreview(null);
    setDelivered(false);
    const target = previewReturnRef.current;
    previewReturnRef.current = null;
    if (!target) return;
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => target.focus());
    else target.focus();
  };

  useEffect(() => {
    if (!preview) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePreview();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [preview]);

  const nightMode =
    props.appearance === APARIENCIAS117[1] ||
    (props.appearance === DEVICE_APPEARANCE && systemDark) ||
    prefs.appearance === 'night' ||
    (prefs.appearance === 'device' && systemDark);

  return (
    <div
      className="buy117 settings557 settings118"
      data-testid="settings-page"
      data-workshop-screen="Settings118"
      data-theme={nightMode ? 'night' : 'day'}
      data-reduce-motion={prefs.reduceMotion || systemReduced ? 'true' : 'false'}
    >
      <style>{settingsStyle117 + settingsStyle118}</style>
      <div className="wrap">
        <header className="head settingsHead118">
          <button type="button" className="back" data-testid="settings-back" onClick={props.back}>← Volver</button>
          <h1 data-testid="settings-title">Ajustes</h1>
        </header>

        {savedNotice ? <p className="notice" role="status" data-testid="settings-saved118">{savedNotice}</p> : null}

        <section className="panel stack js-section118" aria-labelledby="settingsLook118">
          <h2 id="settingsLook118">Cómo se ve</h2>
          <div className="js-row118" role="radiogroup" aria-label="Apariencia">
            {THEMES.map((theme) => {
              const on = props.appearance === theme.value;
              return (
                <button
                  key={theme.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  data-testid={theme.testId}
                  data-kit-sel=""
                  className="js-tile118"
                  aria-pressed={on}
                  onClick={() => props.onAppearance(theme.value)}
                >
                  <span className={`js-theme-draw118 js-theme-${theme.testId.slice(6)}`} aria-hidden="true" />
                  <span>{theme.label}</span>
                </button>
              );
            })}
          </div>
          <div className="js-row118 js-row-two118" role="group" aria-label="Letra">
            {[['normal', 'Normal', !prefs.large], ['grande', 'Grande', prefs.large]].map(([id, label, on]) => (
              <button
                key={String(id)}
                type="button"
                className="js-tile118 js-tile-wide118"
                data-testid={`letter-${id}`}
                aria-pressed={Boolean(on)}
                onClick={() => updatePrefs({ large: id === 'grande' })}
              >
                <span className="js-letter118" aria-hidden="true" style={{ fontSize: id === 'grande' ? 26 : 17 }}>Aa</span>
                <span>{label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="panel stack js-section118" aria-labelledby="settingsAgenda118">
          <h2 id="settingsAgenda118">La Agenda</h2>
          <div className="js-copy118">
            <h3 id="settingsStyle118">Estilo de la Agenda</h3>
            <small>El color de cada post-it dice cómo va el pedido: amarillo apartado, azul armando, verde listo, lila en camino y crema entregado.</small>
          </div>
          <div className="js-style-row118" role="radiogroup" aria-labelledby="settingsStyle118" data-testid="agenda-style-row">
            {AGENDA_STYLES_118.map((option) => {
              const on = style.agendaStyle === option.id;
              const phoneLabel = option.bigPhoto ? 'Libreta con foto grande' : agendaStyleOption118(option.phone).label;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-pressed={on}
                  aria-label={`${option.label}. En el teléfono: ${phoneLabel}`}
                  data-testid={`agenda-style-${option.id}`}
                  className="js-style118"
                  onClick={() => notifyStyleSaved({ agendaStyle: option.id })}
                >
                  <StyleMini118 style={option.id} />
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
          <div className="js-copy118">
            <h3 id="settingsPostit118">Cuando un post-it cambia de estado</h3>
            <small>En el corcho y el kraft; en la pizarra se borra y se reescribe con gis.</small>
          </div>
          <div className="js-row118 js-row-three118" role="radiogroup" aria-labelledby="settingsPostit118" data-testid="post-it-change-row">
            {POST_IT_CHANGES_118.map((change) => {
              const on = postItMechanism118(style.agendaStyle, style.postItChange) === change.id && style.agendaStyle !== 'pizarra';
              return (
                <button
                  key={change.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-pressed={on}
                  data-testid={`post-it-change-${change.id}`}
                  className="js-tile118 js-tile-wide118"
                  onClick={() => notifyStyleSaved({ postItChange: change.id as PostItChange118 })}
                >
                  <span className="js-postit-draw118" aria-hidden="true" data-change={change.id} />
                  <span>{change.label}</span>
                </button>
              );
            })}
          </div>
          {style.agendaStyle === 'pizarra' ? (
            <p className="js-note118" data-testid="pizarra-gis-note">En Pizarra, el cambio se borra y se reescribe con gis.</p>
          ) : null}
        </section>

        <section className="panel stack js-section118" aria-labelledby="settingsSound118">
          <h2 id="settingsSound118">Sonido y movimiento</h2>
          <div className="js-copy118">
            <h3 id="sound-label118">Sonidos de florería</h3>
            <small>Pestañas, ramos, pagos y entregas.</small>
          </div>
          <div className="js-row118 js-row-two118" role="group" aria-labelledby="sound-label118">
            {[['on', 'Con sonido', true], ['off', 'En silencio', false]].map(([id, label, value]) => (
              <button key={String(id)} type="button" className="js-tile118 js-tile-wide118" data-testid={`pref-audio-${id}`} aria-pressed={prefs.audio === value} onClick={() => updatePrefs({ audio: Boolean(value) })}>
                <span className={`js-sound-draw118 ${value ? 'on' : 'off'}`} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="js-copy118">
            <h3 id="vibration-label118">Al tocar</h3>
            <small>{vibrates ? 'Depende del modo del teléfono.' : 'Este navegador no vibra.'}</small>
          </div>
          <div className="js-row118 js-row-two118" role="group" aria-labelledby="vibration-label118">
            {[['on', 'Vibra', true], ['off', 'Sin vibrar', false]].map(([id, label, value]) => (
              <button key={String(id)} type="button" className="js-tile118 js-tile-wide118" data-testid={`pref-vibrate-${id}`} aria-pressed={prefs.vibration === value} disabled={!vibrates} onClick={() => updatePrefs({ vibration: Boolean(value) })}>
                <span className={`js-phone-draw118 ${value ? 'on' : 'off'}`} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="js-copy118">
            <h3 id="motion-label118">Movimiento</h3>
            <small>{systemReduced ? 'Tu equipo pide menos movimiento; se respeta siempre.' : 'El listón, los sellos y los pétalos.'}</small>
          </div>
          <div className="js-row118 js-row-two118" role="group" aria-labelledby="motion-label118">
            {[['full', 'Completo', false], ['reduced', 'Reducido', true]].map(([id, label, value]) => (
              <button key={String(id)} type="button" className="js-tile118 js-tile-wide118" data-testid={`pref-motion-${id}`} aria-pressed={prefs.reduceMotion === value} disabled={systemReduced && !value} onClick={() => updatePrefs({ reduceMotion: Boolean(value) })}>
                <span className={`js-motion-draw118 ${value ? 'reduced' : 'full'}`} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="js-previews118">
            <button type="button" className="js-preview118" data-testid="pref-preview-delivery" onClick={() => openPreview('entrega')}>
              <span className="js-tag-draw118" aria-hidden="true" />
              <span>Probar una entrega</span>
            </button>
            <button type="button" className="js-preview118" data-testid="pref-preview-sounds" onClick={() => openPreview('sonidos')}>
              <span className="js-bell-draw118" aria-hidden="true" />
              <span>Escuchar los sonidos</span>
            </button>
          </div>
        </section>

        <section className="panel stack js-section118" aria-labelledby="settingsShop118">
          <h2 id="settingsShop118">Compras</h2>
          <div className="js-copy118">
            <h3 id="shelf-label118">Descontar flores e insumos</h3>
          </div>
          <div className="js-row118 js-row-three118" role="group" aria-labelledby="shelf-label118">
            {MODOS_DESCUENTO117.map((value) => {
              const id = value === 'Al entregar' ? 'entregar' : value === 'Al marcar listo' ? 'listo' : 'manual';
              const label = value === 'Manual' ? 'A mano' : value;
              const note = value === 'Al entregar' ? 'Se apartan al marcar listo' : value === 'Al marcar listo' ? 'En cuanto está armado' : 'Tú cuentas en Compras';
              return (
                <button key={value} type="button" className="js-tile118 js-shelf118" data-testid={`shelf-mode-${id}`} aria-pressed={mode === value} disabled={!canShelf || modeSaving} onClick={() => { void changeMode(value as Mode541); }}>
                  <span className="js-shelf-draw118" aria-hidden="true" />
                  <span>{label}</span>
                  <small>{note}</small>
                </button>
              );
            })}
          </div>
          <p className="js-note118">{mode === 'Al entregar' ? 'Al marcar listo se apartan los insumos; se descuentan al confirmar la entrega o la recolección.' : mode === 'Al marcar listo' ? 'Si el pedido vuelve a preparación, se repone lo descontado.' : 'El taller no descuenta nada: ajustas tus existencias en Compras.'}</p>
          {!canShelf ? <p className="js-note118">Solo lectura: necesitas permiso para editar catálogo, precios y reglas.</p> : null}
          {modeError ? <p className="warn" role="alert">{modeError}</p> : null}
          <button ref={stockRef} type="button" className="link" data-testid="settings-stock" onClick={props.onStock}>Ver existencias y faltantes</button>
        </section>

        {props.track ? (
          <section className="panel stack js-section118" aria-labelledby="settingsTrack118">
            <h2 id="settingsTrack118">Seguimiento de pedidos</h2>
            <TrackSettings117 {...props.track} embedded />
          </section>
        ) : null}

        <section className="panel stack js-section118" aria-labelledby="settingsPhone118">
          <h2 id="settingsPhone118">En este teléfono</h2>
          <div className="js-copy118">
            <h3 id="pin-label118">Bloqueo</h3>
            <small>Te pediremos el PIN al abrir o tras 15 minutos sin usar el taller.</small>
          </div>
          <div className="js-row118 js-row-two118" role="group" aria-labelledby="pin-label118">
            <button type="button" className="js-tile118 js-tile-wide118" data-testid="pref-pin-off" aria-pressed={!hasPin} onClick={() => { if (hasPin) setConfirmRemovePin(true); }}>
              <span className="js-lock-draw118" aria-hidden="true" />
              <span>Sin PIN</span>
            </button>
            <button type="button" className="js-tile118 js-tile-wide118" data-testid="pref-pin-on" aria-pressed={hasPin} onClick={() => { if (!hasPin) setPinDialog(true); }}>
              <span className="js-lock-draw118 closed" aria-hidden="true" />
              <span>Con PIN</span>
            </button>
          </div>
          <small>Los datos locales no están cifrados.</small>
          {confirmRemovePin ? (
            <div className="prefs548-confirm" role="group" aria-label="Quitar bloqueo con PIN">
              <small>¿Quitar el bloqueo con PIN de este teléfono?</small>
              <div className="prefs548-confirmActions">
                <button type="button" className="btn" data-testid="pref-pin-remove" onClick={() => { clearPin117(); updatePrefs({ pin: false }); setHasPin(false); setConfirmRemovePin(false); setSavedNotice('PIN quitado de este teléfono.'); }}>Quitar PIN</button>
                <button type="button" className="btn light" data-testid="pref-pin-keep" onClick={() => setConfirmRemovePin(false)}>Cancelar</button>
              </div>
            </div>
          ) : null}
          {hasPin && props.onLockNow ? <button type="button" className="btn light pref-contact118" data-testid="pref-lock-now" onClick={props.onLockNow}>Bloquear ahora</button> : null}
          {!soundsSupported ? <small>Este navegador no reproduce sonidos; los demás ajustes siguen disponibles.</small> : null}
        </section>

        {props.admin ? (
          <section className="panel stack js-section118" aria-labelledby="settingsData118">
            <h2 id="settingsData118">Datos del taller</h2>
            <div className="js-copy118">
              <h3 id="guest-label118">Entrar al taller</h3>
              <small>Solo en este navegador. Sin cuenta se usa un espacio separado.</small>
            </div>
            <div className="js-row118 js-row-two118" role="group" aria-labelledby="guest-label118">
              {[['account', 'Solo con cuenta', false], ['guest', 'También sin cuenta', true]].map(([id, label, value]) => (
                <button key={String(id)} type="button" className="js-tile118 js-tile-wide118" data-testid={`guest-access-${id}`} aria-pressed={props.guestAccess === value} disabled={!props.allowGuest} onClick={() => props.onGuestAccess(Boolean(value))}>
                  <span className="js-phone-draw118" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            {!props.allowGuest ? <small>Este despliegue no permite entrar sin cuenta.</small> : null}
          </section>
        ) : null}

        {props.admin ? (
          <section className="panel stack js-section118" aria-labelledby="settingsCleanup118">
            <h2 id="settingsCleanup118">Limpieza del taller</h2>
            {!props.retention ? (
              <p className="js-note118" data-testid="cleanup118-readonly">La limpieza automática está apagada en este modo. Inicia sesión con una cuenta del taller para consultar la política; no se borra nada.</p>
            ) : cleanupState === 'loading' && cleanup === null ? (
              <p className="js-note118" data-testid="cleanup-loading">Cargando estado de limpieza…</p>
            ) : cleanupState === 'error' && cleanup === null ? (
              <div className="js-cleanup118" data-testid="cleanup-error" role="alert">
                <p className="js-note118">{cleanupError}</p>
                <button ref={cleanupRetryRef} type="button" className="btn light" data-testid="cleanup-retry" onClick={() => { void loadCleanup(); }}>Reintentar</button>
              </div>
            ) : cleanup !== null ? (
              <div className="js-cleanup118">
                <p className="js-note118" data-testid="cleanup-status">
                  {cleanup.paused
                    ? 'La limpieza del taller está en pausa por despliegue; no se ejecuta nada.'
                    : cleanup.policy.state === 'active'
                      ? `Purga automática activa. Solo se purgará lo que entre a la Papelera desde el ${cleanupDate118(cleanup.policy.purgeEligibleFrom)} y cumpla 30 días.`
                      : cleanup.policy.state === 'requires_confirmation'
                        ? 'La purga requiere confirmar de nuevo después de restaurar el taller. No se borra nada hasta confirmar.'
                        : cleanup.policy.state === 'invalid'
                          ? 'La política de limpieza no es válida. La purga está apagada; revísala antes de activarla.'
                          : 'La purga automática está apagada. No se borra nada automáticamente.'}
                </p>
                <p className="js-note118" data-testid="cleanup-archive">Archivo automático: los pedidos entregados pasan a Archivados a los 7 días y se pueden sacar del archivo.</p>
                {cleanup.policy.lastRunAt ? (
                  <p className="js-note118" data-testid="cleanup-last-run">
                    Última corrida: {cleanupDate118(cleanup.policy.lastRunAt)}
                    {cleanupLastRunLabel118(cleanup.policy.lastRunResult) ? ` · ${cleanupLastRunLabel118(cleanup.policy.lastRunResult)}` : ''}
                    {cleanup.policy.lastRunSummary ? ` · ${cleanup.policy.lastRunSummary}` : ''}
                  </p>
                ) : <p className="js-note118" data-testid="cleanup-last-run">Todavía no hay corridas registradas.</p>}
                {cleanupError ? <p className="msg warn" role="alert" data-testid="cleanup-action-error">{cleanupError}</p> : null}
                {cleanup.paused ? null : cleanupConfirm === 'enable' ? (
                  <div className="prefs548-confirm" role="group" aria-label="Confirmar purga a 30 días">
                    <small>Al confirmar, la purga quedará activa solo para lo que entre a la Papelera desde ahora y cumpla 30 días. Lo que ya está en la Papelera no se purgará.</small>
                    <div className="prefs548-confirmActions">
                      <button type="button" className="btn" data-testid="cleanup-enable-confirm" disabled={cleanupBusy} aria-busy={cleanupBusy} onClick={() => { void changeCleanupPolicy('enable'); }}>Confirmar activación</button>
                      <button type="button" className="btn light" data-testid="cleanup-cancel" disabled={cleanupBusy} onClick={() => setCleanupConfirm(null)}>Cancelar</button>
                    </div>
                  </div>
                ) : cleanupConfirm === 'disable' ? (
                  <div className="prefs548-confirm" role="group" aria-label="Confirmar desactivar purga">
                    <small>¿Desactivar la purga automática? Las corridas futuras se cancelan; las acciones manuales pendientes se rigen por su propia ventana.</small>
                    <div className="prefs548-confirmActions">
                      <button type="button" className="btn" data-testid="cleanup-disable-confirm" disabled={cleanupBusy} aria-busy={cleanupBusy} onClick={() => { void changeCleanupPolicy('disable'); }}>Desactivar purga</button>
                      <button type="button" className="btn light" data-testid="cleanup-cancel" disabled={cleanupBusy} onClick={() => setCleanupConfirm(null)}>Cancelar</button>
                    </div>
                  </div>
                ) : cleanup.policy.state === 'active' ? (
                  <button type="button" className="btn light" data-testid="cleanup-disable" disabled={cleanupBusy} onClick={() => setCleanupConfirm('disable')}>Desactivar purga</button>
                ) : (
                  <button type="button" className="btn light" data-testid="cleanup-enable" disabled={cleanupBusy} onClick={() => setCleanupConfirm('enable')}>
                    {cleanup.policy.state === 'invalid' ? 'Restablecer y activar purga' : 'Activar purga a 30 días'}
                  </button>
                )}
              </div>
            ) : null}          </section>
        ) : null}

        <details className="js-credits118">
          <summary>Créditos de sonido</summary>
          <small>Sonniss · GDC 2026 Game Audio Bundle. InMotionAudio, Cinematic Sound Design, Just Sound Effects y Sonic Bat. Uso integrado. Prohibido redistribuir como biblioteca o usar para entrenar IA.</small>
        </details>
      </div>

      {pinDialog ? (
        <PinCreate117
          onDone={() => { setPinDialog(false); updatePrefs({ pin: true }); setHasPin(true); setSavedNotice('PIN guardado en este teléfono.'); }}
          onCancel={() => setPinDialog(false)}
        />
      ) : null}

      {preview ? (
        <div className="js-modal-backdrop118" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closePreview(); }}>
          <div className="js-modal118" role="dialog" aria-modal="true" aria-labelledby="js-preview-title" data-testid={`preview-${preview}`}>
            <h2 id="js-preview-title">{preview === 'entrega' ? 'Probar una entrega' : 'Escuchar los sonidos'}</h2>
            {preview === 'entrega' ? (
              <>
                <p className="js-modal-copy118">Así se ve cuando entregas un pedido. Es una muestra: tu Agenda no cambia.</p>
                <div className="js-delivery-scene118">
                  <div className={`js-kraft-tag118 ${delivered ? 'delivered' : ''}`} data-testid="preview-delivery-tag">
                    <span className="js-kraft-cord118" aria-hidden="true" />
                    <span className="js-kraft-hole118" aria-hidden="true" />
                    <span className="js-kraft-name118">Rosa Medina</span>
                    <span className="js-kraft-seal118">{delivered ? 'Entregado' : 'Listo'}</span>
                    <span className="js-kraft-ramo118">Ramo · hoy</span>
                  </div>
                </div>
                <p className="js-modal-copy118">{prefs.audio ? 'Con sonido: al entregar suena la fanfarria.' : 'Está en silencio: con «Con sonido» también suena la fanfarria de entregar.'}</p>
                <button
                  type="button"
                  className="btn js-primary118"
                  data-testid="preview-deliver-button"
                  onClick={() => {
                    if (delivered) { setDelivered(false); return; }
                    setDelivered(true);
                    kitPreview('cierre');
                    if (prefs.vibration) kitHaptic('exito');
                  }}
                >
                  {delivered ? 'Otra vez' : 'Entregar'}
                </button>
              </>
            ) : (
              <>
                <p className="js-modal-copy118">{prefs.audio ? 'Toca uno para oírlo.' : 'Está en silencio: aquí sí suenan, para que los conozcas.'}</p>
                <div className="js-sounds-board118">
                  {SOUND_SAMPLES.map(([cue, name, detail]) => (
                    <button key={cue} type="button" className="js-sound-sample118" data-testid={`preview-sound-${cue}`} onClick={() => { kitPreview('cierre'); if (prefs.vibration) kitHaptic('sel'); }}>
                      <span className="js-sound-wave118" aria-hidden="true" />
                      <b>{name}</b>
                      <small>{detail}</small>
                    </button>
                  ))}
                  {vibrates ? (
                    <button type="button" className="js-sound-sample118" data-testid="preview-sound-vibrate" onClick={() => { try { navigator.vibrate?.([20, 50, 20, 50, 40]); } catch { /* sin vibración */ } }}>
                      <span className="js-phone-draw118" aria-hidden="true" />
                      <b>Vibración</b>
                      <small>Lo que siente la mano</small>
                    </button>
                  ) : null}
                </div>
              </>
            )}
            <button type="button" className="btn light js-close118" data-testid="preview-close" onClick={closePreview}>Cerrar</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export const SETTINGS118_DEFAULT_STYLE = DEFAULT_WORKSHOP_STYLE_118;
