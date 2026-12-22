// Fictitious mounted browser fixture for the v1.18 clients walkthrough (#645).
// Mounts the current web shell (ConnectedQuote117) with a MemoryRecordStore and an in-memory ClientProfiles
// port. This is NOT a Worker end-to-end test: the real sync/Worker validation path runs separately in product/server.
// All data is fictional; the bouquet image is a tiny synthetic geometric PNG embedded below.
import { useFonts } from 'expo-font';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { normalizePhone } from '../../../shared/src/protocol/types';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import type {
  ClientProfileJoinRequest117,
  ClientProfileKeepSeparateRequest117,
  ClientProfileProjectionResponse117,
  ClientProfileReceiptSummary117,
  ClientProfileResultResponse117,
  ClientProfileSplitRequest117,
  ClientProfileUndoRequest117,
  ClientProfileMembershipView117,
  ClientProfileKeptSeparation117,
  ClientProfileSuggestion117,
} from '../../../shared/src/domain/client-profiles-api117';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import type { Fields, RemoteRecord } from '../../../shared/src/protocol/types';
import { loadCatalog, saveMaterial, saveModel, type CatalogDeps } from '../../src/catalog/repository';
import { paymentSummary, type Payment } from '../../src/order/payments';
import { readOrders, type OrderRecord } from '../../src/order/repository';
import { editDraft, loadQuotes, openBouquetQuote, readQuotes, saveClient, saveDraft, transitionQuote } from '../../src/quote/repository';
import type { ClientProfilesJournal117, ClientProfilesPort117 } from '../../src/quote/clientTypes117';
import { ConnectedQuote117 } from '../../src/shell/ConnectedQuote117';
import type { SessionApi } from '../../src/shell/useSession';
import { UnlinkedTransport } from '../../src/sync/http-transport';
import { fontSources } from '../../src/ui/fontSources';

const WORKSHOP = 'taller-ficticio-A';
const EPOCH = 'epoch-ficticio-645';
const AUTHOR = 'florista-ficticia';
const ACCOUNT = { uid: AUTHOR, name: 'Florista Ficticia', role: 'admin' as const, permissions: ['catalogo', 'pedidos'], pending: 0 };
// 24x24 synthetic geometric PNG (paper, gold, green and red shapes); no real photograph.
const SYNTHETIC_BOUQUET_PNG = 'iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAPUlEQVR4nGN4f38HVRDDyDRIv8QVDQ0Cg6brGSKjIW3Q1FQtOMI0CFl2gAxCQ8PGIPxo1KBhaBDZaPAZBADkzY8/Y1rWMgAAAABJRU5ErkJggg==';

// Synthetic geometric JPEG drawn in the browser for photo/privacy checks; never a real photo or portrait.
function syntheticPortraitJpeg(): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#f3e7d3';
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#9b742b';
    ctx.fillRect(8, 8, 16, 16);
    ctx.fillStyle = '#2e7445';
    ctx.beginPath();
    ctx.arc(16, 16, 5, 0, Math.PI * 2);
    ctx.fill();
    const url = canvas.toDataURL('image/jpeg', 0.6);
    return url.startsWith('data:image/jpeg;base64,') ? url : null;
  } catch {
    return null;
  }
}

const store = new MemoryRecordStore();
const transport = new UnlinkedTransport();
const newId = () => crypto.randomUUID();
const deps: CatalogDeps = {
  store, newId, now: () => '2026-03-03T18:00:00Z', author: AUTHOR,
  engine: new SyncEngine(store, transport, { deviceId: 'fixture', deviceCode: 'D1' }, newId),
};
const browser = globalThis as typeof globalThis & Record<string, unknown>;

type ProfileStore = {
  groups: ClientProfileMembershipView117[];
  separations: ClientProfileKeptSeparation117[];
  receipts: ClientProfileReceiptSummary117[];
};
let profileStore: ProfileStore = { groups: [], separations: [], receipts: [] };
let profileJournal: ClientProfilesJournal117 | null = null;
let failNextProfileOp = false;
let profileTick = 0;
const profileNow = (): string => `2026-12-21T18:${String(++profileTick).padStart(2, '0')}:00Z`;

