import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { deviceOf, newClient, materialFields, serverRecord, type TestClient } from './helpers';
import { permissionFor } from '../../shared/src/domain/accounts';
import type { MaterialPresentation } from '../../shared/src/domain/material-presentations';
import { binPresentation, restorePresentation } from '../../shared/src/domain/presentation-bin117';
import { SETTING_ID } from '../../shared/src/domain/seed';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import type { Env } from '../src/env';
import { push } from '../src/sync';

const NOW = '2026-12-20T10:00:00Z';
const CHECKED = '2026-12-01T08:00:00Z';
const P1: MaterialPresentation = { id: 'pres-1', label: 'Caja', unitsPerPackage: 10, packagePriceCents: 15000, active: true };
const P2: MaterialPresentation = { id: 'pres-2', label: 'Manojo', unitsPerPackage: 5, packagePriceCents: 8000, active: true };

function presentationFields(presentations: readonly MaterialPresentation[] = [P1, P2]) {
  return materialFields({
    costChecked117: CHECKED,
    packagePriceCents: 1500,
    unitsPerPackage: 10,
    presentations: JSON.stringify(presentations),
  });
}

function storedFields(row: { fields: string } | null | undefined): Record<string, unknown> {
  return JSON.parse(row?.fields ?? '{}') as Record<string, unknown>;
}

function isMaterialPresentation(value: unknown): value is MaterialPresentation {
  if (typeof value !== 'object' || value === null) return false;
  if (!('id' in value) || typeof value.id !== 'string') return false;
  if (!('label' in value) || typeof value.label !== 'string') return false;
  if (!('unitsPerPackage' in value) || typeof value.unitsPerPackage !== 'number') return false;
  if (!('packagePriceCents' in value)
    || (typeof value.packagePriceCents !== 'number' && value.packagePriceCents !== null)) return false;
  if (!('active' in value) || typeof value.active !== 'boolean') return false;
  return true;
}

function storedPresentations(fields: Record<string, unknown>): MaterialPresentation[] {
  const parsed: unknown = JSON.parse(String(fields.presentations));
  if (!Array.isArray(parsed)) throw new TypeError('Presentaciones almacenadas inválidas');
  const presentations: MaterialPresentation[] = [];
  for (const entry of parsed) {
    if (!isMaterialPresentation(entry)) throw new TypeError('Presentación almacenada inválida');
    presentations.push(entry);
  }
  return presentations;
}

async function seedMaterial(client: TestClient, id: string, presentations: readonly MaterialPresentation[] = [P1, P2]) {
  await client.engine.create('material', id, presentationFields(presentations));
  const report = await client.engine.sync();
  expect(report.failed).toBe(0);
  expect(report.conflicts).toBe(0);
  return report;
}

async function asCollaborator(uid: string): Promise<TestClient> {
  const client = await newClient(uid);
  await env.DB.prepare("UPDATE accounts SET role = 'colaboradora', permissions = ? WHERE uid = ?")
    .bind(JSON.stringify([permissionFor('material')]), uid)
    .run();
  return client;
}

function materialUpdate(client: TestClient, id: string, fields: Fields, baseRevision: number): Operation {
  return {
    opId: crypto.randomUUID(),
    deviceId: client.link.deviceId,
    entity: 'material',
    entityId: id,
    kind: 'update',
    fields,
    baseRevision,
    protocolVersion: PROTOCOL_VERSION,
  };
}

