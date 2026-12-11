// P-05 (#250): what the «Clienta nueva» sheet knows before anything is written: what the search already said, whose
// phone it is and who else has that name.
import { normalizeName } from '../../../shared/src/domain/catalog';
import { normalizePhone } from '../../../shared/src/protocol/types';
import { newClientName, searchClients, type ClientRecord } from './repository';

/** `from` is the search it was opened with: the same search finds the draft again, another one starts clean. */
export interface NewClientDraft { from: string; name: string; phone: string }

const wholePhone = (value: string) => /^\+[1-9]\d{7,14}$/.test(normalizePhone(value));

/** A complete phone typed in the search box, or null when it is a name or still a piece of a number. */
export function searchedPhone(query: string): string | null {
  const text = query.trim();
  return /^[+\d().\s-]+$/.test(text) && wholePhone(text) ? text : null;
}

/** What Clientes offers to add under the results: the name, or the whole phone that nobody has. */
export function clientToAdd(clients: readonly ClientRecord[], query: string): string | null {
  const phone = searchedPhone(query);
  if (phone) return searchClients([...clients], phone).length === 0 ? phone : null;
  return newClientName(clients, query);
}

export function startNewClient(query: string, kept: NewClientDraft | null): NewClientDraft {
  const from = query.trim();
  if (kept?.from === from) return kept;
  const digits = /^[+\d().\s-]+$/.test(from);
  return { from, name: digits ? '' : from, phone: searchedPhone(from) ?? '' };
}

export function phoneOwner(clients: readonly ClientRecord[], phone: string): ClientRecord | null {
  if (!wholePhone(phone)) return null;
  const wanted = normalizePhone(phone);
  return clients.find((client) => client.phone !== null && normalizePhone(client.phone) === wanted) ?? null;
}

export function sameNameClients(clients: readonly ClientRecord[], name: string): ClientRecord[] {
  const wanted = normalizeName(name);
  return wanted ? clients.filter((client) => normalizeName(client.name) === wanted) : [];
}

/** Why the sheet cannot be saved yet, next to the field that explains it. */
export function phoneProblem(phone: string): string | null {
  return phone.trim() && !wholePhone(phone) ? 'Revisa el número o deja el campo vacío.' : null;
}