function cloneReceipt(receipt: ClientProfileReceiptSummary117): ClientProfileReceiptSummary117 {
  return JSON.parse(JSON.stringify(receipt)) as ClientProfileReceiptSummary117;
}

function cloneProjection(projection: ClientProfileProjectionResponse117): ClientProfileProjectionResponse117 {
  return JSON.parse(JSON.stringify(projection)) as ClientProfileProjectionResponse117;
}

async function readProfileClients() {
  const records = (await store.listRecords()).filter((record) => record.entity === 'client' && !record.deleted);
  return records
    .map((record, index) => ({
      id: record.id,
      revision: record.revision,
      createdSeq: record.seq || index + 1,
      name: typeof record.fields.name === 'string' ? record.fields.name : '',
      phone: typeof record.fields.phone === 'string' ? record.fields.phone : null,
      channel: typeof record.fields.channel === 'string' ? record.fields.channel : 'otro',
      notes: typeof record.fields.notes === 'string' ? record.fields.notes : null,
      fields: record.fields,
    }))
    .sort((left, right) => left.createdSeq - right.createdSeq || left.id.localeCompare(right.id));
}

async function buildProjection(): Promise<ClientProfileProjectionResponse117> {
  const clients = await readProfileClients();
  const byId = new Map(clients.map((client) => [client.id, client]));
  const activeGroups = profileStore.groups.filter((group) => group.active);
  const groupFor = (clientId: string) => activeGroups.find((group) => group.primaryId === clientId || group.memberIds.includes(clientId)) ?? null;
  const profiles = clients.map((client) => {
    const group = groupFor(client.id);
    const priorJoins = profileStore.receipts
      .filter((receipt) => receipt.action === 'join'
        && (receipt.primaryId === client.id || receipt.memberIds.includes(client.id)))
      .map((receipt) => ({
        opId: receipt.opId,
        groupId: receipt.groupId,
        primaryId: receipt.primaryId,
        memberIds: [...receipt.memberIds],
        at: receipt.at,
        by: receipt.by,
        reversed: receipt.reversal !== null,
      }));
    return {
      clientId: client.id,
      revision: client.revision,
      createdSeq: client.createdSeq,
      primaryId: group ? group.primaryId : client.id,
      sourceMemberIds: group ? [...group.memberIds] : [client.id],
      legacyAliasIds: [],
      activeMembership: group ? { ...group, memberIds: [...group.memberIds] } : null,
      priorJoins,
      separationReason: null,
      splitBlockedReason: null,
    };
  });
  const suggestions: ClientProfileSuggestion117[] = [];
  for (let left = 0; left < clients.length; left += 1) {
    for (let right = left + 1; right < clients.length; right += 1) {
      const first = clients[left]!;
      const second = clients[right]!;
      const phoneLeft = normalizePhone(first.phone ?? '');
      const phoneRight = normalizePhone(second.phone ?? '');
      if (phoneLeft === '' || phoneLeft !== phoneRight) continue;
      const firstGroup = groupFor(first.id);
      const secondGroup = groupFor(second.id);
      if (firstGroup && secondGroup && firstGroup.groupId === secondGroup.groupId) continue;
      const canonicalPrimary = first.createdSeq <= second.createdSeq ? first : second;
      const member = canonicalPrimary.id === first.id ? second : first;
      const primaryGroup = groupFor(canonicalPrimary.id);
      const memberGroup = groupFor(member.id);
      const pair = [first.id, second.id].sort() as [string, string];
      const separation = profileStore.separations.find((entry) => entry.active
        && entry.pair[0] === pair[0] && entry.pair[1] === pair[1]) ?? null;
      suggestions.push({
        suggestionId: `${pair[0]}__${pair[1]}`,
        pair,
        primaryId: canonicalPrimary.id,
        memberId: member.id,
        primaryRevision: canonicalPrimary.revision,
        memberRevision: member.revision,
        primaryGroupId: primaryGroup?.groupId ?? null,
        primaryGroupRevision: primaryGroup?.revision ?? 0,
        memberGroupId: memberGroup?.groupId ?? null,
        memberGroupRevision: memberGroup?.revision ?? 0,
        basis: 'phone',
        canJoin: separation === null,
        blockedReason: separation ? 'kept_separate' : null,
        keptSeparate: separation !== null,
        separation: separation ? {
          pair: [...separation.pair],
          pairKey: separation.pairKey,
          active: true,
          reason: separation.reason,
          updatedAt: separation.updatedAt,
          updatedBy: separation.updatedBy,
        } : null,
        separationReason: separation?.reason ?? null,
      });
    }
  }
  const baseSeq = clients.reduce((max, client) => Math.max(max, client.createdSeq), 0) + 1;
  void byId;
  return cloneProjection({
    workshop: WORKSHOP,
    epoch: EPOCH,
    baseSeq,
    writable: true,
    profiles,
    groups: profileStore.groups.map((group) => ({ ...group, memberIds: [...group.memberIds] })),
    suggestions,
    separations: profileStore.separations.map((separation) => ({ ...separation, pair: [...separation.pair] })),
    receipts: profileStore.receipts.map(cloneReceipt),
  });
}

