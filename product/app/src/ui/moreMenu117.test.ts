import { describe, expect, it } from 'vitest';
import { moreRows117, type MoreAccess117, type MoreIcon117, type MoreRow117, type MoreTarget117 } from './moreMenu117';

type RowId = Exclude<MoreTarget117, 'catalogPermission'>;

const tuples: readonly (readonly [RowId, string, string, MoreIcon117])[] = [
  ['supply', 'Compras', 'Faltantes por periodo y existencias', 'bag'],
  ['quotes', 'Mis cotizaciones', 'Borradores, enviadas y aceptadas', 'quote'],
  ['orders', 'Mis pedidos', 'Entregados, archivados y cancelados', 'bag'],
  ['stock', 'Flores e insumos', 'Precios habituales y de temporada', 'flower'],
  ['catalog', 'Administrar ramos', 'Recetas y tamaños', 'list'],
  ['manage', 'Mi página', 'Vitrina, ramos, fotos, reseñas y blog', 'storefront'],
  ['season', 'Ventas por temporada', 'Cobros, promedio y ramos más vendidos', 'graph'],
  ['workshopSettings', 'Ajustes del taller', 'Existencias y seguimiento de pedidos', 'gear'],
  ['rules', 'Reglas y precios', 'Anticipo, turnos, zonas y referencias', 'gear'],
  ['review', 'Pagos por revisar', 'Movimientos que necesitan revisión', 'wallet'],
  ['dates', 'Fechas y promociones', 'Fechas especiales y días sin envío', 'cal'],
  ['alerts', 'Avisos', 'Resumen del día y recordatorios', 'bell'],
  ['people', 'Personas del taller', 'Acceso y permisos', 'people'],
  ['bin', 'Papelera', 'Recuperar registros y pedidos cancelados', 'back'],
  ['account', 'Mi cuenta', 'Iniciar sesión o crear cuenta', 'people'],
  ['preferences', 'Preferencias', 'Apariencia, sonido, movimiento y PIN', 'gear'],
  ['guide', 'Ayuda y recorrido', 'Recorridos, decisiones y supuestos', 'info'],
];

const base: MoreAccess117 = { admin: true, canEditCatalog: true, hasBin: true, pending: 0, accountName: null };
const make = (patch: Partial<MoreAccess117>): MoreAccess117 => ({ ...base, ...patch });
const full = (): MoreRow117[] => tuples.map(([id, title, subtitle, icon]) => ({ id, target: id, title, subtitle, icon }));
const rowIds = (a: MoreAccess117): RowId[] => moreRows117(a).map((r) => r.id);
const byId = (a: MoreAccess117, id: RowId): MoreRow117 | undefined => moreRows117(a).find((r) => r.id === id);
const without = (...hidden: RowId[]): RowId[] => full().filter((r) => !hidden.includes(r.id)).map((r) => r.id);

describe('moreRows117', () => {
  it('returns exact rows in reference order', () => {
    expect(moreRows117(base)).toEqual(full());
    expect(moreRows117(base)).toHaveLength(17);
  });
  it('hides people unless admin and leaks no pending', () => {
    const nonAdmin = make({ admin: false, canEditCatalog: true, pending: 3 });
    expect(rowIds(nonAdmin)).toEqual(without('people'));
    expect(moreRows117(nonAdmin).some((r) => r.subtitle.includes('solicitud'))).toBe(false);
    expect(byId(make({ admin: true }), 'people')?.subtitle).toBe('Acceso y permisos');
  });
  it('formats pending only for positive safe integers', () => {
    expect(byId(make({ admin: true, pending: 1 }), 'people')?.subtitle).toBe('1 solicitud por aprobar');
    expect(byId(make({ admin: true, pending: 2 }), 'people')?.subtitle).toBe('2 solicitudes por aprobar');
    expect(byId(make({ admin: true, pending: Number.MAX_SAFE_INTEGER }), 'people')?.subtitle).toBe(`${Number.MAX_SAFE_INTEGER} solicitudes por aprobar`);
    for (const pending of [0, -1, -5, 1.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(byId(make({ admin: true, pending }), 'people')?.subtitle).toBe('Acceso y permisos');
    }
  });
  it('redirects manage only for nonadmin without canEditCatalog', () => {
    const denied = make({ admin: false, canEditCatalog: false });
    expect(byId(denied, 'manage')).toMatchObject({ id: 'manage', target: 'catalogPermission', title: 'Mi página', subtitle: 'Vitrina, ramos, fotos, reseñas y blog', icon: 'storefront' });
    expect(byId(make({ admin: true, canEditCatalog: false }), 'manage')?.target).toBe('manage');
    expect(byId(make({ admin: false, canEditCatalog: true }), 'manage')?.target).toBe('manage');
    expect(byId(denied, 'supply')?.target).toBe('supply');
  });
  it('uses trimmed-nonempty account name verbatim and defaults otherwise', () => {
    expect(byId(make({ accountName: '  Ana Pérez  ' }), 'account')?.subtitle).toBe('  Ana Pérez  ');
    for (const accountName of [null, '', '   ', '\t\n']) {
      expect(byId(make({ accountName }), 'account')?.subtitle).toBe('Iniciar sesión o crear cuenta');
    }
    const roleLike = make({ admin: false, canEditCatalog: false, accountName: 'Admin' });
    expect(byId(roleLike, 'account')?.subtitle).toBe('Admin');
    expect(byId(roleLike, 'people')).toBeUndefined();
    expect(byId(roleLike, 'manage')?.target).toBe('catalogPermission');
  });
  it('hides bin unless hasBin', () => {
    expect(rowIds(make({ hasBin: false }))).toEqual(without('bin'));
    expect(byId(make({ hasBin: true }), 'bin')?.title).toBe('Papelera');
  });
  it('isolates calls and returned rows', () => {
    const restricted = make({ admin: false, canEditCatalog: false, hasBin: false, pending: 4, accountName: null });
    const privileged = make({ admin: true, canEditCatalog: true, hasBin: true, pending: 4, accountName: 'Root' });
    const first = moreRows117(privileged);
    const second = moreRows117(privileged);
    expect(privileged).toEqual({ admin: true, canEditCatalog: true, hasBin: true, pending: 4, accountName: 'Root' });
    expect(first).not.toBe(second);
    expect(first[0]).not.toBe(second[0]);
    if (!Object.isFrozen(first[0]!)) first[0]!.title = 'mutated';
    if (!Object.isFrozen(first)) first.pop();
    expect(moreRows117(restricted)).toEqual(full().filter((r) => r.id !== 'people' && r.id !== 'bin').map((r) => (r.id === 'manage' ? { ...r, target: 'catalogPermission' as const } : r)));
    expect(moreRows117(base)).toEqual(full());
  });
});
