import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { UnlinkedTransport } from '../sync/http-transport';
import { saveMaterial117 } from './materials117';
import { loadCatalog, type CatalogDeps, type MaterialInput } from './repository';
import {
  parseSheet117,
  reviewSheet117,
  sheetKinds117,
  sheetUnits117,
  type SheetRow117,
} from './sheet117';
import {
  applySheet117,
  loadSheet117,
  saveSheet117,
  undoSheet117,
} from './sheetService117';

// Laboratorio sintético: nombres y precios ficticios, sin datos reales.

function depsFor(store: CatalogDeps['store'], author = 'uid-ficticio'): CatalogDeps {
  let n = 0;
  const newId = () => `id-${++n}`;
  return {
    store,
    engine: new SyncEngine(store, new UnlinkedTransport(), { deviceId: 'local', deviceCode: 'L0' }, newId),
    author,
    now: () => '2026-11-13T18:00:00.000Z',
    newId,
  };
}

function memoryDeps(): CatalogDeps {
  return depsFor(new MemoryRecordStore());
}

async function idbDeps(): Promise<CatalogDeps> {
  const store = await IndexedDbRecordStore.open(`hoja117-${crypto.randomUUID()}`, new IDBFactory());
  return depsFor(store);
}

const material = (patch: Partial<MaterialInput> = {}): MaterialInput => ({
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  packagePriceCents: 25000,
  unitsPerPackage: 10,
  seasonPriceCents: null,
  applyFactor: true,
  synonyms: [],
  notes: '',
  active: true,
  ...patch,
});

type Store = CatalogDeps['store'];
type Batch = NonNullable<Store['saveMaterialBatch117']>;
type BatchEntry = Parameters<Batch>[0][number];
type RawRecord = BatchEntry['record'];
type RawOp = BatchEntry['op'];
type LoadedMaterial = Awaited<ReturnType<typeof loadCatalog>>['materials'][number];
type SeedRow = Pick<SheetRow117, 'name' | 'unit' | 'base' | 'kind'>;

async function listRawRecords(store: Store): Promise<RawRecord[]> {
  return store.listRecords();
}

async function listRawOps(store: Store): Promise<RawOp[]> {
  return (await store.listPending()).map((entry) => entry.op);
}

function readRawMeta(store: Store, key: string): Promise<string | null> {
  return store.getMeta(key);
}

const recordIds = (rows: readonly RawRecord[]): string[] =>
  rows.map((row) => row.id);

const opIds = (ops: readonly RawOp[]): string[] =>
  ops.map((op) => op.opId);

const KIND_LABEL = Object.values(sheetKinds117)[0] ?? 'Flor';
const TALLO =
  sheetUnits117.find((unit) => unit.toLocaleLowerCase('es') === 'tallo') ?? 'tallo';

function textOf(rows: readonly SeedRow[]): string {
  return rows
    .map((row) => `${row.name}\t${row.unit}\t${row.base}`)
    .join('\n');
}

function parsedRow(name: string, base: string, kind = 'flor'): SheetRow117 {
  const rows = parseSheet117(`${name}\t${TALLO}\t${base}`);
  const row = rows[0];
  if (row === undefined) throw new Error('La fila sintética no se pudo interpretar.');
  return { ...row, kind };
}

async function createBaseMaterial(d: CatalogDeps): Promise<void> {
  await saveMaterial117(d, () => true, null, material({ seasonPriceCents: 31000 }));
}

async function materialsOf(d: CatalogDeps): Promise<readonly LoadedMaterial[]> {
  const catalog = await loadCatalog(d.store);
  return catalog.materials;
}

function byName(items: readonly LoadedMaterial[], name: string): LoadedMaterial {
  const found = items.find((item) => item.name === name);
  if (found === undefined) throw new Error(`Material sintético ausente: ${name}`);
  return found;
}

