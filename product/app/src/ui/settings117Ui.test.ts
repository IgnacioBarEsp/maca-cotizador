import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SinAcceso117 } from './SinAcceso117.web';
import { BATCH_BIN_ENABLED117, WorkshopSettings117, type WorkshopSettings117Props } from './WorkshopSettings117.web';

function settings(extra: Partial<WorkshopSettings117Props> = {}): WorkshopSettings117Props {
  return {
    admin: false,
    canCatalog: false,
    back: () => {},
    appearance: 'Día',
    onAppearance: () => {},
    allowGuest: true,
    guestAccess: false,
    onGuestAccess: () => {},
    lists: { models: 0, stock: 0, clients: 0 },
    onBatch: () => {},
    onRecoverBatch: () => {},
    shelfMode: 'Al entregar',
    onShelfMode: () => {},
    onStock: () => {},
    onRules: () => {},
    onPreferences: () => {},
    ...extra,
  };
}

function render(props: WorkshopSettings117Props): string {
  return renderToStaticMarkup(createElement(WorkshopSettings117, props));
}

describe('Ajustes del taller (#557) · visibilidad de secciones', () => {
  it('«Reglas y precios» sigue a #549: la administradora, la colaboradora con catálogo y las demás lo ven', () => {
    const administrator = render(settings({ admin: true, canCatalog: false }));
    expect(administrator).toContain('Reglas y precios');
    expect(administrator).toContain('Anticipo y entregas');
    expect(administrator).toContain('Acceso');
    expect(administrator).not.toContain('Datos del taller');

    const catalogCollaborator = render(settings({ admin: false, canCatalog: true }));
    expect(catalogCollaborator).toContain('Reglas y precios');
    expect(catalogCollaborator).toContain('Preferencias');
    expect(catalogCollaborator).not.toContain('>Acceso<');
    expect(catalogCollaborator).not.toContain('Datos del taller');

    const readOnlyCollaborator = render(settings({ admin: false, canCatalog: false }));
    expect(readOnlyCollaborator).toContain('Reglas y precios');
    expect(readOnlyCollaborator).toContain('disabled=""');
    expect(readOnlyCollaborator).not.toContain('>Acceso<');
    expect(readOnlyCollaborator).not.toContain('Datos del taller');
  });

  it('la sección de borrado en lote de «Datos del taller» espera a #555 y no aparece (M1)', () => {
    expect(BATCH_BIN_ENABLED117).toBe(false);
    const administrator = render(settings({ admin: true, canCatalog: true }));
    expect(administrator).not.toContain('Datos del taller');
    expect(administrator).not.toContain('settings-list-models');
    expect(administrator).not.toContain('Borrar todos');
    expect(administrator).toContain('Reglas y precios');
  });
});

describe('Sin acceso (#557) · acciones', () => {
  it('muestra «Cerrar sesión» y el texto de sin acceso, pero no «Borrar mi cuenta» (lo agrega #562)', () => {
    const html = renderToStaticMarkup(createElement(SinAcceso117, { onSignOut: () => {} }));
    expect(html).toContain('Sin acceso');
    expect(html).toContain('Tu cuenta de este taller no tiene acceso. Pide a una administradora que te devuelva el acceso.');
    expect(html).not.toContain('borra tu cuenta');
    expect(html).toContain('Cerrar sesión');
    expect(html).not.toContain('Borrar mi cuenta');
    expect(html).not.toContain('sin-access-delete');
  });
});
