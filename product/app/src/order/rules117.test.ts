import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { readDeliveryRules } from '../../../shared/src/domain/delivery';
import {
  applySampleFactors117,
  buildRulesPatch117,
  buildRulesScalarPatch117,
  examplePriceCents117,
  formFromRules117,
  isRulesFormDirty117,
  percentLabel117,
  planRulesDelivery117,
  priceExample117,
  readRules117,
  rebaseRulesDraft117,
  rebaseRulesFactorFields117,
  refreshFactorConflictRefs117,
  removeZoneRow117,
  resolveRulesFieldConflict117,
  restoreZoneRow117,
  retentionChange117,
  retentionConfirmText117,
  validateRules117,
  type Rules117Form,
  type Rules117Values,
} from './rules117';

const setting = (overrides: Record<string, unknown> = {}) => ({ ...SEED_SETTINGS, ...overrides });

function baseValues(overrides: Record<string, unknown> = {}): Rules117Values {
  return readRules117(setting(overrides), 7);
}

function edit(values: Rules117Values, patch: Partial<Rules117Form>): Rules117Form {
  return { ...formFromRules117(values), ...patch };
}

function factor(values: Rules117Values, index: 0 | 1 | 2, patch: Partial<Rules117Form['factors'][number]>): Rules117Form {
  const form = formFromRules117(values);
  return {
    ...form,
    factors: form.factors.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)),
  };
}

const zonesOf = (zones: { id: string; name: string; suggestedCents: number }[]) => ({ zones: JSON.stringify(zones) });

const ZONES = [
  { id: 'z1', name: 'Centro', suggestedCents: 9000 },
  { id: 'z2', name: 'Sur', suggestedCents: 12000 },
];

const rows = (labels: string[], prefix = 'n') => labels.map((label, index) => ({ id: `${prefix}${index + 1}`, label }));

describe('rules117 · leer el taller y armar el formulario', () => {
  it('lee los valores guardados de setting y los pasa a filas con su id', () => {
    const values = baseValues();
    expect(values.baseRevision).toBe(7);
    expect(values.advance).toBe('50');
    expect(values.days).toBe('2');
    expect(values.turns).toEqual([
      { id: 't1', label: 'Turno 1' },
      { id: 't1-lunes', label: 'Turno 1 (lunes)' },
      { id: 't2', label: 'Turno 2' },
    ]);
    expect(values.zones).toEqual([]);
    expect(values.cut).toBe('20');
    expect(values.settle).toBe(true);
    expect(values.autoNames).toBe(true);
    expect(values.factors.map((row) => row.multiplier)).toEqual(['2.6', '1.8', '1.75']);
    expect(values.factors.map((row) => row.name)).toEqual(['Habitual', 'Frecuente', 'Especial']);
    expect(values.retain).toBe('30');
  });

  it('muestra los días desde leadTimeHours redondeando hacia arriba si no es múltiplo de 24', () => {
    const values = baseValues({ leadTimeHours: 30 });
    expect(values.days).toBe('2');
    expect(buildRulesPatch117(values, formFromRules117(values))).toEqual({});
    expect(buildRulesPatch117(values, edit(values, { days: '3' }))).toEqual({ leadTimeHours: 72 });
    expect(buildRulesPatch117(baseValues({ leadTimeHours: 0 }), edit(baseValues({ leadTimeHours: 0 }), { days: '0' }))).toEqual({});
  });

  it('lee la hora límite como hora 0–23 y la escribe de nuevo como HH:00', () => {
    const values = baseValues({ shiftChangeCutoff: '08:30' });
    expect(values.cut).toBe('8');
    expect(buildRulesPatch117(values, edit(values, { cut: '9' }))).toEqual({ shiftChangeCutoff: '09:00' });
    expect(buildRulesPatch117(values, edit(values, { cut: '8' }))).toEqual({});
    expect(baseValues({ shiftChangeCutoff: '20:00' }).cut).toBe('20');
    expect(baseValues({ shiftChangeCutoff: 'no es hora' }).cut).toBe('20');
  });

  it('junta turnos activos y zonas como filas con id y conserva nombres personalizados', () => {
    const values = baseValues({
      ...zonesOf(ZONES),
      factors: JSON.stringify([
        { id: 'p', label: 'Habitual', multiplier: '2.6', isBase: true },
        { id: 'm', label: 'Frecuente', multiplier: '1.8', isBase: false },
        { id: 'l', label: 'Especial', multiplier: '1.75', isBase: false },
      ]),
      pricingMode: 'independent',
    });
    expect(values.zones).toEqual([
      { id: 'z1', label: 'Centro', suggestedCents: 9000 },
      { id: 'z2', label: 'Sur', suggestedCents: 12000 },
    ]);
    expect(values.autoNames).toBe(false);
    expect(values.factors.map((row) => row.name)).toEqual(['Habitual', 'Frecuente', 'Especial']);
  });

  it('detecta nombres automáticos con etiquetas +% y no lista turnos apagados', () => {
    const values = baseValues({
      factors: JSON.stringify([
        { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true },
        { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false },
        { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false },
      ]),
      pricingMode: 'independent',
      shifts: JSON.stringify([
        { id: 't1', label: 'Día', start: '10:00', end: '14:00', weekdays: [1, 2, 3], off: false },
        { id: 't2', label: 'Viejo', start: '15:00', end: '18:00', weekdays: [], off: true, lastWeekdays: [4, 5] },
      ]),
    });
    expect(values.autoNames).toBe(true);
    expect(values.turns).toEqual([{ id: 't1', label: 'Día' }]);
  });

  it('conserva una etiqueta con coma como una sola fila, sin partir por comas', () => {
    const shifts = JSON.parse(String(SEED_SETTINGS.shifts));
    shifts[0].label = 'Mañana, temprano';
    const values = baseValues({ shifts: JSON.stringify(shifts) });
    expect(values.turns[0]).toEqual({ id: 't1', label: 'Mañana, temprano' });
    const patch = buildRulesPatch117(values, edit(values, { advance: '60' }), { today: '2026-12-18' });
    expect(patch).toEqual({ depositPercent: 60 });
    expect(JSON.parse(String(SEED_SETTINGS.shifts))[0].label).toBe('Turno 1');
  });
});

