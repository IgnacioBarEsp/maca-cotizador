// Segunda revisión de Orquestador sobre nube/65-deploy-prod (17af3da). Cada prueba falla con el código de 17af3da.
// Valores ficticios. Importa el módulo entero para que una función que falte falle solo su prueba.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';
import * as produccion from './produccion.mjs';

const SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = join(SERVER, '..', 'app');
const BASE = readFileSync(join(SERVER, 'wrangler.app.jsonc'), 'utf8');
const work = mkdtempSync(join(tmpdir(), 'produccion-correcciones-'));
after(() => rmSync(work, { recursive: true, force: true }));
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const silent = () => {};
const capture = () => {
  const lines = [];
  return { lines, print: (line) => lines.push(line), text: () => lines.join('\n') };
};

let publicJwk;
before(async () => {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['wrapKey', 'unwrapKey'],
  );
  publicJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey));
});

const prodEnv = () => ({
  PROD_CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
  PROD_WORKER_NAME: 'worker-ficticio-produccion',
  PROD_D1_DATABASE_NAME: 'd1-ficticia-produccion',
  PROD_D1_DATABASE_ID: '00000000-0000-4000-8000-000000000001',
  PROD_KV_NAMESPACE_ID: 'b'.repeat(32),
  PROD_FIREBASE_PROJECT_ID: 'firebase-ficticio-produccion',
  PROD_BACKUP_PUBLIC_JWK: publicJwk,
  PROD_EXPO_PUBLIC_API_URL: 'https://worker-ficticio-produccion.subdominio-ficticio.workers.dev',
});
const qaRaw = () => ({
  QA_CLOUDFLARE_ACCOUNT_ID: 'c'.repeat(32),
  QA_WORKER_NAME: 'worker-ficticio-qa',
  QA_D1_DATABASE_NAME: 'd1-ficticia-qa',
  QA_D1_DATABASE_ID: '00000000-0000-4000-8000-000000000002',
  QA_KV_NAMESPACE_ID: 'd'.repeat(32),
  QA_FIREBASE_PROJECT_ID: 'firebase-ficticio-qa',
  QA_EXPO_PUBLIC_API_URL: 'https://worker-ficticio-qa.subdominio-ficticio.workers.dev',
  QA_EXPO_PUBLIC_FIREBASE_API_KEY: 'LlaveFicticiaWebQa',
});
/** QA_SHA256_* como los sacaría el job del entorno «qa» con el mismo script. */
const qaHashes = (raw = qaRaw()) => {
  const out = capture();
  produccion.main(['huellas-qa', '--tipo', 'despliegue'], { env: raw, print: out.print });
  return Object.fromEntries(out.lines.map((line) => line.split('=')).map(([key, value]) => [`QA_SHA256_${key.toUpperCase()}`, value]));
};

async function problems(env) {
  try {
    await produccion.productionConfig(BASE, env);
  } catch (error) {
    return error.message;
  }
  assert.fail('se esperaba configuracion_invalida');
}

