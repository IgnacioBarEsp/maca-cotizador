import { describe, expect, it } from 'vitest';
import { homeLayout117, safeHomePhoto117, saveLabel117, todayLabel117 } from './quoteHome117';

describe('homeLayout117', () => {
  it('keeps narrow layouts full width without desktop chrome', () => {
    expect(homeLayout117(320, 1)).toEqual({
      content: 280,
      column: 280,
      aside: 0,
      gap: 0,
      desktop: false,
      stacked: true,
    });
    expect(homeLayout117(360, 1)).toEqual({
      content: 320,
      column: 320,
      aside: 0,
      gap: 0,
      desktop: false,
      stacked: false,
    });
    expect(homeLayout117(851, 1)).toEqual({
      content: 811,
      column: 811,
      aside: 0,
      gap: 0,
      desktop: false,
      stacked: false,
    });
    expect(homeLayout117(1024, 1)).toEqual({
      content: 984,
      column: 984,
      aside: 0,
      gap: 0,
      desktop: false,
      stacked: false,
    });
  });

  it('stacks below the effective content and viewport thresholds', () => {
    expect(homeLayout117(331, 1).stacked).toBe(true);
    expect(homeLayout117(332, 1).stacked).toBe(false);
    expect(homeLayout117(622, 2).stacked).toBe(true);
    expect(homeLayout117(623, 2).stacked).toBe(false);
    expect(homeLayout117(298, 1).stacked).toBe(true);
    expect(homeLayout117(297, 1)).toEqual({
      content: 257,
      column: 257,
      aside: 0,
      gap: 0,
      desktop: false,
      stacked: true,
    });
    expect(homeLayout117(360, 2).stacked).toBe(true);
    expect(homeLayout117(360, 2).column).toBe(320);
    expect(homeLayout117(596, 2).stacked).toBe(true);
  });

  it('enables desktop at width 1031 and computes fractional layout', () => {
    const layout = homeLayout117(1031, 1);
    expect(layout.content).toBe(991);
    expect(layout.desktop).toBe(true);
    expect(layout.stacked).toBe(false);
    expect(layout.aside).toBe(324);
    expect(layout.gap).toBeCloseTo(30.93);
    expect(layout.column).toBeCloseTo(636.07);
  });

  it('computes 1160, 1440 and 1824x2 desktop columns', () => {
    const at1160 = homeLayout117(1160, 1);
    expect(at1160.content).toBe(1120);
    expect(at1160.desktop).toBe(true);
    expect(at1160.aside).toBeCloseTo(336);
    expect(at1160.gap).toBeCloseTo(34.8);
    expect(at1160.column).toBeCloseTo(749.2);

    const at1440 = homeLayout117(1440, 1);
    expect(at1440.content).toBe(1240);
    expect(at1440.desktop).toBe(true);
    expect(at1440.aside).toBeCloseTo(372);
    expect(at1440.gap).toBeCloseTo(43.2);
    expect(at1440.column).toBeCloseTo(824.8);

    const at1824x2 = homeLayout117(1824, 2);
    expect(at1824x2.content).toBe(1240);
    expect(at1824x2.desktop).toBe(true);
    expect(at1824x2.stacked).toBe(false);
    expect(at1824x2.aside).toBeCloseTo(372);
    expect(at1824x2.gap).toBeCloseTo(44);
    expect(at1824x2.column).toBeCloseTo(824);
  });

  it('drops desktop chrome below the effective-width ratio', () => {
    expect(homeLayout117(1160, 2)).toEqual({
      content: 1120,
      column: 1120,
      aside: 0,
      gap: 0,
      desktop: false,
      stacked: false,
    });
    expect(homeLayout117(1824, 2).desktop).toBe(true);
    expect(homeLayout117(1823, 2).desktop).toBe(false);
  });

  it('clamps scale and defaults nonfinite inputs', () => {
    expect(homeLayout117(280, 0.5).stacked).toBe(true);

    const lowScale = homeLayout117(1160, 0.5);
    expect(lowScale.desktop).toBe(true);
    expect(lowScale.aside).toBeCloseTo(336);
    expect(lowScale.gap).toBeCloseTo(34.8);
    expect(lowScale.column).toBeCloseTo(749.2);

    const highScale = homeLayout117(1824, 3);
    expect(highScale.desktop).toBe(true);
    expect(highScale.gap).toBeCloseTo(44);
    expect(highScale.column).toBeCloseTo(824);

    expect(homeLayout117(Number.NaN, 2)).toEqual({
      content: 280,
      column: 280,
      aside: 0,
      gap: 0,
      desktop: false,
      stacked: true,
    });

    const badScale = homeLayout117(1160, Number.POSITIVE_INFINITY);
    expect(badScale.desktop).toBe(true);
    expect(badScale.column).toBeCloseTo(749.2);
  });
});

