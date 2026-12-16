import { describe, expect, it } from 'vitest';
import type { WorkshopPrice } from '../../../shared/src/domain/workshop-pricing';
import { readCatalog } from '../catalog/repository';
import { priceNamesLine, shownPriceName } from './priceNames';
import { accountLine, noticesLine, pendingBadge, settingsRows } from './settingsRows';

const plain = (text: string) => text.replace(/\u00a0/g, ' ');
const rows = (extra: Partial<Parameters<typeof settingsRows>[0]> = {}) => settingsRows({
  prices: '100 %, 80 % y 75 %', book: { validDays: 10, depositPercent: 0 }, delivery: 'Envíos ficticios', notices: 'De pedidos', account: 'Ana Ficticia · Administradora', ...extra,
});

describe('los renglones de Ajustes (#416, 5.2)', () => {
  it('cada renglón dice su dato real; «Envíos» y «Avisos» tienen el suyo', () => {
    expect(rows()).toEqual([
      { page: 'Precios', title: 'Precios', meta: '100 %, 80 % y 75 %' },
      { page: 'Reglas', title: 'Reglas de cotización', meta: 'Vigencia de 10 días · anticipo de 0 %' },
      { page: 'Envios', title: 'Envíos', meta: 'Envíos ficticios' },
      { page: 'Avisos', title: 'Avisos', meta: 'De pedidos' },
      { page: 'Temporada', title: 'Resultados de temporada' },
      { page: 'Cuenta', title: 'Cuenta', meta: 'Ana Ficticia · Administradora' },
      { page: 'Ayuda', title: 'Ayuda' },
    ]);
    expect(rows({ book: { validDays: 1, depositPercent: 50 } })[1]?.meta).toBe('Vigencia de 1 día · anticipo de 50 %');
    expect(rows({ book: null })[1]?.meta).toBe('Vigencia de 3 días · anticipo de 50 %');
    expect(rows({ pending: 2 })[5]).toMatchObject({ page: 'Cuenta', value: '2 por aprobar' });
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

  it('«Avisos» dice lo que de verdad va a llegar', () => {
    expect(noticesLine({ orders: true, dates: true })).toBe('De pedidos y de fechas fuertes');
    expect(noticesLine({ orders: true, dates: false })).toBe('De pedidos');
    expect(noticesLine({ orders: false, dates: true })).toBe('De fechas fuertes');
    expect(noticesLine({ orders: false, dates: false })).toBe('Apagados');
  });
});

describe('los nombres de los precios (#416, 5.2)', () => {
  const { prices } = readCatalog([]).pricing;

  it('los del taller se leen «100 %», «80 %» y «75 %», aunque el guardado diga otra cosa', () => {
    expect(prices.map((price) => plain(shownPriceName(price)))).toEqual(['100 %', '80 %', '75 %']);
    expect(prices.map(({ label }) => label)).toContain('Al 69 %');
    expect(plain(priceNamesLine(prices))).toBe('100 %, 80 % y 75 %');
  });

  it('un precio que cambió de número, una promoción o uno propio dice su nombre, sin «Al»', () => {
    const eighty = prices.find(({ label }) => label === 'Al 69 %')!;
    const price = (change: Partial<WorkshopPrice>) => plain(shownPriceName({ ...eighty, ...change }));
    expect(price({ multiplier: '2', label: 'Al 77 %' })).toBe('77 %');
    expect(price({ isPromo: true, label: 'Promo ficticia' })).toBe('Promo ficticia');
    expect(price({ id: 'propio', label: 'Mayoreo' })).toBe('Mayoreo');
  });

  it('con más de tres dice cuántos son', () => {
    expect(priceNamesLine([...prices, { ...prices[1]!, id: 'otro', label: 'Mayoreo' }])).toBe('4 precios');
  });
});