describe('rules117 · porcentaje y ejemplo con $100', () => {
  it('calcula el cambio sobre el costo y el ejemplo antes de extras', () => {
    expect(percentLabel117('2.6')).toBe('+160 %');
    expect(percentLabel117('1.8')).toBe('+80 %');
    expect(percentLabel117('1.75')).toBe('+75 %');
    expect(percentLabel117('2,6')).toBe('+160 %');
    expect(percentLabel117('1')).toBe('0 %');
    expect(percentLabel117('0.5')).toBe('-50 %');
    expect(percentLabel117('2.6125')).toBe('+161.25 %');
    expect(percentLabel117('0')).toBe('');
    expect(percentLabel117('-1')).toBe('');
    expect(percentLabel117('')).toBe('');

    expect(priceExample117('2.6')).toBe('Con $100 de costo, cobras $260 antes de extras.');
    expect(priceExample117('1.8')).toBe('Con $100 de costo, cobras $180 antes de extras.');
    expect(priceExample117('1.75')).toBe('Con $100 de costo, cobras $175 antes de extras.');
    expect(priceExample117('2.6125')).toBe('Con $100 de costo, cobras $261.25 antes de extras.');
    expect(priceExample117('0')).toBe('');
  });

  it('calcula el precio de un ramo con el mismo redondeo del dominio', () => {
    expect(examplePriceCents117(10000, '2.6')).toBe(26000);
    expect(examplePriceCents117(12345, '1.75')).toBe(21604);
    expect(examplePriceCents117(10000, '0')).toBeNull();
    expect(examplePriceCents117(-1, '2.6')).toBeNull();
  });
});

