// #629 · Almacén Worker de fichas reunidas. La membresía reversible y sus recibos viven como
// registros `reserved` dentro de `records`: pull los omite, el respaldo diario los conserva y la
// copia mensual no contiene datos personales porque sólo guardan IDs, revisiones, acciones y fechas.
// Las filas reales de `client`, `quote`, `order`, `payment` y sus documentos congelados nunca se tocan.

import { isBinned555 } from '../../shared/src/domain/bin555';
import {
  CLIENT_PROFILE_ACTIONS117,
  CLIENT_PROFILE_BEFORE_KIND117,
  CLIENT_PROFILE_CLUB_REASON117,
  CLIENT_PROFILE_GROUP_KIND117,
  CLIENT_PROFILE_KEPT_SEPARATE_REASON117,
  CLIENT_PROFILE_MERGED_REASON117,
  CLIENT_PROFILE_OP_KIND117,
  CLIENT_PROFILE_SEPARATION_KIND117,
  CLIENT_PROFILE_SEPARATION_REASON117,
  canonicalClientProfile117,
  clientProfilePairBasis117,
  clientProfilePairKey117,
  compareClientProfileRank117,
  isCanonicalPrimary117,
  joinClubProblem117,
  normalizeProfilePhone117,
  readClientProfileGroup117,
  readClientProfileSeparation117,
  sameProfilePhone117,
  splitClubProblem117,
  type ClientProfileAction117,
  type ClientProfileClubFacts117,
  type ClientProfileReversalAction117,
  type StoredClientProfileGroup117,
  type StoredClientProfileSeparation117,
} from '../../shared/src/domain/client-profiles117';
import type {
  ClientProfileKeptSeparation117,
  ClientProfileMembershipView117,
  ClientProfilePriorJoin117,
  ClientProfileProjectionResponse117,
  ClientProfileReceiptSummary117,
  ClientProfileResultResponse117,
  ClientProfileSuggestion117,
  ClientProfileView117,
} from '../../shared/src/domain/client-profiles-api117';
import {
  CLIENT_PROFILES_PATH117,
  CLIENT_PROFILES_JOIN_PATH117,
  CLIENT_PROFILES_KEEP_SEPARATE_PATH117,
  CLIENT_PROFILES_SPLIT_PATH117,
  CLIENT_PROFILES_UNDO_PATH117,
} from '../../shared/src/domain/client-profiles-api117';
import { CLUB_FLORECE_WINDOW } from '../../shared/src/domain/club-redemption117';
import type { ClubOrder, ClubPayment, ClubRedemption } from '../../shared/src/domain/club-florece';
import { validateRecord } from '../../shared/src/domain/dictionary';
import { ORDER_STATES, type OrderState } from '../../shared/src/domain/order';
import { parsePermissions, permissionFor } from '../../shared/src/domain/accounts';
import type { Fields } from '../../shared/src/protocol/types';
import { localDate } from '../../shared/src/domain/quote';
import type { DeviceContext, Env } from './env';

type ReservedDoc117 = Record<string, unknown>;

export type ClientProfileStoreResult117 =
  | { status: 'applied' | 'duplicate'; receipt: ClientProfileReceiptSummary117 }
  | { status: 'conflict' | 'invalid' | 'not_found'; reason: string; message?: string };

interface RecordRow117 {
  entity: string;
  id: string;
  revision: number;
  last_op_id: string | null;
  updated_by: string | null;
  seq: number;
  created_seq: number;
  deleted_at: string | null;
  fields: string;
}

interface LoadedClient117 {
  id: string;
  revision: number;
  createdSeq: number;
  deletedAt: string | null;
  fieldsRaw: string;
  fields: Fields | null;
  valid: boolean;
  binned: boolean;
  anonymized: boolean;
}

interface LoadedGroup117 {
  rowId: string;
  revision: number;
  fieldsRaw: string;
  fields: StoredClientProfileGroup117;
}

interface LoadedSeparation117 {
  rowId: string;
  revision: number;
  fieldsRaw: string;
  fields: StoredClientProfileSeparation117;
}

interface AliasEdge117 {
  aliasId: string;
  targetId: string;
}

interface StoredBefore117 {
  kind: typeof CLIENT_PROFILE_BEFORE_KIND117;
  opId: string;
  index: number;
  id: string;
  existed: boolean;
  revision: number;
  fields: ReservedDoc117;
}

interface StoredHeader117 {
  kind: typeof CLIENT_PROFILE_OP_KIND117;
  opId: string;
  workshop: string;
  epoch: string;
  action: ClientProfileAction117;
  identity: string;
  deviceId: string;
  actor: string;
  at: string;
  summary: {
    groupId: string | null;
    groupRevision: number | null;
    primaryId: string | null;
    memberIds: string[];
    pair: [string, string] | null;
    separationReason: string | null;
  };
  after: { id: string; revision: number; fields: ReservedDoc117 }[];
  beforeCount: number;
  reversal: {
    opId: string;
    action: ClientProfileReversalAction117;
    actor: string;
    at: string;
  } | null;
}

interface ParsedHeader117 {
  header: StoredHeader117;
  revision: number;
  fieldsRaw: string;
}

interface DocumentChange117 {
  id: string;
  existed: boolean;
  beforeRevision: number;
  beforeFields: ReservedDoc117 | null;
  afterFields: ReservedDoc117;
}

interface PlanDiagnostics117 {
  clients: { id: string; revision: number; createdSeq: number; fieldsRaw: string }[];
  groups: { id: string; revision: number; fieldsRaw: string }[];
  separations: { id: string; revision: number; fieldsRaw: string }[];
  clubSnapshot?: { sql: string; params: unknown[]; expected: string };
  graphClock?: number;
}

interface GuardCondition117 {
  sql: string;
  params: unknown[];
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const OP_ID_PATTERN = /^[A-Za-z0-9_.:-]{1,128}$/;
const SEPARATION_ID_PREFIX = 'cp117:sep:';
const GROUP_ID_PREFIX = 'cp117:group:';
const HEADER_ID_PREFIX = 'cp117:op:';
const BEFORE_ID_PREFIX = 'cp117:before:';
const CLIENT_PROFILE_RESERVED = 'reserved';
const UTF8 = new TextEncoder();

function conflict117(reason: string, message?: string): ClientProfileStoreResult117 {
  return { status: 'conflict', reason, ...(message === undefined ? {} : { message }) };
}
function invalid117(reason: string, message?: string): ClientProfileStoreResult117 {
  return { status: 'invalid', reason, ...(message === undefined ? {} : { message }) };
}
function notFound117(reason: string, message?: string): ClientProfileStoreResult117 {
  return { status: 'not_found', reason, ...(message === undefined ? {} : { message }) };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPlainObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== undefined)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(',')}}`;
}

async function sha256Hex117(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', UTF8.encode(value));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function groupRecordId117(groupId: string): string {
  return `${GROUP_ID_PREFIX}${groupId}`;
}

function separationRecordId117(pairKey: string): string {
  return `${SEPARATION_ID_PREFIX}${pairKey}`;
}

function headerRecordId117(opId: string): string {
  return `${HEADER_ID_PREFIX}${opId}`;
}

function beforeRecordId117(opId: string, index: number): string {
  return `${BEFORE_ID_PREFIX}${opId}:${index}`;
}

function isId117(value: unknown): value is string {
  return typeof value === 'string' && ID_PATTERN.test(value);
}

function isOpId117(value: unknown): value is string {
  return typeof value === 'string' && OP_ID_PATTERN.test(value);
}

function isNonNegativeInt117(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

async function readMeta117(env: Env): Promise<{ workshop: string | null; epoch: string; restoredAtSeq: number }> {
  const { results } = await env.DB.prepare(
    "SELECT key, value FROM meta WHERE key IN ('workshop_id', 'epoch', 'restored_at_seq')",
  ).all<{ key: string; value: string }>();
  const values = new Map(results.map((row) => [row.key, row.value]));
  const workshop = values.get('workshop_id') ?? null;
  const epoch = values.get('epoch') ?? '';
  const restoredAtSeq = Number(values.get('restored_at_seq') ?? '0');
  return { workshop, epoch, restoredAtSeq: Number.isFinite(restoredAtSeq) ? restoredAtSeq : 0 };
}

function effectiveWorkshop117(env: Env, meta: { workshop: string | null }): string {
  const isolated = env.isolatedWorkshop?.id;
  return typeof isolated === 'string' ? isolated : meta.workshop ?? '';
}

function rowToClient117(row: RecordRow117): LoadedClient117 {
  const parsed = parseJsonObject(row.fields);
  const fields = parsed as Fields | null;
  const valid = fields !== null && validateRecord('client', fields) === null;
  return {
    id: row.id,
    revision: row.revision,
    createdSeq: row.created_seq,
    deletedAt: row.deleted_at,
    fieldsRaw: row.fields,
    fields,
    valid,
    binned: fields !== null && isBinned555(fields),
    anonymized: fields !== null && typeof fields.anonymizedAt === 'string' && fields.anonymizedAt.length > 0,
  };
}

async function loadAllClients117(env: Env): Promise<Map<string, LoadedClient117>> {
  const { results } = await env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
     FROM records WHERE entity = 'client' ORDER BY created_seq, id`,
  ).all<RecordRow117>();
  return new Map(results.map((row) => [row.id, rowToClient117(row)]));
}

async function readClientRaw117(env: Env, id: string): Promise<LoadedClient117 | null> {
  const row = await env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
     FROM records WHERE entity = 'client' AND id = ?`,
  ).bind(id).first<RecordRow117>();
  return row ? rowToClient117(row) : null;
}

async function loadAliases117(env: Env): Promise<AliasEdge117[]> {
  const { results } = await env.DB.prepare('SELECT alias_id, target_id FROM client_alias ORDER BY alias_id').all<{
    alias_id: string;
    target_id: string;
  }>();
  return results
    .filter((row) => typeof row.alias_id === 'string' && typeof row.target_id === 'string')
    .map((row) => ({ aliasId: row.alias_id, targetId: row.target_id }));
}

async function loadGroups117(env: Env): Promise<LoadedGroup117[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, revision, fields FROM records
     WHERE entity = 'reserved' AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = ?
     ORDER BY id`,
  ).bind(CLIENT_PROFILE_GROUP_KIND117).all<{ id: string; revision: number; fields: string }>();
  const groups: LoadedGroup117[] = [];
  for (const row of results) {
    const parsed = parseJsonObject(row.fields);
    const fields = readClientProfileGroup117(parsed);
    if (!fields || row.id !== groupRecordId117(fields.groupId)) continue;
    groups.push({ rowId: row.id, revision: row.revision, fieldsRaw: row.fields, fields });
  }
  return groups;
}

async function readGroupRow117(env: Env, groupId: string): Promise<LoadedGroup117 | null> {
  const row = await env.DB.prepare(
    `SELECT id, revision, fields FROM records
     WHERE entity = 'reserved' AND id = ? AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = ?`,
  ).bind(groupRecordId117(groupId), CLIENT_PROFILE_GROUP_KIND117)
    .first<{ id: string; revision: number; fields: string }>();
  if (!row) return null;
  const fields = readClientProfileGroup117(parseJsonObject(row.fields));
  if (!fields || fields.groupId !== groupId || row.id !== groupRecordId117(fields.groupId)) return null;
  return { rowId: row.id, revision: row.revision, fieldsRaw: row.fields, fields };
}

