import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Catalog, MaterialRecord, ModelRecord } from '../catalog/repository';
import { preferenceSummary, settingsRows } from './settingsRows';
import { prefersReducedMotion } from './motion';

const stamp = { createdBy: 'florista-ficticia', createdAt: '2026-11-29T00:00:00Z', active: true };
const flower: MaterialRecord = {
  ...stamp, id: 'flor-ficticia', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo',
  packagePriceCents: 20000, unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true,
  synonyms: [], notes: '',
};
const model: ModelRecord = {
  ...stamp, id: 'ramo-ficticio', name: 'Ramo ficticio', description: null, photoKey: null, variants: [],
  recipe: [{ materialId: flower.id, qty: '1', measure: 'unidad', alternatives: [] }],
};
const broken = { ...model, id: 'incompleto', recipe: [{ ...model.recipe[0]!, materialId: 'no-existe' }] };
const catalog: Catalog = {
  models: [broken, model, { ...model, id: 'otro', recipe: [{ ...model.recipe[0]!, qty: '2' }] }],
  materials: [flower], settingsEditable: true,
  pricing: { mode: 'percentage', prices: [{ id: 'precio-base', label: 'Completo', multiplier: '2.5', isBase: true, percent: '100', isPromo: false }] },
  factors: [{ id: 'precio-base', label: 'Completo', multiplier: '2.5', isBase: true }],
};
const summary = preferenceSummary({ vibration: true, reminders: false, motion: 'reducido' }, true);
const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('portada y pantallas de Ajustes', () => {
  it.each([
    [false, 'sistema', 'movimiento como el teléfono', false],
    [true, 'sistema', 'movimiento como el teléfono', true],
    [false, 'reducido', 'menos movimiento', true],
    [true, 'reducido', 'menos movimiento', true],
  ] as const)('resume movimiento con el sistema en %s y la app en %s', (system, motion, label, reduced) => {
    expect(preferenceSummary({ vibration: false, reminders: true, motion }, false)).toBe('Sin vibrar · sin avisos · ' + label);
    expect(preferenceSummary({ vibration: false, reminders: true, motion }, true)).toBe('Sin vibrar · con avisos · ' + label);
    expect(prefersReducedMotion(system, motion)).toBe(reduced);
  });
  it('muestra la fórmula del primer ramo calculable y explica el resto con datos actuales', () => {
    expect(settingsRows(catalog, { validDays: 10, depositPercent: 0 }, summary, 'Todo guardado')).toEqual([
      { page: 'precios', title: 'Precios y descuentos', value: '× 2.5 · porcentajes actualizados', detail: '$200 de costo → $500' },
      { page: 'reglas', title: 'Reglas de tus cotizaciones', detail: 'Vigencia 10 días · anticipo 0 %' },
      { page: 'preferencias', title: 'Preferencias', detail: 'Vibra · sin avisos · menos movimiento' },
      { page: 'cuenta', title: 'Tu cuenta y este teléfono', detail: 'Todo guardado' },
      { page: 'ayuda', title: 'Ayuda' },
    ]);
  });

  it('sin un ramo calculable usa la fórmula sin importes de ejemplo', () => {
    expect(settingsRows({ ...catalog, models: [broken] }, null, summary, 'Guardado solo aquí')).toMatchObject([
      { value: '× 2.5 · porcentajes actualizados' }, { detail: 'Vigencia 3 días · anticipo 50 %' },
      { detail: summary }, { detail: 'Guardado solo aquí' }, { page: 'ayuda' },
    ]);
    expect(settingsRows({ ...catalog, models: [] }, null, summary, '')[0]?.detail).toBeUndefined();
  });

  it('Precios y descuentos conserva diez precios y el aviso del borrador lo nombra', () => {
    const prices = source('SettingsScreen.tsx');
    expect(prices).toContain('<Title>Precios y descuentos</Title>');
    expect(prices).toContain('pricing.prices.length < MAX_PRICES');
    expect(prices).toContain('saveFactors(deps, edit.pricing, {}, edit.seen)');
    expect(prices).not.toMatch(/Días de vigencia|Anticipo para reservar/);
    expect(source('QuoteFlow.tsx')).toContain('Este borrador usa precios anteriores de «Precios y descuentos».');
  });

  it('las reglas editan solo vigencia y anticipo y conservan sus límites', () => {
    const rules = source('QuoteRulesScreen.tsx');
    expect(rules).toMatch(/parseCount\(.*60\)/);
    expect(rules).toMatch(/parseCount\(.*100, 0\)/);
    expect(rules).toMatch(/saveFactors\(deps, undefined, \{\s*quoteValidDays:[^\n]+\s*depositPercent:/);
  });

  it('muestra la ayuda técnica en Ayuda y deja la sesión y los avisos en la cuenta', () => {
    const account = source('DeviceScreen.tsx');
    expect(account).toContain('<Title>Tu cuenta y este teléfono</Title>');
    expect(account).toContain('Entrar con mi cuenta');
    expect(account).toContain('Cambios al mismo tiempo');
    expect(account).not.toContain('runContractSuite');
    expect(source('HelpScreen.tsx')).toContain('runContractSuite');
  });
});
