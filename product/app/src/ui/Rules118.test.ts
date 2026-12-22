import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { readRules117 } from '../order/rules117';
import { Rules117 } from './Rules117.web';

function draw(props: Record<string, unknown> = {}) {
  const valores = readRules117({ ...SEED_SETTINGS }, 1);
  return renderToStaticMarkup(createElement(Rules117, {
    valores,
    onSave: vi.fn(),
    variant118: true,
    ...props,
  }));
}

describe('Reglas y precios en libreta v1.18 (#651, P-134)', () => {
  it('muestra las cuatro hojas con los textos y secciones del canon', () => {
    const page = draw();
    expect(page).toContain('rules118');
    expect(page).toContain('La libreta de tu taller: lo que pides para apartar, cuándo entregas y cómo sale el precio.');
    for (const text of ['Para apartar', 'Entregas', 'Precios de referencia', 'Datos de entrega', 'Anticipo para apartar (%)', 'Días de anticipación', '¿Cuándo liquidan?', 'Turnos de entrega', 'Zonas de envío', 'Hora límite para cambiar de turno', 'Cómo se llaman', 'Borrar domicilios (días)']) {
      expect(page).toContain(text);
    }
    expect(page).toContain('Probar con…');
  });

  it('ofrece −/+ en los números y conserva los campos reales y sus límites', () => {
    const page = draw();
    for (const field of ['advance', 'days', 'cut', 'retain']) {
      expect(page).toContain(`data-testid="rules-${field}-minus"`);
      expect(page).toContain(`data-testid="rules-${field}-plus"`);
    }
    expect(page).toContain('data-testid="rules-advance"');
    expect(page).toContain('data-testid="rules-days"');
    expect(page).toContain('data-testid="rules-cut"');
    expect(page).toContain('data-testid="rules-retain"');
    expect(page).toContain('De un ramo de $1,000 te dejan $500 al apartar.');
  });

  it('reutiliza las opciones reales de liquidación y nombres, sin cambiar el contrato de guardado', () => {
    const page = draw();
    expect(page).toContain('data-testid="rules-settle-before"');
    expect(page).toContain('data-testid="rules-settle-after"');
    expect(page).toContain('data-testid="rules-names-percent"');
    expect(page).toContain('data-testid="rules-names-mine"');
    expect(page).toContain('data-testid="rules-save"');
    expect(page).toContain('data-testid="rules-discard"');
  });

  it('sin permiso mantiene solo lectura y la causa escrita', () => {
    const page = draw({ readOnly: true });
    expect(page).toContain('Solo lectura. Necesitas el permiso');
    expect(page).toContain('data-testid="rules-advance"');
    expect(page).toMatch(/data-testid="rules-advance"[^>]*disabled=""/);
  });
});
