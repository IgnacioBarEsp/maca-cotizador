// La vitrina solo existe en desarrollo y QA, y su estado viaja en el enlace para poder capturarla.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { qaScheme, readVitrinaState, vitrinaAllowed, vitrinaRequested, writeVitrinaState } from './vitrinaGate';

describe('puerta de la vitrina', () => {
  it('abre en desarrollo o con EXPO_PUBLIC_VITRINA=1, nunca en producción', () => {
    expect(vitrinaAllowed(true, undefined)).toBe(true);
    expect(vitrinaAllowed(false, '1')).toBe(true);
    expect(vitrinaAllowed(false, undefined)).toBe(false);
    expect(vitrinaAllowed(false, 'true')).toBe(false);
  });

  it('se pide con /vitrina o ?vitrina, y no con otra ruta', () => {
    expect(vitrinaRequested({ pathname: '/vitrina', search: '' })).toBe(true);
    expect(vitrinaRequested({ pathname: '/', search: '?vitrina&tema=noche' })).toBe(true);
    expect(vitrinaRequested({ pathname: '/vitrinas', search: '' })).toBe(false);
    expect(vitrinaRequested({ pathname: '/', search: '?presupuesto' })).toBe(false);
    expect(vitrinaRequested(null)).toBe(false);
  });

  it('lee y escribe tema y sección; un valor desconocido vuelve al de fábrica; ya no hay variantes', () => {
    const state = readVitrinaState('?vitrina&tema=noche&seccion=hoja&serif=bold&aviso=B&reducido=1&controles=0');
    expect(state).toEqual({ scheme: 'noche', section: 'hoja', reduced: true, controls: false });
    expect(readVitrinaState(writeVitrinaState(state))).toEqual(state);
    expect(writeVitrinaState(state)).not.toMatch(/serif|aviso|esqueleto/);
    expect(readVitrinaState('?tema=rosa&seccion=nada&aviso=Z')).toEqual({ scheme: 'dia', section: 'tokens', reduced: undefined, controls: true });
  });

  it('sin parámetro hereda «Reducir movimiento» del sistema; reducido=0 lo apaga a propósito (Astra #401, Minor 10)', () => {
    expect(readVitrinaState('?vitrina').reduced).toBeUndefined();
    expect(readVitrinaState('?vitrina&reducido=0').reduced).toBe(false);
    expect(writeVitrinaState({ scheme: 'dia', section: 'tokens', reduced: undefined, controls: true })).not.toContain('reducido');
    expect(readVitrinaState(writeVitrinaState({ scheme: 'dia', section: 'tokens', reduced: false, controls: true })).reduced).toBe(false);
  });

  it('App.tsx solo la monta detrás de la puerta, con la condición de compilación', () => {
    const app = readFileSync(join(__dirname, '../../../App.tsx'), 'utf8');
    expect(app).toMatch(/__DEV__ \|\| process\.env\.EXPO_PUBLIC_VITRINA === '1'/);
    expect(app).toContain('vitrinaRequested');
    // El require vive dentro del if en línea: así la exportación de producción no lo empaqueta (medido en la web).
    expect(app).toMatch(/if \(__DEV__ \|\| process\.env\.EXPO_PUBLIC_VITRINA === '1'\) \{\s*Showcase = \(require\('\.\/src\/ui\/system\/Vitrina'\)/);
    expect(app.match(/require\(/g)).toHaveLength(1);
  });
});

describe('tema de QA de las pantallas montadas antes del lote 7', () => {
  // Lote 4 (orquestador, 15 dic): el editor queda en Día hasta que el lote 7 encienda Noche en toda la app de una vez.
  // Las capturas de Noche usan `?tema=noche` solo en desarrollo o en una exportación de QA; la florista nunca llega ahí.
  it('pinta Día en producción aunque el enlace pida Noche', () => {
    expect(qaScheme(false, undefined, '?tema=noche')).toBe('dia');
    expect(qaScheme(false, 'true', '?tema=noche')).toBe('dia');
  });

  it('en desarrollo o QA, `?tema=noche` pinta Noche y cualquier otra cosa Día', () => {
    expect(qaScheme(true, undefined, '?tema=noche')).toBe('noche');
    expect(qaScheme(false, '1', '?lines=4&tema=noche')).toBe('noche');
    expect(qaScheme(false, '1', '')).toBe('dia');
    expect(qaScheme(false, '1', '?tema=sistema')).toBe('dia');
  });
});
