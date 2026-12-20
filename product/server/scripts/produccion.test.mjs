// Pruebas de scripts/produccion.mjs con valores falsos: ninguna llama a Cloudflare.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';
import { keyThumbprint } from '../src/backup-format.ts';
import {
  QA_HASHES,
  REQUIRED,
  activeVersion,
  allowlistSql,
  backupAlert,
  checkPublicJwk,
  countFromJson,
  deployedVersion,
  kvRead,
  main,
  migrationReview,
  options,
  pendingMigrations,
  previousVersion,
  productionConfig,
} from './produccion.mjs';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = readFileSync(join(SERVER, 'wrangler.app.jsonc'), 'utf8');
const work = mkdtempSync(join(tmpdir(), 'produccion-maca-'));
after(() => rmSync(work, { recursive: true, force: true }));
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const silent = () => {};

let publicJwk;
let canonicalJwk;
let privateJwk;
let shortJwk;
before(async () => {
  const algorithm = { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
  const pair = await crypto.subtle.generateKey(algorithm, true, ['wrapKey', 'unwrapKey']);
  // Como la exporta WebCrypto: kty, n, e, alg, ext y key_ops.
  publicJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey));
  const { n, e } = JSON.parse(publicJwk);
  canonicalJwk = JSON.stringify({ kty: 'RSA', n, e, alg: 'RSA-OAEP-256' });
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
  PROD_EXPO_PUBLIC_API_URL: 'https://worker-ficticio-produccion.subdominio-ficticio.workers.dev',
  PROD_WORKSHOP_ID: 'taller-ficticio-produccion',
  // Huellas de valores de QA ficticios y distintos; productionConfig las exige.
  ...Object.fromEntries(Object.values(QA_HASHES).map((hash) => [hash, createHash('sha256').update(`qa-ficticio-${hash}`).digest('hex')])),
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

const capture = () => {
  const lines = [];
  return { lines, print: (line) => lines.push(line), text: () => lines.join('\n') };
};

describe('llave pública de respaldo', () => {
  it('reconstruye la llave solo con kty, n y e y da la misma huella', async () => {
    const { publicJwk: clean, thumbprint } = await checkPublicJwk(publicJwk);
    assert.equal(clean, canonicalJwk);
    assert.equal(thumbprint, await keyThumbprint(publicJwk));
  });

  it('nombra las partes privadas sin mostrar su valor', async () => {
    await assert.rejects(checkPublicJwk(privateJwk), (error) => {
      assert.equal(error.message, 'llave_privada:d,p,q,dp,dq,qi');
      assert.ok(!error.message.includes(JSON.parse(privateJwk).d));
      return true;
    });
  });

  it('rechaza d anidado, D mayúscula, «d » con espacio y cualquier campo desconocido', async () => {
    const base = JSON.parse(publicJwk);
    for (const extra of [{ otro: { d: 'ficticio' } }, { D: 'ficticio' }, { 'd ': 'ficticio' }, { x5c: ['ficticio'] }]) {
      await assert.rejects(checkPublicJwk(JSON.stringify({ ...base, ...extra })), /^Error: llave_invalida:trae 1 campo\(s\)/, JSON.stringify(Object.keys(extra)));
    }
  });

  it('exige base64url sin relleno en n y e', async () => {
    const base = JSON.parse(publicJwk);
    for (const changed of [{ n: `${base.n}=` }, { e: 'AQAB=' }, { n: `+${base.n}` }, { e: 1 }]) {
      await assert.rejects(checkPublicJwk(JSON.stringify({ ...base, ...changed })), /base64url sin relleno/);
    }
  });

  it('rechaza algo que no es JSON, un arreglo, EC, otro alg, otro uso y una llave corta', async () => {
    const base = JSON.parse(publicJwk);
    await assert.rejects(checkPublicJwk('no-es-json'), /no es JSON/);
    await assert.rejects(checkPublicJwk('[]'), /no es un objeto JWK/);
    await assert.rejects(checkPublicJwk(JSON.stringify({ kty: 'EC', n: 'x', e: 'y' })), /kty no es RSA/);
    await assert.rejects(checkPublicJwk(JSON.stringify({ ...base, alg: 'RSA1_5' })), /alg debe ser/);
    await assert.rejects(checkPublicJwk(JSON.stringify({ ...base, use: 'sig' })), /use debe ser enc/);
    await assert.rejects(checkPublicJwk(JSON.stringify({ ...base, key_ops: ['unwrapKey'] })), /key_ops/);
    await assert.rejects(checkPublicJwk(shortJwk), /el Worker no la acepta/);
  });

  it('verificar-llave imprime la huella y la línea limpia para pegar', async () => {
    const file = join(work, 'publica.jwk');
    writeFileSync(file, publicJwk);
    const out = capture();
    assert.equal(await main(['verificar-llave', '--archivo', file], { print: out.print }), 0);
    assert.match(out.lines[0], /^PASS llave pública\. Huella: [A-Za-z0-9_-]{43}$/);
    assert.equal(out.lines.at(-1), canonicalJwk);
  });

  it('verificar-llave falla con la llave privada y no imprime nada de ella', async () => {
    const file = join(work, 'privada.jwk');
    writeFileSync(file, privateJwk);
    const out = capture();
    await assert.rejects(main(['verificar-llave', '--archivo', file], { print: out.print }), /^Error: llave_privada:d,p,q,dp,dq,qi$/);
    assert.deepEqual(out.lines, []);
    await assert.rejects(main(['verificar-llave', '--archivo', join(work, 'no-existe.jwk')]), /no_se_pudo_leer_el_archivo/);
  });
});

describe('configuración de producción', () => {
  it('arma la copia con la llave limpia en vars y conserva cron, workflow y límite', async () => {
    const { config, thumbprint } = await productionConfig(BASE, fakeEnv());
    assert.equal(config.name, 'worker-ficticio-produccion');
    assert.equal(config.account_id, 'a'.repeat(32));
    assert.equal(config.workers_dev, true);
    assert.equal(config.d1_databases[0].database_name, 'd1-ficticia-produccion');
    assert.equal(config.d1_databases[0].database_id, '00000000-0000-4000-8000-000000000001');
    assert.equal(config.d1_databases[0].migrations_dir, 'migrations');
    assert.equal(config.kv_namespaces[0].id, 'b'.repeat(32));
    assert.equal(config.vars.FIREBASE_PROJECT_ID, 'firebase-ficticio-produccion');
    assert.equal(config.main, 'src/isolated.ts');
    assert.equal(config.vars.WORKSHOP_ID, 'taller-ficticio-produccion');
    assert.equal(config.vars.BACKUP_PUBLIC_JWK, canonicalJwk);
    assert.deepEqual(config.triggers.crons, ['0 9 * * *']);
    assert.equal(config.workflows[0].name, 'maca-respaldo');
    assert.equal(config.ratelimits[0].name, 'RATE_LIMITER');
    assert.equal(thumbprint, await keyThumbprint(publicJwk));
  });

  for (const name of REQUIRED) {
    it(`termina en error si falta ${name}`, async () => {
      assert.match(await problems({ ...fakeEnv(), [name]: '   ' }), new RegExp(`falta ${name}`));
    });
  }

  it('exige un ID de taller válido y distinto del de ejemplo, sin repetir el valor (A1)', async () => {
    for (const bad of ['Taller Mal', '-taller', 'a'.repeat(65)]) {
      const message = await problems({ ...fakeEnv(), PROD_WORKSHOP_ID: bad });
      assert.match(message, /PROD_WORKSHOP_ID no es un ID de taller válido/, bad);
      assert.ok(!message.includes(bad), bad);
    }
    assert.match(await problems({ ...fakeEnv(), PROD_WORKSHOP_ID: 'taller-ficticio' }), /PROD_WORKSHOP_ID tiene el valor de ejemplo/);
  });
  it('permite el ID real reservado de Firebase solo con la opción explícita y mantiene estricto el resto', async () => {
    const env = { ...fakeEnv(), PROD_FIREBASE_PROJECT_ID: 'maca-producto-ficticio' };
    const { config } = await productionConfig(BASE, env, { compareWithQa: false, allowReservedFirebaseProjectId: true });
    assert.equal(config.vars.FIREBASE_PROJECT_ID, 'maca-producto-ficticio');
    await assert.rejects(main(['revisar-configuracion'], { env, print: silent }), /PROD_FIREBASE_PROJECT_ID tiene el valor de ejemplo/);
    await main(['revisar-configuracion-taller'], { env, print: silent });
    await assert.rejects(
      main(['revisar-configuracion-taller'], { env: { ...fakeEnv(), PROD_WORKSHOP_ID: 'taller-ficticio' }, print: silent }),
      /PROD_WORKSHOP_ID tiene el valor de ejemplo/,
    );
  });

  it('se niega a armar la copia si wrangler.app.jsonc no usa la entrada aislada (A1)', async () => {
    const historic = BASE.replace('"main": "src/isolated.ts"', '"main": "src/index.ts"');
    assert.notEqual(historic, BASE);
    await assert.rejects(productionConfig(historic, fakeEnv()), /no usa la entrada aislada src\/isolated\.ts/);
  });

  it('configurar sin PROD_WORKSHOP_ID falla y no escribe la copia (A1)', async () => {
    const output = join(work, 'sin-taller.jsonc');
    await assert.rejects(main(['configurar', '--salida', output], { env: { ...fakeEnv(), PROD_WORKSHOP_ID: '' }, print: silent }), /falta PROD_WORKSHOP_ID/);
    assert.throws(() => statSync(output), /ENOENT/);
  });

  it('termina en error con la llave privada o con solo d, y no repite ningún valor', async () => {
    const message = await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: privateJwk });
    assert.match(message, /trae la parte privada \(d,p,q,dp,dq,qi\)/);
    assert.ok(!message.includes(JSON.parse(privateJwk).d));
    assert.ok(!message.includes(JSON.parse(privateJwk).n));
    const withD = JSON.stringify({ ...JSON.parse(publicJwk), d: 'ficticio' });
    assert.match(await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: withD }), /parte privada \(d\)/);
    const nested = JSON.stringify({ ...JSON.parse(publicJwk), otro: { d: 'ficticio' } });
    assert.match(await problems({ ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: nested }), /no es válida: trae 1 campo/);
  });

  it('rechaza IDs con otra forma, valores de ejemplo y un origen que no es HTTPS', async () => {
    const message = await problems({
      ...fakeEnv(),
      PROD_CLOUDFLARE_ACCOUNT_ID: 'cuenta-ficticia',
      PROD_D1_DATABASE_ID: 'local-only',
      PROD_KV_NAMESPACE_ID: 'local-only',
      PROD_FIREBASE_PROJECT_ID: 'maca-producto-ficticio',
      PROD_EXPO_PUBLIC_API_URL: 'http://worker-ficticio-produccion.subdominio-ficticio.workers.dev',
    });
    assert.match(message, /PROD_CLOUDFLARE_ACCOUNT_ID no parece/);
    assert.match(message, /PROD_D1_DATABASE_ID no parece/);
    assert.match(message, /PROD_KV_NAMESPACE_ID no parece/);
    assert.match(message, /PROD_FIREBASE_PROJECT_ID tiene el valor de ejemplo/);
    assert.match(message, /PROD_EXPO_PUBLIC_API_URL debe ser un origen HTTPS/);
    assert.ok(!message.includes('cuenta-ficticia'));
    const path = await problems({ ...fakeEnv(), PROD_EXPO_PUBLIC_API_URL: `${fakeEnv().PROD_EXPO_PUBLIC_API_URL}/api` });
    assert.match(path, /origen HTTPS sin ruta/);
  });

  it('exige que el origen sea el workers.dev del mismo Worker', async () => {
    for (const url of ['https://produccion.ficticio.example', 'https://otro-worker.subdominio-ficticio.workers.dev', 'https://worker-ficticio-produccion.workers.dev']) {
      assert.match(await problems({ ...fakeEnv(), PROD_EXPO_PUBLIC_API_URL: url }), /no es el workers\.dev de PROD_WORKER_NAME/, url);
    }
    assert.match(await problems({ ...fakeEnv(), PROD_WORKER_NAME: 'Worker_Mal' }), /no es un nombre de Worker válido/);
  });

  it('rechaza cuenta, Worker, D1, KV u origen iguales a QA, comparando solo huellas SHA-256', async () => {
    const env = fakeEnv();
    const qa = {};
    for (const [name, hash] of Object.entries(QA_HASHES)) qa[hash] = sha256(name === 'PROD_EXPO_PUBLIC_API_URL' ? env[name] : env[name].toLowerCase());
    const message = await problems({ ...env, ...qa, PROD_EXPO_PUBLIC_API_URL: `${env.PROD_EXPO_PUBLIC_API_URL}/` });
    for (const name of Object.keys(QA_HASHES)) assert.match(message, new RegExp(`${name} es el mismo valor que QA`));
    const different = Object.fromEntries(Object.values(QA_HASHES).map((hash) => [hash, sha256('otro-valor-de-qa')]));
    await productionConfig(BASE, { ...env, ...different });
  });

  it('configurar escribe el archivo solo para su dueño e imprime la huella, no la llave', async () => {
    const output = join(work, 'wrangler.deploy.jsonc');
    const out = capture();
    assert.equal(await main(['configurar', '--salida', output], { env: fakeEnv(), print: out.print }), 0);
    assert.equal(JSON.parse(readFileSync(output, 'utf8')).vars.BACKUP_PUBLIC_JWK, canonicalJwk);
    if (process.platform !== 'win32') assert.equal(statSync(output).mode & 0o777, 0o600);
    assert.match(out.text(), /Huella de la llave pública de respaldo: [A-Za-z0-9_-]{43}/);
    assert.ok(!out.text().includes(JSON.parse(publicJwk).n));
  });

  it('configurar no escribe nada si falta la llave', async () => {
    const output = join(work, 'no-debe-existir.jsonc');
    await assert.rejects(main(['configurar', '--salida', output], { env: { ...fakeEnv(), PROD_BACKUP_PUBLIC_JWK: '' } }), /falta PROD_BACKUP_PUBLIC_JWK/);
    assert.throws(() => statSync(output));
  });
});