describe('hoja 117: parseo', () => {
  it('interpreta una fila válida', () => {
    const rows = parseSheet117(
      textOf([{ name: 'Rosa ficticia', unit: TALLO, base: '250.00', kind: KIND_LABEL }]),
    );
    expect(rows).toHaveLength(1);
    const row = rows[0];
    if (row === undefined) throw new Error('Falta la fila sintética.');
    expect(row.name).toBe('Rosa ficticia');
    expect(row.unit).toBe(TALLO);
    expect(row.base).toBe('250.00');
    expect(row.kind).toBe('');
    expect(row.skip).toBe(false);
  });

  it('acepta 250 filas y rechaza 251', () => {
    const seed = (count: number): SeedRow[] =>
      Array.from({ length: count }, (_, index) => ({
        name: `Material ficticio ${index + 1}`,
        unit: TALLO,
        base: '10.00',
        kind: KIND_LABEL,
      }));

    expect(parseSheet117(textOf(seed(250)))).toHaveLength(250);
    expect(() => parseSheet117(textOf(seed(251)))).toThrow(
      /250|máximo|maximo|demasiad|filas|hoja/i,
    );
  });

  it('rechaza columnas inválidas y bloquea duplicadas en la revisión', () => {
    expect(() => parseSheet117('Solo nombre\ttallo')).toThrow(
      /celda|columna|formato|fila|inválid|invalid|mal/i,
    );
    expect(() => parseSheet117('Solo nombre\ttallo\t10.00\textra')).toThrow(
      /celda|columna|formato|fila|inválid|invalid|mal/i,
    );
    const rows = parseSheet117(
      textOf([
        { name: 'Rosa ficticia', unit: TALLO, base: '10.00', kind: KIND_LABEL },
        { name: 'Rosa ficticia', unit: TALLO, base: '20.00', kind: KIND_LABEL },
      ]),
    );
    const reviewed = reviewSheet117(
      rows.map((row) => ({ ...row, kind: 'flor' })),
      [],
    );
    expect(reviewed[1]?.error).toMatch(/Repetida/);
  });
});

describe('hoja 117: revisión', () => {
  it('distingue actualización, alta, omisión y errores de tipo, unidad y base', async () => {
    const d = memoryDeps();
    await createBaseMaterial(d);
    const items = await materialsOf(d);

    const existing = { ...parsedRow('Rosa ficticia', '275.00'), kind: '' };
    const noKind = { ...parsedRow('Sin tipo ficticio', '50.00'), kind: '' };
    const fresh = parsedRow('Nueva ficticia', '123.45');
    const badKind = { ...parsedRow('Tipo inválido ficticio', '50.00'), kind: 'Inventado' };
    const badUnit = { ...parsedRow('Unidad inválida ficticia', '50.00'), unit: 'inventada' };
    const badBase = { ...parsedRow('Base inválida ficticia', '50.00'), base: '12,3x' };
    const skipped = { ...parsedRow('Omitida ficticia', '999.99'), skip: true };

    const results = reviewSheet117(
      [existing, noKind, fresh, badKind, badUnit, badBase, skipped],
      items,
    );
    const [
      rExisting,
      rNoKind,
      rFresh,
      rBadKind,
      rBadUnit,
      rBadBase,
      rSkipped,
    ] = results;
    if (
      rExisting === undefined ||
      rNoKind === undefined ||
      rFresh === undefined ||
      rBadKind === undefined ||
      rBadUnit === undefined ||
      rBadBase === undefined ||
      rSkipped === undefined
    ) {
      throw new Error('La revisión no devolvió todas las filas sintéticas.');
    }

    expect(rExisting.error).toBe('');
    expect(rExisting.status).toBe('Actualizar · Antes $25.00');
    expect(rExisting.existing?.name).toBe('Rosa ficticia');
    expect(rExisting.cents).toBe(27500);

    expect(rFresh.error).toBe('');
    expect(rFresh.status).toBe('Nueva');
    expect(rFresh.existing).toBeNull();
    expect(rFresh.cents).toBe(12345);

    for (const bad of [rNoKind, rBadKind, rBadUnit, rBadBase]) {
      expect(bad.error).not.toBe('');
      expect(bad.status).toContain(bad.error);
    }

    expect(rSkipped.error).toBe('');
    expect(rSkipped.status).toBe('Se omitirá');
  });
});

describe('hoja 117: borradores', () => {
  it('guarda y carga borradores aislados por autor y taller', async () => {
    const d = memoryDeps();
    const tallerA = 'taller-ficticio-a';
    const tallerB = 'taller-ficticio-b';
    const rows: SheetRow117[] = [
      { ...parsedRow('Rosa ficticia', '275.00'), kind: '' },
    ];

    expect(await loadSheet117(d, () => true, tallerA)).toBeNull();

    await saveSheet117(d, () => true, tallerA, rows);
    expect(await loadSheet117(d, () => true, tallerA)).toEqual(rows);

    expect(await loadSheet117(d, () => true, tallerB)).toBeNull();

    const otherAuthor = depsFor(d.store, 'uid-otro-ficticio');
    expect(await loadSheet117(otherAuthor, () => true, tallerA)).toBeNull();

    const otherRows: SheetRow117[] = [
      { ...parsedRow('Otra ficticia', '10.00'), kind: '' },
    ];
    await saveSheet117(otherAuthor, () => true, tallerA, otherRows);
    expect(await loadSheet117(d, () => true, tallerA)).toEqual(rows);
  });
});

