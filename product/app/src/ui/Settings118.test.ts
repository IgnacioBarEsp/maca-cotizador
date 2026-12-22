import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Settings118, type Settings118Props } from './Settings118.web';
import { DEFAULT_PREFS117 } from './prefs117';
import { DEFAULT_WORKSHOP_STYLE_118 } from './workshopStyle118';

function props(extra: Partial<Settings118Props> = {}): Settings118Props {
  return {
    admin: false, canCatalog: true, back: () => {}, appearance: 'Día', onAppearance: () => {},
    allowGuest: true, guestAccess: false, onGuestAccess: () => {},
    shelfMode: 'Al entregar', onShelfMode: () => undefined, onStock: () => {}, onRules: () => {},
    prefs118: { ...DEFAULT_PREFS117, audio: false, vibration: false },
    stylePrefs118: { ...DEFAULT_WORKSHOP_STYLE_118 },
    onPrefs118: () => {}, onStylePrefs118: () => {},
    ...extra,
  };
}

const html = (extra: Partial<Settings118Props> = {}) => renderToStaticMarkup(createElement(Settings118, props(extra)));

describe('Ajustes único v1.18 (#651, P-134)', () => {
  it('muestra una sola pantalla con secciones del canon y sin Preferencias duplicada', () => {
    const page = html({ admin: true });
    expect(page).toContain('data-testid="settings-title">Ajustes<');
    for (const title of ['Cómo se ve', 'La Agenda', 'Sonido y movimiento', 'Compras', 'En este teléfono', 'Datos del taller', 'Limpieza del taller']) {
      expect(page).toContain(title);
    }
    expect(page).not.toContain('>Preferencias<');
    expect(page).not.toContain('Reglas y precios<');
  });

  it('ofrece tres temas, seis estilos exactos en una fila y tres cambios de post-it', () => {
    const page = html();
    expect(page).toContain('data-testid="theme-day"');
    expect(page).toContain('data-testid="theme-night"');
    expect(page).toContain('data-testid="theme-system"');
    expect(page).toContain('Sistema');
    const names = ['Corcho', 'Pizarra', 'Kraft', 'Libreta', 'Casillas', 'Foto'];
    const row = page.slice(page.indexOf('data-testid="agenda-style-row"'), page.indexOf('post-it-change-row'));
    expect(row.match(/data-testid="agenda-style-(?:corcho|pizarra|kraft|libreta|casillas|foto)"/g) ?? []).toHaveLength(6);
    for (const name of names) expect(row).toContain(`>${name}<`);
    expect(row).toContain('En el teléfono: Libreta');
    expect(row).toContain('En el teléfono: Libreta con foto grande');
    for (const change of ['Se arranca', 'Se colorea', 'Otro encima']) expect(page).toContain(change);
  });

  it('en Pizarra muestra el cambio con gis y sin activar una animación de post-it', () => {
    const page = html({ stylePrefs118: { agendaStyle: 'pizarra', postItChange: 'colorea' } });
    expect(page).toContain('data-testid="pizarra-gis-note"');
    expect(page).toContain('En Pizarra, el cambio se borra y se reescribe con gis.');
  });

  it('conserva Compras, PIN, seguimiento y Limpieza en lectura sin purga destructiva', () => {
    const page = html({ admin: true });
    expect(page).toContain('data-testid="shelf-mode-entregar"');
    expect(page).toContain('data-testid="settings-stock"');
    expect(page).toContain('data-testid="pref-pin-on"');
    expect(page).toContain('data-testid="pref-preview-delivery"');
    expect(page).toContain('data-testid="pref-preview-sounds"');
    expect(page).toContain('data-testid="cleanup118-readonly"');
    expect(page).not.toContain('purge-enable');
    expect(page).not.toContain('Vaciar');
  });

  it('conserva la sección Seguimiento de pedidos cuando el taller la entrega', () => {
    const previous = process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
    process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = 'true';
    try {
      const page = html({
        admin: true,
        track: {
          canEditSetting: true,
          canEditOrders: true,
          orders: [],
          now: () => new Date('2026-12-21T18:00:00.000Z'),
          load: async () => ({ on: false, recipientDays: 30, revision: 1 }),
          saveNew: async (base) => base,
          saveOrder: async () => undefined,
          openOrder: () => undefined,
          openTracker: () => undefined,
        },
      });
      expect(page).toContain('Seguimiento de pedidos');
      expect(page).toContain('data-testid="track-settings"');
      expect(page).toContain('data-testid="track-new"');
      expect(page).toContain('Abrir consulta de folio');
    } finally {
      if (previous === undefined) delete process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED;
      else process.env.EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED = previous;
    }
  });

  it('respeta permiso de compras y solo muestra Datos del taller a administración', () => {
    const readOnly = html({ admin: false, canCatalog: false });
    expect(readOnly).toContain('Solo lectura: necesitas permiso');
    expect(readOnly).not.toContain('Datos del taller');
    expect(readOnly).not.toContain('Limpieza del taller');
    expect(readOnly).toMatch(/data-testid="shelf-mode-entregar"[^>]*disabled=""/);
  });
});