function takeFailure(): void {
  if (!failNextProfileOp) return;
  failNextProfileOp = false;
  throw new Error('Sin conexión ficticia.');
}

function ensureClientPresent(clientId: string, clients: Awaited<ReturnType<typeof readProfileClients>>): void {
  if (!clients.some((client) => client.id === clientId)) {
    throw Object.assign(new Error('Ficha no encontrada.'), { reason: 'client_not_found' });
  }
}

const profilePortBase: ClientProfilesPort117 = {
  scope: () => ({ workshop: WORKSHOP, epoch: EPOCH }),
  clientProfileProjection: async () => await buildProjection(),
  join: async (request: ClientProfileJoinRequest117): Promise<ClientProfileResultResponse117> => {
    takeFailure();
    const existing = profileStore.receipts.find((receipt) => receipt.opId === request.opId && receipt.action === 'join');
    if (existing) return { status: 'duplicate', receipt: cloneReceipt(existing) };
    const clients = await readProfileClients();
    ensureClientPresent(request.primary.id, clients);
    ensureClientPresent(request.member.id, clients);
    const groupId = request.primary.groupId ?? request.member.groupId ?? request.opId;
    const groupRevision = request.primary.groupId !== null
      ? request.primary.groupRevision + 1
      : request.member.groupId !== null ? request.member.groupRevision + 1 : 1;
    const currentGroup = profileStore.groups.find((group) => group.groupId === groupId);
    const memberIds = [...new Set([
      ...(currentGroup?.memberIds ?? []),
      request.primary.id,
      request.member.id,
    ])].sort();
    const group: ClientProfileMembershipView117 = {
      groupId,
      revision: groupRevision,
      primaryId: request.primary.id,
      memberIds,
      active: true,
      separationReason: null,
    };
    profileStore.groups = [...profileStore.groups.filter((entry) => entry.groupId !== groupId), group];
    const receipt: ClientProfileReceiptSummary117 = {
      opId: request.opId,
      workshop: WORKSHOP,
      epoch: EPOCH,
      action: 'join',
      at: profileNow(),
      by: AUTHOR,
      groupId,
      groupRevision,
      primaryId: request.primary.id,
      memberIds,
      pair: null,
      separationReason: null,
      reversal: null,
      canUndo: true,
    };
    profileStore.receipts = [...profileStore.receipts, receipt];
    return { status: 'applied', receipt: cloneReceipt(receipt) };
  },
  keepSeparate: async (request: ClientProfileKeepSeparateRequest117): Promise<ClientProfileResultResponse117> => {
    takeFailure();
    const existing = profileStore.receipts.find((receipt) => receipt.opId === request.opId && receipt.action === 'keep_separate');
    if (existing) return { status: 'duplicate', receipt: cloneReceipt(existing) };
    const clients = await readProfileClients();
    ensureClientPresent(request.primary.id, clients);
    ensureClientPresent(request.member.id, clients);
    const pair = [request.primary.id, request.member.id].sort() as [string, string];
    const at = profileNow();
    const separation: ClientProfileKeptSeparation117 = {
      pair,
      pairKey: `${pair[0]}:${pair[1]}`,
      active: true,
      reason: 'kept_separate',
      updatedAt: at,
      updatedBy: AUTHOR,
    };
    profileStore.separations = [
      ...profileStore.separations.filter((entry) => entry.active
        && !(entry.pair[0] === pair[0] && entry.pair[1] === pair[1])),
      separation,
    ];
    const receipt: ClientProfileReceiptSummary117 = {
      opId: request.opId,
      workshop: WORKSHOP,
      epoch: EPOCH,
      action: 'keep_separate',
      at,
      by: AUTHOR,
      groupId: null,
      groupRevision: null,
      primaryId: request.primary.id,
      memberIds: [...new Set([request.primary.id, request.member.id])].sort(),
      pair,
      separationReason: 'kept_separate',
      reversal: null,
      canUndo: true,
    };
    profileStore.receipts = [...profileStore.receipts, receipt];
    return { status: 'applied', receipt: cloneReceipt(receipt) };
  },
  split: async (request: ClientProfileSplitRequest117): Promise<ClientProfileResultResponse117> => {
    takeFailure();
    const existing = profileStore.receipts.find((receipt) => receipt.opId === request.opId && receipt.action === 'split');
    if (existing) return { status: 'duplicate', receipt: cloneReceipt(existing) };
    const current = profileStore.groups.find((group) => group.groupId === request.groupId);
    const memberIds = request.members.map((member) => member.id).sort();
    const primaryId = current?.primaryId ?? memberIds[0] ?? '';
    const groupRevision = request.groupRevision + 1;
    const at = profileNow();
    profileStore.groups = profileStore.groups.map((group) => group.groupId === request.groupId
      ? { ...group, revision: groupRevision, primaryId, memberIds, active: false, separationReason: 'manual' }
      : group);
    const receipt: ClientProfileReceiptSummary117 = {
      opId: request.opId,
      workshop: WORKSHOP,
      epoch: EPOCH,
      action: 'split',
      at,
      by: AUTHOR,
      groupId: request.groupId,
      groupRevision,
      primaryId,
      memberIds,
      pair: null,
      separationReason: 'manual',
      reversal: null,
      canUndo: true,
    };
    profileStore.receipts = [...profileStore.receipts, receipt];
    return { status: 'applied', receipt: cloneReceipt(receipt) };
  },
  undo: async (request: ClientProfileUndoRequest117): Promise<ClientProfileResultResponse117> => {
    takeFailure();
    const target = profileStore.receipts.find((receipt) => receipt.opId === request.opId);
    if (!target) return { status: 'rejected' as never, receipt: null as never };
    const action = target.action === 'join' ? 'undo_join'
      : target.action === 'keep_separate' ? 'undo_keep_separate' : 'undo_split';
    if (target.reversal && target.reversal.opId !== request.undoOpId) {
      return { status: 'duplicate', receipt: cloneReceipt(target) };
    }
    if (!target.reversal) {
      target.reversal = { opId: request.undoOpId, action, at: profileNow(), by: AUTHOR };
      target.canUndo = false;
      if (target.action === 'join' && target.groupId) {
        profileStore.groups = profileStore.groups.map((group) => group.groupId === target.groupId
          ? { ...group, active: false, separationReason: 'reverted' }
          : group);
      } else if (target.action === 'keep_separate' && target.pair) {
        profileStore.separations = profileStore.separations.map((separation) => separation.active
          && separation.pair[0] === target.pair![0] && separation.pair[1] === target.pair![1]
          ? { ...separation, active: false }
          : separation);
      } else if (target.action === 'split' && target.groupId) {
        profileStore.groups = profileStore.groups.map((group) => group.groupId === target.groupId
          && group.primaryId === target.primaryId
          ? { ...group, active: true, separationReason: null }
          : group);
      }
      profileStore = { ...profileStore, receipts: profileStore.receipts.map((receipt) => receipt.opId === target.opId ? target : receipt) };
    }
    return { status: 'applied', receipt: cloneReceipt(target) };
  },
  readClientProfilesJournal: async () => profileJournal,
  writeClientProfilesJournal: async (journal) => { profileJournal = journal; },
};

