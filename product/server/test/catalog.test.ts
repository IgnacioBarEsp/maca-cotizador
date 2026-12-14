import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../shared/src/domain/seed';
import { PROTOCOL_VERSION, type EntityName, type Fields, type Operation, type OperationKind } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import { PULL_PAGE_MAX_BYTES, pullBody, push } from '../src/sync';
import { deviceOf, materialFields, newClient, serverRecord, type TestClient } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

function operation(client: TestClient, entity: EntityName, entityId: string, kind: OperationKind, fields: Fields): Operation {
  return { opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity, entityId, kind, fields, protocolVersion: PROTOCOL_VERSION };
}

async function pushOne(client: TestClient, op: Operation) {
  const outcome = await push(env, deviceOf(client), [op], new QueryBudget(1000));
  return outcome.results[0];
}

const line = (materialId: string) => ({ materialId, measure: 'unidad', qty: '3', alternatives: [], note: 'nota de color ficticia' });
const modelFields = (patch: Fields = {}): Fields => ({
  createdBy: 'uid-ficticio',
  createdAt: '2026-11-13T18:00:00Z',
  name: 'Ramo ficticio',
  recipe: JSON.stringify([line('m-rosa')]),
  active: true,
  ...patch,
});

describe('catálogo en el Worker (D-044, 10-data-model §8)', () => {
  it('la migración siembra setting/global igual a la semilla del código', async () => {
    const row = await serverRecord('setting', SETTING_ID);
    expect(row).not.toBeNull();
    expect(JSON.parse(row?.fields ?? '{}')).toEqual(SEED_SETTINGS);
  });

  it('un dispositivo nuevo recibe los ajustes sembrados con el factor base ×2.6', async () => {
    const a = await newClient();
    await a.engine.sync();
    const setting = await a.store.getRecord('setting', SETTING_ID);
    const factors = JSON.parse(String(setting?.fields.factors)) as { multiplier: string; isBase: boolean }[];
    expect(factors.find((factor) => factor.isBase)?.multiplier).toBe('2.6');
  });

  it('el vínculo devuelve el uid de la usuaria para createdBy', async () => {
    const a = await newClient();
    expect(a.link.uid).toMatch(/^uid-/);
  });

  it('rechaza un material que no cumple el diccionario y uno con un campo desconocido', async () => {
    const a = await newClient();
    const bad = await pushOne(a, operation(a, 'material', id('mat'), 'create', materialFields({ kind: 'planta' })));
    expect(bad).toMatchObject({ status: 'invalid', reason: 'bad_fields:kind:enumeración' });
    const unknown = await pushOne(a, operation(a, 'material', id('mat'), 'create', materialFields({ costoInterno: 1 })));
    expect(unknown).toMatchObject({ status: 'invalid', reason: 'bad_fields:costoInterno:desconocido' });
  });

  it('valida el registro resultante de una edición, no solo el cambio', async () => {
    const a = await newClient();
    const material = id('mat');
    expect(await pushOne(a, operation(a, 'material', material, 'create', materialFields()))).toMatchObject({ status: 'applied' });
    const result = await pushOne(a, operation(a, 'material', material, 'update', { unitsPerPackage: 0 }));
    expect(result).toMatchObject({ status: 'invalid', reason: 'bad_fields:unitsPerPackage:entero' });
    expect(JSON.parse((await serverRecord('material', material))?.fields ?? '{}').unitsPerPackage).toBe(1);
  });

  it('no deja cambiar el autor de un material', async () => {
    const a = await newClient();
    const material = id('mat');
    await pushOne(a, operation(a, 'material', material, 'create', materialFields()));
    const result = await pushOne(a, operation(a, 'material', material, 'update', { createdBy: 'otra-cuenta' }));
    expect(result).toMatchObject({ status: 'invalid', reason: 'immutable_field:createdBy' });
    expect(JSON.parse((await serverRecord('material', material))?.fields ?? '{}').createdBy).toBe('uid-ficticio');
  });

  it('setting solo admite update: no se crea ni se borra desde un dispositivo', async () => {
    const a = await newClient();
    expect(await pushOne(a, operation(a, 'setting', SETTING_ID, 'delete', {}))).toMatchObject({ status: 'invalid', reason: 'kind_not_allowed' });
    expect(await pushOne(a, operation(a, 'setting', id('set'), 'create', SEED_SETTINGS))).toMatchObject({ status: 'invalid', reason: 'kind_not_allowed' });
    expect(await pushOne(a, operation(a, 'setting', SETTING_ID, 'update', { depositPercent: 60 }))).toMatchObject({ status: 'applied' });
    expect(await pushOne(a, operation(a, 'setting', SETTING_ID, 'update', { depositPercent: 130 }))).toMatchObject({ status: 'invalid' });
    // Restores the seed for the other tests.
    await pushOne(a, operation(a, 'setting', SETTING_ID, 'update', { depositPercent: 50 }));
  });

  it('acepta una receta de 60 líneas, mayor que el límite de 2000 caracteres del spike', async () => {
    const a = await newClient();
    const recipe = JSON.stringify(Array.from({ length: 60 }, (_, index) => line(`m-${index}`)));
    expect(recipe.length).toBeGreaterThan(2000);
    expect(await pushOne(a, operation(a, 'model', id('mod'), 'create', modelFields({ recipe })))).toMatchObject({ status: 'applied' });
  });

  it('rechaza un modelo con una receta vacía y uno de más de 60 líneas', async () => {
    const a = await newClient();
    expect(await pushOne(a, operation(a, 'model', id('mod'), 'create', modelFields({ recipe: '[]' })))).toMatchObject({ status: 'invalid', reason: 'bad_fields:recipe:lista' });
    const tooLong = JSON.stringify(Array.from({ length: 61 }, (_, index) => line(`m-${index}`)));
    expect(await pushOne(a, operation(a, 'model', id('mod'), 'create', modelFields({ recipe: tooLong })))).toMatchObject({ status: 'invalid' });
  });

  it('acepta el nombre del tamaño de la receta, opcional, y rechaza uno vacío o largo (#359)', async () => {
    const a = await newClient();
    expect(await pushOne(a, operation(a, 'model', id('mod'), 'create', modelFields({ sizeName: 'Grande' })))).toMatchObject({ status: 'applied' });
    expect(await pushOne(a, operation(a, 'model', id('mod'), 'create', modelFields()))).toMatchObject({ status: 'applied' });
    expect(await pushOne(a, operation(a, 'model', id('mod'), 'create', modelFields({ sizeName: '  ' })))).toMatchObject({ status: 'invalid', reason: expect.stringContaining('bad_fields:sizeName') });
    expect(await pushOne(a, operation(a, 'model', id('mod'), 'create', modelFields({ sizeName: 'x'.repeat(500) })))).toMatchObject({ status: 'invalid', reason: expect.stringContaining('bad_fields:sizeName') });
  });

  it('una página de pull no pasa de 256 KB en UTF-8 y el dispositivo recibe todos los registros', async () => {
    const a = await newClient();
    const created: string[] = [];
    for (let index = 0; index < 30; index += 1) {
      const model = id('mod');
      // About 14 KB per record in UTF-8, under the 16 KB per JSON field: "ñ" takes two bytes, so a page cut by
      // characters would pass 256 KB.
      const recipe = JSON.stringify(Array.from({ length: 60 }, (_, n) => ({ ...line(`m-${index}-${n}-${'x'.repeat(20)}`), note: 'ñ'.repeat(70) })));
      const result = await pushOne(a, operation(a, 'model', model, 'create', modelFields({ recipe })));
      expect(result?.status).toBe('applied');
      created.push(model);
    }
    let cursor = 0;
    let pages = 0;
    const seen = new Set<string>();
    for (;;) {
      const body = await pullBody(env, deviceOf(a), cursor, String((await env.DB.prepare("SELECT value FROM meta WHERE key = 'epoch'").first<{ value: string }>())?.value));
      const page = JSON.parse(body) as { records: { id: string; fields: Fields }[]; nextCursor: number; hasMore: boolean };
      const fieldsBytes = page.records.reduce((sum, record) => sum + new TextEncoder().encode(JSON.stringify(record.fields)).length, 0);
      expect(page.records.length === 1 || fieldsBytes <= PULL_PAGE_MAX_BYTES).toBe(true);
      for (const record of page.records) seen.add(record.id);
      pages += 1;
      cursor = page.nextCursor;
      if (!page.hasMore) break;
    }
    expect(pages).toBeGreaterThan(1);
    for (const model of created) expect(seen.has(model)).toBe(true);
  });
});
