// Pruebas de scripts/produccion.mjs con valores falsos: ninguna llama a Cloudflare.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';
import { keyThumbprint } from '../src/backup-format.ts';
import { REQUIRED, allowlistSql, backupAlert, checkPublicJwk, countFromJson, main, productionConfig } from './produccion.mjs';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = readFileSync(join(SERVER, 'wrangler.app.jsonc'), 'utf8');
const work = mkdtempSync(join(tmpdir(), 'produccion-maca-'));
after(() => rmSync(work, { recursive: true, force: true }));

let publicJwk;
let privateJwk;
let shortJwk;
before(async () => {
  const algorithm = { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
  const pair = await crypto.subtle.generateKey(algorithm, true, ['wrapKey', 'unwrapKey']);
  publicJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey));
  privateJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey));
  const small = await crypto.subtle.generateKey({ ...algorithm, modulusLength: 2048 }, true, ['wrapKey', 'unwrapKey']);
  shortJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', small.publicKey));
});

// Valores ficticios con la forma de los reales.
const fakeEnv = () => ({
  PROD_CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
  PROD_WORKER_NAME: 'worker-ficticio-produccion',
  PROD_D1_DATABASE_NAME: 'd1-ficticia-produccion',
  PROD_D1_DATABASE_ID: '00000000-0000-4000-8000-000000000001',
  PROD_KV_NAMESPACE_ID: 'b'.repeat(32),
  PROD_FIREBASE_PROJECT_ID: 'firebase-ficticio-produccion',
  PROD_BACKUP_PUBLIC_JWK: publicJwk,
  PROD_EXPO_PUBLIC_API_URL: 'https://produccion.ficticio.example',
});

async function problems(env) {
  try {
    await productionConfig(BASE, env);
  } catch (error) {
    assert.match(error.message, /^configuracion_invalida:/);
    return error.message;
  }
  assert.fail('se esperaba configuracion_invalida');
}

