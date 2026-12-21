// Comprobaciones de texto de los flujos de producción (#65, segunda revisión de Orquestador). No hay un lector
// de YAML en las dependencias, así que se revisa el texto de cada paso. Cada prueba falla con los flujos de 17af3da.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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
/** Posición del deploy real, con o sin --secrets-file, sin aceptar dry-run. */
const deployAt = (text) => {
  const match = /if wrangler deploy(?: "\$\{deploy_args\[@\]\}")? >/.exec(text);
  assert.ok(match, 'falta el deploy real');
  return match.index;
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
      assert.ok(at < deployAt(deploy), 'antes de publicar');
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

  it('pone el taller en los cuatro selectores públicos con APP_VARIANT=aislado y sin modo sin cuenta; el arte se activa con QA_ENTRY_ART_KV_ID', () => {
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
    // #569: el arte de bienvenida es privado (E-467) y solo entra con el secreto dedicado del entorno qa.
    assert.match(text, /QA_ENTRY_ART_KV_ID: \$\{\{ secrets\.QA_ENTRY_ART_KV_ID \}\}/);
    assert.match(text, /unset MACA_ENTRY_ART_DIR EXPO_PUBLIC_WELCOME_WORKSHOP/);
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

  it('#628 conserva la sonda exacta de paquete y API junto a las entradas exclusivas de pedidos', () => {
    const text = flow('deploy-qa.yml');
    const deploy = job(text, 'deploy');
    assert.match(text, /^ {6}preparar_pedidos:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {6}activar_pedidos:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(deploy, /&& grep -qF "\$bundle" "\$temporary\/page" \\\n\s+&& probe_api "\$temporary\/api"/);
    assert.ok(deploy.indexOf('probe_api "$temporary/api"') < deploy.indexOf('wrangler rollback "$previous"'));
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
    for (const later of ['wrangler deploy --dry-run', 'd1 migrations list DB --remote', 'd1 migrations apply DB --remote', 'sembrar-marcas']) {
      assert.ok(at < deploy.indexOf(later), `antes de ${later}`);
    }
    assert.ok(at < deployAt(deploy), 'antes de if wrangler deploy >');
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

// #569: arte autorizado de Bienvenida en la exportación web de QA (D-063). Todo es ficticio: curl y npm falsos,
// bytes sintéticos y una carpeta temporal por corrida; no hay claves ni medios reales.
describe('Arte de Bienvenida en la exportación web de QA (#569)', () => {
  const text = flow('deploy-qa.yml');
  const exportStep = () => {
    const start = text.indexOf('- name: Exportar web para QA');
    assert.ok(start > 0, 'falta el paso de exportación');
    const rest = text.slice(start + 1);
    return text.slice(start, start + 1 + rest.indexOf('\n      - name:'));
  };
  const exportScript = () => {
    const block = exportStep();
    const marker = '        run: |\n';
    const at = block.indexOf(marker);
    assert.ok(at > 0, 'falta run en la exportación');
    return block.slice(at + marker.length).replace(/^ {10}/gm, '');
  };
  const ACCOUNT = 'b'.repeat(32);
  const KV = 'a'.repeat(32);
  const TOKEN = 'token-ficticio-no-real';
  const PHOTO = Buffer.from('foto-ficticia-569');
  const FLOWER = Buffer.from('<svg>flor-ficticia-569</svg>');
  const CURL_STDERR = 'stderr-confidencial-token-ficticio';
  const PHOTO_URL = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/storage/kv/namespaces/${KV}/values/entry-art%2Fphoto.webp`;
  const FLOWER_URL = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/storage/kv/namespaces/${KV}/values/entry-art%2Fflower.svg`;
  const work = mkdtempSync(join(tmpdir(), 'maca-export-art-'));
  after(() => rmSync(work, { recursive: true, force: true }));

  const runExport = (overrides = {}) => {
    const dir = mkdtempSync(join(work, 'run-'));
    const runnerTemp = join(dir, 'runner-temp');
    mkdirSync(runnerTemp);
    const summary = join(dir, 'summary.md');
    writeFileSync(summary, '');
    const log = join(dir, 'fake.log');
    const authLog = join(dir, 'fake-auth.log');
    const envOut = join(dir, 'expo-env');
    mkdirSync(envOut);
    const script = [
      'curl() {',
      '  local output="" url="" header=""',
      '  while (($#)); do',
      '    case "$1" in',
      '      --output|-o) output=$2; shift 2 ;;',
      '      --header|-H) header=$2; shift 2 ;;',
      '      --max-time) shift 2 ;;',
      '      --silent|--fail) shift ;;',
      '      *) url=$1; shift ;;',
      '    esac',
      '  done',
      '  printf "curl %s\\n" "$url" >> "$FAKE_LOG"',
      '  printf "%s\\n" "$header" >> "$FAKE_AUTH_LOG"',
      '  printf "%s" "$FAKE_CURL_STDERR" >&2',
      '  case "$url" in',
      '    */values/entry-art%2Fphoto.webp)',
      '      if [[ "$FAKE_PHOTO_STATUS" != 0 ]]; then return "$FAKE_PHOTO_STATUS"; fi',
      '      printf "%s" "$FAKE_PHOTO_B64" > "$output" ;;',
      '    */values/entry-art%2Fflower.svg)',
      '      if [[ "$FAKE_FLOWER_STATUS" != 0 ]]; then return "$FAKE_FLOWER_STATUS"; fi',
      '      printf "%s" "$FAKE_FLOWER_B64" > "$output" ;;',
      '    *) return 98 ;;',
      '  esac',
      '}',
      'npm() {',
      '  printf "npm %s\\n" "$*" >> "$FAKE_LOG"',
      '  {',
      '    for name in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID QA_ENTRY_ART_KV_ID MACA_ENTRY_ART_DIR EXPO_PUBLIC_WELCOME_WORKSHOP APP_VARIANT WORKSHOP_ID; do',
      '      if [[ -v "$name" ]]; then printf "%s=set:%s\\n" "$name" "${!name}"; else printf "%s=unset\\n" "$name"; fi',
      '    done',
      '  } > "$FAKE_ENV_OUT/env.txt"',
      '  if [[ -n "${MACA_ENTRY_ART_DIR:-}" ]]; then',
      '    cp -- "$MACA_ENTRY_ART_DIR/photo.webp" "$FAKE_ENV_OUT/photo.webp"',
      '    cp -- "$MACA_ENTRY_ART_DIR/flower.svg" "$FAKE_ENV_OUT/flower.svg"',
      '  fi',
      '  if [[ "${FAKE_RUN_READER:-}" == "1" ]]; then',
      '    node -e \'try { require(process.env.FAKE_ENTRY_ART_READER).readEntryArt(process.env); } catch { process.exit(1); }\' || return 1',
      '  fi',
      '  return "${FAKE_NPM_STATUS:-0}"',
      '}',
      exportScript(),
    ].join('\n');
    const scriptFile = join(dir, 'run.sh');
    writeFileSync(scriptFile, script);
    const env = { ...process.env };
    for (const name of [
      'MACA_ENTRY_ART_DIR',
      'EXPO_PUBLIC_WELCOME_WORKSHOP',
      'CLOUDFLARE_API_TOKEN',
      'CLOUDFLARE_ACCOUNT_ID',
      'QA_ENTRY_ART_KV_ID',
      'QA_WORKSHOP_ID',
      'WORKSHOP_ID',
      'APP_VARIANT',
      'EXPO_PUBLIC_WORKSHOP_ID',
      'EXPO_PUBLIC_ENTRY_WORKSHOP',
      'EXPO_PUBLIC_QUOTE_WORKSHOP',
      'EXPO_PUBLIC_STORAGE_WORKSHOP',
      'EXPO_PUBLIC_GUEST_WORKSHOP',
    ]) delete env[name];
    Object.assign(env, {
      GITHUB_STEP_SUMMARY: summary,
      RUNNER_TEMP: runnerTemp,
      QA_WORKSHOP_ID: 'taller-ficticio',
      EXPO_PUBLIC_API_URL: 'https://worker-ficticio.example',
      EXPO_PUBLIC_FIREBASE_API_KEY: 'LlaveFicticiaWebQa',
      EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117: 'false',
      ACTIVAR_PRESENTACIONES: 'false',
      PREPARAR_PEDIDOS: 'false',
      ACTIVAR_PEDIDOS: 'false',
      QA_ENTRY_ART_KV_ID: KV,
      CLOUDFLARE_API_TOKEN: TOKEN,
      CLOUDFLARE_ACCOUNT_ID: ACCOUNT,
      FAKE_LOG: log,
      FAKE_AUTH_LOG: authLog,
      FAKE_ENV_OUT: envOut,
      FAKE_PHOTO_B64: PHOTO.toString('base64'),
      FAKE_FLOWER_B64: FLOWER.toString('base64'),
      FAKE_PHOTO_STATUS: '0',
      FAKE_FLOWER_STATUS: '0',
      FAKE_NPM_STATUS: '0',
      FAKE_CURL_STDERR: CURL_STDERR,
    });
    for (const [name, value] of Object.entries(overrides)) {
      if (value === undefined) delete env[name];
      else env[name] = String(value);
    }
    const result = spawnSync('bash', [scriptFile.replaceAll('\\', '/')], { encoding: 'utf8', cwd: dir, env });
    const readLines = (path) => (existsSync(path) ? readFileSync(path, 'utf8').trim().split('\n').filter(Boolean) : []);
    let expoEnv = null;
    if (existsSync(join(envOut, 'env.txt'))) {
      expoEnv = {};
      for (const line of readFileSync(join(envOut, 'env.txt'), 'utf8').split('\n')) {
        if (!line) continue;
        const eq = line.indexOf('=');
        const key = line.slice(0, eq);
        const value = line.slice(eq + 1);
        expoEnv[key] = value === 'unset' ? null : value.slice('set:'.length);
      }
    }
    return {
      ...result,
      runnerTemp,
      summary: readFileSync(summary, 'utf8'),
      calls: readLines(log),
      authHeaders: readLines(authLog),
      expoEnv,
      photo: existsSync(join(envOut, 'photo.webp')) ? readFileSync(join(envOut, 'photo.webp')) : null,
      flower: existsSync(join(envOut, 'flower.svg')) ? readFileSync(join(envOut, 'flower.svg')) : null,
      tempDirs: readdirSync(runnerTemp),
    };
  };

  it('ruta feliz: lee solo las dos claves, guarda antes de decodificar, expone carpeta y taller y limpia al salir', () => {
    const r = runExport();
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.deepEqual(r.calls, [`curl ${PHOTO_URL}`, `curl ${FLOWER_URL}`, 'npm run export:web']);
    assert.deepEqual(r.authHeaders, [`Authorization: Bearer ${TOKEN}`, `Authorization: Bearer ${TOKEN}`]);
    assert.ok(r.expoEnv, 'la exportación llamó a npm');
    assert.match(r.expoEnv.MACA_ENTRY_ART_DIR, /maca-entry-art\./);
    assert.equal(r.expoEnv.EXPO_PUBLIC_WELCOME_WORKSHOP, 'taller-ficticio');
    assert.equal(r.expoEnv.WORKSHOP_ID, 'taller-ficticio');
    for (const name of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'QA_ENTRY_ART_KV_ID']) {
      assert.equal(r.expoEnv[name], null, `${name} no llega a Expo`);
    }
    assert.deepEqual(r.photo, PHOTO, 'la foto se decodifica desde base64');
    assert.deepEqual(r.flower, FLOWER, 'el adorno se decodifica desde base64');
    assert.deepEqual(r.tempDirs, [], 'la carpeta temporal se borra al terminar');
    for (const output of [r.stdout, r.stderr, r.summary]) {
      assert.ok(!output.includes(TOKEN), 'no imprime el token');
      assert.ok(!output.includes(PHOTO.toString('base64')), 'no imprime el medio');
      assert.ok(!output.includes(r.runnerTemp), 'no imprime la ruta temporal');
      assert.ok(!output.includes(CURL_STDERR), 'silencia stderr de curl');
    }
  });

  it('secreto ausente: conserva la exportación sin arte y anota SKIP en el resumen sin leer KV', () => {
    for (const value of [undefined, '', '   ']) {
      const r = runExport({ QA_ENTRY_ART_KV_ID: value });
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.deepEqual(r.calls, ['npm run export:web']);
      assert.equal(r.expoEnv.MACA_ENTRY_ART_DIR, null);
      assert.equal(r.expoEnv.EXPO_PUBLIC_WELCOME_WORKSHOP, null);
      for (const name of ['CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ACCOUNT_ID', 'QA_ENTRY_ART_KV_ID']) {
        assert.equal(r.expoEnv[name], null, `${name} no llega a Expo`);
      }
      assert.match(r.summary, /^SKIP arte de Bienvenida: falta QA_ENTRY_ART_KV_ID/m);
      assert.deepEqual(r.tempDirs, []);
    }
  });

  it('con KV configurado exige KV y cuenta de 32 hex y token antes de descargar', () => {
    for (const [overrides, pattern] of [
      [{ QA_ENTRY_ART_KV_ID: 'g'.repeat(32) }, /QA_ENTRY_ART_KV_ID/],
      [{ QA_ENTRY_ART_KV_ID: 'a'.repeat(31) }, /QA_ENTRY_ART_KV_ID/],
      [{ CLOUDFLARE_ACCOUNT_ID: 'cuenta-ficticia' }, /CLOUDFLARE_ACCOUNT_ID/],
      [{ CLOUDFLARE_API_TOKEN: '   ' }, /CLOUDFLARE_API_TOKEN/],
    ]) {
      const r = runExport(overrides);
      assert.equal(r.status, 1);
      assert.deepEqual(r.calls, []);
      assert.match(r.stdout, pattern);
      assert.ok(!r.summary.includes('SKIP'));
      assert.deepEqual(r.tempDirs, []);
    }
  });

  it('falla la descarga de la foto o del adorno: no exporta, normaliza el error y limpia temp', () => {
    for (const [failed, expectedCalls] of [
      [{ FAKE_PHOTO_STATUS: '22' }, [`curl ${PHOTO_URL}`]],
      [{ FAKE_FLOWER_STATUS: '22' }, [`curl ${PHOTO_URL}`, `curl ${FLOWER_URL}`]],
    ]) {
      const r = runExport(failed);
      assert.equal(r.status, 1);
      assert.deepEqual(r.calls, expectedCalls);
      assert.ok(!r.calls.includes('npm run export:web'));
      assert.match(r.stdout, /No se pudo descargar uno de los dos medios del arte de Bienvenida/);
      assert.deepEqual(r.tempDirs, [], 'limpia la carpeta temporal también al fallar');
      for (const output of [r.stdout, r.stderr, r.summary]) {
        assert.ok(!output.includes(TOKEN));
        assert.ok(!output.includes(PHOTO.toString('base64')));
        assert.ok(!output.includes(r.runnerTemp));
        assert.ok(!output.includes(CURL_STDERR));
      }
    }
  });

  it('arte inválido: base64 corrupto o el lector existente (talla/huella) cortan antes de exportar', () => {
    for (const [overrides, pattern] of [
      [{ FAKE_PHOTO_B64: 'no-es-base64!!!' }, /no es base64 válido/],
      [{ FAKE_FLOWER_B64: 'no-es-base64!!!' }, /no es base64 válido/],
    ]) {
      const r = runExport(overrides);
      assert.equal(r.status, 1);
      assert.ok(!r.calls.includes('npm run export:web'));
      assert.match(r.stdout, pattern);
      assert.deepEqual(r.tempDirs, []);
    }
    const reader = runExport({
      FAKE_RUN_READER: '1',
      FAKE_ENTRY_ART_READER: join(ROOT, 'product', 'app', 'scripts', 'entry-art-117.cjs'),
    });
    assert.equal(reader.status, 1, 'el lector entry-art-117 rechaza bytes sintéticos');
    assert.deepEqual(reader.calls, [`curl ${PHOTO_URL}`, `curl ${FLOWER_URL}`, 'npm run export:web']);
    assert.deepEqual(reader.tempDirs, [], 'limpia temp aunque falle la exportación');
    assert.ok(!reader.stdout.includes(reader.runnerTemp));
    assert.ok(!reader.stdout.includes(TOKEN));
  });

  it('taller: un QA_WORKSHOP_ID inválido corta antes de leer KV; el lector rechaza un taller distinto', () => {
    const r = runExport({ QA_WORKSHOP_ID: 'Taller_Invalido' });
    assert.equal(r.status, 1);
    assert.deepEqual(r.calls, []);
    assert.match(r.stdout, /Falta QA_WORKSHOP_ID/);
    assert.deepEqual(r.tempDirs, []);
    const { readEntryArt } = createRequire(import.meta.url)(join(ROOT, 'product', 'app', 'scripts', 'entry-art-117.cjs'));
    assert.throws(
      () => readEntryArt({
        MACA_ENTRY_ART_DIR: join(ROOT, 'arte-ficticio'),
        APP_VARIANT: 'aislado',
        WORKSHOP_ID: 'taller-ficticio',
        EXPO_PUBLIC_WORKSHOP_ID: 'taller-ficticio',
        EXPO_PUBLIC_ENTRY_WORKSHOP: 'taller-ficticio',
        EXPO_PUBLIC_WELCOME_WORKSHOP: 'otro-taller',
      }),
      /Arte de entrada no válido/,
    );
  });

  it('descarga solo en el job protegido de main: el secreto queda en el paso de exportación de deploy (environment qa)', () => {
    const deploy = job(text, 'deploy');
    const configuration = job(text, 'configuration');
    assert.match(deploy, /environment: qa/);
    assert.match(deploy, /if: github\.ref == 'refs\/heads\/main' && needs\.configuration\.outputs\.ready == 'true'/);
    assert.ok(!/QA_ENTRY_ART_KV_ID/.test(configuration), 'el job de configuración no lee el secreto de arte');
    const step = exportStep();
    assert.match(step, /QA_ENTRY_ART_KV_ID: \$\{\{ secrets\.QA_ENTRY_ART_KV_ID \}\}/);
    assert.match(step, /CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_API_TOKEN \}\}/);
    assert.match(step, /CLOUDFLARE_ACCOUNT_ID: \$\{\{ secrets\.CLOUDFLARE_ACCOUNT_ID \}\}/);
    assert.equal((text.match(/secrets\.QA_ENTRY_ART_KV_ID/g) ?? []).length, 1, 'solo el paso de exportación usa el secreto');
    const downloadAt = deploy.indexOf('https://api.cloudflare.com/client/v4/accounts/');
    assert.ok(downloadAt > 0, 'la descarga usa la API oficial de Cloudflare');
    assert.ok(deploy.indexOf('- name: Exportar web para QA') < downloadAt);
    assert.ok(downloadAt < deploy.indexOf('- name: Configurar, migrar y publicar'));
    for (const name of ['release-apk.yml', 'deploy-produccion.yml', 'apk-produccion.yml', 'vigilar-respaldo-produccion.yml']) {
      assert.ok(!/QA_ENTRY_ART_KV_ID|entry-art%2F|MACA_ENTRY_ART_DIR/.test(flow(name)), `${name} no descarga arte de QA`);
    }
  });
});
