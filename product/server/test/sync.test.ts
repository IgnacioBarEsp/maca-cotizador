import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { consumedCostCents } from '../../shared/src/domain/material-presentations';
import { NetworkError, SyncEngine, type Transport } from '../../shared/src/protocol/index';
import { PROTOCOL_VERSION, type Fields, type Operation, type PushResponse } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { acceptedQuote, allow, orderFields, paymentFields, confirmOrderFields, clientFields, deviceOf, materialFields, newClient, quoteFields, quotePriceFields, serverRecord } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

describe('protocolo v1 contra el Worker', () => {

  it('conserva referencias exactas con presentación, color y reintento', async () => {
    const a = await newClient();
    const b = await newClient();
    const material = id('mat');
    const model = id('mod');
    const colorId = id('col');
    const presentationId = id('pre');
    const colors = [{ id: colorId, label: 'Rojo ficticio', hex: '#cc0000', active: true }];
    const presentations = [{ id: presentationId, label: 'Ramo ficticio', size: 'Grande', colorId, active: true, unitsPerPackage: 10, packagePriceCents: 2500 }];
    await a.engine.create('material', material, materialFields({ name: 'Material ficticio', packagePriceCents: 9900, colors: JSON.stringify(colors), presentations: JSON.stringify(presentations) }));
    await a.engine.create('model', model, {
      name: 'Modelo ficticio',
      active: true,
      createdBy: a.link.uid,
      createdAt: new Date().toISOString(),
      recipe: JSON.stringify([{ materialId: material, measure: 'unidad', qty: '2', presentationId, colorId, alternatives: [] }]),
    });
    a.transport.faults = { beforeSend: 0, afterResponse: 1 };
    expect((await a.engine.sync()).state).toBe('offline');
    a.transport.faults = { beforeSend: 0, afterResponse: 0 };
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await b.engine.sync()).state).toBe('synced');
    expect((await serverRecord('material', material))?.revision).toBe(1);
    expect((await serverRecord('model', model))?.revision).toBe(1);
    const expectedRecipe = [{ materialId: material, measure: 'unidad', qty: '2', presentationId, colorId, alternatives: [] }];
    expect(JSON.parse(String((await a.store.getRecord('model', model))?.fields?.recipe))).toEqual(expectedRecipe);
    expect(JSON.parse(String((await b.store.getRecord('model', model))?.fields?.recipe))).toEqual(expectedRecipe);
    expect(JSON.parse(String((await b.store.getRecord('material', material))?.fields?.colors))).toEqual(colors);
    expect(JSON.parse(String((await b.store.getRecord('material', material))?.fields?.presentations))).toEqual(presentations);
    const updatedColors = [{ id: colorId, label: 'Rojo ficticio actualizado', hex: '#cc0000', active: false }];
    await b.engine.update('material', material, { name: 'Material ficticio actualizado', active: false, colors: JSON.stringify(updatedColors) });
    expect((await b.engine.sync()).state).toBe('synced');
    expect((await a.engine.sync()).state).toBe('synced');
    for (const client of [a, b]) {
      const materialFieldsNow = (await client.store.getRecord('material', material))?.fields;
      expect(JSON.parse(String(materialFieldsNow?.colors))).toEqual(updatedColors);
      expect(JSON.parse(String(materialFieldsNow?.presentations))).toEqual(presentations);
      const modelFieldsNow = (await client.store.getRecord('model', model))?.fields;
      expect(JSON.parse(String(modelFieldsNow?.recipe))).toEqual(expectedRecipe);
      const recipe = JSON.parse(String(modelFieldsNow?.recipe)) as [{ presentationId?: string | null; qty: Parameters<typeof consumedCostCents>[1] }];
      const presentationsNow = JSON.parse(String(materialFieldsNow?.presentations)) as typeof presentations;
      const purchase = presentationsNow.find((presentation) => presentation.id === recipe[0].presentationId);
      expect(purchase).toBeDefined();
      if (!purchase) throw new Error('Presentación de compra no encontrada');
      expect(consumedCostCents(purchase, recipe[0].qty)).toBe(500);
    }
  });
  it('fusiona por campo los cambios de dos dispositivos sobre el mismo material', async () => {
    const a = await newClient();
    const b = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ name: 'Rosa ficticia', packagePriceCents: 1500, recipeUnit: 'tallo' }));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.update('material', material, { packagePriceCents: 1700 });
    await b.engine.update('material', material, { recipeUnit: 'paquete' });
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await b.engine.sync()).state).toBe('synced');
    await a.engine.sync();
    const expected = materialFields({ name: 'Rosa ficticia', packagePriceCents: 1700, recipeUnit: 'paquete' });
    expect((await a.store.getRecord('material', material))?.fields).toEqual(expected);
    expect((await b.store.getRecord('material', material))?.fields).toEqual(expected);
  });

  it('acepta varias ediciones sin conexión de la misma cotización sin conflicto consigo misma', async () => {
    const a = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 100000));
    await a.engine.update('quote', quote, quotePriceFields(120000));
    await a.engine.update('quote', quote, { title: 'segunda edición' });
    await a.engine.update('quote', quote, quotePriceFields(125000));
    const report = await a.engine.sync();
    expect(report).toMatchObject({ state: 'synced', conflicts: 0, pending: 0 });
    expect(JSON.parse((await serverRecord('quote', quote))?.fields ?? '{}')).toEqual(quoteFields(a, 125000, { title: 'segunda edición' }));
  });

  it('marca conflicto cuando otra cuenta cambió la cotización antes', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 100000));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.update('quote', quote, quotePriceFields(110000));
    await b.engine.update('quote', quote, quotePriceFields(130000));
    await a.engine.sync();
    const report = await b.engine.sync();
    expect(report.conflicts).toBe(1);
    const [conflict] = await b.store.listConflicts();
    expect(conflict?.current?.fields.finalPriceCents).toBe(110000);
    expect((await b.store.getRecord('quote', quote))?.fields.finalPriceCents).toBe(110000);
  });

  it('un reintento tras perder la respuesta no aplica dos veces la operación', async () => {
    const a = await newClient();
    const quote = id('quo');
    await a.engine.create('quote', quote, quoteFields(a, 100000));
    a.transport.faults = { beforeSend: 0, afterResponse: 1 };
    expect((await a.engine.sync()).state).toBe('offline');
    a.transport.faults = { beforeSend: 0, afterResponse: 0 };
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await serverRecord('quote', quote))?.revision).toBe(1);
    const applied = await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE entity_id = ?').bind(quote).first<{ n: number }>();
    expect(applied?.n).toBe(1);
  });

  it('respeta UNIQUE(order.quote_id): la segunda conversión recibe el pedido existente como conflicto', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    const accepted = await acceptedQuote(a, quote, 90000);
    await a.engine.sync();
    await b.engine.sync();
    const orderA = id('ord');
    const orderB = id('ord');
    await a.engine.createOrder(orderA, orderFields(a, quote, accepted));
    await b.engine.createOrder(orderB, orderFields(b, quote, accepted));
    await a.engine.sync();
    const report = await b.engine.sync();
    expect(report.conflicts).toBe(1);
    expect((await b.store.getRecord('order', orderB))?.deleted).toBe(true);
    expect((await b.store.getRecord('order', orderA))?.deleted).toBe(false);
    // The conflict stays visible next to the local tombstone of the order the server never stored (N1).
    const conflicts = await b.store.listConflicts();
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.current?.id).toBe(orderA);
  });

  it('conserva dos anticipos registrados sin conexión en cuentas distintas y bloquea una doble reversa', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 90000);
    await a.engine.createOrder(order, orderFields(a, quote, accepted));
    await a.engine.sync();
    await b.engine.sync();
    const payA = id('pay');
    const payB = id('pay');
    await a.engine.appendPayment(payA, paymentFields(a, order, 30000));
    await b.engine.appendPayment(payB, paymentFields(b, order, 20000));
    await a.engine.sync();
    await b.engine.sync();
    const paid = await env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE entity = 'payment' AND json_extract(fields, '$.orderId') = ?").bind(order).first<{ n: number }>();
    expect(paid?.n).toBe(2);
    await a.engine.sync();
    await a.engine.appendPayment(id('rev'), paymentFields(a, order, -20000, { reverses: payB }));
    await b.engine.appendPayment(id('rev'), paymentFields(b, order, -20000, { reverses: payB }));
    await a.engine.sync();
    expect((await b.engine.sync()).conflicts).toBe(1);
    expect(await b.store.listConflicts()).toHaveLength(1);
  });

  it('el borrado gana: una edición o un pago posterior sobre lo borrado se rechaza', async () => {
    const a = await newClient();
    const b = await newClient();
    const quote = id('quo');
    const order = id('ord');
    const accepted = await acceptedQuote(a, quote, 90000);
    await a.engine.createOrder(order, orderFields(a, quote, accepted));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.remove('order', order);
    await b.engine.update('order', order, confirmOrderFields(b));
    const payment = id('pay');
    await b.engine.appendPayment(payment, paymentFields(b, order, 10000));
    await a.engine.sync();
    const report = await b.engine.sync();
    expect(report.gone).toBe(2);
    expect((await b.store.getRecord('order', order))?.deleted).toBe(true);
    expect((await b.store.getRecord('payment', payment))?.deleted).toBe(true);
    expect((await serverRecord('order', order))?.deleted_at).not.toBeNull();
  });

  it('fusiona clientes en sentidos opuestos hacia el más antiguo y registra el borrado sin datos', async () => {
    const a = await newClient();
    const b = await newClient();
    const older = id('cli');
    const newer = id('cli');
    await a.engine.create('client', older, clientFields(a, { name: 'Cliente ficticio A', phone: '+525550000001' }));
    await a.engine.create('client', newer, clientFields(a, { name: 'Cliente ficticio B', phone: '+525550000001' }));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.acceptMerge(older, newer);
    await b.engine.acceptMerge(newer, older);
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.sync();
    expect((await serverRecord('client', older))?.deleted_at).toBeNull();
    expect((await serverRecord('client', newer))?.deleted_at).not.toBeNull();
    expect((await a.store.getRecord('client', newer))?.deleted).toBe(true);
    expect((await b.store.getRecord('client', newer))?.deleted).toBe(true);

    await a.engine.remove('client', older);
    await a.engine.sync();
    const keys = await env.KV.list({ prefix: 'erasure/' });
    const entries = await Promise.all(keys.keys.map(async (key) => JSON.parse((await env.KV.get(key.name)) ?? '{}')));
    const entry = entries.find((value) => value.id === older);
    expect(Object.keys(entry ?? {}).sort()).toEqual(['at', 'entity', 'id']);
    expect(JSON.parse((await serverRecord('client', older))?.fields ?? '{"x":1}')).toEqual({});
  });

  it('un rechazo por validación trae el estado del servidor y descartarlo restaura la vista local (A11)', async () => {
    const a = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ notes: 'corta' }));
    await a.engine.sync();
    await a.engine.update('material', material, { notes: 'x'.repeat(501) });
    const report = await a.engine.sync();
    expect(report.failed).toBe(1);
    const [failed] = await a.store.listFailed();
    expect(failed?.reason).toBe('bad_fields:notes:texto');
    expect(failed?.record?.fields.notes).toBe('corta');
    await a.engine.discardFailed(failed?.op.opId ?? '');
    expect((await a.store.getRecord('material', material))?.fields.notes).toBe('corta');
    expect(await a.store.listFailed()).toEqual([]);
    expect((await a.engine.sync()).state).toBe('synced');
  });

  it('descartar un rechazo no regresa la vista a una versión vieja del registro (N2)', async () => {
    const a = await newClient();
    const b = await newClient();
    const material = id('mat');
    await a.engine.create('material', material, materialFields({ name: 'Original', notes: 'corta' }));
    await a.engine.sync();
    await b.engine.sync();
    await a.engine.update('material', material, { notes: 'x'.repeat(501) });
    expect((await a.engine.sync()).failed).toBe(1);
    await b.engine.update('material', material, { name: 'Editado por B' });
    await b.engine.sync();
    await a.engine.sync();
    const [failed] = await a.store.listFailed();
    await a.engine.discardFailed(failed?.op.opId ?? '');
    expect((await a.store.getRecord('material', material))?.fields.name).toBe('Editado por B');
    expect((await a.engine.sync()).state).toBe('synced');
    expect((await a.store.getRecord('material', material))?.fields.name).toBe('Editado por B');
  });

  it('rechaza un folio fuera del formato sin romper el push (N4)', async () => {
    const a = await newClient();
    const quote = id('quo');
    const accepted = await acceptedQuote(a, quote);
    await a.engine.sync();
    const order = (folio: string): Operation => ({
      opId: crypto.randomUUID(),
      deviceId: a.link.deviceId,
      entity: 'order',
      entityId: id('ord'),
      kind: 'create',
      fields: orderFields(a, quote, accepted, { folio }),
      baseRevision: 0,
      prevOpId: null,
      protocolVersion: PROTOCOL_VERSION,
    });
    for (const folio of [`${a.link.deviceCode}-${'1'.repeat(60)}`, `${a.link.deviceCode}-12%-0001`, `${a.link.deviceCode}-12_-0001`]) {
      const outcome = await push(env, deviceOf(a), [order(folio)], new QueryBudget());
      expect(outcome.results[0], folio).toMatchObject({ status: 'invalid', reason: 'bad_folio' });
    }
  });

  it('administradora borra en lote y recupera con update; colaboradora no quita binnedAt117 (Minor 6)', async () => {
    const admin = await newClient();
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    await env.DB.prepare(
      "INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[\"catalogo\"]')",
    ).bind(uid).run();
    const helper = await newClient(uid);
    const helperDevice = {
      id: helper.link.deviceId, code: helper.link.deviceCode, uid,
      role: 'colaboradora' as const, permissions: ['catalogo' as const],
    };
    const at = '2026-12-18T10:00:00.000Z';
    const fields: Fields = {
      createdBy: 'uid-ficticio',
      createdAt: '2026-11-13T18:00:00Z',
      name: 'Ramo ficticio',
      recipe: JSON.stringify([{ materialId: 'mat-ficticio', measure: 'unidad', qty: '1', alternatives: [] }]),
      active: true,
      favorite117: false,
    };
    const op = (deviceId: string, entityId: string, kind: 'create' | 'update', patch: Fields, baseRevision?: number): Operation => ({
      opId: crypto.randomUUID(),
      deviceId,
      entity: 'model',
      entityId,
      kind,
      fields: patch,
      ...(baseRevision === undefined ? {} : { baseRevision }),
      protocolVersion: PROTOCOL_VERSION,
    });
    const asAdmin = async (operation: Operation) => (await push(env, deviceOf(admin), [operation], new QueryBudget())).results[0];
    const asHelper = async (operation: Operation) => (await push(env, helperDevice, [operation], new QueryBudget())).results[0];
    const binned = async (entityId: string) => JSON.parse((await serverRecord('model', entityId))?.fields ?? '{}') as Fields;

    // Two active bouquets, created without the bin.
    const one = id('mod');
    const two = id('mod');
    expect(await asAdmin(op(admin.link.deviceId, one, 'create', fields))).toMatchObject({ status: 'applied' });
    expect(await asAdmin(op(admin.link.deviceId, two, 'create', fields))).toMatchObject({ status: 'applied' });

    // The administrator bins both in one batch with update: same instant and batch.
    for (const entityId of [one, two]) {
      expect(await asAdmin(op(admin.link.deviceId, entityId, 'update', { binnedAt117: at, binBatch117: 'lote-1' }))).toMatchObject({ status: 'applied' });
      expect(await binned(entityId)).toMatchObject({ binnedAt117: at, binBatch117: 'lote-1' });
    }

    // A collaborator cannot take binnedAt117 off a record she did not bin, with or without the exact revision.
    const revision = (await serverRecord('model', one))?.revision;
    expect(await asHelper(op(helperDevice.id, one, 'update', { binnedAt117: null, binBatch117: null }))).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await asHelper(op(helperDevice.id, one, 'update', { binnedAt117: null }, revision))).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await binned(one)).toMatchObject({ binnedAt117: at, binBatch117: 'lote-1' });

    // The administrator recovers the batch with update.
    for (const entityId of [one, two]) {
      expect(await asAdmin(op(admin.link.deviceId, entityId, 'update', { binnedAt117: null, binBatch117: null }))).toMatchObject({ status: 'applied' });
      expect(await binned(entityId)).toMatchObject({ binnedAt117: null, binBatch117: null });
    }
  });

  it('colaboradora no puede poner binBatch117 no nulo en create ni update; administradora sí (M2)', async () => {
    const admin = await newClient();
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    await env.DB.prepare(
      "INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[\"catalogo\"]')",
    ).bind(uid).run();
    const helper = await newClient(uid);
    const helperDevice = {
      id: helper.link.deviceId, code: helper.link.deviceCode, uid,
      role: 'colaboradora' as const, permissions: ['catalogo' as const],
    };
    const at = '2026-12-18T10:00:00.000Z';
    const fields = (patch: Fields = {}): Fields => ({
      createdBy: 'uid-ficticio',
      createdAt: '2026-11-13T18:00:00Z',
      name: 'Ramo ficticio',
      recipe: JSON.stringify([{ materialId: 'mat-ficticio', measure: 'unidad', qty: '1', alternatives: [] }]),
      active: true,
      favorite117: false,
      ...patch,
    });
    const create = (deviceId: string, entityId: string, patch: Fields): Operation => ({
      opId: crypto.randomUUID(),
      deviceId,
      entity: 'model',
      entityId,
      kind: 'create',
      fields: fields(patch),
      protocolVersion: PROTOCOL_VERSION,
    });
    const deniedCreate = await push(
      env,
      helperDevice,
      [create(helperDevice.id, id('mod'), { binnedAt117: at, binBatch117: 'lote-1' })],
      new QueryBudget(),
    );
    expect(deniedCreate.results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });

    const model = id('mod');
    const acceptedCreate = await push(
      env,
      deviceOf(admin),
      [create(admin.link.deviceId, model, { binnedAt117: at, binBatch117: 'lote-1' })],
      new QueryBudget(),
    );
    expect(acceptedCreate.results[0]).toMatchObject({ status: 'applied' });

    const deniedUpdate = await push(
      env,
      helperDevice,
      [{
        opId: crypto.randomUUID(),
        deviceId: helperDevice.id,
        entity: 'model',
        entityId: model,
        kind: 'update',
        fields: { binnedAt117: at, binBatch117: 'lote-1' },
        protocolVersion: PROTOCOL_VERSION,
      }],
      new QueryBudget(),
    );
    expect(deniedUpdate.results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });

    const acceptedUpdate = await push(
      env,
      deviceOf(admin),
      [{
        opId: crypto.randomUUID(),
        deviceId: admin.link.deviceId,
        entity: 'model',
        entityId: model,
        kind: 'update',
        fields: { binnedAt117: at, binBatch117: 'lote-1' },
        protocolVersion: PROTOCOL_VERSION,
      }],
      new QueryBudget(),
    );
    expect(acceptedUpdate.results[0]).toMatchObject({ status: 'applied' });
  });

  it('El veto de papelera impide a una colaboradora limpiar su propio bin reciente (m8)', async () => {
    const uid = `uid-${crypto.randomUUID()}`;
    await allow(uid);
    await env.DB.prepare(
      "INSERT INTO accounts (uid, role, status, permissions) VALUES (?, 'colaboradora', 'activa', '[\"catalogo\"]')",
    ).bind(uid).run();
    const helper = await newClient(uid);
    const helperDevice = {
      id: helper.link.deviceId, code: helper.link.deviceCode, uid,
      role: 'colaboradora' as const, permissions: ['catalogo' as const],
    };
    const seedDevice = { ...helperDevice, role: 'admin' as const };
    const at = '2026-12-18T10:00:00.000Z';
    const t0 = Date.parse(at);
    const fields = (): Fields => ({
      createdBy: 'uid-ficticio',
      createdAt: '2026-11-13T18:00:00Z',
      name: 'Ramo ficticio',
      recipe: JSON.stringify([{ materialId: 'mat-ficticio', measure: 'unidad', qty: '1', alternatives: [] }]),
      active: true,
      favorite117: false,
      binnedAt117: at,
    });
    const createBinned = async (entityId: string) => {
      const outcome = await push(
        env,
        seedDevice,
        [{
          opId: crypto.randomUUID(),
          deviceId: seedDevice.id,
          entity: 'model',
          entityId,
          kind: 'create',
          fields: fields(),
          protocolVersion: PROTOCOL_VERSION,
        }],
        new QueryBudget(),
        t0,
      );
      expect(outcome.results[0]).toMatchObject({ status: 'applied' });
    };
    const undo = (entityId: string, baseRevision?: number) => push(
      env,
      helperDevice,
      [{
        opId: crypto.randomUUID(),
        deviceId: helperDevice.id,
        entity: 'model',
        entityId,
        kind: 'update',
        fields: { binnedAt117: null, binBatch117: null },
        ...(baseRevision === undefined ? {} : { baseRevision }),
        protocolVersion: PROTOCOL_VERSION,
      }],
      new QueryBudget(),
      t0 + 1_000,
    );
    const readFields = async (entityId: string) => JSON.parse((await serverRecord('model', entityId))?.fields ?? '{}');

    const fresh = id('mod');
    await createBinned(fresh);
    const freshBefore = await readFields(fresh);
    expect((await undo(fresh, 1)).results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await readFields(fresh)).toEqual(freshBefore);

    const batchOnly = id('mod');
    await createBinned(batchOnly);
    const batchBefore = await readFields(batchOnly);
    const batchOutcome = await push(
      env,
      helperDevice,
      [{
        opId: crypto.randomUUID(),
        deviceId: helperDevice.id,
        entity: 'model',
        entityId: batchOnly,
        kind: 'update',
        fields: { binBatch117: null },
        baseRevision: 1,
        protocolVersion: PROTOCOL_VERSION,
      }],
      new QueryBudget(),
      t0 + 1_000,
    );
    expect(batchOutcome.results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });
    expect(await readFields(batchOnly)).toEqual(batchBefore);

    const stale = id('mod');
    await createBinned(stale);
    expect((await undo(stale, 0)).results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });

    const missing = id('mod');
    await createBinned(missing);
    expect((await undo(missing)).results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });

    const late = id('mod');
    await createBinned(late);
    const lateOutcome = await push(
      env,
      helperDevice,
      [{
        opId: crypto.randomUUID(),
        deviceId: helperDevice.id,
        entity: 'model',
        entityId: late,
        kind: 'update',
        fields: { binnedAt117: null, binBatch117: null },
        baseRevision: 1,
        protocolVersion: PROTOCOL_VERSION,
      }],
      new QueryBudget(),
      t0 + 8_001,
    );
    expect(lateOutcome.results[0]).toMatchObject({ status: 'invalid', reason: 'forbidden' });
  });

  it('acepta un folio repetido con sufijo y lo marca para revisión', async () => {
    const a = await newClient();
    const quote1 = id('quo');
    const quote2 = id('quo');
    const firstQuote = await acceptedQuote(a, quote1);
    const secondQuote = await acceptedQuote(a, quote2, 2000);
    const first = id('ord');
    await a.engine.createOrder(first, orderFields(a, quote1, firstQuote));
    await a.engine.sync();
    // Simulates app data restored from an old backup: the local folio counter goes back.
    await a.store.setMeta({ folioLocalHigh: '0', folioServerHigh: '0' });
    const second = id('ord');
    await a.engine.createOrder(second, orderFields(a, quote2, secondQuote));
    await a.engine.sync();
    const firstFolio = (await a.store.getRecord('order', first))?.fields.folio;
    const secondRecord = await a.store.getRecord('order', second);
    expect(secondRecord?.fields.folio).toBe(`${firstFolio}-B`);
    expect(secondRecord?.fields.folioReview).toBe(true);
  });

  describe('presentaciones de material con revisión (#611)', () => {
    const fixture = (colorId: string, label: string) => ({
      name: 'Material ficticio',
      colors: JSON.stringify([{ id: colorId, label: 'Rojo ficticio', hex: '#cc0000', active: true }]),
      presentations: JSON.stringify([{
        id: id('pre'),
        label,
        size: 'Grande',
        colorId,
        active: true,
        unitsPerPackage: 10,
        packagePriceCents: 2500,
      }]),
    });

    it('acepta dos cambios pendientes encadenados del mismo dispositivo', async () => {
      const a = await newClient();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.sync();
      const first = fixture(colorId, 'Lista ficticia uno');
      const second = fixture(colorId, 'Lista ficticia dos');
      await a.engine.update('material', material, { presentations: first.presentations });
      await a.engine.update('material', material, { presentations: second.presentations });
      const [one, two] = await a.store.listPending();
      expect(one?.op).toMatchObject({ baseRevision: 1, prevOpId: null });
      expect(two?.op).toMatchObject({ baseRevision: 1, prevOpId: one?.op.opId });
      const report = await a.engine.sync();
      expect(report).toMatchObject({ state: 'synced', conflicts: 0, pending: 0 });
      const stored = JSON.parse((await serverRecord('material', material))?.fields ?? '{}') as Fields;
      expect(JSON.parse(String(stored.presentations))).toEqual(JSON.parse(second.presentations));
    });

    it('rechaza el segundo cambio con la misma base sin borrar la lista anterior', async () => {
      const a = await newClient();
      const b = await newClient();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.sync();
      await b.engine.sync();
      const listA = fixture(colorId, 'Lista ficticia A');
      const listB = fixture(colorId, 'Lista ficticia B');
      await a.engine.update('material', material, { presentations: listA.presentations });
      await b.engine.update('material', material, { presentations: listB.presentations });
      expect((await a.engine.sync()).state).toBe('synced');
      const report = await b.engine.sync();
      expect(report.conflicts).toBe(1);
      const row = await env.DB.prepare('SELECT revision, updated_by, fields FROM records WHERE entity = ? AND id = ?')
        .bind('material', material).first<{ revision: number; updated_by: string | null; fields: string }>();
      expect(row?.revision).toBe(2);
      expect(row?.updated_by).toBe(a.link.deviceCode);
      expect(JSON.parse(String((JSON.parse(row?.fields ?? '{}') as Fields).presentations))).toEqual(JSON.parse(listA.presentations));
      expect(JSON.parse(String((await b.store.getRecord('material', material))?.fields.presentations))).toEqual(JSON.parse(listA.presentations));
    });

    it('rechaza una actualización de presentaciones sin revisión base, incluso null', async () => {
      const a = await newClient();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.sync();
      const before = await serverRecord('material', material);
      for (const presentations of [null, fixture(colorId, 'Lista ficticia sin revisión').presentations]) {
        const outcome = await push(env, deviceOf(a), [{
          opId: crypto.randomUUID(),
          deviceId: a.link.deviceId,
          entity: 'material',
          entityId: material,
          kind: 'update',
          fields: { presentations },
          protocolVersion: PROTOCOL_VERSION,
        }], new QueryBudget());
        expect(outcome.results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });
        const after = await serverRecord('material', material);
        expect(after?.revision).toBe(before?.revision);
        expect(after?.fields).toBe(before?.fields);
      }
    });

    it('rechaza la lista encadenada a un renombre ordinario y conserva la lista de B', async () => {
      const a = await newClient();
      const b = await newClient();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.sync();
      const listA = fixture(colorId, 'Lista ficticia A');
      const listB = fixture(colorId, 'Lista ficticia B');
      const bOutcome = await push(env, deviceOf(b), [{
        opId: crypto.randomUUID(),
        deviceId: b.link.deviceId,
        entity: 'material',
        entityId: material,
        kind: 'update',
        fields: { presentations: listB.presentations },
        baseRevision: 1,
        protocolVersion: PROTOCOL_VERSION,
      }], new QueryBudget());
      expect(bOutcome.results[0]).toMatchObject({ status: 'applied' });
      expect((await serverRecord('material', material))?.revision).toBe(2);

      const renameOpId = crypto.randomUUID();
      const outcome = await push(env, deviceOf(a), [
        {
          opId: renameOpId,
          deviceId: a.link.deviceId,
          entity: 'material',
          entityId: material,
          kind: 'update',
          fields: { name: 'Material ficticio renombrado' },
          protocolVersion: PROTOCOL_VERSION,
        },
        {
          opId: crypto.randomUUID(),
          deviceId: a.link.deviceId,
          entity: 'material',
          entityId: material,
          kind: 'update',
          fields: { presentations: listA.presentations },
          baseRevision: 1,
          prevOpId: renameOpId,
          protocolVersion: PROTOCOL_VERSION,
        },
      ], new QueryBudget());
      expect(outcome.results[0]).toMatchObject({ status: 'applied' });
      expect(outcome.results[1]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
      const row = await serverRecord('material', material);
      expect(row?.revision).toBe(3);
      const writer = await env.DB.prepare('SELECT updated_by FROM records WHERE entity = ? AND id = ?')
        .bind('material', material).first<{ updated_by: string | null }>();
      expect(writer?.updated_by).toBe(a.link.deviceCode);
      const stored = JSON.parse(String(row?.fields ?? '{}')) as Fields;
      expect(stored.name).toBe('Material ficticio renombrado');
      expect(JSON.parse(String(stored.presentations))).toEqual(JSON.parse(listB.presentations));
    });

    it('rechaza un prev ordinario aunque la base sea la revisión inmediata anterior', async () => {
      const a = await newClient();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      const listA = fixture(colorId, 'Lista ficticia A');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.sync();
      const renameOpId = crypto.randomUUID();
      const renamed = await push(env, deviceOf(a), [{
        opId: renameOpId,
        deviceId: a.link.deviceId,
        entity: 'material',
        entityId: material,
        kind: 'update',
        fields: { name: 'Material ficticio renombrado' },
        protocolVersion: PROTOCOL_VERSION,
      }], new QueryBudget());
      expect(renamed.results[0]).toMatchObject({ status: 'applied' });
      expect((await serverRecord('material', material))?.revision).toBe(2);

      for (const prevOpId of [renameOpId, crypto.randomUUID()]) {
        const outcome = await push(env, deviceOf(a), [{
          opId: crypto.randomUUID(),
          deviceId: a.link.deviceId,
          entity: 'material',
          entityId: material,
          kind: 'update',
          fields: { presentations: listA.presentations },
          baseRevision: 1,
          prevOpId,
          protocolVersion: PROTOCOL_VERSION,
        }], new QueryBudget());
        expect(outcome.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
        const row = await serverRecord('material', material);
        expect(row?.revision).toBe(2);
        const stored = JSON.parse(String(row?.fields ?? '{}')) as Fields;
        expect(JSON.parse(String(stored.presentations))).toEqual(JSON.parse(initial.presentations));
      }
    });

    it('acepta alta local y dos ediciones offline encadenadas antes del primer sync; el reintento no duplica', async () => {
      const a = await newClient();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      const first = fixture(colorId, 'Lista ficticia uno');
      const second = fixture(colorId, 'Lista ficticia dos');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.update('material', material, { presentations: first.presentations });
      await a.engine.update('material', material, { presentations: second.presentations });
      const pending = await a.store.listPending();
      expect(pending).toHaveLength(3);
      expect(pending[0]?.op).toMatchObject({ kind: 'create' });
      expect(pending[1]?.op).toMatchObject({ baseRevision: 0, prevOpId: pending[0]?.op.opId });
      expect(pending[2]?.op).toMatchObject({ baseRevision: 0, prevOpId: pending[1]?.op.opId });
      expect((await a.store.getRecord('material', material))?.revision).toBe(0);

      a.transport.faults = { beforeSend: 0, afterResponse: 1 };
      expect((await a.engine.sync()).state).toBe('offline');
      a.transport.faults = { beforeSend: 0, afterResponse: 0 };
      const report = await a.engine.sync();
      expect(report).toMatchObject({ state: 'synced', conflicts: 0, pending: 0 });
      const row = await serverRecord('material', material);
      expect(row?.revision).toBe(3);
      const stored = JSON.parse(String(row?.fields ?? '{}')) as Fields;
      expect(JSON.parse(String(stored.presentations))).toEqual(JSON.parse(second.presentations));
      const applied = await env.DB.prepare('SELECT COUNT(*) AS n FROM applied_ops WHERE entity = ? AND entity_id = ?')
        .bind('material', material).first<{ n: number }>();
      expect(applied?.n).toBe(3);
    });

    it('rechaza una lista con prev no válido aunque la base iguale la revisión vigente', async () => {
      const a = await newClient();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.sync();

      const renameOpId = crypto.randomUUID();
      const renamed = await push(env, deviceOf(a), [{
        opId: renameOpId,
        deviceId: a.link.deviceId,
        entity: 'material',
        entityId: material,
        kind: 'update',
        fields: { name: 'Material ficticio renombrado' },
        protocolVersion: PROTOCOL_VERSION,
      }], new QueryBudget());
      expect(renamed.results[0]).toMatchObject({ status: 'applied' });

      const snapshot = await serverRecord('material', material);
      expect(snapshot?.revision).toBe(2);
      const failedOpId = crypto.randomUUID();
      const failed = await push(env, deviceOf(a), [{
        opId: failedOpId,
        deviceId: a.link.deviceId,
        entity: 'material',
        entityId: material,
        kind: 'update',
        fields: { presentations: fixture(colorId, 'Lista ficticia fallida').presentations },
        protocolVersion: PROTOCOL_VERSION,
      }], new QueryBudget());
      expect(failed.results[0]).toMatchObject({ status: 'invalid', reason: 'missing_revision' });

      for (const prevOpId of [renameOpId, failedOpId]) {
        const outcome = await push(env, deviceOf(a), [{
          opId: crypto.randomUUID(),
          deviceId: a.link.deviceId,
          entity: 'material',
          entityId: material,
          kind: 'update',
          fields: { presentations: fixture(colorId, 'Lista ficticia rechazada').presentations },
          baseRevision: snapshot?.revision,
          prevOpId,
          protocolVersion: PROTOCOL_VERSION,
        }], new QueryBudget());
        expect(outcome.results[0]).toMatchObject({ status: 'conflict', reason: 'stale_revision' });
        const after = await serverRecord('material', material);
        expect(after?.revision).toBe(snapshot?.revision);
        expect(after?.fields).toBe(snapshot?.fields);
      }
    });

    it('acepta el reintento de un update normal como duplicado', async () => {
      const a = await newClient();
      const material = id('mat');
      await a.engine.create('material', material, materialFields({ name: 'Material ficticio' }));
      await a.engine.sync();
      const repeated: Operation = {
        opId: crypto.randomUUID(),
        deviceId: a.link.deviceId,
        entity: 'material',
        entityId: material,
        kind: 'update',
        fields: { name: 'Material ficticio actualizado' },
        protocolVersion: PROTOCOL_VERSION,
      };
      expect((await push(env, deviceOf(a), [repeated], new QueryBudget())).results[0]).toMatchObject({ status: 'applied' });
      expect((await push(env, deviceOf(a), [repeated], new QueryBudget())).results[0]).toMatchObject({ status: 'duplicate' });
      const row = await serverRecord('material', material);
      expect(row?.revision).toBe(2);
      const stored = JSON.parse(String(row?.fields ?? '{}')) as Fields;
      expect(stored.name).toBe('Material ficticio actualizado');
    });

    it.each(['normal', 'batch'] as const)(
      'reconstruye la lista autoritativa tras ACK perdido y prefijo sin autorizar la base optimista (%s)',
      async (mode) => {
        const a = await newClient();
        const b = await newClient();
        const base = a.transport;
        let nextPush: 'normal' | 'prefix' | 'offline' = 'normal';
        const transport: Transport = {
          async push(request) {
            if (nextPush === 'offline') throw new NetworkError();
            if (nextPush === 'prefix') {
              nextPush = 'offline';
              return base.push({ ...request, ops: request.ops.slice(0, 1) });
            }
            return base.push(request);
          },
          pull: (cursor, epoch, receipts) => base.pull(cursor, epoch, receipts),
        };
        const engine = new SyncEngine(
          a.store,
          transport,
          { deviceId: a.link.deviceId, deviceCode: a.link.deviceCode },
          () => crypto.randomUUID(),
        );
        const material = id('mat');
        const colorId = id('col');
        const initial = fixture(colorId, 'Lista ficticia inicial');
        const listP1 = fixture(colorId, 'Lista ficticia P1');
        const listB = fixture(colorId, 'Lista ficticia B');
        const listP2 = fixture(colorId, 'Lista ficticia P2');
        await engine.create('material', material, materialFields(initial));
        await engine.sync();
        await b.engine.sync();

        await engine.update('material', material, { presentations: listP1.presentations });
        const rename = await engine.update('material', material, { name: 'Material ficticio renombrado' });
        await b.engine.update('material', material, { presentations: listB.presentations });
        expect((await b.engine.sync()).state).toBe('synced');

        // P1 conflicts and R applies rev3 on the Worker, but the ACK is lost.
        a.transport.faults = { beforeSend: 0, afterResponse: 1 };
        expect((await engine.sync()).state).toBe('offline');
        a.transport.faults = { beforeSend: 0, afterResponse: 0 };
        expect((await serverRecord('material', material))?.revision).toBe(3);

        // Retry answers only P1's conflict as a prefix; the next push fails before retrying R.
        nextPush = 'prefix';
        expect((await engine.sync()).state).toBe('offline');
        expect((await a.store.listPending()).map(({ op }) => op.opId)).toEqual([rename.opId]);
        expect(await a.store.getRecord('material', material)).toMatchObject({
          revision: 3,
          fields: { name: 'Material ficticio renombrado', presentations: listB.presentations },
        });

        let nextOp: Operation;
        if (mode === 'normal') {
          nextOp = await engine.update('material', material, { presentations: listP2.presentations });
        } else {
          await engine.materialBatch117(
            () => [{ id: material, create: false, fields: { presentations: listP2.presentations } }],
            {},
            () => true,
          );
          nextOp = (await a.store.listPending()).at(-1)!.op;
        }
        // A pending rename is kept as the predecessor; the Worker refuses the unproven chain even with base 3.
        expect(nextOp).toMatchObject({ baseRevision: 3, prevOpId: rename.opId });
        nextPush = 'normal';
        expect((await engine.sync()).state).toBe('synced');
        expect(await a.store.listPending()).toEqual([]);
        const kept = await serverRecord('material', material);
        expect(kept?.revision).toBe(3);
        const keptFields = JSON.parse(String(kept?.fields ?? '{}')) as Fields;
        expect(JSON.parse(String(keptFields.presentations))).toEqual(JSON.parse(listB.presentations));
        expect(await a.store.getRecord('material', material)).toMatchObject({
          revision: 3,
          fields: { presentations: listB.presentations },
        });
        const conflicts = await a.store.listConflicts();
        expect(conflicts.find(({ opId }) => opId === nextOp.opId)).toMatchObject({
          op: { opId: nextOp.opId, fields: { presentations: listP2.presentations } },
        });

        // Seeing the remote state without pending ops allows a new list from the authoritative revision.
        const listP3 = fixture(colorId, 'Lista ficticia P3');
        let acceptedOp: Operation;
        if (mode === 'normal') {
          acceptedOp = await engine.update('material', material, { presentations: listP3.presentations });
        } else {
          await engine.materialBatch117(
            () => [{ id: material, create: false, fields: { presentations: listP3.presentations } }],
            {},
            () => true,
          );
          acceptedOp = (await a.store.listPending()).at(-1)!.op;
        }
        expect(acceptedOp).toMatchObject({ baseRevision: 3, prevOpId: null });
        expect((await engine.sync()).state).toBe('synced');
        expect(await a.store.listPending()).toEqual([]);
        const row = await serverRecord('material', material);
        expect(row?.revision).toBe(4);
        const stored = JSON.parse(String(row?.fields ?? '{}')) as Fields;
        expect(JSON.parse(String(stored.presentations))).toEqual(JSON.parse(listP3.presentations));
      },
    );

    it.each([
      ['normal', 'duplicate'],
      ['normal', 'invalid'],
      ['batch', 'duplicate'],
      ['batch', 'invalid'],
    ] as const)(
      'reintento de prefijos conserva la lista B y deja P3 en conflicto con su parche (%s, R2 %s)',
      async (mode, r2Mode) => {
        const a = await newClient();
        const b = await newClient();
        const base = a.transport;
        let phase: 'normal' | 'lost' | 'prefix1' | 'prefix2' | 'offline' = 'normal';
        const transport: Transport = {
          async push(request) {
            if (phase === 'lost') {
              await base.push(request);
              throw new NetworkError();
            }
            if (phase === 'prefix1') {
              phase = 'prefix2';
              return base.push({ ...request, ops: request.ops.slice(0, 1) });
            }
            if (phase === 'prefix2') {
              phase = 'offline';
              return base.push({ ...request, ops: request.ops.slice(0, 1) });
            }
            if (phase === 'offline') throw new NetworkError();
            return base.push(request);
          },
          pull: (cursor, epoch, receipts) => base.pull(cursor, epoch, receipts),
        };
        const engine = new SyncEngine(
          a.store,
          transport,
          { deviceId: a.link.deviceId, deviceCode: a.link.deviceCode },
          () => crypto.randomUUID(),
        );
        const material = id('mat');
        const colorId = id('col');
        const initial = fixture(colorId, 'Lista ficticia inicial');
        const listP1 = fixture(colorId, 'Lista ficticia P1');
        const listP2 = fixture(colorId, 'Lista ficticia P2');
        const listP3 = fixture(colorId, 'Lista ficticia P3');
        const listP4 = fixture(colorId, 'Lista ficticia P4');
        const listB = fixture(colorId, 'Lista ficticia B');
        await engine.create('material', material, materialFields(initial));
        await engine.sync();
        await b.engine.sync();

        const p1 = await engine.update('material', material, { presentations: listP1.presentations });
        const r1 = await engine.update('material', material, { name: 'Material ficticio R1' });
        const p2 = await engine.update('material', material, { presentations: listP2.presentations });
        const r2 = await engine.update('material', material, r2Mode === 'duplicate' ? { notes: 'Nota R2' } : { notes: 'x'.repeat(501) });
        expect(p1).toMatchObject({ baseRevision: 1, prevOpId: null });
        expect(p2).toMatchObject({ baseRevision: 1, prevOpId: r1.opId });
        const pendingBefore = await a.store.listPending();
        expect(pendingBefore.map(({ op }) => op.opId)).toEqual([p1.opId, r1.opId, p2.opId, r2.opId]);

        // B wins revision 2 with its own list.
        await b.engine.update('material', material, { presentations: listB.presentations });
        expect((await b.engine.sync()).state).toBe('synced');
        expect((await serverRecord('material', material))?.revision).toBe(2);

        // A's first push applies R1/R2 and rejects P1/P2 on the Worker, but its ACK is lost.
        phase = 'lost';
        expect((await engine.sync()).state).toBe('offline');
        // Retry receives only P1's conflict, then only R1's duplicate, then fails before P2/R2.
        phase = 'prefix1';
        expect((await engine.sync()).state).toBe('offline');
        expect((await a.store.listPending()).map(({ op }) => op.opId)).toEqual([p2.opId, r2.opId]);
        expect(await a.store.getRecord('material', material)).toMatchObject({ revision: 1 });

        // A adds P3 from the old view while R2 is still pending.
        let p3: Operation;
        if (mode === 'normal') {
          p3 = await engine.update('material', material, { presentations: listP3.presentations });
        } else {
          await engine.materialBatch117(
            () => [{ id: material, create: false, fields: { presentations: listP3.presentations } }],
            {},
            () => true,
          );
          p3 = (await a.store.listPending()).at(-1)!.op;
        }
        expect(p3).toMatchObject({ baseRevision: 1, prevOpId: r2.opId });

        phase = 'normal';
        expect((await engine.sync()).state).toBe('synced');
        expect(await a.store.listPending()).toEqual([]);
        const authoritative = r2Mode === 'duplicate' ? 4 : 3;
        const kept = await serverRecord('material', material);
        expect(kept?.revision).toBe(authoritative);
        const keptFields = JSON.parse(String(kept?.fields ?? '{}')) as Fields;
        expect(JSON.parse(String(keptFields.presentations))).toEqual(JSON.parse(listB.presentations));
        expect(await a.store.getRecord('material', material)).toMatchObject({
          revision: authoritative,
          fields: { presentations: listB.presentations },
        });
        expect((await a.store.listConflicts()).find(({ opId }) => opId === p3.opId)).toMatchObject({
          op: { opId: p3.opId, fields: { presentations: listP3.presentations } },
        });
        if (r2Mode === 'invalid') {
          expect(await a.store.listFailed()).toMatchObject([{ op: { opId: r2.opId } }]);
          await engine.discardFailed(r2.opId);
          expect(await a.store.listFailed()).toEqual([]);
        } else {
          expect(await a.store.listFailed()).toEqual([]);
        }

        // Seeing the remote state with nothing pending accepts a new list from the authoritative revision.
        let p4: Operation;
        if (mode === 'normal') {
          p4 = await engine.update('material', material, { presentations: listP4.presentations });
        } else {
          await engine.materialBatch117(
            () => [{ id: material, create: false, fields: { presentations: listP4.presentations } }],
            {},
            () => true,
          );
          p4 = (await a.store.listPending()).at(-1)!.op;
        }
        expect(p4).toMatchObject({ baseRevision: authoritative, prevOpId: null });
        expect((await engine.sync()).state).toBe('synced');
        expect(await a.store.listPending()).toEqual([]);
        const applied = await serverRecord('material', material);
        expect(applied?.revision).toBe(authoritative + 1);
        const appliedFields = JSON.parse(String(applied?.fields ?? '{}')) as Fields;
        expect(JSON.parse(String(appliedFields.presentations))).toEqual(JSON.parse(listP4.presentations));
      },
    );

    it('prueba la cadena con la fila de change_log anclada al registro y sin meta por insumo', async () => {
      const a = await newClient();
      const metaBefore = await env.DB.prepare('SELECT key, value FROM meta ORDER BY key').all<{ key: string; value: string }>();
      const material = id('mat');
      const colorId = id('col');
      const initial = fixture(colorId, 'Lista ficticia inicial');
      await a.engine.create('material', material, materialFields(initial));
      await a.engine.sync();
      const logAt = async () => {
        const record = await env.DB.prepare('SELECT seq FROM records WHERE entity = ? AND id = ?')
          .bind('material', material).first<{ seq: number }>();
        const log = await env.DB.prepare('SELECT seq, entity, entity_id, actor, kind FROM change_log WHERE seq = ?')
          .bind(record?.seq).first<{ seq: number; entity: string; entity_id: string; actor: string; kind: string }>();
        return { record, log };
      };
      let anchored = await logAt();
      expect(anchored.log).toEqual({
        seq: anchored.record?.seq,
        entity: 'material',
        entity_id: material,
        actor: a.link.deviceCode,
        kind: 'create',
      });

      await a.engine.update('material', material, { name: 'Material ficticio renombrado' });
      await a.engine.sync();
      anchored = await logAt();
      expect(anchored.log?.kind).toBe('update');

      const listed = fixture(colorId, 'Lista ficticia actualizada');
      await a.engine.update('material', material, { presentations: listed.presentations });
      await a.engine.sync();
      anchored = await logAt();
      expect(anchored.log).toEqual({
        seq: anchored.record?.seq,
        entity: 'material',
        entity_id: material,
        actor: a.link.deviceCode,
        kind: 'update_presentations',
      });
      const rawLog = await env.DB.prepare('SELECT * FROM change_log WHERE seq = ?').bind(anchored.record?.seq).first();
      expect(JSON.stringify(rawLog ?? {})).not.toContain('Lista ficticia actualizada');
      expect(JSON.stringify(rawLog ?? {})).not.toContain(String(listed.presentations));
      const metaAfter = await env.DB.prepare('SELECT key, value FROM meta ORDER BY key').all<{ key: string; value: string }>();
      expect(metaAfter.results).toEqual(metaBefore.results);
      const oldProof = await env.DB.prepare('SELECT COUNT(*) AS n FROM meta WHERE key = ?')
        .bind(`material_presentations_117:${material}`).first<{ n: number }>();
      expect(oldProof?.n).toBe(0);
    });
  });
});
