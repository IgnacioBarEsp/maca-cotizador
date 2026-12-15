// La vitrina solo existe en desarrollo y QA, y su estado viaja en el enlace para poder capturarla.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_VARIANTS } from './variants';
import { readVitrinaState, vitrinaAllowed, vitrinaRequested, writeVitrinaState } from './vitrinaGate';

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

  it('lee y escribe tema, sección y variantes; un valor desconocido vuelve al de fábrica', () => {
    const state = readVitrinaState('?vitrina&tema=noche&seccion=hoja&serif=bold&aviso=B&reducido=1&controles=0');
    expect(state).toEqual({ scheme: 'noche', section: 'hoja', reduced: true, controls: false, variants: { ...DEFAULT_VARIANTS, serif: 'bold', toast: 'B' } });
    expect(readVitrinaState(writeVitrinaState(state))).toEqual(state);
    expect(readVitrinaState('?tema=rosa&seccion=nada&aviso=Z')).toEqual({ scheme: 'dia', section: 'tokens', reduced: false, controls: true, variants: DEFAULT_VARIANTS });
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