describe('configuración de producción', () => {
  it('arma la copia de despliegue con la llave pública en vars y conserva cron, workflow y límite', async () => {
    const { config, thumbprint } = await productionConfig(BASE, fakeEnv());
    assert.equal(config.name, 'worker-ficticio-produccion');
    assert.equal(config.account_id, 'a'.repeat(32));
    assert.equal(config.workers_dev, true);
    assert.equal(config.d1_databases[0].database_id, '00000000-0000-4000-8000-000000000001');
    assert.equal(config.d1_databases[0].migrations_dir, 'migrations');
    assert.equal(config.kv_namespaces[0].id, 'b'.repeat(32));
    assert.equal(config.vars.FIREBASE_PROJECT_ID, 'firebase-ficticio-produccion');
    assert.equal(config.vars.BACKUP_PUBLIC_JWK, publicJwk);
    assert.equal(JSON.parse(config.vars.BACKUP_PUBLIC_JWK).d, undefined);
    assert.deepEqual(config.triggers.crons, ['0 9 * * *']);
    assert.equal(config.workflows[0].name, 'maca-respaldo');
    assert.equal(config.ratelimits[0].name, 'RATE_LIMITER');
    assert.equal(thumbprint, await keyThumbprint(publicJwk));
  });

  for (const name of REQUIRED) {
    it(`termina en error si falta ${name}`, async () => {
      const env = { ...fakeEnv(), [name]: '   ' };
      assert.match(await problems(env), new RegExp(`falta ${name}`));
    });
  }

  it('termina en error con la llave privada completa y no repite ningún valor', async () => {
    const message = await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: privateJwk });
    assert.match(message, /trae la parte privada \(d,p,q,dp,dq,qi\)/);
    assert.ok(!message.includes(JSON.parse(privateJwk).d));
    assert.ok(!message.includes(JSON.parse(privateJwk).n));
  });

  it('termina en error si la llave pública trae solo el campo d', async () => {
    const withD = JSON.stringify({ ...JSON.parse(publicJwk), d: 'ficticio' });
    assert.match(await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: withD }), /parte privada \(d\)/);
  });

  it('termina en error si la llave no es JSON, no es RSA o es corta', async () => {
    assert.match(await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: 'no-es-json' }), /no es JSON/);
    const ec = JSON.stringify({ kty: 'EC', crv: 'P-256', x: 'x', y: 'y' });
    assert.match(await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: ec }), /el Worker no la acepta/);
    assert.match(await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: shortJwk }), /el Worker no la acepta/);
    assert.match(await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: '[]' }), /no es un objeto JWK/);
  });

  it('rechaza IDs con otra forma, valores de ejemplo y un origen que no es HTTPS', async () => {
    const message = await problems({
      ...fakeEnv(),
      PROD_CLOUDFLARE_ACCOUNT_ID: 'cuenta-ficticia',
      PROD_D1_DATABASE_ID: 'local-only',
      PROD_KV_NAMESPACE_ID: 'local-only',
      PROD_FIREBASE_PROJECT_ID: 'maca-producto-ficticio',
      PROD_EXPO_PUBLIC_API_URL: 'http://produccion.ficticio.example',
    });
    assert.match(message, /PROD_CLOUDFLARE_ACCOUNT_ID no parece/);
    assert.match(message, /PROD_D1_DATABASE_ID no parece/);
    assert.match(message, /PROD_KV_NAMESPACE_ID no parece/);
    assert.match(message, /PROD_FIREBASE_PROJECT_ID tiene el valor de ejemplo/);
    assert.match(message, /PROD_EXPO_PUBLIC_API_URL debe ser un origen HTTPS/);
    assert.ok(!message.includes('cuenta-ficticia'));
    assert.match(await problems({ ...fakeEnv(), PROD_EXPO_PUBLIC_API_URL: 'https://produccion.ficticio.example/api' }), /origen HTTPS sin ruta/);
  });

  it('rechaza el mismo origen que QA', async () => {
    const env = { ...fakeEnv(), QA_EXPO_PUBLIC_API_URL: 'https://produccion.ficticio.example/' };
    assert.match(await problems(env), /mismo origen que QA/);
  });

  it('checkPublicJwk devuelve la huella de una llave pública válida', async () => {
    assert.equal(await checkPublicJwk(publicJwk), await keyThumbprint(publicJwk));
  });

  it('configurar escribe el archivo solo para su dueño e imprime la huella, no la llave', async () => {
    const output = join(work, 'wrangler.deploy.jsonc');
    const lines = [];
    const code = await main(['configurar', '--salida', output], { env: fakeEnv(), print: (line) => lines.push(line) });
    assert.equal(code, 0);
    assert.equal(JSON.parse(readFileSync(output, 'utf8')).vars.BACKUP_PUBLIC_JWK, publicJwk);
    if (process.platform !== 'win32') assert.equal(statSync(output).mode & 0o777, 0o600);
    assert.match(lines.join('\n'), /Huella de la llave pública de respaldo: [A-Za-z0-9_-]{43}/);
    assert.ok(!lines.join('\n').includes(JSON.parse(publicJwk).n));
  });

  it('configurar no escribe nada si falta la llave', async () => {
    const output = join(work, 'no-debe-existir.jsonc');
    await assert.rejects(main(['configurar', '--salida', output], { env: { ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: '' } }), /falta PROD_BACKUP_PUBLIC_JWK/);
    assert.throws(() => statSync(output));
  });
});