describe('rules117 · validar cada borde en su campo', () => {
  const values = baseValues();
  const validate = (patch: Partial<Rules117Form>) => validateRules117(values, edit(values, patch));

  it('acepta el formulario completo tal como se leyó', () => {
    expect(validateRules117(values, formFromRules117(values))).toEqual({ valid: true, errors: {} });
  });

  it('rechaza valores inválidos en su campo sin guardar nada', () => {
    expect(validate({ advance: '0' }).valid).toBe(true);
    expect(validate({ advance: '100' }).valid).toBe(true);
    for (const advance of ['-1', '101', '50.5', '', 'abc']) {
      const result = validate({ advance });
      expect(result.valid, advance).toBe(false);
      expect(result.errors.advance, advance).toBeTruthy();
    }
    for (const days of ['-1', '1.5', '', '61', 'abc']) {
      const result = validate({ days });
      expect(result.valid, days).toBe(false);
      expect(result.errors.days, days).toBeTruthy();
    }
    for (const cut of ['-1', '24', '1.5', '', '20:00']) {
      const result = validate({ cut });
      expect(result.valid, cut).toBe(false);
      expect(result.errors.cut, cut).toBeTruthy();
    }
    for (const retain of ['0', '-1', '1.5', '', '3651']) {
      const result = validate({ retain });
      expect(result.valid, retain).toBe(false);
      expect(result.errors.retain, retain).toBeTruthy();
    }
  });

  it('exige al menos un turno y nombres no vacíos, y rechaza repetidos sin importar mayúsculas, acentos ni espacios', () => {
    for (const turns of [[], [{ id: 'x', label: '   ' }]]) {
      const result = validate({ turns });
      expect(result.valid).toBe(false);
      expect(result.errors.turns).toBeTruthy();
    }
    expect(validate({ turns: [{ id: 't1', label: 'A'.repeat(121) }] }).errors.turns).toBeTruthy();
    for (const turns of [
      [{ id: 'a', label: 'Tarde' }, { id: 'b', label: 'Tardé' }],
      [{ id: 'a', label: ' Turno  Mañana ' }, { id: 'b', label: 'turno mañana' }],
    ]) {
      const result = validate({ turns });
      expect(result.valid).toBe(false);
      expect(result.errors.turns).toBe('Ya existe un turno con ese nombre.');
    }
    expect(validate({ turns: [{ id: 'a', label: 'Turno 1, temprano' }] }).valid).toBe(true);
  });

  it('acepta zonas vacías y rechaza filas vacías, demasiado largas o repetidas', () => {
    expect(validate({ zones: [] }).valid).toBe(true);
    expect(validate({ zones: [{ id: 'z', label: '' }] }).errors.zones).toBeTruthy();
    expect(validate({ zones: [{ id: 'z', label: 'A'.repeat(121) }] }).errors.zones).toBeTruthy();
    const repeated = validate({ zones: [{ id: 'a', label: 'Centro' }, { id: 'b', label: '  centró ' }] });
    expect(repeated.valid).toBe(false);
    expect(repeated.errors.zones).toBe('Ya existe una zona con ese nombre.');
  });

  it('no bloquea otros campos por etiquetas repetidas ya guardadas; solo rechaza crear o renombrar a un nombre repetido', () => {
    const shifts = JSON.parse(String(SEED_SETTINGS.shifts));
    shifts.push({ ...shifts[0], id: 'dup', weekdays: [6] });
    const duplicated = baseValues({ shifts: JSON.stringify(shifts) });
    expect(duplicated.turns.map((row) => row.label)).toEqual(['Turno 1', 'Turno 1 (lunes)', 'Turno 2', 'Turno 1']);
    expect(validateRules117(duplicated, edit(duplicated, { advance: '60' }), { today: '2026-12-18' })).toEqual({ valid: true, errors: {} });

    const added = edit(duplicated, {
      turns: [...duplicated.turns, { id: 'nuevo', label: 'Turno 1' }],
    });
    const addedResult = validateRules117(duplicated, added, { today: '2026-12-18' });
    expect(addedResult.valid).toBe(false);
    expect(addedResult.errors.turns).toBe('Ya existe un turno con ese nombre.');

    const renamed = edit(duplicated, {
      turns: duplicated.turns.map((row) => (row.id === 't2' ? { ...row, label: 'Turno 1' } : row)),
    });
    const renamedResult = validateRules117(duplicated, renamed, { today: '2026-12-18' });
    expect(renamedResult.valid).toBe(false);
    expect(renamedResult.errors.turns).toBe('Ya existe un turno con ese nombre.');
  });

  it('valida que cada precio sea mayor que cero y con hasta 4 decimales', () => {
    expect(validateRules117(values, factor(values, 0, { multiplier: '0.5' })).valid).toBe(true);
    for (const [key, patch] of [['f0', { multiplier: '0' }], ['f1', { multiplier: '-2' }], ['f2', { multiplier: 'abc' }], ['f1', { multiplier: '2.61234' }]] as const) {
      const result = validateRules117(values, factor(values, key === 'f0' ? 0 : key === 'f1' ? 1 : 2, patch));
      expect(result.valid).toBe(false);
      expect(result.errors[key]).toBeTruthy();
    }
  });

  it('pide nombres de precio no vacíos y no repetidos cuando son personalizados', () => {
    const form = { ...formFromRules117(values), autoNames: false };
    const empty = { ...form, factors: form.factors.map((row, index) => (index === 1 ? { ...row, name: '' } : row)) };
    expect(validateRules117(values, empty).errors.name1).toBeTruthy();
    const repeated = { ...form, factors: form.factors.map((row, index) => (index === 1 ? { ...row, name: 'Habitual' } : row)) };
    expect(validateRules117(values, repeated).errors.name1).toBeTruthy();
  });

  it('rechaza nombres automáticos repetidos cuando dos multiplicadores coinciden', () => {
    const repeated = factor(values, 1, { multiplier: '2.6' });
    const result = validateRules117(values, repeated);
    expect(result.valid).toBe(false);
    expect(result.errors.name1).toBeTruthy();
  });
});

describe('rules117 · guardar solo lo que cambió', () => {
  it('no escribe nada si no hubo cambios', () => {
    const values = baseValues({ ...zonesOf(ZONES) });
    expect(buildRulesPatch117(values, formFromRules117(values))).toEqual({});
    expect(buildRulesScalarPatch117(values, formFromRules117(values))).toEqual({});
  });

  it('arma un parche con los campos escalares cambiados', () => {
    const values = baseValues();
    const patch = buildRulesPatch117(values, edit(values, {
      advance: '75',
      days: '3',
      cut: '21',
      settle: false,
      retain: '45',
    }));
    expect(patch).toEqual({
      depositPercent: 75,
      leadTimeHours: 72,
      shiftChangeCutoff: '21:00',
      settleBeforeShipping: false,
      retentionRecipientDays: 45,
    });
  });

  it('conserva identificadores, fila base, promociones y precios que no son de las tres filas', () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
      { id: 'extra', label: 'Promo', multiplier: '1.5', isBase: false, percent: '57.6923', isPromo: true },
    ];
    const values = baseValues({ factors: JSON.stringify(prices), pricingMode: 'independent' });
    const patch = buildRulesPatch117(values, factor(values, 1, { multiplier: '1.9' }));
    expect(patch.pricingMode).toBe('independent');
    const saved = JSON.parse(String(patch.factors)) as typeof prices;
    expect(saved).toHaveLength(4);
    expect(saved.find((row) => row.id === 'p')).toMatchObject({ isBase: true, multiplier: '2.6', label: '+160 %' });
    expect(saved.find((row) => row.id === 'm')).toMatchObject({ multiplier: '1.9', label: '+90 %', isPromo: false });
    expect(saved.find((row) => row.id === 'l')).toMatchObject({ multiplier: '1.75', label: '+75 %', isPromo: true });
    expect(saved.find((row) => row.id === 'extra')).toEqual(prices[3]);
  });

  it('al apagar Nombres automáticos guarda los nombres escritos', () => {
    const values = baseValues();
    const patch = buildRulesPatch117(values, edit(values, { autoNames: false }));
    const saved = JSON.parse(String(patch.factors)) as { id: string; label: string }[];
    expect(saved.map((row) => row.label)).toEqual(['Habitual', 'Frecuente', 'Especial']);
    expect(saved.map((row) => row.id)).toEqual(['f100', 'f80', 'f75']);
  });

  it('al editar un nombre personalizado solo cambia esa etiqueta', () => {
    const values = baseValues({
      factors: JSON.stringify([
        { id: 'p', label: 'Habitual', multiplier: '2.6', isBase: true },
        { id: 'm', label: 'Frecuente', multiplier: '1.8', isBase: false },
        { id: 'l', label: 'Especial', multiplier: '1.75', isBase: false },
      ]),
      pricingMode: 'independent',
    });
    const patch = buildRulesPatch117(values, factor(values, 1, { name: 'Mayoreo' }));
    const saved = JSON.parse(String(patch.factors)) as { label: string }[];
    expect(saved.map((row) => row.label)).toEqual(['Habitual', 'Mayoreo', 'Especial']);
  });
});