describe('opciones', () => {
  it('rechaza opciones desconocidas, repetidas, sin valor y comandos desconocidos', async () => {
    assert.throws(() => options(['--config', 'x', '--otra', 'y'], ['config']), /opcion_desconocida:--otra/);
    assert.throws(() => options(['--config', 'x', '--config', 'y'], ['config']), /opcion_repetida/);
    assert.throws(() => options(['--config'], ['config']), /opcion_invalida/);
    await assert.rejects(main(['alta-cuenta', '--config', 'c', '--uid', 'u', '--remoto', 'si']), /opcion_desconocida:--remoto/);
    await assert.rejects(main(['borrar-todo']), /comando_desconocido/);
    await assert.rejects(main(['toString']), /comando_desconocido/);
  });
});

describe('versión anterior y primer despliegue', () => {
  const id1 = '11111111-1111-4111-8111-111111111111';
  const id2 = '22222222-2222-4222-8222-222222222222';
  const list = (...deployments) => JSON.stringify(deployments);
  const deployment = (created, ...versions) => ({ created_on: created, versions: versions.map(([version_id, percentage]) => ({ version_id, percentage })) });

  it('devuelve la única versión al 100 % del despliegue más reciente', () => {
    const stdout = list(deployment('2026-12-01T00:00:00Z', [id2, 100]), deployment('2026-12-10T00:00:00Z', [id1, 100]));
    assert.deepEqual(previousVersion({ status: 0, stdout }), { ok: true, linea: `anterior=${id1}` });
  });

  it('se detiene con dos versiones al 50/50, una lista vacía o JSON roto', () => {
    for (const stdout of [list(deployment('2026-12-10T00:00:00Z', [id1, 50], [id2, 50])), '[]', 'no-json', list(deployment('2026-12-10T00:00:00Z', ['no-es-uuid', 100]))]) {
      assert.equal(previousVersion({ status: 0, stdout }).ok, false, stdout);
    }
  });

  it('solo el error 10007 de Worker inexistente permite el primer despliegue', () => {
    assert.deepEqual(previousVersion({ status: 1, stderr: 'X [ERROR] A request to the Cloudflare API failed.\n  This Worker does not exist on your account. [code: 10007]' }), { ok: true, linea: 'nuevo' });
    for (const stderr of ['Authentication error [code: 10000]', 'fetch failed', '', 'code: 10007 sin corchetes']) {
      assert.equal(previousVersion({ status: 1, stderr }).ok, false, stderr);
    }
  });

  it('version-anterior imprime la línea o FAIL y sale con 1', async () => {
    const out = capture();
    const run = () => ({ status: 1, stdout: '', stderr: 'Authentication error [code: 10000]' });
    assert.equal(await main(['version-anterior', '--config', 'c.jsonc'], { print: out.print, run }), 1);
    assert.match(out.lines[0], /^FAIL no se pudo leer la versión activa/);
    let args;
    const ok = await main(['version-anterior', '--config', 'c.jsonc'], {
      print: silent,
      run: (received) => {
        args = received;
        return { status: 0, stdout: list(deployment('2026-12-10T00:00:00Z', [id1, 100])) };
      },
    });
    assert.equal(ok, 0);
    assert.deepEqual(args, ['deployments', 'list', '--json', '--config', 'c.jsonc']);
  });

  it('confirmar-version exige que la versión publicada sea la única activa', async () => {
    const log = join(work, 'deploy.log');
    writeFileSync(log, `Uploaded worker\nDeployed worker triggers\nCurrent Version ID: ${id1}\n`);
    assert.equal(deployedVersion(readFileSync(log, 'utf8')), id1);
    const active = (id) => () => ({ status: 0, stdout: list(deployment('2026-12-10T00:00:00Z', [id, 100])) });
    assert.equal(await main(['confirmar-version', '--config', 'c', '--registro', log], { print: silent, run: active(id1) }), 0);
    assert.equal(await main(['confirmar-version', '--config', 'c', '--registro', log], { print: silent, run: active(id2) }), 1);
    writeFileSync(log, 'sin versión');
    assert.equal(await main(['confirmar-version', '--config', 'c', '--registro', log], { print: silent, run: active(id1) }), 1);
    assert.equal(activeVersion(list(deployment('2026-12-10T00:00:00Z', [id1, 90], [id2, 10]))), null);
  });
});