describe('aviso de respaldo', () => {
  const now = new Date('2026-12-11T15:00:00Z');
  const status = (value) => JSON.stringify(value);

  it('ok reciente no avisa', () => {
    assert.deepEqual(backupAlert(status({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z', filas: 3 }), now), {
      alerta: false,
      mensaje: 'ok: copia 2026-12-11 de hace 5 h',
    });
  });

  it('avisa si la última copia buena tiene más de 48 horas y no muestra filas', () => {
    const result = backupAlert(status({ estado: 'ok', id: '2026-12-09', en: '2026-12-09T09:05:00Z', filas: 99 }), now);
    assert.equal(result.alerta, true);
    assert.match(result.mensaje, /hace 53 h, más de 48 h/);
    assert.ok(!result.mensaje.includes('99'));
  });

  it('respeta otro límite de horas', () => {
    assert.equal(backupAlert(status({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z' }), now, 4).alerta, true);
  });

  it('avisa con sin_llave, error, vacío, desconocido, sin fecha o texto roto', () => {
    assert.match(backupAlert(status({ estado: 'sin_llave', en: '2026-12-11T09:00:00Z' }), now).mensaje, /^sin_llave/);
    assert.match(backupAlert(status({ estado: 'error', id: '2026-12-11', en: '2026-12-11T09:00:00Z' }), now).mensaje, /^error/);
    for (const text of ['', '   ', 'no-json', status({ estado: 'raro' }), status({ estado: 'ok', id: 'x' })]) {
      assert.equal(backupAlert(text, now).alerta, true, text);
    }
  });

  it('estado-respaldo sale con 1 si Wrangler no encuentra la llave y con 0 si está bien', async () => {
    const lines = [];
    const missing = await main(['estado-respaldo', '--config', 'ficticio.jsonc'], {
      print: (line) => lines.push(line),
      now,
      run: () => {
        throw new Error('no existe');
      },
    });
    assert.equal(missing, 1);
    assert.match(lines[0], /^ALERTA respaldo: respaldo\/estado está vacío/);
    let args;
    const good = await main(['estado-respaldo', '--config', 'ficticio.jsonc', '--max-horas', '30'], {
      print: () => {},
      now,
      run: (received) => {
        args = received;
        return status({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z' });
      },
    });
    assert.equal(good, 0);
    assert.deepEqual(args, ['kv', 'key', 'get', 'respaldo/estado', '--binding', 'KV', '--remote', '--text', '--config', 'ficticio.jsonc']);
    await assert.rejects(main(['estado-respaldo', '--config', 'x', '--max-horas', '0'], { run: () => '' }), /max_horas_invalido/);
  });
});

describe('alta de cuentas autorizadas', () => {
  const uid = 'AbCdEfGhIjKlMnOpQrStUvWx1234';

  it('arma un INSERT que no duplica y una comprobación', () => {
    assert.deepEqual(allowlistSql(uid), {
      insert: `INSERT INTO allowlist (uid) VALUES ('${uid}') ON CONFLICT (uid) DO NOTHING`,
      check: `SELECT COUNT(*) AS n FROM allowlist WHERE uid = '${uid}'`,
    });
  });

  it('rechaza uids con comillas, espacios, vacíos o largos', () => {
    for (const bad of ["x'); DROP TABLE allowlist;--", 'con espacio', '', undefined, 'a'.repeat(129), "o'ficticia"]) {
      assert.throws(() => allowlistSql(bad), /uid_invalido/, String(bad));
    }
  });

  it('sin --ejecutar solo imprime el comando remoto', async () => {
    const lines = [];
    const code = await main(['alta-cuenta', '--config', 'wrangler.deploy.jsonc', '--uid', uid], {
      print: (line) => lines.push(line),
      run: () => assert.fail('no debe llamar a Wrangler'),
    });
    assert.equal(code, 0);
    assert.match(lines[1], /d1 execute DB --remote --config wrangler\.deploy\.jsonc --command "INSERT INTO allowlist/);
  });

  it('con --ejecutar si inserta y comprueba; falla si no quedó la fila', async () => {
    const calls = [];
    const ok = await main(['alta-cuenta', '--config', 'c.jsonc', '--uid', uid, '--ejecutar', 'si'], {
      print: () => {},
      run: (args) => {
        calls.push(args);
        return args.includes('--json') ? '[{"results":[{"n":1}],"success":true}]' : '';
      },
    });
    assert.equal(ok, 0);
    assert.deepEqual(calls[0].slice(0, 4), ['d1', 'execute', 'DB', '--remote']);
    assert.ok(calls[0].includes('--yes'));
    const missing = await main(['alta-cuenta', '--config', 'c.jsonc', '--uid', uid, '--ejecutar', 'si'], {
      print: () => {},
      run: (args) => (args.includes('--json') ? '[{"results":[{"n":0}]}]' : ''),
    });
    assert.equal(missing, 1);
    assert.throws(() => countFromJson('[{"results":[]}]'), /salida_inesperada/);
  });

  // Prueba local de punta a punta: Wrangler contra una D1 local en una carpeta temporal, sin red ni cuenta.
  it('agrega la cuenta a una D1 local y no la duplica al repetir', { timeout: 120_000 }, async () => {
    const persist = join(work, 'd1-local');
    const wrangler = join(SERVER, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
    const migrate = spawnSync(process.execPath, [wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', persist, '--config', 'wrangler.jsonc'], {
      cwd: SERVER,
      encoding: 'utf8',
      env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' },
    });
    assert.equal(migrate.status, 0, migrate.stderr);
    const args = ['alta-cuenta', '--config', 'wrangler.jsonc', '--uid', uid, '--ejecutar', 'si', '--local', 'si', '--persistir-en', persist];
    const lines = [];
    assert.equal(await main(args, { print: (line) => lines.push(line) }), 0);
    assert.equal(await main(args, { print: (line) => lines.push(line) }), 0);
    assert.deepEqual(lines, Array(2).fill('PASS alta: la cuenta está en el allowlist (1 fila).'));
  });
});