async function seed() {
  const flags = new URL(location.href).searchParams;
  await store.applyPullPage([{
    entity: 'setting', id: SETTING_ID, revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false, fields: SEED_SETTINGS,
  }], {});
  const { id: materialId } = await saveMaterial(deps, null, {
    name: 'Peonía ficticia', kind: 'flor', recipeUnit: 'tallo', packagePriceCents: 45000, unitsPerPackage: 5,
    seasonPriceCents: null, applyFactor: true, synonyms: [], notes: '', active: true,
  });
  const photoKey = '0123456789abcdef0123456789abcdef';
  await store.setMeta({ ['img:' + photoKey]: 'image/png;' + SYNTHETIC_BOUQUET_PNG });
  await saveModel(deps, null, {
    name: 'Ramo de muestra', description: '', variants: [], active: true, photoKey,
    recipe: [{ materialId, measure: 'unidad', qty: '4', alternatives: [] }],
  });
  const catalog = await loadCatalog(store);
  const draft = openBouquetQuote(catalog.models[0]!, catalog.materials, catalog.factors, null, false, catalog.pricing.mode);
  const people = new Map<string, string>();
  const extra = flags.has('many') ? Array.from({ length: 23 }, (_, index) => `Zeta ${index + 1}`) : [];
  for (const name of ['Ada', 'Cora', 'Lía', 'Mara', 'Nora', 'Pa', 'Vera', ...extra]) {
    const lia = name === 'Lía';
    const channel = lia ? 'whatsapp' : name === 'Mara' ? 'otro' : name === 'Cora' ? 'instagram' : 'visita';
    const phone = lia ? '+525550000001' : name === 'Mara' ? '+528715550002' : '';
    const portrait = lia ? syntheticPortraitJpeg() : null;
    const client = await saveClient(deps, null, {
      name: name + ' Ficticia', phone, channel, notes: lia ? 'Prefiere peonías blancas' : '',
      ...(portrait !== null ? { portrait117: portrait } : {}),
    } as never);
    if (client.status !== 'saved') throw new Error('No se creó la ficha ficticia.');
    people.set(name, client.id);
  }
  const legacy = await saveClient(deps, null, {
    name: 'Plataforma Ficticia', phone: '', channel: 'plataforma', notes: 'Ficha heredada',
  });
  if (legacy.status !== 'saved') throw new Error('No se creó la ficha heredada.');
  const duplicateOne = await saveClient(deps, null, {
    name: 'Duplicada Uno Ficticia', phone: '+525550000077', channel: 'whatsapp', notes: 'Nota de la primera ficha',
  });
  if (duplicateOne.status !== 'saved') throw new Error('No se creó la duplicada uno.');
  const duplicateTwoId = newId();
  // Existing duplicate rows may predate the duplicate guard: seed the second one as an already stored legacy row.
  await store.applyPullPage([{
    entity: 'client', id: duplicateTwoId, revision: 1, seq: 0, lastOpId: null, updatedBy: AUTHOR, deleted: false,
    fields: {
      name: 'Duplicada Dos Ficticia', phone: normalizePhone('+525550000077'), channel: 'whatsapp',
      notes: 'Nota de la segunda ficha', createdAt: deps.now(), createdBy: AUTHOR,
    },
  }], {});
  const duplicateTwo = { id: duplicateTwoId };
  const elena = await saveClient(deps, null, {
    name: 'Elena Ficticia', phone: '+525550000008', channel: 'whatsapp', notes: 'Clienta ficticia del Club',
  });
  if (elena.status !== 'saved') throw new Error('No se creó la ficha del Club.');
  const liaId = people.get('Lía')!;
  const adaId = people.get('Ada')!;
  const coraId = people.get('Cora')!;
  const elenaId = elena.id;
  const dated = (day: string): CatalogDeps => ({ ...deps, now: () => '2026-' + day + 'T18:00:00Z' });
  async function sent(clientId: string, title: string, day: string) {
    const at = dated(day);
    const quote = await saveDraft(at, editDraft(draft, { clientId, title }));
    return transitionQuote(at, quote.id, 'enviada');
  }
  if (flags.has('long-name')) {
    const client = await saveClient(deps, null, {
      name: 'Clienta Ficticia de Nombre Muy Largo', phone: '', channel: 'visita', notes: '',
    });
    if (client.status !== 'saved') throw new Error('No se creó la ficha de nombre largo.');
    await sent(client.id, 'Ramo ficticio de rosas blancas para un aniversario de muestra', '11-29');
    await sent(client.id, 'Ramo azul de muestra', '11-28');
  }
  const orders: OrderRecord[] = [];
  const payments: Payment[] = [];
  function addOrder(clientId: string, quoteId: string | null, description: string, day: string, opts: {
    id?: string; state?: OrderRecord['state']; totalCents?: number; itemsCents?: number; paidCents?: number;
    deliveryDate?: string; createdAt?: string; fields?: Fields; folio?: string;
  } = {}): OrderRecord {
    const id = opts.id ?? newId();
    const totalCents = opts.totalCents ?? 93600;
    const itemsCents = opts.itemsCents ?? totalCents;
    const createdAt = opts.createdAt ?? dated(day).now();
    const record: OrderRecord = {
      id, folio: opts.folio ?? 'D1-' + String(orders.length + 1).padStart(4, '0'), quoteId: quoteId ?? newId(),
      clientId, modelId: null, origin: 'propio', description, itemsCents, shippingCents: 0, totalCents,
      state: opts.state ?? 'entregado', stateHistory: [], modality: 'recoleccion',
      deliveryDate: opts.deliveryDate ?? '2026-' + day, shiftId: null, deliveryTime: null,
      createdAt, createdBy: deps.author, pending: false, practice: false, lines: draft.lines,
      fields: opts.fields ?? {}, folioReview: false,
    };
    orders.push(record);
    const paid = opts.paidCents ?? (record.state === 'entregado' ? totalCents : 0);
    if (paid > 0) {
      payments.push({
        id: newId(), orderId: id, amountCents: paid, method: 'efectivo', effectiveDate: record.deliveryDate,
        createdAt, createdBy: deps.author, note: null, reverses: null,
      });
    }
    return record;
  }
  const activity = [
    ['Peonías de papel', '11-30', true], ['Tulipanes de muestra', '11-02', false],
    ['Ramo de papel', '10-18', true], ['Dalias de muestra', '09-27', true],
    ['Ramo del patio', '08-19', true], ['Ramo de la ventana', '07-05', false],
    ['Peonías del jardín', '06-20', true], ['Peonías de colores', '05-10', false],
  ] as const;
  const count = Number(flags.get('history') ?? 9);
  for (const [title, day, converted] of activity.slice(0, count)) {
    const quote = await sent(liaId, title, day);
    if (converted) addOrder(liaId, quote.id, title, day, { createdAt: dated(day).now() });
  }
  if (count >= 9) addOrder(liaId, null, 'Tulipanes de papel', '04-11', { createdAt: dated('04-11').now() });
  if (count >= 10) addOrder(liaId, null, 'Gerberas de papel', '04-10', { createdAt: dated('04-10').now() });
  for (const [name, deliveries, quotes] of [['Ada', 3, 0], ['Cora', 1, 0], ['Mara', 5, 0], ['Nora', 0, 1], ['Pa', 0, 2]] as const) {
    const clientId = people.get(name)!;
    for (let i = 0; i < deliveries; i++) addOrder(clientId, null, 'Ramo ficticio', '11-19', { createdAt: dated('11-19').now() });
    for (let i = 0; i < quotes; i++) await sent(clientId, 'Ramo ficticio', '11-20');
  }
  // Active orders for the grouped directory: Cora (nearest) and Ada (later), with a genuine balance.
  addOrder(coraId, null, 'Ramo en curso de Cora', '11-20', {
    state: 'confirmado', totalCents: 93600, itemsCents: 93600, paidCents: 0,
    deliveryDate: '2026-12-22', createdAt: dated('11-20').now(),
  });
  addOrder(adaId, null, 'Ramo en curso de Ada', '11-20', {
    state: 'en_produccion', totalCents: 93600, itemsCents: 93600, paidCents: 40000,
    deliveryDate: '2026-12-23', createdAt: dated('11-20').now(),
  });
  // Club Florece: Elena has eight delivered and fully paid orders in the window.
  for (let index = 1; index <= 8; index += 1) {
    addOrder(elenaId, null, `Ramo Club ${index}`, '10-10', {
      totalCents: 68000, itemsCents: 68000, paidCents: 68000,
      deliveryDate: `2026-10-${String(9 + index).padStart(2, '0')}`,
      createdAt: `2026-10-${String(9 + index).padStart(2, '0')}T18:00:00Z`,
    });
  }
  const reading = flags.get('read');
  const unreadable: RemoteRecord[] = reading === 'known' || reading === 'unknown' ? [{
    entity: 'order', id: 'pedido-ilegible', revision: 1, seq: 1, lastOpId: null, updatedBy: null, deleted: false,
    fields: { clientId: reading === 'known' ? people.get('Vera')! : null, state: 'invalid' },
  }] : [];
  const records = await store.listRecords();
  if (reading === 'references' || reading === 'lines') {
    const stored = records.find((record) => record.entity === 'quote')!;
    const fields: Fields = { ...stored.fields, clientId: reading === 'references' ? people.get('Vera')! : null };
    delete fields[reading];
    records.push({ ...stored, id: 'cotizacion-parcial', fields });
  }
  const quoteData = readQuotes(records);
  const order = orders[0]!;
  const quote = quoteData.quotes.find((item) => item.clientId === liaId)!;
  browser.clientFixtureAmounts = {
    total: quote.finalPriceCents, balance: Number(paymentSummary(order.totalCents, [payments[0]!]).balance),
    reference: order.folio, situation: quote.status,
  };
  const orderData = { ...readOrders(unreadable), orders, payments };
  return {
    catalog, quoteData, orderData, liaId,
    elenaId, adaId, coraId,
    duplicateOneId: duplicateOne.id, duplicateTwoId: duplicateTwo.id, legacyId: legacy.id,
  };
}

