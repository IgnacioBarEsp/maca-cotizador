// #629 · Reunir y separar fichas v1.17. Reglas puras compartidas por el Worker y las pruebas:
// rango canónico de la ficha principal, sugerencias sólo por teléfono normalizado o alias legado
// de #91, y conservación de sellos/regalos del Club antes de unir o separar. No conoce D1 ni HTTP.

import { normalizePhone, type Fields } from '../protocol/types';
import {
  clubCard,
  type ClubCard,
  type ClubOrder,
  type ClubPayment,
  type ClubRedemption,
  type ClubWindow,
} from './club-florece';

export const CLIENT_PROFILE_GROUP_KIND117 = 'client-profile-group';
export const CLIENT_PROFILE_SEPARATION_KIND117 = 'client-profile-separation';
export const CLIENT_PROFILE_OP_KIND117 = 'client-profile-op';
export const CLIENT_PROFILE_BEFORE_KIND117 = 'client-profile-before';

export const CLIENT_PROFILE_ACTIONS117 = ['join', 'keep_separate', 'split'] as const;
export type ClientProfileAction117 = (typeof CLIENT_PROFILE_ACTIONS117)[number];
export type ClientProfileReversalAction117 = 'undo_join' | 'undo_keep_separate' | 'undo_split';

export const CLIENT_PROFILE_SEPARATION_REASON117 = 'manual';
export const CLIENT_PROFILE_KEPT_SEPARATE_REASON117 = 'kept_separate';
export const CLIENT_PROFILE_MERGED_REASON117 = 'merged';
export const CLIENT_PROFILE_CLUB_REASON117 = 'club_attribution_insufficient';

export interface ClientProfileRank117 {
  createdSeq: number;
  clientId: string;
}

/** Menor `created_seq` y, a igualdad, menor id: la ficha principal siempre es determinista. */
export function compareClientProfileRank117(left: ClientProfileRank117, right: ClientProfileRank117): number {
  if (left.createdSeq !== right.createdSeq) return left.createdSeq - right.createdSeq;
  return left.clientId < right.clientId ? -1 : left.clientId > right.clientId ? 1 : 0;
}

export function canonicalClientProfile117<T extends { id: string; createdSeq: number }>(clients: readonly T[]): T | null {
  let best: T | null = null;
  for (const client of clients) {
    if (best === null || compareClientProfileRank117(
      { createdSeq: client.createdSeq, clientId: client.id },
      { createdSeq: best.createdSeq, clientId: best.id },
    ) < 0) best = client;
  }
  return best;
}

export function isCanonicalPrimary117(
  primary: { id: string; createdSeq: number },
  members: readonly { id: string; createdSeq: number }[],
): boolean {
  const best = canonicalClientProfile117(members);
  return best !== null && best.id === primary.id && best.createdSeq === primary.createdSeq;
}

/** Clave estable del par sin importar el orden en que llegue. */
export function clientProfilePairKey117(left: string, right: string): string {
  return left < right ? `${left}:${right}` : `${right}:${left}`;
}

export function normalizeProfilePhone117(fields: Fields): string {
  return typeof fields.phone === 'string' ? normalizePhone(fields.phone) : '';
}

/** Dos fichas sólo se comparan por teléfono si ambas tienen un teléfono normalizado no vacío igual. */
export function sameProfilePhone117(left: Fields, right: Fields): boolean {
  const phone = normalizeProfilePhone117(left);
  return phone.length > 0 && phone === normalizeProfilePhone117(right);
}

export function clientProfilePairBasis117(phone: boolean, legacyAlias: boolean): 'phone' | 'legacy_91' | 'phone+legacy_91' | null {
  if (phone && legacyAlias) return 'phone+legacy_91';
  if (phone) return 'phone';
  if (legacyAlias) return 'legacy_91';
  return null;
}

