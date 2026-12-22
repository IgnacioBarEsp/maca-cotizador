// Dibujo sencillo y accesible de flor/follaje/insumo y su cubeta de existencia (P-134 F13).
import { useId } from 'react';

function validTone(color: string | null | undefined): string | undefined {
  return typeof color === 'string' && /^#[0-9a-fA-F]{6}$/.test(color) ? color : undefined;
}

export function MaterialIcon118({ kind, name, icon, color }: { kind?: string; name?: string; icon?: string | null; color?: string | null }) {
  const tone = validTone(color);
  const chosen = typeof icon === 'string' ? icon.trim().toLowerCase() : '';
  const label = name ?? '';
  const nonFlower = chosen === 'insumo' || chosen === 'caja' || chosen === 'cinta'
    || kind === 'insumo' || kind === 'adicional'
    || (kind !== 'flor' && kind !== 'follaje' && !/flor|rosa|tulip|girasol|lirio|clavel|gerbera|eucalipto|follaje/i.test(label));
  if (chosen === 'cinta') {
    return (
      <span className="ico" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="10" r="5.5" fill={tone ?? 'none'} fillOpacity={tone ? .5 : undefined} />
            <circle cx="12" cy="10" r="1.7" />
            <path d="M12 15.5v5" />
          </g>
        </svg>
      </span>
    );
  }
  if (nonFlower) {
    return (
      <span className="ico" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path d="M5.5 8.5h13l-1 11h-11l-1-11Z" fill={tone ? `${tone}33` : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  const leafOnly = chosen === 'follaje' || chosen === 'hoja' || kind === 'follaje';
  return (
    <span className="ico" aria-hidden="true">
      <svg viewBox="0 0 24 24" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 21v-8" />
          {leafOnly ? (
            <>
              <path d="M12 15c-3.8-1-5.8-3.4-5.6-6.8 3.1.3 5.2 2.4 5.6 6.8Z" fill={tone ?? 'none'} fillOpacity={tone ? .55 : undefined} />
              <path d="M12 17c3.8-1 5.8-3.4 5.6-6.8-3.1.3-5.2 2.4-5.6 6.8Z" fill={tone ?? 'none'} fillOpacity={tone ? .55 : undefined} />
              <path d="M12 11c0-2.6 1.1-4.4 3-5.5.2 2.4-.8 4.2-3 5.5Z" fill={tone ?? 'none'} fillOpacity={tone ? .4 : undefined} />
            </>
          ) : (
            <>
              <path d="M12 13c-3.4-.6-5.3-2.6-5.6-5.4 2.7.2 4.6 1.8 5.6 5.4Z" fill={tone ?? 'none'} fillOpacity={tone ? .5 : undefined} />
              <path d="M12 13c3.4-.6 5.3-2.6 5.6-5.4-2.7.2-4.6 1.8-5.6 5.4Z" fill={tone ?? 'none'} fillOpacity={tone ? .5 : undefined} />
              <path d="M12 13c-1.7-2.5-1.7-5.2 0-7.8 1.7 2.6 1.7 5.3 0 7.8Z" fill={tone ?? 'none'} fillOpacity={tone ? .65 : undefined} />
            </>
          )}
        </g>
      </svg>
    </span>
  );
}

export function StockBucket118({ level, short }: { level: 'vacia' | 'poca' | 'llena'; short: boolean }) {
  const clip = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const q = level === 'vacia' ? 0 : level === 'poca' ? 0.45 : 1;
  const style = { transform: `scaleY(${q})` };
  return (
    <span className="k3-cubw" aria-hidden="true" data-testid="stock-bucket" data-level={level} data-short={short ? 'true' : undefined}>
      <svg className="k3-cub" viewBox="0 0 40 40" focusable="false">
        <defs>
          <clipPath id={clip}><path d="M8.6 17h22.8l-2.3 19.2a2 2 0 0 1-2 1.8H12.9a2 2 0 0 1-2-1.8z" /></clipPath>
        </defs>
        <g clipPath={`url(#${clip})`}>
          <rect className="k3-agua" x="6" y="17" width="28" height="21" style={style} />
        </g>
        <path className="k3-cubo" d="M8.6 17h22.8l-2.3 19.2a2 2 0 0 1-2 1.8H12.9a2 2 0 0 1-2-1.8z" />
        <path className="k3-borde" d="M7.4 17h25.2" />
      </svg>
    </span>
  );
}

export function kindLabel118(kind: string | undefined): string {
  if (kind === 'flor') return 'Flores';
  if (kind === 'follaje') return 'Follaje';
  if (kind === 'insumo') return 'Insumos';
  if (kind === 'adicional') return 'Adicionales';
  if (kind === 'surtido') return 'Surtidos';
  return 'Otros';
}

export const KIND_ORDER_118 = ['flor', 'follaje', 'insumo', 'adicional', 'surtido', 'otro'] as const;

export function kindKey118(kind: string | undefined): (typeof KIND_ORDER_118)[number] {
  return (KIND_ORDER_118 as readonly string[]).includes(kind ?? '') ? (kind as (typeof KIND_ORDER_118)[number]) : 'otro';
}
