// Records the account lost when the server went back to a copy (#262, M3). The engine keeps them in META.recovered
// for the florist to capture again; before this nothing in the app read them, so they were invisible.
import { META, type RecoveredRecord } from '../../../shared/src/protocol/engine';
import type { RecordStore } from '../../../shared/src/protocol/store';
import type { EntityName } from '../../../shared/src/protocol/types';

export interface RecoveredEntry {
  entity: EntityName;
  id: string;
  label: string;
}

const NAMES: Record<EntityName, string> = {
  quote: 'Cotización', client: 'Ficha', material: 'Flor o insumo', model: 'Ramo',
  setting: 'Precios y descuentos', order: 'Pedido', payment: 'Pago',
};

function label({ entity, fields }: RecoveredRecord): string {
  if (entity === 'order' && typeof fields.folio === 'string' && fields.folio) return `Pedido ${fields.folio}`;
  if (entity === 'payment' && typeof fields.amountCents === 'number') {
    return `Pago de $${(fields.amountCents / 100).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  const name = entity === 'quote' ? fields.title : fields.name;
  return typeof name === 'string' && name.trim() ? `${NAMES[entity]} «${name.trim()}»` : NAMES[entity];
}

async function readRaw(store: RecordStore): Promise<RecoveredRecord[]> {
  try {
    const parsed: unknown = JSON.parse((await store.getMeta(META.recovered)) ?? '[]');
    return Array.isArray(parsed) ? parsed as RecoveredRecord[] : [];
  } catch {
    return [];
  }
}

/** What the restore took from the account and this phone still has, to capture again. */
export async function readRecovered(store: RecordStore): Promise<RecoveredEntry[]> {
  return (await readRaw(store)).filter((entry) => !entry.deleted).map((entry) => ({ entity: entry.entity, id: entry.id, label: label(entry) }));
}

/** The florist captured it again: the copy leaves the list. */
export async function dismissRecovered(store: RecordStore, entity: EntityName, id: string): Promise<void> {
  const kept = (await readRaw(store)).filter((entry) => entry.entity !== entity || entry.id !== id);
  await store.setMeta({ [META.recovered]: kept.length > 0 ? JSON.stringify(kept) : null });
}

/** The raw list, to carry it across a wipe of the store (P-13): it is the business's data, not one account's. */
export async function recoveredMeta(store: RecordStore): Promise<Record<string, string>> {
  const raw = await readRaw(store);
  return raw.length > 0 ? { [META.recovered]: JSON.stringify(raw) } : {};
}