describe('rules117 · confirmación del plazo y descarte', () => {
  it('Bajar el plazo de retiro pide confirmación y dice de cuánto a cuánto', () => {
    const values = baseValues();
    const form = edit(values, { retain: '10' });
    const change = retentionChange117(values, form);
    expect(change).toEqual({ from: 30, to: 10, needsConfirmation: true });
    expect(retentionConfirmText117(30, 10)).toContain('de 30 a 10 días');
    expect(retentionConfirmText117(30, 10)).toContain('No se pueden recuperar.');
  });

  it('Subir el plazo de retiro guarda sin pedir confirmación', () => {
    const values = baseValues();
    const form = edit(values, { retain: '45' });
    expect(retentionChange117(values, form)).toEqual({ from: 30, to: 45, needsConfirmation: false });
    expect(buildRulesScalarPatch117(values, form)).toEqual({ retentionRecipientDays: 45 });
  });

  it('Descartar cambios devuelve los campos a la revisión leída sin escribir', () => {
    const values = baseValues({ ...zonesOf(ZONES) });
    const edited = edit(values, { advance: '70', retain: '12', zones: rows(['Norte'], 'z') });
    expect(isRulesFormDirty117(values, edited)).toBe(true);
    const discarded = formFromRules117(values);
    expect(isRulesFormDirty117(values, discarded)).toBe(false);
    expect(buildRulesPatch117(values, discarded)).toEqual({});
  });

  it('Probar con 2.6, 1.8 y 1.75 llena las filas sin cambiar el registro hasta Guardar reglas', () => {
    const values = baseValues();
    const before = edit(values, {
      factors: values.factors.map((row) => ({ ...row, multiplier: '2' })),
    });
    const sampled = applySampleFactors117(before);
    expect(sampled.factors.map((row) => row.multiplier)).toEqual(['2.6', '1.8', '1.75']);
    expect(before.factors.map((row) => row.multiplier)).toEqual(['2', '2', '2']);
  });
});