async function loadSeparations117(env: Env): Promise<LoadedSeparation117[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, revision, fields FROM records
     WHERE entity = 'reserved' AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = ?
     ORDER BY id`,
  ).bind(CLIENT_PROFILE_SEPARATION_KIND117).all<{ id: string; revision: number; fields: string }>();
  const separations: LoadedSeparation117[] = [];
  for (const row of results) {
    const fields = readClientProfileSeparation117(parseJsonObject(row.fields));
    if (!fields || row.id !== separationRecordId117(fields.pairKey)) continue;
    separations.push({ rowId: row.id, revision: row.revision, fieldsRaw: row.fields, fields });
  }
  return separations;
}

async function readSeparationRow117(env: Env, pairKey: string): Promise<LoadedSeparation117 | null> {
  const row = await env.DB.prepare(
    `SELECT id, revision, fields FROM records
     WHERE entity = 'reserved' AND id = ? AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = ?`,
  ).bind(separationRecordId117(pairKey), CLIENT_PROFILE_SEPARATION_KIND117)
    .first<{ id: string; revision: number; fields: string }>();
  if (!row) return null;
  const fields = readClientProfileSeparation117(parseJsonObject(row.fields));
  if (!fields || fields.pairKey !== pairKey || row.id !== separationRecordId117(fields.pairKey)) return null;
  return { rowId: row.id, revision: row.revision, fieldsRaw: row.fields, fields };
}

function parseHeaderFields117(raw: string): StoredHeader117 | null {
  const value = parseJsonObject(raw);
  if (!value || value.kind !== CLIENT_PROFILE_OP_KIND117) return null;
  if (!isOpId117(value.opId) || typeof value.workshop !== 'string' || value.workshop.length === 0 || value.workshop.length > 200) return null;
  if (typeof value.epoch !== 'string' || value.epoch.length === 0 || value.epoch.length > 200) return null;
  if (!(CLIENT_PROFILE_ACTIONS117 as readonly string[]).includes(String(value.action))) return null;
  if (typeof value.identity !== 'string' || !/^[0-9a-f]{64}$/.test(value.identity)) return null;
  if (typeof value.deviceId !== 'string' || typeof value.actor !== 'string' || typeof value.at !== 'string') return null;
  if (!isPlainObject(value.summary)) return null;
  const summary = value.summary;
  if (summary.groupId !== null && typeof summary.groupId !== 'string') return null;
  if (summary.groupRevision !== null && !isNonNegativeInt117(summary.groupRevision)) return null;
  if (summary.primaryId !== null && typeof summary.primaryId !== 'string') return null;
  if (!Array.isArray(summary.memberIds) || summary.memberIds.some((id) => typeof id !== 'string')) return null;
  if (summary.pair !== null && (!Array.isArray(summary.pair) || summary.pair.length !== 2 || summary.pair.some((id) => typeof id !== 'string'))) return null;
  if (summary.separationReason !== null && typeof summary.separationReason !== 'string') return null;
  if (!Array.isArray(value.after) || value.after.length === 0) return null;
  const after: { id: string; revision: number; fields: ReservedDoc117 }[] = [];
  for (const entry of value.after) {
    if (!isPlainObject(entry) || typeof entry.id !== 'string' || !isNonNegativeInt117(entry.revision) || !isPlainObject(entry.fields)) return null;
    after.push({ id: entry.id, revision: entry.revision, fields: entry.fields as ReservedDoc117 });
  }
  if (!isNonNegativeInt117(value.beforeCount)) return null;
  let reversal: StoredHeader117['reversal'] = null;
  if (value.reversal !== null) {
    if (!isPlainObject(value.reversal) || !isOpId117(value.reversal.opId)
      || typeof value.reversal.action !== 'string' || typeof value.reversal.actor !== 'string' || typeof value.reversal.at !== 'string') return null;
    if (!['undo_join', 'undo_keep_separate', 'undo_split'].includes(value.reversal.action)) return null;
    reversal = {
      opId: value.reversal.opId,
      action: value.reversal.action as ClientProfileReversalAction117,
      actor: value.reversal.actor,
      at: value.reversal.at,
    };
  }
  return {
    kind: CLIENT_PROFILE_OP_KIND117,
    opId: value.opId,
    workshop: value.workshop,
    epoch: value.epoch,
    action: value.action as ClientProfileAction117,
    identity: value.identity,
    deviceId: value.deviceId,
    actor: value.actor,
    at: value.at,
    summary: {
      groupId: summary.groupId as string | null,
      groupRevision: summary.groupRevision as number | null,
      primaryId: summary.primaryId as string | null,
      memberIds: summary.memberIds as string[],
      pair: summary.pair as [string, string] | null,
      separationReason: summary.separationReason as string | null,
    },
    after,
    beforeCount: value.beforeCount,
    reversal,
  };
}

async function readHeader117(env: Env, opId: string): Promise<ParsedHeader117 | null> {
  const row = await env.DB.prepare(
    `SELECT revision, fields FROM records
     WHERE entity = 'reserved' AND id = ? AND deleted_at IS NULL`,
  ).bind(headerRecordId117(opId)).first<{ revision: number; fields: string }>();
  if (!row) return null;
  const header = parseHeaderFields117(row.fields);
  if (!header) return null;
  return { header, revision: row.revision, fieldsRaw: row.fields };
}

async function readBeforeRows117(env: Env, opId: string): Promise<StoredBefore117[] | null> {
  const { results } = await env.DB.prepare(
    `SELECT fields FROM records
     WHERE entity = 'reserved' AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = ? AND json_extract(fields, '$.opId') = ?
     ORDER BY id`,
  ).bind(CLIENT_PROFILE_BEFORE_KIND117, opId).all<{ fields: string }>();
  const rows: StoredBefore117[] = [];
  for (const row of results) {
    const value = parseJsonObject(row.fields);
    if (!value || value.kind !== CLIENT_PROFILE_BEFORE_KIND117 || value.opId !== opId
      || !isNonNegativeInt117(value.index) || typeof value.id !== 'string'
      || typeof value.existed !== 'boolean' || !isNonNegativeInt117(value.revision)
      || !isPlainObject(value.fields)) return null;
    rows.push({
      kind: CLIENT_PROFILE_BEFORE_KIND117,
      opId,
      index: value.index,
      id: value.id,
      existed: value.existed,
      revision: value.revision,
      fields: value.fields as ReservedDoc117,
    });
  }
  rows.sort((left, right) => left.index - right.index);
  if (rows.some((row, index) => row.index !== index)) return null;
  return rows;
}

function publicReceipt117(header: StoredHeader117, canUndo: boolean): ClientProfileReceiptSummary117 {
  return {
    opId: header.opId,
    workshop: header.workshop,
    epoch: header.epoch,
    action: header.action,
    at: header.at,
    by: header.actor,
    groupId: header.summary.groupId,
    groupRevision: header.summary.groupRevision,
    primaryId: header.summary.primaryId,
    memberIds: [...header.summary.memberIds],
    pair: header.summary.pair === null ? null : [...header.summary.pair] as [string, string],
    separationReason: header.summary.separationReason,
    reversal: header.reversal === null
      ? null
      : {
          opId: header.reversal.opId,
          action: header.reversal.action,
          at: header.reversal.at,
          by: header.reversal.actor,
        },
    canUndo: canUndo && header.reversal === null,
  };
}

function parsePeerInput117(raw: unknown): { id: string; revision: number; groupId: string | null; groupRevision: number } | null {
  if (!isPlainObject(raw) || !isId117(raw.id) || !isNonNegativeInt117(raw.revision)) return null;
  const groupId = raw.groupId;
  const groupRevision = raw.groupRevision;
  if (groupId !== null && !isId117(groupId) && !(typeof groupId === 'string' && groupId.length > 0 && groupId.length <= 160)) return null;
  if (!isNonNegativeInt117(groupRevision)) return null;
  if (groupId === null && groupRevision !== 0) return null;
  if (groupId !== null && groupRevision < 1) return null;
  return {
    id: raw.id,
    revision: raw.revision,
    groupId: groupId === null ? null : groupId as string,
    groupRevision,
  };
}

interface ParsedPeerAction117 {
  opId: string;
  epoch: string;
  primary: { id: string; revision: number; groupId: string | null; groupRevision: number };
  member: { id: string; revision: number; groupId: string | null; groupRevision: number };
}

function parsePeerAction117(body: unknown): ParsedPeerAction117 | null {
  if (!isPlainObject(body) || !isOpId117(body.opId) || typeof body.epoch !== 'string' || body.epoch.length === 0) return null;
  const primary = parsePeerInput117(body.primary);
  const member = parsePeerInput117(body.member);
  if (!primary || !member || primary.id === member.id) return null;
  return { opId: body.opId, epoch: body.epoch, primary, member };
}

interface ParsedSplit117 {
  opId: string;
  epoch: string;
  groupId: string;
  groupRevision: number;
  members: { id: string; revision: number }[];
}

function parseSplit117(body: unknown): ParsedSplit117 | null {
  if (!isPlainObject(body) || !isOpId117(body.opId) || typeof body.epoch !== 'string' || body.epoch.length === 0) return null;
  if (typeof body.groupId !== 'string' || body.groupId.length === 0 || body.groupId.length > 160) return null;
  if (!isNonNegativeInt117(body.groupRevision) || body.groupRevision < 1) return null;
  if (!Array.isArray(body.members) || body.members.length === 0 || body.members.length > 64) return null;
  const seen = new Set<string>();
  const members: { id: string; revision: number }[] = [];
  for (const entry of body.members) {
    if (!isPlainObject(entry) || !isId117(entry.id) || !isNonNegativeInt117(entry.revision) || seen.has(entry.id)) return null;
    seen.add(entry.id);
    members.push({ id: entry.id, revision: entry.revision });
  }
  members.sort((left, right) => (left.id < right.id ? -1 : left.id > right.id ? 1 : 0));
  return { opId: body.opId, epoch: body.epoch, groupId: body.groupId, groupRevision: body.groupRevision, members };
}

interface ParsedUndo117 {
  opId: string;
  undoOpId: string;
  epoch: string;
}

function parseUndo117(body: unknown): ParsedUndo117 | null {
  if (!isPlainObject(body) || !isOpId117(body.opId) || !isOpId117(body.undoOpId)
    || typeof body.epoch !== 'string' || body.epoch.length === 0) return null;
  return { opId: body.opId, undoOpId: body.undoOpId, epoch: body.epoch };
}

function peerIdentity117(action: ClientProfileAction117, parsed: ParsedPeerAction117): string {
  return stableStringify({
    action,
    opId: parsed.opId,
    epoch: parsed.epoch,
    primary: parsed.primary,
    member: parsed.member,
  });
}

function splitIdentity117(parsed: ParsedSplit117): string {
  return stableStringify({ action: 'split', ...parsed });
}

function undoIdentity117(parsed: ParsedUndo117): string {
  return stableStringify({ action: 'undo', ...parsed });
}

class UnionFind117 {
  private readonly parent = new Map<string, string>();

  constructor(ids: Iterable<string>) {
    for (const id of ids) if (!this.parent.has(id)) this.parent.set(id, id);
  }

  add(id: string): void {
    if (!this.parent.has(id)) this.parent.set(id, id);
  }

  find(id: string): string {
    this.add(id);
    let current = id;
    while (this.parent.get(current) !== current) {
      const next = this.parent.get(current)!;
      this.parent.set(current, this.parent.get(next)!);
      current = next;
    }
    return current;
  }

  union(left: string, right: string): void {
    const a = this.find(left);
    const b = this.find(right);
    if (a === b) return;
    if (a < b) this.parent.set(b, a);
    else this.parent.set(a, b);
  }

  component(id: string): string[] {
    const root = this.find(id);
    const members: string[] = [];
    for (const candidate of this.parent.keys()) {
      if (this.find(candidate) === root) members.push(candidate);
    }
    return members.sort();
  }
}

interface ProfileWorld117 {
  clients: Map<string, LoadedClient117>;
  aliases: AliasEdge117[];
  groups: LoadedGroup117[];
  separations: LoadedSeparation117[];
  legacy: UnionFind117;
  club: UnionFind117;
  IDs: string[];
  clubFacts?: ClientProfileClubFacts117;
}

function activeGroupsOf117(groups: readonly LoadedGroup117[], clientId: string): LoadedGroup117[] {
  return groups
    .filter((group) => group.fields.active && group.fields.memberIds.includes(clientId))
    .sort((left, right) => (left.rowId < right.rowId ? -1 : left.rowId > right.rowId ? 1 : 0));
}

function buildLegacyGraph117(world: Pick<ProfileWorld117, 'clients' | 'aliases' | 'groups'>): { legacy: UnionFind117; club: UnionFind117; ids: string[] } {
  const ids = new Set<string>();
  for (const id of world.clients.keys()) ids.add(id);
  for (const edge of world.aliases) {
    ids.add(edge.aliasId);
    ids.add(edge.targetId);
  }
  for (const group of world.groups) {
    ids.add(group.fields.primaryId);
    for (const member of group.fields.memberIds) ids.add(member);
  }
  const legacy = new UnionFind117(ids);
  for (const edge of world.aliases) legacy.union(edge.aliasId, edge.targetId);
  for (const client of world.clients.values()) {
    const merged = client.fields?.mergedInto;
    if (typeof merged === 'string' && isId117(merged) && merged !== client.id) legacy.union(client.id, merged);
  }
  const club = new UnionFind117(ids);
  for (const edge of world.aliases) club.union(edge.aliasId, edge.targetId);
  for (const client of world.clients.values()) {
    const merged = client.fields?.mergedInto;
    if (typeof merged === 'string' && isId117(merged) && merged !== client.id) club.union(client.id, merged);
  }
  for (const group of world.groups) {
    if (!group.fields.active) continue;
    for (const member of group.fields.memberIds) club.union(group.fields.primaryId, member);
  }
  return { legacy, club, ids: [...ids].sort() };
}

function parseClubOrder117(row: RecordRow117): ClubOrder | null {
  const fields = parseJsonObject(row.fields);
  if (!fields) return null;
  const state = fields.state;
  if (typeof state !== 'string' || !(ORDER_STATES as readonly string[]).includes(state)) return null;
  if (typeof fields.itemsCents !== 'number' || !Number.isSafeInteger(fields.itemsCents)
    || typeof fields.totalCents !== 'number' || !Number.isSafeInteger(fields.totalCents)
    || typeof fields.createdAt !== 'string' || fields.createdAt.length === 0) return null;
  return {
    id: row.id,
    clientId: typeof fields.clientId === 'string' ? fields.clientId : null,
    state: state as OrderState,
    itemsCents: fields.itemsCents,
    totalCents: fields.totalCents,
    createdAt: fields.createdAt,
    ...(row.deleted_at !== null ? { deleted: true } : {}),
  };
}

function parseClubPayment117(row: RecordRow117): (ClubPayment & { id: string }) | null {
  const fields = parseJsonObject(row.fields);
  if (!fields || typeof fields.orderId !== 'string' || fields.orderId.length === 0
    || typeof fields.amountCents !== 'number' || !Number.isSafeInteger(fields.amountCents)) return null;
  return { id: row.id, orderId: fields.orderId, amountCents: fields.amountCents };
}

function parseClubRedemption117(row: RecordRow117): ClubRedemption | null {
  const fields = parseJsonObject(row.fields);
  if (!fields) return null;
  const { clientId, cardNumber, attempt, giftOrderId, redeemedAt, redeemedBy, undoneAt, historical } = fields;
  if (typeof clientId !== 'string' || clientId.length === 0 || typeof cardNumber !== 'number' || !Number.isSafeInteger(cardNumber)
    || typeof attempt !== 'number' || !Number.isSafeInteger(attempt) || typeof redeemedAt !== 'string' || redeemedAt.length === 0
    || typeof redeemedBy !== 'string' || redeemedBy.length === 0 || typeof giftOrderId !== 'string') return null;
  if (undoneAt !== undefined && undoneAt !== null && typeof undoneAt !== 'string') return null;
  if (historical !== undefined && typeof historical !== 'boolean') return null;
  return {
    id: row.id,
    clientId,
    cardNumber,
    attempt,
    giftOrderId,
    redeemedAt,
    redeemedBy,
    undoneAt: typeof undoneAt === 'string' ? undoneAt : null,
    ...(historical === true ? { historical: true } : {}),
  };
}

async function loadClubFacts117(env: Env, clientIds: readonly string[], nowIso: string): Promise<ClientProfileClubFacts117> {
  const ids = JSON.stringify([...new Set(clientIds)]);
  const [orderRows, redemptionRows] = await Promise.all([
    env.DB.prepare(
      `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
       FROM records
       WHERE entity = 'order' AND json_extract(fields, '$.clientId') IN (SELECT value FROM json_each(?))
       ORDER BY id`,
    ).bind(ids).all<RecordRow117>(),
    env.DB.prepare(
      `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
       FROM records
       WHERE entity = 'redemption' AND deleted_at IS NULL
         AND json_extract(fields, '$.clientId') IN (SELECT value FROM json_each(?))
       ORDER BY id`,
    ).bind(ids).all<RecordRow117>(),
  ]);
  const orders = orderRows.results.map(parseClubOrder117).filter((order): order is ClubOrder => order !== null);
  const orderIds = JSON.stringify(orders.map((order) => order.id));
  const { results: paymentRows } = await env.DB.prepare(
    `SELECT entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields
     FROM records
     WHERE entity = 'payment' AND deleted_at IS NULL
       AND json_extract(fields, '$.orderId') IN (SELECT value FROM json_each(?))
     ORDER BY id`,
  ).bind(orderIds).all<RecordRow117>();
  return {
    orders,
    payments: paymentRows.map(parseClubPayment117).filter((payment): payment is ClubPayment & { id: string } => payment !== null),
    redemptions: redemptionRows.results.map(parseClubRedemption117).filter((redemption): redemption is ClubRedemption => redemption !== null),
    window: CLUB_FLORECE_WINDOW,
    today: localDate(new Date(nowIso)),
  };
}

async function loadProfileWorld117(env: Env, nowIso: string, includeClub: boolean): Promise<ProfileWorld117> {
  const [clients, aliases, groups, separations] = await Promise.all([
    loadAllClients117(env),
    loadAliases117(env),
    loadGroups117(env),
    loadSeparations117(env),
  ]);
  const graph = buildLegacyGraph117({ clients, aliases, groups });
  const clubFacts = includeClub ? await loadClubFacts117(env, graph.ids, nowIso) : undefined;
  return {
    clients,
    aliases,
    groups,
    separations,
    legacy: graph.legacy,
    club: graph.club,
    IDs: graph.ids,
    ...(clubFacts === undefined ? {} : { clubFacts }),
  };
}

function clubSnapshotSql117(): string {
  return `WITH watched(id) AS (SELECT value FROM json_each(?))
  SELECT COALESCE(json_group_array(snap), '[]') FROM (
    SELECT CASE r.entity
      WHEN 'client' THEN json_array('client', r.id, r.revision, r.deleted_at, r.fields)
      WHEN 'order' THEN json_array('order', r.id, r.revision, r.deleted_at, r.fields)
      WHEN 'redemption' THEN json_array('redemption', r.id, r.revision, r.deleted_at, r.fields)
      WHEN 'payment' THEN json_array('payment', r.id, r.revision, r.deleted_at, r.fields)
      ELSE json_array('group', r.id, r.revision, r.deleted_at, r.fields)
    END AS snap
    FROM records AS r
    WHERE
      (r.entity = 'client' AND r.id IN (SELECT id FROM watched))
      OR (r.entity = 'order' AND json_extract(r.fields, '$.clientId') IN (SELECT id FROM watched))
      OR (r.entity = 'redemption' AND r.deleted_at IS NULL
        AND json_extract(r.fields, '$.clientId') IN (SELECT id FROM watched))
      OR (r.entity = 'payment' AND r.deleted_at IS NULL
        AND json_extract(r.fields, '$.orderId') IN (
          SELECT o.id FROM records AS o
          WHERE o.entity = 'order' AND json_extract(o.fields, '$.clientId') IN (SELECT id FROM watched)
        ))
      OR (r.entity = 'reserved' AND r.deleted_at IS NULL
        AND json_extract(r.fields, '$.kind') = '${CLIENT_PROFILE_GROUP_KIND117}'
        AND EXISTS (
          SELECT 1 FROM json_each(json_extract(r.fields, '$.memberIds')) AS member
          WHERE member.value IN (SELECT id FROM watched)
        ))
    UNION ALL
    SELECT json_array('alias', alias_id, target_id) FROM client_alias
    WHERE alias_id IN (SELECT id FROM watched) OR target_id IN (SELECT id FROM watched)
    ORDER BY snap
  )`;
}

function clubSnapshotParams117(ids: readonly string[]): unknown[] {
  return [JSON.stringify([...new Set(ids)])];
}

function clubSnapshotCondition117(clubIds: readonly string[], expected: string): GuardCondition117 {
  return {
    sql: `(${clubSnapshotSql117()}) <> ?`,
    params: [...clubSnapshotParams117(clubIds), expected],
  };
}

async function readClubSnapshot117(env: Env, ids: readonly string[]): Promise<string> {
  const row = await env.DB.prepare(clubSnapshotSql117()).bind(...clubSnapshotParams117(ids)).first<Record<string, unknown>>();
  const values = row ? Object.values(row) : [];
  const value = values[0];
  return typeof value === 'string' ? value : String(value ?? '[]');
}

async function readGraphClock117(env: Env): Promise<number> {
  const row = await env.DB.prepare(
    "SELECT COALESCE(MAX(seq), 0) AS seq FROM change_log WHERE entity IN ('client', 'reserved')",
  ).first<{ seq: number }>();
  return Number(row?.seq ?? 0);
}

function graphClockCondition117(clock: number): GuardCondition117 {
  return {
    sql: "(SELECT COALESCE(MAX(seq), 0) FROM change_log WHERE entity IN ('client', 'reserved')) <> ?",
    params: [clock],
  };
}

async function sessionState117(env: Env, device: DeviceContext): Promise<'ok' | 'session_revoked' | 'forbidden'> {
  const permission = permissionFor('client');
  const row = await env.DB.prepare(
    `SELECT d.revoked_at AS revoked_at, l.uid AS allowed, a.uid AS accounted,
            a.status AS status, a.removed_at AS removed_at, a.role AS role, a.permissions AS permissions
     FROM devices d
     LEFT JOIN allowlist l ON l.uid = d.uid
     LEFT JOIN accounts a ON a.uid = d.uid
     WHERE d.id = ? AND d.uid = ?`,
  ).bind(device.id, device.uid).first<{
    revoked_at: string | null;
    allowed: string | null;
    accounted: string | null;
    status: string | null;
    removed_at: string | null;
    role: string | null;
    permissions: string | null;
  }>();
  if (!row || row.revoked_at !== null || row.allowed === null) return 'session_revoked';
  const role = row.role === 'colaboradora' ? 'colaboradora' : row.role === 'admin' ? 'admin' : null;
  if (row.accounted === null || row.removed_at !== null || row.status !== 'activa' || role === null) return 'forbidden';
  if (permission === null) return 'ok';
  if (role === 'admin') return 'ok';
  return parsePermissions(row.permissions).includes(permission as never) ? 'ok' : 'forbidden';
}

function sessionGuardCondition117(env: Env, device: DeviceContext): GuardCondition117 {
  const permission = permissionFor('client');
  if (permission === null) {
    return {
      sql: `NOT EXISTS (
        SELECT 1 FROM devices d
        JOIN accounts a ON a.uid = d.uid
        JOIN allowlist l ON l.uid = d.uid
        WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
          AND a.status = 'activa' AND a.removed_at IS NULL
          AND a.role IN ('admin', 'colaboradora')
      )`,
      params: [device.id, device.uid],
    };
  }
  return {
    sql: `NOT EXISTS (
      SELECT 1 FROM devices d
      JOIN accounts a ON a.uid = d.uid
      JOIN allowlist l ON l.uid = d.uid
      WHERE d.id = ? AND d.uid = ? AND d.revoked_at IS NULL
        AND a.status = 'activa' AND a.removed_at IS NULL
        AND (a.role = 'admin' OR (a.role = 'colaboradora' AND EXISTS (
          SELECT 1 FROM json_each(CASE WHEN json_valid(a.permissions) THEN a.permissions ELSE '[]' END) WHERE value = ?
        )))
    )`,
    params: [device.id, device.uid, permission],
  };
}

function guardStatement117(env: Env, conditions: readonly GuardCondition117[]): D1PreparedStatement {
  const sql = conditions.map((condition) => `(${condition.sql})`).join(' OR ');
  return env.DB.prepare(`INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE ${sql}`)
    .bind(...conditions.flatMap((condition) => condition.params));
}

function guardChanges117(env: Env): D1PreparedStatement {
  return env.DB.prepare('INSERT INTO abort_guard (must_not_be_null) SELECT NULL WHERE changes() <> 1');
}

function clientSnapshotCondition117(client: LoadedClient117): GuardCondition117 {
  return {
    sql: `NOT EXISTS (
      SELECT 1 FROM records
      WHERE entity = 'client' AND id = ? AND revision = ? AND created_seq = ?
        AND deleted_at IS NULL AND fields = ?
    )`,
    params: [client.id, client.revision, client.createdSeq, client.fieldsRaw],
  };
}

function groupSnapshotCondition117(group: LoadedGroup117): GuardCondition117 {
  return {
    sql: `NOT EXISTS (
      SELECT 1 FROM records
      WHERE entity = 'reserved' AND id = ? AND revision = ? AND deleted_at IS NULL AND fields = ?
    )`,
    params: [group.rowId, group.revision, group.fieldsRaw],
  };
}

function separationSnapshotCondition117(separation: LoadedSeparation117): GuardCondition117 {
  return {
    sql: `NOT EXISTS (
      SELECT 1 FROM records
      WHERE entity = 'reserved' AND id = ? AND revision = ? AND deleted_at IS NULL AND fields = ?
    )`,
    params: [separation.rowId, separation.revision, separation.fieldsRaw],
  };
}

function absentRowCondition117(id: string): GuardCondition117 {
  return {
    sql: `EXISTS (SELECT 1 FROM records WHERE entity = 'reserved' AND id = ? AND deleted_at IS NULL)`,
    params: [id],
  };
}

function rankCondition117(primaryId: string, memberIds: readonly string[]): GuardCondition117 {
  const ids = memberIds.filter((id) => id !== primaryId);
  const checks = ids.map(() => `NOT EXISTS (
    SELECT 1 FROM records AS p JOIN records AS m
      ON m.entity = 'client' AND m.id = ? AND m.deleted_at IS NULL
    WHERE p.entity = 'client' AND p.id = ? AND p.deleted_at IS NULL
      AND (p.created_seq < m.created_seq OR (p.created_seq = m.created_seq AND p.id <= m.id))
  )`);
  return {
    sql: checks.length === 0 ? '0' : checks.join(' OR '),
    params: ids.flatMap((id) => [id, primaryId]),
  };
}

function activeOverlapCondition117(allowedGroupIds: readonly string[], involvedIds: readonly string[]): GuardCondition117 {
  return {
    sql: `EXISTS (
      SELECT 1 FROM records AS r
      WHERE r.entity = 'reserved' AND r.deleted_at IS NULL
        AND json_extract(r.fields, '$.kind') = ?
        AND json_extract(r.fields, '$.active') = 1
        AND r.id NOT IN (SELECT value FROM json_each(?))
        AND EXISTS (
          SELECT 1 FROM json_each(json_extract(r.fields, '$.memberIds')) AS member
          WHERE member.value IN (SELECT value FROM json_each(?))
        )
    )`,
    params: [CLIENT_PROFILE_GROUP_KIND117, JSON.stringify(allowedGroupIds), JSON.stringify(involvedIds)],
  };
}

async function canUndoHeader117(env: Env, header: StoredHeader117): Promise<boolean> {
  if (header.reversal !== null) return false;
  for (const entry of header.after) {
    const row = await env.DB.prepare(
      `SELECT revision, fields FROM records WHERE entity = 'reserved' AND id = ? AND deleted_at IS NULL`,
    ).bind(entry.id).first<{ revision: number; fields: string }>();
    if (!row || row.revision !== entry.revision) return false;
    const fields = parseJsonObject(row.fields);
    if (!fields || stableStringify(fields) !== stableStringify(entry.fields)) return false;
  }
  return true;
}

function canUndoHeaderFromLoaded117(
  header: StoredHeader117,
  groupsById: ReadonlyMap<string, LoadedGroup117>,
  separationsById: ReadonlyMap<string, LoadedSeparation117>,
): boolean {
  if (header.reversal !== null) return false;
  for (const entry of header.after) {
    const row = groupsById.get(entry.id) ?? separationsById.get(entry.id);
    if (!row || row.rowId !== entry.id || row.revision !== entry.revision) return false;
    const fields = parseJsonObject(row.fieldsRaw);
    if (!fields || stableStringify(fields) !== stableStringify(entry.fields)) return false;
  }
  return true;
}

async function replayReceipt117(env: Env, header: StoredHeader117): Promise<ClientProfileResultResponse117> {
  return { status: 'duplicate', receipt: publicReceipt117(header, await canUndoHeader117(env, header)) };
}

function latestPairText(primaryId: string, memberId: string): [string, string] {
  return primaryId < memberId ? [primaryId, memberId] : [memberId, primaryId];
}

function insertReservedStatement117(
  env: Env,
  id: string,
  opId: string,
  actor: string,
  fields: ReservedDoc117,
): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields)
     VALUES ('reserved', ?, 1, ?, ?, COALESCE((SELECT MAX(seq) FROM records), 0) + 1,
             COALESCE((SELECT MAX(seq) FROM records), 0) + 1, NULL, ?)`,
  ).bind(id, opId, actor, JSON.stringify(fields));
}

