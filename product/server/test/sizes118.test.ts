import { env } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { validateRecord } from '../../shared/src/domain/dictionary';
import { PROTOCOL_VERSION, type Fields, type Operation } from '../../shared/src/protocol/types';
import { QueryBudget } from '../src/db-budget';
import { push } from '../src/sync';
import { deviceOf, newClient, serverRecord, type TestClient } from './helpers';

const id = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

function operation(client: TestClient, entityId: string, kind: Operation['kind'], fields: Fields): Operation {
  return {
    opId: crypto.randomUUID(), deviceId: client.link.deviceId, entity: 'model', entityId,
    kind, fields, protocolVersion: PROTOCOL_VERSION,
  };
}

async function pushOne(client: TestClient, op: Operation) {
  const outcome = await push(env, deviceOf(client), [op], new QueryBudget(1000));
  return outcome.results[0];
}

const line = (materialId: string, qty: string) => ({ materialId, measure: 'unidad', qty, alternatives: [] });

const variantsWith = (hidden: unknown): string => JSON.stringify([
  {
    id: 'v-chico', label: 'Chico', multiplier: '1', recipe117: [line('m-rosa', '2')],
    sizes118: { version: 1, hidden },
  },
  { id: 'v-base', label: 'Base', multiplier: '1', recipe117: [line('m-rosa', '4')] },
]);

const fullModel = (patch: Fields = {}): Fields => ({
  createdBy: 'uid-ficticio',
  createdAt: '2026-11-13T18:00:00Z',
  name: 'Ramo ficticio',
  recipe: JSON.stringify([line('m-rosa', '1')]),
  variants: variantsWith([{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }]),
  sizeName: 'Mediano',
  active: true,
  ...patch,
});

const fieldsOf = async (entityId: string): Promise<Fields> => {
  const row = await serverRecord('model', entityId);
  return JSON.parse(String(row?.fields ?? '{}')) as Fields;
};

const readVariants = async (entityId: string) => {
  const fields = await fieldsOf(entityId);
  return JSON.parse(String(fields.variants ?? '[]')) as Array<Record<string, unknown>>;
};

