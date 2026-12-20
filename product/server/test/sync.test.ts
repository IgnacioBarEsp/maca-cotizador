import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { consumedCostCents } from '../../shared/src/domain/material-presentations';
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
});
