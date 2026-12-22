// «¿Cómo va tu ramo?»: la página pública de seguimiento de la web v1.17 (#560, P-116). Sin sesión: abre un pedido solo
// con su folio y el código del enlace, que llega en el fragmento (`#acceso=`) y viaja en el cuerpo de la consulta. Los
// textos son los literales de v1.17 del design; la respuesta trae solo lo de `PublicTrack117`, sin datos de nadie.
import { useEffect, useRef, useState, type Ref } from 'react';
import { normalizeFolio117, type PublicTrack117 as PublicTrackData117 } from '../../../shared/src/domain/tracking117';
import { landingUrl117 } from '../page/landingUrl117';
import { trackStyle117 } from './trackStyle117';
import { trackV118Style } from './trackV118Style';

export const TRACK_API117 = '/api/v1/public/track';
export const TRACK_PHOTO_API117 = '/api/v1/public/track/photo';
/** Clave v1.18: mapa JSON por folio normalizado. Nunca reutiliza ni pisa la clave cruda heredada de v1.17. */
export const TRACK_ACCESS_KEY118 = 'maca-track-access-v118';
/** Clave heredada de v1.17 (código crudo sin vínculo a folio): solo se documenta, no se lee ni se escribe aquí. */
export const TRACK_ACCESS_KEY117 = 'maca-track-access-v117';
export const TRACK_NOT_FOUND117 = 'No pudimos consultar este folio. Revisa el número o pide al taller que active este pedido.';
export const TRACK_NEED_ACCESS117 = 'Para consultar este folio abre el enlace de acceso que te envió el taller; si no lo tienes, pídelo al taller.';
export const TRACK_NETWORK117 = 'No pudimos conectar con el taller. Intenta de nuevo.';
export const TRACK_TOO_MANY117 = 'Demasiados intentos. Espera un momento e intenta de nuevo.';
/** Refresco ligero mientras la pestaña está activa; se cancela al ocultarla, salir o cambiar de consulta. */
export const TRACK_REFRESH_MS117 = 5000;

