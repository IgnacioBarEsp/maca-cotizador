import type { MaterialRecord } from '../catalog/repository';
import { formatMoney } from '../catalog/format';
import {
  MATERIAL_MERGE_PATH117,
  MATERIAL_MERGE_PREVIEW_PATH117,
} from '../../../shared/src/domain/material-merge-api117';
import type * as Shared from '../../../shared/src/domain/material-merge-api117';

// Port exacto de #609: mismos nombres y formas públicas, sin tipos paralelos.
export * from '../../../shared/src/domain/material-merge-api117';

export interface MergeMaterialsPort117 {
  preview(body: Shared.MaterialMergePreviewRequest117): Promise<Shared.MaterialMergePreviewResponse117>;
  confirm(body: Shared.MaterialMergeConfirmRequest117): Promise<Shared.MaterialMergeResultResponse117>;
  list(): Promise<Shared.MaterialMergeListResponse117>;
  undo(mergeOpId: string, body: Shared.MaterialMergeUndoRequest117): Promise<Shared.MaterialMergeResultResponse117>;
}

export interface MergeMaterialsProps117 {
  /** Ficha abierta: es el destino que se conserva. */
  target?: MaterialRecord;
  /** Alias de la ficha abierta; nunca es el origen que se archiva. */
  source?: MaterialRecord;
  items: readonly MaterialRecord[];
  close: () => void;
  onChanged?: () => void;
  onReceipt?: (receipt: Shared.MaterialMergeReceiptSummary117 | null) => void;
  port?: MergeMaterialsPort117;
  /** Ámbito persistente de cuenta y taller para el recibo. */
  scope?: string | null;
  /** La acción del menú decide si abre la búsqueda del origen o el recibo guardado. */
  view?: 'pick' | 'receipt';
  initialReceipt?: Shared.MaterialMergeReceiptSummary117 | null;
}

class MergeFail117 extends Error {
  reason?: Shared.MaterialMergeErrorReason117;
  constructor(data: Shared.MaterialMergeErrorResponse117 | null, status: number) {
    super(data?.message || `Error ${status}`);
    this.reason = data?.reason;
  }
}

async function sendMerge117<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new MergeFail117(data as Shared.MaterialMergeErrorResponse117 | null, res.status);
  return data as T;
}

export const mergePort117: MergeMaterialsPort117 = {
  preview: (body) => sendMerge117('POST', MATERIAL_MERGE_PREVIEW_PATH117, body),
  confirm: (body) => sendMerge117('POST', MATERIAL_MERGE_PATH117, body),
  list: () => sendMerge117('GET', MATERIAL_MERGE_PATH117),
  undo: (mergeOpId, body) => sendMerge117('POST', `${MATERIAL_MERGE_PATH117}/${encodeURIComponent(mergeOpId)}/undo`, body),
};

export const mergeConflict117 = new Set<Shared.MaterialMergeErrorReason117>(['merge_conflict', 'plan_invalid', 'stale_preview', 'epoch_changed']);

export const mergeEntity117: Record<Shared.MaterialMergeEntity117, string> = { material: 'Ficha', model: 'Ramo', setting: 'Ajuste' };

export function mergeFail117(e: unknown): { text: string; r?: Shared.MaterialMergeErrorReason117 } {
  const raw = e !== null && typeof e === 'object' ? (e as { reason?: unknown }).reason : undefined;
  const r = e instanceof MergeFail117
    ? e.reason
    : typeof raw === 'string'
      ? (raw as Shared.MaterialMergeErrorReason117)
      : undefined;
  const text = r === 'not_admin' ? 'Solo administración puede unir fichas.'
    : r === 'writer_held' ? 'Hay otra escritura en curso. Espera un momento.'
    : r === 'invalid_name' ? 'Revisa el nombre de la ficha que queda.'
    : r === 'already_reverted' ? 'Sin cambios: la unión ya se había deshecho.'
    : r === 'merge_conflict' ? 'Hay cambios posteriores en la ficha.'
    : r === 'no_changes' ? 'Sin cambios: no hay nada que unir.'
    : r === 'material_not_found' ? 'Una ficha ya no existe. Vuelve a buscar.'
    : r === 'receipt_not_found' ? 'No se encontró el recibo para deshacer.'
    : r === 'stale_preview' || r === 'invalid_preview_token' || r === 'epoch_changed' || r === 'plan_invalid' || r === 'op_id_mismatch' ? 'Los datos cambiaron. Vuelve a revisar la unión.'
    : e instanceof TypeError ? 'No hay conexión con tu cuenta.'
    : 'No se pudo completar. Reintenta.';
  return { text, r };
}

