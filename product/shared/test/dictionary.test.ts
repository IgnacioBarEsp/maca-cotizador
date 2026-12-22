import { describe, expect, it } from 'vitest';
import { changedImmutableField, isRealInstant, kindAllowed, LIST_MAX_ITEMS, newImpossibleInstant, validateRecord } from '../src/domain/dictionary';
import { SEED_SETTINGS } from '../src/domain/seed';
import type { Fields } from '../src/protocol/types';

const author = { createdBy: 'uid-ficticio', createdAt: '2026-11-13T18:00:00Z' };

const material = (patch: Fields = {}): Fields => ({
  ...author,
  name: 'Rosa ficticia',
  kind: 'flor',
  recipeUnit: 'tallo',
  packagePriceCents: 25000,
  unitsPerPackage: 10,
  applyFactor: true,
  active: true,
  ...patch,
});

const line = { materialId: 'm-rosa', measure: 'unidad', qty: '3', alternatives: [] };
const model = (patch: Fields = {}): Fields => ({ ...author, name: 'Ramo ficticio', recipe: JSON.stringify([line]), active: true, ...patch });
const purchase = { id: 'p-10', label: 'Paquete de 10', unitsPerPackage: 10, packagePriceCents: 10000, active: true };

describe('diccionario de datos (D-044)', () => {
  it('protege seedDigest inmutable en filas existentes', () => {
    const first = 'a'.repeat(64);
    const second = 'b'.repeat(64);
    expect(changedImmutableField('material', material({ seedDigest: first }), { seedDigest: second })).toBe('seedDigest');
    expect(changedImmutableField('model', model({ seedDigest: first }), { seedDigest: second })).toBe('seedDigest');
    expect(changedImmutableField('material', material({ seedDigest: first }), { seedDigest: first })).toBeNull();
    expect(changedImmutableField('model', model({ seedDigest: first }), { seedDigest: first })).toBeNull();
    expect(changedImmutableField('material', material(), { seedDigest: first })).toBe('seedDigest');
    expect(changedImmutableField('model', model(), { seedDigest: first })).toBe('seedDigest');
  });

  it('rechaza seedDigest malformado sin invalidar los campos previos', () => {
    expect(validateRecord('material', material())).toBeNull();
    expect(validateRecord('material', material({ seedDigest: 'A'.repeat(64) }))).not.toBeNull();
    expect(validateRecord('material', material({ seedDigest: 'a'.repeat(63) }))).not.toBeNull();
    expect(validateRecord('material', material({ seedDigest: 'g'.repeat(64) }))).not.toBeNull();
    expect(validateRecord('material', material({ seedDigest: 'a'.repeat(64) }))).toBeNull();
  });

  it('acepta page117 y pagePosts117 válidos y rechaza los inválidos (#565)', () => {
    const setting = { ...SEED_SETTINGS, page117: JSON.stringify({ prices: 'off' }), pagePosts117: '[]' };
    expect(validateRecord('setting', setting)).toBeNull();
    expect(validateRecord('setting', { ...setting, page117: JSON.stringify({ prices: 'on' }) })).toBe('bad_fields:page117:precios');
    expect(validateRecord('setting', { ...setting, pagePosts117: JSON.stringify([{ id: 'r1', kind: 'red', title: 't', date: '2026-12-18', url: 'https://otro.example/x', visible: true }]) }))
      .toBe('bad_fields:pagePosts117:enlace');
    const validModel = model({ page117: JSON.stringify({ visible: true, glb: 'assets/3d-web-v2/ramo.glb' }) });
    expect(validateRecord('model', validModel)).toBeNull();
    expect(validateRecord('model', { ...validModel, page117: JSON.stringify({ visible: true, glb: 'otra/ruta.glb' }) })).toBe('bad_fields:page117:glb');
  });

  it('acepta registros válidos y los ajustes sembrados', () => {
    expect(validateRecord('material', material())).toBeNull();
    expect(validateRecord('material', material({ synonyms: JSON.stringify(['roja']), seasonPriceCents: 30000, notes: 'nota', photoKey: '0123456789abcdef0123456789abcdef' }))).toBeNull();
    expect(validateRecord('material', material({ photoKey: '' }))).toBe('bad_fields:photoKey:texto');
    expect(validateRecord('model', model({ variants: JSON.stringify([{ id: 'jumbo', label: 'Jumbo', multiplier: '2' }]) }))).toBeNull();
    expect(validateRecord('setting', SEED_SETTINGS)).toBeNull();
  });

  it('rechaza campos obligatorios ausentes, tipos y enumeraciones inválidas', () => {
    const { name: _name, ...withoutName } = material();
    expect(validateRecord('material', withoutName)).toBe('bad_fields:name:obligatorio');
    expect(validateRecord('material', material({ kind: 'planta' }))).toBe('bad_fields:kind:enumeración');
    expect(validateRecord('material', material({ packagePriceCents: 12.5 }))).toBe('bad_fields:packagePriceCents:entero');
    expect(validateRecord('material', material({ unitsPerPackage: 0 }))).toBe('bad_fields:unitsPerPackage:entero');
    expect(validateRecord('material', material({ createdAt: '13/11/2026' }))).toBe('bad_fields:createdAt:instante');
  });

  it('rechaza campos que el diccionario no conoce', () => {
    expect(validateRecord('material', material({ costoInterno: 1 }))).toBe('bad_fields:costoInterno:desconocido');
  });

  it('acepta binnedAt117 + binBatch117 y rechaza binBatch117 inválido', () => {
    const at = '2026-12-18T10:00:00.000Z';
    const client = { createdBy: 'uid-ficticio', createdAt: author.createdAt, name: 'Clienta ficticia', channel: 'whatsapp' };
    const rows: Array<[Parameters<typeof validateRecord>[0], Fields]> = [
      ['material', material({ binnedAt117: at, binBatch117: 'lote-1' })],
      ['model', model({ binnedAt117: at, binBatch117: 'lote_1' })],
      ['client', { ...client, binnedAt117: at, binBatch117: 'lote1' }],
    ];
    for (const [entity, fields] of rows) {
      expect(validateRecord(entity, fields)).toBeNull();
      expect(validateRecord(entity, { ...fields, binBatch117: 'lote/1' })).toBe('bad_fields:binBatch117:id');
      expect(validateRecord(entity, { ...fields, binBatch117: 'x'.repeat(65) })).toBe('bad_fields:binBatch117:id');
      delete fields.binBatch117;
      expect(validateRecord(entity, fields)).toBeNull();
    }
  });

  it('no acepta como conocidos los nombres de Object.prototype', () => {
    for (const key of ['constructor', 'toString', 'hasOwnProperty']) {
      expect(validateRecord('material', material({ [key]: 'x' })), key).toBe(`bad_fields:${key}:desconocido`);
    }
    // JSON.parse creates an own "__proto__" key, as a request body would.
    const withProto = { ...material(), ...(JSON.parse('{"__proto__":"x"}') as object) };
    expect(validateRecord('material', withProto)).toBe('bad_fields:__proto__:desconocido');
  });

  it('valida recetas: entre 1 y 60 líneas, cantidades positivas y medidas conocidas', () => {
    expect(validateRecord('model', model({ recipe: '[]' }))).toBe('bad_fields:recipe:lista');
    expect(validateRecord('model', model({ recipe: JSON.stringify([{ ...line, qty: '0' }]) }))).toBe('bad_fields:recipe:elemento');
    expect(validateRecord('model', model({ recipe: JSON.stringify([{ ...line, measure: 'caja' }]) }))).toBe('bad_fields:recipe:elemento');
    expect(validateRecord('model', model({ recipe: JSON.stringify(Array.from({ length: LIST_MAX_ITEMS + 1 }, () => line)) }))).toBe('bad_fields:recipe:lista');
    expect(validateRecord('model', model({ recipe: 'no es json' }))).toBe('bad_fields:recipe:json');
  });

  it('acepta presentaciones opcionales con precio cero y unidades en ambos límites', () => {
    const presentations = JSON.stringify([
      { ...purchase, unitsPerPackage: 1, packagePriceCents: 0 },
      { ...purchase, id: 'p-max', unitsPerPackage: 100_000, seasonPriceCents: 0, active: false },
    ]);
    expect(validateRecord('material', material({ presentations }))).toBeNull();
    expect(validateRecord('material', material({ presentations: '[]' }))).toBeNull();
  });

  it('rechaza presentaciones mal formadas o con identificadores repetidos', () => {
    for (const patch of [
      { id: '' }, { label: ' ' }, { active: undefined }, { unitsPerPackage: 0 }, { unitsPerPackage: 1.5 },
      { unitsPerPackage: 100_001 }, { packagePriceCents: -1 }, { packagePriceCents: 1.5 }, { seasonPriceCents: '100' },
    ]) {
      const presentations = JSON.stringify([{ ...purchase, ...patch }]);
      expect(validateRecord('material', material({ presentations })), presentations).toBe('bad_fields:presentations:elemento');
    }
    const presentations = JSON.stringify([purchase, { ...purchase, label: 'Otra compra' }]);
    expect(validateRecord('material', material({ presentations }))).toBe('bad_fields:presentations:lista');
    expect(validateRecord('material', material({ presentations: '{}' }))).toBe('bad_fields:presentations:lista');
  });

  it('acepta unidad propia válida en presentaciones y rechaza una fuera del catálogo (#607)', () => {
    expect(validateRecord('material', material({ presentations: JSON.stringify([{ ...purchase, recipeUnit: 'caja' }]) }))).toBeNull();
    expect(validateRecord('material', material({ presentations: JSON.stringify([{ ...purchase, recipeUnit: 'caja', packagePriceCents: null }]) }))).toBeNull();
    for (const recipeUnit of ['kilo', '', ' ', 10, null]) {
      expect(validateRecord('material', material({ presentations: JSON.stringify([{ ...purchase, recipeUnit }]) })), String(recipeUnit)).toBe('bad_fields:presentations:elemento');
      expect(validateRecord('material', material({ presentations: JSON.stringify([{ ...purchase, recipeUnit, packagePriceCents: null }]) })), String(recipeUnit)).toBe('bad_fields:presentations:elemento');
    }
  });

  it('acepta icon y color opcionales del insumo, separados de colors (#607)', () => {
    expect(validateRecord('material', material())).toBeNull();
    expect(validateRecord('material', material({ icon: 'flor', color: '#AABBCC' }))).toBeNull();
    expect(validateRecord('material', material({ icon: null, color: null }))).toBeNull();
    const patches: Fields[] = [{ icon: 1 }, { icon: ' ' }, { color: false }, { color: '' }];
    for (const patch of patches) {
      expect(validateRecord('material', material(patch))).toMatch(/^bad_fields:/);
    }
    expect(validateRecord('material', material({
      color: '#AABBCC',
      colors: JSON.stringify([{ id: 'rojo', label: 'Rojo ficticio', hex: '#FF0000', active: true }]),
    }))).toBeNull();
  });

  it('valida la forma de la referencia a una presentación sin consultar el catálogo', () => {
    const withPresentation = (presentationId: unknown) => model({ recipe: JSON.stringify([{ ...line, presentationId }]) });
    expect(validateRecord('model', withPresentation('p-10'))).toBeNull();
    expect(validateRecord('model', withPresentation(null))).toBeNull();
    for (const value of ['', ' ', 10, false, {}]) {
      expect(validateRecord('model', withPresentation(value))).toBe('bad_fields:recipe:elemento');
    }
  });

  it('acepta colores válidos con identificadores estables y estados activo o inactivo', () => {
    const colors = JSON.stringify([
      { id: 'rojo', label: 'Rojo ficticio', hex: '#FF0000', active: true },
      { id: 'blanco', label: 'Blanco ficticio', hex: '#ffffff', active: false },
    ]);
    expect(validateRecord('material', material({ colors }))).toBeNull();
    expect(validateRecord('material', material({ colors: '[]' }))).toBeNull();
  });

  it('rechaza colores con hex inválido', () => {
    for (const hex of ['rojo', '#GGGGGG', '#12345', '123456']) {
      const colors = JSON.stringify([{ id: 'rojo', label: 'Rojo ficticio', hex, active: true }]);
      expect(validateRecord('material', material({ colors })), hex).toBe('bad_fields:colors:elemento');
    }
  });

  it('rechaza colores con identificadores repetidos', () => {
    const colors = JSON.stringify([
      { id: 'rojo', label: 'Rojo ficticio', hex: '#FF0000', active: true },
      { id: 'rojo', label: 'Otro rojo ficticio', hex: '#AA0000', active: true },
    ]);
    expect(validateRecord('material', material({ colors }))).toBe('bad_fields:colors:lista');
    expect(validateRecord('material', material({ colors: '{}' }))).toBe('bad_fields:colors:lista');
  });

  it('acepta precio pendiente nulo en presentaciones sin confundirlo con precio cero', () => {
    const presentations = JSON.stringify([
      { ...purchase, id: 'p-pendiente', packagePriceCents: null },
      { ...purchase, id: 'p-cero', packagePriceCents: 0 },
    ]);
    expect(validateRecord('material', material({ presentations }))).toBeNull();
  });

  it('acepta tamaño opcional en presentaciones', () => {
    const withSize = JSON.stringify([{ ...purchase, size: 'Grande' }]);
    const withoutSize = JSON.stringify([{ ...purchase }]);
    expect(validateRecord('material', material({ presentations: withSize }))).toBeNull();
    expect(validateRecord('material', material({ presentations: withoutSize }))).toBeNull();
  });

  it('acepta compras con colorId que coincide con un color del material', () => {
    const colors = JSON.stringify([{ id: 'rojo', label: 'Rojo ficticio', hex: '#FF0000', active: true }]);
    const presentations = JSON.stringify([{ ...purchase, colorId: 'rojo' }]);
    expect(validateRecord('material', material({ colors, presentations }))).toBeNull();
  });

  it('rechaza compras cuyo colorId no existe entre los colores del material', () => {
    const colors = JSON.stringify([{ id: 'rojo', label: 'Rojo ficticio', hex: '#FF0000', active: true }]);
    const presentations = JSON.stringify([{ ...purchase, colorId: 'azul' }]);
    expect(validateRecord('material', material({ colors, presentations }))).toMatch(/^bad_fields:/);
    expect(validateRecord('material', material({ presentations }))).toMatch(/^bad_fields:/);
    const byLabel = JSON.stringify([{ ...purchase, colorId: 'Rojo ficticio' }]);
    expect(validateRecord('material', material({ colors, presentations: byLabel }))).toMatch(/^bad_fields:/);
  });

  it('valida la forma de colorId en las líneas de receta sin consultar el catálogo', () => {
    const withColor = (colorId: unknown) => model({ recipe: JSON.stringify([{ ...line, presentationId: 'p-10', colorId }]) });
    expect(validateRecord('model', withColor('rojo'))).toBeNull();
    expect(validateRecord('model', withColor(null))).toBeNull();
    for (const value of ['', ' ', 10, false, {}]) {
      expect(validateRecord('model', withColor(value)), String(value)).toBe('bad_fields:recipe:elemento');
    }
  });

  it('exige exactamente un factor base con identificadores únicos', () => {
    const twoBases = JSON.stringify([
      { id: 'a', label: 'A', multiplier: '2', isBase: true },
      { id: 'b', label: 'B', multiplier: '1.5', isBase: true },
    ]);
    expect(validateRecord('setting', { ...SEED_SETTINGS, factors: twoBases })).toBe('bad_fields:factors:lista');
    expect(validateRecord('setting', { ...SEED_SETTINGS, factors: JSON.stringify([{ id: 'a', label: 'A', multiplier: '0', isBase: true }]) })).toBe('bad_fields:factors:elemento');
  });

  it('rechaza un campo JSON de más de 16 KB y un registro de más de 32 KB', () => {
    expect(validateRecord('material', material({ synonyms: JSON.stringify(Array.from({ length: 20 }, () => 'x'.repeat(120))) }))).toBeNull();
    const longNote = { ...line, note: 'n'.repeat(120) };
    const heavy = JSON.stringify(Array.from({ length: 60 }, (_, index) => ({ ...longNote, materialId: `m-${index}`, alternatives: Array.from({ length: 10 }, (_v, i) => `alt-${index}-${i}`) })));
    expect(validateRecord('model', model({ recipe: heavy }))).toBe('bad_fields:recipe:tamaño');
  });

  it('no deja cambiar el autor ni la fecha de creación', () => {
    expect(changedImmutableField('material', material(), { createdBy: 'otra' })).toBe('createdBy');
    expect(changedImmutableField('material', material(), { createdAt: author.createdAt, name: 'Otro' })).toBeNull();
  });

  it('setting solo admite update; material y model admiten crear, editar y borrar', () => {
    expect(kindAllowed('setting', 'update')).toBe(true);
    expect(kindAllowed('setting', 'delete')).toBe(false);
    expect(kindAllowed('setting', 'create')).toBe(false);
    expect(kindAllowed('material', 'delete')).toBe(true);
    expect(kindAllowed('model', 'append')).toBe(false);
  });

  it('valida la entidad redemption y su kind create/update (#566)', () => {
    const redemption = (patch: Fields = {}): Fields => ({
      ...author,
      clientId: 'cliente-ficticia',
      cardNumber: 1,
      attempt: 1,
      giftOrderId: 'cf-cliente-ficticia-1-r1',
      redeemedAt: '2026-12-14T18:00:00Z',
      redeemedBy: 'uid-ficticio',
      undoneAt: null,
      ...patch,
    });
    expect(validateRecord('redemption', redemption())).toBeNull();
    expect(validateRecord('redemption', redemption({ attempt: 0 }))).toBe('bad_fields:attempt:entero');
    expect(kindAllowed('redemption', 'create')).toBe(true);
    expect(kindAllowed('redemption', 'update')).toBe(true);
    expect(kindAllowed('redemption', 'delete')).toBe(false);
  });
});