let initial: ReturnType<typeof seed> | null = null;
let beforeChange: (() => Promise<boolean>) | null = null;

browser.holdNextClientChange = (save: boolean) => {
  const wait = new Promise<void>((release) => { browser.releaseClientChange = release; });
  browser.clientChangeStarted = false;
  beforeChange = async () => {
    browser.clientChangeStarted = true;
    await wait;
    return save;
  };
};
browser.clientAppearsOnWrite = (name: string) => {
  const id = newId();
  beforeChange = async () => {
    await store.applyPullPage([{ entity: 'client', id, revision: 1, seq: 100, lastOpId: null, updatedBy: null, deleted: false,
      fields: { name, phone: null, notes: null, channel: 'visita', createdAt: deps.now(), createdBy: AUTHOR } }], {});
    return true;
  };
  return id;
};
browser.clientOperations = async () => (await store.listPending()).map(({ op }) => op).filter(({ entity }) => entity === 'client');
browser.failNextProfileOp = () => { failNextProfileOp = true; };
browser.profileProjection = async () => await buildProjection();
browser.profileJournal = () => profileJournal;
browser.resetProfileFixture = () => {
  profileStore = { groups: [], separations: [], receipts: [] };
  profileJournal = null;
  failNextProfileOp = false;
};

export function ClientRelationshipsFixture({ Gate: _Gate }: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts(fontSources);
  const [data, setData] = useState<Awaited<ReturnType<typeof seed>> | null>(null);
  const [message, setMessage] = useState('');
  const [phase, setPhase] = useState('lista');
  const [dataScope, setDataScope] = useState('taller-ficticio-A');
  // Stable per data scope: a write updates `data` but must keep the mounted Clientes screen alive.
  const session = useMemo(() => ({
    store, engine: deps.engine, images: transport, linkedCode: 'D1', author: AUTHOR,
    dataScope, hasCredential: () => true,
  }), [dataScope]);
  useEffect(() => { void (initial ??= seed()).then(setData); }, []);
  if (!fonts || !data) return null;
  browser.quoteState = async () => (await loadQuotes(store)).quotes.map(({ id, status, clientId }) => ({ id, status, clientId }));
  browser.clientState = async () => (await loadQuotes(store)).clients;
  browser.liaId = data.liaId;
  browser.lockFixture = (next = 'bloqueada') => setPhase(next);
  // As `adopt` does when the server revokes this phone: another identity and no data, published together.
  browser.disconnectFixture = () => {
    setDataScope('taller-ficticio-B');
    setData((current) => current && { ...current, quoteData: readQuotes([]), orderData: { ...current.orderData, orders: [], payments: [] } });
  };
  browser.clientFromOtherPhone = async (field: 'name' | 'notes' | 'channel', value: string) => {
    const record = (await store.getRecord('client', data.liaId))!;
    await store.applyPullPage([{ ...record, revision: record.revision + 1, seq: record.seq + 1,
      fields: { ...record.fields, [field]: value } }], {});
    const quoteData = await loadQuotes(store);
    setData((current) => current && { ...current, quoteData });
  };
  const api = {
    ...data, phase, welcomeReady: true, welcomeOpen: false, requestUnlock: async () => setPhase('lista'),
    session, account: ACCOUNT,
    accountPending: 0, message, setMessage, pending: 0, ordersEnabled: true, maxSecurity: false,
    preferences: { vibration: false, reminders: false, motion: 'reducido' },
    failed: [], conflicts: [], recovered: [], remindersAvailable: false, people: [], accountNote: '',
    clientProfiles: profilePortBase,
    reread: async () => true,
    sync: async () => {},
    change: async (action: (deps: CatalogDeps) => Promise<unknown>) => {
      try {
        const gate = beforeChange;
        beforeChange = null;
        if (gate && !(await gate())) return null;
        const result = await action(deps);
        const [quoteData, records] = await Promise.all([loadQuotes(store), store.listRecords()]);
        const stored = readOrders(records);
        setData((current) => {
          if (!current) return current;
          const baseOrders = current.orderData.orders;
          const storedOrders = new Map(stored.orders.map((order) => [order.id, order]));
          const basePayments = current.orderData.payments;
          const storedPayments = new Map(stored.payments.map((payment) => [payment.id, payment]));
          return {
            ...current,
            quoteData,
            orderData: {
              ...current.orderData, ...stored,
              orders: [
                ...baseOrders.map((order) => storedOrders.get(order.id) ?? order),
                ...stored.orders.filter((order) => !baseOrders.some((entry) => entry.id === order.id)),
              ],
              payments: [
                ...basePayments.map((payment) => storedPayments.get(payment.id) ?? payment),
                ...stored.payments.filter((payment) => !basePayments.some((entry) => entry.id === payment.id)),
              ],
            },
          };
        });
        return result;
      } catch (error) {
        setMessage(String(error));
        return null;
      }
    },
  } as unknown as SessionApi;
  return <SafeAreaProvider><ConnectedQuote117 api={api} workshop={WORKSHOP} /></SafeAreaProvider>;
}
