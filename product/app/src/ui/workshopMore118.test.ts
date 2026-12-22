import { describe, expect, it } from 'vitest';
import { moreGroups118, moreRowCount118, type MoreAccess118 } from './workshopMore118';

const base: MoreAccess118 = { admin: true, canEditCatalog: true, hasBin: true, pending: 0, accountName: 'Ana' };

describe('Más v1.18 en cuatro grupos (#651, P-134)', () => {
  it('agrupa en el orden exacto, sin Mi cuenta ni Preferencias duplicadas', () => {
    const groups = moreGroups118(base);
    expect(groups.map((group) => group.title)).toEqual([
      'Pedidos y cotizaciones', 'El taller', 'Tu tienda y tus ventas', 'Tú y la app',
    ]);
    const ids = groups.flatMap((group) => group.rows.map((row) => row.id));
    expect(ids).not.toContain('account');
    expect(ids).not.toContain('preferences');
    expect(new Set(ids).size).toBe(ids.length);
    expect(groups[0]!.rows.map((row) => row.title)).toEqual(['Mis cotizaciones', 'Pagos por revisar', 'Avisos']);
    expect(groups[1]!.rows.map((row) => row.title)).toEqual(['Compras', 'Flores e insumos', 'Administrar ramos']);
    expect(groups[2]!.rows.map((row) => row.title)).toEqual(['Mi página', 'Fechas y promociones', 'Ventas por temporada', 'Reglas y precios']);
    expect(groups[3]!.rows.map((row) => row.title)).toEqual(['Ajustes', 'Personas del taller', 'Papelera', 'Ayuda y recorrido']);
    expect(groups[3]!.rows.find((row) => row.id === 'workshopSettings')).toMatchObject({
      target: 'workshopSettings', subtitle: 'Apariencia, Agenda, sonido, compras y PIN',
    });
    expect(moreRowCount118(base)).toBe(14);
  });

  it('respeta administración, Papelera y permiso de Mi página', () => {
    const collaborator = moreGroups118({ ...base, admin: false, hasBin: false, canEditCatalog: false });
    const ids = collaborator.flatMap((group) => group.rows.map((row) => row.id));
    expect(ids).not.toContain('people');
    expect(ids).not.toContain('bin');
    expect(collaborator[2]!.rows.find((row) => row.id === 'manage')?.target).toBe('catalogPermission');

    const adminNoBin = moreGroups118({ ...base, admin: false, hasBin: false, canEditCatalog: true });
    expect(adminNoBin.flatMap((group) => group.rows.map((row) => row.id))).not.toContain('people');
    expect(adminNoBin[3]!.rows.find((row) => row.id === 'workshopSettings')?.target).toBe('workshopSettings');
  });

  it('muestra el pendiente real solo a administración y Mis pedidos solo con destino real', () => {
    const pending = moreGroups118({ ...base, pending: 1 });
    expect(pending[3]!.rows.find((row) => row.id === 'people')?.subtitle).toBe('1 solicitud por aprobar');
    const normal = moreGroups118({ ...base, pending: 0 });
    expect(normal.flatMap((group) => group.rows.map((row) => row.id))).not.toContain('k16orders');
    const withOrders = moreGroups118({ ...base, hasOrders: true });
    expect(withOrders[0]!.rows.map((row) => row.title)).toEqual(['Mis cotizaciones', 'Mis pedidos', 'Pagos por revisar', 'Avisos']);
    expect(withOrders[0]!.rows[1]).toMatchObject({ target: 'k16orders', subtitle: 'Entregados, archivados y cancelados' });
  });
});
