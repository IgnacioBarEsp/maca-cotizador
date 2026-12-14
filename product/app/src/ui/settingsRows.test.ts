import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Catalog, MaterialRecord, ModelRecord } from '../catalog/repository';
import { accountLine, pendingBadge, preferenceSummary, settingsRows } from './settingsRows';
import { prefersReducedMotion } from './motion';

const stamp = { createdBy: 'florista-ficticia', createdAt: '2026-11-29T00:00:00Z', active: true };
const flower: MaterialRecord = {
  ...stamp, id: 'flor-ficticia', name: 'Rosa ficticia', kind: 'flor', recipeUnit: 'tallo',
  packagePriceCents: 20000, unitsPerPackage: 1, seasonPriceCents: null, applyFactor: true,
  synonyms: [], notes: '', photoKey: null,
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
const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('portada y pantallas de Ajustes', () => {
  it.each([
    [false, 'sistema', 'según el teléfono', false],
    [true, 'sistema', 'según el teléfono', true],
    [false, 'reducido', 'menos movimiento', true],
    [true, 'reducido', 'menos movimiento', true],
  ] as const)('resume movimiento con el sistema en %s y la app en %s', (system, motion, label, reduced) => {
    expect(preferenceSummary({ vibration: false, sounds: false, reminders: true, motion }, false)).toBe('Sin vibrar · sin avisos · ' + label);
    expect(preferenceSummary({ vibration: false, sounds: false, reminders: true, motion }, true)).toBe('Sin vibrar · con avisos · ' + label);
    expect(prefersReducedMotion(system, motion)).toBe(reduced);
  });
  it('muestra la fórmula del primer ramo calculable y explica el resto con datos actuales', () => {
    expect(settingsRows(catalog, { validDays: 10, depositPercent: 0 }, 'Ana Ficticia · Administradora', undefined, { label: 'Todo guardado · 10:42 a. m.', tone: 'calm' })).toEqual([
      { page: 'precios', title: 'Precios y descuentos', value: '× 2.5', detail: 'Te cuesta $200.00, lo vendes en $500.00' },
      { page: 'reglas', title: 'Reglas de tus cotizaciones', detail: 'Vigencia 10 días · anticipo 0 %' },
      { page: 'preferencias', title: 'Preferencias', detail: 'Vibración, avisos y fechas especiales' },
      { page: 'cuenta', title: 'Cuenta', value: 'Ana Ficticia · Administradora', inline: true },
      { page: 'guardado', title: 'Guardado y avisos', value: 'Todo guardado · 10:42 a. m.', inline: true, tone: 'calm' },
      { page: 'ayuda', title: 'Ayuda' },
    ]);
    expect(settingsRows(catalog, null, 'x', '2 por aprobar')[3]).toMatchObject({ page: 'cuenta', badge: '2 por aprobar' });
    expect(settingsRows(catalog, null, 'x', undefined, { label: '1 cambio con conflicto', tone: 'warn' })[4]).toMatchObject({ page: 'guardado', tone: 'warn' });
  });

  it('sin un ramo calculable usa la fórmula sin importes de ejemplo', () => {
    expect(settingsRows({ ...catalog, models: [broken] }, null, 'Sin cuenta', undefined, { label: 'Guardado solo aquí', tone: 'calm' })).toMatchObject([
      { value: '× 2.5' }, { detail: 'Vigencia 3 días · anticipo 50 %' },
      { page: 'preferencias' }, { value: 'Sin cuenta' }, { page: 'guardado', value: 'Guardado solo aquí' }, { page: 'ayuda' },
    ]);
    expect(settingsRows({ ...catalog, models: [] }, null, '')[0]?.detail).toBeUndefined();
  });

  it('la fila «Cuenta» dice quién está dentro y cuántas solicitudes esperan, sin el guardado (P-21, #174)', () => {
    expect(accountLine(null, false)).toBe('Sin cuenta');
    expect(accountLine({ name: 'Ana Ficticia', role: 'admin' }, true)).toBe('Ana Ficticia · Administradora');
    expect(accountLine({ name: null, role: 'colaboradora' }, true)).toBe('Colaboradora');
    expect(accountLine(null, true)).toBe('Con tu cuenta');
    expect(pendingBadge(0)).toBeUndefined();
    expect(pendingBadge(1)).toBe('1 por aprobar');
    expect(pendingBadge(3)).toBe('3 por aprobar');
  });

  it('Precios y descuentos conserva diez precios y el aviso del borrador lo nombra', () => {
    const prices = source('SettingsScreen.tsx');
    expect(prices).toContain('<Title>Precios y descuentos</Title>');
    expect(prices).toContain('pricing.prices.length < MAX_PRICES');
    expect(prices).toContain('saveFactors(deps, compiled, {}, edit.seen)');
    expect(prices).not.toMatch(/Días de vigencia|Anticipo para reservar/);
    expect(source('QuoteFlow.tsx')).toContain('quoteStaleNotice(pricesChanged, stale.length)');
  });

  it('las reglas editan solo vigencia y anticipo y conservan sus límites', () => {
    const rules = source('QuoteRulesScreen.tsx');
    expect(rules).toMatch(/parseCount\(.*60\)/);
    expect(rules).toMatch(/parseCount\(.*100, 0\)/);
    expect(rules).toMatch(/saveFactors\(deps, undefined, \{\s*quoteValidDays:[^\n]+\s*depositPercent:/);
  });

  it('muestra la ayuda técnica en Ayuda y deja la sesión y los avisos en la cuenta', () => {
    const account = source('DeviceScreen.tsx');
    expect(account).toContain("<Title>{accountView ? 'Cuenta' : 'Guardado y avisos'}</Title>");
    expect(account).toContain('Cambiar contraseña');
    expect(account).toContain('Aviso de privacidad');
    expect(account).toContain('Entrar con mi cuenta');
    expect(account).toContain('Cambios al mismo tiempo');
    expect(account).not.toContain('runContractSuite');
    expect(source('HelpScreen.tsx')).toContain('runContractSuite');
  });
});