describe('rules117 · conflicto al releer sin perder el borrador', () => {
  it('edito 3 campos, choca 1 y los otros 2 siguen con mi valor', () => {
    const values = baseValues();
    const draft = edit(values, { advance: '60', days: '3', cut: '21' });
    const freshValues = readRules117(setting({ depositPercent: 70 }), 8);
    const fresh = formFromRules117(freshValues);
    const rebased = rebaseRulesDraft117(formFromRules117(values), draft, fresh);

    expect(rebased.form.advance).toBe('60');
    expect(rebased.form.days).toBe('3');
    expect(rebased.form.cut).toBe('21');
    expect(rebased.conflicts).toEqual([{ field: 'advance', theirs: '70', mine: '60' }]);
    expect(resolveRulesFieldConflict117(rebased.form, 'advance', 'theirs', fresh)).toMatchObject({
      advance: '70', days: '3', cut: '21',
    });
    expect(resolveRulesFieldConflict117(rebased.form, 'advance', 'mine', fresh)).toMatchObject({
      advance: '60', days: '3', cut: '21',
    });
  });

  it('rebasa los precios por campo: una promoción ajena y un factor mío se conservan', () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const previousValues = baseValues({ factors: JSON.stringify(prices), pricingMode: 'independent' });
    const previous = formFromRules117(previousValues);
    const draft = factor(previousValues, 0, { multiplier: '3' });
    const freshValues = baseValues({
      factors: JSON.stringify(prices.map((row) => row.id === 'l' ? { ...row, multiplier: '1.7' } : row)),
      pricingMode: 'independent',
    });
    const fresh = formFromRules117(freshValues);
    const rebased = rebaseRulesDraft117(previous, draft, fresh);
    expect(rebased.conflicts).toEqual([]);
    expect(rebased.form.factors.map((row) => row.multiplier)).toEqual(['3', '1.8', '1.7']);
    const patch = buildRulesPatch117(freshValues, rebased.form);
    const saved = JSON.parse(String(patch.factors)) as typeof prices;
    expect(saved.find((row) => row.id === 'p')).toMatchObject({ multiplier: '3', isPromo: false });
    expect(saved.find((row) => row.id === 'l')).toMatchObject({ multiplier: '1.7', isPromo: true });
  });

  it('el rebase de precios empareja por id y, si falta el id, por nombre, nunca por índice', () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const values = baseValues({ factors: JSON.stringify(prices), pricingMode: 'independent' });
    const previous = formFromRules117(values);
    const draft = { ...previous, factors: previous.factors.map((row) => (row.id === 'p' ? { ...row, multiplier: '3' } : row)) };
    const fresh = {
      autoNames: previous.autoNames,
      factors: [previous.factors[2]!, previous.factors[1]!, { ...previous.factors[0]!, multiplier: '2.6' }],
    };
    const rebased = rebaseRulesFactorFields117(previous, draft, fresh);
    expect(rebased.conflict).toBe(false);
    expect(rebased.factors.map((row) => [row.id, row.multiplier])).toEqual([
      ['p', '3'], ['m', '1.8'], ['l', '1.75'],
    ]);

    const noIds = {
      autoNames: false,
      factors: [
        { name: 'Habitual', multiplier: '2.6' },
        { name: 'Frecuente', multiplier: '1.8' },
        { name: 'Especial', multiplier: '1.75' },
      ],
    };
    const draftNoIds = {
      autoNames: false,
      factors: noIds.factors.map((row) => (row.name === 'Habitual' ? { ...row, multiplier: '3' } : row)),
    };
    const freshNoIds = {
      autoNames: false,
      factors: [
        { name: 'Especial', multiplier: '1.7' },
        { name: 'Frecuente', multiplier: '1.9' },
        { name: 'Habitual', multiplier: '2.6' },
      ],
    };
    const byName = rebaseRulesFactorFields117(noIds, draftNoIds, freshNoIds);
    expect(byName.conflict).toBe(false);
    expect(byName.factors.map((row) => [row.name, row.multiplier])).toEqual([
      ['Habitual', '3'], ['Frecuente', '1.9'], ['Especial', '1.7'],
    ]);
  });

  it('Conservar la otra en precios reemplaza solo la fila en conflicto, no las tres', () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const values = baseValues({ factors: JSON.stringify(prices), pricingMode: 'independent' });
    const previous = formFromRules117(values);
    const draft = {
      ...previous,
      factors: previous.factors.map((row) => {
        if (row.id === 'p') return { ...row, multiplier: '3' };
        if (row.id === 'm') return { ...row, multiplier: '2' };
        return row;
      }),
    };
    const freshValues = baseValues({
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row))),
      pricingMode: 'independent',
    });
    const fresh = formFromRules117(freshValues);
    const rebased = rebaseRulesDraft117(previous, draft, fresh);
    expect(rebased.form.factors.map((row) => row.multiplier)).toEqual(['3', '2', '1.75']);
    const factorRefs = rebased.conflicts.find((conflict) => conflict.field === 'factors')?.factorRefs;
    const resolved = resolveRulesFieldConflict117(rebased.form, 'factors', 'theirs', fresh, factorRefs);
    expect(resolved.factors.map((row) => row.multiplier)).toEqual(['2.8', '2', '1.75']);
  });

  it('Conservar la otra en precios aplica la fila ajena aunque la pregunta sobreviva a otro rebase', () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const previousValues = baseValues({ factors: JSON.stringify(prices), pricingMode: 'independent' });
    const previous = formFromRules117(previousValues);
    const draft = {
      ...previous,
      factors: previous.factors.map((row) => row.id === 'p' ? { ...row, multiplier: '3' } : row),
    };
    const fresh1Values = baseValues({
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row))),
      pricingMode: 'independent',
    });
    const fresh1 = formFromRules117(fresh1Values);
    const first = rebaseRulesDraft117(previous, draft, fresh1);
    expect(first.conflicts).toHaveLength(1);

    const fresh2 = formFromRules117(baseValues({
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row))),
      pricingMode: 'independent',
      shiftChangeCutoff: '22:00',
    }));
    const second = rebaseRulesDraft117(fresh1, first.form, fresh2);
    const refs = refreshFactorConflictRefs117(first.conflicts[0]!.factorRefs!, fresh2);
    expect(refs).not.toBeNull();
    const resolved = resolveRulesFieldConflict117(second.form, 'factors', 'theirs', fresh2, refs ?? undefined);
    expect(resolved.factors.map((row) => row.multiplier)).toEqual(['2.8', '1.8', '1.75']);
  });

  it('Conservar la otra en precios conserva la fila del choque anterior tras otro rebase', () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const previous = formFromRules117(baseValues({ factors: JSON.stringify(prices), pricingMode: 'independent' }));
    const draft = {
      ...previous,
      factors: previous.factors.map((row) => {
        if (row.id === 'p') return { ...row, multiplier: '3' };
        if (row.id === 'm') return { ...row, multiplier: '2.0' };
        return row;
      }),
    };
    const fresh1 = formFromRules117(baseValues({
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row))),
      pricingMode: 'independent',
    }));
    const first = rebaseRulesDraft117(previous, draft, fresh1);
    expect(first.conflicts.find((conflict) => conflict.field === 'factors')?.factorRefs).toHaveLength(1);

    const fresh2 = formFromRules117(baseValues({
      factors: JSON.stringify(prices.map((row) => {
        if (row.id === 'p') return { ...row, multiplier: '2.8' };
        if (row.id === 'm') return { ...row, multiplier: '1.9' };
        return row;
      })),
      pricingMode: 'independent',
    }));
    const second = rebaseRulesDraft117(fresh1, first.form, fresh2);
    const refs = second.conflicts.find((conflict) => conflict.field === 'factors')?.factorRefs;
    expect(refs?.map((ref) => ref.mine)).toEqual(['id:p', 'id:m']);
    const resolved = resolveRulesFieldConflict117(second.form, 'factors', 'theirs', fresh2, refs);
    expect(resolved.factors.map((row) => row.multiplier)).toEqual(['2.8', '1.9', '1.75']);
  });

  it('la pregunta de precios caduca si la fila ajena ya coincide con la mía', () => {
    const prices = [
      { id: 'p', label: '+160 %', multiplier: '2.6', isBase: true, percent: '100', isPromo: false },
      { id: 'm', label: '+80 %', multiplier: '1.8', isBase: false, percent: '69.2308', isPromo: false },
      { id: 'l', label: '+75 %', multiplier: '1.75', isBase: false, percent: '67.3077', isPromo: true },
    ];
    const previous = formFromRules117(baseValues({ factors: JSON.stringify(prices), pricingMode: 'independent' }));
    const draft = {
      ...previous,
      factors: previous.factors.map((row) => (row.id === 'p' ? { ...row, multiplier: '3' } : row)),
    };
    const fresh1 = formFromRules117(baseValues({
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '2.8' } : row))),
      pricingMode: 'independent',
    }));
    const first = rebaseRulesDraft117(previous, draft, fresh1);
    expect(first.conflicts).toHaveLength(1);
    expect(first.conflicts[0]?.factorRefs).toHaveLength(1);

    const fresh2 = formFromRules117(baseValues({
      factors: JSON.stringify(prices.map((row) => (row.id === 'p' ? { ...row, multiplier: '3' } : row))),
      pricingMode: 'independent',
    }));
    expect(refreshFactorConflictRefs117(first.conflicts[0]!.factorRefs!, fresh2)).toBeNull();
    expect(refreshFactorConflictRefs117(first.conflicts[0]!.factorRefs!, fresh2, first.form)).toBeNull();
    const second = rebaseRulesDraft117(fresh1, first.form, fresh2);
    expect(second.conflicts).toEqual([]);
    expect(second.form.factorRefs).toBeUndefined();
  });

  it('conserva un turno renombrado y adopta una zona nueva del otro teléfono', () => {
    const values = baseValues();
    const draft = edit(values, {
      advance: '60',
      turns: values.turns.map((row) => (row.id === 't2' ? { ...row, label: 'Tarde mía' } : row)),
    });
    const freshValues = readRules117(setting({
      ...zonesOf(ZONES),
      shifts: SEED_SETTINGS.shifts,
      depositPercent: 70,
    }), 8);
    const fresh = formFromRules117(freshValues);
    const rebased = rebaseRulesDraft117(formFromRules117(values), draft, fresh);
    expect(rebased.form.turns.find((row) => row.id === 't2')?.label).toBe('Tarde mía');
    expect(rebased.form.zones).toEqual([
      { id: 'z1', label: 'Centro', suggestedCents: 9000 },
      { id: 'z2', label: 'Sur', suggestedCents: 12000 },
    ]);
    expect(rebased.form.advance).toBe('60');
    expect(rebased.conflicts.map((conflict) => conflict.field)).toEqual(['advance']);
  });

  it('renombre contra renombre en la misma fila es conflicto de esa fila y conserva lo mío hasta responder', () => {
    const values = baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 9000 }]) });
    const draft = edit(values, { zones: [{ id: 'z1', label: 'Sur', suggestedCents: 9000 }] });
    const freshValues = baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]) });
    const fresh = formFromRules117(freshValues);
    const rebased = rebaseRulesDraft117(formFromRules117(values), draft, fresh);

    expect(rebased.form.zones).toEqual([{ id: 'z1', label: 'Sur', suggestedCents: 9000 }]);
    expect(rebased.conflicts).toEqual([{ field: 'zones:z1', theirs: 'Centro', mine: 'Sur' }]);
    expect(resolveRulesFieldConflict117(rebased.form, 'zones:z1', 'theirs', fresh).zones).toEqual([
      { id: 'z1', label: 'Centro', suggestedCents: 9000 },
    ]);
    expect(resolveRulesFieldConflict117(rebased.form, 'zones:z1', 'mine', fresh).zones).toEqual([
      { id: 'z1', label: 'Sur', suggestedCents: 9000 },
    ]);
  });

  it('el mismo valor en los dos teléfonos no es conflicto', () => {
    const values = baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 9000 }]) });
    const draft = edit(values, { zones: [{ id: 'z1', label: 'Sur', suggestedCents: 9000 }] });
    const fresh = formFromRules117(baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Sur', suggestedCents: 9000 }]) }));
    const rebased = rebaseRulesDraft117(formFromRules117(values), draft, fresh);

    expect(rebased.form.zones).toEqual([{ id: 'z1', label: 'Sur', suggestedCents: 9000 }]);
    expect(rebased.conflicts).toEqual([]);
  });

  it('cualquier campo de la fila cambiado a otro valor en los dos lados es conflicto', () => {
    const values = baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]) });
    const draft = edit(values, { zones: [{ id: 'z1', label: 'Centro', suggestedCents: 10000 }] });
    const fresh = formFromRules117(baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 11000 }]) }));
    const rebased = rebaseRulesDraft117(formFromRules117(values), draft, fresh);

    expect(rebased.form.zones).toEqual([{ id: 'z1', label: 'Centro', suggestedCents: 10000 }]);
    expect(rebased.conflicts).toEqual([{ field: 'zones:z1', theirs: 'Centro', mine: 'Centro' }]);
  });

  it('una fila quitada de un lado y editada del otro es conflicto en ambos sentidos', () => {
    const values = baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Norte', suggestedCents: 9000 }]) });
    const previous = formFromRules117(values);
    const freshValues = baseValues({ zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]) });
    const fresh = formFromRules117(freshValues);

    const iRemoved = edit(values, { zones: [] });
    const removedMine = rebaseRulesDraft117(previous, iRemoved, fresh);
    expect(removedMine.form.zones).toEqual([]);
    expect(removedMine.conflicts).toEqual([{ field: 'zones:z1', theirs: 'Centro', mine: '' }]);
    expect(resolveRulesFieldConflict117(removedMine.form, 'zones:z1', 'theirs', fresh).zones).toEqual([
      { id: 'z1', label: 'Centro', suggestedCents: 9000 },
    ]);
    expect(resolveRulesFieldConflict117(removedMine.form, 'zones:z1', 'mine', fresh).zones).toEqual([]);

    const iEdited = edit(values, { zones: [{ id: 'z1', label: 'Sur', suggestedCents: 9000 }] });
    const freshRemoved = formFromRules117(baseValues({ zones: '[]' }));
    const removedTheirs = rebaseRulesDraft117(previous, iEdited, freshRemoved);
    expect(removedTheirs.form.zones).toEqual([{ id: 'z1', label: 'Sur', suggestedCents: 9000 }]);
    expect(removedTheirs.conflicts).toEqual([{ field: 'zones:z1', theirs: '', mine: 'Sur' }]);
    expect(resolveRulesFieldConflict117(removedTheirs.form, 'zones:z1', 'theirs', freshRemoved).zones).toEqual([]);
    expect(resolveRulesFieldConflict117(removedTheirs.form, 'zones:z1', 'mine', freshRemoved).zones).toEqual([
      { id: 'z1', label: 'Sur', suggestedCents: 9000 },
    ]);
  });
});