export interface StoredClientProfileGroup117 {
  kind: typeof CLIENT_PROFILE_GROUP_KIND117;
  groupId: string;
  workshop: string;
  primaryId: string;
  memberIds: string[];
  active: boolean;
  separationReason: string | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export interface StoredClientProfileSeparation117 {
  kind: typeof CLIENT_PROFILE_SEPARATION_KIND117;
  workshop: string;
  pair: [string, string];
  pairKey: string;
  active: boolean;
  reason: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

const GROUP_KEYS = new Set([
  'kind', 'groupId', 'workshop', 'primaryId', 'memberIds', 'active', 'separationReason',
  'createdAt', 'createdBy', 'updatedAt', 'updatedBy',
]);
const SEPARATION_KEYS = new Set([
  'kind', 'workshop', 'pair', 'pairKey', 'active', 'reason', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy',
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function readStringList(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 64) return null;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (!isId(entry) || seen.has(entry)) return null;
    seen.add(entry);
    out.push(entry);
  }
  return out;
}

/** Lee un grupo persistido con sus únicas claves known; null si está roto. */
export function readClientProfileGroup117(raw: unknown): StoredClientProfileGroup117 | null {
  if (!isObject(raw) || Object.keys(raw).some((key) => !GROUP_KEYS.has(key))) return null;
  if (raw.kind !== CLIENT_PROFILE_GROUP_KIND117 || !isString(raw.groupId) || raw.groupId.length > 160) return null;
  if (!isString(raw.workshop) || raw.workshop.length > 200) return null;
  const memberIds = readStringList(raw.memberIds);
  const primaryId = raw.primaryId;
  if (!memberIds || !isId(primaryId) || !memberIds.includes(primaryId)) return null;
  if (typeof raw.active !== 'boolean') return null;
  if (raw.separationReason !== null && typeof raw.separationReason !== 'string') return null;
  if (!isString(raw.createdAt) || !isString(raw.createdBy) || !isString(raw.updatedAt) || !isString(raw.updatedBy)) return null;
  return {
    kind: CLIENT_PROFILE_GROUP_KIND117,
    groupId: raw.groupId,
    workshop: raw.workshop,
    primaryId,
    memberIds: [...memberIds].sort(),
    active: raw.active,
    separationReason: raw.separationReason,
    createdAt: raw.createdAt,
    createdBy: raw.createdBy,
    updatedAt: raw.updatedAt,
    updatedBy: raw.updatedBy,
  };
}

export function readClientProfileSeparation117(raw: unknown): StoredClientProfileSeparation117 | null {
  if (!isObject(raw) || Object.keys(raw).some((key) => !SEPARATION_KEYS.has(key))) return null;
  if (raw.kind !== CLIENT_PROFILE_SEPARATION_KIND117 || !isString(raw.workshop) || raw.workshop.length > 200) return null;
  if (!Array.isArray(raw.pair) || raw.pair.length !== 2) return null;
  const rawLeft = raw.pair[0];
  const rawRight = raw.pair[1];
  if (!isId(rawLeft) || !isId(rawRight)) return null;
  const left = rawLeft;
  const right = rawRight;
  if (left === right || raw.pairKey !== clientProfilePairKey117(left, right)) return null;
  if (typeof raw.active !== 'boolean' || typeof raw.reason !== 'string' || raw.reason.length > 80) return null;
  if (!isString(raw.createdAt) || !isString(raw.createdBy) || !isString(raw.updatedAt) || !isString(raw.updatedBy)) return null;
  const pair = left < right ? [left, right] as [string, string] : [right, left] as [string, string];
  return {
    kind: CLIENT_PROFILE_SEPARATION_KIND117,
    workshop: raw.workshop,
    pair,
    pairKey: raw.pairKey,
    active: raw.active,
    reason: raw.reason,
    createdAt: raw.createdAt,
    createdBy: raw.createdBy,
    updatedAt: raw.updatedAt,
    updatedBy: raw.updatedBy,
  };
}

export interface ClientProfileClubFacts117 {
  orders: readonly ClubOrder[];
  payments: readonly ClubPayment[];
  redemptions: readonly ClubRedemption[];
  window: ClubWindow;
  today: string;
}

function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids)].sort();
}

function cardOf117(clientIds: readonly string[], facts: ClientProfileClubFacts117): ClubCard {
  return clubCard({
    clientIds: uniqueIds(clientIds),
    orders: facts.orders,
    payments: facts.payments,
    redemptions: facts.redemptions,
    window: facts.window,
    today: facts.today,
  });
}

function balanceOfCard117(card: ClubCard): number {
  return card.earned - (card.redeemed + card.extraGifts) * 8;
}

function normalizedComponents117(components: readonly (readonly string[])[]): string[][] {
  return components.map((ids) => uniqueIds(
    Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string' && id.length > 0) : [],
  ));
}

/** null means the client appears in more than one component: ambiguous, never proof of no change. */
function componentOf117(components: readonly (readonly string[])[], clientId: string): readonly string[] | null | undefined {
  let found: readonly string[] | undefined;
  for (const component of components) {
    if (!component.includes(clientId)) continue;
    if (found !== undefined) return null;
    found = component;
  }
  return found;
}

function componentChanged117(
  before: readonly (readonly string[])[],
  after: readonly (readonly string[])[],
  clientId: string,
): boolean {
  const old = componentOf117(before, clientId);
  const next = componentOf117(after, clientId);
  if (old === null || next === null) return true;
  const oldIds = old ?? [clientId];
  const nextIds = next ?? [clientId];
  return oldIds.length !== nextIds.length || oldIds.some((id, index) => id !== nextIds[index]);
}