describe('compuerta de migraciones', () => {
  it('detecta DELETE, UPDATE, DROP VIEW, DROP/**/TABLE, REPLACE, RENAME y ALTER ... DROP', () => {
    const cases = {
      'DELETE FROM records;': 'DELETE',
      'UPDATE records SET total = 0;': 'UPDATE',
      'update or ignore "records" set total = 0;': 'UPDATE',
      'DROP VIEW resumen;': 'DROP',
      'DROP/**/TABLE records;': 'DROP',
      'DROP\nINDEX idx;': 'DROP',
      'DROP TRIGGER t;': 'DROP',
      'INSERT OR REPLACE INTO records VALUES (1);': 'REPLACE',
      'REPLACE INTO records VALUES (1);': 'REPLACE',
      'ALTER TABLE records RENAME TO viejos;': 'ALTER TABLE con DROP o RENAME',
      'ALTER TABLE records DROP COLUMN total;': 'DROP',
    };
    for (const [sql, reason] of Object.entries(cases)) {
      const review = migrationReview(sql);
      assert.ok(review.reasons.includes(reason), `${sql} -> ${review.reasons}`);
      assert.equal(review.approved, false);
    }
  });

  it('ignora las palabras dentro de comentarios y de textos', () => {
    for (const sql of [
      '-- UPDATE records SET total = 0\nCREATE TABLE x (id TEXT);',
      '/* DELETE FROM records */ CREATE INDEX i ON x (id);',
      "INSERT INTO notas VALUES ('DROP TABLE records; it''s texto');",
      'INSERT INTO x (id) VALUES (1) ON CONFLICT (id) DO NOTHING;',
    ]) {
      assert.deepEqual(migrationReview(sql).reasons, [], sql);
    }
  });

  it('las migraciones actuales no son destructivas', () => {
    for (const name of readdirSync(join(SERVER, 'migrations')).filter((file) => file.endsWith('.sql'))) {
      assert.deepEqual(migrationReview(readFileSync(join(SERVER, 'migrations', name), 'utf8')).reasons, [], name);
    }
  });

  it('una destructiva pasa solo con la aprobación en la primera línea', () => {
    assert.equal(migrationReview('-- destructiva-aprobada: limpieza acordada en el issue ficticio\nDELETE FROM x;').approved, true);
    assert.equal(migrationReview('\n-- destructiva-aprobada: tarde\nDELETE FROM x;').approved, false);
    assert.equal(migrationReview('-- destructiva-aprobada:\nDELETE FROM x;').approved, false);
  });

  it('lee las pendientes de la salida de Wrangler y se detiene si no la entiende', () => {
    const output = 'Migrations to be applied:\n┌──────────────────────┐\n│ name                 │\n├──────────────────────┤\n│ 0004_ficticia.sql    │\n│ 0005_otra.sql        │\n└──────────────────────┘';
    assert.deepEqual(pendingMigrations(output), ['0004_ficticia.sql', '0005_otra.sql']);
    assert.deepEqual(pendingMigrations('✅ No migrations to apply!'), []);
    assert.equal(pendingMigrations('algo distinto'), null);
    assert.equal(pendingMigrations('Migrations to be applied:\n(nada legible)'), null);
  });

  it('revisar-migraciones falla si Wrangler falla o una pendiente no está en el repositorio', async () => {
    assert.equal(await main(['revisar-migraciones', '--config', 'c'], { print: silent, run: () => ({ status: 1, stderr: 'error' }) }), 1);
    const out = capture();
    const run = () => ({ status: 0, stdout: 'Migrations to be applied:\n│ 0001_init.sql │\n│ 9999_no_existe.sql │' });
    assert.equal(await main(['revisar-migraciones', '--config', 'c'], { print: out.print, run }), 1);
    assert.match(out.text(), /pendiente 0001_init\.sql/);
    assert.match(out.text(), /FAIL falta el archivo de la migración pendiente 9999_no_existe\.sql/);
    assert.equal(await main(['revisar-migraciones', '--config', 'c'], { print: silent, run: () => ({ status: 0, stdout: 'No migrations to apply!' }) }), 0);
  });
});

