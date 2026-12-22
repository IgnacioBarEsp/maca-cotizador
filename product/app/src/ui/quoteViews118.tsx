// Helpers exclusivos de Cotizar (QuoteHomeScreen117.web) y Mis cotizaciones (DraftList117.web).
// Solo presentación: no escribe dominio, sync, pagos ni permisos. Usa los datos reales que entrega W1.
import * as React from 'react';
import type { HomeRow117 } from './quoteHome117';

export type QuoteViewRow118 = {
  id: string;
  title: string;
  detail?: string;
  when?: string;
  day?: string;
  sortDay?: string;
  createdAt?: string;
  status?: string;
  sent?: true;
  answer?: 'accepted' | 'declined';
  booked?: boolean;
  expired?: boolean;
  archived?: boolean;
  balance?: string;
  badge?: string;
  photo?: string;
  modelId?: string;
};

export type QuoteState118 = 'apartada' | 'aceptada' | 'borrador' | 'vencida' | 'espera' | 'nointeres' | 'archivada';

const MONTHS_118 = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function pad2_118(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function isoDay118(date: Date): string {
  return `${date.getFullYear()}-${pad2_118(date.getMonth() + 1)}-${pad2_118(date.getDate())}`;
}

export function todayIso118(): string {
  return isoDay118(new Date());
}

export function yesterdayIso118(today = todayIso118()): string {
  const date = new Date(`${today}T12:00:00`);
  if (!Number.isFinite(date.getTime())) return '';
  date.setDate(date.getDate() - 1);
  return isoDay118(date);
}

function longDate118(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MONTHS_118[month] ?? '';
  if (!monthName || !Number.isFinite(day)) return iso;
  void year;
  return `${day} de ${monthName}`;
}

export function relativeDay118(row: Pick<QuoteViewRow118, 'day' | 'sortDay' | 'createdAt' | 'when'>, today = todayIso118()): string {
  let day = row.day ?? row.sortDay ?? '';
  if (!day && typeof row.createdAt === 'string') {
    const parsed = new Date(row.createdAt);
    if (!Number.isNaN(parsed.getTime())) day = isoDay118(parsed);
  }
  if (!day && typeof row.when === 'string') {
    const match = /^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/.exec(row.when);
    const dd = match?.[1];
    const mm = match?.[2];
    const yy = match?.[3];
    if (dd !== undefined && mm !== undefined && yy !== undefined) {
      const year = Number(yy.length === 2 ? `20${yy}` : yy);
      day = `${year}-${pad2_118(Number(mm))}-${pad2_118(Number(dd))}`;
    }
  }
  if (!day) return '';
  if (day === today) return 'hoy';
  if (day === yesterdayIso118(today)) return 'ayer';
  return longDate118(day);
}

export function quoteState118(row: QuoteViewRow118): QuoteState118 {
  if (row.archived === true) return 'archivada';
  if (row.booked === true) return 'apartada';
  if (row.answer === 'declined' || row.status === 'rechazada') return 'nointeres';
  if (row.sent !== true || row.status === 'borrador') return 'borrador';
  if (row.answer === 'accepted' || row.status === 'aceptada') return 'aceptada';
  if (row.expired === true) return 'vencida';
  return 'espera';
}

export function quoteStateLabel118(state: QuoteState118): string {
  switch (state) {
    case 'apartada': return 'Apartada';
    case 'aceptada': return 'Aceptada';
    case 'borrador': return 'Sin compartir';
    case 'vencida': return 'Vencida';
    case 'espera': return 'Espera';
    case 'nointeres': return 'No le interesó';
    case 'archivada': return 'Archivada';
  }
}

export function quoteStateParts118(row: QuoteViewRow118, today = todayIso118()): {
  state: QuoteState118;
  label: string;
  rel: string;
} {
  const state = quoteState118(row);
  const rel = relativeDay118(row, today);
  return { state, label: quoteStateLabel118(state), rel };
}

export function quoteDetailKind118(row: QuoteViewRow118): string {
  return quoteState118(row);
}

/** Separa "Nombre · $1,580.80" (título real de listDrafts117) en nombre y precio visible canónicos. */
export function splitQuoteTitle118(title: string, fallback?: string): { name: string; price: string | null } {
  const text = String(title ?? '');
  const match = /^(.*?)\s*·\s*(\$[\d.,]+)\s*$/.exec(text);
  if (match && match[1] && match[2]) return { name: match[1].trim(), price: match[2].trim() };
  const price = typeof fallback === 'string' && fallback.trim() ? fallback.trim() : null;
  return { name: text.trim(), price };
}

/** Formato canónico de dinero: siempre dos decimales y separador de miles es-MX. */
export function formatMoney118(cents: number): string {
  const value = Number.isFinite(cents) ? cents / 100 : 0;
  try {
    return `$${value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  } catch {
    return `$${value.toFixed(2)}`;
  }
}

export function rowTime118(row: Pick<QuoteViewRow118, 'createdAt' | 'day' | 'sortDay' | 'when' | 'id'>): number {
  if (typeof row.createdAt === 'string') {
    const time = Date.parse(row.createdAt);
    if (Number.isFinite(time)) return time;
  }
  const day = row.sortDay ?? row.day;
  if (typeof day === 'string') {
    const time = Date.parse(`${day}T00:00:00`);
    if (Number.isFinite(time)) return time;
  }
  const time = Date.parse(String(row.when ?? ''));
  return Number.isFinite(time) ? time : 0;
}

/** Orden canónico de Inicio: abiertas por fecha, y en escritorio el resto hasta seis. */
export function homeRows118(rows: readonly QuoteViewRow118[], desktop: boolean): QuoteViewRow118[] {
  const sorted = [...rows].sort((a, b) => rowTime118(b) - rowTime118(a));
  const open = sorted.filter((row) => {
    const state = quoteState118(row);
    return state === 'espera' || state === 'borrador';
  });
  if (!desktop) return open.slice(0, 3);
  const rest = sorted.filter((row) => !open.includes(row));
  return open.concat(rest).slice(0, 6);
}

/** Fuente real de filas de Inicio: recent/all de W1 si existe, si no la unión sin duplicados del feed. */
export function collectHomeRows118(feed: {
  drafts: readonly QuoteViewRow118[];
  waiting: readonly QuoteViewRow118[];
  review: readonly QuoteViewRow118[];
  recent?: readonly QuoteViewRow118[];
  all?: readonly QuoteViewRow118[];
  rows?: readonly QuoteViewRow118[];
  quotes?: readonly QuoteViewRow118[];
}): QuoteViewRow118[] {
  const explicit = feed.recent ?? feed.all ?? feed.rows ?? feed.quotes;
  if (Array.isArray(explicit)) return explicit;
  const out: QuoteViewRow118[] = [];
  const seen = new Set<string>();
  for (const item of [...feed.drafts, ...feed.waiting, ...feed.review]) {
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

const RAMO_PALETTES: Record<string, React.CSSProperties> = {
  sun: { '--f1': '#e8b03a', '--c1': '#6b4a2a', '--f2': '#f7f0e6', '--lf': '#7d9a76' } as React.CSSProperties,
  rose: { '--f1': '#e59aae', '--c1': '#a94a64', '--f2': '#f6dfe4', '--lf': '#7d9a76' } as React.CSSProperties,
  lily: { '--f1': '#f4efe6', '--c1': '#d6b04a', '--f2': '#e4dcf0', '--lf': '#86a07d' } as React.CSSProperties,
  tulip: { '--f1': '#d2453f', '--c1': '#8f2622', '--f2': '#f3d4cf', '--lf': '#6f9468' } as React.CSSProperties,
  lila: { '--f1': '#b493d6', '--c1': '#6d4a8f', '--f2': '#ece2f5', '--lf': '#86a07d' } as React.CSSProperties,
  coral: { '--f1': '#f3a8bd', '--c1': '#b0506c', '--f2': '#fbe6ec', '--lf': '#7d9a76' } as React.CSSProperties,
  red: { '--f1': '#b8202e', '--c1': '#6e1019', '--f2': '#f1c9cd', '--lf': '#6f9468' } as React.CSSProperties,
  nube: { '--f1': '#fffaf2', '--c1': '#e3bf55', '--f2': '#f6dfe6', '--lf': '#86a07d' } as React.CSSProperties,
};

export function RamoArt118({ pal, className = 'ph' }: { pal?: string; className?: string }): React.ReactElement {
  return (
    <svg className={className} viewBox="0 0 120 150" aria-hidden="true" style={RAMO_PALETTES[pal ?? 'sun'] ?? RAMO_PALETTES.sun}>
      <ellipse cx="34" cy="62" rx="9" ry="20" style={{ fill: 'var(--lf,#7d9a76)' }} transform="rotate(-35 34 62)" />
      <ellipse cx="88" cy="58" rx="8" ry="19" style={{ fill: 'var(--lf,#7d9a76)' }} transform="rotate(35 88 58)" />
      <ellipse cx="60" cy="24" rx="7" ry="15" style={{ fill: 'var(--lf,#7d9a76)' }} />
      <circle cx="40" cy="44" r="13" style={{ fill: 'var(--f1,#e8b03a)' }} /><circle cx="40" cy="44" r="5.5" style={{ fill: 'var(--c1,#6b4a2a)' }} />
      <circle cx="78" cy="38" r="13" style={{ fill: 'var(--f1,#e8b03a)' }} /><circle cx="78" cy="38" r="5.5" style={{ fill: 'var(--c1,#6b4a2a)' }} />
      <circle cx="60" cy="58" r="14" style={{ fill: 'var(--f1,#e8b03a)' }} /><circle cx="60" cy="58" r="6" style={{ fill: 'var(--c1,#6b4a2a)' }} />
      <circle cx="58" cy="32" r="9.5" style={{ fill: 'var(--f2,#f7f0e6)', stroke: '#d8cbb8' }} />
      <circle cx="30" cy="66" r="9" style={{ fill: 'var(--f2,#f7f0e6)', stroke: '#d8cbb8' }} />
      <circle cx="90" cy="64" r="9" style={{ fill: 'var(--f2,#f7f0e6)', stroke: '#d8cbb8' }} />
      <path d="M22 70 L98 70 L64 146 L56 146 Z" fill="#d9c2a0" stroke="#b89f7a" />
      <path d="M32 70 L60 146 L88 70" fill="none" stroke="#c4a77f" />
      <path d="M14 66 L40 72 L58 140 Z" fill="#e9dcc6" stroke="#c9b597" />
      <path d="M106 66 L80 72 L62 140 Z" fill="#e9dcc6" stroke="#c9b597" />
      <path d="M50 102 q10 8 20 0 M60 104 l-8 14 M60 104 l8 14" fill="none" stroke="#b5654f" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function QuotePhoto118({ photo, className = 'ph' }: { photo?: string; className?: string }): React.ReactElement {
  return photo ? <img className={className} src={photo} alt="" /> : <RamoArt118 className={className} />;
}

/** Divide la parte decimal en .cts igual que cents() del canon (después de pintar). */
export function SplitMoney118({ text, className = 'money' }: { text: string; className?: string }): React.ReactElement {
  const match = /^(.*?)(\.\d{2})(.*)$/.exec(text);
  if (!match) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      {match[1]}
      <span className="cts">{match[2]}</span>
      {match[3]}
    </span>
  );
}

export function Money118({ cents, className = 'money' }: { cents: number; className?: string }): React.ReactElement {
  return <SplitMoney118 text={formatMoney118(cents)} className={className} />;
}

type GlyphName118 =
  | 'back' | 'kebab' | 'flower' | 'plus' | 'wallet' | 'quote' | 'search'
  | 'wait' | 'pen' | 'hourglass' | 'check' | 'down' | 'chevu' | 'chevd' | 'chev'
  | 'copy' | 'share' | 'x' | 'more';

const GLYPH_PATHS_118: Record<GlyphName118, React.ReactNode> = {
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  kebab: <><circle cx="12" cy="5" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="19" r="1.3" fill="currentColor" /></>,
  flower: <><circle cx="12" cy="12" r="2.2" /><g><ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" /><ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(72 12 12)" /><ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(144 12 12)" /><ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(216 12 12)" /><ellipse cx="12" cy="6.3" rx="2.7" ry="3.5" transform="rotate(288 12 12)" /></g></>,
  plus: <path d="M12 5v14M5 12h14" />,
  wallet: <path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1V7Zm0 0 11-3v3M16 13.5h2" />,
  quote: <path d="M5 4h10l4 4v12H5V4Zm4 8h6M9 16h4M15 4v4h4" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  wait: <><path d="M5.5 18.5 4 21l4-1.6c1.2.4 2.6.6 4 .6 4.7 0 8.5-3.4 8.5-7.5S16.7 5 12 5 3.5 8.4 3.5 12.5c0 2.3 1.1 4.4 2.9 5.8" /><path d="M8.6 12.6h.01M12 12.6h.01M15.4 12.6h.01" strokeWidth="2.2" /></>,
  pen: <path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />,
  hourglass: <><path d="M6.5 3.5h11M6.5 20.5h11M8 3.5c0 4.5 4 5.5 4 8.5s-4 4-4 8.5M16 3.5c0 4.5-4 5.5-4 8.5s4 4 4 8.5" /><path d="M9.6 18.4c.8-1.3 4-1.3 4.8 0" /></>,
  check: <path d="M4 12.5l5 5L20 6.5" />,
  down: <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14" />,
  chevu: <path d="M6 15l6-6 6 6" />,
  chevd: <path d="M6 9l6 6 6-6" />,
  chev: <path d="M9 6l6 6-6 6" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="1.5" /><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" /></>,
  share: <path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 11H4v10h16V11h-1" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  more: <><circle cx="5" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="19" cy="12" r="1.3" fill="currentColor" /></>,
};

export function Glyph118({ name, className = '' }: { name: GlyphName118; className?: string }): React.ReactElement {
  return (
    <svg className={`i ${className}`.trim()} aria-hidden="true" viewBox="0 0 24 24">
      {GLYPH_PATHS_118[name]}
    </svg>
  );
}

export function ModeArt118({ art }: { art: 1 | 2 | 3 }): React.ReactElement {
  if (art === 1) {
    return (
      <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 112V58" />
          <path d="M60 92c-10-2-17-9-19-19 10 1 17 8 19 19Zm0-14c10-2 17-9 19-19-10 1-17 8-19 19Z" style={{ fill: 'var(--artFill, none)' }} />
          <circle cx="60" cy="40" r="6" style={{ fill: 'var(--artFill, none)' }} />
          <path d="M60 34c-3-9 0-16 0-16s3 7 0 16Zm6 3c6-7 14-8 14-8s-3 7-14 8Zm-12 0c-6-7-14-8-14-8s3 7 14 8Zm11 8c8 2 12 9 12 9s-8 1-12-9Zm-10 0c-8 2-12 9-12 9s8 1 12-9Z" style={{ fill: 'var(--artFill, none)' }} />
          <path d="M28 112c4-14 2-26-6-36M92 112c-4-14-2-26 6-36" opacity=".55" />
          <path d="M22 76c-5 3-6 9-6 9s6-1 9-6m73-3c5 3 6 9 6 9s-6-1-9-6" opacity=".55" />
        </g>
      </svg>
    );
  }
  if (art === 2) {
    return (
      <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M60 116V66" />
          <path d="M60 98c-12 0-20-7-22-17 11-1 19 6 22 17Zm0-8c10-3 16-10 17-20-10 2-16 9-17 20Z" style={{ fill: 'var(--artFill, none)' }} />
          <path d="M60 66c-13 0-22-9-22-21 0-8 5-14 9-16 2 5 7 8 13 8s11-3 13-8c4 2 9 8 9 16 0 12-9 21-22 21Z" style={{ fill: 'var(--artFill, none)' }} />
          <path d="M47 29c1-8 6-14 13-16 7 2 12 8 13 16" /><path d="M53 37c0-7 3-12 7-14 4 2 7 7 7 14" /><path d="M50 50c3 5 6 7 10 7s7-2 10-7" />
          <circle cx="24" cy="30" r="3" opacity=".55" /><circle cx="98" cy="46" r="2.5" opacity=".55" /><circle cx="92" cy="18" r="1.8" opacity=".55" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="46" cy="96" rx="24" ry="7" style={{ fill: 'var(--artFill, none)' }} />
        <path d="M22 96v-8c0-4 11-7 24-7s24 3 24 7v8" style={{ fill: 'var(--artFill, none)' }} />
        <ellipse cx="46" cy="81" rx="24" ry="7" style={{ fill: 'var(--artFill, none)' }} />
        <path d="M22 81v-8c0-4 11-7 24-7s24 3 24 7v8" style={{ fill: 'var(--artFill, none)' }} />
        <ellipse cx="46" cy="66" rx="24" ry="7" style={{ fill: 'var(--artFill, none)' }} />
        <path d="M88 108V52" />
        <path d="M88 86c8-2 14-8 15-16-8 1-14 7-15 16Z" style={{ fill: 'var(--artFill, none)' }} />
        <circle cx="88" cy="40" r="5" style={{ fill: 'var(--artFill, none)' }} />
        <path d="M88 35c-2-8 0-13 0-13s2 5 0 13Zm5 2c5-6 11-7 11-7s-2 6-11 7Zm-10 0c-5-6-11-7-11-7s2 6 11 7Zm9 7c6 2 9 8 9 8s-6 0-9-8Zm-8 0c-6 2-9 8-9 8s6 0 9-8Z" style={{ fill: 'var(--artFill, none)' }} />
      </g>
    </svg>
  );
}

/** Detalle canónico de una fila (Compartida hoy · espera respuesta / Guardada… / Apartada…). */
export function QuoteStateDetail118({ row, today }: { row: QuoteViewRow118; today?: string }): React.ReactElement {
  const { state, rel } = quoteStateParts118(row, today);
  if (state === 'apartada') {
    return (
      <span className="small" style={{ display: 'block' }}>
        <span className="w-green strong">Apartada</span> {rel}<span className="sep"> ·</span> ya es pedido
      </span>
    );
  }
  if (state === 'aceptada') {
    return (
      <span className="small" style={{ display: 'block' }}>
        <span className="w-green strong">Aceptada</span> {rel}<span className="sep"> ·</span> falta apartar
      </span>
    );
  }
  if (state === 'vencida') {
    return (
      <span className="small" style={{ display: 'block' }}>
        Compartida {rel}<span className="sep"> ·</span> <span className="w-gold strong">venció</span>
      </span>
    );
  }
  if (state === 'espera') {
    return (
      <span className="small" style={{ display: 'block' }}>
        Compartida {rel}<span className="sep"> ·</span> <span className="wait">espera respuesta</span>
      </span>
    );
  }
  if (state === 'nointeres') {
    return (
      <span className="small" style={{ display: 'block' }}>
        Compartida {rel}<span className="sep"> ·</span> <span className="wait">no le interesó</span>
      </span>
    );
  }
  if (state === 'archivada') {
    return (
      <span className="small" style={{ display: 'block' }}>
        Archivada {rel}
      </span>
    );
  }
  return (
    <span className="small" style={{ display: 'block' }}>
      {`Guardada ${rel}, sin compartir`}
    </span>
  );
}

export function VacioRamo118(): React.ReactElement {
  return (
    <svg className="vacio" viewBox="0 0 200 160" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity=".8">
        <path d="M56 78C68 73 80 82 92 76C104 82 116 72 128 78C134 76 140 74 146 77L106 150H94Z" />
        <path d="M78 80L97 148M122 80L103 148" />
        <path d="M86 52c3-1 5 2 3 4c-3 3-8 0-7-4c1-5 8-7 12-3c4 4 2 12-4 14c-7 2-14-3-14-10c0-8 7-14 15-13" />
        <path d="M70 47c-4 8 0 18 10 21M100 45c5 8 2 18-6 22" />
      </g>
      <g className="vf r"><circle cx="86" cy="52" r="10" /><circle cx="118" cy="46" r="9" /></g>
      <g className="vf k"><path d="M56 78C68 73 80 82 92 76C104 82 116 72 128 78C134 76 140 74 146 77L106 150H94Z" /></g>
    </svg>
  );
}
