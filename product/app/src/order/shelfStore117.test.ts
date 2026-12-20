import { afterEach, describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS, SETTING_ID } from '../../../shared/src/domain/seed';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { UnlinkedTransport } from '../sync/http-transport';
import type { CatalogDeps } from '../catalog/repository';
import { loadPurchases117, savePurchases117 } from './shelfStore117';
import { FUTURE_TRIM_MS_541 } from './purchases117';
import {
  encodeStock541,
  formatStockKey541,
  parseStockKey541,
  readStock541,
} from '../../../shared/src/domain/shelf117';
import { encodeBooking117, readBooking117 } from '../../../shared/src/domain/booking-fields117';
import { normalizeExtras545 } from '../../../shared/src/domain/additions117';
import type { Extra545 } from '../../../shared/src/domain/additions117';

// El registro de pedido de esta prueba es un fixture mínimo de #612; el
// diccionario se delega intacto para cualquier otro registro.
vi.mock('../../../shared/src/domain/dictionary', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../shared/src/domain/dictionary')>();
  const validateRecord: typeof actual.validateRecord = (entity, fields) =>
    entity === 'order' &&
    (fields as Record<string, unknown>)['quoteId'] === 'cotizacion-extra-612'
      ? null
      : actual.validateRecord(entity, fields);
  return { ...actual, validateRecord };
});

function allow(): boolean {
  return true;
}

function makeDeps(author = 'local'): CatalogDeps {
  const store = new MemoryRecordStore();
  let next = 0;
  const newId = () => `id-${++next}`;
  const engine = new SyncEngine(
    store,
    new UnlinkedTransport(),
    { deviceId: 'local', deviceCode: 'L0' },
    newId,
  );
  return {
    store,
    engine,
    author,
    now: () => '2026-12-18T12:00:00.000Z',
    newId,
  };
}

async function seed(d: CatalogDeps, revision = 1): Promise<void> {
  await d.store.applyPullPage(
    [
      {
        entity: 'setting',
        id: SETTING_ID,
        revision,
        lastOpId: null,
        updatedBy: null,
        seq: revision,
        deleted: false,
        fields: { ...SEED_SETTINGS },
      },
    ],
    {},
  );
}

async function seedWithShelf(d: CatalogDeps, shelf117: string): Promise<void> {
  await d.store.applyPullPage(
    [
      {
        entity: 'setting',
        id: SETTING_ID,
        revision: 1,
        lastOpId: null,
        updatedBy: null,
        seq: 1,
        deleted: false,
        fields: { ...SEED_SETTINGS, shelf117 },
      },
    ],
    {},
  );
}

function materialWithPresentations(
  revision: number,
  seq: number,
  presentations: readonly Record<string, unknown>[],
) {
  return {
    entity: 'material' as const,
    id: 'rosa',
    revision,
    lastOpId: null,
    updatedBy: null,
    seq,
    deleted: false,
    fields: {
      name: 'Rosa',
      kind: 'flor',
      recipeUnit: 'tallo',
      packagePriceCents: 1000,
      unitsPerPackage: 10,
      seasonPriceCents: null,
      applyFactor: false,
      active: true,
      presentations: JSON.stringify(presentations),
    },
  };
}