describe('aviso de respaldo', () => {
  const now = new Date('2026-12-11T15:00:00Z');
  const value = (status) => ({ kind: 'valor', text: JSON.stringify(status) });

  it('ok reciente no avisa', () => {
    assert.deepEqual(backupAlert(value({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z', filas: 3 }), now), {
      alerta: false,
      mensaje: 'ok: copia 2026-12-11 de hace 5 h 55 min',
    });
  });

  it('avisa a las 48 h exactas (límite exclusivo, CX-65R4) y no muestra filas', () => {
    const result = backupAlert(value({ estado: 'ok', id: '2026-12-09', en: '2026-12-09T14:59:00Z', filas: 99 }), now);
    assert.equal(result.alerta, true);
    assert.match(result.mensaje, /hace 48 h 1 min, de 48 h o más/);
    assert.ok(!result.mensaje.includes('99'));
    assert.equal(backupAlert(value({ estado: 'ok', id: '2026-12-11', en: '2026-12-09T15:00:00Z' }), now).alerta, true);
    assert.equal(backupAlert(value({ estado: 'ok', id: '2026-12-11', en: '2026-12-09T15:00:01Z' }), now).alerta, false);
  });

  it('avisa con una fecha en el futuro', () => {
    assert.match(backupAlert(value({ estado: 'ok', id: '2026-12-11', en: '2026-12-12T09:00:00Z' }), now).mensaje, /fecha en el futuro/);
    assert.equal(backupAlert(value({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T15:03:00Z' }), now).alerta, false);
  });

  it('respeta otro límite de horas', () => {
    assert.equal(backupAlert(value({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z' }), now, 4).alerta, true);
  });

  it('distingue no encontrado, no legible e ilegible', () => {
    assert.match(backupAlert({ kind: 'no_encontrado' }, now).mensaje, /no existe/);
    assert.match(backupAlert({ kind: 'no_legible' }, now).mensaje, /no se pudo leer/);
    assert.match(backupAlert({ kind: 'valor', text: 'no-json' }, now).mensaje, /no es JSON/);
    assert.match(backupAlert(value({ estado: 'sin_llave', en: '2026-12-11T09:00:00Z' }), now).mensaje, /^sin_llave/);
    assert.match(backupAlert(value({ estado: 'error', id: '2026-12-11', en: '2026-12-11T09:00:00Z' }), now).mensaje, /^error/);
    assert.match(backupAlert(value({ estado: 'raro' }), now).mensaje, /desconocido/);
    assert.match(backupAlert(value({ estado: 'ok', id: '2026-12-11' }), now).mensaje, /sin fecha/);
  });

  it('interpreta la salida real de Wrangler: «Value not found» con 0, 404 con error, otro error', () => {
    assert.deepEqual(kvRead({ status: 0, stdout: 'Value not found\n' }), { kind: 'no_encontrado' });
    assert.deepEqual(kvRead({ status: 1, stderr: 'Failed to fetch https://api.ejemplo/ficticio - 404: Not Found' }), { kind: 'no_encontrado' });
    assert.deepEqual(kvRead({ status: 1, stderr: 'Authentication error [code: 10000]' }), { kind: 'no_legible' });
    assert.deepEqual(kvRead({ status: 0, stdout: '{"estado":"ok"}\n' }), { kind: 'valor', text: '{"estado":"ok"}' });
  });

  it('estado-respaldo sale con 1 si no hay estado y con 0 si está bien, sin imprimir la salida de Wrangler', async () => {
    const out = capture();
    const missing = await main(['estado-respaldo', '--config', 'ficticio.jsonc'], {
      print: out.print,
      now,
      run: () => ({ status: 1, stderr: 'Failed to fetch https://api.ejemplo/cuenta-ficticia - 404: Not Found' }),
    });
    assert.equal(missing, 1);
    assert.match(out.lines[0], /^ALERTA respaldo: respaldo\/estado no existe/);
    assert.ok(!out.text().includes('cuenta-ficticia'));
    let args;
    const good = await main(['estado-respaldo', '--config', 'ficticio.jsonc', '--max-horas', '30'], {
      print: silent,
      now,
      run: (received) => {
        args = received;
        return { status: 0, stdout: JSON.stringify({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z' }) };
      },
    });
    assert.equal(good, 0);
    assert.deepEqual(args, ['kv', 'key', 'get', 'respaldo/estado', '--binding', 'KV', '--remote', '--text', '--config', 'ficticio.jsonc']);
    await assert.rejects(main(['estado-respaldo', '--config', 'x', '--max-horas', '0'], { run: () => ({ status: 0 }) }), /max_horas_invalido/);
  });
  it('lee respaldo por API KV y alerta sin permiso 403', async () => {
    const env = { ...fakeEnv(), CLOUDFLARE_API_TOKEN: 'token-ficticio' };
    const capturado = capture();
    const lineas = [];
    const print = (linea) => {
      lineas.push(linea);
      if (typeof capturado === 'function') capturado(linea);
      else if (typeof capturado?.print === 'function') capturado.print(linea);
    };
    let urlVista;
    let autorizacion;
    const fetch = async (url, init) => {
      urlVista = url;
      const headers = init?.headers;
      autorizacion = typeof headers?.get === 'function'
        ? headers.get('Authorization')
        : (headers?.Authorization ?? headers?.authorization);
      return new Response(JSON.stringify({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    };
    const codigo = await main(['estado-respaldo', '--config', 'x', '--via-api-kv', 'si'], {
      env,
      now,
      fetch,
      print,
    });
    assert.equal(codigo, 0);
    assert.equal(
      urlVista,
      `https://api.cloudflare.com/client/v4/accounts/${env.PROD_CLOUDFLARE_ACCOUNT_ID}/storage/kv/namespaces/${env.PROD_KV_NAMESPACE_ID}/values/respaldo%2Festado`,
    );
    assert.equal(autorizacion, 'Bearer token-ficticio');

    lineas.length = 0;
    const codigo403 = await main(['estado-respaldo', '--config', 'x', '--via-api-kv', 'si'], {
      env,
      now,
      fetch: async () => new Response('forbidden', { status: 403 }),
      print,
    });
    assert.equal(codigo403, 1);
    assert.match(lineas[0] ?? '', /^ALERTA/);
    assert.match(lineas[0] ?? '', /QA_CLOUDFLARE_API_TOKEN_LECTURA_KV/);
  });
});

describe('cuentas autorizadas', () => {
  const uid = 'AbCdEfGhIjKlMnOpQrStUvWx1234';
  let config;
  before(() => {
    config = join(work, 'wrangler.cuentas.jsonc');
    writeFileSync(config, JSON.stringify({ name: 'worker-ficticio-produccion', d1_databases: [{ binding: 'DB', database_name: 'd1-ficticia-produccion' }] }));
  });
  const d1 = (count, devices = 0) => (args) => {
    const statement = args.at(-1);
    if (!args.includes('--json')) return { status: 0, stdout: '' };
    if (statement.includes('FROM devices')) return { status: 0, stdout: JSON.stringify([{ results: [{ n: devices }] }]) };
    return { status: 0, stdout: JSON.stringify([{ results: [{ n: count }] }]) };
  };

  it('arma INSERT que no duplica, DELETE y comprobaciones', () => {
    const sql = allowlistSql(uid);
    assert.match(sql.insert, /^INSERT INTO accounts .* ON CONFLICT \(uid\) DO UPDATE .*; INSERT INTO allowlist .* DO NOTHING$/);
    assert.match(sql.remove, /^DELETE FROM allowlist .*; DELETE FROM accounts .* NOT IN \(SELECT uid FROM allowlist\)$/);
    assert.equal(sql.check, `SELECT COUNT(*) AS n FROM allowlist WHERE uid = '${uid}'`);
    assert.match(sql.devices, /revoked_at IS NULL/);
  });

  it('rechaza uids con comillas, espacios, vacíos o largos', () => {
    for (const bad of ["x'); DROP TABLE allowlist;--", 'con espacio', '', undefined, 'a'.repeat(129), "o'ficticia"]) {
      assert.throws(() => allowlistSql(bad), /uid_invalido/, String(bad));
    }
  });

  it('alta sin --ejecutar muestra Worker, base y destino, e imprime el comando sin llamar a Wrangler', async () => {
    const out = capture();
    const code = await main(['alta-cuenta', '--config', config, '--uid', uid], { print: out.print, run: () => assert.fail('no debe llamar a Wrangler') });
    assert.equal(code, 0);
    assert.equal(out.lines[0], 'Destino: Worker worker-ficticio-produccion, base d1-ficticia-produccion, REMOTA');
    assert.match(out.text(), /d1 execute DB --remote --config .* --command "INSERT INTO accounts/);
  });

  it('alta con --ejecutar si inserta y comprueba; falla si no quedó la fila', async () => {
    const calls = [];
    const ok = await main(['alta-cuenta', '--config', config, '--uid', uid, '--ejecutar', 'si'], {
      print: silent,
      run: (args) => {
        calls.push(args);
        return d1(1)(args);
      },
    });
    assert.equal(ok, 0);
    assert.deepEqual(calls[0].slice(0, 4), ['d1', 'execute', 'DB', '--remote']);
    const writes = calls.filter((args) => !args.includes('--json'));
    assert.equal(writes.length, 1);
    assert.ok(writes[0].includes('--yes'));
    assert.equal(await main(['alta-cuenta', '--config', config, '--uid', uid, '--ejecutar', 'si'], { print: silent, run: d1(0) }), 1);
    await assert.rejects(main(['alta-cuenta', '--config', config, '--uid', uid, '--ejecutar', 'yes']), /--ejecutar solo acepta si/);
    assert.throws(() => countFromJson('[{"results":[]}]'), /salida_inesperada/);
  });

  it('lista-cuentas muestra uid y dispositivos activos', async () => {
    const out = capture();
    const run = () => ({ status: 0, stdout: JSON.stringify([{ results: [{ uid: 'uid-ficticio-1', dispositivos: 2 }, { uid: 'uid-ficticio-2', dispositivos: 0 }] }]) });
    assert.equal(await main(['lista-cuentas', '--config', config], { print: out.print, run }), 0);
    assert.match(out.text(), /2 cuenta\(s\) en el allowlist\.\n- uid-ficticio-1: 2 dispositivo\(s\) activo\(s\)/);
    await assert.rejects(main(['lista-cuentas', '--config', config, '--uid', uid]), /opcion_desconocida:--uid/);
  });

  it('baja por omisión no borra: avisa de los dispositivos y pide confirmar la sincronización', async () => {
    const calls = [];
    const out = capture();
    const run = (args) => {
      calls.push(args);
      return d1(1, 2)(args);
    };
    assert.equal(await main(['baja-cuenta', '--config', config, '--uid', uid], { print: out.print, run }), 0);
    assert.ok(calls.every((args) => args.includes('--json')), 'solo consultas');
    assert.match(out.text(), /2 dispositivo\(s\) activo\(s\)/);
    assert.match(out.text(), /No se ejecutó/);
    calls.length = 0;
    assert.equal(await main(['baja-cuenta', '--config', config, '--uid', uid, '--ejecutar', 'si'], { print: silent, run }), 0);
    assert.ok(calls.every((args) => args.includes('--json')), 'sin --dispositivos-sincronizados no borra');
  });

  it('baja detecta si quedó una ficha personal tras quitar el acceso', async () => {
    let removed = false;
    const run = (args) => {
      if (!args.includes('--json')) {
        removed = true;
        return { status: 0, stdout: '' };
      }
      return d1(removed && args.at(-1).includes('FROM allowlist') ? 0 : 1, 2)(args);
    };
    const args = ['baja-cuenta', '--config', config, '--uid', uid, '--ejecutar', 'si', '--dispositivos-sincronizados', 'si'];
    const out = capture();
    assert.equal(await main(args, { print: out.print, run }), 1);
    assert.match(out.text(), /FAIL baja: la fila sigue en accounts/);
  });

  // Prueba local de punta a punta: Wrangler contra una D1 local en una carpeta temporal, sin red ni cuenta.
  it('alta, lista y baja contra una D1 local', { timeout: 180_000 }, async () => {
    const persist = join(work, 'd1-local');
    const wrangler = join(SERVER, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
    const migrate = spawnSync(process.execPath, [wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', persist, '--config', 'wrangler.jsonc'], {
      cwd: SERVER,
      encoding: 'utf8',
      env: { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' },
    });
    assert.equal(migrate.status, 0, migrate.stderr);
    const common = ['--config', 'wrangler.jsonc', '--local', 'si', '--persistir-en', persist];
    const opts = (out) => ({ print: out.print, cwd: SERVER });
    const add = capture();
    assert.equal(await main(['alta-cuenta', ...common, '--uid', uid, '--ejecutar', 'si'], opts(add)), 0);
    assert.equal(await main(['alta-cuenta', ...common, '--uid', uid, '--ejecutar', 'si'], opts(add)), 0);
    assert.deepEqual(add.lines.filter((line) => line.startsWith('PASS')), Array(2).fill('PASS alta: la cuenta está en el allowlist como administradora activa.'));
    assert.match(add.lines[0], /^Destino: Worker .*, base .*, LOCAL$/);
    const listed = capture();
    assert.equal(await main(['lista-cuentas', ...common], opts(listed)), 0);
    assert.match(listed.text(), new RegExp(`1 cuenta\\(s\\) en el allowlist\\.\\n- ${uid}: 0 dispositivo\\(s\\) activo\\(s\\)`));
    const removed = capture();
    assert.equal(await main(['baja-cuenta', ...common, '--uid', uid, '--ejecutar', 'si', '--dispositivos-sincronizados', 'si', '--ultima-admin', 'si'], opts(removed)), 0);
    assert.match(removed.text(), /PASS baja/);
  });
});

// #552 (revisión del orquestador): el despliegue siembra las marcas E-443 que faltan y nunca sobrescribe una distinta.
describe('sembrar-marcas (E-443)', () => {
  const WORKSHOP = 'taller-ficticio-qa';
  const FIREBASE = 'firebase-ficticio-qa';
  const configFile = (vars = { WORKSHOP_ID: WORKSHOP, FIREBASE_PROJECT_ID: FIREBASE }) => {
    const dir = mkdtempSync(join(tmpdir(), 'marcas-'));
    const file = join(dir, 'wrangler.deploy.jsonc');
    writeFileSync(file, `// copia de despliegue ficticia\n${JSON.stringify({ name: 'worker-ficticio', vars })}`);
    return file;
  };
  /** Fake wrangler over an in-memory meta table and KV; records every write. */
  const fakeStore = (meta = {}, kv) => {
    const state = { meta: { ...meta }, kv, writes: [] };
    const run = (args) => {
      if (args[0] === 'd1') {
        const sql = args[args.indexOf('--command') + 1];
        if (sql.startsWith('SELECT')) {
          const results = Object.entries(state.meta).map(([key, value]) => ({ key, value }));
          return { status: 0, stdout: JSON.stringify([{ success: true, results }]) };
        }
        state.writes.push(sql);
        for (const [, key, value] of sql.matchAll(/\('(\w+)', '([^']*)'\)/g)) state.meta[key] ??= value;
        return { status: 0, stdout: JSON.stringify([{ success: true, results: [] }]) };
      }
      if (args[0] === 'kv' && args[2] === 'get') {
        return state.kv === undefined ? { status: 1, stdout: '', stderr: 'X [ERROR] - 404: Not Found' } : { status: 0, stdout: state.kv };
      }
      if (args[0] === 'kv' && args[2] === 'put') {
        state.writes.push(`kv:${args[4]}`);
        state.kv = args[4];
        return { status: 0, stdout: '' };
      }
      return { status: 1, stdout: '', stderr: 'comando inesperado' };
    };
    return { state, run };
  };
  const seed = async (store, file = configFile(), extra = []) => {
    const out = capture();
    const code = await main(['sembrar-marcas', '--config', file, ...extra], { print: out.print, run: store.run });
    return { code, text: out.text() };
  };

  it('marcas ausentes: las siembra en D1 y KV y pasa', async () => {
    const store = fakeStore();
    const { code, text } = await seed(store);
    assert.equal(code, 0, text);
    assert.deepEqual(store.state.meta, { workshop_id: WORKSHOP, firebase_project_id: FIREBASE });
    assert.equal(store.state.kv, WORKSHOP);
    assert.match(text, /PASS marcas del taller sembradas y verificadas/);
    assert.ok(store.state.writes.every((sql) => sql.startsWith('kv:') || sql.startsWith('INSERT OR IGNORE INTO meta')));
  });

  it('marcas iguales: pasa sin escribir', async () => {
    const store = fakeStore({ workshop_id: WORKSHOP, firebase_project_id: FIREBASE, epoch: 'e' }, WORKSHOP);
    const { code, text } = await seed(store);
    assert.equal(code, 0, text);
    assert.deepEqual(store.state.writes, []);
    assert.match(text, /ya presentes y coinciden; no se escribió nada/);
  });

  it('solo falta una: siembra esa y conserva las demás', async () => {
    const store = fakeStore({ workshop_id: WORKSHOP }, WORKSHOP);
    assert.equal((await seed(store)).code, 0);
    assert.deepEqual(store.state.writes, [`INSERT OR IGNORE INTO meta (key, value) VALUES ('firebase_project_id', '${FIREBASE}')`]);
  });

  for (const [label, meta, kv, where] of [
    ['D1 workshop_id', { workshop_id: 'otro-taller' }, undefined, /D1 meta\.workshop_id/],
    ['D1 firebase_project_id', { firebase_project_id: 'otro-proyecto' }, undefined, /D1 meta\.firebase_project_id/],
    ['KV workshop_id', {}, 'otro-taller', /KV workshop_id/],
  ]) {
    it(`marca distinta (${label}): FAIL sin escribir nada`, async () => {
      const store = fakeStore(meta, kv);
      const { code, text } = await seed(store);
      assert.equal(code, 1);
      assert.match(text, where);
      assert.match(text, /no se escribió nada/);
      assert.deepEqual(store.state.writes, []);
      assert.ok(!text.includes('otro-'), 'no imprime los valores');
    });
  }

  it('sin WORKSHOP_ID o FIREBASE_PROJECT_ID válidos en la copia: FAIL sin tocar D1 ni KV', async () => {
    for (const vars of [{ FIREBASE_PROJECT_ID: FIREBASE }, { WORKSHOP_ID: 'Taller Mal', FIREBASE_PROJECT_ID: FIREBASE }, { WORKSHOP_ID: WORKSHOP, FIREBASE_PROJECT_ID: "x'); DROP TABLE meta;--" }]) {
      const store = fakeStore();
      const calls = [];
      const { code } = await seed({ run: (args) => (calls.push(args), store.run(args)) }, configFile(vars));
      assert.equal(code, 1);
      assert.deepEqual(calls, []);
    }
  });

  it('si wrangler falla al leer, FAIL y no publica; --local usa la base local', async () => {
    const failing = { run: () => ({ status: 1, stdout: '', stderr: 'Authentication error [code: 10000]' }) };
    const { code, text } = await seed(failing);
    assert.equal(code, 1);
    assert.match(text, /no se pudieron leer o escribir D1 o KV/);
    const store = fakeStore();
    const seen = [];
    await seed({ run: (args) => (seen.push(args), store.run(args)) }, configFile(), ['--local', 'si']);
    assert.ok(seen.length > 0 && seen.every((args) => args.includes('--local') && !args.includes('--remote')));
  });
});
