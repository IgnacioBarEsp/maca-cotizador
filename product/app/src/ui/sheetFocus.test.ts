// Memoria del foco al cerrar una hoja (lote 4; QA R3 del #404, m1). Datos ficticios.
import { describe, expect, it } from 'vitest';
import { sheetFocusMemory } from './sheetFocus';

describe('sheetFocusMemory', () => {
  it('al cerrar una hoja abierta recuerda el destino y lo entrega una sola vez cuando la hoja ya se fue', () => {
    const memory = sheetFocusMemory<string>();
    memory.closing('quantity-0', true);
    expect(memory.closed()).toBe('quantity-0');
    expect(memory.closed()).toBeNull();
  });

  it('un foco pedido sin hoja abierta no queda pendiente: «Seguir editando» no salta a una cantidad vieja (m1)', () => {
    const memory = sheetFocusMemory<string>();
    // «Ver para enviar» con una cantidad inválida enfoca esa cantidad sin cerrar ninguna hoja.
    memory.closing('quantity-2', false);
    // Después, la hoja «¿Descartar este borrador?» se va con «Seguir editando»: no hay destino viejo.
    expect(memory.closed()).toBeNull();
  });

  it('«Seguir editando» olvida el destino pendiente porque ya pidió el foco a «Regresar»', () => {
    const memory = sheetFocusMemory<string>();
    memory.closing('quantity-1', true);
    memory.forget();
    expect(memory.closed()).toBeNull();
  });
});