describe('shelfStore117', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('persiste el modo y deja una sola operación pendiente con shelf117 y baseRevision 1', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    expect(base.raw).toBeNull();
    expect(base.stock.modes).toEqual([]);

    const saved = await savePurchases117(d, allow, base, {
      kind: 'mode',
      mode: 'Manual',
    });
    expect(typeof saved.raw).toBe('string');

    const reloaded = await loadPurchases117(d, allow);
    expect(reloaded.raw).toBe(saved.raw);
    expect(reloaded.stock.modes[reloaded.stock.modes.length - 1]?.[1]).toBe(
      'Manual',
    );

    const pending = await d.store.listPending();
    expect(pending).toHaveLength(1);
    const op = pending.at(-1)?.op;
    if (!op) throw new Error('missing pending operation');
    expect(op.baseRevision).toBe(1);
    expect(Object.keys(op.fields)).toEqual(['shelf117']);
    expect(typeof op.fields['shelf117']).toBe('string');
  });

  it('no encadena el inventario a un depósito global pendiente', async () => {
    const d = makeDeps();
    await seed(d);

    await d.engine.update('setting', SETTING_ID, { depositPercent: 40 });
    const stale = await loadPurchases117(d, allow);
    await savePurchases117(d, allow, stale, { kind: 'mode', mode: 'Manual' });

    const firstPending = await d.store.listPending();
    const firstShelfOp = firstPending.at(-1)?.op;
    if (!firstShelfOp) throw new Error('missing pending operation');
    expect(firstShelfOp.prevOpId).toBeNull();

    const refreshed = await loadPurchases117(d, allow);
    await savePurchases117(d, allow, refreshed, { kind: 'mode', mode: 'Al entregar' });

    const secondPending = await d.store.listPending();
    const secondShelfOp = secondPending.at(-1)?.op;
    if (!secondShelfOp) throw new Error('missing pending operation');
    expect(secondShelfOp.prevOpId).toBe(firstShelfOp.opId);
  });

  it('rechaza una base obsoleta cuando la revisión avanzó', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    await seed(d, 2);

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('rechaza cuando el guard current está revocado', async () => {
    const d = makeDeps();
    await seed(d);

    await expect(loadPurchases117(d, () => false)).rejects.toThrow();

    const base = await loadPurchases117(d, allow);
    await expect(
      savePurchases117(d, () => false, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('no permite guardar sobre una carga por defecto sin ajuste', async () => {
    const d = makeDeps();

    const base = await loadPurchases117(d, allow);
    expect(base.raw).toBeNull();

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('rechaza una fuente de otro almacén aunque el contenido sea idéntico', async () => {
    const a = makeDeps('same-author');
    const b = makeDeps('same-author');
    await seed(a);
    await seed(b);

    const baseA = await loadPurchases117(a, allow);
    await expect(
      savePurchases117(b, allow, baseA, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await b.store.listPending()).toHaveLength(0);
  });

  it('si el chequeo posterior a la cola cambia, devuelve lo guardado y no falla ni duplica', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    let live = true;
    const original = d.engine.update.bind(d.engine);
    d.engine.update = (async (...args: Parameters<typeof original>) => {
      const result = await original(...args);
      // La sync termina justo después de encolar la escritura.
      live = false;
      return result;
    }) as typeof d.engine.update;

    const saved = await savePurchases117(d, () => live, base, {
      kind: 'mode',
      mode: 'Manual',
    });
    expect(typeof saved.raw).toBe('string');
    expect(await d.store.listPending()).toHaveLength(1);
  });

  it('si falla la recarga tras guardar, la fuente devuelta no queda ligada a los records previos y puede guardar otra vez', async () => {
    const d = makeDeps();
    await seed(d);
    const base = await loadPurchases117(d, allow);
    const originalList = d.store.listRecords.bind(d.store);
    let failNext = false;
    d.store.listRecords = vi.fn(async () => {
      if (failNext) {
        failNext = false;
        throw new Error('recarga fallida');
      }
      return await originalList();
    }) as typeof d.store.listRecords;
    const originalUpdate = d.engine.update.bind(d.engine);
    d.engine.update = (async (...args: Parameters<typeof originalUpdate>) => {
      const result = await originalUpdate(...args);
      failNext = true;
      return result;
    }) as typeof d.engine.update;

    const saved = await savePurchases117(d, allow, base, { kind: 'mode', mode: 'Manual' });
    expect(saved.stock.modes.at(-1)?.[1]).toBe('Manual');
    expect(await d.store.listPending()).toHaveLength(1);
    failNext = false;

    const again = await savePurchases117(d, allow, saved, { kind: 'mode', mode: 'Al entregar' });
    expect(again.stock.modes.at(-1)?.[1]).toBe('Al entregar');
    expect(await d.store.listPending()).toHaveLength(2);
  });

  it('permite que solo una de dos escrituras simultáneas con la misma fuente prospere', async () => {
    const d = makeDeps();
    await seed(d);

    const base = await loadPurchases117(d, allow);
    const results = await Promise.allSettled([
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Al marcar listo',
      }),
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(await d.store.listPending()).toHaveLength(1);
  });

  it('carga existencias legadas y por presentación sin migrar ni duplicar saldos al guardar otro cambio', async () => {
    const d = makeDeps();
    const legacyKey = 'rosa|tallo';
    const presentationKey = 'rosa|tallo|p-chico';
    const raw = encodeStock541({
      v: 1,
      modes: [[Date.parse('2026-12-18T08:00:00.000Z'), 'Al entregar']],
      counts: [
        [Date.parse('2026-12-18T09:00:00.000Z'), legacyKey, 500],
        [Date.parse('2026-12-18T09:01:00.000Z'), presentationKey, 300],
      ],
      bought: [],
    });
    await seedWithShelf(d, raw);

    const base = await loadPurchases117(d, allow);
    expect(base.stock.counts).toEqual([
      [Date.parse('2026-12-18T09:00:00.000Z'), legacyKey, 500],
      [Date.parse('2026-12-18T09:01:00.000Z'), presentationKey, 300],
    ]);

    const saved = await savePurchases117(d, allow, base, {
      kind: 'mode',
      mode: 'Manual',
    });
    expect(saved.stock.counts).toEqual(base.stock.counts);
    expect(saved.stock.counts.filter(([, key]) => key === legacyKey)).toHaveLength(1);
    expect(saved.stock.counts.filter(([, key]) => key === presentationKey)).toHaveLength(1);
  });

  it('rechaza guardar si cambian las presentaciones del insumo entre carga y guardado', async () => {
    const d = makeDeps();
    await seed(d);
    const materialRecord = (
      revision: number,
      seq: number,
      label: string,
    ) => ({
      entity: 'material' as const,
      id: 'rosa',
      revision,
      lastOpId: null,
      updatedBy: null,
      seq,
      deleted: false,
      fields: {
        name: 'Rosa',
        kind: 'flor',
        recipeUnit: 'tallo',
        packagePriceCents: 1000,
        unitsPerPackage: 10,
        seasonPriceCents: null,
        applyFactor: false,
        active: true,
        presentations: JSON.stringify([
          {
            id: 'p-chico',
            label,
            unitsPerPackage: 5,
            recipeUnit: 'manojo',
            packagePriceCents: 500,
            active: true,
          },
        ]),
      },
    });

    await d.store.applyPullPage([materialRecord(1, 2, 'Mazo chico')], {});
    const base = await loadPurchases117(d, allow);
    await d.store.applyPullPage([materialRecord(2, 3, 'Mazo grande')], {});

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('rechaza un recuento si se intercambia el costo de las presentaciones entre carga y guardado sin mutar el saldo', async () => {
    const d = makeDeps();
    const legacyKey = 'rosa|tallo';
    const rojoKey = 'rosa|tallo|p-rojo';
    const azulKey = 'rosa|tallo|p-azul';
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [
        [Date.parse('2026-12-18T09:00:00.000Z'), legacyKey, 50],
        [Date.parse('2026-12-18T09:01:00.000Z'), rojoKey, 120],
        [Date.parse('2026-12-18T09:02:00.000Z'), azulKey, 240],
      ],
      bought: [],
    });
    await seedWithShelf(d, raw);
    const presentations = (rojoCost: number, azulCost: number) => [
      {
        id: 'p-rojo',
        label: 'Paquete',
        unitsPerPackage: 10,
        recipeUnit: 'tallo',
        packagePriceCents: rojoCost,
        active: true,
        size: 'Grande',
        colorId: 'rojo',
      },
      {
        id: 'p-azul',
        label: 'Paquete',
        unitsPerPackage: 20,
        recipeUnit: 'tallo',
        packagePriceCents: azulCost,
        active: true,
        size: 'Chico',
        colorId: 'azul',
      },
    ];
    await d.store.applyPullPage(
      [materialWithPresentations(1, 2, presentations(1000, 2000))],
      {},
    );
    const base = await loadPurchases117(d, allow);

    await d.store.applyPullPage(
      [materialWithPresentations(2, 3, presentations(2000, 1000))],
      {},
    );

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'count',
        values: [{ key: rojoKey, total: 999 }],
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
    const setting = await d.store.getRecord('setting', SETTING_ID);
    expect(setting?.revision).toBe(1);
    expect(setting?.fields['shelf117']).toBe(raw);
    const reloaded = await loadPurchases117(d, allow);
    expect(reloaded.stock).toEqual(base.stock);
  });

  it('rechaza un recuento si se intercambian talla y colorId entre presentaciones sin mutar el saldo', async () => {
    const d = makeDeps();
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [
        [Date.parse('2026-12-18T09:00:00.000Z'), 'rosa|tallo|p-rojo', 120],
        [Date.parse('2026-12-18T09:01:00.000Z'), 'rosa|tallo|p-azul', 240],
      ],
      bought: [],
    });
    await seedWithShelf(d, raw);
    const presentations = (swapped: boolean) => [
      {
        id: 'p-rojo',
        label: 'Paquete',
        unitsPerPackage: 10,
        recipeUnit: 'tallo',
        packagePriceCents: 1000,
        active: true,
        size: swapped ? 'Chico' : 'Grande',
        colorId: swapped ? 'azul' : 'rojo',
      },
      {
        id: 'p-azul',
        label: 'Paquete',
        unitsPerPackage: 20,
        recipeUnit: 'tallo',
        packagePriceCents: 2000,
        active: true,
        size: swapped ? 'Grande' : 'Chico',
        colorId: swapped ? 'rojo' : 'azul',
      },
    ];
    await d.store.applyPullPage(
      [materialWithPresentations(1, 2, presentations(false))],
      {},
    );
    const base = await loadPurchases117(d, allow);

    await d.store.applyPullPage(
      [materialWithPresentations(2, 3, presentations(true))],
      {},
    );

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'count',
        values: [{ key: 'rosa|tallo|p-rojo', total: 999 }],
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
    const setting = await d.store.getRecord('setting', SETTING_ID);
    expect(setting?.revision).toBe(1);
    expect(setting?.fields['shelf117']).toBe(raw);
    const reloaded = await loadPurchases117(d, allow);
    expect(reloaded.stock).toEqual(base.stock);
  });

  it('permite guardar un recuento en la misma revisión sin cambios y conserva las claves antiguas válidas', async () => {
    const d = makeDeps();
    const legacyKey = 'rosa|tallo';
    const rojoKey = 'rosa|tallo|p-rojo';
    const azulKey = 'rosa|tallo|p-azul';
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [
        [Date.parse('2026-12-18T09:00:00.000Z'), legacyKey, 50],
        [Date.parse('2026-12-18T09:01:00.000Z'), rojoKey, 120],
        [Date.parse('2026-12-18T09:02:00.000Z'), azulKey, 240],
      ],
      bought: [],
    });
    await seedWithShelf(d, raw);
    await d.store.applyPullPage(
      [
        materialWithPresentations(1, 2, [
          {
            id: 'p-rojo',
            label: 'Paquete',
            unitsPerPackage: 10,
            recipeUnit: 'tallo',
            packagePriceCents: 1000,
            active: true,
            size: 'Grande',
            colorId: 'rojo',
          },
          {
            id: 'p-azul',
            label: 'Paquete',
            unitsPerPackage: 20,
            recipeUnit: 'tallo',
            packagePriceCents: 2000,
            active: true,
            size: 'Chico',
            colorId: 'azul',
          },
        ]),
      ],
      {},
    );
    const base = await loadPurchases117(d, allow);

    const saved = await savePurchases117(d, allow, base, {
      kind: 'count',
      values: [{ key: rojoKey, total: 150 }],
    });

    expect(await d.store.listPending()).toHaveLength(1);
    expect(saved.stock.counts.filter(([, key]) => key === legacyKey)).toHaveLength(1);
    expect(saved.stock.counts.filter(([, key]) => key === azulKey)).toHaveLength(1);
    expect(saved.stock.counts.filter(([, key]) => key === rojoKey).at(-1)?.[2]).toBe(150);
  });

  it('rechaza guardar si cambia la cantidad de un extra con la misma presentación entre carga y guardado', async () => {
    const d = makeDeps();
    await seed(d);

    const bookingWithQty = (qty: string): string => {
      const encoded = encodeBooking117({
        version: '1',
        option: 'test',
        answeredAt: '2026-11-30T12:00:00.000Z',
        job: '',
        buyer: 'Prueba',
        channel: 'WhatsApp',
        zone: '',
        shift: '',
        driver: '',
        surprise: false,
        paidAt: null,
        reason: '',
        extras: [
          {
            kind: 'model',
            id: 'm-extra',
            name: 'Ramo extra',
            size: 'Normal',
            price: 1000,
            lines: [
              {
                materialId: 'rosa',
                name: 'Rosa',
                recipeUnit: 'manojo',
                qty,
                measure: 'unidad',
                unitsPerPackage: 5,
                presentationId: 'p-chico',
                presentationLabel: 'Mazo chico',
              },
            ],
          },
        ],
      });
      if (encoded === null) throw new Error('Expected valid booking extras');
      return encoded;
    };

    const orderRecord = (qty: string, revision: number, seq: number) => ({
      entity: 'order' as const,
      id: 'pedido-extra-612',
      revision,
      lastOpId: null,
      updatedBy: null,
      seq,
      deleted: false,
      fields: {
        quoteId: 'cotizacion-extra-612',
        clientId: null,
        modelId: null,
        origin: 'mostrador',
        description: 'Pedido con extra',
        folio: 'F-612',
        folioReview: false,
        itemsCents: 0,
        shippingCents: 0,
        totalCents: 0,
        state: 'confirmado',
        stateHistory: '[]',
        modality: 'recoleccion',
        deliveryDate: '2026-12-01',
        shiftId: null,
        deliveryTime: null,
        createdAt: '2026-11-30T12:00:00.000Z',
        createdBy: 'local',
        lines: '[]',
        booking117: bookingWithQty(qty),
      },
    });

    await d.store.applyPullPage([orderRecord('1', 1, 2)], {});
    const base = await loadPurchases117(d, allow);
    expect(base.orders).toHaveLength(1);

    // Misma material, presentación y demás condiciones; solo cambia la cantidad del extra.
    await d.store.applyPullPage([orderRecord('2', 2, 3)], {});

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'mode',
        mode: 'Manual',
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
  });

  it('lee stockAliases117 opcional por taller sin tocar el ajuste al guardar existencias', async () => {
    const d = makeDeps();
    const aliases = JSON.stringify([
      ['rosa-vieja|tallo|p-viejo', 'rosa|tallo|p-nuevo'],
    ]);
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [[Date.parse('2026-12-18T09:00:00.000Z'), 'rosa|tallo|p-nuevo', 300]],
      bought: [],
    });
    await d.store.applyPullPage(
      [
        {
          entity: 'setting',
          id: SETTING_ID,
          revision: 1,
          lastOpId: null,
          updatedBy: null,
          seq: 1,
          deleted: false,
          fields: { ...SEED_SETTINGS, shelf117: raw, stockAliases117: aliases },
        },
      ],
      {},
    );

    const base = await loadPurchases117(d, allow);
    expect(base.stockAliases117).toEqual([
      ['rosa-vieja|tallo|p-viejo', 'rosa|tallo|p-nuevo'],
    ]);

    const saved = await savePurchases117(d, allow, base, {
      kind: 'mode',
      mode: 'Manual',
    });
    expect(saved.stockAliases117).toEqual(base.stockAliases117);
    const pending = await d.store.listPending();
    expect(pending).toHaveLength(1);
    expect(Object.keys(pending[0]?.op.fields ?? {})).toEqual(['shelf117']);
    const setting = await d.store.getRecord('setting', SETTING_ID);
    expect(setting?.fields['stockAliases117']).toBe(aliases);
  });

  it('carga legado sin stockAliases117 y rechaza alias inválidos', async () => {
    const d = makeDeps();
    await seed(d);
    const legacy = await loadPurchases117(d, allow);
    expect(legacy.stockAliases117).toEqual([]);

    const bad = makeDeps();
    await bad.store.applyPullPage(
      [
        {
          entity: 'setting',
          id: SETTING_ID,
          revision: 1,
          lastOpId: null,
          updatedBy: null,
          seq: 1,
          deleted: false,
          fields: {
            ...SEED_SETTINGS,
            stockAliases117: JSON.stringify([
              ['rosa|tallo|p-uno', 'rosa|tallo|p-dos'],
              ['rosa|tallo|p-dos', 'rosa|tallo|p-tres'],
            ]),
          },
        },
      ],
      {},
    );
    await expect(loadPurchases117(bad, allow)).rejects.toThrow();
  });

  it('durante HOLD guarda un recuento legado conservando exactas las filas por presentación con historial y fecha futura', async () => {
    vi.stubEnv('EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117', 'true');
    const d = makeDeps();
    const legacyKey = 'rosa|tallo';
    const rojoKey = 'rosa|tallo|p-rojo';
    const azulKey = 'rosa|tallo|p-azul';
    const now = Date.parse('2026-12-18T12:00:00.000Z');
    const tLegacy = Date.parse('2026-12-18T08:00:00.000Z');
    const tRojo1 = Date.parse('2026-12-18T09:00:00.000Z');
    const tRojo2 = Date.parse('2026-12-18T09:01:00.000Z');
    const tFuture = Date.parse('2026-12-19T00:00:00.000Z');
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [
        [tLegacy, legacyKey, 50],
        [tRojo1, rojoKey, 120],
        [tRojo2, rojoKey, 180],
        [tFuture, azulKey, 300],
      ],
      bought: [],
    });
    await seedWithShelf(d, raw);
    const base = await loadPurchases117(d, allow);

    const saved = await savePurchases117(d, allow, base, {
      kind: 'count',
      values: [{ key: legacyKey, total: 75 }],
    });

    expect(saved.stock.counts).toEqual([
      [tRojo1, rojoKey, 120],
      [tRojo2, rojoKey, 180],
      [now, legacyKey, 75],
      [tFuture, azulKey, 300],
    ]);
    expect(saved.stock.counts.filter(([, key]) => key === rojoKey)).toEqual([
      [tRojo1, rojoKey, 120],
      [tRojo2, rojoKey, 180],
    ]);
    expect(saved.stock.counts.filter(([, key]) => key === azulKey)).toEqual([
      [tFuture, azulKey, 300],
    ]);
    expect(saved.stock.counts.filter(([, key]) => key === legacyKey)).toEqual([
      [now, legacyKey, 75],
    ]);
    const legacyStamp = saved.stock.counts.find(([, key]) => key === legacyKey)?.[0];
    expect(legacyStamp).toBe(now);
    expect(legacyStamp).toBeLessThanOrEqual(now + FUTURE_TRIM_MS_541);
    expect(await d.store.listPending()).toHaveLength(1);
  });

  it('durante HOLD rechaza un recuento explícito de una presentación sin escribir', async () => {
    vi.stubEnv('EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117', 'true');
    const d = makeDeps();
    const legacyKey = 'rosa|tallo';
    const rojoKey = 'rosa|tallo|p-rojo';
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [
        [Date.parse('2026-12-18T09:00:00.000Z'), legacyKey, 50],
        [Date.parse('2026-12-18T09:01:00.000Z'), rojoKey, 120],
      ],
      bought: [],
    });
    await seedWithShelf(d, raw);
    const base = await loadPurchases117(d, allow);

    await expect(
      savePurchases117(d, allow, base, {
        kind: 'count',
        values: [{ key: rojoKey, total: 999 }],
      }),
    ).rejects.toThrow();
    expect(await d.store.listPending()).toHaveLength(0);
    const setting = await d.store.getRecord('setting', SETTING_ID);
    expect(setting?.revision).toBe(1);
    expect(setting?.fields['shelf117']).toBe(raw);
  });

  it('con la flag en false conserva el recorte y la compactación originales del recuento legado', async () => {
    vi.stubEnv('EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117', 'false');
    const d = makeDeps();
    const legacyKey = 'rosa|tallo';
    const rojoKey = 'rosa|tallo|p-rojo';
    const azulKey = 'rosa|tallo|p-azul';
    const tLegacy = Date.parse('2026-12-18T08:00:00.000Z');
    const tRojo1 = Date.parse('2026-12-18T09:00:00.000Z');
    const tRojo2 = Date.parse('2026-12-18T09:01:00.000Z');
    const tFuture = Date.parse('2026-12-19T00:00:00.000Z');
    const now = Date.parse('2026-12-18T12:00:00.000Z');
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [
        [tLegacy, legacyKey, 50],
        [tRojo1, rojoKey, 120],
        [tRojo2, rojoKey, 180],
        [tFuture, azulKey, 300],
      ],
      bought: [],
    });
    await seedWithShelf(d, raw);
    const base = await loadPurchases117(d, allow);

    const saved = await savePurchases117(d, allow, base, {
      kind: 'count',
      values: [{ key: legacyKey, total: 75 }],
    });

    expect(saved.stock.counts).toEqual([
      [tRojo2, rojoKey, 180],
      [now, azulKey, 300],
      [now + 1, legacyKey, 75],
    ]);
  });
});

