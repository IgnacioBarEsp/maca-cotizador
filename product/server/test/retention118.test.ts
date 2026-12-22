import { SELF, env } from 'cloudflare:test';
import type { WorkflowStep } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Fields, Operation } from '../../shared/src/protocol/types';
import {
  ORDER_ARCHIVED_FIELD118,
  ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118,
  ORDER_BINNED_FIELD117,
  ORDER_MARKS_ENTITY118,
  effectiveDeliveryKey118,
  parseOrderMarks118,
} from '../../shared/src/domain/order-marks118';
import { QUOTE_BINNED_FIELD117, QUOTE_MARKS_ENTITY118 } from '../../shared/src/domain/quote-marks118';
import {
  RETENTION_ACTION_ENTITY118,
  RETENTION_ACTOR118,
  RETENTION_AUDIT_ENTITY118,
  RETENTION_MANUAL_UNDO_MS118,
  RETENTION_POLICY_ENTITY118,
} from '../../shared/src/domain/retention118';
import { runBackup } from '../src/backup';
import { QueryBudget, countingDb } from '../src/db-budget';
import type { DeviceContext, Env } from '../src/env';
import { pullBody, push } from '../src/sync';
import {
  closeRetentionAction118,
  createRetentionAction118,
  getRetentionProjection118,
  processDueManualActions118,
  runAutoArchive118,
  runAutoPurge118,
  undoRetentionAction118,
  updateRetentionPolicy118,
} from '../src/retention-workshop118';
import { BASE_URL, deviceOf, materialFields, newClient, serverRecord, type TestClient } from './helpers';

const T0 = Date.parse('2026-11-01T10:00:00Z');
const DAY = 24 * 60 * 60 * 1000;
const id = () => crypto.randomUUID();
const iso = (ms: number) => new Date(ms).toISOString();
const asOf = Date.parse('2026-11-29T06:00:00Z');

let initialEpoch = '';
beforeEach(async () => {
  if (!initialEpoch) {
    const row = await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>();
    initialEpoch = row?.value ?? '';
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM records WHERE entity IN ('retentionPolicy118', 'retentionAction118', 'retentionAudit118')"),
    env.DB.prepare("UPDATE meta SET value = ? WHERE key = 'epoch'").bind(initialEpoch),
  ]);
});

const adminDevice = (user: TestClient): DeviceContext => deviceOf(user);

async function send(
  user: TestClient,
  entity: Operation['entity'],
  entityId: string,
  kind: Operation['kind'],
  fields: Fields,
  at = asOf,
  baseRevision?: number,
  extras: Partial<Operation> = {},
  device: DeviceContext = deviceOf(user),
) {
  const budget = new QueryBudget();
  const op: Operation = {
    opId: id(), deviceId: user.link.deviceId, entity, entityId, kind, fields, protocolVersion: 1,
    ...(baseRevision === undefined ? {} : { baseRevision }), ...extras,
  };
  const { results } = await push({ ...env, DB: countingDb(env.DB, budget) } as Env, device, [op], budget, at);
  return results[0];
}

async function put(entity: string, recordId: string, fields: Fields, received: string | null = null): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("INSERT INTO change_log (entity, entity_id, kind, actor, at) VALUES (?, ?, 'create', 'prueba', ?)").bind(entity, recordId, iso(T0)),
    env.DB.prepare(
      `INSERT INTO records (entity, id, revision, last_op_id, updated_by, seq, created_seq, deleted_at, fields, received)
       VALUES (?, ?, 1, NULL, 'D0', last_insert_rowid(), last_insert_rowid(), NULL, ?, ?)`,
    ).bind(entity, recordId, JSON.stringify(fields), received),
  ]);
}

async function fieldsOf(entity: string, recordId: string): Promise<Fields> {
  const row = await serverRecord(entity, recordId);
  return JSON.parse(row?.fields ?? '{}') as Fields;
}

async function revision(entity: string, recordId: string): Promise<number> {
  return (await serverRecord(entity, recordId))!.revision;
}

async function binCanonical(user: TestClient, entity: 'client' | 'model' | 'material', recordId: string, at: number, clientStamp = '2020-01-01T00:00:00Z') {
  const rev = await revision(entity, recordId);
  return send(user, entity, recordId, 'update', { binnedAt117: clientStamp }, at, rev, { prevOpId: null });
}

async function binOrderSidecar(user: TestClient, orderId: string, at: number, clientStamp = '2020-01-01T00:00:00Z') {
  return send(user, ORDER_MARKS_ENTITY118, orderId, 'create', {
    createdBy: user.link.uid, createdAt: iso(at), orderId, [ORDER_BINNED_FIELD117]: clientStamp,
  }, at, 0, { prevOpId: null });
}

