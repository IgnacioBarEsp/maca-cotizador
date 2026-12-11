// P-05 (#250): what the «Clienta nueva» sheet knows before anything is written: what the search already said, whose
// phone it is and who else has that name.
import { normalizeName } from '../../../shared/src/domain/catalog';
import { SHORT_TEXT_MAX } from '../../../shared/src/domain/dictionary';
import { normalizePhone } from '../../../shared/src/protocol/types';
import { completePhone, looksLikePhone, visibleText } from './phone';
import { newClientName, type ClientRecord } from './repository';

/** `from` is the search it was opened with: the same search finds the draft again, another one starts clean. */
export interface NewClientDraft { from: string; name: string; phone: string }

/** A complete phone typed in the search box, or null when it is a name or still a piece of a number. */
export function searchedPhone(query: string): string | null {
  const text = visibleText(query);
  return looksLikePhone(text) && completePhone(text) ? text : null;
}

/** What Clientes offers to add under the results: the name, or the whole phone that nobody has. */
export function clientToAdd(clients: readonly ClientRecord[], query: string): string | null {
  const phone = searchedPhone(query);
  if (phone) return phoneOwner(clients, phone) ? null : phone;
  return newClientName(clients, query);
}

export function startNewClient(query: string, kept: NewClientDraft | null): NewClientDraft {
  const from = visibleText(query);
  if (kept?.from === from) return kept;
  // `maxLength` does not cut what the code writes in a field.
  return { from, name: looksLikePhone(from) ? '' : from.slice(0, SHORT_TEXT_MAX).trim(), phone: searchedPhone(from) ?? '' };
}

export function phoneOwner(clients: readonly ClientRecord[], phone: string): ClientRecord | null {
  const wanted = completePhone(phone);
  if (!wanted) return null;
  return clients.find((client) => client.phone !== null && normalizePhone(client.phone) === wanted) ?? null;
}

/**
 * Whose phone it would be without its «+». «+55 5000 0001» can be a Brazilian number or a Mexican one with a stray sign,
 * and only the florist knows: the sheet offers that client and still lets her save (#250, second review).
 */
export function ownerWithoutPlus(clients: readonly ClientRecord[], phone: string): ClientRecord | null {
  const written = completePhone(phone);
  return written && !written.startsWith('+52') && /^\+\d{10}$/.test(written) ? phoneOwner(clients, written.slice(1)) : null;
}

export function sameNameClients(clients: readonly ClientRecord[], name: string): ClientRecord[] {
  const wanted = normalizeName(name);
  return wanted ? clients.filter((client) => normalizeName(client.name) === wanted) : [];
}

/** Why the sheet cannot be saved yet, next to the field that explains it. */
export function phoneProblem(phone: string): string | null {
  return visibleText(phone) && !completePhone(phone) ? 'Revisa el número o deja el campo vacío.' : null;
}
