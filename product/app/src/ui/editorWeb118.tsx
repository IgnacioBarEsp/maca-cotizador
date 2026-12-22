// Helpers DOM solo web para Editor v1.18 (P-134, W3). Reutilizables por la hoja Compartir / escena enviada.
// No importa vistas viejas ni hojas de estilo RN. Todo es DOM con clases canónicas bajo .m118-editor / .m118-share.
import * as React from 'react';
import { kitReducedMotion } from '../platform/kitWeb';
import { EDITOR_ICONS_118 } from './editorIcons118';

export const MONTHS_ES_118 = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'] as const;

/** Dinero canónico v1.18: siempre 2 decimales, separador de miles es-MX. */
export function formatMoney118(cents: number): string {
  const safe = Number.isFinite(cents) ? Math.round(cents) : 0;
  const neg = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100).toLocaleString('en-US');
  const frac = String(abs % 100).padStart(2, '0');
  return `${neg}$${whole}.${frac}`;
}

/** Normaliza un importe de texto del dominio ($15, $22.5, 60) a $15.00 / $22.50 sin tocar el resto del texto. */
export function normalizeMoneyText118(text: string): string {
  return text.replace(/\$(\d+(?:\.\d+)?)/g, (_m, raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return _m;
    return '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  });
}

export function parseMoneyNumber118(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? Math.round(raw * 100) : null;
  if (typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^0-9.,-]/g, '').replace(/,/g, '.');
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

export function isoDate118(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addDays118(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
  next.setDate(next.getDate() + days);
  return next;
}

/** fdate() canónico corto: «29 de diciembre» (día + mes, sin año). */
export function longDate118(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day)) return iso;
  return `${day} de ${MONTHS_ES_118[month - 1]}`;
}

/** Crea la etiqueta con centavos más chicos (.cts) como hace cents() en v1.18. */
export function moneyParts118(text: string): { int: string; cents: string } | null {
  const i = text.lastIndexOf('.');
  if (i < 0) return null;
  const tail = text.slice(i, i + 3);
  if (!/^\.\d\d$/.test(tail)) return null;
  return { int: text.slice(0, i), cents: tail };
}

export function Money118({
  text,
  cents,
  className,
  testID,
}: {
  text?: string;
  cents?: number | null;
  className?: string;
  testID?: string;
}): React.ReactElement {
  const raw = text !== undefined ? text : cents == null ? '' : formatMoney118(cents);
  const parts = moneyParts118(raw);
  const cls = className ? `money ${className}` : 'money';
  return (
    <span className={cls} data-testid={testID}>
      {parts ? (
        <>
          {parts.int}
          <span className="cts">{parts.cents}</span>
        </>
      ) : (
        raw
      )}
    </span>
  );
}

const DIGITS = '0123456789'.split('');

/** Réplica DOM de roll() v1.18: «Te cuesta» usa columnas de dígitos; el lector ve el texto completo en .sr.
 *  Con movimiento reducido (sistema o preferencia guardada) se pinta el importe real como texto plano. */
export function Roll118({ value, rollKey }: { value: number; rollKey: string }): React.ReactElement {
  const text = formatMoney118(value);
  if (kitReducedMotion()) {
    return (
      <span className="money" data-roll={rollKey} data-val={text}>
        {text}
      </span>
    );
  }
  const dot = text.lastIndexOf('.');
  return (
    <span className="roll money" data-roll={rollKey} data-val={text}>
      <span className="sr">{text}</span>
      <span className="vis" aria-hidden="true">
        {Array.from(text).map((ch, index) => {
          const c = index >= dot ? ' c' : '';
          if (/\d/.test(ch)) {
            return (
              <span key={index} className={`dg${c}`}>
                <span className="col" data-d={ch} style={{ transform: `translateY(${-Number(ch) * 1.2}em)` }}>
                  {DIGITS.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            );
          }
          return (
            <span key={index} className={`ch${c}`}>
              {ch}
            </span>
          );
        })}
      </span>
    </span>
  );
}

export function Icon118({ id, className }: { id: string; className?: string }): React.ReactElement {
  const cls = className ? `i ${className}` : 'i';
  switch (id) {
    case 'plus':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      );
    case 'minus':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h14" />
        </svg>
      );
    case 'pen':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4" />
        </svg>
      );
    case 'share':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 11H4v10h16V11h-1" />
        </svg>
      );
    case 'chev':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6l6 6-6 6" />
        </svg>
      );
    case 'down':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14" />
        </svg>
      );
    case 'copy':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="8" y="8" width="12" height="12" rx="1.5" />
          <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
        </svg>
      );
    case 'print':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 9V3.5h10V9M7 17H4.5V10a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v7H17" />
          <rect x="7" y="14" width="10" height="6.5" />
        </svg>
      );
    case 'image':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <circle cx="9" cy="10" r="1.8" />
          <path d="m4 18 5.5-5 4 3.5 2.5-2 4.5 3.5" />
        </svg>
      );
    case 'check':
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12.5l5 5L20 6.5" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="6" />
        </svg>
      );
  }
}

