import { describe, expect, it } from 'vitest';
import isolated, { type IsolatedEnv } from '../src/isolated';

const VERSION = '12345678-1234-1234-1234-123456789abc';

function healthEnv(metadata: unknown): IsolatedEnv {
  return {
    WORKSHOP_ID: 'taller-ficticio',
    DIAGNOSTICS: '1',
    MACA_VERSION_METADATA: metadata,
  } as unknown as IsolatedEnv;
}

describe('#615 marcadores públicos de compatibilidad', () => {
  it('publica revisión, versión exacta y estado activo de presentaciones junto a Personas en /api/v1/health', async () => {
    const response = await isolated.fetch(
      new Request('https://taller.test/api/v1/health?cb=1'),
      healthEnv({ id: VERSION }),
    );
    expect(response.headers.get('x-maca-personas-revision')).toBe('1');
    expect(response.headers.get('x-maca-personas-version')).toBe(VERSION);
    expect(response.headers.get('x-maca-presentaciones-revision')).toBe('1');
    expect(response.headers.get('x-maca-presentaciones-version')).toBe(VERSION);
    expect(response.headers.get('x-maca-presentaciones-estado')).toBe('activo');
  });

  it('deriva el estado pausa del marcador exacto de presentationWriterHeld', async () => {
    for (const [hold, expected] of [
      [undefined, 'activo'],
      ['false', 'activo'],
      ['1', 'activo'],
      ['true', 'pausa'],
    ] as const) {
      const env = healthEnv({ id: VERSION });
      if (hold !== undefined) (env as IsolatedEnv & { HOLD_MATERIAL_PRESENTATIONS117?: string }).HOLD_MATERIAL_PRESENTATIONS117 = hold;
      const response = await isolated.fetch(
        new Request('https://taller.test/api/v1/health?cb=1'),
        env,
      );
      expect(response.headers.get('x-maca-presentaciones-revision')).toBe('1');
      expect(response.headers.get('x-maca-presentaciones-version')).toBe(VERSION);
      expect(response.headers.get('x-maca-presentaciones-estado')).toBe(expected);
    }
  });

  it('mantiene la revisión pero no inventa versión sin metadata UUID exacta', async () => {
    for (const metadata of [undefined, {}, { id: 'no-es-uuid' }, { id: `${VERSION}-extra` }]) {
      const response = await isolated.fetch(
        new Request('https://taller.test/api/v1/health?cb=1'),
        healthEnv(metadata),
      );
      expect(response.headers.get('x-maca-presentaciones-revision')).toBe('1');
      expect(response.headers.get('x-maca-presentaciones-version')).toBeNull();
      expect(response.headers.get('x-maca-personas-version')).toBeNull();
    }
  });

  it('no añade los marcadores fuera del health de compatibilidad', async () => {
    const response = await isolated.fetch(
      new Request('https://taller.test/api/v1/account'),
      healthEnv({ id: VERSION }),
    );
    expect(response.headers.get('x-maca-presentaciones-revision')).toBeNull();
    expect(response.headers.get('x-maca-presentaciones-version')).toBeNull();
    expect(response.headers.get('x-maca-presentaciones-estado')).toBeNull();
  });
});