describe('baja a medias (Major 1)', () => {
  const uid = 'UidFicticio0000000000000001';
  let config;
  before(() => {
    config = join(work, 'wrangler.cuentas.jsonc');
    writeFileSync(config, JSON.stringify({ name: 'worker-ficticio-produccion', d1_databases: [{ binding: 'DB', database_name: 'd1-ficticia-produccion' }] }));
  });
  /** D1 simulada: allowlist y dispositivos activos, con lo que hacen las escrituras. */
  const fakeD1 = (state) => {
    const writes = [];
    const run = (args) => {
      const statement = args.at(-1);
      if (!args.includes('--json')) {
        writes.push(statement);
        if (state.failWrite) return { status: 1, stderr: 'error ficticio' };
        if (/UPDATE devices SET revoked_at/.test(statement)) state.devices = 0;
        if (/DELETE FROM allowlist/.test(statement)) state.listed = 0;
        if (/INSERT INTO allowlist/.test(statement)) state.listed = 1;
        return { status: 0, stdout: '' };
      }
      const n = statement.includes('FROM devices') ? state.devices : state.listed;
      return { status: 0, stdout: JSON.stringify([{ results: [{ n }] }]) };
    };
    return { run, writes };
  };
  const confirmed = () => ['baja-cuenta', '--config', config, '--uid', uid, '--ejecutar', 'si', '--dispositivos-sincronizados', 'si'];

  it('quita y revoca en una sola escritura, revocando primero', async () => {
    const d1 = fakeD1({ listed: 1, devices: 2 });
    const out = capture();
    assert.equal(await produccion.main(confirmed(), { print: out.print, run: d1.run }), 0);
    assert.equal(d1.writes.length, 1, 'una sola operación');
    const [write] = d1.writes;
    assert.ok(write.indexOf('UPDATE devices SET revoked_at') >= 0 && write.indexOf('DELETE FROM allowlist') > write.indexOf('UPDATE devices'));
    assert.match(out.text(), /PASS baja/);
  });

  it('si la cuenta ya no está pero quedan dispositivos activos, los revoca y lo comprueba', async () => {
    const d1 = fakeD1({ listed: 0, devices: 2 });
    const out = capture();
    assert.equal(await produccion.main(confirmed(), { print: out.print, run: d1.run }), 0);
    assert.equal(d1.writes.length, 1);
    assert.match(d1.writes[0], /UPDATE devices SET revoked_at/);
    assert.match(out.text(), /quedó a medias/);
    assert.match(out.text(), /PASS baja/);
    assert.equal(d1.run(['--json', 'SELECT COUNT(*) AS n FROM devices']).stdout, JSON.stringify([{ results: [{ n: 0 }] }]));
  });

  it('sin confirmar, una baja a medias solo se informa', async () => {
    const d1 = fakeD1({ listed: 0, devices: 1 });
    const out = capture();
    assert.equal(await produccion.main(['baja-cuenta', '--config', config, '--uid', uid], { print: out.print, run: d1.run }), 0);
    assert.equal(d1.writes.length, 0);
    assert.match(out.text(), /quedó a medias/);
    assert.match(out.text(), /No se ejecutó/);
  });

  it('sin cuenta ni dispositivos no hay nada que hacer', async () => {
    const d1 = fakeD1({ listed: 0, devices: 0 });
    const out = capture();
    assert.equal(await produccion.main(confirmed(), { print: out.print, run: d1.run }), 0);
    assert.equal(d1.writes.length, 0);
    assert.match(out.text(), /no está en el allowlist y no tiene dispositivos activos/);
  });

  it('si la escritura falla, no sigue y sale con error', async () => {
    const d1 = fakeD1({ listed: 1, devices: 1, failWrite: true });
    await assert.rejects(produccion.main(confirmed(), { print: silent, run: d1.run }), /wrangler_fallo:baja/);
    assert.equal(d1.writes.length, 1);
  });

  it('el alta se niega si la cuenta trae dispositivos viejos activos', async () => {
    const d1 = fakeD1({ listed: 0, devices: 1 });
    const out = capture();
    assert.equal(await produccion.main(['alta-cuenta', '--config', config, '--uid', uid, '--ejecutar', 'si'], { print: out.print, run: d1.run }), 1);
    assert.equal(d1.writes.length, 0, 'no inserta');
    assert.match(out.text(), /FAIL alta: .*1 dispositivo\(s\) activo\(s\).*baja-cuenta/);
  });

  it('en una D1 local: baja a medias, alta bloqueada, baja completa y alta otra vez', { timeout: 180_000 }, async () => {
    const persist = join(work, 'd1-local');
    const wrangler = join(SERVER, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
    const env = { ...process.env, CI: 'true', WRANGLER_SEND_METRICS: 'false' };
    const d1 = (...args) => spawnSync(process.execPath, [wrangler, 'd1', ...args, '--local', '--persist-to', persist, '--config', 'wrangler.jsonc'], { cwd: SERVER, encoding: 'utf8', env });
    const migrate = d1('migrations', 'apply', 'DB');
    assert.equal(migrate.status, 0, migrate.stderr);
    const common = ['--config', 'wrangler.jsonc', '--local', 'si', '--persistir-en', persist];
    const opts = { print: silent, cwd: SERVER };
    assert.equal(await produccion.main(['alta-cuenta', ...common, '--uid', uid, '--ejecutar', 'si'], opts), 0);
    const now = '2026-12-11T00:00:00.000Z';
    const seeded = d1('execute', 'DB', '--command', `INSERT INTO devices (id, uid, credential_hash, created_at, last_seen) VALUES ('disp-ficticio-1', '${uid}', 'x', '${now}', '${now}')`);
    assert.equal(seeded.status, 0, seeded.stderr);
    // Baja a medias como la de 17af3da: se quitó la cuenta y la revocación no llegó.
    assert.equal(d1('execute', 'DB', '--command', `DELETE FROM allowlist WHERE uid = '${uid}'`).status, 0);
    assert.equal(await produccion.main(['alta-cuenta', ...common, '--uid', uid, '--ejecutar', 'si'], opts), 1);
    const out = capture();
    assert.equal(await produccion.main(['baja-cuenta', ...common, '--uid', uid, '--ejecutar', 'si', '--dispositivos-sincronizados', 'si'], { ...opts, print: out.print }), 0);
    assert.match(out.text(), /PASS baja/);
    const revoked = d1('execute', 'DB', '--json', '--command', `SELECT revoked_at FROM devices WHERE id = 'disp-ficticio-1'`);
    assert.match(JSON.parse(revoked.stdout)[0].results[0].revoked_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    assert.equal(await produccion.main(['alta-cuenta', ...common, '--uid', uid, '--ejecutar', 'si'], opts), 0);
  });
});

describe('separación de QA (Major 2)', () => {
  it('exige todas las huellas de QA, también la de Firebase', async () => {
    const message = await problems(prodEnv());
    for (const name of ['CLOUDFLARE_ACCOUNT_ID', 'WORKER_NAME', 'D1_DATABASE_NAME', 'D1_DATABASE_ID', 'KV_NAMESPACE_ID', 'FIREBASE_PROJECT_ID', 'EXPO_PUBLIC_API_URL']) {
      assert.match(message, new RegExp(`falta la huella de QA QA_SHA256_${name}`), name);
    }
    const malformed = await problems({ ...prodEnv(), ...qaHashes(), QA_SHA256_KV_NAMESPACE_ID: 'no-es-una-huella' });
    assert.match(malformed, /QA_SHA256_KV_NAMESPACE_ID no es una huella SHA-256/);
    await produccion.productionConfig(BASE, { ...prodEnv(), ...qaHashes() });
  });

  it('detecta IDs, nombres y origen de QA aunque cambien mayúsculas, espacios o la barra final', async () => {
    const prod = prodEnv();
    const same = {
      QA_CLOUDFLARE_ACCOUNT_ID: ` ${prod.PROD_CLOUDFLARE_ACCOUNT_ID.toUpperCase()} `,
      QA_WORKER_NAME: prod.PROD_WORKER_NAME.toUpperCase(),
      QA_D1_DATABASE_NAME: prod.PROD_D1_DATABASE_NAME.toUpperCase(),
      QA_D1_DATABASE_ID: prod.PROD_D1_DATABASE_ID.toUpperCase(),
      QA_KV_NAMESPACE_ID: prod.PROD_KV_NAMESPACE_ID.toUpperCase(),
      QA_FIREBASE_PROJECT_ID: prod.PROD_FIREBASE_PROJECT_ID.toUpperCase(),
      QA_EXPO_PUBLIC_API_URL: `${prod.PROD_EXPO_PUBLIC_API_URL.replace('https://worker', 'HTTPS://WORKER')}/`,
      QA_EXPO_PUBLIC_FIREBASE_API_KEY: 'LlaveFicticiaWebQa',
    };
    const message = await problems({ ...prod, ...qaHashes(same) });
    for (const name of ['CLOUDFLARE_ACCOUNT_ID', 'WORKER_NAME', 'D1_DATABASE_NAME', 'D1_DATABASE_ID', 'KV_NAMESPACE_ID', 'FIREBASE_PROJECT_ID', 'EXPO_PUBLIC_API_URL']) {
      assert.match(message, new RegExp(`PROD_${name} es el mismo valor que QA`), name);
    }
    for (const value of Object.values(same)) assert.ok(!message.includes(value.trim()));
  });

  it('huellas-qa falla nombrando lo que falta, sin valores', async () => {
    const raw = { ...qaRaw(), QA_FIREBASE_PROJECT_ID: ' ', QA_KV_NAMESPACE_ID: '' };
    await assert.rejects(produccion.main(['huellas-qa', '--tipo', 'despliegue'], { env: raw, print: silent }), (error) => {
      assert.match(error.message, /^falta_valor_qa:QA_KV_NAMESPACE_ID,QA_FIREBASE_PROJECT_ID$/);
      return true;
    });
    const out = capture();
    assert.equal(await produccion.main(['huellas-qa', '--tipo', 'apk'], { env: { QA_EXPO_PUBLIC_API_URL: 'https://qa.ficticio.example/', QA_EXPO_PUBLIC_FIREBASE_API_KEY: 'LlaveFicticiaQa' }, print: out.print }), 0);
    assert.deepEqual(out.lines, [`expo_public_api_url=${sha256('https://qa.ficticio.example')}`, `expo_public_firebase_api_key=${sha256('LlaveFicticiaQa')}`]);
  });

  it('la llave web de Firebase distingue mayúsculas: solo se recorta', () => {
    assert.equal(produccion.normalizeForQa('firebase_key', ' AbC '), 'AbC');
    assert.equal(produccion.normalizeForQa('id', ' AbC '), 'abc');
    assert.equal(produccion.normalizeForQa('url', 'HTTPS://Ejemplo.Ficticio/'), 'https://ejemplo.ficticio');
  });

  it('APK: exige referencias de QA y compara certificados, no el texto del almacén', () => {
    const qaCert = 'ab'.repeat(32);
    const good = {
      PROD_EXPO_PUBLIC_FIREBASE_API_KEY: 'LlaveFicticiaProd',
      PROD_EXPO_PUBLIC_API_URL: 'https://worker-ficticio-produccion.subdominio-ficticio.workers.dev',
      PROD_FIRMA_SHA256: 'cd'.repeat(32),
      QA_SHA256_EXPO_PUBLIC_API_URL: sha256('https://worker-ficticio-qa.subdominio-ficticio.workers.dev'),
      QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY: sha256('LlaveFicticiaQa'),
      QA_FIRMA_SHA256: qaCert,
    };
    assert.deepEqual(produccion.apkProblems(good), []);
    const missing = produccion.apkProblems({ ...good, QA_FIRMA_SHA256: '', QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY: '' });
    assert.ok(missing.includes('falta la huella de QA QA_FIRMA_SHA256'));
    assert.ok(missing.includes('falta la huella de QA QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY'));
    const sameCert = produccion.apkProblems({ ...good, PROD_FIRMA_SHA256: qaCert.toUpperCase().match(/../g).join(':') });
    assert.ok(sameCert.includes('el certificado de firma de producción es el mismo que el de QA'));
    const sameFirebase = produccion.apkProblems({ ...good, QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY: sha256('LlaveFicticiaProd') });
    assert.ok(sameFirebase.includes('PROD_EXPO_PUBLIC_FIREBASE_API_KEY es el mismo valor que QA'));
  });

  it('huella-firma da la misma huella para el mismo certificado con otra contraseña', (t) => {
    if (spawnSync('keytool', ['-help']).error) {
      t.skip('SKIP: no hay keytool en este equipo');
      return;
    }
    const first = join(work, 'firma-1.p12');
    const second = join(work, 'firma-2.p12');
    const other = join(work, 'firma-otra.p12');
    const keytool = (args) => assert.equal(spawnSync('keytool', args, { encoding: 'utf8' }).status, 0);
    const generate = (file, password) => keytool(['-genkeypair', '-keystore', file, '-storetype', 'PKCS12', '-storepass', password, '-alias', 'ficticia', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '2', '-dname', 'CN=Firma Ficticia']);
    generate(first, 'clave-ficticia-1');
    keytool(['-importkeystore', '-srckeystore', first, '-srcstoretype', 'PKCS12', '-srcstorepass', 'clave-ficticia-1', '-destkeystore', second, '-deststoretype', 'PKCS12', '-deststorepass', 'clave-ficticia-2']);
    generate(other, 'clave-ficticia-1');
    assert.notEqual(readFileSync(first, 'base64'), readFileSync(second, 'base64'));
    const fingerprint = (file, password) => {
      const out = capture();
      const code = produccion.main(['huella-firma', '--archivo', file], { env: { MACA_ALMACEN_CLAVE: password, MACA_ALMACEN_ALIAS: 'ficticia' }, print: out.print });
      return { code, out };
    };
    const a = fingerprint(first, 'clave-ficticia-1');
    const b = fingerprint(second, 'clave-ficticia-2');
    const c = fingerprint(other, 'clave-ficticia-1');
    return Promise.all([a.code, b.code, c.code]).then((codes) => {
      assert.deepEqual(codes, [0, 0, 0]);
      assert.match(a.out.lines[0], /^firma=[0-9a-f]{64}$/);
      assert.equal(a.out.lines[0], b.out.lines[0]);
      assert.notEqual(a.out.lines[0], c.out.lines[0]);
      assert.ok(!a.out.text().includes('clave-ficticia'));
    });
  });

  it('lee la huella SHA256 de la salida de keytool', () => {
    const output = 'Alias name: ficticia\nCertificate fingerprints:\n\t SHA1: 00:11\n\t SHA256: AB:CD:' + 'EF:'.repeat(29) + '01\nSignature algorithm name: SHA256withRSA\n';
    assert.equal(produccion.certificateFingerprint(output), `abcd${'ef'.repeat(29)}01`);
    assert.equal(produccion.certificateFingerprint('sin huella'), null);
  });
});

describe('aviso de respaldo con mensajes fijos (Major 4)', () => {
  const now = new Date('2026-12-11T15:00:00Z');
  const value = (status) => ({ kind: 'valor', text: JSON.stringify(status) });
  const injected = '[enlace](https://ejemplo.invalid) @alguien';

  it('no copia un id que no es una fecha de copia', () => {
    for (const estado of ['error', 'ok']) {
      const result = produccion.backupAlert(value({ estado, id: injected, en: '2026-12-11T09:05:00.000Z' }), now);
      assert.equal(result.alerta, true, estado);
      assert.ok(!result.mensaje.includes('ejemplo.invalid'), estado);
      assert.ok(!result.mensaje.includes('@alguien'), estado);
    }
  });

  it('no copia una fecha que no es ISO estricta', () => {
    const result = produccion.backupAlert(value({ estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00Z\n## texto inyectado' }), now);
    assert.equal(result.alerta, true);
    assert.ok(!result.mensaje.includes('inyectado'));
    assert.ok(!result.mensaje.includes('\n'));
  });

  it('no copia un estado desconocido ni campos extra', () => {
    const result = produccion.backupAlert(value({ estado: `raro ${injected}`, id: '2026-12-11', en: '2026-12-11T09:05:00.000Z', nota: injected }), now);
    assert.equal(result.alerta, true);
    assert.ok(!result.mensaje.includes('ejemplo.invalid'));
  });

  it('todo mensaje es una plantilla fija con fecha e id validados', () => {
    const templates = [
      /^ok: copia (?:mensual-)?\d{4}-\d{2}(?:-\d{2})? de hace \d+ h \d+ min$/,
      /^la última copia buena \((?:mensual-)?\d{4}-\d{2}(?:-\d{2})?\) es de hace \d+ h \d+ min, de \d+ h o más$/,
      /^error en la copia (?:mensual-)?\d{4}-\d{2}(?:-\d{2})? \(hace \d+ h \d+ min\): revisar el Workflow maca-respaldo$/,
      /^sin_llave \(hace \d+ h \d+ min\): el Worker desplegado no tiene BACKUP_PUBLIC_JWK válida; no hay respaldo$/,
      /^[^0-9\n]+$/,
    ];
    const cases = [
      { estado: 'ok', id: '2026-12-11', en: '2026-12-11T09:05:00.000Z', filas: 3 },
      { estado: 'ok', id: '2026-12-08', en: '2026-12-08T09:05:00.000Z' },
      { estado: 'error', id: '2026-12-11', en: '2026-12-11T09:05:00.000Z' },
      { estado: 'sin_llave', en: '2026-12-11T09:05:00.000Z' },
      { estado: 'ok', id: '2026-12-11', en: '2026-12-12T09:05:00.000Z' },
      { estado: 'ok', id: '2026-12-11' },
      { estado: 'raro' },
      [],
      'texto',
    ];
    for (const status of cases) {
      const { mensaje } = produccion.backupAlert(value(status), now);
      assert.ok(templates.some((template) => template.test(mensaje)), mensaje);
    }
  });
});

describe('compuerta de migraciones (menor)', () => {
  const reasons = (sql) => produccion.migrationReview(sql).reasons;
  it('detecta UPDATE con espacios alrededor del punto o con nombre entre comillas', () => {
    assert.ok(reasons('UPDATE main . clientes SET nombre = 1;').includes('UPDATE'));
    assert.ok(reasons('UPDATE main.clientes SET nombre = 1;').includes('UPDATE'));
    assert.ok(reasons('UPDATE "clientes" SET nombre = 1;').includes('UPDATE'));
    assert.ok(reasons('UPDATE OR IGNORE clientes AS c SET nombre = 1;').includes('UPDATE'));
  });
  it('detecta ON CONFLICT ... DO UPDATE', () => {
    assert.ok(reasons('INSERT INTO ajustes (k, v) VALUES (1, 2) ON CONFLICT (k) DO UPDATE SET v = excluded.v;').includes('ON CONFLICT DO UPDATE'));
    assert.deepEqual(reasons('INSERT INTO ajustes (k, v) VALUES (1, 2) ON CONFLICT (k) DO NOTHING;'), []);
  });
  it('no confunde ON UPDATE SET NULL de una llave foránea', () => {
    assert.deepEqual(reasons('CREATE TABLE hijos (p TEXT REFERENCES padres (id) ON UPDATE SET NULL ON DELETE SET NULL);'), []);
  });
});

describe('exportación web antes de migrar (menor)', () => {
  const dist = (name, html, files = []) => {
    const dir = join(work, name);
    mkdirSync(join(dir, '_expo', 'static', 'js', 'web'), { recursive: true });
    writeFileSync(join(dir, 'index.html'), html);
    for (const file of files) writeFileSync(join(dir, file), 'console.log(1)');
    return dir;
  };
  it('da el paquete de JavaScript si index.html lo enlaza y el archivo existe', () => {
    const dir = dist('dist-bien', '<div id="root"></div><script src="/_expo/static/js/web/index-ficticio.js"></script>', ['_expo/static/js/web/index-ficticio.js']);
    assert.equal(produccion.exportBundle(dir), '/_expo/static/js/web/index-ficticio.js');
  });
  it('falla sin raíz, sin paquete o con el archivo ausente', () => {
    assert.throws(() => produccion.exportBundle(dist('dist-sin-raiz', '<script src="/_expo/static/js/web/a.js"></script>', ['_expo/static/js/web/a.js'])), /exportacion_invalida/);
    assert.throws(() => produccion.exportBundle(dist('dist-sin-paquete', '<div id="root"></div>')), /exportacion_invalida/);
    assert.throws(() => produccion.exportBundle(dist('dist-sin-archivo', '<div id="root"></div><script src="/_expo/static/js/web/b.js"></script>')), /exportacion_invalida/);
    assert.throws(() => produccion.exportBundle(join(work, 'no-existe')), /exportacion_invalida/);
  });
});

describe('vigilante con token de solo lectura (menor)', () => {
  it('configurar-lectura arma una copia solo con la cuenta y el KV', () => {
    const config = produccion.readOnlyConfig(prodEnv());
    assert.deepEqual(config, {
      name: 'worker-ficticio-produccion',
      account_id: 'a'.repeat(32),
      kv_namespaces: [{ binding: 'KV', id: 'b'.repeat(32) }],
    });
    assert.throws(() => produccion.readOnlyConfig({ ...prodEnv(), PROD_KV_NAMESPACE_ID: '' }), /falta PROD_KV_NAMESPACE_ID/);
  });
  it('revisar-configuracion valida todo menos QA y no escribe nada', async () => {
    const out = capture();
    assert.equal(await produccion.main(['revisar-configuracion'], { env: prodEnv(), print: out.print }), 0);
    assert.match(out.text(), /^PASS configuración de producción completa/);
    await assert.rejects(produccion.main(['revisar-configuracion'], { env: { ...prodEnv(), PROD_BACKUP_PUBLIC_JWK: '' }, print: silent }), /falta PROD_BACKUP_PUBLIC_JWK/);
  });
});

describe('versión de la primera etiqueta de producción (Major 5)', () => {
  const PUBLISHED = ['0.3.0', '0.3.1', '0.4.0', '0.5.0'];
  it('app.json, package.json y package-lock.json tienen la misma versión, que no está publicada', () => {
    const app = JSON.parse(readFileSync(join(APP, 'app.json'), 'utf8')).expo.version;
    const pkg = JSON.parse(readFileSync(join(APP, 'package.json'), 'utf8')).version;
    const lock = JSON.parse(readFileSync(join(APP, 'package-lock.json'), 'utf8'));
    assert.equal(pkg, app);
    assert.equal(lock.version, app);
    assert.equal(lock.packages[''].version, app);
    assert.ok(!PUBLISHED.includes(app), `v${app} ya existe en otro commit`);
  });
});