export function ArrowBack118({ className }: { className?: string }): React.ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 12H5m6-6-6 6 6 6" />
    </svg>
  );
}

export function Trazo118(): React.ReactElement {
  return (
    <svg className="trazo" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 5.4C19 3.1 37 6.6 55 4.7S85 3.2 98 4.9" />
    </svg>
  );
}

type LineKind = 'gerbera' | 'nube' | 'rosa' | 'tulipan' | 'girasol' | 'eucalipto' | 'papel' | 'cinta' | 'caja' | 'flor';

export function lineKind118(name: string): LineKind {
  const n = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (/gerbera|margarita/.test(n)) return 'gerbera';
  if (/nube|gipso|lluvia|astromelia/.test(n)) return 'nube';
  if (/rosa|peonia|ranunculo/.test(n)) return 'rosa';
  if (/tulipan/.test(n)) return 'tulipan';
  if (/girasol/.test(n)) return 'girasol';
  if (/eucalipto|follaje|ruscus|helecho|verde|hoja|salal/.test(n)) return 'eucalipto';
  if (/papel|kraft|coreano|envoltura|celofan|pliego/.test(n)) return 'papel';
  if (/liston|cinta|raffia|yute|cordel|liston/.test(n)) return 'cinta';
  if (/caja|base|canasta|carton|bolsa/.test(n)) return 'caja';
  return 'flor';
}

const ICO_VAR_118: Record<string, string> = {
  Roja: '#d2453f', Blanca: '#fbfaf6', Blanco: '#fbfaf6', Rosa: '#e8a0b4',
  Lila: '#b9a0db', Naranja: '#f0a23a', Negro: '#3a3a40',
};