describe('hoja 117: aplicación y deshacer', () => {
  it('aplica actualización, alta y omisión; deshace precio, alta y borrador', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-117';
    await createBaseMaterial(d);
    expect(await listRawOps(d.store)).toHaveLength(1);

    const rows: SheetRow117[] = [
      { ...parsedRow('Rosa ficticia', '275.00'), kind: '' },
      parsedRow('Lisianthus ficticio', '123.45'),
      { ...parsedRow('No aplicar ficticio', '999.99'), skip: true },
    ];
    const items = await materialsOf(d);

    await saveSheet117(d, () => true, taller, rows);
    expect(await loadSheet117(d, () => true, taller)).toEqual(rows);

    const receipt = await applySheet117(d, () => true, taller, rows, items);
    expect(await loadSheet117(d, () => true, taller)).toBeNull();

    const after = await materialsOf(d);
    const rosa = byName(after, 'Rosa ficticia');
    expect(rosa.packagePriceCents).toBe(275000);
    expect(rosa.seasonPriceCents).toBe(31000);

    const nueva = byName(after, 'Lisianthus ficticio');
    expect(nueva.kind).toBe(rows[1]?.kind);
    expect(nueva.packagePriceCents).toBe(12345);
    expect(nueva.active).toBe(true);
    expect(after.find((item) => item.name === 'No aplicar ficticio')).toBeUndefined();
    expect(await listRawOps(d.store)).toHaveLength(3);

    await undoSheet117(d, () => true, taller, receipt);

    const restored = await materialsOf(d);
    const rosaRestaurada = byName(restored, 'Rosa ficticia');
    expect(rosaRestaurada.packagePriceCents).toBe(25000);
    expect(rosaRestaurada.seasonPriceCents).toBe(31000);
    expect(byName(restored, 'Lisianthus ficticio').active).toBe(false);
    expect(await loadSheet117(d, () => true, taller)).toEqual(rows);

    await expect(
      undoSheet117(d, () => true, taller, receipt),
    ).rejects.toThrow();
  });
  it('conserva el precio de paquete al pegar la unidad sin cambios', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-117';
    const name = 'Tercio ficticio';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({ name, packagePriceCents: 10000, unitsPerPackage: 3 }),
    );
    const rows = [parsedRow(name, '33,33')];
    const items = await materialsOf(d);

    await applySheet117(d, () => true, taller, rows, items);

    expect(byName(await materialsOf(d), name).packagePriceCents).toBe(10000);
  });

  it('rechaza una base obsoleta al aplicar', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-117';
    await createBaseMaterial(d);

    const rows: SheetRow117[] = [
      { ...parsedRow('Rosa ficticia', '275.00'), kind: '' },
    ];
    const oldItems = await materialsOf(d);

    await saveSheet117(d, () => true, taller, rows);
    await applySheet117(d, () => true, taller, rows, oldItems);

    await saveSheet117(d, () => true, taller, rows);
    await expect(
      applySheet117(d, () => true, taller, rows, oldItems),
    ).rejects.toThrow();
  });

  it('niega carga, guardado, aplicación y deshacer cuando current() es false', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-117';
    await createBaseMaterial(d);

    const rows: SheetRow117[] = [
      { ...parsedRow('Rosa ficticia', '275.00'), kind: '' },
    ];
    const items = await materialsOf(d);

    await expect(loadSheet117(d, () => false, taller)).rejects.toThrow();
    await expect(saveSheet117(d, () => false, taller, rows)).rejects.toThrow();
    await expect(applySheet117(d, () => false, taller, rows, items)).rejects.toThrow();

    await saveSheet117(d, () => true, taller, rows);
    const receipt = await applySheet117(d, () => true, taller, rows, items);
    await expect(undoSheet117(d, () => false, taller, receipt)).rejects.toThrow();
  });
});