function updateReservedStatement117(
  env: Env,
  id: string,
  expectedRevision: number,
  opId: string,
  actor: string,
  fields: ReservedDoc117,
): D1PreparedStatement {
  return env.DB.prepare(
    `UPDATE records SET fields = ?, revision = revision + 1, last_op_id = ?, updated_by = ?
     WHERE entity = 'reserved' AND id = ? AND revision = ? AND deleted_at IS NULL`,
  ).bind(JSON.stringify(fields), opId, actor, id, expectedRevision);
}

function logOp117(env: Env, headerId: string, kind: string, actor: string, at: string): D1PreparedStatement {
  return env.DB.prepare(
    `INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES ('reserved', ?, ?, ?, ?)`,
  ).bind(headerId, kind, actor, at);
}

function documentStatement117(
  env: Env,
  change: DocumentChange117,
  opId: string,
  actor: string,
): D1PreparedStatement[] {
  if (change.existed) {
    return [
      updateReservedStatement117(env, change.id, change.beforeRevision, opId, actor, change.afterFields),
      guardChanges117(env),
    ];
  }
  return [insertReservedStatement117(env, change.id, opId, actor, change.afterFields)];
}

function buildHeader117(input: {
  opId: string;
  workshop: string;
  epoch: string;
  action: ClientProfileAction117;
  identity: string;
  deviceId: string;
  actor: string;
  at: string;
  summary: StoredHeader117['summary'];
  changes: readonly DocumentChange117[];
}): StoredHeader117 {
  return {
    kind: CLIENT_PROFILE_OP_KIND117,
    opId: input.opId,
    workshop: input.workshop,
    epoch: input.epoch,
    action: input.action,
    identity: input.identity,
    deviceId: input.deviceId,
    actor: input.actor,
    at: input.at,
    summary: input.summary,
    after: input.changes.map((change) => ({
      id: change.id,
      revision: change.existed ? change.beforeRevision + 1 : 1,
      fields: change.afterFields,
    })),
    beforeCount: input.changes.length,
    reversal: null,
  };
}

