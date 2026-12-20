import { env as workerEnv } from 'cloudflare:test';
import { beforeAll, describe, expect, it } from 'vitest';
import isolated, { type IsolatedEnv } from '../src/isolated';

const VERSION = '12345678-1234-1234-1234-123456789abc';
const P7_WORKSHOP_ID = 'lab-a';
const P7_CUTOFF = '2026-12-20T12:00:00.000Z';

beforeAll(async () => {
  await workerEnv.DB.prepare(
    "INSERT OR REPLACE INTO meta(key,value) VALUES('workshop_id',?),('firebase_project_id',?)",
  )
    .bind(P7_WORKSHOP_ID, workerEnv.FIREBASE_PROJECT_ID)
    .run();
  await workerEnv.KV.put('workshop_id', P7_WORKSHOP_ID);
});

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

describe('#640 estado p7 del taller en isolated health', () => {
  const P7_ACTIVO = {
    QUOTE_DRAFT_DISCARD117_ENABLED: 'true',
    CLIENT_PROFILE_EXTENSIONS117_ENABLED: 'true',
    CLUB_REDEMPTION117_ENABLED: 'true',
    PAGE_EDITOR117_ENABLED: 'true',
    PUBLIC_PAGE_WORKSHOP: P7_WORKSHOP_ID,
    CLUB_HISTORICAL_CUTOFF117: P7_CUTOFF,
  } as const;

  const P7_PAUSA = {
    QUOTE_DRAFT_DISCARD117_ENABLED: 'false',
    CLIENT_PROFILE_EXTENSIONS117_ENABLED: 'false',
    CLUB_REDEMPTION117_ENABLED: 'false',
    PAGE_EDITOR117_ENABLED: 'false',
    PUBLIC_PAGE_WORKSHOP: '',
    CLUB_HISTORICAL_CUTOFF117: undefined,
  } as const;

  const p7Env = (overrides: Record<string, unknown> = {}) => {
    const env = {
      ...workerEnv,
      ...healthEnv({ id: VERSION }),
      WORKSHOP_ID: P7_WORKSHOP_ID,
      ORDER_EXTENSIONS117_ENABLED: 'true',
      ...P7_ACTIVO,
      ...overrides,
    } as unknown as IsolatedEnv;
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) delete (env as unknown as Record<string, unknown>)[key];
    }
    return env;
  };

  it('publica revisión 7, estado activo y corte Club solo cuando las cuatro escrituras, taller real y cutoff son exactos', async () => {
    const response = await isolated.fetch(
      new Request('https://taller.test/api/v1/health?cb=1'),
      p7Env({ CF_VERSION_METADATA: { id: VERSION, timestamp: '2026-12-19T00:00:00Z' } }),
    );
    expect(response.status).toBe(401);
    expect(response.headers.get('x-maca-taller-revision')).toBe('7');
    expect(response.headers.get('x-maca-taller-estado')).toBe('activo');
    expect(response.headers.get('x-maca-club-corte')).toBe(P7_CUTOFF);
    expect(response.headers.get('x-maca-pedidos-revision')).toBe('1');
    expect(response.headers.get('x-maca-pedidos-version')).toBe(VERSION);
    expect(response.headers.get('x-maca-pedidos-estado')).toBe('activo');
    expect(response.headers.get('x-maca-presentaciones-estado')).toBe('activo');
    expect(response.headers.get('x-maca-release-sha')).toBeNull();
  });

  it('sin variables p7 en env publica un único estado pausa consistente', async () => {
    const env = healthEnv({ id: VERSION });
    const response = await isolated.fetch(
      new Request('https://taller.test/api/v1/health?cb=1'),
      env,
    );
    expect(response.headers.get('x-maca-taller-revision')).toBe('7');
    expect(response.headers.get('x-maca-taller-estado')).toBe('pausa');
    expect(response.headers.get('x-maca-pedidos-estado')).toBe('pausa');
    expect(response.headers.get('x-maca-club-corte')).toBeNull();
  });

  it('solo publica pausa con las cuatro escrituras ausentes o false exacto y la página pública ausente o vacía', async () => {
    for (const [label, overrides] of [
      ['cuatro en false y página vacía', P7_PAUSA],
      ['cuatro ausentes y página ausente', {
        QUOTE_DRAFT_DISCARD117_ENABLED: undefined,
        CLIENT_PROFILE_EXTENSIONS117_ENABLED: undefined,
        CLUB_REDEMPTION117_ENABLED: undefined,
        PAGE_EDITOR117_ENABLED: undefined,
        PUBLIC_PAGE_WORKSHOP: undefined,
        CLUB_HISTORICAL_CUTOFF117: undefined,
      }],
    ] as const) {
      const response = await isolated.fetch(
        new Request('https://taller.test/api/v1/health?cb=1'),
        p7Env({ ...overrides }),
      );
      expect(response.headers.get('x-maca-taller-revision'), label).toBe('7');
      expect(response.headers.get('x-maca-taller-estado'), label).toBe('pausa');
    }

    const withPublicPage = await isolated.fetch(
      new Request('https://taller.test/api/v1/health?cb=1'),
      p7Env({ ...P7_PAUSA, PUBLIC_PAGE_WORKSHOP: P7_WORKSHOP_ID }),
    );
    expect(withPublicPage.headers.get('x-maca-taller-estado')).toBe('invalido');
  });

  it('cualquier configuración parcial, alias, ajena o sin cutoff válido deja el taller en invalido', async () => {
    for (const [label, overrides] of [
      ['falta una escritura', { PAGE_EDITOR117_ENABLED: undefined }],
      ['literal alias', { CLUB_REDEMPTION117_ENABLED: 'TRUE' }],
      ['escritura en false', { QUOTE_DRAFT_DISCARD117_ENABLED: 'false' }],
      ['falta página pública', { PUBLIC_PAGE_WORKSHOP: undefined }],
      ['página de otro taller', { PUBLIC_PAGE_WORKSHOP: 'otro-taller' }],
      ['taller inválido', { WORKSHOP_ID: 'Taller_Invalido' }],
      ['falta cutoff Club', { CLUB_HISTORICAL_CUTOFF117: undefined }],
      ['cutoff con zona no UTC', { CLUB_HISTORICAL_CUTOFF117: '2026-12-20T12:00:00+00:00' }],
      ['cutoff con fecha imposible', { CLUB_HISTORICAL_CUTOFF117: '2026-02-30T12:00:00.000Z' }],
    ] as const) {
      const env = p7Env();
      for (const [key, value] of Object.entries(overrides)) {
        if (value === undefined) delete (env as unknown as Record<string, unknown>)[key];
        else (env as unknown as Record<string, unknown>)[key] = value;
      }
      const response = await isolated.fetch(
        new Request('https://taller.test/api/v1/health?cb=1'),
        env,
      );
      expect(response.headers.get('x-maca-taller-revision'), label).toBe('7');
      expect(response.headers.get('x-maca-taller-estado'), label).toBe('invalido');
    }
  });

  it('en pausa sin cutoff configurado usa CF_VERSION_METADATA.timestamp oficial normalizado a ISO UTC', async () => {
    for (const [timestamp, expected] of [
      ['2026-12-20T09:00:00Z', '2026-12-20T09:00:00.000Z'],
      ['2026-12-20T04:00:00-05:00', '2026-12-20T09:00:00.000Z'],
    ] as const) {
      const env = p7Env({
        ...P7_PAUSA,
        CF_VERSION_METADATA: { id: VERSION, timestamp },
      });
      const response = await isolated.fetch(
        new Request('https://taller.test/api/v1/health?cb=1'),
        env,
      );
      expect(response.status).toBe(401);
      expect(response.headers.get('x-maca-taller-estado')).toBe('pausa');
      expect(response.headers.get('x-maca-club-corte')).toBe(expected);
    }

    const configured = await isolated.fetch(
      new Request('https://taller.test/api/v1/health?cb=1'),
      p7Env({
        ...P7_PAUSA,
        CLUB_HISTORICAL_CUTOFF117: P7_CUTOFF,
        CF_VERSION_METADATA: { id: VERSION, timestamp: '2026-12-19T00:00:00Z' },
      }),
    );
    expect(configured.headers.get('x-maca-taller-estado')).toBe('pausa');
    expect(configured.headers.get('x-maca-club-corte')).toBe(P7_CUTOFF);
  });

  it('no confía en la solicitud para inventar el estado p7 ni lo expone fuera de /api/v1/health', async () => {
    const missing = await isolated.fetch(
      new Request('https://taller.test/api/v1/health?cb=1&taller=activo&p7=activo&corte=2026-01-01T00:00:00.000Z', {
        headers: {
          'X-Maca-Taller-Estado': 'activo',
          'X-Maca-Taller-Revision': '7',
          'X-Maca-Club-Corte': '2026-01-01T00:00:00.000Z',
        },
      }),
      healthEnv({ id: VERSION }),
    );
    expect(missing.headers.get('x-maca-taller-revision')).toBe('7');
    expect(missing.headers.get('x-maca-taller-estado')).toBe('pausa');
    expect(missing.headers.get('x-maca-club-corte')).toBeNull();

    const account = await isolated.fetch(
      new Request('https://taller.test/api/v1/account', {
        headers: { 'X-Maca-Taller-Estado': 'activo', 'X-Maca-Club-Corte': '2026-01-01T00:00:00.000Z' },
      }),
      p7Env(),
    );
    expect(account.headers.get('x-maca-taller-revision')).toBeNull();
    expect(account.headers.get('x-maca-taller-estado')).toBeNull();
    expect(account.headers.get('x-maca-club-corte')).toBeNull();
  });
});