describe('instantes que no existen (#268)', () => {
  it('isRealInstant rechaza horas, minutos, segundos, meses y días que no existen', () => {
    expect(isRealInstant('2026-12-11T08:00:00.123Z')).toBe(true);
    expect(isRealInstant('2028-02-29T23:59:59Z')).toBe(true);
    for (const value of ['2026-12-11T25:00:00Z', '2026-12-11T24:00:00Z', '2026-12-11T10:61:00Z', '2026-12-11T10:00:60Z',
      '2026-13-01T10:00:00Z', '2026-02-31T10:00:00Z', '2026-02-29T10:00:00Z', '2026-12-00T10:00:00Z']) {
      expect(isRealInstant(value), value).toBe(false);
    }
  });

  it('newImpossibleInstant revisa solo lo que se escribe nuevo, así que un registro viejo con esa fecha se sigue editando', () => {
    expect(newImpossibleInstant('client', null, { createdAt: '2026-02-31T10:00:00Z', name: 'Clienta ficticia' })).toBe('bad_fields:createdAt:instante');
    expect(newImpossibleInstant('quote', { sentAt: '2026-12-01T10:00:00Z' }, { sentAt: '2026-12-11T25:00:00Z' })).toBe('bad_fields:sentAt:instante');
    expect(newImpossibleInstant('quote', { sentAt: '2026-12-11T25:00:00Z' }, { sentAt: '2026-12-11T25:00:00Z', notes: 'x' })).toBeNull();
    expect(newImpossibleInstant('quote', null, { createdAt: '2026-12-11T08:00:00Z', validUntil: '2026-12-18' })).toBeNull();
    // Only instant fields: a title that looks like a date is text (#268, Codex).
    expect(newImpossibleInstant('quote', null, { title: '2026-02-31T10:00:00Z' })).toBeNull();
  });
});