describe('claves y snapshots compatibles #612', () => {
  it('parsea y formatea la clave legada y la clave inequívoca con presentación', () => {
    expect(parseStockKey541('rosa|tallo')).toEqual({
      materialId: 'rosa',
      recipeUnit: 'tallo',
      presentationId: null,
    });
    expect(parseStockKey541('rosa|tallo|p-chico')).toEqual({
      materialId: 'rosa',
      recipeUnit: 'tallo',
      presentationId: 'p-chico',
    });
    expect(formatStockKey541('rosa', 'tallo')).toBe('rosa|tallo');
    expect(formatStockKey541('rosa', 'tallo', null)).toBe('rosa|tallo');
    expect(formatStockKey541('rosa', 'tallo', 'p-chico')).toBe('rosa|tallo|p-chico');
    expect(formatStockKey541('rosa', 'tallo', '')).toBeNull();
    expect(formatStockKey541('rosa|tallo', 'unidad')).toBeNull();
    expect(parseStockKey541('rosa|tallo|')).toBeNull();
    expect(parseStockKey541('rosa|tallo|p-chico|extra')).toBeNull();
    expect(parseStockKey541('rosa|')).toBeNull();
    expect(parseStockKey541('rosa|tallo| p-chico')).toBeNull();
    expect(parseStockKey541('rosa|tallo\n|p-chico')).toBeNull();
    expect(parseStockKey541('a'.repeat(198) + '|b|p')).not.toBeNull();
    expect(parseStockKey541('a'.repeat(199) + '|b|p')).toBeNull();
  });

  it('lee y codifica saldos separados por presentación sin mover el saldo legado', () => {
    const legacyKey = 'rosa|tallo';
    const presentationKey = 'rosa|tallo|p-chico';
    const raw = encodeStock541({
      v: 1,
      modes: [],
      counts: [
        [1000, legacyKey, 500],
        [1001, presentationKey, 300],
      ],
      bought: [],
    });
    const stock = readStock541(raw);
    expect(stock).toEqual({
      v: 1,
      modes: [],
      counts: [
        [1000, legacyKey, 500],
        [1001, presentationKey, 300],
      ],
      bought: [],
    });
    expect(encodeStock541(stock!)).toBe(raw);
  });

  it('conserva presentationId y etiqueta en extras sin cambiar el formato anterior', () => {
    const legacyExtra: Extra545 = {
      kind: 'model',
      id: 'm-extra',
      name: 'Ramo extra',
      size: 'Normal',
      price: 1000,
      lines: [
        {
          materialId: 'rosa',
          name: 'Rosa',
          recipeUnit: 'tallo',
          qty: '1',
          measure: 'unidad',
          unitsPerPackage: 10,
        },
      ],
    };
    const normalizedLegacy = normalizeExtras545([legacyExtra]);
    expect(normalizedLegacy).toEqual([legacyExtra]);
    const legacyLine = normalizedLegacy?.[0]?.kind === 'model'
      ? normalizedLegacy[0].lines[0]
      : undefined;
    expect(Object.keys(legacyLine ?? {})).toEqual([
      'materialId',
      'name',
      'recipeUnit',
      'qty',
      'measure',
      'unitsPerPackage',
    ]);

    const presentedExtra: Extra545 = {
      ...legacyExtra,
      lines: [
        {
          materialId: 'rosa',
          name: 'Rosa',
          recipeUnit: 'tallo',
          qty: '1',
          measure: 'paquete',
          unitsPerPackage: 12,
          presentationId: 'p-docena',
          presentationLabel: 'Docena',
        },
      ],
    };
    const booking = encodeBooking117({
      version: '1',
      option: 'test',
      answeredAt: '2026-11-30T12:00:00.000Z',
      job: '',
      buyer: 'Prueba',
      channel: 'WhatsApp',
      zone: '',
      shift: '',
      driver: '',
      surprise: false,
      paidAt: null,
      reason: '',
      extras: [presentedExtra],
    });
    expect(booking).not.toBeNull();
    const parsed = readBooking117(booking);
    expect(parsed?.extras).toEqual([presentedExtra]);
    expect(encodeBooking117(parsed!)).toBe(booking);
  });
});