function buildApplyStatements117(
  env: Env,
  guard: D1PreparedStatement,
  header: StoredHeader117,
  changes: readonly DocumentChange117[],
  device: DeviceContext,
): D1PreparedStatement[] {
  const statements: D1PreparedStatement[] = [guard];
  statements.push(insertReservedStatement117(env, headerRecordId117(header.opId), header.opId, device.code, header as unknown as ReservedDoc117));
  changes.forEach((change, index) => {
    const before: StoredBefore117 = {
      kind: CLIENT_PROFILE_BEFORE_KIND117,
      opId: header.opId,
      index,
      id: change.id,
      existed: change.existed,
      revision: change.existed ? change.beforeRevision : 0,
      fields: change.existed ? change.beforeFields ?? {} : {},
    };
    statements.push(insertReservedStatement117(env, beforeRecordId117(header.opId, index), header.opId, device.code, before as unknown as ReservedDoc117));
  });
  for (const change of changes) statements.push(...documentStatement117(env, change, header.opId, device.code));
  statements.push(logOp117(env, headerRecordId117(header.opId), header.action, device.code, header.at));
  return statements;
}

function planClientProblem117(client: LoadedClient117 | undefined, operation: 'join' | 'keep_separate' | 'split' | 'undo'): { reason: string; status: 'invalid' | 'not_found' } | null {
  if (!client) return { reason: operation === 'undo' ? 'client_gone' : 'client_not_found', status: operation === 'undo' ? 'invalid' : 'not_found' };
  if (client.deletedAt !== null) return { reason: 'client_gone', status: 'invalid' };
  if (client.fields === null) return { reason: 'client_gone', status: 'invalid' };
  if (client.anonymized) return { reason: 'client_anonymized', status: 'invalid' };
  if (client.binned) return { reason: 'client_in_papelera', status: 'invalid' };
  return null;
}

function checkPeerClients117(
  world: ProfileWorld117,
  parsed: ParsedPeerAction117,
  operation: 'join' | 'keep_separate',
): { primary: LoadedClient117; member: LoadedClient117; primaryGroup: LoadedGroup117 | null; memberGroup: LoadedGroup117 | null } | ClientProfileStoreResult117 {
  const primary = world.clients.get(parsed.primary.id);
  const member = world.clients.get(parsed.member.id);
  const primaryProblem = planClientProblem117(primary, operation);
  if (primaryProblem) return { status: primaryProblem.status, reason: primaryProblem.reason };
  const memberProblem = planClientProblem117(member, operation);
  if (memberProblem) return { status: memberProblem.status, reason: memberProblem.reason };
  if (primary!.revision !== parsed.primary.revision || member!.revision !== parsed.member.revision) {
    return conflict117('stale_client_revision');
  }
  const primaryGroups = activeGroupsOf117(world.groups, primary!.id);
  const memberGroups = activeGroupsOf117(world.groups, member!.id);
  if (primaryGroups.length > 1 || memberGroups.length > 1) return conflict117('group_mismatch');
  const primaryGroup = primaryGroups[0] ?? null;
  const memberGroup = memberGroups[0] ?? null;
  if ((primaryGroup?.fields.groupId ?? null) !== parsed.primary.groupId
    || (primaryGroup?.revision ?? 0) !== parsed.primary.groupRevision
    || (memberGroup?.fields.groupId ?? null) !== parsed.member.groupId
    || (memberGroup?.revision ?? 0) !== parsed.member.groupRevision) {
    return conflict117('stale_group_revision');
  }
  if (!isCanonicalPrimary117(
    { id: primary!.id, createdSeq: primary!.createdSeq },
    [
      { id: primary!.id, createdSeq: primary!.createdSeq },
      { id: member!.id, createdSeq: member!.createdSeq },
    ],
  )) return invalid117('primary_not_canonical');
  return { primary: primary!, member: member!, primaryGroup, memberGroup };
}

function eligiblePair117(
  world: ProfileWorld117,
  primary: LoadedClient117,
  member: LoadedClient117,
  primaryGroup: LoadedGroup117 | null,
  memberGroup: LoadedGroup117 | null,
): boolean {
  const leftIds = primaryGroup?.fields.memberIds ?? [primary.id];
  const rightIds = memberGroup?.fields.memberIds ?? [member.id];
  const phoneMatch = leftIds.some((leftId) => {
    const left = world.clients.get(leftId)?.fields;
    if (!left) return false;
    return rightIds.some((rightId) => {
      const right = world.clients.get(rightId)?.fields;
      return right ? sameProfilePhone117(left, right) : false;
    });
  });
  if (phoneMatch) return true;
  const legacyLeft = world.legacy.component(primary.id);
  const legacyRight = new Set(world.legacy.component(member.id));
  return legacyLeft.some((id) => legacyRight.has(id));
}

function distinctClubComponents117(world: ProfileWorld117, ids: readonly string[]): string[][] {
  const seen = new Map<string, string[]>();
  for (const id of ids) {
    const component = world.club.component(id);
    const key = component.join('\u0000');
    if (!seen.has(key)) seen.set(key, component);
  }
  return [...seen.values()];
}