export const mergeMoney117 = (c: number | null | undefined): string => (c == null ? '—' : formatMoney(c));
export const mergeHistoric117 = (p: Shared.MaterialMergePresentationPreview117): boolean => !p.active || Boolean(p.binnedAt117) || p.previousActive117 !== undefined;
export const mergeCost117 = (p: Shared.MaterialMergePresentationPreview117): string => `${p.unitCost.unitCostCents != null ? formatMoney(p.unitCost.unitCostCents) : p.unitCost.unitCostExact ?? '—'} / ${p.unitCost.unit}`;

export function mergeMaterialCost117(m: Shared.MaterialMergeMaterialPreview117): string {
  const season = m.seasonPriceCents != null ? ` · Temporada ${mergeMoney117(m.seasonPriceCents)}${m.seasonUntil117 ? ` hasta ${m.seasonUntil117}` : ''}` : '';
  return `Paquete ${mergeMoney117(m.packagePriceCents)} · ${m.unitsPerPackage} ${m.recipeUnit}${season} · ${m.applyFactor ? 'Aplica factor' : 'Se cobra a su precio'}`;
}

export function mergeDate117(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' });
}

export function mergeStock117(v: unknown): string {
  if (v == null) return '—';
  if (typeof v !== 'object') return String(v);
  const entries = Object.entries(v as Record<string, unknown>);
  return entries.length > 0 && entries.every(([, x]) => typeof x === 'number' || typeof x === 'string')
    ? entries.map(([k, x]) => `${k}: ${x}`).join(' · ')
    : `${entries.length} elementos concretos`;
}

export function mergeLine117(l: Shared.MaterialMergeRecipeLinePreview117, mats: Map<string, string>, pres: Map<string, string>): string {
  return `${l.qty} ${l.measure} · ${mats.get(l.materialId) ?? l.materialId}${l.presentationId ? ` (${pres.get(l.presentationId) ?? l.presentationId})` : ''}`;
}

const KEY117 = 'maca.merge117.receipt:';

function receiptKey117(id: string, scope?: string | null): string {
  return scope ? `${KEY117}${encodeURIComponent(scope)}:${id}` : KEY117 + id;
}

export function loadMergeReceipt117(id: string, scope?: string | null): Shared.MaterialMergeReceiptSummary117 | null {
  try {
    const raw = localStorage.getItem(receiptKey117(id, scope));
    return raw ? (JSON.parse(raw) as Shared.MaterialMergeReceiptSummary117) : null;
  } catch {
    return null;
  }
}

export function saveMergeReceipt117(id: string, receipt: Shared.MaterialMergeReceiptSummary117 | null, scope?: string | null): void {
  try {
    const keys = scope ? [receiptKey117(id, scope), KEY117 + id] : [KEY117 + id];
    for (const key of keys) {
      if (receipt) localStorage.setItem(key, JSON.stringify(receipt));
      else localStorage.removeItem(key);
    }
  } catch {
    // Sin almacenamiento local: el recibo sigue visible mientras la hoja esté abierta.
  }
}

/** El recibo más reciente de una ficha, tomado del listado autoritativo de la sesión. */
export function mergeReceiptFor117(
  receipts: readonly Shared.MaterialMergeReceiptSummary117[],
  materialId: string,
): Shared.MaterialMergeReceiptSummary117 | null {
  let found: Shared.MaterialMergeReceiptSummary117 | null = null;
  let foundAt = Number.NEGATIVE_INFINITY;
  for (const receipt of receipts) {
    if (!receipt.changes.some((change) => change.entity === 'material' && change.id === materialId)) continue;
    const at = Date.parse(receipt.at);
    const rank = Number.isNaN(at) ? Number.NEGATIVE_INFINITY : at;
    if (found === null || rank >= foundAt) {
      found = receipt;
      foundAt = rank;
    }
  }
  return found;
}

export function newMergeOpId117(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `merge-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}
