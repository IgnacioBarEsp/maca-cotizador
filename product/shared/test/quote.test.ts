import { describe, expect, it } from 'vitest';
import { recipeLines, type Material, type Model } from '../src/domain/catalog';
import { changedImmutableField, kindAllowed, serverOnlyField, validateRecord } from '../src/domain/dictionary';
import { lineCost, totals, type Factor } from '../src/domain/pricing';
import {
  activeQuotePromo,
  addDays,
  factorsOf,
  inconsistentNumbers,
  isExpired,
  lineFromMaterial,
  linesFromModel,
  localDate,
  pricePosition,
  quoteNumbers,
  reasonSuggested,
  refreshLines,
  staleLines,
  storedNumbers,
  transitionAllowed,
  validUntilFor,
  type QuoteSnapshotLine,
} from '../src/domain/quote';
import type { Fields } from '../src/protocol/types';

// Fictitious catalog: no MACA price, recipe or client appears here.
const factors: Factor[] = [
  { id: 'f100', label: 'al 100 %', multiplier: '2.6', isBase: true },
  { id: 'f80', label: 'al 80 %', multiplier: '1.8', isBase: false },
  { id: 'f75', label: 'al 75 %', multiplier: '1.75', isBase: false },
];

const rosa: Material = { id: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', synonyms: [], recipeUnit: 'tallo', packagePriceCents: 25000, unitsPerPackage: 10, seasonPriceCents: 40000, applyFactor: true, active: true };
const papel: Material = { id: 'm-papel', name: 'Papel ficticio', kind: 'insumo', synonyms: [], recipeUnit: 'pliego', packagePriceCents: 1000, unitsPerPackage: 1, applyFactor: true, active: true };
const tarjeta: Material = { id: 'm-tarjeta', name: 'Tarjeta ficticia', kind: 'adicional', synonyms: [], recipeUnit: 'pieza', packagePriceCents: 5000, unitsPerPackage: 1, applyFactor: false, active: true };
const catalog = new Map([rosa, papel, tarjeta].map((material) => [material.id, material]));

const ramo: Model = {
  id: 'r-primavera',
  name: 'Ramo ficticio',
  recipe: [{ materialId: 'm-rosa', measure: 'unidad', qty: '4', alternatives: [], note: 'rojas' }],
  variants: [{ id: 'grande', label: 'Grande', multiplier: '2' }],
  active: true,
};

const author = { createdBy: 'uid-ficticio', createdAt: '2026-11-27T18:00:00Z' };

/** A valid quote record built from its own lines, as the app writes it. */
function quoteRecord(lines: QuoteSnapshotLine[], patch: Fields = {}, finalPriceCents: number | null = null): Fields {
  const numbers = storedNumbers(lines, factors, finalPriceCents);
  return {
    ...author,
    entry: 'modelo',
    modelId: 'r-primavera',
    title: 'Ramo ficticio',
    lines: JSON.stringify(lines),
    useSeasonPrices: false,
    costCents: numbers.costCents,
    references: JSON.stringify(numbers.references),
    ...(finalPriceCents === null ? {} : { finalPriceCents, effectiveFactor: numbers.effectiveFactor }),
    status: 'borrador',
    shareImage: false,
    ...patch,
  };
}

const hundredPesos: QuoteSnapshotLine[] = [lineFromMaterial({ ...papel, packagePriceCents: 10000 }, 'unidad', '1', false)];

const paquete = { id: 'p-rosa-3', label: 'Paquete de 3', unitsPerPackage: 3, packagePriceCents: 1000, seasonPriceCents: 1201, active: true };
const ramoConPresentacion: Model = {
  ...ramo,
  recipe: [{ materialId: rosa.id, measure: 'unidad', qty: '1', alternatives: [], presentationId: paquete.id }],
};

describe('cotización desde un ramo (build-quoter)', () => {
  it('copia nombre, tipo, unidad y nota de cada línea y nunca cambia el ramo', () => {
    const before = JSON.stringify(ramo);
    const lines = linesFromModel(ramo, catalog, null, false);
    expect(lines[0]).toMatchObject({ materialId: 'm-rosa', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo', qty: '4', note: 'rojas', seasonApplied: false });
    expect(JSON.stringify(ramo)).toBe(before);
  });

  it('un tamaño multiplica las cantidades (×2)', () => {
    expect(linesFromModel(ramo, catalog, 'grande', false)[0]?.qty).toBe('8');
  });

  it.each([
    { model: ramo, material: rosa, season: false, expected: 20000, presentationId: undefined },
    { model: ramo, material: rosa, season: true, expected: 32000, presentationId: undefined },
    { model: ramoConPresentacion, material: { ...rosa, presentations: [paquete] }, season: false, expected: 667, presentationId: paquete.id },
    { model: ramoConPresentacion, material: { ...rosa, presentations: [paquete] }, season: true, expected: 801, presentationId: paquete.id },
  ])('ficha y cotización calculan $expected centavos con temporada=$season', ({ model, material, season, expected, presentationId }) => {
    const materials = new Map([[material.id, material]]);
    const [sheetLine] = recipeLines(model, materials, 'grande', season);
    const lines = linesFromModel(model, materials, 'grande', season);
    expect(lines[0]).toMatchObject(sheetLine!);
    expect(lines[0]?.presentationId).toBe(presentationId);
    expect(lineCost(sheetLine!)).toEqual(lineCost(lines[0]!));
    expect(storedNumbers(lines, factors, null).costCents).toBe(expected);
    expect(validateRecord('quote', quoteRecord(lines))).toBeNull();
  });

  it('usa la unidad propia de la presentación en ramo y cotización; base y presentación antigua heredan la del material (#607)', () => {
    const conUnidad = { ...paquete, recipeUnit: 'caja' };
    const materials = new Map([[rosa.id, { ...rosa, presentations: [conUnidad] }]]);
    const lines = linesFromModel(ramoConPresentacion, materials, null, false);
    expect(lines[0]).toMatchObject({
      recipeUnit: 'caja', presentationId: conUnidad.id, unitsPerPackage: conUnidad.unitsPerPackage, packagePriceCents: conUnidad.packagePriceCents,
    });
    expect(lineFromMaterial(materials.get(rosa.id)!, 'unidad', '1', false, null, conUnidad.id))
      .toMatchObject({ recipeUnit: 'caja', presentationId: conUnidad.id });
    expect(validateRecord('quote', quoteRecord(lines))).toBeNull();
    expect(lineFromMaterial(rosa, 'unidad', '1', false).recipeUnit).toBe('tallo');
    const oldPresentation = new Map([[rosa.id, { ...rosa, presentations: [paquete] }]]);
    expect(linesFromModel(ramoConPresentacion, oldPresentation, null, false)[0]?.recipeUnit).toBe('tallo');
  });

  it('detecta el cambio de unidad de una presentación y actualiza el snapshot al refrescar (#607)', () => {
    const conUnidad = { ...paquete, recipeUnit: 'caja' };
    const materials = new Map([[rosa.id, { ...rosa, presentations: [conUnidad] }]]);
    const lines = linesFromModel(ramoConPresentacion, materials, null, false);
    const original = structuredClone(lines);
    const changed = new Map([[rosa.id, { ...rosa, presentations: [{ ...conUnidad, recipeUnit: 'manojo' }] }]]);
    expect(staleLines(lines, changed)).toEqual([0]);
    expect(refreshLines(lines, changed, false)[0]).toMatchObject({ recipeUnit: 'manojo', presentationId: paquete.id });
    expect(lines).toEqual(original);
    expect(staleLines(lines, materials)).toEqual([]);
  });

  it('una presentación colgante no rompe: ficha y cotización dan el mismo costo con la compra base', () => {
    const materials = new Map([[rosa.id, { ...rosa, presentations: [{ ...paquete, id: 'otra' }] }]]);
    const [sheetLine] = recipeLines(ramoConPresentacion, materials, 'grande', false);
    const lines = linesFromModel(ramoConPresentacion, materials, 'grande', false);
    expect(lines[0]).toMatchObject({ presentationMissing: true, packagePriceCents: rosa.packagePriceCents });
    expect(lines[0]?.presentationId).toBe(paquete.id);
    expect(lineCost(sheetLine!)).toEqual(lineCost(lines[0]!));
    expect(storedNumbers(lines, factors, null).costCents).toBe(totals([sheetLine!], factors).costCents);
  });

  it('actualiza la compra elegida y conserva su instantánea si desaparece', () => {
    const materials = new Map([[rosa.id, { ...rosa, presentations: [paquete] }]]);
    const lines = linesFromModel(ramoConPresentacion, materials, 'grande', true);
    expect(lines[0]).toMatchObject({ seasonApplied: true, otherPriceCents: 1000 });
    expect(staleLines(lines, materials)).toEqual([]);
    const changed = new Map([[rosa.id, { ...rosa, presentations: [{ ...paquete, seasonPriceCents: 1500, active: false }] }]]);
    expect(staleLines(lines, changed)).toEqual([0]);
    const refreshed = refreshLines(lines, changed, true);
    expect(refreshed[0]).toMatchObject({ presentationId: paquete.id, packagePriceCents: 1500, unitsPerPackage: 3, qty: '2' });
    expect(staleLines(refreshed, changed)).toEqual([]);
    expect(staleLines(lines, catalog)).toEqual([0]);
    expect(refreshLines(lines, catalog, true)).toEqual(lines);
  });

  it('marca la presentación elegida como no resuelta aunque otra llegue con el mismo importe', () => {
    const materials = new Map([[rosa.id, { ...rosa, presentations: [paquete] }]]);
    const lines = linesFromModel(ramoConPresentacion, materials, 'grande', true);
    const sameAmount = new Map([[rosa.id, { ...rosa, presentations: [{ ...paquete, id: 'otra' }] }]]);
    const differentAmount = new Map([[rosa.id, { ...rosa, presentations: [{ ...paquete, seasonPriceCents: 1500, active: false }] }]]);
    expect(staleLines(lines, sameAmount)).toEqual([0]);
    expect(staleLines(lines, differentAmount)).toEqual([0]);
    expect(staleLines(lines, materials)).toEqual([]);
    expect(validateRecord('quote', quoteRecord(lines))).toBeNull();
  });
  it('marca la presentación ausente y la resuelve al refrescar con la llegada', () => {
    const catalog = new Map([[rosa.id, { ...rosa, presentations: [] }]]);
    const missing = linesFromModel(ramoConPresentacion, catalog, 'grande', false);
    const arrival = new Map([[rosa.id, { ...rosa, presentations: [{ ...paquete, packagePriceCents: rosa.packagePriceCents, unitsPerPackage: rosa.unitsPerPackage, seasonPriceCents: rosa.seasonPriceCents ?? null }] }]]);
    expect(staleLines(missing, arrival)).toEqual([0]);
    const refreshed = refreshLines(missing, arrival, false);
    expect(staleLines(refreshed, arrival)).toEqual([]);
    expect(refreshed.some((line) => 'presentationMissing' in line && line.presentationMissing === true)).toBe(false);
    expect(refreshed[0]).toMatchObject({ type: 'material', presentationId: paquete.id, unitsPerPackage: rosa.unitsPerPackage, packagePriceCents: rosa.packagePriceCents });
    expect(refreshed[0]).not.toHaveProperty('presentationMissing');
  });

  it('mantiene pendiente la línea antigua sin presentationId al refrescar', () => {
    const catalog = new Map([[rosa.id, { ...rosa, presentations: [] }]]);
    const missing = linesFromModel(ramoConPresentacion, catalog, 'grande', false);
    const legacy = missing.map((line) => { const copy = { ...line }; delete copy.presentationId; return copy; });
    expect(legacy.every((line) => line.presentationMissing)).toBe(true);
    const refreshed = refreshLines(legacy, catalog, false);
    expect(refreshed).toEqual(legacy);
    expect(staleLines(refreshed, catalog)).toEqual([0]);
  });

  it('conserva la instantánea ausente con marca y la resuelve al refrescar cuando está disponible', () => {
    const available = new Map([[rosa.id, { ...rosa, presentations: [paquete] }]]);
    const absent = new Map([[rosa.id, { ...rosa, presentations: [{ ...paquete, id: 'otra' }] }]]);
    const missing = linesFromModel(ramoConPresentacion, absent, 'grande', true);
    const original = structuredClone(missing);
    expect(missing[0]).toMatchObject({ presentationId: paquete.id, presentationMissing: true });
    const preserved = refreshLines(missing, absent, true);
    expect(preserved).toEqual(original);
    expect(missing).toEqual(original);
    expect(staleLines(preserved, absent)).toEqual([0]);
    expect(validateRecord('quote', quoteRecord(preserved))).toBeNull();
    const resolved = refreshLines(missing, available, true);
    const fresh = linesFromModel(ramoConPresentacion, available, 'grande', true);
    expect(missing).toEqual(original);
    expect(resolved[0]).toMatchObject({
      type: 'material',
      presentationId: paquete.id,
      unitsPerPackage: paquete.unitsPerPackage,
      packagePriceCents: fresh[0]?.packagePriceCents,
    });
    expect(resolved[0]).not.toHaveProperty('presentationMissing');
    expect(staleLines(resolved, available)).toEqual([]);
    expect(validateRecord('quote', quoteRecord(resolved))).toBeNull();
  });

  it('CA-COT-01: referencias 260.00, 180.00 y 175.00, y ×2.1000 con 210.00', () => {
    const { totals, check } = quoteNumbers(hundredPesos, factors, 21000);
    expect(totals.costCents).toBe(10000);
    expect(totals.references.map((reference) => reference.priceCents)).toEqual([26000, 18000, 17500]);
    expect(check?.effectiveFactor).toBe('2.1000');
    expect(check?.effectiveFactorShown).toBe('2.10');
    expect(check?.reasonSuggested).toBe(false);
  });

  it('CA-COT-02: un descuento debajo de la referencia más baja sugiere anotar el motivo', () => {
    expect(reasonSuggested(hundredPesos, storedNumbers(hundredPesos, factors, null).references, 17000)).toBe(true);
    expect(reasonSuggested(hundredPesos, storedNumbers(hundredPesos, factors, null).references, 17500)).toBe(false);
  });

  it('CA-COT-02: solo líneas a su propio precio no tienen factor y debajo del costo sugieren anotar el motivo', () => {
    const plain = [lineFromMaterial(tarjeta, 'unidad', '1', false)];
    const references = storedNumbers(plain, factors, null).references;
    const { check } = quoteNumbers(plain, factors, 5000);
    expect(check?.effectiveFactor).toBeNull();
    expect(reasonSuggested(plain, references, 4000)).toBe(true);
    expect(reasonSuggested(plain, references, 5000)).toBe(false);
  });

  it('CA-COT-08: con precios de temporada, solo las flores que lo tienen cambian', () => {
    const lines = linesFromModel({ ...ramo, recipe: [...ramo.recipe, { materialId: 'm-papel', measure: 'unidad', qty: '2', alternatives: [] }] }, catalog, null, true);
    expect(lines[0]).toMatchObject({ packagePriceCents: 40000, seasonApplied: true });
    expect(lines[1]).toMatchObject({ packagePriceCents: 1000, seasonApplied: false });
  });

  it('CA-COT-06: un borrador detecta precios viejos y «Usar los precios de hoy» no toca el precio final', () => {
    const lines = linesFromModel(ramo, catalog, null, false);
    const cheaper = new Map(catalog);
    cheaper.set('m-rosa', { ...rosa, packagePriceCents: 30000 });
    expect(staleLines(lines, cheaper)).toEqual([0]);
    const refreshed = refreshLines(lines, cheaper, false);
    expect(refreshed[0]).toMatchObject({ packagePriceCents: 30000, qty: '4', note: 'rojas' });
    expect(staleLines(refreshed, cheaper)).toEqual([]);
    const inactive = new Map(catalog);
    inactive.set('m-rosa', { ...rosa, active: false });
    expect(staleLines(lines, inactive)).toEqual([0]);
  });

  it('CA-COT-06: detecta el cambio de un precio que no se usó y conserva los snapshots previos', () => {
    const regular = linesFromModel(ramo, catalog, null, false);
    const seasonal = linesFromModel(ramo, catalog, null, true);
    const shiftedSeason = new Map(catalog).set(rosa.id, { ...rosa, seasonPriceCents: 30000 });
    const shiftedRegular = new Map(catalog).set(rosa.id, { ...rosa, packagePriceCents: 30000 });
    expect(staleLines(regular, shiftedSeason, false)).toEqual([0]);
    expect(staleLines(seasonal, shiftedRegular, true)).toEqual([0]);
    expect(staleLines(seasonal, catalog, true)).toEqual([]);

    const previousSnapshot = regular.map(({ otherPriceCents: _otherPriceCents, ...line }) => line);
    expect(validateRecord('quote', quoteRecord(previousSnapshot))).toBeNull();
    expect(staleLines(previousSnapshot, shiftedRegular, false)).toEqual([0]);
  });

  it('muestra «tu costo ×» con 2 decimales desde el valor sin redondear, no desde los 4 guardados (D-012)', () => {
    const lines = [lineFromMaterial({ ...papel, packagePriceCents: 20011 }, 'unidad', '1', false)];
    const { check } = quoteNumbers(lines, factors, 42123);
    expect(storedNumbers(lines, factors, 42123).effectiveFactor).toBe('2.1050');
    expect(check?.effectiveFactorShown).toBe('2.10');
  });

  it('dice dónde queda el precio final entre las referencias', () => {
    const references = storedNumbers(hundredPesos, factors, null).references;
    expect(pricePosition(21000, references)).toEqual({ kind: 'between', lower: 'al 80 %', upper: 'al 100 %' });
    expect(pricePosition(26000, references)).toEqual({ kind: 'equal', label: 'al 100 %' });
    expect(pricePosition(30000, references)).toEqual({ kind: 'above', label: 'al 100 %' });
    expect(pricePosition(10000, references)).toEqual({ kind: 'below', label: 'al 75 %' });
  });
});

describe('estados y vigencia', () => {
  it('acepta las transiciones del modelo de datos y rechaza las demás', () => {
    expect(transitionAllowed('borrador', 'enviada', 'modelo')).toBe(true);
    expect(transitionAllowed('enviada', 'aceptada', 'modelo')).toBe(true);
    expect(transitionAllowed('enviada', 'rechazada', 'modelo')).toBe(true);
    expect(transitionAllowed('borrador', 'cancelada', 'modelo')).toBe(true);
    expect(transitionAllowed('borrador', 'aceptada', 'modelo')).toBe(false);
    expect(transitionAllowed('borrador', 'aceptada', 'mostrador')).toBe(true);
    expect(transitionAllowed('enviada', 'borrador', 'modelo')).toBe(true);
    for (const closed of ['aceptada', 'rechazada', 'cancelada'] as const) expect(transitionAllowed(closed, 'borrador', 'modelo')).toBe(false);
    expect(transitionAllowed('rechazada', 'enviada', 'modelo')).toBe(false);
    expect(transitionAllowed('cancelada', 'enviada', 'modelo')).toBe(false);
  });

  it('la fecha local es la de la Ciudad de México, también cerca de la medianoche', () => {
    expect(localDate(new Date('2026-11-28T05:30:00Z'))).toBe('2026-11-27');
    expect(localDate(new Date('2026-11-28T06:30:00Z'))).toBe('2026-11-28');
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(validUntilFor(new Date('2026-11-28T05:30:00Z'), 3)).toBe('2026-11-30');
  });

  it('«Vencida» se deriva solo para enviadas con vigencia pasada', () => {
    const now = new Date('2026-12-04T18:00:00Z');
    expect(isExpired({ status: 'enviada', validUntil: '2026-12-03' }, now)).toBe(true);
    expect(isExpired({ status: 'enviada', validUntil: '2026-12-04' }, now)).toBe(false);
    expect(isExpired({ status: 'aceptada', validUntil: '2026-12-01' }, now)).toBe(false);
    expect(isExpired({ status: 'borrador' }, now)).toBe(false);
  });
});

describe('diccionario de cotizaciones y clientes', () => {
  it('acepta una cotización cuyos números salen de sus líneas', () => {
    expect(validateRecord('quote', quoteRecord(hundredPesos))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, {}, 21000))).toBeNull();
  });

  it('rechaza costos, referencias o factor que no coinciden con las líneas', () => {
    expect(validateRecord('quote', quoteRecord(hundredPesos, { costCents: 9000 }))).toBe('bad_fields:costCents:calculo');
    const references = storedNumbers(hundredPesos, factors, null).references.map((reference, index) => (index === 1 ? { ...reference, priceCents: 1 } : reference));
    expect(validateRecord('quote', quoteRecord(hundredPesos, { references: JSON.stringify(references) }))).toBe('bad_fields:references:calculo');
    expect(validateRecord('quote', quoteRecord(hundredPesos, { effectiveFactor: '9.9999' }, 21000))).toBe('bad_fields:effectiveFactor:calculo');
    expect(validateRecord('quote', quoteRecord(hundredPesos, { effectiveFactor: '2.1000' }))).toBe('bad_fields:effectiveFactor:calculo');
  });

  it('una enviada necesita precio final, cliente y fecha de envío', () => {
    const sent = { status: 'enviada', sentAt: '2026-11-27T19:00:00Z', clientId: 'c-1', validUntil: '2026-11-30' };
    expect(validateRecord('quote', quoteRecord(hundredPesos, sent, 21000))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, sent))).toBe('bad_fields:finalPriceCents:obligatorio');
    const { clientId: _client, ...withoutClient } = sent;
    expect(validateRecord('quote', quoteRecord(hundredPesos, withoutClient, 21000))).toBe('bad_fields:clientId:obligatorio');
    const { sentAt: _sent, ...withoutSentAt } = sent;
    expect(validateRecord('quote', quoteRecord(hundredPesos, withoutSentAt, 21000))).toBe('bad_fields:sentAt:obligatorio');
  });

  it('la descripción pública y el anticipo permiten snapshots anteriores sin esos campos', () => {
    const sent = { status: 'enviada', clientId: 'c-1', sentAt: '2026-11-27T19:00:00Z', validUntil: '2026-11-30' };
    expect(validateRecord('quote', quoteRecord(hundredPesos, sent, 21000))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, { ...sent, shareDescription: 'Descripción ficticia', shareDepositPercent: 0 }, 21000))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, { ...sent, shareDepositPercent: 101 }, 21000))).toBe('bad_fields:shareDepositPercent:entero');
    expect(validateRecord('quote', quoteRecord(hundredPesos, { ...sent, shareDescription: 'x'.repeat(501) }, 21000))).toBe('bad_fields:shareDescription:texto');
  });

  it('valida un descuento sin motivo en borrador, envío y cancelación', () => {
    const sent = { status: 'enviada', clientId: 'c-1', sentAt: '2026-11-27T19:00:00Z', validUntil: '2026-11-30' };
    expect(validateRecord('quote', quoteRecord(hundredPesos, {}, 17000))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, { status: 'cancelada' }, 17000))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, sent, 17000))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, { ...sent, status: 'cancelada' }, 17000))).toBeNull();
    expect(validateRecord('quote', quoteRecord(hundredPesos, { ...sent, finalReason: 'Cliente recurrente' }, 17000))).toBeNull();
  });

  it('el precio debajo del costo a precio propio conserva el factor negativo exacto con o sin motivo', () => {
    const lines = [...hundredPesos, lineFromMaterial(tarjeta, 'unidad', '1', false)];
    const sent = { status: 'enviada', clientId: 'c-1', sentAt: '2026-11-27T19:00:00Z', validUntil: '2026-11-30' };
    const record = quoteRecord(lines, { ...sent, finalReason: 'Ramo sencillo' }, 4000);
    expect(record.effectiveFactor).toBe('-0.1000');
    expect(validateRecord('quote', record)).toBeNull();
    expect(validateRecord('quote', { ...record, effectiveFactor: '0.1000' })).toBe('bad_fields:effectiveFactor:calculo');
    expect(validateRecord('quote', { ...record, finalReason: null })).toBeNull();
  });

  it('valida las líneas: tipo, unidad de la receta y cantidad positiva', () => {
    const bad = [{ ...hundredPesos[0], recipeUnit: 'kilo' }] as QuoteSnapshotLine[];
    expect(validateRecord('quote', { ...quoteRecord(hundredPesos), lines: JSON.stringify(bad) })).toBe('bad_fields:lines:elemento');
    const zero = [{ ...hundredPesos[0], qty: '0' }] as QuoteSnapshotLine[];
    expect(validateRecord('quote', { ...quoteRecord(hundredPesos), lines: JSON.stringify(zero) })).toBe('bad_fields:lines:elemento');
    const invalidPrice = [{ ...hundredPesos[0], otherPriceCents: -1 }] as QuoteSnapshotLine[];
    expect(validateRecord('quote', { ...quoteRecord(hundredPesos), lines: JSON.stringify(invalidPrice) })).toBe('bad_fields:lines:elemento');
    const adjustment: QuoteSnapshotLine[] = [...hundredPesos, { type: 'ajuste', label: 'Mano de obra', amountCents: 5000, applyFactor: false }];
    expect(validateRecord('quote', quoteRecord(adjustment))).toBeNull();
  });

  it('60 líneas sencillas con IDs UUID y ambos precios caben en el límite vigente', () => {
    const material = { ...rosa, id: '4e04c845-ebcb-4008-9f89-9f553f24df51' };
    const line = lineFromMaterial(material, 'unidad', '1', false);
    expect(validateRecord('quote', quoteRecord(Array(60).fill(line)))).toBeNull();
  });

  it('rechaza montos de línea y referencia que exceden los enteros seguros', () => {
    const record = quoteRecord(hundredPesos);
    const [material] = hundredPesos;
    const unsafe = Number.MAX_SAFE_INTEGER + 1;
    expect(validateRecord('quote', { ...record, lines: JSON.stringify([{ ...material, packagePriceCents: unsafe }]) }))
      .toBe('bad_fields:lines:elemento');
    expect(validateRecord('quote', { ...record, lines: JSON.stringify([{ type: 'ajuste', label: 'Ajuste', applyFactor: false, amountCents: unsafe }]) }))
      .toBe('bad_fields:lines:elemento');
    const references = JSON.parse(record.references as string);
    references[0].priceCents = unsafe;
    expect(validateRecord('quote', { ...record, references: JSON.stringify(references) })).toBe('bad_fields:references:elemento');
  });

  it('distingue exceder los 16 KB de superar el número de líneas', () => {
    const material = { ...rosa, name: 'Flor ficticia de nombre largo', id: '4e04c845-ebcb-4008-9f89-9f553f24df51' };
    const line = lineFromMaterial(material, 'unidad', '3', false, 'Una nota ficticia de la receta.');
    expect(validateRecord('quote', quoteRecord(Array(60).fill(line)))).toBe('bad_fields:lines:tamaño');
  });

  it('entry no cambia y anonymizedAt solo lo escribe el servidor', () => {
    expect(changedImmutableField('quote', quoteRecord(hundredPesos), { entry: 'cero' })).toBe('entry');
    expect(serverOnlyField('quote', { anonymizedAt: '2026-11-27T19:00:00Z' })).toBe('anonymizedAt');
    expect(serverOnlyField('client', { mergedInto: 'c-2' })).toBe('mergedInto');
    expect(serverOnlyField('client', { name: 'Cliente ficticia' })).toBeNull();
  });

  it('un cliente necesita nombre y canal, y el teléfono ya en E.164', () => {
    const client = { ...author, name: 'Cliente ficticia', channel: 'whatsapp' };
    expect(validateRecord('client', client)).toBeNull();
    expect(validateRecord('client', { ...client, phone: '+525512345678' })).toBeNull();
    expect(validateRecord('client', { ...client, phone: '55 1234 5678' })).toBe('bad_fields:phone:telefono');
    expect(validateRecord('client', { ...client, channel: 'correo' })).toBe('bad_fields:channel:enumeración');
    const { name: _name, ...withoutName } = client;
    expect(validateRecord('client', withoutName)).toBe('bad_fields:name:obligatorio');
  });

  it('una cotización se crea, edita y borra; un cliente también se fusiona', () => {
    expect(kindAllowed('quote', 'update')).toBe(true);
    expect(kindAllowed('quote', 'accept_merge')).toBe(false);
    expect(kindAllowed('client', 'accept_merge')).toBe(true);
  });

  it('inconsistentNumbers detecta un factor sin precio final', () => {
    const numbers = storedNumbers(hundredPesos, factors, null);
    expect(inconsistentNumbers({ lines: hundredPesos, references: numbers.references, costCents: numbers.costCents, finalPriceCents: null, effectiveFactor: '2.1000' })).toBe('effectiveFactor');
  });

  it('propaga isPromo y resuelve activeQuotePromo incluso ante precios iguales (#135)', () => {
    const promoFactors: Factor[] = [
      { id: 'f100', label: 'Al 100 %', multiplier: '2.6', isBase: true },
      { id: 'f80', label: 'Al 80 %', multiplier: '2.0', isBase: false },
      { id: 'fpromo', label: 'Promoción Día de Muertos', multiplier: '2.0', isBase: false, isPromo: true },
    ];
    const numbers = storedNumbers(hundredPesos, promoFactors, 20000);
    expect(numbers.references.find((r) => r.factorId === 'fpromo')?.isPromo).toBe(true);
    expect(factorsOf(numbers.references).find((f) => f.id === 'fpromo')?.isPromo).toBe(true);

    // Empate sin selected no activa promoción falsa.
    expect(activeQuotePromo({ references: numbers.references, finalPriceCents: 20000 })).toBeNull();

    // Al seleccionar explícitamente la referencia promocional, activeQuotePromo devuelve ambos importes.
    const withPromo = numbers.references.map((r) => r.factorId === 'fpromo' ? { ...r, selected: true } : r);
    expect(activeQuotePromo({ references: withPromo, finalPriceCents: 20000 })).toEqual({
      factorId: 'fpromo',
      label: 'Promoción Día de Muertos',
      regularPriceCents: 26000,
      promoPriceCents: 20000,
    });

    // Seleccionar la referencia habitual con mismo importe no activa promoción.
    const withRegular = numbers.references.map((r) => r.factorId === 'f80' ? { ...r, selected: true } : r);
    expect(activeQuotePromo({ references: withRegular, finalPriceCents: 20000 })).toBeNull();

    const regular = numbers.references[0]!;
    const promo = numbers.references.find((r) => r.factorId === 'fpromo')!;
    expect(activeQuotePromo({ references: [regular, promo], finalPriceCents: 20000 })?.factorId).toBe(promo.factorId);
    expect(activeQuotePromo({ references: [regular, promo, { ...promo, factorId: 'otro' }], finalPriceCents: 20000 })).toBeNull();
    expect(activeQuotePromo({ references: [{ ...regular, selected: false }, promo], finalPriceCents: 20000 })).toBeNull();

    // El diccionario acepta isPromo/selected booleanos y rechaza otros tipos.
    expect(validateRecord('quote', { ...quoteRecord(hundredPesos, {}, 20000), references: JSON.stringify(withPromo) })).toBeNull();
    const invalidPromo = numbers.references.map((r) => r.factorId === 'fpromo' ? { ...r, isPromo: 'si' } : r);
    expect(validateRecord('quote', { ...quoteRecord(hundredPesos), references: JSON.stringify(invalidPromo) })).toBe('bad_fields:references:elemento');
  });
});