function splitPartitions117(
  world: ProfileWorld117,
  memberIds: readonly string[],
): { partitions: string[][]; overlap: boolean } {
  const seen = new Map<string, string>();
  const partitions: string[][] = [];
  let overlap = false;
  for (const memberId of memberIds) {
    const component = world.legacy.component(memberId);
    for (const id of component) {
      if (seen.has(id) && seen.get(id) !== memberId) overlap = true;
      seen.set(id, memberId);
    }
    partitions.push(component);
  }
  return { partitions, overlap };
}

function splitSafety117(
  world: ProfileWorld117,
  group: LoadedGroup117,
): { ok: true } | { ok: false; reason: string } {
  if (!world.clubFacts) return { ok: false, reason: 'server_error' };
  const sourceIds = world.club.component(group.fields.primaryId);
  const { partitions, overlap } = splitPartitions117(world, group.fields.memberIds);
  if (overlap) return { ok: false, reason: CLIENT_PROFILE_CLUB_REASON117 };
  const check = splitClubProblem117({ sourceIds, memberSourceIds: partitions, facts: world.clubFacts });
  return check.ok ? { ok: true } : { ok: false, reason: check.reason };
}

function joinSafetyForIds117(
  world: ProfileWorld117,
  ids: readonly string[],
): { ok: true } | { ok: false; reason: string } {
  if (!world.clubFacts) return { ok: false, reason: 'server_error' };
  const preGroups = distinctClubComponents117(world, ids);
  const merged = [...new Set(preGroups.flat())].sort();
  const check = joinClubProblem117({ groupSourceIds: preGroups, mergedSourceIds: merged, facts: world.clubFacts });
  return check.ok ? { ok: true } : { ok: false, reason: check.reason };
}

function joinSafety117(
  world: ProfileWorld117,
  leftId: string,
  rightId: string,
): { ok: true } | { ok: false; reason: string } {
  return joinSafetyForIds117(world, [leftId, rightId]);
}

function clientDiagnostics117(clients: readonly LoadedClient117[]): PlanDiagnostics117['clients'] {
  return [...new Map(clients.map((client) => [client.id, {
    id: client.id,
    revision: client.revision,
    createdSeq: client.createdSeq,
    fieldsRaw: client.fieldsRaw,
  }])).values()];
}

function groupDiagnostics117(groups: readonly LoadedGroup117[]): PlanDiagnostics117['groups'] {
  return [...new Map(groups.map((group) => [group.rowId, {
    id: group.rowId,
    revision: group.revision,
    fieldsRaw: group.fieldsRaw,
  }])).values()];
}

function separationDiagnostics117(separations: readonly LoadedSeparation117[]): PlanDiagnostics117['separations'] {
  return [...new Map(separations.map((separation) => [separation.rowId, {
    id: separation.rowId,
    revision: separation.revision,
    fieldsRaw: separation.fieldsRaw,
  }])).values()];
}

async function diagnoseFailure117(
  env: Env,
  device: DeviceContext,
  metaBefore: { workshop: string; epoch: string },
  opId: string,
  identity: string,
  diagnostics: PlanDiagnostics117,
  preserveMeta?: { workshop: string; epoch: string },
): Promise<ClientProfileStoreResult117> {
  const currentMeta = await readMeta117(env);
  const workshop = effectiveWorkshop117(env, currentMeta);
  const existing = await readHeader117(env, opId);
  if (existing) {
    if (existing.header.identity === identity && existing.header.workshop === workshop
      && existing.header.epoch === currentMeta.epoch) {
      const receipt = publicReceipt117(existing.header, await canUndoHeader117(env, existing.header));
      return { status: 'duplicate', receipt };
    }
    return conflict117('op_id_mismatch');
  }
  const session = await sessionState117(env, device);
  if (session === 'session_revoked') return invalid117('session_revoked');
  if (session === 'forbidden') return invalid117('forbidden');
  if (currentMeta.workshop !== (preserveMeta ?? metaBefore).workshop) return conflict117('workshop_mismatch');
  if (currentMeta.epoch !== (preserveMeta ?? metaBefore).epoch) return conflict117('epoch_changed');
  for (const expected of diagnostics.clients) {
    const current = await readClientRaw117(env, expected.id);
    if (!current || current.deletedAt !== null) return invalid117('client_gone');
    if (current.anonymized) return invalid117('client_anonymized');
    if (current.binned) return invalid117('client_in_papelera');
    if (current.revision !== expected.revision || current.createdSeq !== expected.createdSeq || current.fieldsRaw !== expected.fieldsRaw) {
      return conflict117('stale_client_revision');
    }
  }
  for (const expected of diagnostics.groups) {
    const row = await env.DB.prepare(
      `SELECT revision, fields FROM records WHERE entity = 'reserved' AND id = ? AND deleted_at IS NULL`,
    ).bind(expected.id).first<{ revision: number; fields: string }>();
    if (!row || row.revision !== expected.revision || row.fields !== expected.fieldsRaw) {
      return conflict117('stale_group_revision');
    }
  }
  for (const expected of diagnostics.separations) {
    const row = await env.DB.prepare(
      `SELECT revision, fields FROM records WHERE entity = 'reserved' AND id = ? AND deleted_at IS NULL`,
    ).bind(expected.id).first<{ revision: number; fields: string }>();
    if (!row || row.revision !== expected.revision || row.fields !== expected.fieldsRaw) {
      return conflict117('stale_separation_revision');
    }
  }
  if (diagnostics.clubSnapshot) {
    const now = await env.DB.prepare(diagnostics.clubSnapshot.sql)
      .bind(...diagnostics.clubSnapshot.params).first<Record<string, unknown>>();
    const value = now ? Object.values(now)[0] : undefined;
    if (typeof value !== 'string' || value !== diagnostics.clubSnapshot.expected) return conflict117('club_changed');
  }
  if (diagnostics.graphClock !== undefined && await readGraphClock117(env) !== diagnostics.graphClock) {
    return conflict117('club_changed');
  }
  return conflict117('stale_revision');
}

function checkEpochAndWorkshop117(
  env: Env,
  meta: { workshop: string | null; epoch: string },
  requestEpoch: string,
): ClientProfileStoreResult117 | null {
  const workshop = effectiveWorkshop117(env, meta);
  if (!workshop) return conflict117('workshop_mismatch');
  if (requestEpoch !== meta.epoch) return conflict117('epoch_changed');
  return null;
}

function inactiveGroupFields117(
  group: StoredClientProfileGroup117,
  reason: string,
  now: string,
  actor: string,
): ReservedDoc117 {
  return {
    kind: CLIENT_PROFILE_GROUP_KIND117,
    groupId: group.groupId,
    workshop: group.workshop,
    primaryId: group.primaryId,
    memberIds: group.memberIds,
    active: false,
    separationReason: reason,
    createdAt: group.createdAt,
    createdBy: group.createdBy,
    updatedAt: now,
    updatedBy: actor,
  };
}

function activeGroupFields117(input: {
  groupId: string;
  workshop: string;
  primaryId: string;
  memberIds: readonly string[];
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}): ReservedDoc117 {
  return {
    kind: CLIENT_PROFILE_GROUP_KIND117,
    groupId: input.groupId,
    workshop: input.workshop,
    primaryId: input.primaryId,
    memberIds: [...new Set(input.memberIds)].sort(),
    active: true,
    separationReason: null,
    createdAt: input.createdAt,
    createdBy: input.createdBy,
    updatedAt: input.updatedAt,
    updatedBy: input.updatedBy,
  };
}

function separationFields117(input: {
  workshop: string;
  pair: [string, string];
  active: boolean;
  reason: string;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}): ReservedDoc117 {
  const pair: [string, string] = input.pair[0] < input.pair[1]
    ? [input.pair[0], input.pair[1]]
    : [input.pair[1], input.pair[0]];
  return {
    kind: CLIENT_PROFILE_SEPARATION_KIND117,
    workshop: input.workshop,
    pair,
    pairKey: clientProfilePairKey117(pair[0], pair[1]),
    active: input.active,
    reason: input.reason,
    createdAt: input.createdAt,
    createdBy: input.createdBy,
    updatedAt: input.updatedAt,
    updatedBy: input.updatedBy,
  };
}

async function applyJoin117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso: string,
): Promise<ClientProfileStoreResult117> {
  const parsed = parsePeerAction117(body);
  if (!parsed) return invalid117('invalid_request');
  const meta = await readMeta117(env);
  const current = checkEpochAndWorkshop117(env, meta, parsed.epoch);
  if (current) return current;
  const workshop = effectiveWorkshop117(env, meta);
  const identitySource = peerIdentity117('join', parsed);
  const identity = await sha256Hex117(identitySource);
  const existing = await readHeader117(env, parsed.opId);
  if (existing) {
    if (existing.header.identity === identity && existing.header.workshop === workshop && existing.header.epoch === meta.epoch) {
      return replayReceipt117(env, existing.header);
    }
    return conflict117('op_id_mismatch');
  }
  const session = await sessionState117(env, device);
  if (session === 'session_revoked') return invalid117('session_revoked');
  if (session === 'forbidden') return invalid117('forbidden');
  const graphClock = await readGraphClock117(env);
  const world = await loadProfileWorld117(env, nowIso, false);
  const peers = checkPeerClients117(world, parsed, 'join');
  if ('status' in peers) return peers as ClientProfileStoreResult117;
  const { primary, member, primaryGroup, memberGroup } = peers;
  if (primaryGroup && memberGroup && primaryGroup.fields.groupId === memberGroup.fields.groupId) {
    return invalid117('already_grouped');
  }
  if (!eligiblePair117(world, primary, member, primaryGroup, memberGroup)) return invalid117('not_eligible');
  const unionMembers = [...new Set([
    ...(primaryGroup?.fields.memberIds ?? [primary.id]),
    ...(memberGroup?.fields.memberIds ?? [member.id]),
  ])].sort();
  if (!isCanonicalPrimary117(
    { id: primary.id, createdSeq: primary.createdSeq },
    unionMembers.map((id) => {
      const row = world.clients.get(id);
      return { id, createdSeq: row?.createdSeq ?? Number.MAX_SAFE_INTEGER };
    }),
  )) return invalid117('primary_not_canonical');
  for (const id of unionMembers) {
    if (id === primary.id || id === member.id) continue;
    const problem = planClientProblem117(world.clients.get(id), 'split');
    if (problem) return invalid117('group_member_unavailable');
  }
  const clubIds = [...new Set([...world.club.component(primary.id), ...world.club.component(member.id), ...unionMembers])].sort();
  const snapshot = await readClubSnapshot117(env, clubIds);
  world.clubFacts = await loadClubFacts117(env, clubIds, nowIso);
  const safety = joinSafety117(world, primary.id, member.id);
  if (!safety.ok) return invalid117(safety.reason);

  const existingGroups = [primaryGroup, memberGroup].filter((group): group is LoadedGroup117 => group !== null);
  const targetGroupId = primaryGroup?.fields.groupId ?? memberGroup?.fields.groupId ?? parsed.opId;
  const targetRowId = groupRecordId117(targetGroupId);
  const absorbedGroups = existingGroups.filter((group) => group.fields.groupId !== targetGroupId);
  const target = existingGroups.find((group) => group.fields.groupId === targetGroupId) ?? null;
  const changes: DocumentChange117[] = [];
  const now = nowIso;
  if (target) {
    const previous = target.fields;
    const fields = activeGroupFields117({
      groupId: targetGroupId,
      workshop,
      primaryId: primary.id,
      memberIds: unionMembers,
      createdAt: previous.createdAt,
      createdBy: previous.createdBy,
      updatedAt: now,
      updatedBy: device.uid,
    });
    changes.push({
      id: target.rowId,
      existed: true,
      beforeRevision: target.revision,
      beforeFields: previous as unknown as ReservedDoc117,
      afterFields: fields,
    });
  } else {
    const fields = activeGroupFields117({
      groupId: targetGroupId,
      workshop,
      primaryId: primary.id,
      memberIds: unionMembers,
      createdAt: now,
      createdBy: device.uid,
      updatedAt: now,
      updatedBy: device.uid,
    });
    changes.push({ id: targetRowId, existed: false, beforeRevision: 0, beforeFields: null, afterFields: fields });
  }
  for (const absorbed of absorbedGroups) {
    changes.push({
      id: absorbed.rowId,
      existed: true,
      beforeRevision: absorbed.revision,
      beforeFields: absorbed.fields as unknown as ReservedDoc117,
      afterFields: inactiveGroupFields117(absorbed.fields, CLIENT_PROFILE_MERGED_REASON117, now, device.uid),
    });
  }
  const header = buildHeader117({
    opId: parsed.opId,
    workshop,
    epoch: meta.epoch,
    action: 'join',
    identity,
    deviceId: device.id,
    actor: device.code,
    at: now,
    summary: {
      groupId: targetGroupId,
      groupRevision: target ? target.revision + 1 : 1,
      primaryId: primary.id,
      memberIds: unionMembers,
      pair: null,
      separationReason: null,
    },
    changes,
  });
  const conditions: GuardCondition117[] = [
    sessionGuardCondition117(env, device),
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)`, params: [workshop] },
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`, params: [meta.epoch] },
    ...(world.clients.has(primary.id) ? [clientSnapshotCondition117(primary)] : []),
    ...(world.clients.has(member.id) ? [clientSnapshotCondition117(member)] : []),
    ...unionMembers.filter((id) => id !== primary.id && id !== member.id).flatMap((id) => {
      const row = world.clients.get(id);
      return row ? [clientSnapshotCondition117(row)] : [];
    }),
    ...existingGroups.map(groupSnapshotCondition117),
    rankCondition117(primary.id, unionMembers),
    activeOverlapCondition117(existingGroups.map((group) => group.rowId), unionMembers),
    clubSnapshotCondition117(clubIds, snapshot),
    graphClockCondition117(graphClock),
  ];
  const guard = guardStatement117(env, conditions);
  const statements = buildApplyStatements117(env, guard, header, changes, device);
  try {
    await env.DB.batch(statements);
  } catch {
    const diagnosis = await diagnoseFailure117(env, device, { workshop, epoch: meta.epoch }, parsed.opId, identity, {
      clients: clientDiagnostics117([
        primary,
        member,
        ...unionMembers.filter((id) => id !== primary.id && id !== member.id).flatMap((id) => {
          const row = world.clients.get(id);
          return row ? [row] : [];
        }),
      ]),
      groups: groupDiagnostics117(existingGroups),
      separations: [],
      clubSnapshot: { sql: clubSnapshotSql117(), params: clubSnapshotParams117(clubIds), expected: snapshot },
      graphClock,
    });
    return diagnosis;
  }
  const stored = await readHeader117(env, parsed.opId);
  if (stored) return { status: 'applied', receipt: publicReceipt117(stored.header, true) };
  return { status: 'applied', receipt: publicReceipt117(header, true) };
}

