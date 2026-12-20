import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { SyncEngine } from '../../../shared/src/protocol/engine';
import { MemoryRecordStore } from '../../../shared/src/protocol/memory-store';
import { IndexedDbRecordStore } from '../storage/indexeddb-store';
import { UnlinkedTransport } from '../sync/http-transport';
import { saveMaterial117 } from './materials117';
import { loadCatalog, type CatalogDeps, type MaterialInput } from './repository';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { purchaseFor } from '../../../shared/src/domain/material-presentations';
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

describe('hoja 117: presentaciones por insumo (#608)', () => {
  const HEADER_PRESENTACIONES =
    'Insumo\tTipo\tPresentación\tUnidad\tPiezas por paquete\tCosto del paquete';

  function presentationText(rows: readonly string[]): string {
    return [HEADER_PRESENTACIONES, ...rows].join('\n');
  }

  it('interpreta el encabezado nuevo y conserva el formato legado sin cabecera', () => {
    const rows = parseSheet117(
      presentationText([
        'Rosa ficticia\tFlor\tCaja\ttallo\t10\t250.00',
        'Rosa ficticia\tFlor\tManojo\ttallo\t5\t130,50',
      ]),
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      name: 'Rosa ficticia',
      kind: 'flor',
      unit: 'tallo',
      presentation: 'Caja',
      pieces: '10',
      packageCost: '250.00',
    });
    expect(rows[1]).toMatchObject({
      name: 'Rosa ficticia',
      presentation: 'Manojo',
      pieces: '5',
      packageCost: '130,50',
    });

    const legacy = parseSheet117(textOf([
      { name: 'Rosa ficticia', unit: TALLO, base: '12.50', kind: KIND_LABEL },
    ]));
    expect(legacy).toEqual([
      {
        name: 'Rosa ficticia',
        unit: TALLO,
        base: '12.50',
        kind: '',
        skip: false,
      },
    ]);
  });

  it('señala presentaciones ambiguas y no aplica un grupo inválido a medias', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({
        name: 'Rosa ficticia',
        presentations: [
          { id: 'pres-caja-a', label: 'Caja', unitsPerPackage: 10, packagePriceCents: 1000, active: true },
          { id: 'pres-caja-b', label: 'caja', unitsPerPackage: 5, packagePriceCents: 500, active: true },
        ],
      }),
    );
    const items = await materialsOf(d);
    const ambiguous = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tCaja\ttallo\t12\t30.00']),
    );
    const ambiguousReview = reviewSheet117(ambiguous, items);
    expect(ambiguousReview[0]?.error).toMatch(/varias presentaciones/i);
    await expect(
      applySheet117(d, () => true, taller, ambiguous, items),
    ).rejects.toThrow();

    const repeatedPresentation = parseSheet117(
      presentationText([
        'Rosa ficticia\tFlor\tNueva\ttallo\t3\t10.00',
        'Rosa ficticia\tFlor\tNueva\ttallo\t4\t12.00',
      ]),
    );
    const repeatedReview = reviewSheet117(repeatedPresentation, items);
    expect(repeatedReview[1]?.error).toMatch(/repetida/i);
    const before = await listRawRecords(d.store);
    const opsBefore = await listRawOps(d.store);
    await expect(
      applySheet117(d, () => true, taller, repeatedPresentation, items),
    ).rejects.toThrow();
    expect(await listRawRecords(d.store)).toEqual(before);
    expect(await listRawOps(d.store)).toEqual(opsBefore);
  });

  it('aplica una edición por insumo, conserva IDs, datos decorativos y otras presentaciones', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({
        name: 'Rosa ficticia',
        icon: 'icono-ficticio',
        color: '#aabbcc',
        family: 'Familia ficticia',
        notes: 'nota conservada',
        synonyms: ['rosa alias'],
        seasonPriceCents: 31000,
        presentations: [
          {
            id: 'pres-caja',
            label: 'Caja',
            unitsPerPackage: 10,
            packagePriceCents: 25000,
            recipeUnit: 'tallo',
            size: 'Grande',
            seasonPriceCents: 28000,
            active: false,
          },
          {
            id: 'pres-otra',
            label: 'Otra',
            unitsPerPackage: 1,
            packagePriceCents: 999,
            active: true,
          },
        ],
      }),
    );
    const rows = parseSheet117(
      presentationText([
        'Rosa ficticia\tFlor\tcaja\ttallo\t3\t10.00',
        'Rosa ficticia\tFlor\tCubeta\ttallo\t7\t12.34',
      ]),
    );
    const items = await materialsOf(d);
    const reviewed = reviewSheet117(rows, items);
    expect(reviewed.every((entry) => entry.error === '')).toBe(true);
    expect(reviewed[0]?.presentationId).toBe('pres-caja');
    expect(reviewed[0]?.packagePriceCents).toBe(1000);
    expect(reviewed[1]?.presentationId).toBeNull();

    await saveSheet117(d, () => true, taller, rows);
    expect(await loadSheet117(d, () => true, taller)).toEqual(rows);
    const receipt = await applySheet117(d, () => true, taller, rows, items);
    expect(await loadSheet117(d, () => true, taller)).toBeNull();
    expect(await listRawOps(d.store)).toHaveLength(2);

    const after = byName(await materialsOf(d), 'Rosa ficticia');
    expect(after.icon).toBe('icono-ficticio');
    expect(after.color).toBe('#aabbcc');
    expect(after.family).toBe('Familia ficticia');
    expect(after.notes).toBe('nota conservada');
    expect(after.synonyms).toEqual(['rosa alias']);
    expect(after.seasonPriceCents).toBe(31000);
    expect(after.packagePriceCents).toBe(25000);
    const presentations = after.presentations ?? [];
    expect(presentations).toHaveLength(3);

    const caja = presentations.find((entry) => entry.id === 'pres-caja');
    expect(caja).toMatchObject({
      id: 'pres-caja',
      label: 'caja',
      unitsPerPackage: 3,
      packagePriceCents: 1000,
      recipeUnit: 'tallo',
      size: 'Grande',
      seasonPriceCents: 28000,
      active: false,
    });
    const otra = presentations.find((entry) => entry.id === 'pres-otra');
    expect(otra).toMatchObject({
      id: 'pres-otra',
      label: 'Otra',
      unitsPerPackage: 1,
      packagePriceCents: 999,
      active: true,
    });
    const cubeta = presentations.find((entry) => entry.label === 'Cubeta');
    expect(cubeta).toBeDefined();
    expect(cubeta?.id).not.toBe('pres-caja');
    expect(cubeta?.id).not.toBe('pres-otra');
    expect(cubeta).toMatchObject({
      unitsPerPackage: 7,
      packagePriceCents: 1234,
      recipeUnit: 'tallo',
      active: true,
    });

    await undoSheet117(d, () => true, taller, receipt);
    const restored = byName(await materialsOf(d), 'Rosa ficticia');
    expect(restored.icon).toBe('icono-ficticio');
    expect(restored.presentations).toHaveLength(2);
    expect(restored.presentations?.find((entry) => entry.id === 'pres-caja')).toMatchObject({
      label: 'Caja',
      unitsPerPackage: 10,
      packagePriceCents: 25000,
      seasonPriceCents: 28000,
      active: false,
    });
    expect(restored.presentations?.find((entry) => entry.id === 'pres-otra')).toMatchObject({
      packagePriceCents: 999,
    });
    expect(await loadSheet117(d, () => true, taller)).toEqual(rows);
  });

  it('protege ediciones posteriores al deshacer', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    const rows = parseSheet117(
      presentationText([
        'Clavel ficticio\tFlor\tCaja\ttallo\t3\t10.00',
        'Clavel ficticio\tFlor\tManojo\ttallo\t2\t7.00',
      ]),
    );
    const receipt = await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    expect(await listRawOps(d.store)).toHaveLength(1);
    const created = byName(await materialsOf(d), 'Clavel ficticio');
    expect(created.presentations).toHaveLength(2);
    expect(created.presentations?.map((entry) => entry.packagePriceCents)).toEqual([1000, 700]);

    await d.engine.update('material', created.id, { notes: 'edición posterior' });
    await expect(
      undoSheet117(d, () => true, taller, receipt),
    ).rejects.toThrow(/cambió/i);
  });

  it('deshace un insumo nuevo con sus presentaciones', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    const rows = parseSheet117(
      presentationText(['Nardo ficticio\tFlor\tCaja\ttallo\t3\t10.00']),
    );
    const receipt = await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    expect(byName(await materialsOf(d), 'Nardo ficticio').active).toBe(true);
    await undoSheet117(d, () => true, taller, receipt);
    expect(byName(await materialsOf(d), 'Nardo ficticio').active).toBe(false);
    expect(await loadSheet117(d, () => true, taller)).toEqual(rows);
  });

  it('conserva la compra base como Actual al añadir la primera presentación a un material legado', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await createBaseMaterial(d);
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tCaja\ttallo\t3\t10.00']),
    );
    await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    const after = byName(await materialsOf(d), 'Rosa ficticia');
    expect(after.packagePriceCents).toBe(25000);
    expect(after.unitsPerPackage).toBe(10);
    expect(after.recipeUnit).toBe('tallo');
    expect(after.seasonPriceCents).toBe(31000);
    const presentations = after.presentations ?? [];
    expect(presentations).toHaveLength(2);
    expect(presentations.find((entry) => entry.label === 'Actual')).toMatchObject({
      label: 'Actual',
      unitsPerPackage: 10,
      packagePriceCents: 25000,
      recipeUnit: 'tallo',
      seasonPriceCents: 31000,
      active: true,
    });
    expect(presentations.find((entry) => entry.label === 'Caja')).toMatchObject({
      unitsPerPackage: 3,
      packagePriceCents: 1000,
      recipeUnit: 'tallo',
      active: true,
    });
  });

  it('deshace sobre insumo legado sin presentations con payload serializado válido y lectura tras undo', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await createBaseMaterial(d);
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tCaja\ttallo\t3\t10.00']),
    );
    const receipt = await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    await undoSheet117(d, () => true, taller, receipt);

    const serialized = JSON.stringify(await listRawOps(d.store));
    expect(serialized).not.toContain('undefined');
    const parsed = JSON.parse(serialized) as Array<{
      fields?: Record<string, unknown>;
    }>;
    const undoOp = parsed[parsed.length - 1];
    expect(undoOp?.fields).toHaveProperty('presentations');
    const restoredValue = undoOp?.fields?.presentations;
    expect(restoredValue === null || restoredValue === '[]').toBe(true);

    const restored = byName(await materialsOf(d), 'Rosa ficticia');
    expect(restored.packagePriceCents).toBe(25000);
    expect(restored.unitsPerPackage).toBe(10);
    expect(restored.recipeUnit).toBe('tallo');
    expect(restored.seasonPriceCents).toBe(31000);
    expect(restored.presentations ?? []).toEqual([]);
    const rawRecords = await listRawRecords(d.store);
    const rawRosa = rawRecords.find(
      (record) => record.entity === 'material' && record.fields.name === 'Rosa ficticia',
    );
    expect(JSON.stringify(rawRosa?.fields)).not.toContain('undefined');
  });

  it('rechaza cambiar la unidad de una presentación existente por etiqueta y conserva compras previas', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({
        name: 'Rosa ficticia',
        presentations: [
          {
            id: 'pres-caja',
            label: 'Caja',
            unitsPerPackage: 10,
            packagePriceCents: 25000,
            recipeUnit: 'tallo',
            size: 'Grande',
            seasonPriceCents: 28000,
            active: true,
          },
        ],
      }),
    );
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tCaja\tcaja\t5\t12.00']),
    );
    const items = await materialsOf(d);
    const reviewed = reviewSheet117(rows, items);
    expect(reviewed[0]?.error).toMatch(/No se puede cambiar la unidad/i);
    expect(reviewed[0]?.error).toMatch(/conserva las compras previas/i);

    const beforeRecords = await listRawRecords(d.store);
    const beforeOps = await listRawOps(d.store);
    await expect(
      applySheet117(d, () => true, taller, rows, items),
    ).rejects.toThrow(/No se puede cambiar la unidad/i);
    expect(await listRawRecords(d.store)).toEqual(beforeRecords);
    expect(await listRawOps(d.store)).toEqual(beforeOps);

    const after = byName(await materialsOf(d), 'Rosa ficticia');
    expect(after.presentations).toHaveLength(1);
    expect(after.presentations?.[0]).toMatchObject({
      id: 'pres-caja',
      label: 'Caja',
      recipeUnit: 'tallo',
      unitsPerPackage: 10,
      packagePriceCents: 25000,
      seasonPriceCents: 28000,
      active: true,
    });
  });

  it('conserva base:true y el precio base de temporada activa y vencida antes y después de proyectar Actual', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({
        name: 'Rosa ficticia',
        packagePriceCents: 25000,
        unitsPerPackage: 10,
        seasonPriceCents: 31000,
        seasonUntil117: '2026-11-30',
      }),
    );
    const legacy = byName(await materialsOf(d), 'Rosa ficticia');
    const activeBefore = purchaseFor({ ...legacy, seasonActive117: true }, null, false);
    const expiredBefore = purchaseFor({ ...legacy, seasonActive117: false }, null, true);
    expect(activeBefore).toMatchObject({ packagePriceCents: 31000, seasonApplied: true });
    expect(expiredBefore).toMatchObject({ packagePriceCents: 25000, seasonApplied: false });

    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tactual\ttallo\t10\t250.00']),
    );
    await applySheet117(d, () => true, taller, rows, await materialsOf(d));

    const after = byName(await materialsOf(d), 'Rosa ficticia');
    expect(after.id).toBe(legacy.id);
    expect(after.packagePriceCents).toBe(25000);
    expect(after.unitsPerPackage).toBe(10);
    expect(after.seasonPriceCents).toBe(31000);
    expect(after.presentations).toHaveLength(1);
    const actual = after.presentations?.[0];
    if (actual === undefined) throw new Error('Falta la presentación sintética Actual.');
    expect(actual).toMatchObject({
      label: 'actual',
      unitsPerPackage: 10,
      packagePriceCents: 25000,
      recipeUnit: 'tallo',
      seasonPriceCents: 31000,
      active: true,
      base: true,
    });

    const activeAfter = purchaseFor({ ...after, seasonActive117: true }, actual.id, false);
    const expiredAfter = purchaseFor({ ...after, seasonActive117: false }, actual.id, true);
    expect(activeAfter).toMatchObject({
      packagePriceCents: activeBefore.packagePriceCents,
      unitsPerPackage: activeBefore.unitsPerPackage,
      seasonApplied: activeBefore.seasonApplied,
    });
    expect(expiredAfter).toMatchObject({
      packagePriceCents: expiredBefore.packagePriceCents,
      unitsPerPackage: expiredBefore.unitsPerPackage,
      seasonApplied: expiredBefore.seasonApplied,
    });
  });

  it('resuelve Actual por nombre normalizado sin duplicarlo y reeimporta de forma determinista', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({
        name: 'Rosa ficticia',
        packagePriceCents: 25000,
        unitsPerPackage: 10,
      }),
    );
    const legacy = byName(await materialsOf(d), 'Rosa ficticia');
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\t  ACTUAL  \ttallo\t10\t260.00']),
    );
    const firstReview = reviewSheet117(rows, await materialsOf(d));
    expect(firstReview[0]?.error).toBe('');
    expect(firstReview[0]?.status).toMatch(/^Actualizar/);
    await applySheet117(d, () => true, taller, rows, await materialsOf(d));

    const afterFirst = byName(await materialsOf(d), 'Rosa ficticia');
    expect(afterFirst.id).toBe(legacy.id);
    expect(afterFirst.packagePriceCents).toBe(25000);
    expect(afterFirst.presentations).toHaveLength(1);
    const actualFirst = afterFirst.presentations?.[0];
    if (actualFirst === undefined) throw new Error('Falta la presentación sintética Actual.');
    expect(normalizeName(actualFirst.label)).toBe('actual');
    expect(actualFirst).toMatchObject({
      label: 'ACTUAL',
      base: true,
      unitsPerPackage: 10,
      packagePriceCents: 26000,
      recipeUnit: 'tallo',
      active: true,
    });

    const normalizedReview = reviewSheet117(
      parseSheet117(
        presentationText(['Rosa ficticia\tFlor\tactual\ttallo\t10\t260.00']),
      ),
      await materialsOf(d),
    );
    expect(normalizedReview[0]?.error).toBe('');
    expect(normalizedReview[0]?.presentationId).toBe(actualFirst.id);

    await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    const afterSecond = byName(await materialsOf(d), 'Rosa ficticia');
    expect(afterSecond.id).toBe(legacy.id);
    expect(afterSecond.packagePriceCents).toBe(25000);
    expect(afterSecond.presentations).toHaveLength(1);
    expect(afterSecond.presentations?.[0]).toMatchObject({
      id: actualFirst.id,
      label: 'ACTUAL',
      base: true,
      unitsPerPackage: 10,
      packagePriceCents: 26000,
      recipeUnit: 'tallo',
      active: true,
    });
  });

  it('rechaza Actual con unidad distinta sin mutación parcial', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await createBaseMaterial(d);
    const beforeRecords = await listRawRecords(d.store);
    const beforeOps = await listRawOps(d.store);
    const rows = parseSheet117(
      presentationText([
        'Rosa ficticia\tFlor\tActual\tcaja\t10\t260.00',
        'Rosa ficticia\tFlor\tCaja\ttallo\t5\t50.00',
      ]),
    );
    const items = await materialsOf(d);
    const reviewed = reviewSheet117(rows, items);
    expect(reviewed[0]?.error).toMatch(/No se puede cambiar la unidad.*Actual/i);
    await expect(
      applySheet117(d, () => true, taller, rows, items),
    ).rejects.toThrow(/No se puede cambiar la unidad/i);
    expect(await listRawRecords(d.store)).toEqual(beforeRecords);
    expect(await listRawOps(d.store)).toEqual(beforeOps);
    const after = byName(await materialsOf(d), 'Rosa ficticia');
    expect(after.presentations ?? []).toEqual([]);
    expect(after.packagePriceCents).toBe(25000);
    expect(after.seasonPriceCents).toBe(31000);
  });

  it('escala la temporada 310/10 a 155/5 al cambiar piezas de Actual con temporada activa y vencida', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({
        name: 'Rosa ficticia',
        packagePriceCents: 25000,
        unitsPerPackage: 10,
        seasonPriceCents: 31000,
        seasonUntil117: '2026-11-30',
      }),
    );
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tActual\ttallo\t5\t125.00']),
    );
    await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    const after = byName(await materialsOf(d), 'Rosa ficticia');
    expect(after.packagePriceCents).toBe(25000);
    expect(after.unitsPerPackage).toBe(10);
    expect(after.seasonPriceCents).toBe(31000);
    expect(after.seasonUntil117).toBe('2026-11-30');
    const actual = after.presentations?.find((entry) => entry.label === 'Actual');
    if (actual === undefined) throw new Error('Falta la presentación sintética Actual.');
    expect(actual).toMatchObject({
      unitsPerPackage: 5,
      packagePriceCents: 12500,
      seasonPriceCents: 15500,
      base: true,
    });
    expect(purchaseFor({ ...after, seasonActive117: true }, actual.id, false)).toMatchObject({
      packagePriceCents: 15500,
      unitsPerPackage: 5,
      seasonApplied: true,
      otherPriceCents: 12500,
    });
    expect(purchaseFor({ ...after, seasonActive117: false }, actual.id, true)).toMatchObject({
      packagePriceCents: 12500,
      unitsPerPackage: 5,
      seasonApplied: false,
      otherPriceCents: 15500,
    });
  });

  it('recalcula la temporada de Actual al cambiar piezas cuando ya existía y limpia si la ficha la quitó', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await saveMaterial117(
      d,
      () => true,
      null,
      material({
        name: 'Rosa ficticia',
        packagePriceCents: 25000,
        unitsPerPackage: 10,
        seasonPriceCents: 40000,
        presentations: [{
          id: 'pres-actual',
          label: 'Actual',
          unitsPerPackage: 10,
          packagePriceCents: 25000,
          recipeUnit: 'tallo',
          seasonPriceCents: 31000,
          active: true,
          base: true,
        }],
      }),
    );
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tActual\ttallo\t5\t120.00']),
    );
    await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    const after = byName(await materialsOf(d), 'Rosa ficticia');
    expect(after.presentations?.find((entry) => entry.id === 'pres-actual')).toMatchObject({
      unitsPerPackage: 5,
      packagePriceCents: 12000,
      seasonPriceCents: 20000,
      base: true,
    });

    await d.engine.update('material', after.id, { seasonPriceCents: null, seasonUntil117: null });
    const noSeasonRows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tCaja\ttallo\t3\t90.00']),
    );
    await applySheet117(d, () => true, taller, noSeasonRows, await materialsOf(d));
    const cleared = byName(await materialsOf(d), 'Rosa ficticia');
    const clearedActual = cleared.presentations?.find((entry) => entry.id === 'pres-actual');
    expect(clearedActual).toBeDefined();
    expect(clearedActual).not.toHaveProperty('seasonPriceCents');
    expect(purchaseFor({ ...cleared, seasonActive117: true }, 'pres-actual', true)).toMatchObject({
      packagePriceCents: 12000,
      seasonApplied: false,
      otherPriceCents: null,
    });
  });

  it('deshace a presentations null de forma repetible sin campos undefined', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await createBaseMaterial(d);
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tActual\ttallo\t5\t125.00']),
    );
    for (let cycle = 0; cycle < 2; cycle += 1) {
      const receipt = await applySheet117(d, () => true, taller, rows, await materialsOf(d));
      await undoSheet117(d, () => true, taller, receipt);
      const restored = byName(await materialsOf(d), 'Rosa ficticia');
      expect(restored.presentations ?? []).toEqual([]);
      expect(restored.packagePriceCents).toBe(25000);
      expect(restored.seasonPriceCents).toBe(31000);
      const serialized = JSON.stringify(await listRawOps(d.store));
      expect(serialized).not.toContain('undefined');
      const parsed = JSON.parse(serialized) as Array<{ fields?: Record<string, unknown> }>;
      expect(parsed[parsed.length - 1]?.fields?.presentations).toBeNull();
    }
  });

  it('deshace Actual legado con presentations null compatible con JSON remoto', async () => {
    const d = memoryDeps();
    const taller = 'taller-ficticio-608';
    await createBaseMaterial(d);
    const rows = parseSheet117(
      presentationText(['Rosa ficticia\tFlor\tActual\ttallo\t10\t250.00']),
    );
    const receipt = await applySheet117(d, () => true, taller, rows, await materialsOf(d));
    await undoSheet117(d, () => true, taller, receipt);

    const serialized = JSON.stringify(await listRawOps(d.store));
    expect(serialized).not.toContain('undefined');
    const parsed = JSON.parse(serialized) as Array<{
      fields?: Record<string, unknown>;
    }>;
    const undoOp = parsed[parsed.length - 1];
    expect(undoOp?.fields?.presentations).toBeNull();
    const restored = byName(await materialsOf(d), 'Rosa ficticia');
    expect(restored.packagePriceCents).toBe(25000);
    expect(restored.seasonPriceCents).toBe(31000);
    expect(restored.presentations ?? []).toEqual([]);
    const rawRecords = await listRawRecords(d.store);
    const rawRosa = rawRecords.find(
      (record) => record.entity === 'material' && record.fields.name === 'Rosa ficticia',
    );
    expect(JSON.stringify(rawRosa?.fields)).not.toContain('undefined');
  });
});
