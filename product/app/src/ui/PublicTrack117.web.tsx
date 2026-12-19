// «¿Cómo va tu ramo?»: la página pública de seguimiento de la web v1.17 (#560, P-116). Sin sesión: abre un pedido solo
// con su folio y el código del enlace, que llega en el fragmento (`#acceso=`) y viaja en el cuerpo de la consulta. Los
// textos son los literales de v1.17 del design; la respuesta trae solo lo de `PublicTrack117`, sin datos de nadie.
import { useEffect, useRef, useState } from 'react';
import type { PublicTrack117 as PublicTrackData117 } from '../../../shared/src/domain/tracking117';
import { trackStyle117 } from './trackStyle117';

export const TRACK_API117 = '/api/v1/public/track';
export const TRACK_PHOTO_API117 = '/api/v1/public/track/photo';
export const TRACK_ACCESS_KEY117 = 'maca-track-access-v117';
export const TRACK_NOT_FOUND117 = 'No pudimos consultar este folio. Revisa el número o pide al taller que active este pedido.';
export const TRACK_NETWORK117 = 'No pudimos conectar con el taller. Intenta de nuevo.';
export const TRACK_TOO_MANY117 = 'Demasiados intentos. Espera un momento e intenta de nuevo.';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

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

/** El código de esta pestaña sobrevive a la recarga y a Atrás sin salir de ella. */
function trackSession117(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

function storeTrackCode117(code: string): void {
  if (!code) return;
  try {
    trackSession117()?.setItem(TRACK_ACCESS_KEY117, code.slice(0, 40));
  } catch {
    // Sin almacén de la pestaña, la consulta sigue con el código de la URL.
  }
}

export function readStoredTrackCode117(): string {
  try {
    return (trackSession117()?.getItem(TRACK_ACCESS_KEY117) ?? '').slice(0, 40);
  } catch {
    return '';
  }
}

export function clearStoredTrackCode117(): void {
  try {
    trackSession117()?.removeItem(TRACK_ACCESS_KEY117);
  } catch {
    // Sin almacén de la pestaña no hay nada que limpiar.
  }
}

/** Saves `acceso` for this tab and removes it from the URL fragment after reading it (#560 review M6, m4). */
export function clearTrackAccessFromUrl117(): void {
  try {
    const win = typeof window !== 'undefined' ? window : undefined;
    const loc = win?.location ?? (typeof location !== 'undefined' ? location : undefined);
    const hist = win?.history ?? (typeof history !== 'undefined' ? history : undefined);
    if (!loc || !hist || typeof hist.replaceState !== 'function') return;
    const hash = typeof loc.hash === 'string' ? loc.hash : '';
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    if (!params.has('acceso')) return;
    storeTrackCode117((params.get('acceso') ?? '').slice(0, 40));
    params.delete('acceso');
    const tail = params.toString();
    const pathname = typeof loc.pathname === 'string' ? loc.pathname : '';
    const search = typeof loc.search === 'string' ? loc.search : '';
    hist.replaceState(null, '', `${pathname}${search}${tail ? `#${tail}` : ''}`);
  } catch {
    // Sin historial disponible, la página sigue funcionando.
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
export function TrackCard117({ data, photoUrl, live = true }: { data: PublicTrackData117; photoUrl: string | null; live?: boolean }) {
  return (
    <section className="panel" aria-labelledby="track560-card" data-testid="track-card">
      {live ? <span className="tag">En vivo</span> : null}
      <small>{data.brand}</small>
      <h2 id="track560-card">{data.description}</h2>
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
      {photoUrl ? <img className="photo" src={photoUrl} alt={`Foto de tu ramo · ${data.description}`} /> : null}
      <ol className="steps" aria-label="Avance del pedido">
        {data.steps.map((step) => (
          <li key={step.label} className={step.status} aria-current={step.status === 'ahora' ? 'step' : undefined}>
            <span>{step.label}</span>
            {step.status === 'ahora' ? <span className="now">Ahora</span> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

type Phase117 =
  | { kind: 'form' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'found'; data: PublicTrackData117 };

export type PublicTrackProps117 = {
  /** Para pruebas: el fragmento y el fetch. En el navegador se leen de `location` y `fetch`. */
  hash?: string;
  fetcher?: typeof fetch;
  apiBase?: string;
};

export function PublicTrack117(props: PublicTrackProps117 = {}) {
  const initial = useRef(readTrackHash117(props.hash ?? (typeof location !== 'undefined' ? location.hash : '')));
  if (!initial.current.code) {
    const stored = readStoredTrackCode117();
    if (stored) initial.current = { ...initial.current, code: stored };
  }
  const [folio, setFolio] = useState(initial.current.folio);
  const [phase, setPhase] = useState<Phase117>({ kind: 'form' });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const request = useRef(0);
  const input = useRef<HTMLInputElement | null>(null);
  const call = props.fetcher ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const base = props.apiBase ?? '';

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

  const lookup = async (typed: string): Promise<void> => {
    const id = ++request.current;
    setPhase({ kind: 'loading' });
    setPhotoUrl(null);
    if (!call) {
      setPhase({ kind: 'error', message: TRACK_NETWORK117 });
      return;
    }
    const body = JSON.stringify({ folio: typed.trim(), code: initial.current.code });
    let response: Response;
    try {
      response = await call(`${base}${TRACK_API117}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
    } catch {
      if (id === request.current) setPhase({ kind: 'error', message: TRACK_NETWORK117 });
      return;
    }
    if (id !== request.current) return;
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
    if (id !== request.current) return;
    if (!data) {
      setPhase({ kind: 'error', message: TRACK_NOT_FOUND117 });
      return;
    }
    setPhase({ kind: 'found', data });
    if (!data.photo) return;
    try {
      const photo = await call(`${base}${TRACK_PHOTO_API117}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!photo.ok || id !== request.current || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
      const blob = await photo.blob();
      if (id !== request.current) return;
      setPhotoUrl(URL.createObjectURL(blob));
    } catch {
      // Sin foto, la consulta sigue completa.
    }
  };

  useEffect(() => {
    if (initial.current.folio && initial.current.code) void lookup(initial.current.folio);
  }, []);

  const again = (): void => {
    request.current += 1;
    initial.current = { ...initial.current, code: '' };
    clearStoredTrackCode117();
    setPhotoUrl(null);
    setFolio('');
    setPhase({ kind: 'form' });
    setTimeout(() => input.current?.focus?.(), 0);
  };

  return (
    <div className="track560pub" data-workshop-screen="PublicTrack117" data-testid="public-track">
      <style>{trackStyle117}</style>
      <main className="wrap">
        <p className="eyebrow">Tu ramo · MACA</p>
        <h1>¿Cómo va tu ramo?</h1>
        {phase.kind === 'found' ? (
          <>
            <TrackCard117 data={phase.data} photoUrl={photoUrl} />
            <button type="button" className="btn light" data-testid="track-again" onClick={again}>
              Consultar otro folio
            </button>
          </>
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
            {phase.kind === 'error' ? <p className="msg" role="alert" data-testid="track-message">{phase.message}</p> : null}
            {phase.kind === 'loading' ? <p role="status" data-testid="track-loading">Buscando tu pedido…</p> : null}
            <button type="submit" className="btn" data-testid="track-submit" disabled={phase.kind === 'loading' || !folio.trim()}>
              Ver mi pedido
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