describe('hoja 117: atomicidad del lote de materiales', () => {
  const factories: ReadonlyArray<readonly [string, () => Promise<CatalogDeps>]> = [
    ['memoria', async () => memoryDeps()],
    ['IndexedDB', idbDeps],
  ];

  for (const [label, makeDeps] of factories) {
    it(`conserva B tras undo y guardado concurrentes y rechaza reemplazar B en ${label}`, async () => {
      const d = await makeDeps(), current = () => true, taller = 'taller-a', A = [parsedRow('Flor A', '1.00')], B = [parsedRow('Flor B', '2.00')];
      await saveSheet117(d, current, taller, A);
      const receipt = await applySheet117(d, current, taller, A, []);
      await Promise.all([undoSheet117(d, current, taller, receipt), saveSheet117(d, current, taller, B)]);
      expect(await loadSheet117(d, current, taller)).toEqual(B);
      await expect(saveSheet117(d, current, taller, A, true)).rejects.toThrow();
      await expect(applySheet117(d, current, taller, A, [])).rejects.toThrow();
    });
    it(`rechaza guardar tras engine.retire() en ${label}`, async () => {
      const d = await makeDeps();
      await d.engine.retire();
      await expect(saveSheet117(d, () => true, 'taller-a', [parsedRow('Flor A', '1.00')])).rejects.toThrow();
    });
    it(`rechaza guardar con syncState revocado en ${label}`, async () => {
      const d = await makeDeps();
      await d.store.setMeta({ syncState: 'revoked' });
      await expect(saveSheet117(d, () => true, 'taller-a', [parsedRow('Flor A', '1.00')])).rejects.toThrow();
    });
    it(`no deja registros, metadatos ni operaciones parciales con opId duplicado en ${label}`, async () => {
      const d = await makeDeps();
      const store = d.store;
      await createBaseMaterial(d);

      const records = await listRawRecords(store);
      const ops = await listRawOps(store);
      expect(records).toHaveLength(1);
      expect(ops).toHaveLength(1);

      const baseRecord = records[0];
      const baseOp = ops[0];
      if (baseRecord === undefined || baseOp === undefined) {
        throw new Error('Faltan registros sintéticos iniciales.');
      }

      const entryFor = (id: string): BatchEntry => ({
        record: { ...baseRecord, id },
        op: { ...baseOp, opId: 'duplicate-new', entityId: id },
      });
      const entries: BatchEntry[] = [entryFor('batch-ficticio-uno'), entryFor('batch-ficticio-dos')];

      expect(store.saveMaterialBatch117).toBeTypeOf('function');
      await expect(
        store.saveMaterialBatch117!(
          entries,
          { 'sheet117:test': 'no-debe-persistir' },
          () => {},
        ),
      ).rejects.toThrow(/duplic|repet|opId|operaci/i);

      const afterRecords = await listRawRecords(store);
      const afterOps = await listRawOps(store);
      expect(recordIds(afterRecords)).toEqual(recordIds(records));
      expect(opIds(afterOps)).toEqual(opIds(ops));
      expect(await readRawMeta(store, 'sheet117:test')).toBeNull();
    });

    it(`revierte registros, pendientes y borrador si check falla en su segunda llamada en ${label}`, async () => {
      const d = await makeDeps();
      const store = d.store;
      await createBaseMaterial(d);

      const initialRecords = await store.listRecords();
      const initialPending = await store.listPending();
      expect(initialRecords).toHaveLength(1);
      expect(initialPending).toHaveLength(1);

      const baseRecord = initialRecords[0];
      const basePending = initialPending[0];
      if (baseRecord === undefined || basePending === undefined) {
        throw new Error('Faltan registros sintéticos iniciales.');
      }
      const baseOp = basePending.op;
      const oldDraft = 'borrador-viejo';

      expect(store.saveMaterialBatch117).toBeTypeOf('function');
      await store.saveMaterialBatch117!(
        [
          {
            record: { ...baseRecord, id: 'batch-borrador-base' },
            op: { ...baseOp, opId: 'op-borrador-base', entityId: 'batch-borrador-base' },
          },
        ],
        { 'sheet117:draft': oldDraft },
        () => {},
      );

      const records = await store.listRecords();
      const pending = await store.listPending();
      expect(await store.getMeta('sheet117:draft')).toBe(oldDraft);

      const entryFor = (id: string, opId: string): BatchEntry => ({
        record: { ...baseRecord, id },
        op: { ...baseOp, opId, entityId: id },
      });
      const entries: BatchEntry[] = [
        entryFor('batch-tardio-uno', 'op-tardio-uno'),
        entryFor('batch-tardio-dos', 'op-tardio-dos'),
      ];

      let calls = 0;
      await expect(
        store.saveMaterialBatch117!(
          entries,
          { 'sheet117:draft': 'borrador-no-debe-persistir' },
          () => {
            calls += 1;
            if (calls === 2) throw new Error('fallo tardío');
          },
        ),
      ).rejects.toThrow('fallo tardío');
      expect(calls).toBe(2);

      expect(await store.listRecords()).toEqual(records);
      expect(await store.listPending()).toEqual(pending);
      expect(await store.getMeta('sheet117:draft')).toBe(oldDraft);
    });
  }
});