function icoNorm118(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Mismo criterio de búsqueda que icoFind de v1.18: nombre exacto o primera palabra contra nombre+alias. */
function findIcon118(name: string): { key: string; col: string } {
  const n = icoNorm118(name).trim();
  const first = ' ' + n.split(' ')[0] + ' ';
  const list = Object.entries(EDITOR_ICONS_118);
  const exact = list.find(([, icon]) => icoNorm118(icon.n) === n);
  if (exact) return { key: exact[0], col: exact[1].col };
  const alias = list.find(([, icon]) => (' ' + icoNorm118(icon.n + ' ' + icon.q) + ' ').includes(first));
  if (alias) {
    const rest = name.split(/\s+/).slice(1);
    const variant = rest.map((word) => word.charAt(0).toLocaleUpperCase('es') + word.slice(1).toLocaleLowerCase('es')).find((word) => ICO_VAR_118[word] !== undefined);
    return { key: alias[0], col: (variant ? ICO_VAR_118[variant] : undefined) ?? alias[1].col };
  }
  return { key: /\b(papel|liston|caja|celofan|pellon|tela|malla)\b/.test(n) ? 'punto' : 'flor', col: '' };
}

/** Dibujo canónico lineIco de v1.18 (mismo SVG, colores y variante de la receta). */
export function LineIcon118({ name }: { name: string }): React.ReactElement {
  const found = findIcon118(name);
  const icon = EDITOR_ICONS_118[found.key] ?? EDITOR_ICONS_118.punto;
  const color = found.col || icon?.col || '';
  const style = { ['--ic' as string]: color } as React.CSSProperties;
  return (
    <svg
      className="ico"
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      style={style}
      dangerouslySetInnerHTML={{ __html: icon?.svg ?? '' }}
    />
  );
}

export type CardOptionView118 = {
  name: string;
  size: string;
  priceCents: number | null;
  depositCents: number | null;
  image: string | null;
  description?: string;
};

export type CardView118 = {
  name: string;
  size: string;
  priceCents: number | null;
  depositCents: number | null;
  percent: number;
  expiry: string;
  expiryLabel: string;
  how: 'En el mensaje' | 'En la tarjeta' | 'No incluir' | string;
  folio: string | null;
  image: string | null;
  options?: readonly CardOptionView118[];
  ariaLabel?: string;
};

export function cardSummary118(card: Pick<CardView118, 'how' | 'expiryLabel' | 'folio' | 'image'>, photoLabel = 'Foto del ramo'): string {
  const how = card.how === 'No incluir' ? 'sin cómo comprar' : 'cómo comprar ' + String(card.how).toLowerCase();
  return [photoLabel, how, 'válida hasta el ' + card.expiryLabel].concat(card.folio ? ['con folio'] : []).join(' · ');
}

function CardFallbackArt118(): React.ReactElement {
  return (
    <svg className="ill" viewBox="0 0 52 54" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M26 17v22M26 17l-5-3M26 17l5-3" />
        <path d="M26 39c-8 0-13-5-14-11 6 0 11 3 14 8 3-5 8-8 14-8-1 6-6 11-14 11Z" fill="currentColor" fillOpacity=".18" />
        <path d="M26 32c-4-3-5-8-2-12 3 2 5 6 4 10M26 32c4-3 5-8 2-12-3 2-5 6-4 10" fill="currentColor" fillOpacity=".24" />
        <path d="M26 22c-3-2-3-6 0-9 3 3 3 7 0 9Z" fill="currentColor" fillOpacity=".28" />
      </g>
    </svg>
  );
}

export function CardArt118({ src, mini = false, onError }: { src: string | null; mini?: boolean; onError?: () => void }): React.ReactElement {
  if (src) {
    return <img className={mini ? '' : 'ill'} src={src} alt="" onError={onError} />;
  }
  if (mini) {
    return (
      <svg viewBox="0 0 52 54" aria-hidden="true" fill="none">
        <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 18v22M26 40c-8 0-13-5-14-11 6 0 11 3 14 8 3-5 8-8 14-8-1 6-6 11-14 11Z" fill="currentColor" fillOpacity=".2" />
          <path d="M26 22c-3-2-3-6 0-9 3 3 3 7 0 9Z" fill="currentColor" fillOpacity=".3" />
        </g>
      </svg>
    );
  }
  return <CardFallbackArt118 />;
}

/** Tarjeta pública canónica v1.18 en DOM con datos reales (misma pieza para editor y escena enviada/Compartir). */
export function PublicCard118({ card, className, testID }: { card: CardView118; className?: string; testID?: string }): React.ReactElement {
  const options = card.options && card.options.length > 1 ? card.options : null;
  const sameName = options !== null && options[0] && options[1] && options[0].name.trim() === options[1].name.trim();
  const priceLabel = card.priceCents === null ? 'Revisar precio' : `${formatMoney118(card.priceCents)} MXN`;
  const depositLabel = card.depositCents === null ? null : formatMoney118(card.depositCents);
  const aria = card.ariaLabel ?? `Cotización para la clienta: ${card.name}, ${card.size.toLowerCase()}, ${priceLabel}${depositLabel ? `, anticipo ${depositLabel}` : ''}, válida hasta el ${card.expiryLabel}${card.folio ? `, folio ${card.folio}` : ''}${depositLabel && card.how === 'En la tarjeta' ? ', con cómo apartar' : ''}`;
  return (
    <div className={className ? `card ${className}` : 'card'} role="img" aria-label={aria} data-testid={testID}>
      <div className="mk">MACA</div>
      <div className="mk2">Florería</div>
      {options ? (
        <>
          {options.map((option) => (
            <div className="ops" key={`${option.name}-${option.size}`}>
              <p>
                <span>
                  <b>Opción {options.indexOf(option) + 1}</b>
                  {sameName ? '' : ' ' + option.name} · {option.size.toLowerCase()}
                </span>
                <span>{option.priceCents === null ? 'Revisar precio' : formatMoney118(option.priceCents)}</span>
              </p>
            </div>
          ))}
          {options.every((option) => option.priceCents !== null) ? <div className="dep">Anticipo del {card.percent} % para apartar</div> : null}
        </>
      ) : (
        <>
          <CardArt118 src={card.image} />
          <div className="nm">{card.name}</div>
          <div className="sz">{card.size}</div>
          <div className="pr">{priceLabel}</div>
          {depositLabel === null ? null : (
            <div className="dep">
              Anticipo <span>{depositLabel}</span> · {card.percent} %
            </div>
          )}
        </>
      )}
      <div className="val">Válida hasta el {card.expiryLabel}</div>
      {depositLabel !== null && card.how === 'En la tarjeta' ? <div className="how">Para apartar, manda tu anticipo y tu comprobante por este chat.</div> : null}
      {card.folio ? <div className="fol">Folio {card.folio}</div> : null}
    </div>
  );
}

const LOTUS = 'M0 40Q-25 39-24 17Q-7 18 0 40C-15 28-9 10 0 3M0 40Q-18 31-15 9L-7 14M0 40Q-21 33-19 48Q-8 49 0 40M0 40Q-6 45-7 52';

export function ArchArt118({ src, onError }: { src: string | null; onError?: () => void }): React.ReactElement {
  if (src) return <img className="ph" src={src} alt="" onError={onError} />;
  return (
    <svg viewBox="0 0 52 54" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <g transform="translate(26 0)">
        <path d={LOTUS} />
      </g>
      <g transform="translate(26 0) scale(-1 1)">
        <path d={LOTUS} />
      </g>
      <path d="M26 17v21" />
    </svg>
  );
}
