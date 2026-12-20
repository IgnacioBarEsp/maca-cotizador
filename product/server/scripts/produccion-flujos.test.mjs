// Comprobaciones de texto de los flujos de producción (#65, segunda revisión de Orquestador). No hay un lector
// de YAML en las dependencias, así que se revisa el texto de cada paso. Cada prueba falla con los flujos de 17af3da.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const flow = (name) => readFileSync(join(ROOT, '.github', 'workflows', name), 'utf8');
/** Text of one job, from its key to the next job key at the same indentation. */
const job = (text, name) => {
  const start = text.search(new RegExp(`^  ${name}:\\s*$`, 'm'));
  assert.ok(start >= 0, `falta el job ${name}`);
  const rest = text.slice(start + 1);
  const next = rest.search(/^ {2}[\w-]+:\s*$/m);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};

describe('APK de producción', () => {
  const text = flow('apk-produccion.yml');

  it('sdkmanager no falla por SIGPIPE de yes con pipefail', () => {
    const lines = text.split('\n').filter((line) => line.includes('sdkmanager') && !/^\s*#/.test(line));
    assert.ok(lines.length >= 2);
    for (const line of lines) assert.match(line, /\{ yes \|\| true; \} \| "/, line.trim());
  });

  it('compara certificados de firma y exige las huellas de QA, no el texto en base64', () => {
    assert.ok(!/PROD_ANDROID_KEYSTORE_BASE64" == "\$QA_ANDROID_KEYSTORE_BASE64/.test(text));
    const qa = job(text, 'qa-huellas');
    assert.match(qa, /environment: qa/);
    assert.match(qa, /produccion\.mjs huella-firma/);
    assert.match(qa, /ANDROID_KEYSTORE_BASE64: \$\{\{ secrets\.ANDROID_KEYSTORE_BASE64 \}\}/);
    // Tercera revisión: la URL y la llave salen de los secretos del repositorio, como en release-apk.yml.
    const repo = job(text, 'qa-huellas-repositorio');
    assert.match(repo, /produccion\.mjs huellas-qa --tipo apk/);
    assert.match(repo, /QA_EXPO_PUBLIC_FIREBASE_API_KEY: \$\{\{ secrets\.EXPO_PUBLIC_FIREBASE_API_KEY \}\}/);
    const configuration = job(text, 'configuration');
    assert.match(configuration, /needs: \[qa-huellas-repositorio, qa-huellas\]/);
    assert.match(configuration, /produccion\.mjs huella-firma/);
    assert.match(configuration, /produccion\.mjs revisar-apk/);
    assert.match(configuration, /QA_FIRMA_SHA256: \$\{\{ needs\.qa-huellas\.outputs\.firma \}\}/);
    assert.match(configuration, /QA_SHA256_EXPO_PUBLIC_FIREBASE_API_KEY: \$\{\{ needs\.qa-huellas-repositorio\.outputs\.expo_public_firebase_api_key \}\}/);
    assert.ok(!/secrets\.ANDROID_KEYSTORE_BASE64/.test(configuration), 'producción no lee el almacén de QA');
  });

  it('revisa a qué commit apunta una etiqueta produccion-vX.Y.Z que ya existe antes de crear la Release', () => {
    const configuration = job(text, 'configuration');
    assert.match(configuration, /refs\/tags\/produccion-\$TAG\^\{commit\}/);
    const sign = job(text, 'sign-and-release');
    const check = sign.indexOf('git/matching-refs/tags/$RELEASE');
    assert.ok(check >= 0, 'falta la consulta de la etiqueta en el job de firma');
    assert.ok(check < sign.lastIndexOf('gh release create "$RELEASE"'));
  });
});

describe('Despliegue de producción', () => {
  const text = flow('deploy-produccion.yml');

  it('las huellas de QA salen del script, son obligatorias e incluyen Firebase', () => {
    const qa = job(text, 'qa-huellas');
    assert.match(qa, /produccion\.mjs huellas-qa --tipo despliegue/);
    assert.ok(!/::warning::QA no tiene/.test(qa), 'una referencia de QA ausente es error, no aviso');
    assert.match(qa, /QA_FIREBASE_PROJECT_ID: \$\{\{ secrets\.QA_FIREBASE_PROJECT_ID \}\}/);
    assert.match(job(text, 'deploy'), /QA_SHA256_FIREBASE_PROJECT_ID: \$\{\{ needs\.qa-huellas\.outputs\.firebase_project_id \}\}/);
  });

  it('valida la exportación web antes de migrar D1', () => {
    const deploy = job(text, 'deploy');
    const review = deploy.indexOf('revisar-exportacion');
    assert.ok(review >= 0, 'falta revisar-exportacion');
    assert.ok(review < deploy.indexOf('d1 migrations apply'));
    assert.ok(!deploy.includes("grep -oE '/_expo/static/js/web/"), 'el paquete sale de la revisión, no de un grep después de migrar');
  });
});

describe('Vigilar respaldo del taller', () => {
  const text = flow('vigilar-respaldo-produccion.yml');

  it('usa un token que solo lee KV y una configuración mínima', () => {
    assert.ok(!/secrets\.(PROD_)?CLOUDFLARE_API_TOKEN \}\}/.test(text), 'no usa el token de despliegue');
    assert.match(text, /CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.QA_CLOUDFLARE_API_TOKEN_LECTURA_KV \}\}/);
    assert.match(text, /produccion\.mjs configurar-lectura/);
    assert.match(text, /produccion\.mjs revisar-configuracion-taller(?=\s|$)/);
    assert.ok(!/produccion\.mjs configurar --salida/.test(text));
  });

  it('captura el fallo del monitor con asignación condicional y valida la salida', () => {
    assert.match(
      text,
      /^\s*if line=\$\(node scripts\/produccion\.mjs estado-respaldo --config "\$config" --max-horas 48 --via-api-kv si 2>\/dev\/null\); then$/m,
      'la asignación debe ir condicionada para capturar el estado sin que bash -e aborte',
    );
    assert.ok(
      !/^\s*line=\$\(node scripts\/produccion\.mjs estado-respaldo[^\n]*\)\n\s*status=\$\?/m.test(text),
      'no debe capturar el estado con status=$? tras una asignación sin proteger',
    );
    assert.match(text, /\[\[ "\$line" == "PASS respaldo: "\* && "\$line" != \*\$'\\n'\* && "\$line" != \*\$'\\r'\* \]\]/);
    assert.match(text, /\[\[ "\$line" == "ALERTA respaldo: "\* && "\$line" != \*\$'\\n'\* && "\$line" != \*\$'\\r'\* \]\]/);
    assert.match(text, /if \[\[ "\$line" == "ALERTA respaldo: "\* && "\$line" != \*\$'\\n'\* && "\$line" != \*\$'\\r'\* \]\]; then\n\s*alert "\$line"\n\s*else\n\s*alert 'ALERTA respaldo: no se pudo revisar el respaldo'/);
  });

  it('busca el issue en todas las páginas', () => {
    const aviso = job(text, 'aviso');
    assert.match(aviso, /gh api --paginate "repos\/\$REPO\/issues\?state=open/);
  });

  it('el issue solo lleva mensajes del script, nunca texto libre', () => {
    const aviso = job(text, 'aviso');
    assert.match(aviso, /\^\(ALERTA\|PASS\) respaldo: /);
  });
});

