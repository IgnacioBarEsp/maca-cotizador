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
    expect(response.headers.get('x-maca-pedidos-revision')).toBe('1');
    expect(response.headers.get('x-maca-pedidos-version')).toBe(VERSION);
    expect(response.headers.get('x-maca-pedidos-estado')).toBe('pausa');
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
      expect(response.headers.get('x-maca-pedidos-revision')).toBe('1');
      expect(response.headers.get('x-maca-pedidos-version')).toBeNull();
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
    expect(response.headers.get('x-maca-pedidos-revision')).toBeNull();
    expect(response.headers.get('x-maca-pedidos-version')).toBeNull();
    expect(response.headers.get('x-maca-pedidos-estado')).toBeNull();
  });
});

describe('#628 marcadores públicos de pedidos', () => {
  const pedidosEnv = ({ metadata, order, hold }: { metadata?: unknown; order?: string; hold?: string } = {}) => {
    const env = healthEnv(metadata);
    if (order !== undefined) (env as IsolatedEnv).ORDER_EXTENSIONS117_ENABLED = order;
    if (hold !== undefined) (env as IsolatedEnv).HOLD_MATERIAL_PRESENTATIONS117 = hold;
    return env;
  };

  it('valida CF_VERSION_METADATA como UUID exacto y emite revisión, estado y versión de pedidos', async () => {
    const env = healthEnv(undefined);
    env.CF_VERSION_METADATA = { id: VERSION };
    const response = await isolated.fetch(new Request('https://taller.test/api/v1/health?cb=1'), env);
    expect(response.headers.get('x-maca-pedidos-revision')).toBe('1');
    expect(response.headers.get('x-maca-pedidos-version')).toBe(VERSION);
    expect(response.headers.get('x-maca-presentaciones-version')).toBe(VERSION);
    expect(response.headers.get('x-maca-personas-version')).toBe(VERSION);
  });

  it('no inventa versión de pedidos con CF_VERSION_METADATA ausente o inválida', async () => {
    for (const metadata of [undefined, {}, { id: 'no-es-uuid' }, { id: `${VERSION}-extra` }, { id: 7 }]) {
      const env = healthEnv(undefined);
      if (metadata !== undefined) env.CF_VERSION_METADATA = metadata as { id?: unknown };
      const response = await isolated.fetch(new Request('https://taller.test/api/v1/health?cb=1'), env);
      expect(response.headers.get('x-maca-pedidos-revision')).toBe('1');
      expect(response.headers.get('x-maca-pedidos-version')).toBeNull();
    }
  });

  it('solo el literal exacto "true" de ORDER_EXTENSIONS117_ENABLED activa pedidos; el resto queda en pausa', async () => {
    for (const [order, expected] of [
      [undefined, 'pausa'],
      ['false', 'pausa'],
      ['1', 'pausa'],
      ['TRUE', 'pausa'],
      [' true ', 'pausa'],
      ['true', 'activo'],
    ] as const) {
      const response = await isolated.fetch(
        new Request('https://taller.test/api/v1/health?cb=1'),
        pedidosEnv({ metadata: { id: VERSION }, order }),
      );
      expect(response.headers.get('x-maca-pedidos-revision')).toBe('1');
      expect(response.headers.get('x-maca-pedidos-version')).toBe(VERSION);
      expect(response.headers.get('x-maca-pedidos-estado')).toBe(expected);
    }
  });

  it('mantiene Presentaciones activa y desacoplada del estado de pedidos', async () => {
    for (const order of [undefined, 'false', 'true']) {
      const response = await isolated.fetch(
        new Request('https://taller.test/api/v1/health?cb=1'),
        pedidosEnv({ metadata: { id: VERSION }, order }),
      );
      expect(response.headers.get('x-maca-presentaciones-revision')).toBe('1');
      expect(response.headers.get('x-maca-presentaciones-estado')).toBe('activo');
    }
  });
});

describe('#628 SHA de release del lector p6', () => {
  const RELEASE_SHA = '0123456789abcdef0123456789abcdef01234567';

  it('publica x-maca-release-sha exacta en /api/v1/health cuando el SHA completo es válido', async () => {
    const env = healthEnv({ id: VERSION });
    env.RELEASE_SHA = RELEASE_SHA;
    const response = await isolated.fetch(new Request('https://taller.test/api/v1/health?cb=1'), env);
    expect(response.headers.get('x-maca-release-sha')).toBe(RELEASE_SHA);
    expect(response.headers.get('x-maca-pedidos-version')).toBe(VERSION);
  });

  it('no inventa la cabecera con SHA ausente, incompleto, con mayúsculas, espacios o no hexadecimal', async () => {
    for (const bad of [
      undefined,
      '',
      RELEASE_SHA.slice(0, 39),
      `${RELEASE_SHA}0`,
      RELEASE_SHA.toUpperCase(),
      ` ${RELEASE_SHA}`,
      `${RELEASE_SHA} `,
      'g'.repeat(40),
    ]) {
      const env = healthEnv({ id: VERSION });
      if (bad !== undefined) env.RELEASE_SHA = bad;
      const response = await isolated.fetch(new Request('https://taller.test/api/v1/health?cb=1'), env);
      expect(response.headers.get('x-maca-release-sha')).toBeNull();
    }
  });

  it('no expone el SHA de release fuera del health', async () => {
    const env = healthEnv({ id: VERSION });
    env.RELEASE_SHA = RELEASE_SHA;
    const response = await isolated.fetch(new Request('https://taller.test/api/v1/account'), env);
    expect(response.headers.get('x-maca-release-sha')).toBeNull();
  });
});