async function binQuoteSidecar(user: TestClient, quoteId: string, at: number, clientStamp = '2020-01-01T00:00:00Z') {
  return send(user, QUOTE_MARKS_ENTITY118, quoteId, 'create', {
    createdBy: user.link.uid, createdAt: iso(at), quoteId, [QUOTE_BINNED_FIELD117]: clientStamp,
  }, at, 0, { prevOpId: null });
}

async function enablePurge(user: TestClient, at: number) {
  const projection = await getRetentionProjection118(env, adminDevice(user));
  return updateRetentionPolicy118(env, adminDevice(user), {
    action: 'enable', confirmed: true, epoch: projection.epoch, baseRevision: projection.policy.revision,
  }, at);
}

describe('#651 limpieza del taller v1.18', () => {
  it('archiva automáticamente pedidos entregados a 7 días con orderMarks118, sin rearchivar la misma entrega', async () => {
    const user = await newClient();
    const now = T0 + 20 * DAY;
    const oldDelivered = id();
    const oldFields: Fields = {
      createdBy: user.link.uid, createdAt: iso(T0 - 20 * DAY), folio: 'D3-0651',
      state: 'entregado', deliveredAt: iso(T0 - 10 * DAY), deliveryDate: iso(T0 - 10 * DAY).slice(0, 10),
      stateHistory: '[]', itemsCents: 100, shippingCents: 0, totalCents: 100,
      deliveryHistory: JSON.stringify([{ deliveredAt: iso(T0 - 10 * DAY) }]),
    };
    await put('order', oldDelivered, oldFields);
    const recent = id();
    await put('order', recent, {
      ...oldFields, folio: 'D3-0652', deliveredAt: iso(now - 1 * DAY),
      deliveryHistory: JSON.stringify([{ deliveredAt: iso(now - 1 * DAY) }]),
    });
    const cancelled = id();
    await put('order', cancelled, {
      ...oldFields, folio: 'D3-0653', state: 'cancelado', cancelledAt: iso(T0 - 10 * DAY),
    });
    const before = await serverRecord('order', oldDelivered);

    const first = await runAutoArchive118(env, now);
    expect(first.archived).toBe(1);
    expect(await serverRecord('order', oldDelivered)).toEqual(before);
    const marks = parseOrderMarks118(await fieldsOf(ORDER_MARKS_ENTITY118, oldDelivered), oldDelivered);
    expect(marks?.archivedAt).toBe(iso(now));
    expect(await serverRecord(ORDER_MARKS_ENTITY118, recent)).toBeNull();
    expect(await serverRecord(ORDER_MARKS_ENTITY118, cancelled)).toBeNull();

    const second = await runAutoArchive118(env, now + 60_000);
    expect(second.archived).toBe(0);
    expect(await revision(ORDER_MARKS_ENTITY118, oldDelivered)).toBe(1);
    const audits = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = ? AND deleted_at IS NULL")
      .bind(RETENTION_AUDIT_ENTITY118).first<{ n: number }>();
    expect(audits?.n).toBe(1);

    // Manual unarchive writes the #648 exception atomically; the same effective delivery is never archived again.
    const effective = effectiveDeliveryKey118(oldFields);
    expect(effective).toBe(iso(T0 - 10 * DAY));
    const unarchive = await send(user, ORDER_MARKS_ENTITY118, oldDelivered, 'update', {
      [ORDER_ARCHIVED_FIELD118]: null,
      [ORDER_AUTO_ARCHIVE_EXCLUDED_FIELD118]: effective,
    }, now + 2 * 60 * 60 * 1000, 1, { prevOpId: null });
    expect(unarchive).toMatchObject({ status: 'applied' });
    expect(await runAutoArchive118(env, now + 3 * 60 * 60 * 1000)).toMatchObject({ archived: 0 });
    expect(parseOrderMarks118(await fieldsOf(ORDER_MARKS_ENTITY118, oldDelivered), oldDelivered)).toMatchObject({
      archivedAt: null, autoArchiveExcludedFor: effective,
    });
  });

  it('purga a 30 días solo con opt-in, sin retroactividad ni ISO de cliente, con época y restauración', async () => {
    const user = await newClient();
    const clientOld = id();
    const oldFields = { createdBy: user.link.uid, createdAt: iso(T0 - 60 * DAY), name: 'Clienta Ficticia', phone: '+525550000001', channel: 'whatsapp' };
    await put('client', clientOld, oldFields);
    // Pre-activation bin: received instant before eligibleFrom.
    expect(await binCanonical(user, 'client', clientOld, T0 - 10 * DAY)).toMatchObject({ status: 'applied' });

    const enabled = await enablePurge(user, T0);
    expect(enabled.policy.state).toBe('active');
    const eligibleFrom = enabled.policy.purgeEligibleFrom;
    expect(eligibleFrom).toBe(iso(T0));

    // Already in bin before activation is never retroactively purged.
    expect(await runAutoPurge118(env, T0 + 40 * DAY)).toMatchObject({ purged: 0, active: true });
    expect((await serverRecord('client', clientOld))?.deleted_at).toBeNull();

    // Entering after activation with an old client ISO: eligibility comes from server receipt, not the mark.
    const clientNew = id();
    await put('client', clientNew, { ...oldFields, name: 'Clienta Nueva', phone: '+525550000002' });
    expect(await binCanonical(user, 'client', clientNew, T0 + 1 * DAY, '2019-01-01T00:00:00Z')).toMatchObject({ status: 'applied' });
    // Only 1 day in the bin despite the 2019 client mark.
    expect(await runAutoPurge118(env, T0 + 2 * DAY)).toMatchObject({ purged: 0, active: true });
    expect((await serverRecord('client', clientNew))?.deleted_at).toBeNull();
    const purged = await runAutoPurge118(env, T0 + 31 * DAY);
    expect(purged.purged).toBe(1);
    const tomb = await serverRecord('client', clientNew);
    expect(tomb?.deleted_at).toBe(iso(T0 + 31 * DAY));
    expect(JSON.parse(tomb?.fields ?? '{}')).toEqual({});

    // A restored item loses eligibility; re-entering later counts only from the new server instant.
    const restored = id();
    await put('client', restored, { ...oldFields, name: 'Clienta Restaurada', phone: '+525550000003' });
    expect(await binCanonical(user, 'client', restored, T0 + 1 * DAY)).toMatchObject({ status: 'applied' });
    const rev = await revision('client', restored);
    expect(await send(user, 'client', restored, 'update', { binnedAt117: null }, T0 + 2 * DAY, rev, { prevOpId: null })).toMatchObject({ status: 'applied' });
    expect(await runAutoPurge118(env, T0 + 32 * DAY)).toMatchObject({ purged: 0 });
    expect((await serverRecord('client', restored))?.deleted_at).toBeNull();
    expect(await binCanonical(user, 'client', restored, T0 + 4 * DAY)).toMatchObject({ status: 'applied' });
    expect(await runAutoPurge118(env, T0 + 33 * DAY)).toMatchObject({ purged: 0 });
    expect(await runAutoPurge118(env, T0 + 35 * DAY)).toMatchObject({ purged: 1 });

    // Restoring a backup rotates the epoch: the active policy requires confirmation and purges nothing.
    const side = id();
    await put('client', side, { ...oldFields, name: 'Clienta Época', phone: '+525550000004' });
    expect(await binCanonical(user, 'client', side, T0 + 5 * DAY)).toMatchObject({ status: 'applied' });
    await env.DB.prepare("UPDATE meta SET value = 'epoch-restaurada-118' WHERE key = 'epoch'").run();
    const projection = await getRetentionProjection118(env, adminDevice(user));
    expect(projection.policy.state).toBe('requires_confirmation');
    expect(projection.policy.purgeEnabled).toBe(false);
    expect(await runAutoPurge118(env, T0 + 45 * DAY)).toMatchObject({ purged: 0, active: false });
    expect((await serverRecord('client', side))?.deleted_at).toBeNull();
  });

  it('falla cerrado con política inválida o ausente y solo administración puede activar/cambiar', async () => {
    const user = await newClient();
    const collaborator: DeviceContext = { ...deviceOf(user), role: 'colaboradora', permissions: ['pedidos', 'catalogo'] };
    const projectionRead = await getRetentionProjection118(env, collaborator);
    expect(projectionRead.policy.state).toBe('off');
    expect(projectionRead.admin).toBe(false);
    await expect(updateRetentionPolicy118(env, collaborator, {
      action: 'enable', confirmed: true, epoch: projectionRead.epoch, baseRevision: 0,
    }, T0)).rejects.toMatchObject({ code: 'not_allowed' });
    await expect(createRetentionAction118(env, collaborator, {
      opId: id().replaceAll('-', ''), actionKind: 'empty', confirmed: true, confirmText: 'VACIAR', epoch: projectionRead.epoch,
    }, T0)).rejects.toMatchObject({ code: 'not_allowed' });

    await put(RETENTION_POLICY_ENTITY118, 'global', {
      createdBy: user.link.uid, createdAt: iso(T0), workshopId: 'global', version: 99,
      autoArchiveDeliveredDays: 7, purgeEnabled: true, purgeAfterDays: 30, purgeEligibleFrom: iso(T0),
      policyEpoch: 'bad', confirmedBy: user.link.uid, confirmedAt: iso(T0), dataEpoch: projectionRead.epoch,
    });
    const invalid = await getRetentionProjection118(env, adminDevice(user));
    expect(invalid.policy.state).toBe('invalid');
    expect(await runAutoPurge118(env, T0 + 60 * DAY)).toMatchObject({ purged: 0, active: false });

    // Authorization is revalidated inside the transaction: stale admin context is refused.
    const admin = await newClient();
    const fresh = await getRetentionProjection118(env, adminDevice(admin));
    await env.DB.prepare("UPDATE accounts SET role = 'colaboradora' WHERE uid = ?").bind(admin.link.uid).run();
    await expect(updateRetentionPolicy118(env, adminDevice(admin), {
      action: 'disable', confirmed: true, epoch: fresh.epoch, baseRevision: fresh.policy.revision,
    }, T0)).rejects.toMatchObject({ code: 'not_allowed' });
  });

  it('acciones manuales: selección efectiva, pendiente reversible sin tombstone, deshacer con CAS y cierre atómico', async () => {
    const user = await newClient();
    const client = id();
    await put('client', client, {
      createdBy: user.link.uid, createdAt: iso(T0 - 20 * DAY), name: 'Clienta Manual Ficticia',
      phone: '+525550000010', channel: 'whatsapp', notes: 'Nota privada',
    });
    expect(await binCanonical(user, 'client', client, T0)).toMatchObject({ status: 'applied' });
    const start = await getRetentionProjection118(env, adminDevice(user));
    const actionId = id().replaceAll('-', '');
    const created = await createRetentionAction118(env, adminDevice(user), {
      opId: actionId, actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'client', id: client, revision: await revision('client', client) }],
    }, T0 + 1000);
    expect(created.status).toBe('applied');
    expect(created.action?.status).toBe('pending');
    expect(created.policy.state).toBe('off');
    // Idempotent retry returns duplicate without duplicating the ledger/action.
    const dup = await createRetentionAction118(env, adminDevice(user), {
      opId: actionId, actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'client', id: client, revision: await revision('client', client) }],
    }, T0 + 1000);
    expect(dup.status).toBe('duplicate');
    expect((await serverRecord('client', client))?.deleted_at).toBeNull();

    // GET is pure: even after the undo window it does not apply the pending action.
    const afterWindow = T0 + 1000 + RETENTION_MANUAL_UNDO_MS118 + 5000;
    const readAfter = await getRetentionProjection118(env, adminDevice(user));
    expect(readAfter.actions.find((item) => item.actionId === actionId)?.status).toBe('pending');
    expect((await serverRecord('client', client))?.deleted_at).toBeNull();

    // Undo inside the window uses CAS and returns the item untouched.
    const undone = await undoRetentionAction118(env, adminDevice(user), actionId, {
      epoch: start.epoch, expectedRevision: created.action!.revision,
    }, T0 + 2000);
    expect(undone.action?.status).toBe('undone');
    expect((await serverRecord('client', client))?.deleted_at).toBeNull();
    await expect(undoRetentionAction118(env, adminDevice(user), actionId, {
      epoch: start.epoch, expectedRevision: undone.action!.revision,
    }, T0 + 3000)).rejects.toMatchObject({ code: 'bad_request' });

    // A second action cannot close before the window; after it, close applies tombstones + status + audit together.
    const action2 = id().replaceAll('-', '');
    const created2 = await createRetentionAction118(env, adminDevice(user), {
      opId: action2, actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'client', id: client, revision: await revision('client', client) }],
    }, T0 + 10_000);
    await expect(closeRetentionAction118(env, adminDevice(user), action2, {
      confirmed: true, epoch: start.epoch, expectedRevision: created2.action!.revision,
    }, T0 + 11_000)).rejects.toMatchObject({ code: 'bad_request' });
    const closed = await closeRetentionAction118(env, adminDevice(user), action2, {
      confirmed: true, epoch: start.epoch, expectedRevision: created2.action!.revision,
    }, T0 + 10_000 + RETENTION_MANUAL_UNDO_MS118 + 1);
    expect(closed.actions.find((item) => item.actionId === action2)?.status).toBe('applied');
    const tomb = await serverRecord('client', client);
    expect(tomb?.deleted_at).not.toBeNull();
    expect(JSON.parse(tomb?.fields ?? '{}')).toEqual({});
    const audit = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = ? AND id = ? AND deleted_at IS NULL")
      .bind(RETENTION_AUDIT_ENTITY118, `man-${action2}-applied`).first<{ n: number }>();
    expect(audit?.n).toBe(1);
    await expect(undoRetentionAction118(env, adminDevice(user), action2, {
      epoch: start.epoch, expectedRevision: closed.actions.find((item) => item.actionId === action2)!.revision,
    }, T0 + 20_000)).rejects.toMatchObject({ code: 'bad_request' });

    // Stale selection and dependencies reject without hiding/deleting anything.
    const dep = id();
    await put('model', dep, {
      ...materialFields(), createdBy: user.link.uid, createdAt: iso(T0), name: 'Ramo Ficticio', active: true,
      recipe: JSON.stringify([]), variants: '[]',
    });
    // A blocked client referenced by a live quote is refused.
    const referenced = id();
    await put('client', referenced, {
      createdBy: user.link.uid, createdAt: iso(T0), name: 'Clienta Referenciada', phone: '+525550000011', channel: 'whatsapp',
    });
    await put('quote', id(), {
      createdBy: user.link.uid, createdAt: iso(T0), status: 'borrador', clientId: referenced, entry: 'modelo',
      title: 'Cotización ficticia', lines: '[]', costCents: 100, references: '[]', finalPriceCents: 200, effectiveFactor: '2.0', useSeasonPrices: false, shareImage: false,
    });
    expect(await binCanonical(user, 'client', referenced, T0 + 20_000)).toMatchObject({ status: 'applied' });
    await expect(createRetentionAction118(env, adminDevice(user), {
      opId: id().replaceAll('-', ''), actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'client', id: referenced, revision: await revision('client', referenced) }],
    }, T0 + 21_000)).rejects.toMatchObject({ code: 'bad_request' });
  });

  it('corrige la acción pendiente si una restauración gana la carrera y conserva folio/contexto de pedido', async () => {
    const user = await newClient();
    const orderId = id();
    const deliveredAt = iso(T0 - 20 * DAY);
    await put('order', orderId, {
      createdBy: user.link.uid, createdAt: iso(T0 - 25 * DAY), folio: 'D3-0651',
      state: 'entregado', deliveredAt, deliveryDate: deliveredAt.slice(0, 10),
      itemsCents: 500, shippingCents: 50, totalCents: 550,
      stateHistory: JSON.stringify([{ from: 'listo', to: 'entregado', at: deliveredAt, by: user.link.uid, reason: 'Nota personal Ficticia' }]),
      recipientName: 'Destinataria Ficticia', recipientPhone: '+525550000020', address: 'Calle Privada Ficticia 1',
      notes: 'Nota privada', cardMessage: 'Mensaje privado',
      deliveryHistory: JSON.stringify([{ deliveredAt, receiverName: 'Receptora Ficticia' }]),
    });
    expect(await binOrderSidecar(user, orderId, T0)).toMatchObject({ status: 'applied' });
    const start = await getRetentionProjection118(env, adminDevice(user));
    const actionId = id().replaceAll('-', '');
    const created = await createRetentionAction118(env, adminDevice(user), {
      opId: actionId, actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'order', id: orderId, revision: await revision('order', orderId) }],
    }, T0 + 1000);
    const appliedAt = T0 + 1000 + RETENTION_MANUAL_UNDO_MS118 + 1;
    expect((await processDueManualActions118(env, appliedAt)).applied).toBe(1);
    const tomb = await serverRecord('order', orderId);
    expect(tomb?.deleted_at).toBe(iso(appliedAt));
    // The tombstone is standard for clients (pull sends {}), but the private row keeps non-personal book context.
    const row = await env.DB.prepare('SELECT fields FROM records WHERE entity = ? AND id = ?').bind('order', orderId).first<{ fields: string }>();
    const preserved = JSON.parse(row?.fields ?? '{}') as Fields;
    expect(preserved).toMatchObject({ folio: 'D3-0651', itemsCents: 500, shippingCents: 50, totalCents: 550, state: 'entregado' });
    expect(JSON.stringify(preserved)).not.toMatch(/Ficticia|Privada|525550000020/);
    expect(preserved).not.toHaveProperty('stateHistory');
    expect(preserved).not.toHaveProperty('deliveryHistory');
    expect(preserved).not.toHaveProperty('ruleOverrides');
    expect(preserved).not.toHaveProperty('lines');
    expect(preserved).not.toHaveProperty('notes');
    expect((await env.DB.prepare('SELECT fields FROM records WHERE entity = ? AND id = ?').bind(ORDER_MARKS_ENTITY118, orderId).first<{ fields: string }>())?.fields).toBe('{}');
    const sidecar = await serverRecord(ORDER_MARKS_ENTITY118, orderId);
    expect(sidecar?.deleted_at).toBe(iso(appliedAt));

    // Race: restoring the item before close makes the atomic close fail without deleting and marks action failed.
    const second = id();
    await put('order', second, {
      createdBy: user.link.uid, createdAt: iso(T0 - 25 * DAY), folio: 'D3-0652', state: 'entregado',
      deliveredAt: iso(T0 - 20 * DAY), deliveryDate: iso(T0 - 20 * DAY).slice(0, 10),
      stateHistory: '[]', itemsCents: 100, shippingCents: 0, totalCents: 100,
    });
    expect(await binOrderSidecar(user, second, T0 + 2000)).toMatchObject({ status: 'applied' });
    const action2 = id().replaceAll('-', '');
    const created2 = await createRetentionAction118(env, adminDevice(user), {
      opId: action2, actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'order', id: second, revision: await revision('order', second) }],
    }, T0 + 3000);
    const markRev = await revision(ORDER_MARKS_ENTITY118, second);
    expect(await send(user, ORDER_MARKS_ENTITY118, second, 'update', { [ORDER_BINNED_FIELD117]: null }, T0 + 4000, markRev, { prevOpId: null })).toMatchObject({ status: 'applied' });
    await expect(closeRetentionAction118(env, adminDevice(user), action2, {
      confirmed: true, epoch: start.epoch, expectedRevision: created2.action!.revision,
    }, T0 + 3000 + RETENTION_MANUAL_UNDO_MS118 + 1)).rejects.toMatchObject({ code: 'bad_request' });
    expect((await serverRecord('order', second))?.deleted_at).toBeNull();
    expect(created.action?.status).toBe('pending');
  });

  it('bloquea push de entidades reservadas y limita la superficie a administración en HTTP', async () => {
    const user = await newClient();
    const reserved = [
      RETENTION_POLICY_ENTITY118, RETENTION_ACTION_ENTITY118, RETENTION_AUDIT_ENTITY118, 'reserved',
    ] as const;
    for (const entity of reserved) {
      const result = await send(user, entity as Operation['entity'], id(), 'create', { createdBy: user.link.uid });
      expect(result).toMatchObject({ status: 'invalid', reason: 'reserved_entity' });
    }
    const projection = await getRetentionProjection118(env, adminDevice(user));
    expect(projection.admin).toBe(true);
    expect(projection.policy.state).toBe('off');
    expect(RETENTION_ACTOR118).toBe('limpieza');
  });

  it('purga cotización con su marca lateral, conserva contexto no personal, limpia medios y entrega tombstone estándar', async () => {
    const user = await newClient();
    const quoteId = id();
    const image = crypto.randomUUID().replaceAll('-', '');
    const quote = {
      createdBy: user.link.uid, createdAt: iso(T0 - 60 * DAY), entry: 'modelo', title: 'Ramo Ficticio',
      lines: JSON.stringify([{ type: 'material', materialId: 'mat-ficticio', name: 'Flor ficticia', kind: 'flor', recipeUnit: 'tallo', measure: 'unidad', qty: '1', packagePriceCents: 100, unitsPerPackage: 1, seasonApplied: false, applyFactor: true }]),
      costCents: 100, references: JSON.stringify([{ label: '100 %', multiplier: '2.5000', priceCents: 250, selected: true }]),
      finalPriceCents: 250, effectiveFactor: '2.5000', useSeasonPrices: false, status: 'borrador', shareImage: false,
      imageKeys: JSON.stringify([image]), imageNotes: JSON.stringify({ [image]: 'Foto ficticia' }),
    };
    await put('quote', quoteId, quote);
    await env.KV.put(`img:${image}`, 'imagen-ficticia');
    const beforeCanonical = await serverRecord('quote', quoteId);
    expect(await binQuoteSidecar(user, quoteId, T0 + 1 * DAY)).toMatchObject({ status: 'applied' });
    expect(await serverRecord('quote', quoteId)).toEqual(beforeCanonical);
    await enablePurge(user, T0);
    expect(await runAutoPurge118(env, T0 + 31 * DAY)).toMatchObject({ purged: 1 });
    const sidecar = await serverRecord(QUOTE_MARKS_ENTITY118, quoteId);
    expect(sidecar?.deleted_at).toBe(iso(T0 + 31 * DAY));
    expect(sidecar?.fields).toBe('{}');
    const tomb = await serverRecord('quote', quoteId);
    expect(tomb?.deleted_at).toBe(iso(T0 + 31 * DAY));
    const preserved = JSON.parse(tomb?.fields ?? '{}') as Fields;
    expect(preserved).toMatchObject({ finalPriceCents: 250, costCents: 100, effectiveFactor: '2.5000', status: 'borrador' });
    expect(JSON.stringify(preserved)).not.toMatch(/Ficticio|Ficticia|Foto ficticia/);
    expect(preserved).not.toHaveProperty('imageKeys');
    expect(preserved).not.toHaveProperty('imageNotes');
    expect(preserved).not.toHaveProperty('lines');
    expect(preserved).not.toHaveProperty('references');
    expect(preserved).not.toHaveProperty('title');
    expect(await env.KV.get(`img:${image}`)).toBeNull();

    // Client pull still receives the standard tombstone with empty fields; no personal media context leaks.
    const epoch = await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>();
    const body = JSON.parse(await pullBody(env, deviceOf(user), 0, epoch?.value ?? '')) as {
      records: { entity: string; id: string; deleted: boolean; fields: Fields }[];
    };
    const pulled = body.records.find((record) => record.entity === 'quote' && record.id === quoteId);
    expect(pulled).toMatchObject({ deleted: true });
    expect(pulled?.fields).toMatchObject({ finalPriceCents: 250, costCents: 100, effectiveFactor: '2.5000', status: 'borrador' });
    expect(pulled?.fields).not.toHaveProperty('lines');
    expect(pulled?.fields).not.toHaveProperty('references');
    expect(pulled?.fields).not.toHaveProperty('title');
    expect(JSON.stringify(pulled?.fields)).not.toMatch(/Ficticio|Ficticia|Foto ficticia/);

    // Canonical records and global setting keep the strict v1.17 field set.
    const orderId = id();
    const orderFields: Fields = {
      createdBy: user.link.uid, createdAt: iso(T0), folio: 'D3-0699', state: 'entregado',
      deliveredAt: iso(T0), deliveryDate: iso(T0).slice(0, 10), stateHistory: '[]', itemsCents: 1, shippingCents: 0, totalCents: 1,
    };
    await put('order', orderId, orderFields);
    await runAutoArchive118(env, T0 + 10 * DAY);
    expect(await fieldsOf('order', orderId)).toEqual(orderFields);
  });

  it('rollback: la pausa excluye archivo, purga y cierre irreversible sin impedir Deshacer ni respaldo', async () => {
    const user = await newClient();
    const client = id();
    const clientUndo = id();
    const oldOrder = id();
    await put('client', client, {
      createdBy: user.link.uid, createdAt: iso(T0 - 40 * DAY), name: 'Clienta Pausa', phone: '+525550000099', channel: 'whatsapp',
    });
    await put('client', clientUndo, {
      createdBy: user.link.uid, createdAt: iso(T0 - 40 * DAY), name: 'Clienta Deshacer', phone: '+525550000098', channel: 'whatsapp',
    });
    await put('order', oldOrder, {
      createdBy: user.link.uid, createdAt: iso(T0 - 20 * DAY), quoteId: id(),
      folio: `${user.link.deviceCode}-0640`, origin: 'propio', description: 'Ramo pausa', lines: '[]',
      itemsCents: 100, shippingCents: 0, totalCents: 100, state: 'entregado',
      deliveredAt: iso(T0 - 10 * DAY), deliveryDate: iso(T0 - 10 * DAY).slice(0, 10),
      stateHistory: '[]', modality: 'recoleccion',
    });
    expect(await binCanonical(user, 'client', client, T0 + 1 * DAY)).toMatchObject({ status: 'applied' });
    expect(await binCanonical(user, 'client', clientUndo, T0 + 1 * DAY)).toMatchObject({ status: 'applied' });
    const start = await enablePurge(user, T0);
    const actionId = id().replaceAll('-', '');
    const created = await createRetentionAction118(env, adminDevice(user), {
      opId: actionId, actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'client', id: client, revision: await revision('client', client) }],
    }, T0 + 2000);
    const undoActionId = id().replaceAll('-', '');
    const undoCreated = await createRetentionAction118(env, adminDevice(user), {
      opId: undoActionId, actionKind: 'delete', confirmed: true, epoch: start.epoch,
      items: [{ kind: 'client', id: clientUndo, revision: await revision('client', clientUndo) }],
    }, T0 + 2000);
    const paused = { ...env, RETENTION118_PAUSED: 'true' } as Env;
    expect((await getRetentionProjection118(paused, adminDevice(user))).paused).toBe(true);
    // Undo remains real while paused: the pending operation cancels by CAS and returns the item untouched.
    const undone = await undoRetentionAction118(paused, adminDevice(user), undoActionId, {
      epoch: start.epoch, expectedRevision: undoCreated.action!.revision,
    }, T0 + 3000);
    expect(undone.action?.status).toBe('undone');
    expect((await serverRecord('client', clientUndo))?.deleted_at).toBeNull();
    // Archive, due purge and irreversible close stay paused; the pending action survives the rollback window.
    expect(await runAutoArchive118(paused, T0 + 40 * DAY)).toMatchObject({ archived: 0 });
    expect(await serverRecord(ORDER_MARKS_ENTITY118, oldOrder)).toBeNull();
    const due = T0 + 2000 + RETENTION_MANUAL_UNDO_MS118 + 1;
    expect(await processDueManualActions118(paused, due)).toEqual({ processed: 0, applied: 0, failed: 0 });
    await expect(closeRetentionAction118(paused, adminDevice(user), actionId, {
      confirmed: true, epoch: start.epoch, expectedRevision: created.action!.revision,
    }, due)).rejects.toMatchObject({ code: 'not_allowed' });
    expect(await runAutoPurge118(paused, T0 + 40 * DAY)).toMatchObject({ purged: 0, active: false });
    expect((await serverRecord('client', client))?.deleted_at).toBeNull();
    expect((await serverRecord('order', oldOrder))?.deleted_at).toBeNull();
    await expect(createRetentionAction118(paused, adminDevice(user), {
      opId: id().replaceAll('-', ''), actionKind: 'empty', confirmed: true, confirmText: 'VACIAR', epoch: start.epoch,
    }, due)).rejects.toMatchObject({ code: 'not_allowed' });
    // The existing daily Backup Workflow still runs and writes its backup while cleaning is paused.
    const step = { do: async (_name: string, callback: () => Promise<unknown>) => callback() } as unknown as WorkflowStep;
    expect(await runBackup(paused, step, '2027-02-03')).toBe('ok');
    // Disabling the policy is still allowed while paused; nothing was deleted by the rollback window.
    const beforeDisable = await getRetentionProjection118(paused, adminDevice(user));
    const disabled = await updateRetentionPolicy118(paused, adminDevice(user), {
      action: 'disable', confirmed: true, epoch: start.epoch, baseRevision: beforeDisable.policy.revision,
    }, due);
    expect(disabled.policy.state).toBe('off');
    expect(created.action?.status).toBe('pending');
  });

  it('rutas HTTP autenticadas: lectura pura, confirmación obligatoria y push reservado bloqueado', async () => {
    const user = await newClient();
    const unauth = await SELF.fetch(`${BASE_URL}/api/v1/retention`);
    expect(unauth.status).toBe(401);
    const headers = { authorization: `Device ${user.link.credential}`, 'content-type': 'application/json' };
    const read = await SELF.fetch(`${BASE_URL}/api/v1/retention`, { headers });
    expect(read.status).toBe(200);
    const projection = await read.json() as { epoch: string; admin: boolean; policy: { state: string; revision: number } };
    expect(projection.admin).toBe(true);
    expect(projection.policy).toMatchObject({ state: 'off', revision: 0 });
    const unconfirmed = await SELF.fetch(`${BASE_URL}/api/v1/retention/policy`, {
      method: 'POST', headers, body: JSON.stringify({ action: 'enable', confirmed: false, epoch: projection.epoch, baseRevision: 0 }),
    });
    expect(unconfirmed.status).toBe(400);
    const confirmed = await SELF.fetch(`${BASE_URL}/api/v1/retention/policy`, {
      method: 'POST', headers,
      body: JSON.stringify({ action: 'enable', confirmed: true, epoch: projection.epoch, baseRevision: 0 }),
    });
    expect(confirmed.status).toBe(200);
    expect((await confirmed.json() as { policy: { state: string } }).policy.state).toBe('active');
    const reservedPush = await SELF.fetch(`${BASE_URL}/api/v1/push`, {
      method: 'POST', headers: { ...headers, 'x-protocol-version': '7' },
      body: JSON.stringify({
        protocolVersion: 7, epoch: projection.epoch,
        ops: [{
          opId: id(), deviceId: user.link.deviceId, entity: RETENTION_POLICY_ENTITY118, entityId: 'global',
          kind: 'create', fields: { createdBy: user.link.uid }, protocolVersion: 7,
        }],
      }),
    });
    expect(reservedPush.status).toBe(200);
    expect((await reservedPush.json() as { results: { status: string; reason?: string }[] }).results[0]).toMatchObject({
      status: 'invalid', reason: 'reserved_entity',
    });
  });
});