describe('Entrada aislada con WORKSHOP_ID (A1)', () => {
  it('producción pasa PROD_WORKSHOP_ID a la validación y a la publicación', () => {
    const deploy = job(flow('deploy-produccion.yml'), 'deploy');
    const uses = deploy.match(/PROD_WORKSHOP_ID: \$\{\{ secrets\.PROD_WORKSHOP_ID \}\}/g) ?? [];
    assert.equal(uses.length, 2, 'validar configuración y configurar, migrar y publicar');
  });

  it('producción compara la huella de WORKSHOP_ID con la de QA (#552)', () => {
    const text = flow('deploy-produccion.yml');
    const qa = job(text, 'qa-huellas');
    assert.match(qa, /workshop_id: \$\{\{ steps\.hash\.outputs\.workshop_id \}\}/);
    assert.match(qa, /QA_WORKSHOP_ID: \$\{\{ secrets\.QA_WORKSHOP_ID \}\}/);
    const uses = job(text, 'deploy').match(/QA_SHA256_WORKSHOP_ID: \$\{\{ needs\.qa-huellas\.outputs\.workshop_id \}\}/g) ?? [];
    assert.equal(uses.length, 2, 'validar configuración y configurar, migrar y publicar');
  });

  it('el vigilante revisa la configuración con el taller del entorno (QA_WORKSHOP_ID, D-063)', () => {
    assert.match(flow('vigilar-respaldo-produccion.yml'), /PROD_WORKSHOP_ID: \$\{\{ secrets\.QA_WORKSHOP_ID \}\}/);
  });

  it('QA exige QA_WORKSHOP_ID como error, no como SKIP, y lo pone en la copia de despliegue', () => {
    const text = flow('deploy-qa.yml');
    const configuration = job(text, 'configuration');
    assert.match(configuration, /QA_WORKSHOP_ID: \$\{\{ secrets\.QA_WORKSHOP_ID \}\}/);
    assert.match(configuration, /::error::Falta QA_WORKSHOP_ID/);
    assert.match(configuration, /exit 1/);
    const deploy = job(text, 'deploy');
    assert.match(deploy, /QA_WORKSHOP_ID: \$\{\{ secrets\.QA_WORKSHOP_ID \}\}/);
    assert.match(deploy, /config\.main !== 'src\/isolated\.ts'/);
    assert.match(deploy, /config\.vars\.WORKSHOP_ID = env\.QA_WORKSHOP_ID;/);
    assert.ok(deploy.indexOf('QA_WORKSHOP_ID ??') < deploy.indexOf("writeFileSync('wrangler.deploy.jsonc'"), 'valida antes de escribir la copia');
  });
});