describe('rules117 · deshacer una zona quitada', () => {
  it('restaura la fila completa con su costo sugerido aunque la salida ya se haya guardado', () => {
    const values = baseValues({ ...zonesOf(ZONES) });
    const removal = removeZoneRow117(values.zones, 'z2');
    expect(removal.removed).toEqual({
      row: { id: 'z2', label: 'Sur', suggestedCents: 12000 },
      index: 1,
    });
    const removedValues = { ...values, zones: removal.zones };
    const out = planRulesDelivery117(removedValues, edit(removedValues, { zones: removal.zones }));
    expect(out.zoneOps).toEqual([{ kind: 'zone-remove', id: 'z2' }]);

    const beforeSave = restoreZoneRow117(removal.zones, removal.removed!);
    expect(beforeSave).toEqual(values.zones);
    expect(planRulesDelivery117(values, edit(values, { zones: beforeSave })).zoneOps).toEqual([]);

    const afterSave = baseValues({ ...zonesOf([ZONES[0]!]) });
    const restored = restoreZoneRow117(afterSave.zones, removal.removed!);
    expect(restored).toEqual([
      { id: 'z1', label: 'Centro', suggestedCents: 9000 },
      { id: 'z2', label: 'Sur', suggestedCents: 12000 },
    ]);
    const back = planRulesDelivery117(afterSave, edit(afterSave, { zones: restored }));
    expect(back.zoneOps).toEqual([{
      kind: 'zone-add',
      zone: { id: 'z2', name: 'Sur', suggestedCents: 12000 },
      index: 1,
    }]);
    expect(back.rules.zones).toContainEqual({ id: 'z2', name: 'Sur', suggestedCents: 12000 });
  });
});

