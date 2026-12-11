// #262 (n2): the phone that tapped «No la mandé» learns when the partner's acceptance, written without internet, brought
// the quote back as accepted (P-06). Without this the quote reappeared accepted with an order and no word.
import type { RecordStore } from '../../../shared/src/protocol/store';

const UNSENT_META = 'unsentQuotes';

async function readIds(store: RecordStore): Promise<string[]> {
  try {
    const parsed: unknown = JSON.parse((await store.getMeta(UNSENT_META)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/** «No la mandé» on this phone: watch the quote until it is sent again or someone answers it. */
export async function watchUnsent(store: RecordStore, quoteId: string): Promise<void> {
  const ids = await readIds(store);
  if (!ids.includes(quoteId)) await store.setMeta({ [UNSENT_META]: JSON.stringify([...ids, quoteId]) });
}

/** «Ya la mandé» undid it here: nothing to tell. */
export async function unwatchUnsent(store: RecordStore, quoteId: string): Promise<void> {
  const ids = await readIds(store);
  if (ids.includes(quoteId)) {
    const kept = ids.filter((id) => id !== quoteId);
    await store.setMeta({ [UNSENT_META]: kept.length > 0 ? JSON.stringify(kept) : null });
  }
}

/**
 * After a sync: the watched quotes that came back accepted, by title. A quote still a draft stays watched; one sent
 * again, answered otherwise or deleted leaves the list without a word.
 */
export async function acceptedWhileUnsent(store: RecordStore): Promise<string[]> {
  const ids = await readIds(store);
  if (ids.length === 0) return [];
  const accepted: string[] = [];
  const kept: string[] = [];
  for (const id of ids) {
    const record = await store.getRecord('quote', id);
    const status = record && !record.deleted ? record.fields.status : null;
    if (status === 'borrador') kept.push(id);
    else if (status === 'aceptada') accepted.push(typeof record?.fields.title === 'string' ? record.fields.title.trim() : '');
  }
  if (kept.length !== ids.length) await store.setMeta({ [UNSENT_META]: kept.length > 0 ? JSON.stringify(kept) : null });
  return accepted;
}

/** One sentence; the session shows it after the sync that brought the answer. */
export function acceptedWhileUnsentNotice(titles: string[]): string {
  if (titles.length === 1) {
    const name = titles[0] ? `«${titles[0]}»` : 'la cotización que regresaste a borrador';
    return `Tu socia ya tenía la respuesta de la clienta: ${name} quedó aceptada.`;
  }
  return `Tu socia ya tenía la respuesta de las clientas: ${titles.length} cotizaciones que regresaste a borrador quedaron aceptadas.`;
}