// Revisión adversarial de #552: /health y / responden antes de guardIsolatedWorkshop, así que solo la API muestra
// marcas del taller sin sembrar. Se ejecuta la función probe_api de cada flujo con un curl falso.
describe('Sonda de la API del taller tras publicar (#552)', () => {
  /** Runs the workflow's probe_api against a fake curl answering status and body; true when the probe passes. */
  const runProbe = (text, originVar, status, body) => {
    const fn = text.match(/^( *)probe_api\(\) \{\n[\s\S]*?^\1\}$/m);
    assert.ok(fn, 'falta probe_api');
    const dir = mkdtempSync(join(tmpdir(), 'sonda-'));
    const script = [
      'curl() { local out=""; while [[ $# -gt 0 ]]; do [[ $1 == --output ]] && out=$2; shift; done;',
      '  printf "%s" "$SONDA_BODY" > "$out"; printf "%s" "$SONDA_STATUS"; }',
      `${originVar}=https://taller-ficticio.example`,
      fn[0].replace(/^ +/gm, ''),
      `probe_api "${dir}/api"`,
    ].join('\n');
    const run = spawnSync('bash', ['-c', script], { env: { ...process.env, SONDA_STATUS: status, SONDA_BODY: body } });
    return run.status === 0;
  };
  const flows = [
    ['deploy-qa.yml', 'qa_origin'],
    ['deploy-produccion.yml', 'origin'],
  ];

  for (const [name, originVar] of flows) {
    it(`${name}: exige 401 unauthenticated en /api/v1/account`, () => {
      const text = flow(name);
      assert.match(text, /probe_api\(\) \{[\s\S]*?\/api\/v1\/account"\) == 401 \]\]/);
      assert.equal(runProbe(text, originVar, '401', '{"error":"unauthenticated"}'), true);
      assert.equal(runProbe(text, originVar, '500', '{"error":"server_error"}'), false, '500 del guard');
      assert.equal(runProbe(text, originVar, '401', '{"error":"device_revoked"}'), false, 'otro 401');
      assert.equal(runProbe(text, originVar, '200', '{"error":"unauthenticated"}'), false, 'otro estado');
    });

    it(`${name}: la sonda de la API está en la verificación, antes del rollback`, () => {
      const text = flow(name);
      const check = text.indexOf('&& probe_api "$temporary/api"');
      assert.ok(check > 0, 'probe_api entra en la condición de la verificación');
      assert.ok(check < text.indexOf('wrangler rollback "$previous"'), 'un fallo de la sonda llega al rollback');
    });
  }
});

// Revisión del orquestador (#552): las marcas E-443 se siembran en el despliegue, después de migrar y antes de publicar.
describe('Siembra de las marcas E-443 en el despliegue (#552)', () => {
  for (const [name, call] of [
    ['deploy-qa.yml', 'node scripts/produccion.mjs sembrar-marcas --config "$config" >>"$GITHUB_STEP_SUMMARY"'],
    ['deploy-produccion.yml', 'produccion sembrar-marcas | tee -a "$GITHUB_STEP_SUMMARY"'],
  ]) {
    it(`${name}: siembra tras las migraciones y antes de wrangler deploy, y un fallo corta sin publicar`, () => {
      const deploy = job(flow(name), 'deploy');
      const at = deploy.indexOf(`if ! ${call}; then`);
      assert.ok(at > 0, 'falta la siembra con su comprobación');
      assert.ok(deploy.indexOf('migrations apply DB --remote') < at, 'después de migrar');
      assert.ok(at < deploy.indexOf('if wrangler deploy >'), 'antes de publicar');
      assert.match(deploy.slice(at, at + 400), /El Worker no se publicó\."\n\s+exit 1/);
    });
  }

  it('producción usa pipefail para que tee no tape el fallo', () => {
    assert.match(job(flow('deploy-produccion.yml'), 'deploy'), /set -uo pipefail/);
  });
});

// Encargo del orquestador (#552): la web de QA enciende los flujos v1.17 del taller; el APK de QA no cambia.
describe('Web de QA con los flujos v1.17 del taller (#552)', () => {
  const step = () => {
    const text = flow('deploy-qa.yml');
    const start = text.indexOf('- name: Exportar web para QA');
    assert.ok(start > 0, 'falta el paso de exportación');
    const rest = text.slice(start + 1);
    return text.slice(start, start + 1 + rest.indexOf('\n      - name:'));
  };

  it('pone el taller en los cuatro selectores públicos con APP_VARIANT=aislado, sin modo sin cuenta, bienvenida ni arte privado', () => {
    const text = step();
    assert.match(text, /QA_WORKSHOP_ID: \$\{\{ secrets\.QA_WORKSHOP_ID \}\}/);
    assert.match(text, /set -euo pipefail/);
    assert.match(text, /export APP_VARIANT=aislado WORKSHOP_ID="\$QA_WORKSHOP_ID"/);
    for (const name of ['WORKSHOP_ID', 'ENTRY_WORKSHOP', 'QUOTE_WORKSHOP', 'STORAGE_WORKSHOP']) {
      assert.match(text, new RegExp(`EXPO_PUBLIC_${name}="\\$QA_WORKSHOP_ID"`), name);
    }
    // #592: sin cuenta, la web abre la entrada v1.17, igual que el laboratorio; nunca el espacio local de la app anterior.
    assert.ok(!/EXPO_PUBLIC_GUEST_WORKSHOP=/.test(text.replace(/^\s*#.*$/gm, '')), 'la producción no enciende el modo sin cuenta');
    assert.match(text, /unset EXPO_PUBLIC_GUEST_WORKSHOP/);
    assert.ok(!/EXPO_PUBLIC_WELCOME_WORKSHOP=|MACA_ENTRY_ART_DIR/.test(text.replace(/^\s*#.*$/gm, '')), 'el arte de bienvenida es privado (E-467)');
    assert.ok(text.indexOf('::error::Falta QA_WORKSHOP_ID') < text.indexOf('npm run export:web'), 'valida antes de exportar');
  });

  it('el paquete que calcula el paso es el que app.config.js acepta para la web aislada', () => {
    const snippet = step().match(/WORKSHOP_PACKAGE=\$\(node -e '([^']+)'\)/)?.[1];
    assert.ok(snippet, 'falta el cálculo del paquete');
    const env = {
      ...process.env,
      WORKSHOP_ID: 'taller-ficticio-qa',
      EXPO_PUBLIC_WORKSHOP_ID: 'taller-ficticio-qa',
      EXPO_PUBLIC_API_URL: 'https://worker-ficticio-qa.subdominio-ficticio.workers.dev',
      EXPO_PUBLIC_FIREBASE_API_KEY: 'LlaveFicticiaWebQa',
    };
    const run = spawnSync(process.execPath, ['-e', snippet], { env, encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const { applyVariant, PRODUCTION_ID } = createRequire(import.meta.url)(join(ROOT, 'product', 'app', 'app.config.js'));
    const base = { android: { package: PRODUCTION_ID }, ios: { bundleIdentifier: PRODUCTION_ID } };
    const config = applyVariant(base, 'aislado', { ...env, WORKSHOP_PACKAGE: run.stdout });
    assert.equal(config.android.package, run.stdout);
    assert.throws(() => applyVariant(base, 'aislado', { ...env, WORKSHOP_PACKAGE: `${run.stdout}0` }), /WORKSHOP_PACKAGE/);
  });

  it('el APK de QA no cambia: sigue en APP_VARIANT=qa y sin selectores del taller', () => {
    const text = flow('release-apk.yml');
    assert.match(text, /APP_VARIANT: qa/);
    assert.ok(!/WORKSHOP/.test(text), 'release-apk.yml no lleva variables del taller');
  });
});

// Minor de la revisión de #552: QA comprueba que la página sirve el paquete de esta exportación, como producción.
describe('Sonda de la página de QA con el paquete nuevo', () => {
  it('lee el paquete antes de migrar y la verificación lo exige en la página, sin caché', () => {
    const deploy = job(flow('deploy-qa.yml'), 'deploy');
    const read = deploy.indexOf('bundle=$(node scripts/produccion.mjs revisar-exportacion --dist ../app/dist)');
    assert.ok(read > 0, 'falta leer el paquete de la exportación');
    assert.ok(read < deploy.indexOf('migrations apply DB --remote'), 'antes de migrar');
    assert.match(deploy.slice(read, read + 300), /No se migró nada\."\n\s+exit 1/);
    assert.match(deploy, /probe "\/\?sonda=\$GITHUB_RUN_ID-\$attempt" "\$temporary\/page"/);
    assert.match(deploy, /--header 'Cache-Control: no-cache' --output "\$output" --write-out '%\{http_code\}' "\$qa_origin\$path"/);
    const check = deploy.indexOf('&& grep -qF "$bundle" "$temporary/page"');
    assert.ok(check > 0 && check < deploy.indexOf('wrangler rollback "$previous"'), 'un paquete viejo llega al rollback');
  });
});

// D-063 (#65): el entorno «qa» es la producción del taller. Se publica solo a mano, el APK de QA no cambia,
// el vigilante lee «qa» con sus secretos QA_* y los flujos de producción quedan de reserva sin borrarse.
describe('QA es la producción del taller (D-063)', () => {
  /** The `on:` block of a workflow, up to the next top-level key. */
  const triggers = (text) => {
    const start = text.search(/^on:\s*$/m);
    assert.ok(start >= 0, 'falta el bloque on:');
    const rest = text.slice(start + 3);
    const next = rest.search(/^\S/m);
    return next < 0 ? text.slice(start) : text.slice(start, start + 3 + next);
  };

  it('deploy-qa no corre en push: solo workflow_dispatch, desde main', () => {
    const text = flow('deploy-qa.yml');
    const on = triggers(text);
    assert.match(on, /^ {2}workflow_dispatch:/m);
    assert.ok(!/^ {2}(push|pull_request|pull_request_target|schedule|workflow_run|release):/m.test(on), 'ningún disparador automático');
    assert.ok(!/branches:/.test(on) && !/paths:/.test(on), 'sin filtros de push');
    assert.match(job(text, 'configuration'), /if: github\.ref == 'refs\/heads\/main'/);
    assert.match(job(text, 'deploy'), /if: github\.ref == 'refs\/heads\/main' && needs\.configuration\.outputs\.ready == 'true'/);
  });

  it('el nombre visible es «Publicar taller (producción)» y los secretos siguen siendo QA_*', () => {
    const text = flow('deploy-qa.yml');
    assert.match(text, /^name: Publicar taller \(producción\)$/m);
    assert.ok(!/secrets\.PROD_/.test(text), 'no usa secretos de la producción de reserva');
    assert.match(job(text, 'deploy'), /environment: qa/);
    assert.match(job(text, 'deploy'), /QA_WORKER_NAME: \$\{\{ secrets\.QA_WORKER_NAME \}\}/);
  });

  it('las sondas y el rollback siguen en la publicación', () => {
    const deploy = job(flow('deploy-qa.yml'), 'deploy');
    assert.match(deploy, /probe_api "\$temporary\/api"/);
    assert.match(deploy, /wrangler rollback "\$previous" --yes/);
  });

  it('el APK de QA sigue sin cambios: mismo nombre, disparadores, variante y sin el taller', () => {
    const text = flow('release-apk.yml');
    assert.match(text, /^name: Publicar APK de vista previa/m);
    assert.match(text, /APP_VARIANT: qa/);
    assert.ok(!/WORKSHOP|D-063|Publicar taller/.test(text), 'release-apk.yml no cambia con D-063');
  });

  it('el vigilante lee el entorno «qa» con secretos QA_* y su propia variable', () => {
    const text = flow('vigilar-respaldo-produccion.yml');
    const check = job(text, 'check');
    assert.match(check, /environment: qa/);
    assert.match(check, /if: vars\.RESPALDO_TALLER_ACTIVO == 'true' && !inputs\.probar_aviso/);
    assert.ok(!/secrets\.PROD_/.test(check), 'sin secretos PROD_*');
    for (const [name, secret] of [
      ['PROD_WORKER_NAME', 'QA_WORKER_NAME'],
      ['PROD_KV_NAMESPACE_ID', 'QA_KV_NAMESPACE_ID'],
      ['PROD_FIREBASE_PROJECT_ID', 'QA_FIREBASE_PROJECT_ID'],
      ['PROD_BACKUP_PUBLIC_JWK', 'QA_BACKUP_PUBLIC_JWK'],
      ['PROD_WORKSHOP_ID', 'QA_WORKSHOP_ID'],
    ]) {
      assert.match(check, new RegExp(`${name}: \\$\\{\\{ secrets\\.${secret} \\}\\}`));
    }
  });

  it('los flujos de producción se conservan como reserva', () => {
    for (const name of ['deploy-produccion.yml', 'apk-produccion.yml']) {
      const text = flow(name);
      assert.match(text, /# RESERVA \(D-063, #65\)/, `${name} anota la reserva`);
      assert.match(triggers(text), /workflow_dispatch:/);
      assert.match(text, /inputs\.confirmar == 'produccion'/);
    }
  });
});

// Encargo del orquestador (D-063): «Publicar taller (producción)» pone BACKUP_PUBLIC_JWK desde QA_BACKUP_PUBLIC_JWK,
// como deploy-produccion.yml con PROD_BACKUP_PUBLIC_JWK. Sin la llave el cron escribe sin_llave: falta = error.
describe('Llave pública del respaldo al publicar el taller (D-063)', () => {
  const text = flow('deploy-qa.yml');
  const call = 'if ! node scripts/produccion.mjs llave-taller --config "$config" >>"$GITHUB_STEP_SUMMARY"; then';

  it('la configuración exige QA_BACKUP_PUBLIC_JWK como error, no como SKIP', () => {
    const configuration = job(text, 'configuration');
    assert.match(configuration, /QA_BACKUP_PUBLIC_JWK: \$\{\{ secrets\.QA_BACKUP_PUBLIC_JWK \}\}/);
    const loop = configuration.match(/for name in ([^;]+);/);
    assert.ok(loop, 'falta la lista de secretos que dan SKIP');
    assert.ok(!loop[1].includes('QA_BACKUP_PUBLIC_JWK'), 'una llave ausente no puede ser SKIP');
    const missing = configuration.indexOf('elif [[ -z "${QA_BACKUP_PUBLIC_JWK//[[:space:]]/}" ]]; then');
    assert.ok(missing > 0, 'falta la comprobación de la llave');
    assert.match(configuration.slice(missing, missing + 400), /::error::Falta QA_BACKUP_PUBLIC_JWK[\s\S]*?exit 1/);
    assert.ok(missing < configuration.indexOf('echo "ready=true"'), 'antes de dar la configuración por lista');
  });

  it('la publicación lee el secreto del entorno qa y nunca el de la producción de reserva', () => {
    const deploy = job(text, 'deploy');
    assert.match(deploy, /environment: qa/);
    assert.match(deploy, /QA_BACKUP_PUBLIC_JWK: \$\{\{ secrets\.QA_BACKUP_PUBLIC_JWK \}\}/);
    assert.ok(!/PROD_BACKUP_PUBLIC_JWK/.test(text.replace(/^\s*#.*$/gm, '')), 'no usa la llave de la reserva');
    assert.ok(!/config\.vars\.BACKUP_PUBLIC_JWK\s*=/.test(deploy), 'la llave sale limpia del script, no se copia tal cual');
  });

  it('comprueba y pone la llave antes de empaquetar y de migrar; si falla, no migra', () => {
    const deploy = job(text, 'deploy');
    const at = deploy.indexOf(call);
    assert.ok(at > 0, 'falta llave-taller con su comprobación');
    assert.ok(deploy.indexOf("writeFileSync('wrangler.deploy.jsonc'") < at, 'después de armar la copia');
    for (const later of ['wrangler deploy --dry-run', 'd1 migrations list DB --remote', 'd1 migrations apply DB --remote', 'sembrar-marcas', 'if wrangler deploy >']) {
      assert.ok(at < deploy.indexOf(later), `antes de ${later}`);
    }
    assert.match(deploy.slice(at, at + 400), /No se migró nada\."\n\s+exit 1/);
  });

  it('no enciende el vigilante: RESPALDO_TALLER_ACTIVO no se toca al publicar', () => {
    assert.ok(!/vars\.RESPALDO_TALLER_ACTIVO/.test(text));
    assert.match(flow('vigilar-respaldo-produccion.yml'), /if: vars\.RESPALDO_TALLER_ACTIVO == 'true' && !inputs\.probar_aviso/);
  });

  describe('produccion.mjs llave-taller', () => {
    let publicJwk;
    let canonical;
    let privateJwk;
    let shortJwk;
    let main;
    const base = { name: 'worker-ficticio', vars: { FIREBASE_PROJECT_ID: 'firebase-ficticio', WORKSHOP_ID: 'taller-ficticio' } };
    const work = mkdtempSync(join(tmpdir(), 'llave-taller-'));
    const copy = (name) => {
      const path = join(work, name);
      writeFileSync(path, JSON.stringify(base), { mode: 0o600 });
      return path;
    };
    const capture = () => {
      const lines = [];
      return { lines, print: (line) => lines.push(line) };
    };

    before(async () => {
      ({ main } = await import('./produccion.mjs'));
      const algorithm = { name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
      const pair = await crypto.subtle.generateKey(algorithm, true, ['wrapKey', 'unwrapKey']);
      publicJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey));
      const { n, e } = JSON.parse(publicJwk);
      canonical = JSON.stringify({ kty: 'RSA', n, e, alg: 'RSA-OAEP-256' });
      privateJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey));
      const small = await crypto.subtle.generateKey({ ...algorithm, modulusLength: 2048 }, true, ['wrapKey', 'unwrapKey']);
      shortJwk = JSON.stringify(await crypto.subtle.exportKey('jwk', small.publicKey));
    });
    after(() => rmSync(work, { recursive: true, force: true }));

    it('pone la llave limpia en vars y conserva lo demás; imprime solo la huella', async () => {
      const path = copy('ok.json');
      const out = capture();
      assert.equal(await main(['llave-taller', '--config', path], { env: { QA_BACKUP_PUBLIC_JWK: `  ${publicJwk}\n` }, print: out.print }), 0);
      const written = JSON.parse(readFileSync(path, 'utf8'));
      assert.equal(written.vars.BACKUP_PUBLIC_JWK, canonical);
      assert.equal(written.vars.WORKSHOP_ID, 'taller-ficticio');
      assert.equal(written.vars.FIREBASE_PROJECT_ID, 'firebase-ficticio');
      assert.equal(written.name, 'worker-ficticio');
      assert.equal(out.lines.length, 1);
      assert.match(out.lines[0], /^PASS llave pública de respaldo del taller \(QA_BACKUP_PUBLIC_JWK\)\. Huella: [A-Za-z0-9_-]{43}$/);
      assert.ok(!out.lines[0].includes(JSON.parse(publicJwk).n), 'no imprime la llave');
    });

    for (const [label, env, reason] of [
      ['sin el secreto', {}, /falta QA_BACKUP_PUBLIC_JWK$/],
      ['con el secreto en blanco', { QA_BACKUP_PUBLIC_JWK: '  \n' }, /falta QA_BACKUP_PUBLIC_JWK$/],
      ['con la llave privada', 'privada', /QA_BACKUP_PUBLIC_JWK trae la parte privada \(d,p,q,dp,dq,qi\); usa solo la llave pública$/],
      ['con una llave corta', 'corta', /QA_BACKUP_PUBLIC_JWK no es válida: el Worker no la acepta/],
      ['con texto que no es JSON', { QA_BACKUP_PUBLIC_JWK: 'no-es-json' }, /QA_BACKUP_PUBLIC_JWK no es válida: no es JSON$/],
    ]) {
      it(`falla ${label}, sin tocar la copia ni mostrar la llave`, async () => {
        const values = env === 'privada' ? { QA_BACKUP_PUBLIC_JWK: privateJwk } : env === 'corta' ? { QA_BACKUP_PUBLIC_JWK: shortJwk } : env;
        const path = copy(`falla-${label.replace(/\W+/g, '-')}.json`);
        const before = readFileSync(path, 'utf8');
        const out = capture();
        assert.equal(await main(['llave-taller', '--config', path], { env: values, print: out.print }), 1);
        assert.equal(readFileSync(path, 'utf8'), before, 'la copia queda igual');
        assert.equal(out.lines.length, 1);
        assert.match(out.lines[0], /^FAIL llave pública de respaldo del taller: /);
        assert.match(out.lines[0], reason);
        if (env === 'privada') {
          for (const part of ['d', 'p', 'q']) assert.ok(!out.lines[0].includes(JSON.parse(privateJwk)[part]), `no imprime ${part}`);
        }
      });
    }

    it('falla si la copia de despliegue no existe o no es JSON', async () => {
      const out = capture();
      assert.equal(await main(['llave-taller', '--config', join(work, 'no-existe.json')], { env: { QA_BACKUP_PUBLIC_JWK: publicJwk }, print: out.print }), 1);
      assert.match(out.lines[0], /no se pudo leer la copia de despliegue$/);
      const broken = join(work, 'rota.json');
      writeFileSync(broken, '{ esto no');
      assert.equal(await main(['llave-taller', '--config', broken], { env: { QA_BACKUP_PUBLIC_JWK: publicJwk }, print: out.print }), 1);
      assert.match(out.lines[1], /la copia de despliegue no es JSON$/);
      assert.equal(readFileSync(broken, 'utf8'), '{ esto no');
    });

    it('exige --config', async () => {
      await assert.rejects(main(['llave-taller'], { env: { QA_BACKUP_PUBLIC_JWK: publicJwk }, print: () => {} }), /falta_opcion:--config/);
    });
  });
});

// Re-revisión v2 de #565: la web del taller sabe dónde está la landing (N4) y la publicación avisa, sin fallar, si falta
// el secreto del límite por visitante de Mi página (N3). Solo nombres de secretos, nunca valores.
describe('Mi página al publicar el taller (#565, N3 y N4)', () => {
  const text = flow('deploy-qa.yml');
  const deploy = job(text, 'deploy');

  it('la exportación fija EXPO_PUBLIC_LANDING_URL con la landing pública que la app usa de respaldo', () => {
    const start = text.indexOf('- name: Exportar web para QA');
    const step = text.slice(start, text.indexOf('\n      - name:', start + 1));
    const line = step.match(/^\s*export EXPO_PUBLIC_LANDING_URL="([^"]+)"$/m);
    assert.ok(line, 'falta EXPO_PUBLIC_LANDING_URL junto a las otras EXPO_PUBLIC_*');
    const landing = readFileSync(join(ROOT, 'product', 'app', 'src', 'page', 'landingUrl117.ts'), 'utf8');
    assert.equal(line[1], landing.match(/LANDING_URL_DEFAULT_117 = '([^']+)'/)?.[1]);
    assert.equal(line[1], 'https://maca-floreria.pages.dev/');
    assert.ok(step.indexOf('EXPO_PUBLIC_LANDING_URL') < step.indexOf('npm run export:web'), 'antes de exportar');
  });

  /** Runs the workflow's check with a fake wrangler; returns the log and the step summary. */
  const runCheck = (wranglerBody) => {
    const start = deploy.indexOf('          proxy_secret="?"');
    assert.ok(start > 0, 'falta la comprobación de PUBLIC_PAGE_PROXY_SECRET');
    const end = deploy.indexOf('          fi\n', deploy.indexOf('elif [[ "$proxy_secret" != "si" ]]', start)) + '          fi\n'.length;
    const block = deploy.slice(start, end).replace(/^ {10}/gm, '');
    const dir = mkdtempSync(join(tmpdir(), 'secreto-pagina-'));
    try {
      const summary = join(dir, 'resumen');
      writeFileSync(summary, '');
      const script = ['set -eo pipefail', `temporary=${JSON.stringify(dir.replace(/\\/g, '/'))}`, `wrangler() { ${wranglerBody}; }`, block, 'echo FIN'].join('\n');
      const run = spawnSync('bash', ['-c', script], { env: { ...process.env, GITHUB_STEP_SUMMARY: summary }, encoding: 'utf8' });
      return { status: run.status, out: `${run.stdout}${run.stderr}`, summary: readFileSync(summary, 'utf8') };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };

  it('con el secreto no dice nada; sin él, o sin poder leer la lista, avisa y la publicación sigue', () => {
    const present = runCheck(`printf '%s' '[{"name":"BACKUP_PUBLIC_JWK","type":"secret_text"},{"name":"PUBLIC_PAGE_PROXY_SECRET","type":"secret_text"}]'`);
    assert.equal(present.status, 0, present.out);
    assert.ok(!/::warning::/.test(present.out), present.out);
    assert.match(present.out, /FIN/);

    const missing = runCheck(`printf '%s' '[{"name":"BACKUP_PUBLIC_JWK","type":"secret_text"}]'`);
    assert.equal(missing.status, 0, missing.out);
    assert.match(missing.out, /::warning::Falta PUBLIC_PAGE_PROXY_SECRET en el Worker/);
    assert.match(missing.out, /FIN/);
    assert.match(missing.summary, /AVISO: falta PUBLIC_PAGE_PROXY_SECRET/);

    for (const body of ['return 1', `printf '%s' 'no es json'`]) {
      const unknown = runCheck(body);
      assert.equal(unknown.status, 0, unknown.out);
      assert.match(unknown.out, /::warning::No se pudo comprobar si existe PUBLIC_PAGE_PROXY_SECRET/);
      assert.match(unknown.out, /FIN/);
    }
  });

  it('va antes de migrar y no imprime la lista de secretos', () => {
    const at = deploy.indexOf('wrangler secret list --format json >"$temporary/secret-names" 2>/dev/null');
    assert.ok(at > 0);
    assert.ok(at < deploy.indexOf('migrations apply DB --remote'));
    assert.ok(!/cat "\$temporary\/secret-names"|secret put/.test(deploy), 'ni muestra la lista ni crea secretos');
  });
});