function attributionProblem117(input: {
  before: readonly (readonly string[])[];
  after: readonly (readonly string[])[];
  redemptions: readonly ClubRedemption[];
}): boolean {
  const before = normalizedComponents117(input.before);
  const after = normalizedComponents117(input.after);
  const members = new Set<string>();
  for (const component of [...before, ...after]) for (const id of component) members.add(id);
  const changed = (clientId: string) => componentChanged117(before, after, clientId);
  if (![...members].some(changed)) return false;
  if (!Array.isArray(input.redemptions)) return true;
  return input.redemptions.some((redemption) => {
    if (redemption === null || typeof redemption !== 'object') return true;
    const historical = redemption.historical;
    // Only a clearly undone, non-historical redemption is no longer consuming stamps.
    const unsafe = historical === true
      || (historical !== undefined && historical !== false && historical !== true)
      || typeof redemption.undoneAt !== 'string'
      || redemption.undoneAt.length === 0;
    if (!unsafe) return false;
    return typeof redemption.clientId !== 'string' || redemption.clientId.length === 0 || changed(redemption.clientId);
  });
}

function consumedOfCard117(card: ClubCard): number {
  return card.redeemed + card.extraGifts;
}

export interface ClientProfileClubCheck117 {
  ok: true;
  beforePositive: number;
  afterPositive: number;
  beforeConsumed: number;
  afterConsumed: number;
}

export type ClientProfileClubRefusal117 = { ok: false; reason: typeof CLIENT_PROFILE_CLUB_REASON117 };

/**
 * Antes de separar: cada miembro debe conservar exactamente los sellos/regalos consumidos y el saldo
 * positivo que tenía el grupo. Si al separarlos aparece saldo o un regalo que el grupo no tenía, la
 * atribución es incierta y se bloquea sin tocar los canjes ni los regalos.
 */
export function splitClubProblem117(input: {
  sourceIds: readonly string[];
  memberSourceIds: readonly (readonly string[])[];
  facts: ClientProfileClubFacts117;
}): ClientProfileClubCheck117 | ClientProfileClubRefusal117 {
  const before = cardOf117(input.sourceIds, input.facts);
  const parts = input.memberSourceIds.map((ids) => cardOf117(ids, input.facts));
  const beforePositive = Math.max(0, balanceOfCard117(before));
  const afterPositive = parts.reduce((sum, card) => sum + Math.max(0, balanceOfCard117(card)), 0);
  const beforeConsumed = consumedOfCard117(before);
  const afterConsumed = parts.reduce((sum, card) => sum + consumedOfCard117(card), 0);
  if (beforePositive !== afterPositive || beforeConsumed !== afterConsumed
    || attributionProblem117({
      before: [input.sourceIds],
      after: input.memberSourceIds,
      redemptions: input.facts.redemptions,
    })) {
    return { ok: false, reason: CLIENT_PROFILE_CLUB_REASON117 };
  }
  return { ok: true, beforePositive, afterPositive, beforeConsumed, afterConsumed };
}

/**
 * Antes de reunir: los grupos actuales no pueden ganar saldo ni perder sellos/regalos consumidos al
 * juntarse. Un canje de la misma tarjeta que se deduplicaría, o un saldo que cambia, bloquea la unión.
 */
export function joinClubProblem117(input: {
  groupSourceIds: readonly (readonly string[])[];
  mergedSourceIds: readonly string[];
  facts: ClientProfileClubFacts117;
}): ClientProfileClubCheck117 | ClientProfileClubRefusal117 {
  const parts = input.groupSourceIds.map((ids) => cardOf117(ids, input.facts));
  const merged = cardOf117(input.mergedSourceIds, input.facts);
  const beforePositive = parts.reduce((sum, card) => sum + Math.max(0, balanceOfCard117(card)), 0);
  const afterPositive = Math.max(0, balanceOfCard117(merged));
  const beforeConsumed = parts.reduce((sum, card) => sum + consumedOfCard117(card), 0);
  const afterConsumed = consumedOfCard117(merged);
  if (beforePositive !== afterPositive || beforeConsumed !== afterConsumed
    || attributionProblem117({
      before: input.groupSourceIds,
      after: [input.mergedSourceIds],
      redemptions: input.facts.redemptions,
    })) {
    return { ok: false, reason: CLIENT_PROFILE_CLUB_REASON117 };
  }
  return { ok: true, beforePositive, afterPositive, beforeConsumed, afterConsumed };
}

/** Compatibilidad de importaciones del contrato de tipos. */
export type ClientProfileFields117 = Fields;
