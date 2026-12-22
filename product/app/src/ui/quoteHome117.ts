import type { Bouquet117, Supply117 } from '../../../shared/src/domain/bouquet-size117';
import type { Factor } from '../../../shared/src/domain/pricing';

export type HomeAction117 =
  | { kind: 'sync' | 'start' | 'catalog' | 'catalogBack' | 'budget' | 'agenda' | 'quotes' | 'waiting' | 'supply' | 'pending' }
  | { kind: 'order' | 'quote' | 'favorite' | 'options'; id: string }
  | { kind: 'bouquet'; id: string; sizeId: string | null };

export type Save117 = 'unsaved' | 'offline' | 'backup' | 'local' | 'synced';

export type HomeRow117 = {
  id: string;
  title: string;
  detail: string;
  badge?: string;
  balance?: string;
  delivery?: boolean;
  /** #657 · marcas canónicas de la cotización cuando Inicio recibe filas reales de `listDrafts117`. */
  status?: string;
  sent?: true;
  answer?: 'accepted' | 'declined';
  booked?: boolean;
  orderId?: string;
  hasPayments?: boolean;
  archived?: boolean;
};

export type HomeFeed117 = {
  today: readonly HomeRow117[];
  drafts: readonly HomeRow117[];
  waiting: readonly HomeRow117[];
  review: readonly HomeRow117[];
  pending: number;
};

export type HomeLook117 = {
  night: boolean;
  width: number;
  scale: number;
  fonts: boolean;
};

export type HomeOpen117 = (action: HomeAction117) => void;

export type HomeData117 = {
  sessionKey: string;
  dateLabel: string;
  save: Save117;
  feed: HomeFeed117;
  bouquets: readonly Bouquet117[];
  factors: Factor[];
  season: boolean;
  supplies: Map<string, Supply117>;
  photos?: ReadonlyMap<string, string>;
  optionIds?: ReadonlySet<string>;
};

export type HomeLayout117 = {
  content: number;
  column: number;
  aside: number;
  gap: number;
  desktop: boolean;
  stacked: boolean;
};

export function homeLayout117(width: number, scale: number): HomeLayout117 {
  const w = Number.isFinite(width) ? width : 320;
  const s = Number.isFinite(scale) ? Math.min(2, Math.max(1, scale)) : 1;
  const content = Math.max(0, Math.min(w - 40, 1240));
  const desktop = w >= 1031 && w / s >= 912;
  let gap = 0;
  let aside = 0;
  let column = content;

  if (desktop) {
    gap = Math.max(24, Math.min(0.03 * w, 44));
    aside = Math.max(324, 0.3 * content);
    column = content - aside - gap;
  }

  return {
    content,
    column,
    aside,
    gap,
    desktop,
    stacked: content / s < 291.2 || w / s < 297.6,
  };
}

export function saveLabel117(save: Save117): string {
  const labels: Record<Save117, string> = {
    unsaved: 'Sin guardar',
    offline: 'Sin conexión',
    backup: 'Revisar copia',
    local: 'Guardado aquí',
    synced: 'Todo guardado',
  };
  return labels[save];
}

export function todayLabel117(count: number): string {
  const n = Number.isInteger(count) && count >= 0 ? count : 0;
  return n === 1 ? 'Hoy · 1 pedido' : `Hoy · ${n} pedidos`;
}

function base64Value117(code: number): number {
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97 + 26;
  if (code >= 48 && code <= 57) return code - 48 + 52;
  if (code === 43) return 62;
  if (code === 47) return 63;
  return -1;
}

export function safeHomePhoto117(uri: string | undefined): string | undefined {
  if (typeof uri !== 'string' || uri.length === 0 || uri.length > 2_000_000) {
    return undefined;
  }

  const prefixes = [
    'data:image/png;base64,',
    'data:image/jpeg;base64,',
    'data:image/webp;base64,',
  ] as const;

  let prefix: string | undefined;
  for (const candidate of prefixes) {
    if (uri.startsWith(candidate)) {
      prefix = candidate;
      break;
    }
  }
  if (prefix === undefined) return undefined;

  const data = uri.slice(prefix.length);
  if (data.length === 0 || data.length % 4 !== 0) return undefined;

  let pad = 0;
  if (data.charCodeAt(data.length - 1) === 61) {
    pad = 1;
    if (data.length >= 2 && data.charCodeAt(data.length - 2) === 61) pad = 2;
  }

  const end = data.length - pad;
  if (end <= 0) return undefined;

  for (let i = 0; i < end; i += 1) {
    if (base64Value117(data.charCodeAt(i)) < 0) return undefined;
  }

  if (pad === 1) {
    const last = base64Value117(data.charCodeAt(end - 1));
    if (last < 0 || (last & 3) !== 0) return undefined;
  } else if (pad === 2) {
    const last = base64Value117(data.charCodeAt(end - 1));
    if (last < 0 || (last & 15) !== 0) return undefined;
  }

  return uri;
}