async function applyKeepSeparate117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso: string,
): Promise<ClientProfileStoreResult117> {
  const parsed = parsePeerAction117(body);
  if (!parsed) return invalid117('invalid_request');
  const meta = await readMeta117(env);
  const current = checkEpochAndWorkshop117(env, meta, parsed.epoch);
  if (current) return current;
  const workshop = effectiveWorkshop117(env, meta);
  const identitySource = peerIdentity117('keep_separate', parsed);
  const identity = await sha256Hex117(identitySource);
  const existing = await readHeader117(env, parsed.opId);
  if (existing) {
    if (existing.header.identity === identity && existing.header.workshop === workshop && existing.header.epoch === meta.epoch) {
      return replayReceipt117(env, existing.header);
    }
    return conflict117('op_id_mismatch');
  }
  const session = await sessionState117(env, device);
  if (session === 'session_revoked') return invalid117('session_revoked');
  if (session === 'forbidden') return invalid117('forbidden');
  const world = await loadProfileWorld117(env, nowIso, false);
  const peers = checkPeerClients117(world, parsed, 'keep_separate');
  if ('status' in peers) return peers as ClientProfileStoreResult117;
  const { primary, member, primaryGroup, memberGroup } = peers;
  if (primaryGroup && memberGroup && primaryGroup.fields.groupId === memberGroup.fields.groupId) {
    return invalid117('already_grouped');
  }
  if (!eligiblePair117(world, primary, member, primaryGroup, memberGroup)) return invalid117('not_eligible');
  const pair: [string, string] = latestPairText(primary.id, member.id);
  const pairKey = clientProfilePairKey117(pair[0], pair[1]);
  const previousSeparation = world.separations.find((separation) => separation.fields.pairKey === pairKey) ?? null;
  if (previousSeparation?.fields.active) return invalid117('already_separate');
  const now = nowIso;
  const fields = separationFields117({
    workshop,
    pair,
    active: true,
    reason: CLIENT_PROFILE_KEPT_SEPARATE_REASON117,
    createdAt: previousSeparation?.fields.createdAt ?? now,
    createdBy: previousSeparation?.fields.createdBy ?? device.uid,
    updatedAt: now,
    updatedBy: device.uid,
  });
  const change: DocumentChange117 = previousSeparation
    ? {
        id: previousSeparation.rowId,
        existed: true,
        beforeRevision: previousSeparation.revision,
        beforeFields: previousSeparation.fields as unknown as ReservedDoc117,
        afterFields: fields,
      }
    : { id: separationRecordId117(pairKey), existed: false, beforeRevision: 0, beforeFields: null, afterFields: fields };
  const header = buildHeader117({
    opId: parsed.opId,
    workshop,
    epoch: meta.epoch,
    action: 'keep_separate',
    identity,
    deviceId: device.id,
    actor: device.code,
    at: now,
    summary: {
      groupId: null,
      groupRevision: null,
      primaryId: primary.id,
      memberIds: [primary.id, member.id],
      pair,
      separationReason: CLIENT_PROFILE_KEPT_SEPARATE_REASON117,
    },
    changes: [change],
  });
  const conditions: GuardCondition117[] = [
    sessionGuardCondition117(env, device),
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)`, params: [workshop] },
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`, params: [meta.epoch] },
    clientSnapshotCondition117(primary),
    clientSnapshotCondition117(member),
    rankCondition117(primary.id, [primary.id, member.id]),
    previousSeparation ? separationSnapshotCondition117(previousSeparation) : absentRowCondition117(separationRecordId117(pairKey)),
    {
      sql: `EXISTS (
        SELECT 1 FROM records AS r
        WHERE r.entity = 'reserved' AND r.deleted_at IS NULL
          AND json_extract(r.fields, '$.kind') = ?
          AND json_extract(r.fields, '$.active') = 1
          AND json_extract(r.fields, '$.memberIds') LIKE '%"' || ? || '"%'
          AND json_extract(r.fields, '$.memberIds') LIKE '%"' || ? || '"%'
      )`,
      params: [CLIENT_PROFILE_GROUP_KIND117, primary.id, member.id],
    },
  ];
  const guard = guardStatement117(env, conditions);
  const statements = buildApplyStatements117(env, guard, header, [change], device);
  try {
    await env.DB.batch(statements);
  } catch {
    return diagnoseFailure117(env, device, { workshop, epoch: meta.epoch }, parsed.opId, identity, {
      clients: clientDiagnostics117([primary, member]),
      groups: [],
      separations: previousSeparation ? separationDiagnostics117([previousSeparation]) : [],
    });
  }
  const stored = await readHeader117(env, parsed.opId);
  if (stored) return { status: 'applied', receipt: publicReceipt117(stored.header, true) };
  return { status: 'applied', receipt: publicReceipt117(header, true) };
}

async function applySplit117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso: string,
): Promise<ClientProfileStoreResult117> {
  const parsed = parseSplit117(body);
  if (!parsed) return invalid117('invalid_request');
  const meta = await readMeta117(env);
  const current = checkEpochAndWorkshop117(env, meta, parsed.epoch);
  if (current) return current;
  const workshop = effectiveWorkshop117(env, meta);
  const identitySource = splitIdentity117(parsed);
  const identity = await sha256Hex117(identitySource);
  const existing = await readHeader117(env, parsed.opId);
  if (existing) {
    if (existing.header.identity === identity && existing.header.workshop === workshop && existing.header.epoch === meta.epoch) {
      return replayReceipt117(env, existing.header);
    }
    return conflict117('op_id_mismatch');
  }
  const session = await sessionState117(env, device);
  if (session === 'session_revoked') return invalid117('session_revoked');
  if (session === 'forbidden') return invalid117('forbidden');
  const graphClock = await readGraphClock117(env);
  const world = await loadProfileWorld117(env, nowIso, false);
  const group = world.groups.find((candidate) => candidate.fields.groupId === parsed.groupId && candidate.fields.active);
  if (!group) return invalid117('not_grouped');
  if (group.revision !== parsed.groupRevision) return conflict117('stale_group_revision');
  if (group.fields.workshop !== workshop) return conflict117('workshop_mismatch');
  if (!isCanonicalPrimary117(
    { id: group.fields.primaryId, createdSeq: world.clients.get(group.fields.primaryId)?.createdSeq ?? Number.MAX_SAFE_INTEGER },
    group.fields.memberIds.map((id) => ({
      id,
      createdSeq: world.clients.get(id)?.createdSeq ?? Number.MAX_SAFE_INTEGER,
    })),
  )) return invalid117('primary_not_canonical');
  if (group.fields.memberIds.length !== parsed.members.length
    || parsed.members.some((entry, index) => group.fields.memberIds[index] !== entry.id)) {
    return conflict117('group_mismatch');
  }
  const loadedClients: LoadedClient117[] = [];
  for (const entry of parsed.members) {
    const client = world.clients.get(entry.id);
    const problem = planClientProblem117(client, 'split');
    if (problem) return { status: problem.status, reason: problem.reason };
    if (client!.revision !== entry.revision) return conflict117('stale_client_revision');
    loadedClients.push(client!);
  }
  const clubIds = world.club.component(group.fields.primaryId);
  const snapshot = await readClubSnapshot117(env, clubIds);
  world.clubFacts = await loadClubFacts117(env, clubIds, nowIso);
  const safety = splitSafety117(world, group);
  if (!safety.ok) return invalid117(safety.reason);
  const change: DocumentChange117 = {
    id: group.rowId,
    existed: true,
    beforeRevision: group.revision,
    beforeFields: group.fields as unknown as ReservedDoc117,
    afterFields: inactiveGroupFields117(group.fields, CLIENT_PROFILE_SEPARATION_REASON117, nowIso, device.uid),
  };
  const header = buildHeader117({
    opId: parsed.opId,
    workshop,
    epoch: meta.epoch,
    action: 'split',
    identity,
    deviceId: device.id,
    actor: device.code,
    at: nowIso,
    summary: {
      groupId: group.fields.groupId,
      groupRevision: group.revision + 1,
      primaryId: group.fields.primaryId,
      memberIds: [...group.fields.memberIds],
      pair: null,
      separationReason: CLIENT_PROFILE_SEPARATION_REASON117,
    },
    changes: [change],
  });
  const conditions: GuardCondition117[] = [
    sessionGuardCondition117(env, device),
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)`, params: [workshop] },
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`, params: [meta.epoch] },
    ...loadedClients.map(clientSnapshotCondition117),
    groupSnapshotCondition117(group),
    rankCondition117(group.fields.primaryId, group.fields.memberIds),
    activeOverlapCondition117([group.rowId], group.fields.memberIds),
    clubSnapshotCondition117(clubIds, snapshot),
    graphClockCondition117(graphClock),
  ];
  const guard = guardStatement117(env, conditions);
  const statements = buildApplyStatements117(env, guard, header, [change], device);
  try {
    await env.DB.batch(statements);
  } catch {
    return diagnoseFailure117(env, device, { workshop, epoch: meta.epoch }, parsed.opId, identity, {
      clients: clientDiagnostics117(loadedClients),
      groups: groupDiagnostics117([group]),
      separations: [],
      clubSnapshot: { sql: clubSnapshotSql117(), params: clubSnapshotParams117(clubIds), expected: snapshot },
      graphClock,
    });
  }
  const stored = await readHeader117(env, parsed.opId);
  if (stored) return { status: 'applied', receipt: publicReceipt117(stored.header, true) };
  return { status: 'applied', receipt: publicReceipt117(header, true) };
}