function beforeBatchOnce(beforeBatch: () => Promise<unknown>): D1Database {
  let injected = false;
  return new Proxy(env.DB, {
    get(target, property) {
      if (property === 'batch') {
        return async (statements: D1PreparedStatement[]) => {
          if (!injected) {
            injected = true;
            await beforeBatch();
          }
          return target.batch(statements);
        };
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

function pushMaterial(client: TestClient, operation: Operation, DB: D1Database = env.DB) {
  return push({ ...env, DB } as Env, deviceOf(client), [operation], new QueryBudget(), Date.parse(NOW));
}

async function appliedRecord(operation: Operation) {
  return env.DB.prepare('SELECT 1 AS ok FROM applied_ops WHERE op_id = ?').bind(operation.opId).first();
}

async function recordSeq(entity: string, id: string): Promise<number> {
  const row = await env.DB.prepare('SELECT seq FROM records WHERE entity = ? AND id = ?')
    .bind(entity, id)
    .first<{ seq: number }>();
  if (row === null) throw new Error(`Registro inexistente: ${entity}/${id}`);
  return row.seq;
}

describe('presentaciones retiradas #609 en Worker', () => {
  it('retira y recupera preservando identidad, precio base y fecha de verificación', async () => {
    const client = await newClient();
    const id = `mat-bin-${crypto.randomUUID()}`;
    await seedMaterial(client, id);

    await client.engine.update('material', id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-1', NOW)),
    });
    const retiredReport = await client.engine.sync();
    expect(retiredReport.failed).toBe(0);
    expect(retiredReport.conflicts).toBe(0);

    let fields = storedFields(await serverRecord('material', id));
    let presentations = storedPresentations(fields);
    expect(presentations.map((entry) => entry.id)).toEqual(['pres-1', 'pres-2']);
    expect(presentations[0]).toMatchObject({
      id: 'pres-1',
      label: P1.label,
      unitsPerPackage: P1.unitsPerPackage,
      packagePriceCents: P1.packagePriceCents,
      active: false,
      binnedAt117: NOW,
      previousActive117: true,
    });
    expect(presentations[1]).toEqual(P2);
    expect(fields.costChecked117).toBe(CHECKED);
    expect(fields.packagePriceCents).toBe(1500);
    expect(fields.unitsPerPackage).toBe(10);

    await client.engine.update('material', id, {
      presentations: JSON.stringify(restorePresentation(presentations, 'pres-1')),
    });
    const restoredReport = await client.engine.sync();
    expect(restoredReport.failed).toBe(0);
    expect(restoredReport.conflicts).toBe(0);

    fields = storedFields(await serverRecord('material', id));
    presentations = storedPresentations(fields);
    expect(presentations[0]).toMatchObject({
      id: 'pres-1',
      label: P1.label,
      unitsPerPackage: P1.unitsPerPackage,
      packagePriceCents: P1.packagePriceCents,
      active: true,
    });
    expect(presentations[0]!.binnedAt117).toBeUndefined();
    expect(presentations[0]!.previousActive117).toBeUndefined();
    expect(fields.costChecked117).toBe(CHECKED);
    expect(fields.packagePriceCents).toBe(1500);
    expect(fields.unitsPerPackage).toBe(10);
  });

  it('rechaza una lista vieja con conflicto stale_revision sin tocar el servidor', async () => {
    const first = await newClient();
    const uid = first.link.uid;
    const second = await newClient(uid);
    const id = `mat-stale-${crypto.randomUUID()}`;
    await seedMaterial(first, id);
    await second.engine.sync();

    await first.engine.update('material', id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-1', NOW)),
    });
    const firstReport = await first.engine.sync();
    expect(firstReport.failed).toBe(0);
    expect(firstReport.conflicts).toBe(0);

    await second.engine.update('material', id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-2', NOW)),
    });
    const staleReport = await second.engine.sync();
    expect(staleReport.conflicts).toBe(1);

    const fields = storedFields(await serverRecord('material', id));
    expect(storedPresentations(fields).find((entry) => entry.id === 'pres-1')).toMatchObject({
      binnedAt117: NOW,
      active: false,
    });
    expect(storedPresentations(fields).find((entry) => entry.id === 'pres-2')).toMatchObject({ active: true });
  });

  it('permite al permiso catálogo editar otros datos con la marca preservada y bloquea alterar metadatos o borrar retiradas', async () => {
    const admin = await newClient();
    const id = `mat-perm-${crypto.randomUUID()}`;
    await seedMaterial(admin, id);
    await admin.engine.update('material', id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-1', NOW)),
    });
    expect((await admin.engine.sync()).failed).toBe(0);

    const collaborator = await asCollaborator(`uid-collab-${crypto.randomUUID()}`);
    await collaborator.engine.sync();
    await collaborator.engine.update('material', id, { name: 'Rosa editada por catálogo' });
    const editReport = await collaborator.engine.sync();
    expect(editReport.failed).toBe(0);
    expect(editReport.conflicts).toBe(0);

    let fields = storedFields(await serverRecord('material', id));
    expect(fields.name).toBe('Rosa editada por catálogo');
    expect(storedPresentations(fields)[0]).toMatchObject({ id: 'pres-1', binnedAt117: NOW, active: false });

    // A fresh device tries to restore the binned presentation without being admin.
    const intruder = await asCollaborator(`uid-collab-${crypto.randomUUID()}`);
    await intruder.engine.sync();
    await intruder.engine.update('material', id, {
      presentations: JSON.stringify(restorePresentation(storedPresentations(fields), 'pres-1')),
    });
    const restoreReport = await intruder.engine.sync();
    expect(restoreReport.failed).toBe(1);

    // Another fresh device (even admin) cannot physically erase the retired id from the list.
    const remover = await newClient();
    await remover.engine.sync();
    await remover.engine.update('material', id, {
      presentations: JSON.stringify([P2]),
    });
    const removeReport = await remover.engine.sync();
    expect(removeReport.failed).toBe(1);

    fields = storedFields(await serverRecord('material', id));
    expect(storedPresentations(fields)).toHaveLength(2);
    expect(storedPresentations(fields)[0]).toMatchObject({
      id: 'pres-1',
      packagePriceCents: P1.packagePriceCents,
      binnedAt117: NOW,
      previousActive117: true,
      active: false,
    });
    expect(fields.packagePriceCents).toBe(1500);
    expect(fields.costChecked117).toBe(CHECKED);
  });

  it('no permite que un alta directa escriba marcas de papelera', async () => {
    const client = await newClient();
    const id = `mat-create-${crypto.randomUUID()}`;
    await client.engine.create('material', id, presentationFields([
      { ...P1, active: false, binnedAt117: NOW, previousActive117: true },
      P2,
    ]));
    const report = await client.engine.sync();
    expect(report.failed).toBe(1);
    expect(await serverRecord('material', id)).toBeNull();
  });

  it('permiso vigente: una administradora retira y restaura en el lote con CAS e historial de presentaciones', async () => {
    const admin = await newClient();
    const id = `mat-admin-${crypto.randomUUID()}`;
    await seedMaterial(admin, id);
    const before = (await serverRecord('material', id))!;

    const retire = materialUpdate(admin, id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-1', NOW)),
    }, before.revision);
    const retiredOutcome = await pushMaterial(admin, retire);
    expect(retiredOutcome.results[0]).toMatchObject({ opId: retire.opId, status: 'applied' });
    const afterRetire = (await serverRecord('material', id))!;
    expect(afterRetire.revision).toBe(before.revision + 1);
    expect(afterRetire.last_op_id).toBe(retire.opId);
    const retireLog = await env.DB.prepare(
      "SELECT kind FROM change_log WHERE entity = 'material' AND entity_id = ? ORDER BY seq DESC LIMIT 1",
    ).bind(id).first<{ kind: string }>();
    expect(retireLog?.kind).toBe('update_presentations');

    const restore = materialUpdate(admin, id, {
      presentations: JSON.stringify(restorePresentation(storedPresentations(storedFields(afterRetire)), 'pres-1')),
    }, afterRetire.revision);
    const restoredOutcome = await pushMaterial(admin, restore);
    expect(restoredOutcome.results[0]).toMatchObject({ opId: restore.opId, status: 'applied' });
    const afterRestore = (await serverRecord('material', id))!;
    expect(afterRestore.revision).toBe(afterRetire.revision + 1);
    expect(afterRestore.last_op_id).toBe(restore.opId);
    const restoreLog = await env.DB.prepare(
      "SELECT kind FROM change_log WHERE entity = 'material' AND entity_id = ? ORDER BY seq DESC LIMIT 1",
    ).bind(id).first<{ kind: string }>();
    expect(restoreLog?.kind).toBe('update_presentations');
    expect(storedPresentations(storedFields(afterRestore))[0]).toMatchObject({ id: 'pres-1', active: true });
  });

  it('revocación normal de la sesión antes del lote de retiro devuelve forbidden sin cambios ni ACK', async () => {
    const admin = await newClient();
    const id = `mat-revoke-${crypto.randomUUID()}`;
    await seedMaterial(admin, id);
    const before = (await serverRecord('material', id))!;
    const operation = materialUpdate(admin, id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-1', NOW)),
    }, before.revision);
    let injected = false;
    const DB = beforeBatchOnce(async () => {
      injected = true;
      await env.DB.prepare('UPDATE devices SET revoked_at = ? WHERE id = ?')
        .bind(NOW, admin.link.deviceId).run();
    });

    const outcome = await pushMaterial(admin, operation, DB);
    expect(injected).toBe(true);
    expect(outcome.results[0]).toMatchObject({ opId: operation.opId, status: 'invalid', reason: 'forbidden' });
    const after = (await serverRecord('material', id))!;
    expect(after.revision).toBe(before.revision);
    expect(after.fields).toBe(before.fields);
    expect(after.last_op_id).toBe(before.last_op_id);
    expect(await appliedRecord(operation)).toBeNull();
  });

  it('democión normal a colaboradora con catálogo antes del lote de restauración devuelve forbidden sin cambios ni ACK', async () => {
    const admin = await newClient();
    const id = `mat-demote-${crypto.randomUUID()}`;
    await seedMaterial(admin, id);
    const seeded = (await serverRecord('material', id))!;
    const retire = materialUpdate(admin, id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-1', NOW)),
    }, seeded.revision);
    expect((await pushMaterial(admin, retire)).results[0]).toMatchObject({ status: 'applied' });
    const before = (await serverRecord('material', id))!;
    expect(storedPresentations(storedFields(before))[0]).toMatchObject({ id: 'pres-1', active: false, binnedAt117: NOW });

    const operation = materialUpdate(admin, id, {
      presentations: JSON.stringify(restorePresentation(storedPresentations(storedFields(before)), 'pres-1')),
    }, before.revision);
    let injected = false;
    const DB = beforeBatchOnce(async () => {
      injected = true;
      await env.DB.prepare("UPDATE accounts SET role = 'colaboradora', permissions = ? WHERE uid = ?")
        .bind(JSON.stringify([permissionFor('material')]), admin.link.uid).run();
    });

    const outcome = await pushMaterial(admin, operation, DB);
    expect(injected).toBe(true);
    expect(outcome.results[0]).toMatchObject({ opId: operation.opId, status: 'invalid', reason: 'forbidden' });
    const after = (await serverRecord('material', id))!;
    expect(after.revision).toBe(before.revision);
    expect(after.fields).toBe(before.fields);
    expect(after.last_op_id).toBe(before.last_op_id);
    expect(storedPresentations(storedFields(after))[0]).toMatchObject({
      id: 'pres-1',
      active: false,
      binnedAt117: NOW,
      previousActive117: true,
    });
    expect(await appliedRecord(operation)).toBeNull();
  });

  it('permite a una colaboradora editar presentaciones normalmente sin tocar la marca retirada ni exigir administración', async () => {
    const admin = await newClient();
    const id = `mat-normal-${crypto.randomUUID()}`;
    await seedMaterial(admin, id);
    const seeded = (await serverRecord('material', id))!;
    const retire = materialUpdate(admin, id, {
      presentations: JSON.stringify(binPresentation([P1, P2], 'pres-1', NOW)),
    }, seeded.revision);
    expect((await pushMaterial(admin, retire)).results[0]).toMatchObject({ status: 'applied' });

    const collaborator = await asCollaborator(`uid-collab-${crypto.randomUUID()}`);
    await collaborator.engine.sync();
    const current = storedPresentations(storedFields(await serverRecord('material', id)));
    const edited = current.map((entry) => entry.id === 'pres-2'
      ? { ...entry, label: 'Manojo grande', packagePriceCents: 8500 }
      : entry);
    await collaborator.engine.update('material', id, { presentations: JSON.stringify(edited) });
    const editReport = await collaborator.engine.sync();
    expect(editReport.failed).toBe(0);
    expect(editReport.conflicts).toBe(0);

    const saved = storedPresentations(storedFields(await serverRecord('material', id)));
    expect(saved.find((entry) => entry.id === 'pres-1')).toMatchObject({
      id: 'pres-1',
      active: false,
      binnedAt117: NOW,
      previousActive117: true,
    });
    expect(saved.find((entry) => entry.id === 'pres-2')).toMatchObject({
      id: 'pres-2',
      label: 'Manojo grande',
      packagePriceCents: 8500,
      active: true,
    });
    expect(saved.find((entry) => entry.id === 'pres-2')?.binnedAt117).toBeUndefined();
  });

  it('veta recuperación genérica y mutaciones normales del insumo origen unido, incluso administración, sin tocar binnedAt, activo, seq ni alias', async () => {
    const admin = await newClient();
    await admin.engine.sync();
    const source = `mat-merged-src-${crypto.randomUUID()}`;
    const target = `mat-merged-dst-${crypto.randomUUID()}`;
    await seedMaterial(admin, source);
    await seedMaterial(admin, target);

    const sourceRow = (await serverRecord('material', source))!;
    const mergedFields: Fields = {
      ...storedFields(sourceRow),
      active: false,
      binnedAt117: NOW,
      mergedInto117: target,
    };
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'material' AND id = ?")
      .bind(JSON.stringify(mergedFields), source).run();

    const recipeUnit = String(mergedFields.recipeUnit);
    const alias = JSON.stringify([[`${source}|${recipeUnit}`, `${target}|${recipeUnit}`]]);
    const settingSeed = (await serverRecord('setting', SETTING_ID))!;
    await env.DB.prepare("UPDATE records SET fields = ? WHERE entity = 'setting' AND id = ?")
      .bind(JSON.stringify({ ...storedFields(settingSeed), stockAliases117: alias }), SETTING_ID).run();

    const before = (await serverRecord('material', source))!;
    const beforeSeq = await recordSeq('material', source);
    const beforeSetting = (await serverRecord('setting', SETTING_ID))!;
    expect(storedFields(before)).toMatchObject({
      binnedAt117: NOW,
      active: false,
      mergedInto117: target,
    });
    expect(storedFields(beforeSetting).stockAliases117).toBe(alias);

    const attempts: Operation[] = [
      materialUpdate(admin, source, { binnedAt117: null }, before.revision),
      materialUpdate(admin, source, { name: 'Origen unido editado' }, before.revision),
      {
        opId: crypto.randomUUID(),
        deviceId: admin.link.deviceId,
        entity: 'material',
        entityId: source,
        kind: 'delete',
        fields: {},
        baseRevision: before.revision,
        protocolVersion: PROTOCOL_VERSION,
      },
    ];
    for (const operation of attempts) {
      const outcome = await pushMaterial(admin, operation);
      expect(outcome.results[0]).toMatchObject({
        opId: operation.opId,
        status: 'invalid',
        reason: 'unido_recibo',
      });
      const current = (await serverRecord('material', source))!;
      const currentSeq = await recordSeq('material', source);
      expect(current).toEqual(before);
      expect(currentSeq).toBe(beforeSeq);
      expect(storedFields(current)).toMatchObject({
        binnedAt117: NOW,
        active: false,
        mergedInto117: target,
      });
      expect(await serverRecord('setting', SETTING_ID)).toEqual(beforeSetting);
      expect(await appliedRecord(operation)).toBeNull();
    }
  });

  it('un insumo retirado sin unión sigue recuperándose normalmente como comparación', async () => {
    const admin = await newClient();
    const id = `mat-retired-normal-${crypto.randomUUID()}`;
    await admin.engine.create('material', id, materialFields({
      name: `Insumo retirado normal ${crypto.randomUUID()}`,
      costChecked117: CHECKED,
      packagePriceCents: 1500,
      unitsPerPackage: 10,
      presentations: JSON.stringify([P1, P2]),
    }));
    const seededReport = await admin.engine.sync();
    expect(seededReport.failed).toBe(0);
    expect(seededReport.conflicts).toBe(0);
    const seeded = (await serverRecord('material', id))!;
    const retire = materialUpdate(admin, id, { binnedAt117: NOW }, seeded.revision);
    expect((await pushMaterial(admin, retire)).results[0]).toMatchObject({ status: 'applied' });
    const retired = (await serverRecord('material', id))!;
    expect(storedFields(retired)).toMatchObject({ binnedAt117: NOW });
    expect(storedFields(retired)).not.toHaveProperty('mergedInto117');

    const recover = materialUpdate(admin, id, { binnedAt117: null }, retired.revision);
    expect((await pushMaterial(admin, recover)).results[0]).toMatchObject({ status: 'applied' });
    const recovered = (await serverRecord('material', id))!;
    expect(storedFields(recovered)).toMatchObject({ binnedAt117: null, active: true });
    expect(storedFields(recovered)).not.toHaveProperty('mergedInto117');
  });
});
