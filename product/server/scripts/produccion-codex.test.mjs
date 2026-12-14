// Revisión final de #65 con Codex (Orquestador, 14 dic 2026): tres Major de infraestructura.
// 1. El APK sin firmar se podía bajar de Actions con el repositorio público: ahora viaja cifrado para el certificado
//    de firma y solo el job de firma lo abre.
// 2. El APK de QA salía en verde aunque faltara su almacén de firma: ahora es error.
// 3. La base de producción se migraba antes de comprobar el respaldo: ahora se comprueba primero.
// Las pruebas de los pasos los ejecutan de verdad con bash, keytool y openssl, con almacenes inventados.
// Cada una falla con los flujos y el script de d53ea93.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, describe, it } from 'node:test';
import { localMigrations, main } from './produccion.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const flow = (name) => readFileSync(join(ROOT, '.github', 'workflows', name), 'utf8');
const job = (text, name) => {
  const start = text.search(new RegExp(`^  ${name}:\\s*$`, 'm'));
  assert.ok(start >= 0, `falta el job ${name}`);
  const rest = text.slice(start + 1);
  const next = rest.search(/^ {2}[\w-]+:\s*$/m);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};
/** Text of the step whose name starts with `name`, up to the next step. */
const stepText = (text, name) => {
  const at = text.search(new RegExp(`^ {6}(- | {2})name: ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'm'));
  assert.ok(at >= 0, `falta el paso «${name}»`);
  const start = text.lastIndexOf('\n      - ', at + 1) + 1;
  const rest = text.slice(start + 1);
  const next = rest.search(/\n {6}- (name|uses|id):/);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};
/** The run script of a step, dedented, and the literal values of its env (not ${{ }}). */
const step = (text, name) => {
  const block = stepText(text, name);
  const lines = block.split('\n');
  const at = lines.findIndex((line) => /^\s+run: \|\s*$/.test(line));
  assert.ok(at >= 0, `el paso «${name}» no tiene run`);
  const body = [];
  let indent = null;
  for (const line of lines.slice(at + 1)) {
    if (!line.trim()) { body.push(''); continue; }
    const width = line.length - line.trimStart().length;
    if (indent === null) indent = width;
    if (width < indent) break;
    body.push(line.slice(indent));
  }
  const env = {};
  for (const [, key, value] of block.matchAll(/^\s+([A-Z_]+): (?!\$\{\{)(\S+)\s*$/gm)) env[key] = value;
  return { block, script: body.join('\n'), env };
};
const work = mkdtempSync(join(tmpdir(), 'maca-codex-'));
after(() => rmSync(work, { recursive: true, force: true }));
const bash = (script, env) =>
  spawnSync('bash', ['-eo', 'pipefail', '-c', script], { env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env }, encoding: 'utf8' });
let stores = 0;
/** A PKCS12 store made by keytool with invented values. */
const store = (password = 'clave-ficticia-123') => {
  stores += 1;
  const file = join(work, `almacen-${stores}.p12`);
  const made = spawnSync('keytool', ['-genkeypair', '-keystore', file, '-storetype', 'PKCS12', '-alias', 'maca-ficticia',
    '-keyalg', 'RSA', '-keysize', '2048', '-validity', '30', '-dname', 'CN=Ficticio', '-storepass:env', 'CLAVE', '-keypass:env', 'CLAVE'],
  { env: { ...process.env, CLAVE: password }, encoding: 'utf8' });
  assert.equal(made.status, 0, made.stderr);
  return { base64: readFileSync(file).toString('base64'), password, alias: 'maca-ficticia' };
};

const FLOWS = [
  { file: 'release-apk.yml', certJob: 'certificado', cert: 'maca-certificado-firma', apk: 'maca-apk-cifrado', name: 'MACA-unsigned.apk', secret: 'ANDROID_KEYSTORE_BASE64' },
  { file: 'apk-produccion.yml', certJob: 'configuration', cert: 'maca-certificado-firma-produccion', apk: 'maca-apk-produccion-cifrado', name: 'MACA-produccion-unsigned.apk', secret: 'PROD_ANDROID_KEYSTORE_BASE64' },
];

for (const f of FLOWS) {
  describe(`${f.file}: el APK sin firmar no queda legible en Actions (Major 1)`, () => {
    const text = flow(f.file);
    const exportStep = step(job(text, f.certJob), 'Exportar el certificado de firma');
    const encryptStep = step(job(text, 'build'), 'Cifrar el APK sin firmar');
    const decryptStep = step(job(text, 'sign-and-release'), 'Descifrar el APK sin firmar');

    it('ningún artefacto sube un APK sin cifrar; los nombres de subida y bajada coinciden', () => {
      const uploads = [...text.matchAll(/upload-artifact@[^\n]*\n\s+with:\n\s+name: (\S+)\n\s+path: (.+)/g)];
      assert.ok(uploads.length >= 2);
      for (const [, , path] of uploads) assert.ok(!/\.apk$/.test(path), `sube un APK sin cifrar: ${path}`);
      const byName = Object.fromEntries(uploads.map(([, name, path]) => [name, path]));
      assert.match(byName[f.apk], new RegExp(`${f.name.replace(/\./g, '\\.')}\\.cms$`));
      assert.match(byName[f.cert], /certificado\.pem$/);
      assert.match(job(text, f.certJob), new RegExp(`name: ${f.cert}\\n`));
      assert.match(job(text, 'build'), new RegExp(`download-artifact@[^\\n]*\\n\\s+with:\\n\\s+name: ${f.cert}\\n`));
      assert.match(job(text, 'sign-and-release'), new RegExp(`download-artifact@[^\\n]*\\n\\s+with:\\n\\s+name: ${f.apk}\\n`));
      assert.equal(encryptStep.env.APK_SIN_FIRMA, f.name);
      assert.equal(decryptStep.env.APK_SIN_FIRMA, f.name);
      assert.match(exportStep.block, new RegExp(`MACA_ALMACEN_BASE64: \\$\\{\\{ secrets\\.${f.secret} \\}\\}`));
      assert.match(decryptStep.block, new RegExp(`MACA_ALMACEN_BASE64: \\$\\{\\{ secrets\\.${f.secret} \\}\\}`));
      assert.match(job(text, f.certJob), /environment: (qa|produccion)/);
    });

    it('exporta el certificado, cifra, y solo la llave de firma descifra el mismo APK', () => {
      const runner = mkdtempSync(join(work, 'runner-'));
      const signing = store();
      const exported = bash(exportStep.script, { RUNNER_TEMP: runner, MACA_ALMACEN_BASE64: signing.base64, MACA_ALMACEN_CLAVE: signing.password, MACA_ALMACEN_ALIAS: signing.alias });
      assert.equal(exported.status, 0, exported.stdout + exported.stderr);
      assert.match(readFileSync(join(runner, 'maca-certificado', 'certificado.pem'), 'utf8'), /BEGIN CERTIFICATE/);
      assert.ok(!/PRIVATE KEY/.test(readFileSync(join(runner, 'maca-certificado', 'certificado.pem'), 'utf8')));

      const apk = randomBytes(300_000);
      mkdirSync(join(runner, 'maca-unsigned'), { recursive: true });
      writeFileSync(join(runner, 'maca-unsigned', f.name), apk);
      const encrypted = bash(encryptStep.script, { RUNNER_TEMP: runner, ...encryptStep.env });
      assert.equal(encrypted.status, 0, encrypted.stderr);
      assert.ok(!existsSync(join(runner, 'maca-unsigned', f.name)), 'el APK sin cifrar sigue en la carpeta del artefacto');
      const blob = readFileSync(join(runner, 'maca-unsigned', `${f.name}.cms`));
      assert.ok(!blob.includes(apk.subarray(1000, 1064)), 'el artefacto contiene el APK en claro');

      mkdirSync(join(runner, 'maca-release'), { recursive: true });
      renameSync(join(runner, 'maca-unsigned', `${f.name}.cms`), join(runner, 'maca-release', `${f.name}.cms`));
      writeFileSync(join(runner, 'copia.cms'), blob);
      const other = store('otra-clave-ficticia');
      const wrong = bash(decryptStep.script, { RUNNER_TEMP: runner, ...decryptStep.env, MACA_ALMACEN_BASE64: other.base64, MACA_ALMACEN_CLAVE: other.password });
      assert.notEqual(wrong.status, 0, 'otra llave abrió el APK');
      assert.match(wrong.stdout, /::error::No se pudo descifrar/);

      // CI de main, corrida 49367793564: con AES-CBC, una llave equivocada deja una llave de contenido aleatoria y el
      // relleno sale válido 1 de cada ~256 veces. Se fuerza esa ruta sin azar: un byte alterado en medio del contenido
      // cifrado, abierto con la llave correcta, daba basura con salida 0 en CBC; con GCM falla siempre.
      const printed = bash('openssl cms -cmsout -print -inform DER -in "$IN" | grep -E "contentType|algorithm:"', { IN: join(runner, 'copia.cms') });
      assert.equal(printed.status, 0, printed.stderr);
      assert.match(printed.stdout, /authEnvelopedData/, 'el cifrado no es autenticado (AES-GCM)');
      assert.match(printed.stdout, /rsaesOaep/, 'la llave de contenido no viaja con RSA-OAEP');
      const tampered = Buffer.from(blob);
      tampered[tampered.length - 150_000] ^= 0x01;
      writeFileSync(join(runner, 'maca-release', `${f.name}.cms`), tampered);
      const altered = bash(decryptStep.script, { RUNNER_TEMP: runner, ...decryptStep.env, MACA_ALMACEN_BASE64: signing.base64, MACA_ALMACEN_CLAVE: signing.password });
      assert.notEqual(altered.status, 0, 'un artefacto alterado se descifró como APK');
      assert.match(altered.stdout, /::error::No se pudo descifrar/);
      assert.ok(!existsSync(join(runner, 'maca-release', f.name)), 'quedó basura con el nombre del APK');
      // Y la llave equivocada, repetida: con CBC, 64 intentos la dejaban pasar alrededor de una vez de cada cuatro.
      const retries = bash(`llave=$(printf '%s' "$B64" | base64 --decode | openssl pkcs12 -nocerts -nodes -passin env:CLAVE)
        for i in $(seq 1 64); do
          if openssl cms -decrypt -binary -inform DER -in "$IN" -out "$OUT" -inkey <(printf '%s\\n' "$llave") 2>/dev/null; then echo "abrió en $i"; exit 3; fi
        done`, { B64: other.base64, CLAVE: other.password, IN: join(runner, 'copia.cms'), OUT: join(runner, 'basura') });
      assert.equal(retries.status, 0, `otra llave abrió el APK: ${retries.stdout}${retries.stderr}`);
      writeFileSync(join(runner, 'maca-release', `${f.name}.cms`), blob);

      const opened = bash(decryptStep.script, { RUNNER_TEMP: runner, ...decryptStep.env, MACA_ALMACEN_BASE64: signing.base64, MACA_ALMACEN_CLAVE: signing.password });
      assert.equal(opened.status, 0, opened.stdout + opened.stderr);
      assert.ok(readFileSync(join(runner, 'maca-release', f.name)).equals(apk), 'el APK descifrado no es el original');
      assert.ok(!existsSync(join(runner, 'maca-release', `${f.name}.cms`)));
    });

    it('con la contraseña equivocada no exporta nada ni compila', () => {
      const runner = mkdtempSync(join(work, 'runner-'));
      const signing = store();
      const result = bash(exportStep.script, { RUNNER_TEMP: runner, MACA_ALMACEN_BASE64: signing.base64, MACA_ALMACEN_CLAVE: 'no-es-la-clave', MACA_ALMACEN_ALIAS: signing.alias });
      assert.notEqual(result.status, 0);
      assert.match(result.stdout, /::error::No se pudo leer el certificado/);
    });

    it('borra los dos artefactos intermedios en un job aparte, aunque falle la compilación (CX-65R4)', () => {
      const cleanup = job(text, 'limpiar-artefactos');
      // Espera a todos los jobs que suben o usan artefactos y corre siempre, también si build falla y la firma se omite.
      assert.match(cleanup, new RegExp(`needs: \\[${f.certJob}, build, sign-and-release\\]`));
      assert.match(cleanup, /\n {4}if: \$\{\{ always\(\)( && [^\n]+)? \}\}\n/);
      assert.match(cleanup, /permissions:\n {6}actions: write\n {4}steps:/);
      assert.ok(!/environment:|actions\/checkout|secrets\./.test(cleanup), 'el job de limpieza no necesita entorno, código ni secretos');
      const del = stepText(cleanup, 'Borrar los artefactos intermedios');
      assert.ok(del.includes(`.name == "${f.apk}"`) && del.includes(`.name == "${f.cert}"`));
      assert.ok(!/Borrar los artefactos intermedios/.test(job(text, 'sign-and-release')), 'la firma ya no borra');
      assert.ok(!/actions: write/.test(job(text, 'sign-and-release')), 'la firma ya no necesita actions: write');
    });
  });
}

describe('release-apk.yml: sin almacén de firma o sin configuración, falla (Major 2)', () => {
  const text = flow('release-apk.yml');

  it('ya no hay SKIP en verde: ni salida ready ni condiciones que salten la firma', () => {
    assert.ok(!/ready=false|outputs\.ready|steps\.signing\.outputs\.ready|::warning::SKIP/.test(text));
    assert.ok(!/^\s+if: needs\.build\.result/m.test(text));
    assert.match(job(text, 'build'), /needs: \[configuration, certificado\]/);
    assert.match(job(text, 'certificado'), /environment: qa/);
  });

  for (const [jobName, stepName, names] of [
    ['certificado', 'Comprobar secretos de firma', ['ANDROID_KEYSTORE_BASE64', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS', 'ANDROID_KEY_PASSWORD']],
    ['sign-and-release', 'Comprobar secretos de firma', ['ANDROID_KEYSTORE_BASE64', 'ANDROID_KEYSTORE_PASSWORD', 'ANDROID_KEY_ALIAS', 'ANDROID_KEY_PASSWORD']],
  ]) {
    it(`${jobName}: falta el almacén → sale con error y lo nombra`, () => {
      const { script } = step(job(text, jobName), stepName);
      const summary = join(mkdtempSync(join(work, 'resumen-')), 'resumen.md');
      const full = Object.fromEntries(names.map((name) => [name, 'valor-ficticio']));
      assert.equal(bash(script, { ...full, GITHUB_STEP_SUMMARY: summary }).status, 0);
      const result = bash(script, { ...full, ANDROID_KEYSTORE_BASE64: '', GITHUB_STEP_SUMMARY: summary });
      assert.equal(result.status, 1);
      assert.match(result.stdout, /::error::Faltan secretos de firma del entorno qa: ANDROID_KEYSTORE_BASE64/);
      assert.match(readFileSync(summary, 'utf8'), /FAIL APK/);
    });
  }

  it('configuración: faltan los valores públicos → error, no SKIP', () => {
    const block = job(text, 'configuration');
    const script = block.slice(block.indexOf('run: |') + 7).split('\n').map((line) => line.slice(10)).join('\n');
    const summary = join(mkdtempSync(join(work, 'resumen-')), 'resumen.md');
    const result = bash(script, { EXPO_PUBLIC_FIREBASE_API_KEY: '', EXPO_PUBLIC_API_URL: 'https://ejemplo.invalid', GITHUB_STEP_SUMMARY: summary });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /::error::Faltan los valores públicos de compilación: EXPO_PUBLIC_FIREBASE_API_KEY/);
  });
});

describe('deploy-produccion.yml: respaldo antes de migrar (Major 3)', () => {
  const now = new Date('2026-12-14T12:00:00Z');
  const pending = (names) => ({ status: 0, stdout: `Migrations to be applied:\n${names.map((n) => `│ ${n} │`).join('\n')}\n` });
  const ALL = localMigrations();
  const EMPTY = { status: 0, stdout: JSON.stringify([{ results: [], success: true }]) };
  const runner = (list, kv, schema = EMPTY) => {
    const calls = [];
    return { calls, run: (args) => {
      calls.push(args.slice(0, 2).join(' '));
      if (args[0] === 'd1') return args[1] === 'execute' ? schema : list;
      return kv;
    } };
  };
  const capture = () => {
    const lines = [];
    return { lines, print: (line) => lines.push(String(line)) };
  };
  const ok = (en) => ({ status: 0, stdout: JSON.stringify({ estado: 'ok', id: '2026-12-14', en }) });

  it('sin migraciones pendientes pasa sin leer el respaldo', async () => {
    const r = runner({ status: 0, stdout: 'No migrations to apply!' });
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: () => {}, run: r.run, now }), 0);
    assert.deepEqual(r.calls, ['d1 migrations']);
  });

  it('con pendientes exige un respaldo ok de menos de 26 h', async () => {
    const fresh = runner(pending(['0004_record_received.sql']), ok('2026-12-14T09:05:00Z'));
    const out = capture();
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: out.print, run: fresh.run, now }), 0);
    assert.match(out.lines.join('\n'), /^PASS respaldo antes de migrar \(1 pendiente\(s\)\): ok/m);
    assert.deepEqual(fresh.calls, ['d1 migrations', 'kv key']);
    for (const kv of [
      ok('2026-12-13T08:00:00Z'),
      { status: 0, stdout: JSON.stringify({ estado: 'sin_llave', en: '2026-12-14T09:00:00Z' }) },
      { status: 1, stderr: 'Authentication error [code: 10000]' },
      { status: 1, stderr: 'Failed to fetch - 404: Not Found' },
    ]) {
      const out2 = capture();
      assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: out2.print, run: runner(pending(['0004_record_received.sql']), kv).run, now }), 1);
      assert.match(out2.lines[0], /^FAIL respaldo antes de migrar/);
    }
  });

  it('si no puede leer las pendientes, falla', async () => {
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: () => {}, run: runner({ status: 1, stderr: 'x' }).run, now }), 1);
  });

  it('primer despliegue: pasa solo con la base sin ninguna migración aplicada', async () => {
    const fresh = runner(pending(ALL));
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c', '--primer-despliegue', 'si'], { print: () => {}, run: fresh.run, now }), 0);
    assert.deepEqual(fresh.calls, ['d1 migrations', 'd1 execute']);
    const used = runner(pending(ALL.slice(2)), ok('2026-12-14T09:05:00Z'));
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c', '--primer-despliegue', 'si'], { print: () => {}, run: used.run, now }), 1);
    await assert.rejects(main(['respaldo-antes-de-migrar', '--config', 'c', '--primer-despliegue', 'no'], { run: fresh.run, now }), /primer-despliegue solo acepta si/);
  });

  it('límite exclusivo en milisegundos: 26 h exactas y 26 h 59 s ya son viejas (CX-65R4)', async () => {
    const at = (iso) => runner(pending(['0004_record_received.sql']), ok(iso)).run;
    // now = 12:00:00 del 14.
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: () => {}, run: at('2026-12-13T10:00:01Z'), now }), 0);
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: () => {}, run: at('2026-12-13T10:00:00Z'), now }), 1);
    assert.equal(await main(['respaldo-antes-de-migrar', '--config', 'c'], { print: () => {}, run: at('2026-12-13T09:00:01Z'), now }), 1);
  });

  it('el flujo lo comprueba después de saber si hay versión anterior y antes de tocar D1', () => {
    const deploy = flow('deploy-produccion.yml');
    const previous = deploy.indexOf('produccion version-anterior');
    const backup = deploy.indexOf('produccion respaldo-antes-de-migrar');
    assert.ok(previous > 0 && backup > previous, 'falta la comprobación o va antes de saber si es el primer despliegue');
    assert.ok(backup < deploy.indexOf('produccion revisar-migraciones'));
    assert.ok(backup < deploy.indexOf('wrangler d1 migrations apply'));
    assert.match(deploy, /if \[\[ -z "\$previous" \]\]; then first=\(--primer-despliegue si\); fi/);
    assert.match(deploy.slice(backup, deploy.indexOf('produccion revisar-migraciones')), /exit 1/);
  });
});