/** CSS aprobado de v1.17, acotado a `.track560pub` para no tocar el resto de la app. */
export const PUBLIC_TRACK_CSS117 = `
.track560pub{color:#183551;font:100%/1.5 "Agenda Jakarta",Arial,sans-serif;--serif:"Agenda Caslon",Georgia,serif;--gold:#805411;--dim:#4a6071;--green:#316849;min-height:100vh;background:radial-gradient(ellipse 72% 53% at 4% -6%,#dbeaf4,transparent),radial-gradient(ellipse 69% 48% at 100% 0,#fae7cfb5,transparent),linear-gradient(#fffdf8,#faf6ee);overflow-wrap:anywhere}
.track560pub *{box-sizing:border-box}
.track560pub [hidden]{display:none!important}
.track560pub header{position:relative;max-width:1080px;margin:auto;padding:23px 0 18px;text-align:center}
.track560pub .brand{display:inline-flex;align-items:center;justify-content:center;min-width:96px;height:46px;padding:0 14px;font:600 .95rem/1 "Agenda Jakarta",Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#183551;border:1px solid #788c96;border-radius:999px;background:#fffdf8}
.track560pub main{max-width:1080px;width:calc(100% - 40px);margin:0 auto;padding-bottom:26px}
.track560pub h1,.track560pub h2,.track560pub p,.track560pub figure,.track560pub ol,.track560pub dl,.track560pub dd,.track560pub dt{margin:0}
.track560pub h1,.track560pub h2{font:400 1.76rem/1.27 var(--serif);text-wrap:balance}
.track560pub .panel{border:1px solid #788c96;border-radius:10px;background:#fffdf8cc;padding:16px}
.track560pub form{display:grid;gap:12px}
.track560pub label{font-size:.94rem;font-weight:600}
.track560pub input,.track560pub button,.track560pub a{font:inherit;color:inherit;min-height:48px;max-width:100%}
.track560pub input{border:1px solid #788c96;background:#fffdf8;width:100%;border-radius:6px;padding:14px;font-size:1.12rem;letter-spacing:.04em;text-transform:uppercase}
.track560pub button{cursor:pointer;background:none;border:0;padding:6px 0;text-decoration:underline;text-underline-offset:5px;text-decoration-color:#718496;font-weight:600;touch-action:manipulation}
.track560pub button:focus-visible,.track560pub input:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.track560pub #folio::placeholder{color:#536473;opacity:1}
.track560pub .btn{background:linear-gradient(136deg,#294f70,#133450);border-radius:6px;padding:14px;color:white;box-shadow:0 5px 11px -6px #17344a85;font:400 1.1rem/1.38 var(--serif);text-decoration:none;min-height:56px}
.track560pub .btn.light{background:none;color:inherit;box-shadow:none;border:0;text-decoration:underline;text-underline-offset:5px;text-decoration-color:#718496;font:600 .94rem/1.5 "Agenda Jakarta",Arial,sans-serif;padding:6px 0;min-height:48px;margin:8px auto;display:block}
.track560pub .msg{color:#8a3227}
.track560pub .eyebrow{text-align:center;color:var(--gold);font-size:.9rem;margin:0 auto 12px}
.track560pub #result{max-width:28rem;margin:6px auto;background:transparent;border:0;border-radius:0;padding:0;box-shadow:none}
.track560pub .brandLine{text-align:center;color:var(--dim);font-size:.86rem;letter-spacing:.04em;margin-bottom:4px}
.track560pub #orderNo{text-align:center;font:500 1rem/1.5 "Agenda Jakarta",Arial,sans-serif;letter-spacing:.045em;margin-bottom:18px;outline:none}
.track560pub .desc{text-align:center;font:400 1.25rem/1.3 var(--serif);margin-bottom:10px}
.track560pub .facts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 12px;margin:14px 0;font-size:.94rem}
.track560pub .facts dt{color:var(--dim);font-weight:600}
.track560pub .facts dd{font-weight:600}
.track560pub #portrait{position:relative;display:grid;place-items:center;margin-inline:auto;width:min(65%,250px)}
.track560pub #portrait img{display:block;width:100%;height:auto;aspect-ratio:1.03;object-fit:cover;border-radius:50% 50% 6px 6px;box-shadow:0 13px 19px -14px #152d4599}
.track560pub #portrait .spray{position:absolute;bottom:-7%;right:-18%;width:53%;pointer-events:none;filter:drop-shadow(0 3px 2px #6640231a)}
.track560pub .spray svg,.track560pub .fallback svg{display:block;width:100%;height:auto}
.track560pub .fallback{width:min(180px,100%);margin:auto}
.track560pub #live{display:flex;align-items:center;justify-content:center;gap:8px;color:var(--green);font-size:.875rem;margin:22px auto 6px}
.track560pub #live:before{content:'';width:7px;height:7px;background:currentColor;border-radius:50%;flex:none}
.track560pub #live.off{color:var(--gold)}
.track560pub #steps{list-style:none;padding:0;margin:14px auto 10px;max-width:19rem}
.track560pub #steps li{position:relative;display:grid;grid-template-columns:26px minmax(0,1fr);gap:13px;align-items:center;min-height:51px;color:var(--dim);padding:7px 0;font-size:1rem}
.track560pub #steps li:not(:last-child):after{content:'';position:absolute;left:12px;top:calc(50% + 10px);height:calc(100% - 20px);width:1px;background:#aca58f}
.track560pub #steps li.past:after{background:#4f8066}
.track560pub #steps .node{width:14px;height:14px;border:1.5px solid #6f7d88;border-radius:50%;place-self:center;display:grid;place-items:center;background:#fffdf9}
.track560pub #steps .past .node{width:20px;height:20px;border:0;background:var(--green);color:#fff}
.track560pub #steps .past .node:before{content:'';width:8px;height:4px;border:solid currentColor;border-width:0 0 1.8px 1.8px;transform:translateY(-1px) rotate(-45deg)}
.track560pub #steps li[aria-current]{color:#173653;padding-block:10px}
.track560pub #steps li[aria-current] .node{border:0;background:transparent;width:25px;height:28px;color:var(--gold)}
.track560pub #steps li[aria-current] .node svg{width:25px;height:28px}
.track560pub #steps li small{display:block;color:var(--gold);font:600 .83rem/1.5 "Agenda Jakarta",Arial,sans-serif;margin-bottom:1px}
.track560pub #steps li strong{font:400 1.37rem/1.32 var(--serif)}
.track560pub #another{display:block;margin:8px auto;text-align:center;font-size:.94rem}
.track560pub .sr{position:absolute;clip-path:inset(50%);height:1px;width:1px;overflow:hidden}
@media(max-width:420px){.track560pub #steps li strong{font-size:1.21rem}}
@media(max-width:839px){.track560pub #orderNo{margin:24px auto 5px}.track560pub #live{margin-top:6px}.track560pub #steps{margin-top:10px}}
@media(max-width:350px){.track560pub #steps li strong{font-size:1.04rem}}
@media(min-width:840px){
 .track560pub header{padding-top:clamp(34px,6vh,74px)}
 .track560pub .brand{min-width:150px;height:50px}
 .track560pub #result{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:center;gap:clamp(30px,7vw,110px);max-width:870px;margin:clamp(35px,10vh,135px) auto 0}
 .track560pub #portrait{width:min(100%,390px)}
 .track560pub #orderNo{text-align:left;font-size:1.12rem}
 .track560pub #live{justify-content:flex-start;margin:0}
 .track560pub #steps{margin:24px 0}
 .track560pub #steps li{min-height:59px}
 .track560pub #steps li strong{font-size:1.48rem}
 .track560pub #another{margin:10px 0}
}
@media(prefers-reduced-motion:no-preference){
 .track560pub #result,#track560pub form{animation:track560enter .36s ease-out}
 .track560pub #steps li[aria-current] strong{display:block;animation:track560enter .3s ease-out}
 .track560pub #steps li[aria-current] svg{animation:track560open .44s cubic-bezier(.2,.8,.34,1.2)}
 @keyframes track560enter{from{opacity:.4;transform:translateY(6px)}}
 @keyframes track560open{from{transform:scale(.5) rotate(-18deg)}}
}
@media(forced-colors:active){.track560pub .brand,.track560pub #steps .past .node{background:CanvasText}.track560pub #steps .past .node:before{color:Canvas}}
.track560pub.night{color-scheme:dark;background:radial-gradient(ellipse 70% 510px at 0 0,#243e4e,transparent),radial-gradient(ellipse 57% 520px at 100% 0,#372e2a,transparent),#16232d;color:#f2e6d2;--gold:#efc17b;--dim:#c1cfce;--green:#a9d8b7}
.track560pub.night .brand{background:#1c2c38;color:#f2e6d2;border-color:#90a2aa}
.track560pub.night .panel{border-color:#90a2aa;background:#1c2c38cc}
.track560pub.night input{background:#1c2c38;color:#f2e6d2;border-color:#90a2aa}
.track560pub.night input::placeholder{color:var(--dim)}
.track560pub.night #steps li[aria-current]{color:#f2e6d2}
.track560pub.night #steps .node{background:#20323f;border-color:#97aab4}
.track560pub.night #steps .past .node{color:#17232c}
.track560pub.night #steps li.past:after{background:var(--green)}
.track560pub.night .msg{color:#ffb5a8}
.track560pub.night button{text-decoration-color:#b6c5cd}
`;

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