describe('saveLabel117', () => {
  it('maps every save state', () => {
    const cases = [
      ['unsaved', 'Sin guardar'],
      ['offline', 'Sin conexión'],
      ['backup', 'Revisar copia'],
      ['local', 'Guardado aquí'],
      ['synced', 'Todo guardado'],
    ] as const;

    for (const [save, label] of cases) {
      expect(saveLabel117(save)).toBe(label);
    }
  });
});

describe('todayLabel117', () => {
  it('uses singular only for one and sanitizes invalid counts', () => {
    expect(todayLabel117(1)).toBe('Hoy · 1 pedido');
    expect(todayLabel117(0)).toBe('Hoy · 0 pedidos');
    expect(todayLabel117(2)).toBe('Hoy · 2 pedidos');
    expect(todayLabel117(37)).toBe('Hoy · 37 pedidos');
    expect(todayLabel117(-1)).toBe('Hoy · 0 pedidos');
    expect(todayLabel117(1.5)).toBe('Hoy · 0 pedidos');
    expect(todayLabel117(Number.NaN)).toBe('Hoy · 0 pedidos');
    expect(todayLabel117(Number.POSITIVE_INFINITY)).toBe('Hoy · 0 pedidos');
  });
});

describe('safeHomePhoto117', () => {
  it('accepts canonical png, jpeg and webp base64 data URIs', () => {
    const valid = [
      'data:image/png;base64,AAAA',
      'data:image/jpeg;base64,AQ==',
      'data:image/webp;base64,AQI=',
      'data:image/png;base64,AB+/',
    ] as const;

    for (const uri of valid) {
      expect(safeHomePhoto117(uri)).toBe(uri);
    }
  });

  it('rejects missing, non-data, svg, whitespace and malformed payloads', () => {
    const invalid = [
      undefined,
      '',
      'data:image/png;base64,',
      'data:image/svg+xml;base64,AAAA',
      'data:image/gif;base64,AAAA',
      'data:image/PNG;base64,AAAA',
      'data:image/png;charset=utf-8;base64,AAAA',
      'data:image/png;base64,AAAA ',
      'data:image/png;base64, AA==',
      'data:image/png;base64,AA\n==',
      'data:image/png;base64,AA-A',
      'data:image/png;base64,AA_A',
      'data:image/png;base64,AAA',
      'data:image/png;base64,A===',
      'data:image/png;base64,AA=A',
      'data:image/png;base64,AAAA=',
      'file:///synthetic/photo.png',
      'https://example.invalid/photo.png',
      'blob:synthetic-photo',
    ] as const;

    for (const uri of invalid) {
      expect(safeHomePhoto117(uri)).toBeUndefined();
    }
  });

  it('enforces the 2,000,000 character ceiling', () => {
    const prefix = 'data:image/png;base64,';
    const maxValid = `${prefix}${'A'.repeat(1_999_976)}`;
    expect(maxValid.length).toBe(1_999_998);
    expect(safeHomePhoto117(maxValid)?.length).toBe(maxValid.length);

    const overLimit = `${prefix}${'A'.repeat(1_999_980)}`;
    expect(overLimit.length).toBe(2_000_002);
    expect(safeHomePhoto117(overLimit)).toBeUndefined();
  });
});