describe('teléfono condicional por canal (#645)', () => {
  const client = (patch: Fields = {}): Fields => ({
    ...author, name: 'Clienta ficticia', phone: '+525550000142', channel: 'whatsapp', ...patch,
  });

  it('valida genérico y legacy sin contexto sin invalidar filas previas ni reunión #629', () => {
    expect(validateRecord('client', client({ phone: null }))).toBeNull();
    expect(validateRecord('client', client({ phone: null, channel: 'telefono' }))).toBeNull();
    expect(validateRecord('client', client({ phone: null, channel: 'whatsapp', mergedInto: 'otra' }))).toBeNull();
  });

  it('exige teléfono en create WhatsApp o Teléfono y lo permite opcional en otros canales o legacy', () => {
    expect(validateRecord('client', client({ phone: null }), { create: true })).toBe('bad_fields:phone:obligatorio');
    expect(validateRecord('client', client({ phone: null, channel: 'telefono' }), { create: true })).toBe('bad_fields:phone:obligatorio');
    for (const channel of ['instagram', 'visita', 'facebook', 'plataforma', 'otro'] as const) {
      expect(validateRecord('client', client({ phone: null, channel }), { create: true }), channel).toBeNull();
    }
    expect(validateRecord('client', client({ phone: '12' }), { create: true })).toBe('bad_fields:phone:telefono');
  });

  it('en update solo exige si cambia contacto y conserva pares legacy sin cambios', () => {
    const legacy = client({ phone: null });
    expect(validateRecord('client', { ...legacy, notes: 'Nota nueva' }, { before: legacy })).toBeNull();
    expect(validateRecord('client', { ...legacy, notes: 'Nota nueva' }, { create: false, before: legacy })).toBeNull();
    expect(validateRecord('client', { ...legacy, channel: 'telefono' }, { before: legacy })).toBe('bad_fields:phone:obligatorio');
    expect(validateRecord('client', { ...legacy, phone: '+525550000099' }, { before: legacy })).toBeNull();
    const withPhone = client();
    expect(validateRecord('client', { ...withPhone, phone: null }, { before: withPhone })).toBe('bad_fields:phone:obligatorio');
  });
});