function Bloom117() {
  return (
    <svg viewBox="0 0 32 34" aria-hidden="true">
      <path d="M16 32V14M16 30Q8 31 4 22Q13 21 16 30M16 28Q25 28 28 19Q19 19 16 28" stroke="#43644c" fill="#b2c59e" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M16 19Q5 17 6 5L12 8L16 2L20 8L26 5Q27 17 16 19Z" fill="#f1d397" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 7Q15 11 16 19Q17 11 24 7" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function Spray117() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 38C20 24 22 14 28 4M20 26C12 24 6 18 5 12c7 0 13 4 15 14M21 22c6-1 11-5 13-10-6 0-11 3-13 10" fill="#b2c59e" stroke="#43644c" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

/** «sábado 20 de diciembre de 2026», sin hora: la entrega se dice por fecha y turno, como en v1.17. */
export function trackDate117(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const [, y, m, d] = match;
  const at = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  if (Number.isNaN(at.getTime())) return date;
  return `${WEEKDAYS[at.getUTCDay()]} ${at.getUTCDate()} de ${MONTHS[at.getUTCMonth()]} de ${at.getUTCFullYear()}`;
}

/** Lee `acceso` y `folio` del fragmento del enlace. */
export function readTrackHash117(hash: string): { code: string; folio: string } {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  return { code: (params.get('acceso') ?? '').slice(0, 40), folio: (params.get('folio') ?? '').slice(0, 40) };
}

/** El código de esta pestaña se guarda por folio normalizado; nunca se reutiliza para otro folio. */
type TrackAccessMap117 = Record<string, string>;

function trackSession117(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

function readTrackAccessMap117(): TrackAccessMap117 {
  try {
    const raw = trackSession117()?.getItem(TRACK_ACCESS_KEY118);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const map: TrackAccessMap117 = {};
    for (const [folio, code] of Object.entries(parsed as Record<string, unknown>)) {
      const key = normalizeFolio117(folio);
      if (key && typeof code === 'string' && code.length > 0 && code.length <= 40) map[key] = code;
    }
    return map;
  } catch {
    return {};
  }
}

function writeTrackAccessMap117(map: TrackAccessMap117): void {
  try {
    const session = trackSession117();
    if (!session) return;
    if (Object.keys(map).length === 0) session.removeItem(TRACK_ACCESS_KEY118);
    else session.setItem(TRACK_ACCESS_KEY118, JSON.stringify(map));
  } catch {
    // Sin almacén de la pestaña, el mapa en memoria de la montura sigue funcionando.
  }
}

/** Binds one code to one normalized folio in this tab; a raw legacy code without folio is never stored. */
export function bindTrackAccess117(folio: string, code: string): void {
  const key = normalizeFolio117(folio);
  const value = typeof code === 'string' ? code.slice(0, 40) : '';
  if (!key || value === '') return;
  const map = readTrackAccessMap117();
  map[key] = value;
  writeTrackAccessMap117(map);
}

/** Reads only the code bound to this normalized folio; no folio or no match returns empty. */
export function readStoredTrackCode117(folio?: string): string {
  if (!folio) return '';
  const key = normalizeFolio117(folio);
  if (!key) return '';
  return readTrackAccessMap117()[key] ?? '';
}

/** Whether this tab has any v1.18 folio binding; never reads the raw v1.17 key. */
function hasStoredTrackCode117(): boolean {
  return Object.keys(readTrackAccessMap117()).length > 0;
}

export function clearStoredTrackCode117(folio?: string): void {
  try {
    if (!folio) {
      trackSession117()?.removeItem(TRACK_ACCESS_KEY118);
      return;
    }
    const key = normalizeFolio117(folio);
    if (!key) return;
    const map = readTrackAccessMap117();
    delete map[key];
    writeTrackAccessMap117(map);
  } catch {
    // Sin almacén de la pestaña no hay nada que limpiar.
  }
}

function trackLocation117(): { loc?: { hash?: string; pathname?: string; search?: string }; hist?: { replaceState?: (data: unknown, unused: string, url?: string) => void } } {
  const win = typeof window !== 'undefined' ? window as unknown as { location?: { hash?: string; pathname?: string; search?: string }; history?: { replaceState?: (data: unknown, unused: string, url?: string) => void } } : undefined;
  return {
    loc: win?.location ?? (typeof location !== 'undefined' ? location : undefined),
    hist: win?.history ?? (typeof history !== 'undefined' ? history : undefined),
  };
}

/** Saves `acceso` paired with its folio for this tab and removes it from the URL fragment after reading it. */
export function clearTrackAccessFromUrl117(): void {
  try {
    const { loc, hist } = trackLocation117();
    if (!loc || !hist || typeof hist.replaceState !== 'function') return;
    const hash = typeof loc.hash === 'string' ? loc.hash : '';
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    if (!params.has('acceso')) return;
    const code = (params.get('acceso') ?? '').slice(0, 40);
    const folio = (params.get('folio') ?? '').slice(0, 40);
    // Only a complete legacy `#acceso` + `#folio` pair can be bound before the first form submit.
    if (code && folio) bindTrackAccess117(folio, code);
    params.delete('acceso');
    const tail = params.toString();
    const pathname = typeof loc.pathname === 'string' ? loc.pathname : '';
    const search = typeof loc.search === 'string' ? loc.search : '';
    hist.replaceState(null, '', `${pathname}${search}${tail ? `#${tail}` : ''}`);
  } catch {
    // Sin historial disponible, la página sigue funcionando.
  }
}

/** Writes only the sanitized folio fragment after a legacy `#acceso` is bound to its first submitted folio. */
export function writeTrackFolioHash117(folio: string): void {
  try {
    const { loc, hist } = trackLocation117();
    if (!loc || !hist || typeof hist.replaceState !== 'function') return;
    const params = new URLSearchParams(typeof loc.hash === 'string' ? loc.hash.replace(/^#/, '') : '');
    params.delete('acceso');
    if (folio) params.set('folio', folio);
    else params.delete('folio');
    const tail = params.toString();
    const pathname = typeof loc.pathname === 'string' ? loc.pathname : '';
    const search = typeof loc.search === 'string' ? loc.search : '';
    hist.replaceState(null, '', `${pathname}${search}${tail ? `#${tail}` : ''}`);
  } catch {
    // Sin historial, la consulta sigue en memoria.
  }
}

/** Solo lo que la respuesta pública puede traer; cualquier otra forma se trata como «no encontrado». */
export function readPublicTrack117(body: unknown): PublicTrackData117 | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  const steps = Array.isArray(b.steps) ? b.steps : null;
  if (typeof b.brand !== 'string' || typeof b.folio !== 'string' || typeof b.description !== 'string' || typeof b.stage !== 'string') return null;
  if ((b.modality !== 'Envío' && b.modality !== 'Recogen en tienda') || typeof b.date !== 'string' || typeof b.photo !== 'boolean') return null;
  if (b.shift !== null && typeof b.shift !== 'string') return null;
  if (!steps || !steps.every((s) => typeof s === 'object' && s !== null && typeof (s as Record<string, unknown>).label === 'string'
    && ['hecho', 'ahora', 'pendiente'].includes(String((s as Record<string, unknown>).status)))) return null;
  return {
    brand: b.brand, folio: b.folio, description: b.description, stage: b.stage,
    steps: steps.map((s) => ({ label: String((s as Record<string, unknown>).label), status: (s as Record<string, unknown>).status as 'hecho' | 'ahora' | 'pendiente' })),
    modality: b.modality, date: b.date, shift: b.shift as string | null, photo: b.photo,
  };
}

/** La tarjeta del pedido: la misma en la página pública y en «Ver como cliente» del pedido. */
export function TrackCard117({ data, photoUrl, live = true, offline = false, headingRef }: {
  data: PublicTrackData117;
  photoUrl: string | null;
  live?: boolean;
  offline?: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => {
    setPhotoFailed(false);
  }, [photoUrl]);
  const showPhoto = Boolean(photoUrl) && !photoFailed;
  const cancelled = data.stage === 'Pedido cancelado';
  return (
    <section className="panel trackCard" id="result" data-cancelled={cancelled || undefined} aria-labelledby="orderNo" data-testid="track-card">
      <figure id="portrait">
        {showPhoto ? (
          <>
            <img
              className="photo"
              src={photoUrl as string}
              alt={`Foto de tu ramo · ${data.description}`}
              onError={() => setPhotoFailed(true)}
            />
            <span className="spray" aria-hidden="true"><Spray117 /></span>
          </>
        ) : (
          <>
            <div className="fallback" role="img" aria-label="Follaje del ramo" data-testid="track-fallback"><Bloom117 /></div>
            <span className="spray" aria-hidden="true"><Spray117 /></span>
          </>
        )}
      </figure>
      <div className="trackBody">
        <p className="brandLine">{data.brand}</p>
        <h2 id="orderNo" ref={headingRef} tabIndex={-1} data-testid="track-folio-heading">Pedido {data.folio}</h2>
        {live ? (
          <p id="live" className={offline ? 'off' : undefined} data-testid="track-live">
            {offline ? 'Sin conexión · Último estado recibido' : 'En vivo'}
          </p>
        ) : null}
        {data.description ? <p className="desc">{data.description}</p> : null}
        <dl className="facts">
          <dt>Folio</dt>
          <dd>{data.folio}</dd>
          <dt>Etapa</dt>
          <dd data-testid="track-stage">{data.stage}</dd>
          <dt>Entrega</dt>
          <dd>{data.modality}</dd>
          <dt>Fecha</dt>
          <dd>{trackDate117(data.date)}</dd>
          {data.shift ? (
            <>
              <dt>Turno</dt>
              <dd>{data.shift}</dd>
            </>
          ) : null}
        </dl>
        <ol className="steps" id="steps" aria-label="Avance del pedido">
          {data.steps.map((step) => {
            const current = step.status === 'ahora';
            const past = step.status === 'hecho';
            return (
              <li
                key={step.label}
                className={past ? 'past' : current ? 'current' : 'upcoming'}
                aria-current={current ? 'step' : undefined}
              >
                <span className="node" aria-hidden="true">{current ? <Bloom117 /> : null}</span>
                <div>
                  {current ? (
                    <>
                      <small className="now">Ahora</small>
                      <strong>{step.label}</strong>
                    </>
                  ) : step.label}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

type Phase117 =
  | { kind: 'form' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'found'; data: PublicTrackData117 };

type ActiveQuery117 = { body: string };

function trackSignature117(data: PublicTrackData117): string {
  return JSON.stringify([
    data.brand, data.folio, data.description, data.stage, data.steps,
    data.modality, data.date, data.shift, data.photo,
  ]);
}

function isDocumentVisible117(): boolean {
  if (typeof document === 'undefined') return true;
  return document.hidden !== true && document.visibilityState !== 'hidden';
}

export type PublicTrackProps117 = {
  /** Para pruebas: el fragmento y el fetch. En el navegador se leen de `location` y `fetch`. */
  hash?: string;
  fetcher?: typeof fetch;
  apiBase?: string;
};

type TrackTheme118 = 'day' | 'night';

function trackTheme118(): TrackTheme118 {
  try {
    const root = typeof document !== 'undefined' ? document.documentElement as { classList?: { contains?: (name: string) => boolean } } | undefined : undefined;
    if (root?.classList?.contains?.('night')) return 'night';
    if (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches) return 'night';
  } catch {
    // Sin DOM/medios disponibles se conserva el tema Día.
  }
  return 'day';
}

export function PublicTrack117(props: PublicTrackProps117 = {}) {
  const [theme, setTheme] = useState<TrackTheme118>(trackTheme118);
  const bootRef = useRef<{ folio: string; code: string; pendingCode: string; access: TrackAccessMap117 } | null>(null);
  if (bootRef.current === null) {
    const parsed = readTrackHash117(props.hash ?? (typeof location !== 'undefined' ? location.hash : ''));
    const access: TrackAccessMap117 = {};
    let code = '';
    let pendingCode = '';
    let folio = '';
    if (parsed.code && parsed.folio) {
      const key = normalizeFolio117(parsed.folio);
      if (key) {
        access[key] = parsed.code.slice(0, 40);
        bindTrackAccess117(key, parsed.code);
      }
      code = parsed.code;
      folio = parsed.folio;
    } else if (parsed.code) {
      // Legacy `#acceso` without folio: kept only until the first submitted folio binds it once.
      pendingCode = parsed.code.slice(0, 40);
    } else if (parsed.folio) {
      folio = parsed.folio;
      const key = normalizeFolio117(parsed.folio);
      const stored = key ? readStoredTrackCode117(key) : '';
      if (key && stored) access[key] = stored;
      code = stored;
    }
    bootRef.current = { folio, code, pendingCode, access };
  }
  const boot = bootRef.current;
  const bindings = useRef<TrackAccessMap117>(boot.access);
  const pendingCode = useRef(boot.pendingCode);
  const [hasAccess, setHasAccess] = useState<boolean>(Boolean(boot.code || boot.pendingCode || hasStoredTrackCode117()));
  const [folio, setFolio] = useState(boot.folio);
  const [phase, setPhase] = useState<Phase117>(() => (boot.folio && boot.code ? { kind: 'loading' } : { kind: 'form' }));
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [announce, setAnnounce] = useState('');
  const request = useRef(0);
  const input = useRef<HTMLInputElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const active = useRef<ActiveQuery117 | null>(null);
  const lookupCtrl = useRef<AbortController | null>(null);
  const refreshCtrl = useRef<AbortController | null>(null);
  const photoCtrl = useRef<AbortController | null>(null);
  const refreshing = useRef(false);
  const focusOnResult = useRef(false);
  const signature = useRef('');
  const announcement = useRef('');
  const photoUrlRef = useRef<string | null>(null);
  const alive = useRef(true);
  const call = props.fetcher ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const base = props.apiBase ?? '';

  const newController = (): AbortController | null => (typeof AbortController === 'function' ? new AbortController() : null);
  const abort = (ref: { current: AbortController | null }): void => {
    const controller = ref.current;
    ref.current = null;
    if (!controller) return;
    try {
      controller.abort();
    } catch {
      // Un controlador ya cerrado no necesita más.
    }
  };
  const abortLookup = (): void => abort(lookupCtrl);
  const abortPhoto = (): void => abort(photoCtrl);
  const abortRefresh = (): void => {
    abort(refreshCtrl);
    refreshing.current = false;
  };
  const setPhoto = (url: string | null): void => {
    photoUrlRef.current = url;
    setPhotoUrl(url);
  };
  const announceResult = (data: PublicTrackData117): void => {
    const text = `Pedido ${data.folio} · ${data.stage}`;
    if (announcement.current === text) return;
    announcement.current = text;
    setAnnounce(text);
  };

  const loadPhoto = async (id: number, body: string): Promise<void> => {
    if (!call || photoUrlRef.current !== null || photoCtrl.current !== null) return;
    const controller = newController();
    photoCtrl.current = controller;
    try {
      const photo = await call(`${base}${TRACK_PHOTO_API117}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (!photo.ok || id !== request.current || controller?.signal.aborted || !alive.current) return;
      if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
      const blob = await photo.blob();
      if (id !== request.current || controller?.signal.aborted || !alive.current || photoUrlRef.current !== null) return;
      const url = URL.createObjectURL(blob);
      photoUrlRef.current = url;
      setPhotoUrl(url);
    } catch {
      // Sin foto, la consulta sigue completa con el follaje de v1.17.
    } finally {
      if (photoCtrl.current === controller) photoCtrl.current = null;
    }
  };

  const lookup = async (typed: string): Promise<void> => {
    const id = ++request.current;
    abortLookup();
    abortRefresh();
    abortPhoto();
    active.current = null;
    signature.current = '';
    announcement.current = '';
    focusOnResult.current = false;
    setAnnounce('');
    setOffline(false);
    setPhoto(null);
    setFolio(typed);
    const normalized = normalizeFolio117(typed);
    const key = normalized ?? typed.trim().toUpperCase();
    if (pendingCode.current && normalized) {
      bindings.current[normalized] = pendingCode.current;
      bindTrackAccess117(normalized, pendingCode.current);
      pendingCode.current = '';
      setHasAccess(true);
    }
    const code = bindings.current[key] ?? (normalized ? readStoredTrackCode117(normalized) : '');
    if (!code) {
      // Sin código ligado a este folio no se consulta al Worker ni se gasta un intento del límite público.
      setPhase({ kind: 'error', message: TRACK_NEED_ACCESS117 });
      return;
    }
    if (normalized) {
      bindings.current[normalized] = code;
      setHasAccess(true);
      writeTrackFolioHash117(normalized);
    }
    setPhase({ kind: 'loading' });
    if (!call) {
      setPhase({ kind: 'error', message: TRACK_NETWORK117 });
      return;
    }
    const body = JSON.stringify({ folio: typed.trim(), code });
    const controller = newController();
    lookupCtrl.current = controller;
    let response: Response;
    try {
      response = await call(`${base}${TRACK_API117}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        ...(controller ? { signal: controller.signal } : {}),
      });
    } catch {
      if (id === request.current && !controller?.signal.aborted && alive.current) {
        setPhase({ kind: 'error', message: TRACK_NETWORK117 });
      }
      return;
    } finally {
      if (lookupCtrl.current === controller) lookupCtrl.current = null;
    }
    if (id !== request.current || !alive.current) return;
    if (response.status === 429) {
      setPhase({ kind: 'error', message: TRACK_TOO_MANY117 });
      return;
    }
    if (!response.ok) {
      setPhase({ kind: 'error', message: response.status === 404 ? TRACK_NOT_FOUND117 : TRACK_NETWORK117 });
      return;
    }
    let data: PublicTrackData117 | null = null;
    try {
      data = readPublicTrack117(await response.json());
    } catch {
      data = null;
    }
    if (id !== request.current || !alive.current) return;
    if (!data) {
      setPhase({ kind: 'error', message: TRACK_NOT_FOUND117 });
      return;
    }
    active.current = { body };
    signature.current = trackSignature117(data);
    focusOnResult.current = true;
    setPhase({ kind: 'found', data });
    announceResult(data);
    if (data.photo) void loadPhoto(id, body);
  };

  const closeCurrent = (message: string): void => {
    request.current += 1;
    abortLookup();
    abortRefresh();
    abortPhoto();
    active.current = null;
    signature.current = '';
    announcement.current = '';
    focusOnResult.current = false;
    setAnnounce('');
    setOffline(false);
    setPhoto(null);
    setPhase({ kind: 'error', message });
  };

  const applyRefresh = (id: number, data: PublicTrackData117, body: string): void => {
    if (id !== request.current) return;
    setOffline(false);
    const next = trackSignature117(data);
    if (next === signature.current) return;
    signature.current = next;
    setPhase({ kind: 'found', data });
    announceResult(data);
    if (!data.photo) {
      abortPhoto();
      setPhoto(null);
    } else if (photoUrlRef.current === null) {
      void loadPhoto(id, body);
    }
  };

  const refreshActive = async (): Promise<void> => {
    const current = active.current;
    if (!current || !call || refreshing.current || !isDocumentVisible117()) return;
    const id = request.current;
    const controller = newController();
    refreshCtrl.current = controller;
    refreshing.current = true;
    try {
      const response = await call(`${base}${TRACK_API117}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: current.body,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (id !== request.current || controller?.signal.aborted || !alive.current) return;
      if (response.status === 404) {
        closeCurrent(TRACK_NOT_FOUND117);
        return;
      }
      if (!response.ok) {
        setOffline(true);
        return;
      }
      let data: PublicTrackData117 | null = null;
      try {
        data = readPublicTrack117(await response.json());
      } catch {
        data = null;
      }
      if (id !== request.current || controller?.signal.aborted || !alive.current) return;
      if (!data) {
        closeCurrent(TRACK_NOT_FOUND117);
        return;
      }
      applyRefresh(id, data, current.body);
    } catch {
      if (id === request.current && !controller?.signal.aborted && alive.current) setOffline(true);
    } finally {
      if (refreshCtrl.current === controller) {
        refreshCtrl.current = null;
        refreshing.current = false;
      }
    }
  };

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      request.current += 1;
      abortLookup();
      abortRefresh();
      abortPhoto();
    };
  }, []);

  useEffect(() => {
    const updateTheme = () => setTheme(trackTheme118());
    let media: MediaQueryList | null = null;
    try {
      media = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
      media?.addEventListener?.('change', updateTheme);
    } catch {
      media = null;
    }
    updateTheme();
    return () => {
      try { media?.removeEventListener?.('change', updateTheme); } catch { /* sin medios */ }
    };
  }, []);

  useEffect(() => {
    clearTrackAccessFromUrl117();
    if (typeof document === 'undefined' || !document.head || typeof document.createElement !== 'function') return;
    const added: HTMLMetaElement[] = [];
    for (const [name, content] of [['robots', 'noindex, nofollow'], ['referrer', 'no-referrer']] as const) {
      const meta = document.createElement('meta');
      meta.setAttribute('name', name);
      meta.setAttribute('content', content);
      document.head.appendChild(meta);
      added.push(meta);
    }
    const title = document.title;
    document.title = '¿Cómo va tu ramo?';
    return () => {
      for (const meta of added) meta.remove?.();
      document.title = title;
    };
  }, []);

  useEffect(() => () => {
    if (photoUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(photoUrl);
  }, [photoUrl]);

  useEffect(() => {
    if (phase.kind !== 'found' || !focusOnResult.current) return;
    focusOnResult.current = false;
    try {
      headingRef.current?.focus?.({ preventScroll: true });
    } catch {
      headingRef.current?.focus?.();
    }
    try {
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
    } catch {
      // Sin ventana desplazable, el foco basta.
    }
  }, [phase]);

  useEffect(() => {
    if (phase.kind !== 'found') return;
    const doc = typeof document !== 'undefined' ? document : null;
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = (): void => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
    const start = (): void => {
      if (timer !== null || !isDocumentVisible117()) return;
      timer = setInterval(() => { void refreshActive(); }, TRACK_REFRESH_MS117);
    };
    const onVisibility = (): void => {
      if (isDocumentVisible117()) {
        start();
        void refreshActive();
      } else {
        stop();
        abortRefresh();
      }
    };
    start();
    doc?.addEventListener?.('visibilitychange', onVisibility);
    return () => {
      stop();
      doc?.removeEventListener?.('visibilitychange', onVisibility);
      abortRefresh();
    };
    // El refresco se reanuda al volver a un resultado; los datos cambian por refs sin reiniciar el intervalo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase.kind]);

  useEffect(() => {
    if (boot.folio && boot.code) void lookup(boot.folio);
    // Solo al abrir con enlace; después la consulta se pide desde el formulario.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const win = typeof window !== 'undefined' ? window : undefined;
    if (!win || typeof win.addEventListener !== 'function') return;
    const onHashChange = (): void => {
      const { loc } = trackLocation117();
      const next = readTrackHash117(typeof loc?.hash === 'string' ? loc.hash : '');
      if (!next.code && !next.folio) return;
      if (next.code && next.folio) {
        const key = normalizeFolio117(next.folio);
        if (key) {
          bindings.current[key] = next.code.slice(0, 40);
          bindTrackAccess117(key, next.code);
        }
        pendingCode.current = '';
        setHasAccess(true);
        clearTrackAccessFromUrl117();
        setFolio(next.folio);
        void lookup(next.folio);
        return;
      }
      if (next.code) {
        request.current += 1;
        abortLookup();
        abortRefresh();
        abortPhoto();
        active.current = null;
        signature.current = '';
        pendingCode.current = next.code.slice(0, 40);
        setHasAccess(true);
        clearTrackAccessFromUrl117();
        setPhoto(null);
        setOffline(false);
        setAnnounce('');
        setFolio('');
        setPhase({ kind: 'form' });
        return;
      }
      const key = normalizeFolio117(next.folio);
      const saved = (key ? bindings.current[key] : undefined) ?? readStoredTrackCode117(next.folio);
      if (key && saved) {
        bindings.current[key] = saved;
        setHasAccess(true);
      }
      if (saved) {
        void lookup(next.folio);
        return;
      }
      request.current += 1;
      abortLookup();
      abortRefresh();
      abortPhoto();
      active.current = null;
      signature.current = '';
      pendingCode.current = '';
      setPhoto(null);
      setOffline(false);
      setAnnounce('');
      setFolio(next.folio);
      setPhase({ kind: 'form' });
    };
    win.addEventListener('hashchange', onHashChange);
    return () => win.removeEventListener('hashchange', onHashChange);
    // El listener lee el fragmento actual en cada evento; lookup usa refs estables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const again = (): void => {
    request.current += 1;
    abortLookup();
    abortRefresh();
    abortPhoto();
    active.current = null;
    signature.current = '';
    announcement.current = '';
    focusOnResult.current = false;
    pendingCode.current = '';
    setPhoto(null);
    setOffline(false);
    setAnnounce('');
    setFolio('');
    setPhase({ kind: 'form' });
    setTimeout(() => input.current?.focus?.(), 0);
  };

  return (
    <div
      className={`track560pub track118${theme === 'night' ? ' night' : ''}`}
      data-theme={theme}
      data-workshop-screen="PublicTrack117"
      data-testid="public-track"
    >
      <style>{trackStyle117 + PUBLIC_TRACK_CSS117 + trackV118Style}</style>
      <header>
        <span className="brand" role="img" aria-label="MACA">MACA</span>
      </header>
      <main className="wrap">
        <p className="eyebrow">Tu ramo · MACA</p>
        <h1>¿Cómo va tu ramo?</h1>
        {phase.kind === 'found' ? (
          <>
            <TrackCard117
              data={phase.data}
              photoUrl={photoUrl}
              live
              offline={offline}
              headingRef={headingRef}
            />
            <button type="button" className="btn light" id="another" data-testid="track-again" onClick={again}>
              Consultar otro folio
            </button>
          </>
        ) : phase.kind === 'loading' ? (
          <section className="panel trackCard" id="result" aria-busy="true" data-testid="track-card">
            <p role="status" data-testid="track-loading">Buscando tu pedido…</p>
          </section>
        ) : (
          <form
            className="panel"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (folio.trim()) void lookup(folio);
            }}
          >
            <label>
              Folio de cotización o pedido
              <input
                ref={input}
                id="folio"
                data-testid="track-folio"
                value={folio}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={36}
                aria-describedby="track560-help"
                onChange={(event) => setFolio(event.target.value)}
              />
            </label>
            <small id="track560-help">Escribe el folio que aparece en tu tarjeta.</small>
            {!hasAccess ? (
              <div className="track118-access" data-testid="track-access-note">
                <p>Para consultar tu pedido necesitas el folio y el enlace de acceso que te envió el taller.</p>
                <p>
                  <a href={landingUrl117().replace(/\/+$/, '') + '/#como-pedir'}>Volver a Cómo pedir</a>
                  {' · '}
                  <a href="https://wa.me/523512035945?text=Hola%2C%20quisiera%20consultar%20el%20estado%20de%20mi%20pedido.%20Mi%20folio%20es%20" target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
                </p>
              </div>
            ) : null}
            {phase.kind === 'error' ? <p className="msg" role="alert" data-testid="track-message">{phase.message}</p> : null}
            <button type="submit" className="btn" data-testid="track-submit" disabled={!folio.trim()}>
              Ver mi pedido
            </button>
          </form>
        )}
        <div className="sr" aria-live="polite" id="announce" data-testid="track-announce">{announce}</div>
      </main>
    </div>
  );
}
