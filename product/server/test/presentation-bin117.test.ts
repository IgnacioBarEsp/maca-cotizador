import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { newClient, materialFields, serverRecord, type TestClient } from './helpers';
import { permissionFor } from '../../shared/src/domain/accounts';
import { binPresentation, restorePresentation } from '../../shared/src/domain/presentation-bin117';

const NOW = '2026-12-20T10:00:00Z';
const CHECKED = '2026-12-01T08:00:00Z';
const P1 = { id: 'pres-1', label: 'Caja', unitsPerPackage: 10, packagePriceCents: 15000, active: true };
const P2 = { id: 'pres-2', label: 'Manojo', unitsPerPackage: 5, packagePriceCents: 8000, active: true };

function presentationFields(presentations: unknown[] = [P1, P2]) {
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

function storedPresentations(fields: Record<string, unknown>): Array<Record<string, unknown>> {
  return JSON.parse(String(fields.presentations)) as Array<Record<string, unknown>>;
}

async function seedMaterial(client: TestClient, id: string, presentations: unknown[] = [P1, P2]) {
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
});