describe('sizes118 en el Worker y D1 (#649)', () => {
  it('guarda el contrato aditivo y recupera los ocultos si un escritor v1.17 omite la clave', async () => {
    const a = await newClient();
    const model = id('mod');
    expect(await pushOne(a, operation(a, model, 'create', fullModel()))).toMatchObject({ status: 'applied' });
    const storedFields = await fieldsOf(model);
    const storedVariants = JSON.parse(String(storedFields.variants)) as Array<Record<string, unknown>>;
    expect(storedVariants[0]?.sizes118).toEqual({
      version: 1,
      hidden: [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }],
    });
    expect(Object.hasOwn(storedFields, 'sizes118')).toBe(false);

    // Escritor v1.17: reconstruye variants sin sizes118, conserva receta, receta por talla y tamaño.
    const legacyVariants = JSON.stringify([
      { id: 'v-chico', label: 'Chico', multiplier: '1', recipe117: [line('m-rosa', '2')] },
      { id: 'v-base', label: 'Base', multiplier: '1', recipe117: [line('m-rosa', '4')] },
    ]);
    const legacy = operation(a, model, 'update', {
      variants: legacyVariants,
      name: 'Ramo legado',
      sizeName: 'Chico legado',
      active: false,
    });
    expect(await pushOne(a, legacy)).toMatchObject({ status: 'applied' });
    const recoveredRow = await serverRecord('model', model);
    const recoveredFields = JSON.parse(String(recoveredRow?.fields)) as Fields;
    expect(validateRecord('model', recoveredFields)).toBeNull();
    expect(recoveredFields.name).toBe('Ramo legado');
    expect(recoveredFields.sizeName).toBe('Chico legado');
    expect(recoveredFields.active).toBe(false);
    expect(recoveredFields.recipe).toBe(JSON.stringify([line('m-rosa', '1')]));
    const recovered = JSON.parse(String(recoveredFields.variants)) as Array<Record<string, unknown>>;
    expect(recovered[0]?.sizes118).toEqual({
      version: 1,
      hidden: [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }],
    });
    expect(recovered[0]?.recipe117).toEqual([line('m-rosa', '2')]);
    expect(recovered[1]?.recipe117).toEqual([line('m-rosa', '4')]);
    expect(recovered.filter((variant) => Object.hasOwn(variant, 'sizes118'))).toHaveLength(1);

    // Reintento idempotente del mismo opId no reescribe ni duplica.
    expect(await pushOne(a, legacy)).toMatchObject({ status: 'duplicate' });
    expect(await readVariants(model)).toEqual(recovered);
  });

  it('desocultar con lista vacía es explícito y manda sobre la recuperación', async () => {
    const a = await newClient();
    const model = id('mod');
    await pushOne(a, operation(a, model, 'create', fullModel()));
    const clear = operation(a, model, 'update', { variants: variantsWith([]) });
    expect(await pushOne(a, clear)).toMatchObject({ status: 'applied' });
    const stored = await readVariants(model);
    expect(stored[0]?.sizes118).toEqual({ version: 1, hidden: [] });
    // Una actualización legada posterior ya no re-oculta lo desocultado explícitamente.
    const legacyAfterClear = JSON.stringify(stored.map(({ id: variantId, label, multiplier, recipe117 }) => ({
      id: variantId, label, multiplier, ...(recipe117 !== undefined ? { recipe117 } : {}),
    })));
    expect(await pushOne(a, operation(a, model, 'update', { variants: legacyAfterClear }))).toMatchObject({ status: 'applied' });
    expect((await readVariants(model))[0]?.sizes118).toBeUndefined();
  });

  it('si el escritor legado borra todas las variantes con el base oculto, el base queda visible', async () => {
    const a = await newClient();
    const model = id('mod');
    const baseHidden = fullModel({
      variants: JSON.stringify([
        {
          id: 'v-chico', label: 'Chico', multiplier: '1', recipe117: [line('m-rosa', '2')],
          sizes118: { version: 1, hidden: [{ kind: 'base' }] },
        },
      ]),
    });
    expect(await pushOne(a, operation(a, model, 'create', baseHidden))).toMatchObject({ status: 'applied' });
    expect(await pushOne(a, operation(a, model, 'update', {
      variants: JSON.stringify([{ id: 'v-chico', label: 'Chico', multiplier: '1', recipe117: [line('m-rosa', '2')] }]),
    }))).toMatchObject({ status: 'applied' });
    const recovered = await readVariants(model);
    expect(recovered[0]?.sizes118).toEqual({ version: 1, hidden: [{ kind: 'base' }] });

    expect(await pushOne(a, operation(a, model, 'update', { variants: '[]' }))).toMatchObject({ status: 'applied' });
    const emptyFields = await fieldsOf(model);
    expect(emptyFields.variants).toBe('[]');
    expect(validateRecord('model', emptyFields)).toBeNull();
  });

  it('rechaza contratos malformados y el que ocultaría todas las tallas sin escribir', async () => {
    const a = await newClient();
    const badModel = id('mod');
    const allHidden = variantsWith([
      { kind: 'base' },
      { kind: 'variant', id: 'v-chico' },
      { kind: 'variant', id: 'v-base' },
    ]);
    const createBad = await pushOne(a, operation(a, badModel, 'create', fullModel({ variants: allHidden })));
    expect(createBad).toMatchObject({ status: 'invalid', reason: 'bad_fields:variants:sizes118' });
    expect(await serverRecord('model', badModel)).toBeNull();

    const malformed = variantsWith([{ kind: 'variant', id: '' }]);
    const malformedCreate = await pushOne(a, operation(a, id('mod'), 'create', fullModel({ variants: malformed })));
    expect(malformedCreate).toMatchObject({ status: 'invalid' });
    expect(malformedCreate && 'reason' in malformedCreate ? malformedCreate.reason : '').toMatch(/^bad_fields:variants/);

    const good = id('mod');
    await pushOne(a, operation(a, good, 'create', fullModel()));
    const rejected = await pushOne(a, operation(a, good, 'update', { variants: allHidden }));
    expect(rejected).toMatchObject({ status: 'invalid', reason: 'bad_fields:variants:sizes118' });
    const storedVariants = await readVariants(good);
    expect(storedVariants[0]?.sizes118).toEqual({
      version: 1,
      hidden: [{ kind: 'base' }, { kind: 'variant', id: 'v-chico' }],
    });
  });
});
