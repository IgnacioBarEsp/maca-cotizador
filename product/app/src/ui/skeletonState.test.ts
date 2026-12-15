// P-14 · esqueleto de carga: cuándo se ve, que respete menos movimiento y que no se cuele donde no hay espera.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { photoView, SKELETON_DELAY_MS, SKELETON_PULSE, SKELETON_PULSE_AFTER_MS, skeletonPulse } from './skeletonState';
import { color } from './theme';

const source = (file: string) => readFileSync(join(__dirname, file), 'utf8');

describe('esqueleto de carga (P-14)', () => {
  it('no destella: antes de la espera mínima el marco queda vacío y después sale el esqueleto', () => {
    expect(SKELETON_DELAY_MS).toBe(300);
    expect(photoView({ uri: null, pending: true, waited: false })).toBe('marco');
    expect(photoView({ uri: null, pending: true, waited: true })).toBe('esqueleto');
  });

  it('la foto gana en cuanto llega y el dibujo solo sale cuando de verdad no hay foto', () => {
    expect(photoView({ uri: 'data:image/jpeg;base64,AA', pending: true, waited: true })).toBe('foto');
    expect(photoView({ uri: 'data:image/jpeg;base64,AA', pending: false, waited: false })).toBe('foto');
    expect(photoView({ uri: null, pending: false, waited: true })).toBe('dibujo');
    expect(photoView({ uri: undefined, waited: false })).toBe('dibujo');
  });

  it('sin pulso cuando la persona pidió menos movimiento; con pulso de opacidad, sin brillo, si no', () => {
    expect(skeletonPulse(true)).toBeNull();
    expect(skeletonPulse(false)).toEqual({ from: 1, to: 0.55, duration: 900 });
    expect(SKELETON_PULSE.to).toBeGreaterThan(0.4);
    const block = source('Skeleton.tsx');
    expect(block).not.toMatch(/LinearGradient|translateX|shimmer/i);
  });

  it('entra quieto y solo pulsa si la espera pasa de 1 s', () => {
    expect(SKELETON_PULSE_AFTER_MS).toBe(1000);
    expect(SKELETON_PULSE_AFTER_MS).toBeGreaterThan(SKELETON_DELAY_MS);
    expect(skeletonPulse(false, false)).toBeNull();
    expect(skeletonPulse(true, true)).toBeNull();
    expect(skeletonPulse(false, true)).not.toBeNull();
    const kit = source('kit.tsx');
    expect(kit).toContain('useSkeletonDelay(!uri && pending, SKELETON_PULSE_AFTER_MS)');
    expect(kit).toContain('pulse={longWait}');
    expect(source('Skeleton.tsx')).toMatch(/pulse: long = false/);
  });

  it('el bloque es decorativo: queda fuera del lector, que no repite «Cargando» por cada foto', () => {
    const block = source('Skeleton.tsx');
    for (const piece of ['aria-hidden', 'accessibilityElementsHidden', 'importantForAccessibility="no-hide-descendants"', 'pointerEvents="none"']) {
      expect(block).toContain(piece);
    }
    expect(block).not.toMatch(/accessibilityLabel=|accessibilityLiveRegion=|['"`]Cargando/);
  });

  it('usa un color sólido de la casa, un tono más hondo que el marco de la foto', () => {
    expect(color.skeleton).toMatch(/^#[\dA-F]{6}$/i);
    expect(color.skeleton).not.toBe(color.photo);
    expect(source('Skeleton.tsx')).toContain('color.skeleton');
  });

  it('Photo espera la foto con el esqueleto y no con el dibujo de respaldo', () => {
    const kit = source('kit.tsx');
    expect(kit).toContain("useSkeletonDelay(!uri && pending)");
    expect(kit).toMatch(/view === 'esqueleto' \? <SkeletonBlock reduced=\{reduced\}/);
    expect(kit).toMatch(/view === 'dibujo' \? art/);
    expect(kit).toContain('pending={pending}');
  });

  it('las fotos que se leen del teléfono o del servidor pasan su espera a Photo', () => {
    const callers: Record<string, RegExp> = {
      'CatalogScreen.tsx': /<Photo uri=\{uri\} pending=\{pending\}/g,
      'OrderDetail.tsx': /<PhotoFrame uri=\{photo\} pending=\{photoPending\}/,
      'QuoteFlow.tsx': /<PhotoFrame uri=\{image\} pending=\{imagePending\}/,
      'RamoScreen.tsx': /pending=\{!photoUri && storedPhotoPending\}/,
      'InsumoScreen.tsx': /pending=\{!photoUri && storedPhotoPending\}/,
    };
    for (const [file, pattern] of Object.entries(callers)) expect(source(file), file).toMatch(pattern);
    expect(source('CatalogScreen.tsx').match(/<Photo uri=\{uri\} pending=\{pending\}/g)).toHaveLength(2);
  });

  it('no se usa para guardar ni para sincronizar', () => {
    for (const file of ['RamoScreen.tsx', 'InsumoScreen.tsx', 'SettingsScreen.tsx', 'ReserveSteps.tsx', 'QuoteShareScreen.tsx']) {
      expect(source(file), file).not.toMatch(/SkeletonBlock|useSkeletonDelay/);
    }
    for (const file of ['../sync/http-transport.ts', '../sync/identity.ts']) expect(source(file), file).not.toMatch(/Skeleton/);
  });
});