async function applyUndo117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso: string,
): Promise<ClientProfileStoreResult117> {
  const parsed = parseUndo117(body);
  if (!parsed) return invalid117('invalid_request');
  const meta = await readMeta117(env);
  const current = checkEpochAndWorkshop117(env, meta, parsed.epoch);
  if (current) return current;
  const workshop = effectiveWorkshop117(env, meta);
  const target = await readHeader117(env, parsed.opId);
  if (!target) return notFound117('receipt_not_found');
  if (target.header.workshop !== workshop) return conflict117('workshop_mismatch');
  if (target.header.epoch !== meta.epoch) return conflict117('epoch_changed');
  if (target.header.reversal) {
    if (target.header.reversal.opId === parsed.undoOpId) {
      return { status: 'duplicate', receipt: publicReceipt117(target.header, false) };
    }
    return conflict117('already_reverted');
  }
  const identity = await sha256Hex117(undoIdentity117(parsed));
  const session = await sessionState117(env, device);
  if (session === 'session_revoked') return invalid117('session_revoked');
  if (session === 'forbidden') return invalid117('forbidden');
  const beforeRows = await readBeforeRows117(env, parsed.opId);
  if (!beforeRows || beforeRows.length !== target.header.beforeCount) return conflict117('stale_revision');
  const graphClock = target.header.action === 'keep_separate' ? undefined : await readGraphClock117(env);
  const world = await loadProfileWorld117(env, nowIso, false);
  const afterById = new Map(target.header.after.map((entry) => [entry.id, entry]));
  const changes: DocumentChange117[] = [];
  const currentDocs: LoadedGroup117[] = [];
  const currentSeps: LoadedSeparation117[] = [];
  const involvedClients: LoadedClient117[] = [];
  const reversalAction: ClientProfileReversalAction117 = target.header.action === 'join'
    ? 'undo_join'
    : target.header.action === 'keep_separate' ? 'undo_keep_separate' : 'undo_split';
  const now = nowIso;
  let groupSnapshotForSafety: LoadedGroup117 | null = null;

  for (const before of beforeRows) {
    const entry = afterById.get(before.id);
    if (!entry) return conflict117('stale_revision');
    if (before.id.startsWith(GROUP_ID_PREFIX)) {
      const group = world.groups.find((candidate) => candidate.rowId === before.id);
      if (!group || group.revision !== entry.revision
        || stableStringify(group.fields) !== stableStringify(entry.fields)) return conflict117('stale_group_revision');
      currentDocs.push(group);
      if (target.header.action === 'split') groupSnapshotForSafety = group;
      const restoredFields: ReservedDoc117 = before.existed
        ? { ...before.fields }
        : inactiveGroupFields117(group.fields, CLIENT_PROFILE_SEPARATION_REASON117, now, device.uid);
      if (before.existed && restoredFields.kind === 'client-profile-group') {
        const parsedRestored = readClientProfileGroup117(restoredFields);
        if (!parsedRestored) return conflict117('stale_revision');
        restoredFields.active = parsedRestored.active;
        restoredFields.memberIds = parsedRestored.memberIds;
        restoredFields.primaryId = parsedRestored.primaryId;
      }
      changes.push({
        id: group.rowId,
        existed: true,
        beforeRevision: group.revision,
        beforeFields: group.fields as unknown as ReservedDoc117,
        afterFields: restoredFields,
      });
      for (const memberId of group.fields.memberIds) {
        const client = world.clients.get(memberId);
        const problem = planClientProblem117(client, 'undo');
        if (problem) return invalid117(problem.reason);
        involvedClients.push(client!);
      }
    } else if (before.id.startsWith(SEPARATION_ID_PREFIX)) {
      const separation = world.separations.find((candidate) => candidate.rowId === before.id);
      if (!separation || separation.revision !== entry.revision
        || stableStringify(separation.fields) !== stableStringify(entry.fields)) return conflict117('stale_separation_revision');
      currentSeps.push(separation);
      const restoredFields: ReservedDoc117 = before.existed
        ? { ...before.fields }
        : separationFields117({
            workshop: separation.fields.workshop,
            pair: separation.fields.pair,
            active: false,
            reason: separation.fields.reason,
            createdAt: separation.fields.createdAt,
            createdBy: separation.fields.createdBy,
            updatedAt: now,
            updatedBy: device.uid,
          });
      changes.push({
        id: separation.rowId,
        existed: true,
        beforeRevision: separation.revision,
        beforeFields: separation.fields as unknown as ReservedDoc117,
        afterFields: restoredFields,
      });
      for (const id of separation.fields.pair) {
        const client = world.clients.get(id);
        const problem = planClientProblem117(client, 'undo');
        if (problem) return invalid117(problem.reason);
        involvedClients.push(client!);
      }
    } else {
      return conflict117('stale_revision');
    }
  }

  const uniqueClients = [...new Map(involvedClients.map((client) => [client.id, client])).values()];
  for (const client of uniqueClients) {
    const problem = planClientProblem117(client, 'undo');
    if (problem) return invalid117(problem.reason);
  }
  const snapshotIds = target.header.action === 'keep_separate'
    ? []
    : [...new Set([
        ...involvedClients.flatMap((client) => world.club.component(client.id)),
        ...currentDocs.flatMap((group) => [
          ...world.club.component(group.fields.primaryId),
          ...group.fields.memberIds.flatMap((id) => world.club.component(id)),
        ]),
      ])].sort();
  let clubSnapshot: string | undefined;
  if (target.header.action !== 'keep_separate') {
    clubSnapshot = await readClubSnapshot117(env, snapshotIds);
    world.clubFacts = await loadClubFacts117(env, snapshotIds, nowIso);
  }
  let neededGroupActiveOverlap = false;
  let groupForOverlap: LoadedGroup117 | null = null;
  if (target.header.action === 'join') {
    for (const group of currentDocs.filter((candidate) => candidate.fields.active)) {
      const safety = splitSafety117(world, group);
      if (!safety.ok) return invalid117(safety.reason);
    }
  } else if (target.header.action === 'split') {
    const group = groupSnapshotForSafety;
    if (!group) return conflict117('stale_group_revision');
    groupForOverlap = group;
    neededGroupActiveOverlap = true;
    const members = group.fields.memberIds;
    const safety = joinSafetyForIds117(world, members);
    if (!safety.ok) return invalid117(safety.reason);
    for (const id of members) {
      const active = activeGroupsOf117(world.groups, id).filter((candidate) => candidate.rowId !== group.rowId);
      if (active.length > 0) return conflict117('already_grouped');
    }
  }

  const headerWithReversal: StoredHeader117 = {
    ...target.header,
    reversal: {
      opId: parsed.undoOpId,
      action: reversalAction,
      actor: device.code,
      at: now,
    },
  };
  const conditions: GuardCondition117[] = [
    sessionGuardCondition117(env, device),
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'workshop_id' AND value = ?)`, params: [workshop] },
    { sql: `NOT EXISTS (SELECT 1 FROM meta WHERE key = 'epoch' AND value = ?)`, params: [meta.epoch] },
    ...uniqueClients.map(clientSnapshotCondition117),
    {
      sql: `NOT EXISTS (
        SELECT 1 FROM records
        WHERE entity = 'reserved' AND id = ? AND revision = ? AND deleted_at IS NULL AND fields = ?
      )`,
      params: [headerRecordId117(parsed.opId), target.revision, target.fieldsRaw],
    },
    ...groupDiagnostics117(currentDocs).map((expected) => ({
      sql: `NOT EXISTS (
        SELECT 1 FROM records
        WHERE entity = 'reserved' AND id = ? AND revision = ? AND deleted_at IS NULL AND fields = ?
      )`,
      params: [expected.id, expected.revision, expected.fieldsRaw],
    })),
    ...separationDiagnostics117(currentSeps).map((expected) => ({
      sql: `NOT EXISTS (
        SELECT 1 FROM records
        WHERE entity = 'reserved' AND id = ? AND revision = ? AND deleted_at IS NULL AND fields = ?
      )`,
      params: [expected.id, expected.revision, expected.fieldsRaw],
    })),
  ];
  if (neededGroupActiveOverlap && groupForOverlap) {
    conditions.push(activeOverlapCondition117([groupForOverlap.rowId], groupForOverlap.fields.memberIds));
    conditions.push(rankCondition117(groupForOverlap.fields.primaryId, groupForOverlap.fields.memberIds));
  }
  if (clubSnapshot !== undefined) {
    conditions.push(clubSnapshotCondition117(snapshotIds, clubSnapshot));
  }
  if (graphClock !== undefined) {
    conditions.push(graphClockCondition117(graphClock));
  }
  const guard = guardStatement117(env, conditions);
  const statements: D1PreparedStatement[] = [guard];
  for (const change of changes) statements.push(...documentStatement117(env, change, parsed.undoOpId, device.code));
  statements.push(
    updateReservedStatement117(env, headerRecordId117(parsed.opId), target.revision, parsed.undoOpId, device.code, headerWithReversal as unknown as ReservedDoc117),
    guardChanges117(env),
    logOp117(env, headerRecordId117(parsed.opId), reversalAction, device.code, now),
  );
  try {
    await env.DB.batch(statements);
  } catch {
    const currentMeta = await readMeta117(env);
    const currentWorkshop = effectiveWorkshop117(env, currentMeta);
    const existing = await readHeader117(env, parsed.opId);
    if (existing?.header.reversal?.opId === parsed.undoOpId) {
      return { status: 'duplicate', receipt: publicReceipt117(existing.header, false) };
    }
    const diagnosed = await diagnoseFailure117(env, device, { workshop, epoch: meta.epoch }, parsed.undoOpId, identity, {
      clients: clientDiagnostics117(uniqueClients),
      groups: groupDiagnostics117(currentDocs),
      separations: separationDiagnostics117(currentSeps),
      ...(clubSnapshot === undefined ? {} : { clubSnapshot: { sql: clubSnapshotSql117(), params: clubSnapshotParams117(snapshotIds), expected: clubSnapshot } }),
      ...(graphClock === undefined ? {} : { graphClock }),
    });
    if (diagnosed.status === 'invalid' && diagnosed.reason === 'forbidden') return diagnosed;
    if (diagnosed.status === 'invalid' && diagnosed.reason === 'session_revoked') return diagnosed;
    if (diagnosed.status === 'conflict' || diagnosed.status === 'invalid') {
      if (diagnosed.reason === 'club_changed' || diagnosed.reason === 'client_gone' || diagnosed.reason === 'client_anonymized' || diagnosed.reason === 'client_in_papelera') return diagnosed;
    }
    if (currentMeta.epoch !== meta.epoch) return conflict117('epoch_changed');
    if (currentWorkshop !== workshop) return conflict117('workshop_mismatch');
    return conflict117('stale_revision');
  }
  return { status: 'applied', receipt: publicReceipt117(headerWithReversal, false) };
}

export async function joinClientProfiles117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso = new Date().toISOString(),
): Promise<ClientProfileStoreResult117> {
  try {
    return await applyJoin117(env, device, body, nowIso);
  } catch {
    return { status: 'conflict', reason: 'server_error' };
  }
}

export async function keepClientProfilesSeparate117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso = new Date().toISOString(),
): Promise<ClientProfileStoreResult117> {
  try {
    return await applyKeepSeparate117(env, device, body, nowIso);
  } catch {
    return { status: 'conflict', reason: 'server_error' };
  }
}

export async function splitClientProfiles117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso = new Date().toISOString(),
): Promise<ClientProfileStoreResult117> {
  try {
    return await applySplit117(env, device, body, nowIso);
  } catch {
    return { status: 'conflict', reason: 'server_error' };
  }
}

export async function undoClientProfileOperation117(
  env: Env,
  device: DeviceContext,
  body: unknown,
  nowIso = new Date().toISOString(),
): Promise<ClientProfileStoreResult117> {
  try {
    return await applyUndo117(env, device, body, nowIso);
  } catch {
    return { status: 'conflict', reason: 'server_error' };
  }
}

// ---------------------------------------------------------------------------
// Lectura aditiva: proyección de membresías, fuentes, uniones previas y sugerencias.
// ---------------------------------------------------------------------------

function legacyCanonicalId117(
  clientId: string,
  clients: Map<string, LoadedClient117>,
  aliases: readonly AliasEdge117[],
): string {
  const next = new Map<string, string>();
  for (const edge of aliases) {
    if (edge.aliasId !== edge.targetId) next.set(edge.aliasId, edge.targetId);
  }
  for (const client of clients.values()) {
    const merged = client.fields?.mergedInto;
    if (typeof merged === 'string' && isId117(merged) && merged !== client.id && !next.has(client.id)) {
      next.set(client.id, merged);
    }
  }
  let current = clientId;
  const seen = new Set<string>([current]);
  for (;;) {
    const following = next.get(current);
    if (!following || seen.has(following)) break;
    seen.add(following);
    current = following;
  }
  return current;
}

function membershipView117(group: LoadedGroup117): ClientProfileMembershipView117 {
  return {
    groupId: group.fields.groupId,
    revision: group.revision,
    primaryId: group.fields.primaryId,
    memberIds: [...group.fields.memberIds],
    active: group.fields.active,
    separationReason: group.fields.separationReason,
  };
}

function keptSeparation117(separation: LoadedSeparation117): ClientProfileKeptSeparation117 {
  return {
    pair: [...separation.fields.pair] as [string, string],
    pairKey: separation.fields.pairKey,
    active: separation.fields.active,
    reason: separation.fields.reason,
    updatedAt: separation.fields.updatedAt,
    updatedBy: separation.fields.updatedBy,
  };
}

function priorJoinsFor117(
  headers: readonly ParsedHeader117[],
  clientId: string,
): ClientProfilePriorJoin117[] {
  return headers
    .filter(({ header }) => header.action === 'join'
      && (header.summary.primaryId === clientId || header.summary.memberIds.includes(clientId)))
    .sort((left, right) => left.header.at.localeCompare(right.header.at) || left.header.opId.localeCompare(right.header.opId))
    .map(({ header }) => ({
      opId: header.opId,
      groupId: header.summary.groupId,
      primaryId: header.summary.primaryId,
      memberIds: [...header.summary.memberIds],
      at: header.at,
      by: header.actor,
      reversed: header.reversal !== null,
    }));
}

async function loadHeaders117(env: Env): Promise<ParsedHeader117[]> {
  const { results } = await env.DB.prepare(
    `SELECT revision, fields FROM records
     WHERE entity = 'reserved' AND deleted_at IS NULL
       AND json_extract(fields, '$.kind') = ?
     ORDER BY id`,
  ).bind(CLIENT_PROFILE_OP_KIND117).all<{ revision: number; fields: string }>();
  const headers: ParsedHeader117[] = [];
  for (const row of results) {
    const header = parseHeaderFields117(row.fields);
    if (header) headers.push({ header, revision: row.revision, fieldsRaw: row.fields });
  }
  return headers;
}

function suggestionCanJoin117(
  world: ProfileWorld117,
  primaryId: string,
  memberId: string,
): { canJoin: boolean; blockedReason: string | null } {
  if (!world.clubFacts) return { canJoin: false, blockedReason: 'server_error' };
  const safety = joinSafety117(world, primaryId, memberId);
  return safety.ok ? { canJoin: true, blockedReason: null } : { canJoin: false, blockedReason: safety.reason };
}

export async function readClientProfilesProjection117(
  env: Env,
  nowIso = new Date().toISOString(),
): Promise<ClientProfileProjectionResponse117> {
  const meta = await readMeta117(env);
  const workshop = effectiveWorkshop117(env, meta);
  const world = await loadProfileWorld117(env, nowIso, true);
  const headers = await loadHeaders117(env);
  const groupsView = world.groups.map((group) => membershipView117(group));

  const clientByGroup = new Map<string, LoadedGroup117>();
  for (const group of world.groups.filter((candidate) => candidate.fields.active).sort((a, b) => a.rowId.localeCompare(b.rowId))) {
    for (const memberId of group.fields.memberIds) {
      if (!clientByGroup.has(memberId)) clientByGroup.set(memberId, group);
    }
  }

  const splitBlockedCache = new Map<string, { ok: boolean; reason: string | null }>();
  const splitBlockedFor = (group: LoadedGroup117): { ok: boolean; reason: string | null } => {
    const cached = splitBlockedCache.get(group.rowId);
    if (cached) return cached;
    const safety = splitSafety117(world, group);
    const value = safety.ok ? { ok: true, reason: null } : { ok: false, reason: safety.reason };
    splitBlockedCache.set(group.rowId, value);
    return value;
  };

  const activeSeparations = world.separations.filter((separation) => separation.fields.active);
  const profiles: ClientProfileView117[] = [];
  for (const client of [...world.clients.values()].sort((left, right) => compareClientProfileRank117(
    { createdSeq: left.createdSeq, clientId: left.id },
    { createdSeq: right.createdSeq, clientId: right.id },
  ))) {
    if (client.deletedAt !== null) continue;
    const legacyIds = world.legacy.component(client.id).filter((id) => id !== client.id);
    const activeGroup = clientByGroup.get(client.id) ?? null;
    const sourceMemberIds = activeGroup
      ? [...new Set(activeGroup.fields.memberIds.flatMap((memberId) => world.legacy.component(memberId)))].sort()
      : [...new Set(world.legacy.component(client.id))].sort();
    const primaryId = activeGroup
      ? activeGroup.fields.primaryId
      : legacyCanonicalId117(client.id, world.clients, world.aliases);
    const splitBlock = activeGroup ? splitBlockedFor(activeGroup) : { ok: true, reason: null };
    const activeSplitReason = activeGroup && !splitBlock.ok ? splitBlock.reason : null;
    const kept = activeSeparations.find((separation) => separation.fields.pair.includes(client.id));
    const latestSplit = [...headers]
      .filter(({ header }) => header.action === 'split'
        && header.reversal === null
        && header.summary.memberIds.includes(client.id))
      .sort((left, right) => left.header.at.localeCompare(right.header.at) || left.header.opId.localeCompare(right.header.opId))
      .at(-1);
    const separationReason = activeSplitReason
      ?? (activeGroup ? activeGroup.fields.separationReason : null)
      ?? (kept ? kept.fields.reason : null)
      ?? (latestSplit ? latestSplit.header.summary.separationReason ?? CLIENT_PROFILE_SEPARATION_REASON117 : null);
    profiles.push({
      clientId: client.id,
      revision: client.revision,
      createdSeq: client.createdSeq,
      primaryId,
      sourceMemberIds,
      legacyAliasIds: legacyIds,
      activeMembership: activeGroup ? membershipView117(activeGroup) : null,
      priorJoins: priorJoinsFor117(headers, client.id),
      separationReason,
      splitBlockedReason: activeSplitReason,
    });
  }

  const candidates = [...world.clients.values()].filter((client) => (
    client.deletedAt === null && client.fields !== null && !client.binned && !client.anonymized
  ));
  const candidateById = new Map(candidates.map((client) => [client.id, client]));
  const phones = new Map<string, string[]>();
  for (const client of candidates) {
    const phone = normalizeProfilePhone117(client.fields!);
    if (!phone) continue;
    phones.set(phone, [...(phones.get(phone) ?? []), client.id]);
  }
  const pairBasis = new Map<string, { left: string; right: string; phone: boolean; legacy: boolean }>();
  const addPair = (left: string, right: string, phone: boolean, legacy: boolean) => {
    if (left === right || !candidateById.has(left) || !candidateById.has(right)) return;
    const key = clientProfilePairKey117(left, right);
    const current = pairBasis.get(key) ?? { left, right, phone: false, legacy: false };
    current.phone ||= phone;
    current.legacy ||= legacy;
    pairBasis.set(key, current);
  };
  for (const ids of phones.values()) {
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) addPair(ids[i]!, ids[j]!, true, false);
    }
  }
  const legacyComponents = new Map<string, string[]>();
  for (const client of candidates) {
    const component = world.legacy.component(client.id);
    const key = component.join('\u0000');
    if (!legacyComponents.has(key)) {
      const live = component.filter((id) => candidateById.has(id));
      legacyComponents.set(key, live);
      for (let i = 0; i < live.length; i += 1) {
        for (let j = i + 1; j < live.length; j += 1) addPair(live[i]!, live[j]!, false, true);
      }
    }
  }

  const suggestions: ClientProfileSuggestion117[] = [];
  for (const { left, right, phone, legacy } of pairBasis.values()) {
    const primaryClient = canonicalClientProfile117([candidateById.get(left)!, candidateById.get(right)!].map((client) => ({
      ...client,
      id: client.id,
    })))!;
    const memberClient = primaryClient.id === left ? candidateById.get(right)! : candidateById.get(left)!;
    const primaryGroup = activeGroupsOf117(world.groups, primaryClient.id)[0] ?? null;
    const memberGroup = activeGroupsOf117(world.groups, memberClient.id)[0] ?? null;
    if (primaryGroup && memberGroup && primaryGroup.fields.groupId === memberGroup.fields.groupId) continue;
    const pair: [string, string] = latestPairText(primaryClient.id, memberClient.id);
    const pairKey = clientProfilePairKey117(pair[0], pair[1]);
    const separation = world.separations.find((entry) => entry.fields.pairKey === pairKey) ?? null;
    const keptSeparate = separation?.fields.active === true;
    const joinCheck = suggestionCanJoin117(world, primaryClient.id, memberClient.id);
    const basis = clientProfilePairBasis117(phone, legacy);
    if (!basis) continue;
    suggestions.push({
      suggestionId: `sug117:${pairKey}`,
      pair,
      primaryId: primaryClient.id,
      memberId: memberClient.id,
      primaryRevision: primaryClient.revision,
      memberRevision: memberClient.revision,
      primaryGroupId: primaryGroup?.fields.groupId ?? null,
      primaryGroupRevision: primaryGroup?.revision ?? 0,
      memberGroupId: memberGroup?.fields.groupId ?? null,
      memberGroupRevision: memberGroup?.revision ?? 0,
      basis,
      canJoin: joinCheck.canJoin && !keptSeparate,
      blockedReason: keptSeparate ? CLIENT_PROFILE_KEPT_SEPARATE_REASON117 : joinCheck.blockedReason,
      keptSeparate,
      separation: separation ? keptSeparation117(separation) : null,
      separationReason: keptSeparate ? separation!.fields.reason : null,
    });
  }
  suggestions.sort((left, right) => left.suggestionId.localeCompare(right.suggestionId));

  const groupsById = new Map(world.groups.map((group) => [group.rowId, group]));
  const separationsById = new Map(world.separations.map((separation) => [separation.rowId, separation]));
  const receipts: ClientProfileReceiptSummary117[] = [];
  for (const parsed of [...headers].sort((left, right) => left.header.at.localeCompare(right.header.at) || left.header.opId.localeCompare(right.header.opId))) {
    receipts.push(publicReceipt117(parsed.header, canUndoHeaderFromLoaded117(parsed.header, groupsById, separationsById)));
  }

  const maxSeqRow = await env.DB.prepare('SELECT COALESCE(MAX(seq), 0) AS n FROM records').first<{ n: number }>();
  return {
    workshop,
    epoch: meta.epoch,
    baseSeq: maxSeqRow?.n ?? 0,
    profiles,
    groups: groupsView,
    suggestions,
    separations: world.separations.map(keptSeparation117),
    receipts,
  };
}

export function clientProfilePaths117(): readonly string[] {
  return [
    CLIENT_PROFILES_PATH117,
    CLIENT_PROFILES_JOIN_PATH117,
    CLIENT_PROFILES_KEEP_SEPARATE_PATH117,
    CLIENT_PROFILES_SPLIT_PATH117,
    CLIENT_PROFILES_UNDO_PATH117,
  ];
}