describe('rules117 · operaciones de fila de turnos y zonas', () => {
  it('renombra un turno conservando su id, sus horas y sus días', () => {
    const values = baseValues();
    const form = edit(values, {
      turns: [
        { id: 't1', label: 'Turno 1' },
        { id: 't1-lunes', label: 'Turno 1 (lunes)' },
        { id: 't2', label: 'Tarde' },
      ],
    });
    const plan = planRulesDelivery117(values, form);
    expect(plan.shiftOps).toEqual([{
      kind: 'shift-edit',
      id: 't2',
      to: { label: 'Tarde', start: '15:00', end: '18:00' },
      was: { label: 'Turno 2', start: '15:00', end: '18:00' },
    }]);
    expect(plan.rules.shifts.find((shift) => shift.id === 't2')?.label).toBe('Tarde');
    const patch = buildRulesPatch117(values, form);
    expect(JSON.parse(String(patch.shifts)).find((shift: { id: string }) => shift.id === 't2').label).toBe('Tarde');
  });

  it('agrega un turno nuevo con su id y las horas y los días del primer turno visible', () => {
    const values = baseValues();
    const form = edit(values, {
      turns: [...values.turns, { id: 'turno-nuevo', label: 'Noche' }],
    });
    const plan = planRulesDelivery117(values, form);
    expect(plan.shiftOps).toEqual([{
      kind: 'shift-add',
      index: 3,
      shift: { id: 'turno-nuevo', label: 'Noche', start: '11:30', end: '14:30', weekdays: [2, 3, 4, 5, 6] },
    }]);
    expect(plan.rules.shifts.at(-1)).toMatchObject({ id: 'turno-nuevo', label: 'Noche', start: '11:30', end: '14:30' });
  });

  it('quita un turno que ningún pedido usa', () => {
    const values = baseValues();
    const form = edit(values, { turns: values.turns.filter((row) => row.id !== 't2') });
    const plan = planRulesDelivery117(values, form);
    expect(plan.shiftOps).toEqual([{ kind: 'shift-remove', id: 't2' }]);
    expect(plan.rules.shifts.some((shift) => shift.id === 't2')).toBe(false);
  });

  it('apaga un turno con pedidos y conserva sus horas y sus días, sin tomarlo como renombre', () => {
    const values = { ...baseValues(), usedShiftIds: ['t1', 't1-lunes', 't2'] };
    const form = edit(values, {
      turns: [
        { id: 't1', label: 'Turno 1' },
        { id: 't1-lunes', label: 'Turno 1 (lunes)' },
        { id: 'turno-nuevo', label: 'Noche' },
      ],
    });
    const plan = planRulesDelivery117(values, form);
    expect(plan.shiftOps).toEqual([
      { kind: 'shift-off', id: 't2' },
      {
        kind: 'shift-add',
        index: 3,
        shift: { id: 'turno-nuevo', label: 'Noche', start: '11:30', end: '14:30', weekdays: [2, 3, 4, 5, 6] },
      },
    ]);
    const kept = plan.rules.shifts.find((shift) => shift.id === 't2');
    expect(kept).toMatchObject({
      id: 't2',
      label: 'Turno 2',
      start: '15:00',
      end: '18:00',
      off: true,
      weekdays: [],
      lastWeekdays: [1, 2, 3, 4, 5, 6],
    });
    const patch = buildRulesPatch117(values, form);
    const saved = JSON.parse(String(patch.shifts)) as { id: string; label: string; off?: boolean; lastWeekdays?: number[] }[];
    expect(saved.find((shift) => shift.id === 't2')).toMatchObject({ id: 't2', label: 'Turno 2', off: true, lastWeekdays: [1, 2, 3, 4, 5, 6] });
  });

  it('renombra, agrega y quita zonas por su id conservando su costo sugerido', () => {
    const values = baseValues({ ...zonesOf(ZONES) });
    const rename = planRulesDelivery117(values, edit(values, {
      zones: [
        { id: 'z1', label: 'Centro' },
        { id: 'z2', label: 'Norte' },
      ],
    }));
    expect(rename.zoneOps).toEqual([{
      kind: 'zone-edit',
      id: 'z2',
      to: { name: 'Norte', suggestedCents: 12000 },
      was: { name: 'Sur', suggestedCents: 12000 },
    }]);

    const add = planRulesDelivery117(values, edit(values, {
      zones: [
        { id: 'z1', label: 'Centro' },
        { id: 'z2', label: 'Sur' },
        { id: 'z3', label: 'Nueva' },
      ],
    }));
    expect(add.zoneOps).toEqual([{ kind: 'zone-add', zone: { id: 'z3', name: 'Nueva', suggestedCents: 0 }, index: 2 }]);
    expect(add.rules.zones.map((zone) => zone.name)).toEqual(['Centro', 'Sur', 'Nueva']);

    const remove = planRulesDelivery117(values, edit(values, { zones: [{ id: 'z1', label: 'Centro' }] }));
    expect(remove.zoneOps).toEqual([{ kind: 'zone-remove', id: 'z2' }]);
    expect(remove.rules.zones.map((zone) => zone.id)).toEqual(['z1']);
  });

  it('vaciar las zonas quita todas; vaciar los turnos se rechaza', () => {
    const values = baseValues({ ...zonesOf(ZONES) });
    const cleared = planRulesDelivery117(values, edit(values, { zones: [] }));
    expect(cleared.zoneOps.map((op) => op.kind)).toEqual(['zone-remove', 'zone-remove']);
    expect(cleared.rules.zones).toEqual([]);
    expect(() => planRulesDelivery117(values, edit(values, { turns: [] }))).toThrow('Agrega al menos un turno.');
  });

  it('el parche guarda solo los campos de entrega que cambiaron', () => {
    const values = baseValues({ ...zonesOf(ZONES) });
    const patch = buildRulesPatch117(values, edit(values, {
      turns: [
        { id: 't1', label: 'Turno 1' },
        { id: 't1-lunes', label: 'Turno 1 (lunes)' },
        { id: 't2', label: 'Tarde' },
      ],
      zones: [
        { id: 'z1', label: 'Centro' },
        { id: 'z2', label: 'Norte' },
      ],
    }));
    expect(Object.keys(patch).sort()).toEqual(['shifts', 'zones']);
    const savedDelivery = readDeliveryRules({ ...setting(), ...patch });
    expect(savedDelivery.shifts.filter((shift) => !shift.replacedBy).map((shift) => shift.label)).toEqual(['Turno 1', 'Turno 1 (lunes)', 'Tarde']);
    expect(savedDelivery.zones.map((zone) => zone.name)).toEqual(['Centro', 'Norte']);
  });

  it('el primer turno visible es la plantilla de horas y días del turno nuevo', () => {
    const values = baseValues({
      shifts: JSON.stringify([
        { id: 't1', label: 'Día', start: '09:00', end: '13:00', weekdays: [2, 4] },
        { id: 't2', label: 'Tarde', start: '15:00', end: '19:00', weekdays: [1, 3, 5] },
      ]),
    });
    const form = edit(values, { turns: [...values.turns, { id: 'nuevo', label: 'Noche' }] });
    const plan = planRulesDelivery117(values, form);
    expect(plan.shiftOps).toEqual([{
      kind: 'shift-add',
      index: 2,
      shift: { id: 'nuevo', label: 'Noche', start: '09:00', end: '13:00', weekdays: [2, 4] },
    }]);
    expect(plan.rules.shifts.find((shift) => shift.id === 'nuevo')).toMatchObject({ label: 'Noche', start: '09:00', end: '13:00', weekdays: [2, 4] });
  });
});
