import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SEED_SETTINGS } from '../../../shared/src/domain/seed';
import { readRules117 } from '../order/rules117';
import { RulesFieldConflict117, Rules117, RulesZoneUndo117 } from './Rules117.web';

function draw(overrides: Record<string, unknown> = {}, props: Record<string, unknown> = {}) {
  const valores = readRules117({ ...SEED_SETTINGS, ...overrides }, 1);
  return {
    valores,
    html: renderToStaticMarkup(createElement(Rules117, {
      valores,
      onSave: () => undefined,
      ramo: { name: 'Ramo Luna ficticio', costCents: 30000 },
      ...props,
    })),
  };
}

describe('Rules117 web', () => {
  it('la pantalla muestra el ejemplo con un ramo del taller y los valores guardados', () => {
    const { html } = draw({ zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]) });
    expect(html).toContain('Un ejemplo con «Ramo Luna ficticio»');
    expect(html).toContain('Anticipo mínimo (%)');
    expect(html).toContain('data-testid="rules-turn0"');
    expect(html).toContain('value="Turno 1"');
    expect(html).toContain('data-testid="rules-zone0"');
    expect(html).toContain('value="Centro"');
    expect(html).toContain('Días antes de borrar los datos de entrega');
    expect(html).toContain('Cada día se borran los datos de entrega de los pedidos que hayan cumplido ese plazo. No se pueden recuperar.');
    expect(html).toContain('data-testid="rules-example"');
  });

  it('la fila de referencia muestra +160 % aunque el nombre sea personalizado', () => {
    const { html } = draw({
      factors: JSON.stringify([
        { id: 'p', label: 'Habitual', multiplier: '2.6', isBase: true },
        { id: 'm', label: 'Frecuente', multiplier: '1.8', isBase: false },
        { id: 'l', label: 'Especial', multiplier: '1.75', isBase: false },
      ]),
      pricingMode: 'independent',
    });
    expect(html).toContain('+160 %');
    expect(html).toContain('Multiplica el costo por');
    expect(html).toContain('Con $100 de costo, cobras $260 antes de extras.');
    expect(html).toContain('value="Habitual"');
  });

  it('el botón del ejemplo sigue a la vista, hay una sola región viva y las filas admiten 120 caracteres', () => {
    const { html } = draw({ zones: JSON.stringify([{ id: 'z1', name: 'Centro', suggestedCents: 9000 }]) });
    expect(html).toContain('data-testid="rules-example"');
    expect(html.match(/role="(?:alert|status|log)"/g) ?? []).toHaveLength(1);
    expect(html.match(/role="status"/g)).toHaveLength(1);
    expect(html).toContain('class="status srOnly"');
    expect(html).not.toContain('aria-live');
    expect(html.toLowerCase()).toContain('maxlength="120"');
    expect(html).toContain('aria-label="Quitar turno Turno 1"');
    expect(html).toContain('aria-label="Quitar zona Centro"');
    expect(html).toContain('--rules-radius:6px');
    expect(html).toContain('--rules-radius-dialog:18px');
    expect(html).toContain('--rules-radius-pill:999px');
  });

  it('sin permiso muestra solo lectura con la causa escrita', () => {
    const { html } = draw({}, { readOnly: true });
    expect(html).toContain('Solo lectura. Necesitas el permiso «Editar catálogo, precios y reglas» para cambiar las reglas y los precios.');
    expect(html).toContain('disabled');
  });

  it('el campo que choca muestra su valor propio y las dos respuestas junto al campo', () => {
    const html = renderToStaticMarkup(createElement(RulesFieldConflict117, {
      field: 'advance',
      conflict: { field: 'advance', theirs: '70', mine: '60' },
      locked: false,
      onAnswer: () => undefined,
    }));
    expect(html).toContain('El anticipo cambió en otro teléfono a 70 %.');
    expect(html).toContain('El tuyo: 60 %');
    expect(html).toContain('Conservar la otra');
    expect(html).toContain('Usar la mía');
    expect(html).toContain('data-testid="rules-own-advance"');
  });

  it('la fila en conflicto muestra los dos valores, su aviso descrito y botones que nombran el campo', () => {
    const html = renderToStaticMarkup(createElement(RulesFieldConflict117, {
      field: 'zones:z1',
      conflict: { field: 'zones:z1', theirs: 'Centro', mine: 'Sur' },
      locked: false,
      onAnswer: () => undefined,
    }));
    expect(html).toContain('Otra persona cambió esta fila. Elige cuál queda.');
    expect(html).toContain('La otra: Centro');
    expect(html).toContain('El tuyo: Sur');
    expect(html).toContain('aria-describedby="rules-conflict-notice-zones-z1"');
    expect(html).toContain('id="rules-conflict-notice-zones-z1"');
    expect(html).toContain('aria-label="Conservar la otra: zona Centro"');
    expect(html).toContain('aria-label="Usar la mía: zona Sur"');
    expect(html).toContain('Conservar la otra');
    expect(html).toContain('Usar la mía');
    expect(html).toContain('data-testid="rules-own-zones:z1"');
  });

  it('la zona quitada ofrece Deshacer en el aviso', () => {
    const html = renderToStaticMarkup(createElement(RulesZoneUndo117, {
      label: 'Sur',
      locked: false,
      onUndo: () => undefined,
    }));
    expect(html).toContain('Se quitó la zona «Sur».');
    expect(html).toContain('Deshacer');
    expect(html).toContain('data-testid="rules-zone-undo"');
  });

  it('la zona quitada sin nombre dice su número en el aviso', () => {
    const html = renderToStaticMarkup(createElement(RulesZoneUndo117, {
      label: '   ',
      position: 2,
      locked: false,
      onUndo: () => undefined,
    }));
    expect(html).toContain('Se quitó la zona sin nombre 2.');
  });

  it('una fila quitada dice Quitado o Quitada y solo un turno con pedidos apagado dice Apagado', () => {
    const removedTurn = renderToStaticMarkup(createElement(RulesFieldConflict117, {
      field: 'turns:t2',
      conflict: { field: 'turns:t2', theirs: '', mine: 'Tarde' },
      locked: false,
      onAnswer: () => undefined,
    }));
    expect(removedTurn).toContain('La otra: Quitado');
    expect(removedTurn).not.toContain('La otra: Apagado');

    const offTurn = renderToStaticMarkup(createElement(RulesFieldConflict117, {
      field: 'turns:t2',
      conflict: { field: 'turns:t2', theirs: '', mine: 'Tarde' },
      locked: false,
      onAnswer: () => undefined,
      theirsOff: true,
    }));
    expect(offTurn).toContain('La otra: Apagado');

    const removedZone = renderToStaticMarkup(createElement(RulesFieldConflict117, {
      field: 'zones:z1',
      conflict: { field: 'zones:z1', theirs: '', mine: 'Sur' },
      locked: false,
      onAnswer: () => undefined,
    }));
    expect(removedZone).toContain('La otra: Quitada');
  });
});
