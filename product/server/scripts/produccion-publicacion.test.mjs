// Auditoría de publicación (19 dic 2026): punto de regreso de Time Travel y respaldo antes de migrar en
// «Publicar taller (producción)» (M1), candado contra mapas de código en la exportación web (m5) y aviso de
// privacidad en el export (m2). Datos ficticios; nada toca Cloudflare.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, describe, it } from 'node:test';
import { exportBundle, main, sourceMapLeaks, timeTravelBookmark } from './produccion.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const flow = (name) => readFileSync(join(ROOT, '.github', 'workflows', name), 'utf8');
const work = mkdtempSync(join(tmpdir(), 'maca-publicacion-'));
after(() => rmSync(work, { recursive: true, force: true }));

const BOOKMARK = '00000085-0000024c-00004c6d-8e61117bf38d7adb71b934ebbf891683';
const OTHER = '00000080-ffffffff-00004c60-390376cb1c4dd679b74a19d19f5ca5be';
const RELEASE_SHA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const OTHER_RELEASE_SHA = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const CLUB_CORTE = '2026-12-20T12:00:00.000Z';
const OTHER_CLUB_CORTE = '2026-12-21T12:00:00.000Z';

/** A minimal Expo web export with the given extra files. */
const dist = (name, files = {}) => {
  const dir = join(work, name);
  const all = {
    'index.html': '<div id="root"></div><script src="/_expo/static/js/web/index-ficticio.js"></script>',
    '_expo/static/js/web/index-ficticio.js': 'console.log("ficticio");\n',
    ...files,
  };
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
};

describe('exportación web sin mapas de código (m5)', () => {
  it('una exportación limpia pasa y devuelve el paquete', () => {
    const dir = dist('limpia', { 'assets/fuente.woff2': 'x', 'sw.js': 'self.addEventListener("fetch", () => {});' });
    assert.deepEqual(sourceMapLeaks(dir), []);
    assert.equal(exportBundle(dir), '/_expo/static/js/web/index-ficticio.js');
  });

  it('falla con un archivo .map en cualquier carpeta', () => {
    const dir = dist('con-map', { '_expo/static/js/web/index-ficticio.js.map': '{}' });
    assert.deepEqual(sourceMapLeaks(dir), ['_expo/static/js/web/index-ficticio.js.map']);
    assert.throws(() => exportBundle(dir), /exportacion_invalida: la exportación trae mapas de código fuente/);
  });

  it('falla con un mapa en línea de más de 2 KB (revisión de #589)', () => {
    const inline = `//# sourceMappingURL=data:application/json;base64,${'A'.repeat(5000)}`;
    const dir = dist('mapa-en-linea', { '_expo/static/js/web/index-ficticio.js': `var a=1;\n${inline}\n` });
    assert.deepEqual(sourceMapLeaks(dir), ['_expo/static/js/web/index-ficticio.js']);
  });

  it('falla si un JS o CSS termina apuntando a un mapa, aunque el .map no se haya copiado', () => {
    const js = dist('js-apunta', { '_expo/static/js/web/index-ficticio.js': 'var a=1;\n//# sourceMappingURL=index-ficticio.js.map\n' });
    assert.deepEqual(sourceMapLeaks(js), ['_expo/static/js/web/index-ficticio.js']);
    const css = dist('css-apunta', { '_expo/static/css/a.css': 'a{color:red}\n/*# sourceMappingURL=a.css.map */' });
    assert.deepEqual(sourceMapLeaks(css), ['_expo/static/css/a.css']);
  });

  it('el texto del comentario dentro del código, sin ser la última línea, no cuenta', () => {
    const dir = dist('texto', { '_expo/static/js/web/index-ficticio.js': 'var s="\\n//# sourceMappingURL=";\nconsole.log(s);\n' });
    assert.deepEqual(sourceMapLeaks(dir), []);
  });

  it('los dos flujos revisan la exportación antes de migrar', () => {
    for (const name of ['deploy-qa.yml', 'deploy-produccion.yml']) {
      const text = flow(name);
      assert.ok(text.indexOf('revisar-exportacion') > 0, name);
      assert.ok(text.indexOf('revisar-exportacion') < text.indexOf('d1 migrations apply DB --remote'), name);
    }
  });
});

describe('punto de regreso de Time Travel (M1)', () => {
  it('lee el bookmark de la salida JSON y de la de texto', () => {
    assert.equal(timeTravelBookmark(JSON.stringify({ bookmark: BOOKMARK, timestamp: '2026-12-19T03:00:00Z' })), BOOKMARK);
    const text = `🚧 Time Traveling...\n⚠️ The current bookmark is '${BOOKMARK}'\n⚡️ To restore to this specific bookmark, run:\n \`wrangler d1 time-travel restore DB --bookmark=${BOOKMARK}\``;
    assert.equal(timeTravelBookmark(text), BOOKMARK);
  });

  it('sin bookmark, o con dos distintos, no hay punto de regreso', () => {
    assert.equal(timeTravelBookmark(''), null);
    assert.equal(timeTravelBookmark('Authentication error [code: 10000]'), null);
    assert.equal(timeTravelBookmark(`${BOOKMARK} ${OTHER}`), null);
  });

  const capture = () => {
    const lines = [];
    return { lines, print: (line) => lines.push(String(line)) };
  };

  it('punto-de-regreso pide el bookmark de la base del binding DB e imprime PASS con él', async () => {
    const calls = [];
    const out = capture();
    const run = (args) => {
      calls.push(args);
      return { status: 0, stdout: JSON.stringify({ bookmark: BOOKMARK }) };
    };
    assert.equal(await main(['punto-de-regreso', '--config', 'copia.jsonc'], { print: out.print, run }), 0);
    assert.deepEqual(calls, [['d1', 'time-travel', 'info', 'DB', '--json', '--config', 'copia.jsonc']]);
    assert.equal(out.lines[0], `PASS punto de regreso D1 (Time Travel): ${BOOKMARK}`);
    assert.match(out.lines[1], new RegExp(`time-travel restore <nombre de la base D1> --bookmark ${BOOKMARK}$`));
  });

  it('si Wrangler falla o no da un bookmark, sale con 1', async () => {
    for (const answer of [{ status: 1, stdout: '', stderr: 'Authentication error [code: 10000]' }, { status: 0, stdout: '{}' }]) {
      const out = capture();
      assert.equal(await main(['punto-de-regreso', '--config', 'c'], { print: out.print, run: () => answer }), 1);
      assert.match(out.lines[0], /^FAIL punto de regreso D1/);
    }
  });
});

describe('«Publicar taller (producción)»: respaldo antes de migrar (M1)', () => {
  const text = flow('deploy-qa.yml');
  const marker = '# Auditoría de publicación (M1)';
  const block = () => {
    const start = text.indexOf(marker);
    assert.ok(start > 0, 'falta el bloque M1');
    const end = text.indexOf('if ! wrangler d1 migrations apply DB --remote', start);
    assert.ok(end > start, 'el bloque va justo antes de aplicar las migraciones');
    return text.slice(start, end);
  };

  it('va después de revisar las destructivas y antes de aplicar', () => {
    const at = text.indexOf(marker);
    assert.ok(text.indexOf("destructiva-aprobada:") < at);
    assert.ok(at < text.indexOf('if ! wrangler d1 migrations apply DB --remote'));
    assert.match(block(), /node scripts\/produccion\.mjs punto-de-regreso --config "\$config" >>"\$GITHUB_STEP_SUMMARY"/);
    assert.match(block(), /node scripts\/produccion\.mjs respaldo-antes-de-migrar --config "\$config" >>"\$GITHUB_STEP_SUMMARY"/);
    assert.ok(block().indexOf('punto-de-regreso') < block().indexOf('respaldo-antes-de-migrar'), 'primero el punto de regreso');
  });

  it('si Wrangler no dice ni «pendientes» ni «No migrations to apply», no migra (revisión de #589)', () => {
    assert.match(text, /elif ! grep -q 'No migrations to apply' "\$temporary\/migrations"; then\n {12}echo "::error::Wrangler no dijo si hay migraciones pendientes\. No se aplicó ninguna migración\."\n {12}exit 1/);
  });

  it('la casilla es booleana, apagada por omisión, y llega al paso por env, no dentro del script', () => {
    assert.match(text, /^ {4}inputs:\n {6}migrar_sin_respaldo_cifrado:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {10}MIGRAR_SIN_RESPALDO_CIFRADO: \$\{\{ inputs\.migrar_sin_respaldo_cifrado \}\}$/m);
    assert.ok(!/\$\{\{ inputs\./.test(block()), 'el script no interpola la casilla');
  });

  const compatBlock = () => {
    const startAnchor = '          # #628: defensa adicional contra las entradas históricas #615 aun antes de consultar la compatibilidad.';
    const endAnchor = '          if ! wrangler d1 migrations list DB --remote >"$temporary/migrations" 2>&1; then';
    const start = text.indexOf(startAnchor);
    const end = text.indexOf(endAnchor, start + startAnchor.length);
    assert.notEqual(start, -1, 'falta el ancla inicial del bloque de compatibilidad');
    assert.notEqual(end, -1, 'falta el ancla final del bloque de compatibilidad');
    return text.slice(start, end).trimEnd();
  };

  it('preparar reversión es booleana, apagada por omisión, y llega como HOLD_ACCOUNT_REMOVAL117', () => {
    assert.match(text, /^ {6}preparar_reversion_personas:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {10}HOLD_ACCOUNT_REMOVAL117: \$\{\{ inputs\.preparar_reversion_personas \}\}$/m);
    assert.ok(!/\$\{\{ inputs\./.test(compatBlock()), 'el bloque de compatibilidad no interpola la casilla');
  });

  it('#615 preparar y activar presentaciones son booleanos apagados por omisión y llegan por env separado', () => {
    assert.match(text, /^ {6}preparar_reversion_presentaciones:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {6}activar_presentaciones:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {10}HOLD_MATERIAL_PRESENTATIONS117: \$\{\{ inputs\.preparar_reversion_presentaciones \}\}$/m);
    assert.match(text, /^ {10}ACTIVAR_PRESENTACIONES: \$\{\{ inputs\.activar_presentaciones \}\}$/m);
    assert.ok(!/\$\{\{ inputs\./.test(compatBlock()), 'el bloque de compatibilidad no interpola las casillas');
  });

  it('#628 preparar y activar pedidos son booleanos apagados por omisión y llegan por env separado', () => {
    assert.match(text, /^ {6}preparar_pedidos:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {6}activar_pedidos:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {10}PREPARAR_PEDIDOS: \$\{\{ inputs\.preparar_pedidos \}\}$/m);
    assert.match(text, /^ {10}ACTIVAR_PEDIDOS: \$\{\{ inputs\.activar_pedidos \}\}$/m);
    assert.match(text, /EXPO_PUBLIC_ORDER_EXTENSIONS117_ENABLED:/);
  });

  it('#640 preparar y activar taller p7 son booleanos apagados por omisión y llegan por env separado', () => {
    assert.match(text, /^ {6}preparar_taller_p7:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {6}activar_taller_p7:\n(?: {8}.*\n)*? {8}type: boolean\n {8}default: false$/m);
    assert.match(text, /^ {10}PREPARAR_TALLER_P7: \$\{\{ inputs\.preparar_taller_p7 \}\}$/m);
    assert.match(text, /^ {10}ACTIVAR_TALLER_P7: \$\{\{ inputs\.activar_taller_p7 \}\}$/m);
    assert.match(text, /EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED:/);
  });

  it('#640 bloquea las entradas históricas de pedidos y presentaciones antes de exportar, configurar o migrar', () => {
    const exportStart = text.indexOf('- name: Exportar web para QA');
    assert.ok(exportStart > 0, 'falta el paso de exportación');
    const exportStep = text.slice(exportStart, text.indexOf('\n      - name:', exportStart + 1));
    const exportGuard = exportStep.indexOf('if [[ "${EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117:-false}" == "true" || "${ACTIVAR_PRESENTACIONES:-false}" == "true" || "${PREPARAR_PEDIDOS:-false}" == "true" || "${ACTIVAR_PEDIDOS:-false}" == "true" ]]; then');
    assert.ok(exportGuard > 0, 'falta el rechazo histórico en la exportación');
    assert.match(exportStep.slice(exportGuard, exportGuard + 500), /entradas históricas preparar_pedidos, activar_pedidos, preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p7/);
    assert.ok(exportGuard < exportStep.indexOf('npm run export:web'), 'el rechazo va antes de exportar');

    const deployStep = text.slice(text.indexOf('- name: Configurar, migrar y publicar'));
    const deployGuard = deployStep.indexOf('if [[ "${HOLD_MATERIAL_PRESENTATIONS117:-false}" == "true" || "${ACTIVAR_PRESENTACIONES:-false}" == "true" || "${PREPARAR_PEDIDOS:-false}" == "true" || "${ACTIVAR_PEDIDOS:-false}" == "true" ]]; then');
    assert.ok(deployGuard > 0, 'falta el rechazo histórico en configuración y migración');
    assert.match(deployStep.slice(deployGuard, deployGuard + 500), /entradas históricas preparar_pedidos, activar_pedidos, preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p7/);
    for (const later of ["node --input-type=module <<'NODE'", 'wrangler d1 migrations apply DB --remote', 'wrangler deploy "${deploy_args[@]}" >']) {
      assert.ok(deployGuard < deployStep.indexOf(later), `el rechazo va antes de ${later}`);
    }
  });

  it('#640 rechaza las entradas históricas en la compatibilidad sin migrar ni publicar', () => {
    const cases = [
      { label: 'preparar presentaciones', env: { presentacionesHold: 'true' } },
      { label: 'activar presentaciones', env: { activarPresentaciones: 'true' } },
      { label: 'preparar pedidos', env: { prepararPedidos: 'true' } },
      { label: 'activar pedidos', env: { activarPedidos: 'true' } },
      { label: 'ambas presentaciones', env: { presentacionesHold: 'true', activarPresentaciones: 'true' } },
      { label: 'activar presentaciones con pedidos', env: { activarPresentaciones: 'true', activarPedidos: 'true' } },
      { label: 'preparar presentaciones con pedidos', env: { presentacionesHold: 'true', prepararPedidos: 'true' } },
    ];
    for (const hold of ['false', 'true']) {
      for (const { label, env } of cases) {
        const result = runCompat({
          hold,
          ...env,
          status: '401',
          headers: PERSONAS_OK,
          presentacionesStatus: '401',
          presentacionesHeaders: PRESENTACIONES_ACTIVO,
          pedidosStatus: '401',
          pedidosHeaders: PEDIDOS_ACTIVO,
        });
        assert.equal(result.status, 1, `${hold} ${label}`);
        assert.match(result.stdout, /entradas históricas preparar_pedidos, activar_pedidos, preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p7/, `${hold} ${label}`);
        assert.match(result.stdout, /No se aplicaron migraciones/, `${hold} ${label}`);
        assert.ok(!result.stdout.includes('COMPAT_OK'), `${hold} ${label}`);
        assert.ok(!result.stdout.includes('PREV_ES_LECTOR'), `${hold} ${label}`);
      }
    }
  });

  /**
   * Runs the compatibility block with a synthetic curl; no network is used.
   * p6 always requires Presentaciones activa; historical #615 cut inputs are rejected before any check.
   */
  const runCompat = ({
    hold = 'false',
    status = '401',
    headers = '',
    apiUrl = 'https://api.example.test',
    githubSha = RELEASE_SHA,
    presentacionesHold = 'false',
    presentacionesStatus = status,
    presentacionesHeaders = headers,
    activarPresentaciones = 'false',
    prepararPedidos = 'false',
    activarPedidos = 'false',
    prepararTallerP7 = 'false',
    activarTallerP7 = 'false',
    clientProfilesWrites = 'false',
    pedidosStatus = status,
    pedidosHeaders = headers,
  } = {}) => {
    const dir = mkdtempSync(join(work, 'compat-'));
    const script = [
      'set -eo pipefail',
      `temporary=${JSON.stringify(dir)}`,
      'curl() {',
      '  local header_file="" url=""',
      '  while (($#)); do',
      '    case "$1" in',
      '      -D) header_file=$2; shift 2 ;;',
      '      --write-out) shift 2 ;;',
      '      -o|--max-time|--header) shift 2 ;;',
      '      -*) shift ;;',
      '      *) url=$1; shift ;;',
      '    esac',
      '  done',
      '  if [[ "$url" == *-pedidos* ]]; then',
      '    printf "%s" "$FAKE_PEDIDOS_HEADERS" > "$header_file"',
      '    printf "%s" "$FAKE_PEDIDOS_STATUS"',
      '  elif [[ "$url" == *-presentaciones* ]]; then',
      '    printf "%s" "$FAKE_PRESENTACIONES_HEADERS" > "$header_file"',
      '    printf "%s" "$FAKE_PRESENTACIONES_STATUS"',
      '  else',
      '    printf "%s" "$FAKE_HEADERS" > "$header_file"',
      '    printf "%s" "$FAKE_STATUS"',
      '  fi',
      '}',
      'previous="11111111-1111-4111-8111-111111111111"',
      'previous_es_lector_pedidos=false',
      'previous_es_taller_p7=ausente',
      'previous_es_lector_p7=false',
      'previous_es_lector_p7_pausa=false',
      'previous_es_lector_p7_activo=false',
      compatBlock(),
      'echo "PREV_ES_LECTOR=${previous_es_lector_presentaciones:-unset}"',
      'echo "PREV_ES_LECTOR_PEDIDOS=${previous_es_lector_pedidos:-unset}"',
      'echo "PREV_TALLER_P7=${previous_es_taller_p7:-unset}"',
      'echo "PREV_ES_LECTOR_P7=${previous_es_lector_p7:-unset}"',
      'echo "PREV_FICHAS=${previous_fichas_estado:-unset}"',
      'echo "PREV_ES_LECTOR_FICHAS=${previous_es_lector_fichas:-unset}"',
      'echo COMPAT_OK',
    ].join('\n');
    const scriptFile = join(dir, 'run.sh');
    writeFileSync(scriptFile, script);
    const childEnv = {
      ...process.env,
      HOLD_ACCOUNT_REMOVAL117: hold,
      HOLD_MATERIAL_PRESENTATIONS117: presentacionesHold,
      ACTIVAR_PRESENTACIONES: activarPresentaciones,
      PREPARAR_PEDIDOS: prepararPedidos,
      ACTIVAR_PEDIDOS: activarPedidos,
      PREPARAR_TALLER_P7: prepararTallerP7,
      ACTIVAR_TALLER_P7: activarTallerP7,
      EXPO_PUBLIC_API_URL: apiUrl,
      GITHUB_RUN_ID: '123',
      GITHUB_SHA: githubSha,
      FAKE_HEADERS: headers,
      FAKE_STATUS: status,
      FAKE_PRESENTACIONES_HEADERS: presentacionesHeaders,
      FAKE_PRESENTACIONES_STATUS: presentacionesStatus,
      FAKE_PEDIDOS_HEADERS: pedidosHeaders,
      FAKE_PEDIDOS_STATUS: pedidosStatus,
    };
    if (clientProfilesWrites === null) delete childEnv.QA_CLIENT_PROFILES_WRITES117;
    else childEnv.QA_CLIENT_PROFILES_WRITES117 = clientProfilesWrites;
    const result = spawnSync('bash', [scriptFile.replaceAll('\\', '/')], {
      encoding: 'utf8',
      env: childEnv,
    });
    return { ...result, dir };
  };

  const PERSONAS_OK = 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PRESENTACIONES_BASE = 'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PRESENTACIONES_ACTIVO = `${PRESENTACIONES_BASE}x-maca-presentaciones-estado: activo\r\n`;
  const PRESENTACIONES_PAUSA = `${PRESENTACIONES_BASE}x-maca-presentaciones-estado: pausa\r\n`;
  const PEDIDOS_BASE = 'x-maca-pedidos-revision: 1\r\nx-maca-pedidos-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PEDIDOS_ACTIVO = `${PEDIDOS_BASE}x-maca-pedidos-estado: activo\r\n`;
  const PEDIDOS_PAUSA = `${PEDIDOS_BASE}x-maca-pedidos-estado: pausa\r\n`;
  const TALLER_BASE = 'x-maca-taller-revision: 7\r\n';
  const TALLER_ACTIVO = `${TALLER_BASE}x-maca-taller-estado: activo\r\n`;
  const TALLER_PAUSA = `${TALLER_BASE}x-maca-taller-estado: pausa\r\n`;
  const CLUB_CORTE_HEADER = `x-maca-club-corte: ${CLUB_CORTE}\r\n`;
  const P7_ACTIVO = `${PEDIDOS_ACTIVO}${TALLER_ACTIVO}${CLUB_CORTE_HEADER}`;
  const P7_PAUSA = `${PEDIDOS_ACTIVO}${TALLER_PAUSA}${CLUB_CORTE_HEADER}`;
  const P6_ACTIVO = PEDIDOS_ACTIVO;
  const FICHAS_REVISION = 'x-maca-fichas-revision: 1\r\n';
  const FICHAS_PAUSA = `${FICHAS_REVISION}x-maca-fichas-estado: pausa\r\n`;
  const FICHAS_ACTIVO = `${FICHAS_REVISION}x-maca-fichas-estado: activo\r\n`;
  const RELEASE_HEADER = `x-maca-release-sha: ${RELEASE_SHA}\r\n`;
  const RELEASE_OLD_HEADER = `x-maca-release-sha: ${OTHER_RELEASE_SHA}\r\n`;
  const P7_PAUSA_SHA = `${P7_PAUSA}${RELEASE_HEADER}`;
  const P6_ESTABLE = {
    presentacionesStatus: '401',
    presentacionesHeaders: PRESENTACIONES_ACTIVO,
    pedidosStatus: '401',
    pedidosHeaders: P7_ACTIVO,
  };
  const p6Modes = [
    { label: 'normal', prepararTallerP7: 'false', activarTallerP7: 'false', pedidosHeaders: P7_ACTIVO },
    { label: 'preparación', prepararTallerP7: 'true', activarTallerP7: 'false', pedidosHeaders: P6_ACTIVO },
    { label: 'activación', prepararTallerP7: 'false', activarTallerP7: 'true', pedidosHeaders: P7_PAUSA_SHA },
  ];

  it('hold=true omite solo la compatibilidad de personas y mantiene las guardas p6', () => {
    const result = runCompat({
      hold: 'true',
      status: '401',
      headers: 'content-type: application/json\r\n',
      ...P6_ESTABLE,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /COMPAT_OK/);

    const rejected = runCompat({
      hold: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_PAUSA,
      pedidosStatus: '401',
      pedidosHeaders: PEDIDOS_ACTIVO,
    });
    assert.equal(rejected.status, 1);
    assert.match(rejected.stdout, /No se aplicaron migraciones/);
    assert.ok(!rejected.stdout.includes('COMPAT_OK'));
  });

  it('acepta 401 con los marcadores de compatibilidad', () => {
    const result = runCompat({
      status: '401',
      headers: PERSONAS_OK,
      ...P6_ESTABLE,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('rechaza 401 sin el marcador', () => {
    const result = runCompat({ status: '401', headers: 'content-type: application/json\r\n', ...P6_ESTABLE });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 200 aunque tenga el marcador', () => {
    const result = runCompat({
      status: '200',
      headers: 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n',
      ...P6_ESTABLE,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 401 con un marcador distinto de 1', () => {
    const result = runCompat({
      status: '401',
      headers: 'x-maca-personas-revision: 10\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n',
      ...P6_ESTABLE,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 401 con una versión de personas distinta de la anterior', () => {
    const result = runCompat({
      status: '401',
      headers: 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 22222222-2222-4222-8222-222222222222\r\n',
      ...P6_ESTABLE,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 401 con más de una cabecera de versión de personas', () => {
    const result = runCompat({
      status: '401',
      headers: 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n',
      ...P6_ESTABLE,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('#640 activación de taller p7: rechaza un lector p7 activo aunque traiga SHA, porque exige p7 en pausa', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      prepararTallerP7: 'false',
      activarTallerP7: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: `${P7_ACTIVO}${RELEASE_HEADER}`,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'));
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#640 publicación habitual: exige el taller p7 activo previo y rechaza el lector p7 en pausa', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: P7_PAUSA,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'));
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#640 regular posterior: acepta 401 con taller p7 activo previo y conserva el rollback a ese lector', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: P7_ACTIVO,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR=true/);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /PREV_TALLER_P7=activo/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#640 regular posterior: rechaza lector p5 o p6 sin marcador p7 activo, sin migraciones', () => {
    for (const headers of [
      'content-type: application/json\r\n',
      PEDIDOS_ACTIVO,
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: PRESENTACIONES_ACTIVO,
        pedidosStatus: '401',
        pedidosHeaders: headers,
      });
      assert.equal(result.status, 1);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.match(result.stdout, /x-maca-pedidos-version: 11111111-1111-4111-8111-111111111111/);
      assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'));
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#615 regular E2: rechaza 401 con escritor previo pausado aunque la versión sea correcta, sin migraciones', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_PAUSA,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('PREV_ES_LECTOR=true'));
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#615 histórico combinado: rechaza preparar y activar presentaciones en el mismo despacho antes de migrar', () => {
    for (const hold of ['false', 'true']) {
      const result = runCompat({
        hold,
        presentacionesHold: 'true',
        activarPresentaciones: 'true',
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: PRESENTACIONES_PAUSA,
      });
      assert.equal(result.status, 1, hold);
      assert.match(result.stdout, /entradas históricas preparar_pedidos, activar_pedidos, preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p7/i);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#615/#628 p6: rechaza 401 sin marcador de presentaciones en todas las fases, sin migraciones', () => {
    for (const mode of p6Modes) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        ...mode,
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: 'content-type: application/json\r\n',
        pedidosStatus: '401',
      });
      assert.equal(result.status, 1, mode.label);
      assert.match(result.stdout, /No se aplicaron migraciones/, mode.label);
      assert.ok(!result.stdout.includes('COMPAT_OK'), mode.label);
    }
  });

  it('#615/#628 p6: rechaza revisión, versión o estado de presentaciones distinto del Worker previo, sin migraciones', () => {
    for (const mode of p6Modes) {
      for (const bad of [
        'x-maca-presentaciones-revision: 2\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\nx-maca-presentaciones-estado: activo\r\n',
        'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 22222222-2222-4222-8222-222222222222\r\nx-maca-presentaciones-estado: activo\r\n',
        'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\nx-maca-presentaciones-estado: pausa\r\n',
        'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\nx-maca-presentaciones-estado: otro\r\n',
      ]) {
        const result = runCompat({
          hold: 'false',
          presentacionesHold: 'false',
          activarPresentaciones: 'false',
          ...mode,
          status: '401',
          headers: PERSONAS_OK,
          presentacionesStatus: '401',
          presentacionesHeaders: bad,
          pedidosStatus: '401',
        });
        assert.equal(result.status, 1, `${mode.label}: ${bad}`);
        assert.match(result.stdout, /No se aplicaron migraciones/, mode.label);
        assert.match(result.stdout, /x-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111/, mode.label);
        assert.ok(!result.stdout.includes('COMPAT_OK'), mode.label);
      }
    }
  });

  it('#615/#628 p6: rechaza marcador de presentaciones duplicado, sin migraciones', () => {
    for (const mode of p6Modes) {
      for (const duplicated of [
        `${PRESENTACIONES_ACTIVO}x-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\n`,
        `${PRESENTACIONES_ACTIVO}x-maca-presentaciones-revision: 1\r\n`,
        `${PRESENTACIONES_ACTIVO}x-maca-presentaciones-estado: activo\r\n`,
      ]) {
        const result = runCompat({
          hold: 'false',
          presentacionesHold: 'false',
          activarPresentaciones: 'false',
          ...mode,
          status: '401',
          headers: PERSONAS_OK,
          presentacionesStatus: '401',
          presentacionesHeaders: duplicated,
          pedidosStatus: '401',
        });
        assert.equal(result.status, 1, mode.label);
        assert.match(result.stdout, /No se aplicaron migraciones/, mode.label);
        assert.ok(!result.stdout.includes('COMPAT_OK'), mode.label);
      }
    }
  });

  it('#615/#628 p6: rechaza health 418/503 de Presentaciones, sin migraciones', () => {
    for (const mode of p6Modes) {
      for (const healthStatus of ['418', '503']) {
        const result = runCompat({
          hold: 'false',
          presentacionesHold: 'false',
          activarPresentaciones: 'false',
          ...mode,
          status: '401',
          headers: PERSONAS_OK,
          presentacionesStatus: healthStatus,
          presentacionesHeaders: PRESENTACIONES_ACTIVO,
          pedidosStatus: '401',
        });
        assert.equal(result.status, 1, `${mode.label} ${healthStatus}`);
        assert.match(result.stdout, /No se aplicaron migraciones/, `${mode.label} ${healthStatus}`);
        assert.ok(!result.stdout.includes('PREV_ES_LECTOR=true'), `${mode.label} ${healthStatus}`);
        assert.ok(!result.stdout.includes('COMPAT_OK'), `${mode.label} ${healthStatus}`);
      }
    }
  });

  it('#640 histórico: preparar_reversion_presentaciones se rechaza con cualquier base previa y no publica pausa', () => {
    for (const previous of [
      { presentacionesStatus: '503', presentacionesHeaders: 'content-type: application/json\r\n' },
      { presentacionesStatus: '401', presentacionesHeaders: PRESENTACIONES_PAUSA },
      { presentacionesStatus: '401', presentacionesHeaders: PRESENTACIONES_ACTIVO },
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'true',
        status: '401',
        headers: PERSONAS_OK,
        pedidosStatus: '401',
        pedidosHeaders: PEDIDOS_ACTIVO,
        ...previous,
      });
      assert.equal(result.status, 1, previous.presentacionesHeaders);
      assert.match(result.stdout, /entradas históricas preparar_pedidos, activar_pedidos, preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p7/i);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#640 preparación p7: acepta la base p6 activa verificada o el lector p7 previo en pausa y conserva Pedidos activo', () => {
    for (const [label, pedidosHeaders, expected] of [
      ['base p6 activa sin SHA', P6_ACTIVO, 'p6'],
      ['base p6 activa con SHA', `${P6_ACTIVO}${RELEASE_HEADER}`, 'p6'],
      ['reintento sobre p7 ya en pausa', P7_PAUSA, 'pausa'],
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        prepararPedidos: 'false',
        activarPedidos: 'false',
        prepararTallerP7: 'true',
        activarTallerP7: 'false',
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: PRESENTACIONES_ACTIVO,
        pedidosStatus: '401',
        pedidosHeaders,
      });
      assert.equal(result.status, 0, `${label}: ${result.stderr}`);
      assert.match(result.stdout, /PREV_ES_LECTOR=true/);
      assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
      assert.match(result.stdout, new RegExp(`PREV_TALLER_P7=${expected}`));
      assert.match(result.stdout, /COMPAT_OK/);
    }
  });

  it('#640 p7 previo extrae un único x-maca-club-corte canónico sin imprimirlo; ausente, duplicado o alterado falla seguro', () => {
    const modes = [
      { label: 'normal', prepararTallerP7: 'false', activarTallerP7: 'false', base: P7_ACTIVO },
      { label: 'activación', prepararTallerP7: 'false', activarTallerP7: 'true', base: P7_PAUSA_SHA },
      { label: 'preparación sobre p7 en pausa', prepararTallerP7: 'true', activarTallerP7: 'false', base: P7_PAUSA },
    ];
    for (const mode of modes) {
      const ok = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        prepararPedidos: 'false',
        activarPedidos: 'false',
        ...mode,
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: PRESENTACIONES_ACTIVO,
        pedidosStatus: '401',
        pedidosHeaders: mode.base,
      });
      assert.equal(ok.status, 0, `${mode.label}: ${ok.stderr}`);
      assert.match(ok.stdout, /COMPAT_OK/, mode.label);
      assert.equal(readFileSync(join(ok.dir, 'club-corte-previo'), 'utf8').trim(), CLUB_CORTE, mode.label);
      for (const output of [ok.stdout, ok.stderr]) {
        assert.ok(!output.includes(CLUB_CORTE), `${mode.label}: no imprime el corte`);
      }
      for (const [label, pedidosHeaders] of [
        ['ausente', mode.base.replace(CLUB_CORTE_HEADER, '')],
        ['duplicado', `${mode.base}${CLUB_CORTE_HEADER}`],
        ['zona no UTC', mode.base.replace(CLUB_CORTE, '2026-12-20T12:00:00+00:00')],
        ['fecha imposible', mode.base.replace(CLUB_CORTE, '2026-02-30T12:00:00.000Z')],
        ['formato no canónico', mode.base.replace(CLUB_CORTE, '2026-12-20 12:00:00')],
      ]) {
        const r = runCompat({
          hold: 'false',
          presentacionesHold: 'false',
          activarPresentaciones: 'false',
          prepararPedidos: 'false',
          activarPedidos: 'false',
          ...mode,
          status: '401',
          headers: PERSONAS_OK,
          presentacionesStatus: '401',
          presentacionesHeaders: PRESENTACIONES_ACTIVO,
          pedidosStatus: '401',
          pedidosHeaders,
        });
        assert.equal(r.status, 1, `${mode.label} ${label}`);
        assert.match(r.stdout, /No se aplicaron migraciones/, `${mode.label} ${label}`);
        assert.ok(!r.stdout.includes('COMPAT_OK'), `${mode.label} ${label}`);
        assert.ok(!r.stdout.includes(CLUB_CORTE), `${mode.label} ${label}: no imprime el corte`);
      }
    }
    const p6 = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      prepararTallerP7: 'true',
      activarTallerP7: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: P6_ACTIVO,
    });
    assert.equal(p6.status, 0, p6.stderr);
    assert.match(p6.stdout, /PREV_TALLER_P7=p6/);
    assert.ok(!existsSync(join(p6.dir, 'club-corte-previo')), 'la base p6 no publica corte que heredar');
    const p6WithCutoff = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      prepararTallerP7: 'true',
      activarTallerP7: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: `${P6_ACTIVO}${CLUB_CORTE_HEADER}`,
    });
    assert.equal(p6WithCutoff.status, 1);
    assert.match(p6WithCutoff.stdout, /No se aplicaron migraciones/);
    assert.ok(!p6WithCutoff.stdout.includes('COMPAT_OK'));
  });

  it('#640 preparación p7: exige Presentaciones activa y rechaza p5, p7 activo o marcadores p7 ambiguos', () => {
    for (const [label, presentacionesHeaders, pedidosHeaders] of [
      ['presentaciones en pausa', PRESENTACIONES_PAUSA, P6_ACTIVO],
      ['p7 activo como base', PRESENTACIONES_ACTIVO, P7_ACTIVO],
      ['p5 sin marcadores p6', PRESENTACIONES_ACTIVO, 'content-type: application/json\r\n'],
      ['p7 pausado sin revisión', PRESENTACIONES_ACTIVO, `${PEDIDOS_ACTIVO}x-maca-taller-estado: pausa\r\n`],
      ['p7 revisión distinta', PRESENTACIONES_ACTIVO, `${PEDIDOS_ACTIVO}x-maca-taller-revision: 6\r\nx-maca-taller-estado: pausa\r\n`],
      ['p7 estado duplicado', PRESENTACIONES_ACTIVO, `${P7_PAUSA}x-maca-taller-estado: pausa\r\n`],
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        prepararPedidos: 'false',
        activarPedidos: 'false',
        prepararTallerP7: 'true',
        activarTallerP7: 'false',
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders,
        pedidosStatus: '401',
        pedidosHeaders,
      });
      assert.equal(result.status, 1, label);
      assert.match(result.stdout, /No se aplicaron migraciones/, label);
      assert.ok(!result.stdout.includes('COMPAT_OK'), label);
    }
  });

  it('#640 activación explícita p7: acepta solo el lector p7 previo exacto en pausa con revisión 7, UUID y mismo SHA', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      prepararTallerP7: 'false',
      activarTallerP7: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: P7_PAUSA_SHA,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /PREV_TALLER_P7=pausa/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#640 activación explícita p7: exige x-maca-release-sha única igual al GITHUB_SHA exacto', () => {
    for (const [label, pedidosHeaders, githubSha] of [
      ['sin cabecera SHA', P7_PAUSA, RELEASE_SHA],
      ['SHA de otro commit', `${P7_PAUSA}${RELEASE_OLD_HEADER}`, RELEASE_SHA],
      ['SHA duplicada', `${P7_PAUSA}${RELEASE_HEADER}${RELEASE_HEADER}`, RELEASE_SHA],
      ['GITHUB_SHA incompleto', P7_PAUSA_SHA, RELEASE_SHA.slice(0, 39)],
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        prepararPedidos: 'false',
        activarPedidos: 'false',
        prepararTallerP7: 'false',
        activarTallerP7: 'true',
        githubSha,
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: PRESENTACIONES_ACTIVO,
        pedidosStatus: '401',
        pedidosHeaders,
      });
      assert.equal(result.status, 1, label);
      assert.match(result.stdout, /No se aplicaron migraciones/, label);
      assert.match(result.stdout, /x-maca-release-sha: /, label);
      assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'), label);
      assert.ok(!result.stdout.includes('COMPAT_OK'), label);
    }
  });

  it('#640 publicación normal: permite main más nuevo si el previo es un taller p7 activo de otro SHA', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      githubSha: RELEASE_SHA,
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: `${P7_ACTIVO}${RELEASE_OLD_HEADER}`,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /PREV_TALLER_P7=activo/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  const compatP7Base = {
    hold: 'false',
    presentacionesHold: 'false',
    activarPresentaciones: 'false',
    prepararPedidos: 'false',
    activarPedidos: 'false',
    status: '401',
    headers: PERSONAS_OK,
    presentacionesStatus: '401',
    presentacionesHeaders: PRESENTACIONES_ACTIVO,
    pedidosStatus: '401',
  };

  it('#629 QA_CLIENT_PROFILES_WRITES117 ausente/false mantiene la pausa inicial; true exacto rechaza cabecera de fichas ausente, duplicada o malformada', () => {
    for (const value of [null, 'false', 'TRUE', '1', '']) {
      const paused = runCompat({
        ...compatP7Base,
        clientProfilesWrites: value,
        pedidosHeaders: P7_ACTIVO,
      });
      assert.equal(paused.status, 0, `${JSON.stringify(value)}: ${paused.stderr}`);
      assert.match(paused.stdout, /PREV_FICHAS=legado/);
      assert.match(paused.stdout, /PREV_ES_LECTOR_FICHAS=false/);
      assert.match(paused.stdout, /COMPAT_OK/);
    }
    for (const [label, pedidosHeaders] of [
      ['cabecera ausente', `${P7_ACTIVO}${RELEASE_HEADER}`],
      ['solo revisión', `${P7_ACTIVO}${FICHAS_REVISION}${RELEASE_HEADER}`],
      ['solo estado', `${P7_ACTIVO}x-maca-fichas-estado: activo\r\n${RELEASE_HEADER}`],
      ['revisión duplicada', `${P7_ACTIVO}${FICHAS_ACTIVO}${FICHAS_REVISION}`],
      ['estado duplicado', `${P7_ACTIVO}${FICHAS_ACTIVO}x-maca-fichas-estado: activo\r\n`],
      ['estado inválido', `${P7_ACTIVO}${FICHAS_REVISION}x-maca-fichas-estado: Pausa\r\n`],
      ['revisión distinta', `${P7_ACTIVO}x-maca-fichas-revision: 2\r\nx-maca-fichas-estado: activo\r\n`],
    ]) {
      const r = runCompat({
        ...compatP7Base,
        clientProfilesWrites: 'true',
        pedidosHeaders,
      });
      assert.equal(r.status, 1, label);
      assert.match(r.stdout, /No se aplicaron migraciones/, label);
      assert.match(r.stdout, /x-maca-fichas-revision: 1/, label);
      assert.ok(!r.stdout.includes('COMPAT_OK'), label);
    }
  });

  it('#629 primera activación: solo acepta el lector previo en pausa compatible con el mismo GITHUB_SHA de 40 hexadecimales', () => {
    const valid = runCompat({
      ...compatP7Base,
      clientProfilesWrites: 'true',
      githubSha: RELEASE_SHA,
      pedidosHeaders: `${P7_ACTIVO}${FICHAS_PAUSA}${RELEASE_HEADER}`,
    });
    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /PREV_FICHAS=pausa/);
    assert.match(valid.stdout, /PREV_ES_LECTOR_FICHAS=true/);
    assert.match(valid.stdout, /COMPAT_OK/);
    for (const [label, pedidosHeaders, githubSha] of [
      ['sin x-maca-release-sha', `${P7_ACTIVO}${FICHAS_PAUSA}`, RELEASE_SHA],
      ['SHA de otro commit', `${P7_ACTIVO}${FICHAS_PAUSA}${RELEASE_OLD_HEADER}`, RELEASE_SHA],
      ['SHA duplicada', `${P7_ACTIVO}${FICHAS_PAUSA}${RELEASE_HEADER}${RELEASE_HEADER}`, RELEASE_SHA],
      ['GITHUB_SHA incompleto', `${P7_ACTIVO}${FICHAS_PAUSA}${RELEASE_HEADER}`, RELEASE_SHA.slice(0, 39)],
      ['GITHUB_SHA no hexadecimal en minúsculas', `${P7_ACTIVO}${FICHAS_PAUSA}${RELEASE_HEADER}`, RELEASE_SHA.toUpperCase()],
      ['SHA ausente en el despacho', `${P7_ACTIVO}${FICHAS_PAUSA}${RELEASE_HEADER}`, ''],
    ]) {
      const r = runCompat({
        ...compatP7Base,
        clientProfilesWrites: 'true',
        githubSha,
        pedidosHeaders,
      });
      assert.equal(r.status, 1, label);
      assert.match(r.stdout, /No se aplicaron migraciones/, label);
      assert.ok(!r.stdout.includes('COMPAT_OK'), label);
    }
  });

  it('#629 actualización activa: permite una publicación normal posterior ya verificada con x-maca-fichas-estado activo', () => {
    for (const [label, pedidosHeaders] of [
      ['sin SHA previo', `${P7_ACTIVO}${FICHAS_ACTIVO}`],
      ['con SHA anterior', `${P7_ACTIVO}${FICHAS_ACTIVO}${RELEASE_OLD_HEADER}`],
    ]) {
      const r = runCompat({
        ...compatP7Base,
        clientProfilesWrites: 'true',
        githubSha: RELEASE_SHA,
        pedidosHeaders,
      });
      assert.equal(r.status, 0, `${label}: ${r.stderr}`);
      assert.match(r.stdout, /PREV_FICHAS=activo/, label);
      assert.match(r.stdout, /PREV_ES_LECTOR_FICHAS=true/, label);
      assert.match(r.stdout, /COMPAT_OK/, label);
    }
  });

  it('#640 preparación p7: acepta la base p6 real sin x-maca-release-sha antes de migrar', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      prepararTallerP7: 'true',
      activarTallerP7: 'false',
      githubSha: RELEASE_SHA,
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: P6_ACTIVO,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /PREV_TALLER_P7=p6/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#640 activación, normal y preparación rechazan marcadores de pedidos o taller ausentes, distintos o duplicados', () => {
    const modes = [
      { label: 'activación', prepararTallerP7: 'false', activarTallerP7: 'true', good: P7_PAUSA_SHA },
      { label: 'normal', prepararTallerP7: 'false', activarTallerP7: 'false', good: P7_ACTIVO },
      { label: 'preparación', prepararTallerP7: 'true', activarTallerP7: 'false', good: P6_ACTIVO },
    ];
    for (const { label, prepararTallerP7, activarTallerP7, good } of modes) {
      const badHeaders = [
        ['sin marcador', 'content-type: application/json\r\n'],
        ['revisión distinta', `${good.replace('x-maca-pedidos-revision: 1', 'x-maca-pedidos-revision: 2')}`],
        ['versión distinta', `${good.replace('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222')}`],
        ['estado distinto', `${good.replace(/x-maca-pedidos-estado: (pausa|activo)/, 'x-maca-pedidos-estado: otro')}`],
        ['versión duplicada', `${good}x-maca-pedidos-version: 11111111-1111-4111-8111-111111111111\r\n`],
        ['revisión duplicada', `${good}x-maca-pedidos-revision: 1\r\n`],
        ['estado duplicado', `${good}${good.match(/x-maca-pedidos-estado: .*\r\n/)?.[0] ?? ''}`],
      ];
      const cases = label === 'preparación'
        ? badHeaders.filter(([name]) => name !== 'sin marcador')
        : badHeaders;
      for (const [caseName, pedidosHeaders] of cases) {
        const result = runCompat({
          hold: 'false',
          presentacionesHold: 'false',
          activarPresentaciones: 'false',
          prepararPedidos: 'false',
          activarPedidos: 'false',
          prepararTallerP7,
          activarTallerP7,
          status: '401',
          headers: PERSONAS_OK,
          presentacionesStatus: '401',
          presentacionesHeaders: PRESENTACIONES_ACTIVO,
          pedidosStatus: '401',
          pedidosHeaders,
        });
        assert.equal(result.status, 1, `${label} ${caseName}`);
        assert.match(result.stdout, /No se aplicaron migraciones/);
        assert.match(result.stdout, /x-maca-pedidos-version: 11111111-1111-4111-8111-111111111111/);
        assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'), `${label} ${caseName}`);
        assert.ok(!result.stdout.includes('COMPAT_OK'), `${label} ${caseName}`);
      }
    }
  });

  it('#640 entradas exclusivas: rechaza preparar y activar taller p7 en el mismo despacho', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      prepararTallerP7: 'true',
      activarTallerP7: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: P7_ACTIVO,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se pueden preparar y activar el taller p7/i);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#640 rechaza cualquier combinación de entradas históricas de Presentaciones o pedidos antes de migrar', () => {
    for (const [presentacionesHold, activarPresentaciones] of [['true', 'false'], ['false', 'true']]) {
      for (const [prepararPedidos, activarPedidos] of [['true', 'false'], ['false', 'true'], ['true', 'true']]) {
        for (const hold of ['false', 'true']) {
          const result = runCompat({
            hold,
            presentacionesHold,
            activarPresentaciones,
            prepararPedidos,
            activarPedidos,
            status: '401',
            headers: PERSONAS_OK,
            presentacionesStatus: '401',
            presentacionesHeaders: PRESENTACIONES_ACTIVO,
            pedidosStatus: '401',
            pedidosHeaders: P7_ACTIVO,
          });
          assert.equal(result.status, 1, `${hold}/${presentacionesHold}/${activarPresentaciones}/${prepararPedidos}/${activarPedidos}`);
          assert.match(result.stdout, /entradas históricas preparar_pedidos, activar_pedidos, preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p7/i);
          assert.match(result.stdout, /No se aplicaron migraciones/);
          assert.ok(!result.stdout.includes('COMPAT_OK'));
        }
      }
    }
  });

  /** Runs the M1 block with a fake `node` whose answers come from the environment. */
  const runBlock = ({ pending, bookmark, backup, skip }) => {
    const dir = mkdtempSync(join(work, 'resumen-'));
    const summary = join(dir, 'resumen.md');
    const script = [
      'set -eo pipefail',
      'config=copia.jsonc',
      `pending=${JSON.stringify(pending)}`,
      'node() { case "$2" in punto-de-regreso) echo "punto"; return "$FAKE_BOOKMARK";; respaldo-antes-de-migrar) echo "respaldo"; return "$FAKE_BACKUP";; esac; return 9; }',
      block(),
      'echo APLICA',
    ].join('\n');
    const scriptFile = join(dir, 'run.sh');
    writeFileSync(scriptFile, script);
    return spawnSync('bash', [scriptFile.replaceAll('\\', '/')], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_STEP_SUMMARY: summary, FAKE_BOOKMARK: bookmark, FAKE_BACKUP: backup, MIGRAR_SIN_RESPALDO_CIFRADO: skip },
    });
  };

  it('con pendientes: punto de regreso y respaldo en ok, migra', () => {
    const r = runBlock({ pending: '0006_ficticia.sql', bookmark: '0', backup: '0', skip: 'false' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /APLICA/);
  });

  it('sin punto de regreso no migra, ni con la casilla', () => {
    for (const skip of ['false', 'true']) {
      const r = runBlock({ pending: '0006_ficticia.sql', bookmark: '1', backup: '0', skip });
      assert.equal(r.status, 1);
      assert.match(r.stdout, /::error::No se obtuvo el punto de regreso/);
      assert.ok(!r.stdout.includes('APLICA'));
    }
  });

  it('con el respaldo fuera de ok no migra, salvo con la casilla y entonces avisa', () => {
    const blocked = runBlock({ pending: '0006_ficticia.sql', bookmark: '0', backup: '1', skip: 'false' });
    assert.equal(blocked.status, 1);
    assert.match(blocked.stdout, /::error::El respaldo cifrado no está en ok/);
    assert.ok(!blocked.stdout.includes('APLICA'));
    const allowed = runBlock({ pending: '0006_ficticia.sql', bookmark: '0', backup: '1', skip: 'true' });
    assert.equal(allowed.status, 0, allowed.stdout + allowed.stderr);
    assert.match(allowed.stdout, /::warning::Se migra sin respaldo cifrado en ok/);
    assert.match(allowed.stdout, /APLICA/);
  });

  it('sin pendientes no pide punto de regreso ni respaldo', () => {
    const r = runBlock({ pending: '', bookmark: '1', backup: '1', skip: 'false' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^APLICA$/m);
  });
});

describe('#615 rollback preservado en la publicación', () => {
  const text = flow('deploy-qa.yml');
  const startAnchor = '          if [[ "${previous_es_lector_presentaciones:-false}" != "true" ]]; then';
  const endMarker = 'echo "FAIL QA. Rollback no confirmado." >> "$GITHUB_STEP_SUMMARY"';
  const rollbackBlock = () => {
    const start = text.indexOf(startAnchor);
    assert.notEqual(start, -1, 'falta el bloque de rollback de #615');
    const markerAt = text.indexOf(endMarker, start);
    assert.notEqual(markerAt, -1, 'falta el cierre del bloque de rollback');
    const tail = '\n          exit 1';
    const end = text.indexOf(tail, markerAt);
    assert.notEqual(end, -1, 'falta el exit del rollback');
    return text.slice(start, end + tail.length);
  };

  const runRollback = ({
    previousEsLector = 'true',
    previousEsLectorPedidos = 'true',
    previousEsTallerP7 = 'activo',
    previousEsLectorP7Pausa,
    previousEsLectorP7Activo,
    previousEsLectorFichas,
    previousFichasEstado,
    prepararTallerP7 = 'false',
    activarTallerP7 = 'false',
    rollback = '0',
  } = {}) => {
    const dir = mkdtempSync(join(work, 'rollback-'));
    const summary = join(dir, 'resumen.md');
    const log = join(dir, 'wrangler.log');
    const script = [
      'set -eo pipefail',
      `temporary=${JSON.stringify(dir)}`,
      'previous="11111111-1111-4111-8111-111111111111"',
      `previous_es_lector_presentaciones=${JSON.stringify(previousEsLector)}`,
      `previous_es_lector_pedidos=${JSON.stringify(previousEsLectorPedidos)}`,
      `previous_es_taller_p7=${JSON.stringify(previousEsTallerP7)}`,
      `previous_es_lector_p7_pausa=${JSON.stringify(previousEsLectorP7Pausa ?? (previousEsTallerP7 === 'pausa' ? 'true' : 'false'))}`,
      `previous_es_lector_p7_activo=${JSON.stringify(previousEsLectorP7Activo ?? (previousEsTallerP7 === 'activo' ? 'true' : 'false'))}`,
      `previous_es_lector_fichas=${JSON.stringify(previousEsLectorFichas ?? (previousFichasEstado === 'pausa' || previousFichasEstado === 'activo' ? 'true' : 'false'))}`,
      `previous_fichas_estado=${JSON.stringify(previousFichasEstado ?? 'legado')}`,
      `PREPARAR_TALLER_P7=${JSON.stringify(prepararTallerP7)}`,
      `ACTIVAR_TALLER_P7=${JSON.stringify(activarTallerP7)}`,
      `wrangler() { printf '%s\\n' "$*" >> "$FAKE_LOG"; return "$FAKE_ROLLBACK"; }`,
      rollbackBlock(),
      'echo DESPUES_DEL_ROLLBACK',
    ].join('\n');
    const scriptFile = join(dir, 'run.sh');
    writeFileSync(scriptFile, script);
    const result = spawnSync('bash', [scriptFile.replaceAll('\\', '/')], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: summary,
        QA_CLIENT_PROFILES_WRITES117: 'false',
        FAKE_LOG: log,
        FAKE_ROLLBACK: rollback,
      },
    });
    return {
      ...result,
      calls: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : [],
      summary: existsSync(summary) ? readFileSync(summary, 'utf8') : '',
    };
  };

  it('#615 bloquea el rollback si la versión anterior no quedó verificada como lector v5', () => {
    const r = runRollback({ previousEsLector: 'false' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Rollback bloqueado/);
    assert.match(r.summary, /Rollback bloqueado: fase 2 no puede volver a una versión sin lector v5/);
    assert.deepEqual(r.calls, []);
    assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'));
  });

  it('#615 con lector v5 verificado conserva el rollback al Worker previo', () => {
    const r = runRollback();
    assert.equal(r.status, 1);
    assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
    assert.match(r.summary, /Wrangler restauró la versión anterior\. Las migraciones D1 no se revierten\./);
    assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'));
  });

  it('si Wrangler falla al revertir, avisa y no confirma el rollback', () => {
    const r = runRollback({ rollback: '1' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Falló el rollback de QA/);
    assert.match(r.summary, /Rollback no confirmado/);
    assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
  });

  it('#628 bloquea el rollback si el Worker previo no quedó verificado como lector p6 compatible de pedidos', () => {
    const r = runRollback({ previousEsLectorPedidos: 'false' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Rollback bloqueado/);
    assert.match(r.stdout, /lector p6 compatible de pedidos/);
    assert.match(r.summary, /no se puede volver sin lector de pedidos verificado/);
    assert.deepEqual(r.calls, []);
    assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'));
  });

  it('#640 rollback p7 real: normal vuelve al activo, preparación a p6 o pausa y activación solo a pausa', () => {
    for (const [label, options] of [
      ['normal desde p7 activo', { previousEsTallerP7: 'activo' }],
      ['preparación desde p6', { prepararTallerP7: 'true', previousEsTallerP7: 'p6' }],
      ['preparación sobre p7 en pausa', { prepararTallerP7: 'true', previousEsTallerP7: 'pausa' }],
      ['activación desde p7 en pausa', { activarTallerP7: 'true', previousEsTallerP7: 'pausa' }],
    ]) {
      const r = runRollback(options);
      assert.equal(r.status, 1, label);
      assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA'], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
      assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'), label);
    }
    for (const [label, options, reason] of [
      ['normal no vuelve a p7 en pausa', { previousEsTallerP7: 'pausa' }, /normal p7 solo puede volver al taller p7 activo/],
      ['preparación no vuelve a p7 activo', { prepararTallerP7: 'true', previousEsTallerP7: 'activo' }, /preparación p7 solo puede volver a la base p6 verificada o al lector p7 en pausa/],
      ['activación no vuelve a p6', { activarTallerP7: 'true', previousEsTallerP7: 'p6' }, /primera activación p7 solo puede volver al lector p7 en pausa/],
    ]) {
      const r = runRollback(options);
      assert.equal(r.status, 1, label);
      assert.deepEqual(r.calls, [], label);
      assert.match(r.summary, /Rollback bloqueado/, label);
      assert.match(r.summary, reason, label);
      assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'), label);
    }
  });
});

// #628: la copia de wrangler.app.jsonc solo publica p6/seguimiento con el binding de límite existente y
// normaliza los literales que consumen la app y el Worker. Datos y bindings ficticios.
describe('#628 configuración de pedidos p6, flags y seguimiento público', () => {
  const text = flow('deploy-qa.yml');
  const configScript = () => {
    const blocks = [...text.matchAll(/^( +)node --input-type=module <<'NODE'\n([\s\S]*?)\n\1NODE$/gm)];
    const found = blocks.find((match) => match[2].includes('wrangler.deploy.jsonc'));
    assert.ok(found, 'falta el bloque que arma wrangler.deploy.jsonc');
    return found[2].replace(new RegExp(`^${found[1]}`, 'gm'), '');
  };
  const baseConfig = (ratelimits = [{ name: 'TRACK_RATE_LIMITER', namespace_id: '1001', simple: { limit: 10, period: 60 } }]) => ({
    main: 'src/isolated.ts',
    name: 'anterior',
    account_id: 'cuenta-anterior',
    compatibility_flags: ['nodejs_compat'],
    vars: {
      FIREBASE_PROJECT_ID: 'anterior',
      WORKSHOP_ID: 'anterior',
      RELEASE_SHA: 'anterior',
      ORDER_EXTENSIONS117_ENABLED: 'true',
      PUBLIC_TRACK: 'true',
      QUOTE_DRAFT_DISCARD117_ENABLED: 'false',
      PUBLIC_PAGE_WORKSHOP: 'otro-taller',
      AJUSTE_EXISTENTE: 'conservar',
    },
    d1_databases: [{ database_name: 'anterior', database_id: 'anterior' }],
    kv_namespaces: [{ id: 'anterior' }],
    ratelimits,
  });
  const earlyProxySecretGuard = () => {
    const start = text.indexOf('          # #565: el secreto del proxy de la página pública es opcional.');
    const end = text.indexOf('          previous_es_lector_pedidos=false', start);
    assert.ok(start > 0 && end > start, 'falta la validación temprana del secreto del proxy');
    return text.slice(start, end).replace(/^ {10}/gm, '');
  };
  const runConfig = (env, base = baseConfig()) => {
    const dir = mkdtempSync(join(work, 'config-'));
    writeFileSync(join(dir, 'wrangler.app.jsonc'), JSON.stringify(base));
    const scriptFile = join(dir, 'run-config.sh');
    const node = JSON.stringify(process.execPath.replaceAll('\\', '/'));
    writeFileSync(scriptFile, [
      'set -eo pipefail',
      earlyProxySecretGuard(),
      `${node} --input-type=module <<'NODE'`,
      configScript(),
      'NODE',
    ].join('\n'));
    const result = spawnSync('bash', [scriptFile.replaceAll('\\', '/')], {
      cwd: dir,
      encoding: 'utf8',
      env: {
        ...process.env,
        EXPO_PUBLIC_API_URL: 'https://api.example.test',
        GITHUB_SHA: RELEASE_SHA,
        QA_WORKSHOP_ID: 'taller-ficticio',
        QA_WORKER_NAME: 'worker-ficticio',
        CLOUDFLARE_ACCOUNT_ID: 'cuenta-ficticia',
        QA_D1_DATABASE_NAME: 'db-ficticia',
        QA_D1_DATABASE_ID: 'db-id-ficticio',
        QA_KV_NAMESPACE_ID: 'kv-id-ficticio',
        QA_FIREBASE_PROJECT_ID: 'firebase-ficticio',
        HOLD_ACCOUNT_REMOVAL117: 'false',
        HOLD_MATERIAL_PRESENTATIONS117: 'false',
        ACTIVAR_PRESENTACIONES: 'false',
        PREPARAR_PEDIDOS: 'false',
        ACTIVAR_PEDIDOS: 'false',
        PREPARAR_TALLER_P7: 'false',
        ACTIVAR_TALLER_P7: 'false',
        QA_CLIENT_PROFILES_WRITES117: 'false',
        ...env,
      },
    });
    const output = join(dir, 'wrangler.deploy.jsonc');
    return {
      ...result,
      output: existsSync(output) ? JSON.parse(readFileSync(output, 'utf8')) : null,
    };
  };

  it('#640 preparación p7: apaga las cuatro escrituras nuevas y PUBLIC_PAGE_WORKSHOP, conserva Pedidos y Presentaciones activos y el seguimiento', () => {
    const result = runConfig({ PREPARAR_TALLER_P7: 'true' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.vars.RELEASE_SHA, RELEASE_SHA);
    assert.equal(result.output.vars.ORDER_EXTENSIONS117_ENABLED, 'true');
    for (const flag of [
      'QUOTE_DRAFT_DISCARD117_ENABLED',
      'CLIENT_PROFILE_EXTENSIONS117_ENABLED',
      'CLUB_REDEMPTION117_ENABLED',
      'PAGE_EDITOR117_ENABLED',
    ]) {
      assert.equal(result.output.vars[flag], undefined, flag);
    }
    assert.equal(result.output.vars.PUBLIC_PAGE_WORKSHOP, undefined);
    assert.equal(result.output.vars.HOLD_MATERIAL_PRESENTATIONS117, undefined);
    assert.equal(result.output.vars.PUBLIC_TRACK, '1');
    assert.equal(typeof result.output.vars.PUBLIC_TRACK, 'string');
    assert.deepEqual(result.output.version_metadata, { binding: 'CF_VERSION_METADATA' });
    assert.deepEqual(result.output.ratelimits, baseConfig().ratelimits, 'conserva el binding existente');
    assert.deepEqual(result.output.compatibility_flags, ['nodejs_compat']);
    assert.equal(result.output.vars.AJUSTE_EXISTENTE, 'conservar');
  });

  it('#640 inyecta RELEASE_SHA como metadata de release y rechaza GITHUB_SHA ausente o no completo antes de escribir la copia', () => {
    for (const bad of ['', 'a'.repeat(39), 'a'.repeat(41), 'A'.repeat(40), 'g'.repeat(40), RELEASE_SHA.slice(0, 39)]) {
      const result = runConfig({ GITHUB_SHA: bad });
      assert.equal(result.status, 1, JSON.stringify(bad));
      assert.match(result.stderr, /GITHUB_SHA/);
      assert.equal(result.output, null, 'no queda copia de despliegue para un SHA inválido');
    }
  });

  it('#640 activación y publicación normal: fijan las cuatro escrituras y PUBLIC_PAGE_WORKSHOP del taller real, con Pedidos y Presentaciones activos', () => {
    for (const env of [{ ACTIVAR_TALLER_P7: 'true' }, {}]) {
      const result = runConfig(env);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.output.vars.RELEASE_SHA, RELEASE_SHA);
      assert.equal(result.output.vars.ORDER_EXTENSIONS117_ENABLED, 'true');
      assert.equal(result.output.vars.HOLD_MATERIAL_PRESENTATIONS117, undefined);
      for (const flag of [
        'QUOTE_DRAFT_DISCARD117_ENABLED',
        'CLIENT_PROFILE_EXTENSIONS117_ENABLED',
        'CLUB_REDEMPTION117_ENABLED',
        'PAGE_EDITOR117_ENABLED',
      ]) {
        assert.equal(result.output.vars[flag], 'true', flag);
      }
      assert.equal(result.output.vars.PUBLIC_PAGE_WORKSHOP, 'taller-ficticio');
      assert.equal(result.output.vars.PUBLIC_TRACK, '1');
      assert.deepEqual(result.output.ratelimits, [
        ...baseConfig().ratelimits,
        { name: 'PUBLIC_RATE_LIMITER', namespace_id: '2471', simple: { limit: 60, period: 60 } },
        { name: 'PUBLIC_IMAGE_RATE_LIMITER', namespace_id: '2472', simple: { limit: 240, period: 60 } },
      ]);
    }
  });

  it('#651 pausa de limpieza: deploy-qa lee vars.QA_RETENTION118_PAUSED; ausente/false deja activo y solo true pausa', () => {
    assert.match(text, /^ {6}RETENTION118_PAUSED: \$\{\{ vars\.QA_RETENTION118_PAUSED \}\}$/m);
    assert.ok(!/secrets\.QA_RETENTION118_PAUSED/.test(text));
    assert.ok(!/RETENTION118_PAUSED: 'true'/.test(text));
    assert.ok(!/gh\s+variable\s+set/.test(text));
    const paused = runConfig({ RETENTION118_PAUSED: 'true' });
    assert.equal(paused.status, 0, paused.stderr);
    assert.equal(paused.output.vars.RETENTION118_PAUSED, 'true');
    for (const value of [undefined, '', 'false', 'TRUE', '1']) {
      const patch = value === undefined ? {} : { RETENTION118_PAUSED: value };
      const result = runConfig(patch);
      assert.equal(result.status, 0, `${JSON.stringify(patch)}: ${result.stderr}`);
      assert.equal(result.output.vars.RETENTION118_PAUSED, undefined, JSON.stringify(patch));
    }
  });

  it('#629 configuración: CLIENT_PROFILES_WRITES117 solo es true con el literal exacto, ausente/false queda en pausa y no cambia los flags p7', () => {
    for (const [env, expected] of [
      [{}, 'false'],
      [{ QA_CLIENT_PROFILES_WRITES117: 'false' }, 'false'],
      [{ QA_CLIENT_PROFILES_WRITES117: 'TRUE' }, 'false'],
      [{ QA_CLIENT_PROFILES_WRITES117: '1' }, 'false'],
      [{ QA_CLIENT_PROFILES_WRITES117: 'true' }, 'true'],
      [{ PREPARAR_TALLER_P7: 'true', QA_CLIENT_PROFILES_WRITES117: 'true' }, 'true'],
    ]) {
      const result = runConfig(env);
      assert.equal(result.status, 0, `${JSON.stringify(env)}: ${result.stderr}`);
      assert.equal(result.output.vars.CLIENT_PROFILES_WRITES117, expected, JSON.stringify(env));
      if (env.PREPARAR_TALLER_P7 === 'true') {
        for (const flag of [
          'QUOTE_DRAFT_DISCARD117_ENABLED',
          'CLIENT_PROFILE_EXTENSIONS117_ENABLED',
          'CLUB_REDEMPTION117_ENABLED',
          'PAGE_EDITOR117_ENABLED',
        ]) {
          assert.equal(result.output.vars[flag], undefined, `${JSON.stringify(env)} ${flag}`);
        }
        assert.equal(result.output.vars.PUBLIC_PAGE_WORKSHOP, undefined);
      } else {
        for (const flag of [
          'QUOTE_DRAFT_DISCARD117_ENABLED',
          'CLIENT_PROFILE_EXTENSIONS117_ENABLED',
          'CLUB_REDEMPTION117_ENABLED',
          'PAGE_EDITOR117_ENABLED',
        ]) {
          assert.equal(result.output.vars[flag], 'true', `${JSON.stringify(env)} ${flag}`);
        }
        assert.equal(result.output.vars.PUBLIC_PAGE_WORKSHOP, 'taller-ficticio');
      }
    }
    const base = baseConfig();
    base.vars.CLIENT_PROFILES_WRITES117 = 'true';
    const paused = runConfig({}, base);
    assert.equal(paused.status, 0, paused.stderr);
    assert.equal(paused.output.vars.CLIENT_PROFILES_WRITES117, 'false', 'sobrescribe un valor heredado');
  });

  it('#629 el flujo lee QA_CLIENT_PROFILES_WRITES117 de variables protegidas y nunca de secretos', () => {
    assert.match(text, /^ {6}QA_CLIENT_PROFILES_WRITES117: \$\{\{ vars\.QA_CLIENT_PROFILES_WRITES117 \}\}$/m);
    assert.ok(!/secrets\.QA_CLIENT_PROFILES_WRITES117/.test(text));
  });

  it('#640 la copia inicial borra CLUB_HISTORICAL_CUTOFF117 heredado; solo la escribe el corte previo verificado', () => {
    const base = baseConfig();
    base.vars.CLUB_HISTORICAL_CUTOFF117 = OTHER_CLUB_CORTE;
    for (const env of [{}, { ACTIVAR_TALLER_P7: 'true' }, { PREPARAR_TALLER_P7: 'true' }]) {
      const result = runConfig(env, base);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.output.vars.CLUB_HISTORICAL_CUTOFF117, undefined, JSON.stringify(env));
    }
  });

  it('#640 escribe el corte Club heredado en config.vars antes de deploy y sin imprimir su valor', () => {
    const deployStep = text.slice(text.indexOf('- name: Configurar, migrar y publicar'));
    const writeAt = deployStep.indexOf('CLUB_HISTORICAL_CUTOFF117="$club_corte_previo" node');
    assert.ok(writeAt > 0, 'falta escribir CLUB_HISTORICAL_CUTOFF117');
    assert.ok(deployStep.indexOf('if [[ -n "${club_corte_previo:-}" ]]; then') < writeAt);
    assert.ok(writeAt < deployStep.indexOf('wrangler d1 migrations apply DB --remote'), 'se escribe antes de migrar');
    assert.ok(writeAt < deployStep.indexOf('if wrangler deploy "${deploy_args[@]}" >'), 'se escribe antes de deploy');
    assert.ok(!/echo[^\n]*(?:CLUB_HISTORICAL_CUTOFF117|club_corte_previo)/.test(deployStep), 'no imprime el corte');
    const writer = (() => {
      const marker = 'CLUB_HISTORICAL_CUTOFF117="$club_corte_previo" node --input-type=module <<\'NODE\'\n';
      const start = text.indexOf(marker);
      assert.notEqual(start, -1, 'falta el bloque que escribe CLUB_HISTORICAL_CUTOFF117');
      const codeStart = start + marker.length;
      const end = text.indexOf('\n          NODE', codeStart);
      assert.notEqual(end, -1, 'falta el cierre NODE del corte Club');
      return text.slice(codeStart, end).replace(/^ {10}/gm, '');
    })();
    const dir = mkdtempSync(join(work, 'cutoff-config-'));
    writeFileSync(join(dir, 'wrangler.deploy.jsonc'), JSON.stringify({ vars: { AJUSTE_EXISTENTE: 'conservar' } }));
    const result = spawnSync(process.execPath, ['--input-type=module'], {
      cwd: dir,
      encoding: 'utf8',
      input: writer,
      env: { ...process.env, CLUB_HISTORICAL_CUTOFF117: CLUB_CORTE },
    });
    assert.equal(result.status, 0, result.stderr);
    const written = JSON.parse(readFileSync(join(dir, 'wrangler.deploy.jsonc'), 'utf8'));
    assert.equal(written.vars.CLUB_HISTORICAL_CUTOFF117, CLUB_CORTE);
    assert.equal(written.vars.AJUSTE_EXISTENTE, 'conservar');
    for (const output of [result.stdout, result.stderr]) assert.ok(!output.includes(CLUB_CORTE), 'no imprime el corte');
  });

  it('#640 rechaza las entradas históricas de pedidos y presentaciones antes de escribir la copia, sin apagar Pedidos ni Presentaciones', () => {
    for (const env of [
      { HOLD_MATERIAL_PRESENTATIONS117: 'true' },
      { ACTIVAR_PRESENTACIONES: 'true' },
      { PREPARAR_PEDIDOS: 'true' },
      { ACTIVAR_PEDIDOS: 'true' },
      { HOLD_MATERIAL_PRESENTATIONS117: 'true', ACTIVAR_PRESENTACIONES: 'true' },
      { HOLD_MATERIAL_PRESENTATIONS117: 'true', PREPARAR_PEDIDOS: 'true' },
      { ACTIVAR_PRESENTACIONES: 'true', ACTIVAR_PEDIDOS: 'true' },
      { HOLD_MATERIAL_PRESENTATIONS117: 'true', PUBLIC_TRACK: '0' },
    ]) {
      const result = runConfig(env);
      assert.equal(result.status, 1, JSON.stringify(env));
      assert.match(result.stderr, /entradas históricas preparar_pedidos, activar_pedidos, preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p7/);
      assert.equal(result.output, null, 'no queda copia con pedidos, enlaces o Presentaciones apagados por la vía histórica');
    }
  });

  it('#640 sin TRACK_RATE_LIMITER no publica seguimiento público ni escribe la copia, y no inventa protección', () => {
    for (const env of [{}, { ACTIVAR_TALLER_P7: 'true' }, { PREPARAR_TALLER_P7: 'true' }]) {
      const result = runConfig(env, baseConfig([]));
      assert.equal(result.status, 1);
      assert.match(result.stderr, /TRACK_RATE_LIMITER/);
      assert.equal(result.output, null, 'no queda una copia de despliegue que habilite seguimiento sin límite');
    }
    const historical = runConfig({ ACTIVAR_PRESENTACIONES: 'true' }, baseConfig([]));
    assert.equal(historical.status, 1);
    assert.match(historical.stderr, /entradas históricas.*p7/);
    assert.equal(historical.output, null);
  });

  it('#640 rechaza combinaciones de entradas exclusivas antes de escribir la copia', () => {
    for (const env of [
      { PREPARAR_TALLER_P7: 'true', ACTIVAR_TALLER_P7: 'true' },
    ]) {
      const result = runConfig(env);
      assert.equal(result.status, 1, JSON.stringify(env));
      assert.match(result.stderr, /mismo despacho/);
      assert.equal(result.output, null);
    }
  });

  it('#640 exporta EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED apagado solo en preparación', () => {
    const exportStep = text.slice(text.indexOf('- name: Exportar web para QA'), text.indexOf('\n      - name:', text.indexOf('- name: Exportar web para QA') + 1));
    assert.match(exportStep, /EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED: \$\{\{ inputs\.preparar_taller_p7 == false \}\}/);
    const script = exportStep.slice(exportStep.indexOf('run: |'));
    assert.match(script, /export EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED=false/);
    assert.match(script, /export EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED=true/);
  });

  it('#565 normal y activación añaden los límites públicos sin duplicar ni tocar TRACK u otros', () => {
    const track = { name: 'TRACK_RATE_LIMITER', namespace_id: '1001', simple: { limit: 10, period: 60 } };
    const otro = { name: 'OTRO_RATE_LIMITER', namespace_id: '1002', simple: { limit: 5, period: 60 } };
    const publicViejo = { name: 'PUBLIC_RATE_LIMITER', namespace_id: 'antiguo', simple: { limit: 1, period: 1 } };
    const imageViejo = { name: 'PUBLIC_IMAGE_RATE_LIMITER', namespace_id: 'antiguo-imagen', simple: { limit: 1, period: 1 } };
    const esperados = [
      { name: 'PUBLIC_RATE_LIMITER', namespace_id: '2471', simple: { limit: 60, period: 60 } },
      { name: 'PUBLIC_IMAGE_RATE_LIMITER', namespace_id: '2472', simple: { limit: 240, period: 60 } },
    ];
    for (const env of [{}, { ACTIVAR_TALLER_P7: 'true' }]) {
      const result = runConfig(
        env,
        baseConfig([publicViejo, track, otro, imageViejo, publicViejo]),
      );
      assert.equal(result.status, 0, `${JSON.stringify(env)}: ${result.stderr}`);
      const limits = result.output.ratelimits;
      assert.equal(limits.filter((binding) => binding.name === 'PUBLIC_RATE_LIMITER').length, 1, JSON.stringify(env));
      assert.equal(limits.filter((binding) => binding.name === 'PUBLIC_IMAGE_RATE_LIMITER').length, 1, JSON.stringify(env));
      assert.deepEqual(limits.filter((binding) => binding.name.startsWith('PUBLIC_')), esperados, JSON.stringify(env));
      assert.deepEqual(limits.filter((binding) => binding.name === 'TRACK_RATE_LIMITER'), [track], JSON.stringify(env));
      assert.deepEqual(limits.filter((binding) => binding.name === 'OTRO_RATE_LIMITER'), [otro], JSON.stringify(env));
    }
  });

  it('#565 preparación no añade ni abre los límites públicos y conserva TRACK y los demás', () => {
    const track = { name: 'TRACK_RATE_LIMITER', namespace_id: '1001', simple: { limit: 10, period: 60 } };
    const otro = { name: 'OTRO_RATE_LIMITER', namespace_id: '1002', simple: { limit: 5, period: 60 } };
    const result = runConfig({ PREPARAR_TALLER_P7: 'true' }, baseConfig([track, otro]));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.vars.PUBLIC_PAGE_WORKSHOP, undefined);
    assert.deepEqual(result.output.ratelimits, [track, otro]);
  });

  it('#565 configuración rechaza un secreto no vacío de longitud inválida sin escribir la copia y lo ignora en preparación', () => {
    const secret = 'corto';
    const rejected = runConfig({ QA_PUBLIC_PAGE_PROXY_SECRET: secret });
    assert.equal(rejected.status, 1);
    assert.match(rejected.stdout + rejected.stderr, /QA_PUBLIC_PAGE_PROXY_SECRET no tiene una longitud válida/);
    assert.equal(rejected.output, null);
    assert.ok(!(rejected.stdout + rejected.stderr).includes(secret));
    const prep = runConfig({ PREPARAR_TALLER_P7: 'true', QA_PUBLIC_PAGE_PROXY_SECRET: secret });
    assert.equal(prep.status, 0, prep.stderr);
    assert.ok(prep.output);
  });
});

// #565: secreto opcional del proxy de la página pública: solo viaja al deploy real de activación o publicación
// normal p7, en un JSON privado dentro de temporary, y nunca al dry-run ni al rollback.
describe('#565 secreto del proxy de la página pública', () => {
  const text = flow('deploy-qa.yml');
  const deployStep = () => {
    const start = text.indexOf('- name: Configurar, migrar y publicar');
    assert.notEqual(start, -1, 'falta el paso de configuración, migración y publicación');
    return text.slice(start);
  };
  const validationBlock = () => {
    const start = text.indexOf('          # #565: el secreto del proxy de la página pública es opcional.');
    const end = text.indexOf('          previous_es_lector_pedidos=false', start);
    assert.ok(start > 0 && end > start, 'falta la validación del secreto del proxy');
    return text.slice(start, end).replace(/^ {10}/gm, '');
  };
  const setupBlock = () => {
    const start = text.indexOf('          deploy_args=()');
    const end = text.indexOf('          if wrangler deploy "${deploy_args[@]}"', start);
    assert.ok(start > 0 && end > start, 'falta la preparación del archivo de secretos');
    return text.slice(start, end).replace(/^ {10}/gm, '');
  };
  const runDeploy = ({ env = {}, secret } = {}) => {
    const dir = mkdtempSync(join(work, 'proxy-secret-'));
    const argsFile = join(dir, 'args');
    const scriptFile = join(dir, 'run.sh');
    writeFileSync(scriptFile, [
      'set -eo pipefail',
      `temporary=${JSON.stringify(dir)}`,
      'wrangler() { printf "%s\\n" "$@" > "$FAKE_ARGS"; }',
      validationBlock(),
      setupBlock(),
      'wrangler deploy "${deploy_args[@]}"',
    ].join('\n'));
    const childEnv = { ...process.env, FAKE_ARGS: argsFile, PREPARAR_TALLER_P7: 'false', ...env };
    if (secret === undefined) delete childEnv.QA_PUBLIC_PAGE_PROXY_SECRET;
    else childEnv.QA_PUBLIC_PAGE_PROXY_SECRET = secret;
    const result = spawnSync('bash', [scriptFile.replaceAll('\\', '/')], { encoding: 'utf8', env: childEnv });
    return {
      ...result,
      secretFile: join(dir, 'public-page-proxy-secret.json'),
      args: existsSync(argsFile) ? readFileSync(argsFile, 'utf8').trim().split('\n').filter(Boolean) : [],
    };
  };

  it('#565 el secreto llega solo por env del paso de despliegue desde GitHub secrets y nunca al dry-run ni al rollback', () => {
    const step = deployStep();
    assert.match(step, /^ {10}QA_PUBLIC_PAGE_PROXY_SECRET: \$\{\{ secrets\.QA_PUBLIC_PAGE_PROXY_SECRET \}\}$/m);
    assert.equal((text.match(/secrets\.QA_PUBLIC_PAGE_PROXY_SECRET/g) ?? []).length, 1);
    assert.equal((step.match(/--secrets-file/g) ?? []).length, 1);
    assert.match(step, /if wrangler deploy "\$\{deploy_args\[@\]\}" >"\$temporary\/deploy" 2>&1; then/);
    const dryRun = step.split('\n').find((line) => line.includes('wrangler deploy --dry-run'));
    assert.ok(dryRun && !dryRun.includes('deploy_args') && !dryRun.includes('secrets'));
    const rollback = step.split('\n').find((line) => line.includes('wrangler rollback'));
    assert.ok(rollback && !rollback.includes('deploy_args') && !rollback.includes('secrets'));
  });

  it('#565 sin valor el despliegue conserva los argumentos y no crea el archivo privado', () => {
    for (const secret of [undefined, '']) {
      const r = runDeploy({ secret });
      assert.equal(r.status, 0, r.stderr);
      assert.deepEqual(r.args, ['deploy']);
      assert.ok(!existsSync(r.secretFile));
      assert.match(r.stdout + r.stderr, /^$/);
    }
  });

  it('#565 normal y activación escriben un JSON 0600 en temporary y pasan --secrets-file solo al deploy', () => {
    for (const env of [{}, { ACTIVAR_TALLER_P7: 'true' }]) {
      const secret = 's'.repeat(32);
      const r = runDeploy({ env, secret });
      assert.equal(r.status, 0, `${JSON.stringify(env)}: ${r.stderr}`);
      assert.equal(r.args.length, 3, JSON.stringify(env));
      assert.deepEqual(
        r.args.map((arg, index) => (index === 2 ? normalize(arg) : arg)),
        ['deploy', '--secrets-file', normalize(r.secretFile)],
        JSON.stringify(env),
      );
      assert.ok(existsSync(r.secretFile), JSON.stringify(env));
      if (process.platform === 'win32') {
        assert.ok(text.includes('chmod 600 "$public_proxy_secret_file"'), JSON.stringify(env));
        assert.ok(
          text.includes("writeFileSync(process.argv[1], JSON.stringify({ PUBLIC_PAGE_PROXY_SECRET: secret }), { mode: 0o600 });"),
          JSON.stringify(env),
        );
      } else {
        assert.equal(statSync(r.secretFile).mode & 0o777, 0o600, JSON.stringify(env));
      }
      assert.deepEqual(JSON.parse(readFileSync(r.secretFile, 'utf8')), { PUBLIC_PAGE_PROXY_SECRET: secret });
      for (const output of [r.stdout, r.stderr]) assert.ok(!output.includes(secret), JSON.stringify(env));
    }
  });

  it('#565 rechaza un secreto no vacío con longitud inválida sin crear archivo ni imprimir su valor', () => {
    const secret = 'demasiado-corto';
    const r = runDeploy({ secret });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /QA_PUBLIC_PAGE_PROXY_SECRET no tiene una longitud válida/);
    assert.ok(!existsSync(r.secretFile));
    for (const output of [r.stdout, r.stderr]) assert.ok(!output.includes(secret));
  });

  it('#565 preparación no usa el secreto ni crea el archivo privado', () => {
    const secret = 'p'.repeat(40);
    const r = runDeploy({ env: { PREPARAR_TALLER_P7: 'true' }, secret });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(r.args, ['deploy']);
    assert.ok(!existsSync(r.secretFile));
    for (const output of [r.stdout, r.stderr]) assert.ok(!output.includes(secret));
  });
});

// #628: la sonda final exige el UUID del despliegue nuevo, el SHA de release y los estados literales de la fase.
// Todo se ejecuta con curl y wrangler ficticios; nunca usa red.
describe('#628 sonda del Worker actualizado y rollback seguro', () => {
  const text = flow('deploy-qa.yml');
  const verificationTail = () => {
    const start = text.indexOf('          qa_origin=${EXPO_PUBLIC_API_URL%/}');
    assert.notEqual(start, -1, 'falta el bloque de sonda del Worker actualizado');
    return text.slice(start).replace(/^ {10}/gm, '').trimEnd();
  };
  const PREVIOUS = '11111111-1111-4111-8111-111111111111';
  const NEW_VERSION = '22222222-2222-4222-8222-222222222222';
  const BUNDLE = '/_expo/static/js/web/index-ficticio.js';
  const versionsAfter = ({
    newest = NEW_VERSION,
    newestVersions = [{ version_id: newest, percentage: 100 }],
  } = {}) => JSON.stringify([
    { created_on: '2026-12-20T00:00:00Z', versions: newestVersions },
    { created_on: '2026-12-19T00:00:00Z', versions: [{ version_id: PREVIOUS, percentage: 100 }] },
  ]);
  const healthHeaders = ({
    version = NEW_VERSION,
    sha = RELEASE_SHA,
    presentaciones = 'activo',
    pedidos = 'activo',
    taller = 'activo',
    revisionTaller = '7',
    fichas = 'pausa',
    revisionFichas = '1',
    clubCorte = CLUB_CORTE,
  } = {}) => [
    'x-maca-personas-revision: 1',
    `x-maca-personas-version: ${version}`,
    'x-maca-presentaciones-revision: 1',
    `x-maca-presentaciones-version: ${version}`,
    `x-maca-presentaciones-estado: ${presentaciones}`,
    'x-maca-pedidos-revision: 1',
    `x-maca-pedidos-version: ${version}`,
    `x-maca-pedidos-estado: ${pedidos}`,
    `x-maca-taller-revision: ${revisionTaller}`,
    `x-maca-taller-estado: ${taller}`,
    `x-maca-fichas-revision: ${revisionFichas}`,
    `x-maca-fichas-estado: ${fichas}`,
    `x-maca-release-sha: ${sha}`,
    ...(clubCorte === null ? [] : [`x-maca-club-corte: ${clubCorte}`]),
  ].join('\r\n') + '\r\n';

  const runVerification = ({
    env = {},
    healthHeaders: healthResponseHeaders = 'content-type: text/plain; charset=utf-8\r\n',
    apiHealthHeaders = healthHeaders(),
    healthStatus = '200',
    apiHealthStatus = '401',
    healthBody = 'ok',
    versions = versionsAfter(),
    previousEsLectorPresentaciones = 'true',
    previousEsLectorPedidos = 'true',
    previousEsTallerP7,
    previousEsLectorFichas,
    previousFichasEstado,
    clubCortePrevio,
  } = {}) => {
    const dir = mkdtempSync(join(work, 'sonda-worker-'));
    const summary = join(dir, 'summary.md');
    const log = join(dir, 'wrangler.log');
    const previousTaller = previousEsTallerP7 ?? (
      env.PREPARAR_TALLER_P7 === 'true' ? 'p6'
        : env.ACTIVAR_TALLER_P7 === 'true' ? 'pausa'
          : 'activo'
    );
    const expectedClubCorte = clubCortePrevio !== undefined
      ? clubCortePrevio
      : previousTaller === 'p6' ? '' : CLUB_CORTE;
    const script = [
      'set -eo pipefail',
      `temporary=${JSON.stringify(dir)}`,
      `previous="${PREVIOUS}"`,
      `bundle="${BUNDLE}"`,
      'GITHUB_RUN_ID=123',
      'sleep() { :; }',
      ...(previousEsLectorPresentaciones !== undefined ? [`previous_es_lector_presentaciones=${JSON.stringify(previousEsLectorPresentaciones)}`] : []),
      ...(previousEsLectorPedidos !== undefined ? [`previous_es_lector_pedidos=${JSON.stringify(previousEsLectorPedidos)}`] : []),
      `previous_es_taller_p7=${JSON.stringify(previousTaller)}`,
      `previous_es_lector_p7_pausa=${JSON.stringify(previousTaller === 'pausa' ? 'true' : 'false')}`,
      `previous_es_lector_p7_activo=${JSON.stringify(previousTaller === 'activo' ? 'true' : 'false')}`,
      `previous_es_lector_fichas=${JSON.stringify(previousEsLectorFichas ?? (previousFichasEstado === 'pausa' || previousFichasEstado === 'activo' ? 'true' : 'false'))}`,
      `previous_fichas_estado=${JSON.stringify(previousFichasEstado ?? 'legado')}`,
      `club_corte_previo=${JSON.stringify(expectedClubCorte)}`,
      `club_corte_desde_metadata=${JSON.stringify(previousTaller === 'p6' && expectedClubCorte === '' ? 'true' : 'false')}`,
      'curl() {',
      '  local header_file="" output_file="" url=""',
      '  while (($#)); do',
      '    case "$1" in',
      '      -D|--dump-header) header_file=$2; shift 2 ;;',
      '      -o|--output) output_file=$2; shift 2 ;;',
      '      --header|-H|--max-time) shift 2 ;;',
      '      --write-out) shift 2 ;;',
      '      --silent|-s|-S) shift ;;',
      '      *) url=$1; shift ;;',
      '    esac',
      '  done',
      '  if [[ "$url" == *"/api/v1/health?"* ]]; then',
      '    if [[ -n "$header_file" ]]; then printf "%s" "$FAKE_API_HEALTH_HEADERS" > "$header_file"; fi',
      '    if [[ -n "$output_file" ]]; then printf "%s" "$FAKE_API_HEALTH_BODY" > "$output_file"; fi',
      '    printf "%s" "$FAKE_API_HEALTH_STATUS"',
      '  elif [[ "$url" == *"/health?"* ]]; then',
      '    if [[ -n "$header_file" ]]; then printf "%s" "$FAKE_HEALTH_HEADERS" > "$header_file"; fi',
      '    if [[ -n "$output_file" ]]; then printf "%s" "$FAKE_HEALTH_BODY" > "$output_file"; fi',
      '    printf "%s" "$FAKE_HEALTH_STATUS"',
      '  elif [[ "$url" == *"/api/v1/account"* ]]; then',
      '    if [[ -n "$output_file" ]]; then printf "%s" "$FAKE_API_BODY" > "$output_file"; fi',
      '    printf "%s" "$FAKE_API_STATUS"',
      '  else',
      '    if [[ -n "$output_file" ]]; then printf "%s" "$FAKE_PAGE_BODY" > "$output_file"; fi',
      '    printf "%s" "$FAKE_PAGE_STATUS"',
      '  fi',
      '}',
      'wrangler() {',
      '  case "$1" in',
      '    deploy) return "$FAKE_DEPLOY_STATUS" ;;',
      '    deployments) printf "%s" "$FAKE_VERSIONS_AFTER"; return "$FAKE_LIST_STATUS" ;;',
      '    rollback) printf "%s\\n" "$*" >> "$FAKE_WRANGLER_LOG"; return "$FAKE_ROLLBACK_STATUS" ;;',
      '  esac',
      '  return 1',
      '}',
      verificationTail(),
    ].join('\n');
    const scriptFile = join(dir, 'run.sh');
    writeFileSync(scriptFile, script);
    const result = spawnSync('bash', [scriptFile.replaceAll('\\', '/')], {
      encoding: 'utf8',
      env: {
        ...process.env,
        GITHUB_STEP_SUMMARY: summary,
        GITHUB_SHA: RELEASE_SHA,
        EXPO_PUBLIC_API_URL: 'https://api.example.test',
        PREPARAR_TALLER_P7: 'false',
        ACTIVAR_TALLER_P7: 'false',
        QA_CLIENT_PROFILES_WRITES117: 'false',
        ...env,
        FAKE_HEALTH_HEADERS: healthResponseHeaders,
        FAKE_HEALTH_STATUS: healthStatus,
        FAKE_HEALTH_BODY: healthBody,
        FAKE_API_HEALTH_HEADERS: apiHealthHeaders,
        FAKE_API_HEALTH_STATUS: apiHealthStatus,
        FAKE_API_HEALTH_BODY: '{"error":"unauthenticated"}',
        FAKE_PAGE_BODY: `<div id="root"></div><script src="${BUNDLE}"></script>`,
        FAKE_PAGE_STATUS: '200',
        FAKE_API_BODY: '{"error":"unauthenticated"}',
        FAKE_API_STATUS: '401',
        FAKE_VERSIONS_AFTER: versions,
        FAKE_LIST_STATUS: '0',
        FAKE_DEPLOY_STATUS: '0',
        FAKE_WRANGLER_LOG: log,
        FAKE_ROLLBACK_STATUS: '0',
      },
    });
    return {
      ...result,
      summary: existsSync(summary) ? readFileSync(summary, 'utf8') : '',
      calls: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean) : [],
    };
  };

  it('#640 solo da PASS con el UUID nuevo exacto, el SHA esperado y los estados literales de cada fase p7', () => {
    const phases = [
      { label: 'normal', env: {}, presentaciones: 'activo', pedidos: 'activo', taller: 'activo' },
      { label: 'activación p7', env: { ACTIVAR_TALLER_P7: 'true' }, presentaciones: 'activo', pedidos: 'activo', taller: 'activo' },
      { label: 'preparación p7', env: { PREPARAR_TALLER_P7: 'true' }, presentaciones: 'activo', pedidos: 'activo', taller: 'pausa' },
    ];
    for (const phase of phases) {
      const r = runVerification({
        env: phase.env,
        apiHealthHeaders: healthHeaders({ presentaciones: phase.presentaciones, pedidos: phase.pedidos, taller: phase.taller }),
      });
      assert.equal(r.status, 0, `${phase.label}: ${r.stdout}${r.stderr}`);
      assert.match(r.summary, /PASS QA\. Worker, página con el paquete nuevo y API del taller verificados\./, phase.label);
      assert.deepEqual(r.calls, [], phase.label);
    }
  });

  it('#629 la sonda desplegada exige X-Maca-Fichas-Revision: 1 y X-Maca-Fichas-Estado activo al activar o pausa por omisión/false', () => {
    for (const [label, env, expectedFichas] of [
      ['pausa por omisión', {}, 'pausa'],
      ['pausa con false', { QA_CLIENT_PROFILES_WRITES117: 'false' }, 'pausa'],
      ['activo con true exacto', { QA_CLIENT_PROFILES_WRITES117: 'true' }, 'activo'],
    ]) {
      const r = runVerification({
        env,
        previousFichasEstado: expectedFichas === 'activo' ? 'pausa' : 'legado',
        apiHealthHeaders: healthHeaders({ fichas: expectedFichas }),
      });
      assert.equal(r.status, 0, `${label}: ${r.stdout}${r.stderr}`);
      assert.match(r.summary, /PASS QA\./, label);
      assert.deepEqual(r.calls, [], label);
    }
    for (const [label, env, apiHealthHeaders, previousFichasEstado] of [
      ['cabecera ausente al activar', { QA_CLIENT_PROFILES_WRITES117: 'true' }, healthHeaders({ fichas: 'activo' }).replace(/x-maca-fichas-revision: 1\r\n/, '').replace(/x-maca-fichas-estado: activo\r\n/, ''), 'pausa'],
      ['cabecera activa con variable false', {}, healthHeaders({ fichas: 'activo' }), 'legado'],
      ['cabecera pausa al activar', { QA_CLIENT_PROFILES_WRITES117: 'true' }, healthHeaders({ fichas: 'pausa' }), 'pausa'],
      ['estado inválido', {}, healthHeaders({ fichas: 'otro' }), 'legado'],
      ['revisión distinta', { QA_CLIENT_PROFILES_WRITES117: 'true' }, healthHeaders({ fichas: 'activo', revisionFichas: '2' }), 'pausa'],
      ['revisión duplicada', {}, `${healthHeaders()}x-maca-fichas-revision: 1\r\n`, 'legado'],
      ['estado duplicado', { QA_CLIENT_PROFILES_WRITES117: 'true' }, `${healthHeaders({ fichas: 'activo' })}x-maca-fichas-estado: activo\r\n`, 'pausa'],
    ]) {
      const r = runVerification({ env, apiHealthHeaders, previousFichasEstado });
      assert.equal(r.status, 1, label);
      assert.ok(!r.summary.includes('PASS QA.'), label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
  });

  it('#640 exige X-Maca-Taller-Revision: 7 y X-Maca-Taller-Estado pausa|activo exactos y sin duplicar', () => {
    const cases = [
      ['revisión p7 ausente', { apiHealthHeaders: healthHeaders().replace(/x-maca-taller-revision: 7\r\n/, '') }],
      ['revisión p7 distinta', { apiHealthHeaders: healthHeaders({ revisionTaller: '6' }) }],
      ['estado p7 ausente', { apiHealthHeaders: healthHeaders().replace(/x-maca-taller-estado: activo\r\n/, '') }],
      ['estado p7 en pausa en normal', { apiHealthHeaders: healthHeaders({ taller: 'pausa' }) }],
      ['estado p7 activo en preparación', { env: { PREPARAR_TALLER_P7: 'true' }, apiHealthHeaders: healthHeaders({ taller: 'activo' }) }],
      ['estado p7 en pausa en activación', { env: { ACTIVAR_TALLER_P7: 'true' }, apiHealthHeaders: healthHeaders({ taller: 'pausa' }) }],
      ['revisión p7 duplicada', { apiHealthHeaders: `${healthHeaders()}x-maca-taller-revision: 7\r\n` }],
      ['estado p7 duplicado', { apiHealthHeaders: `${healthHeaders()}x-maca-taller-estado: activo\r\n` }],
      ['estado p7 inválido', { apiHealthHeaders: healthHeaders({ taller: 'invalido' }) }],
    ];
    for (const [label, options] of cases) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.ok(!r.summary.includes('PASS QA.'), label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
  });

  it('#640 sonda Club: normal, activación y repetir preparación sobre p7 exigen igualdad exacta con el corte previo', () => {
    const phases = [
      { label: 'normal', env: {}, previousEsTallerP7: 'activo', taller: 'activo' },
      { label: 'activación p7', env: { ACTIVAR_TALLER_P7: 'true' }, previousEsTallerP7: 'pausa', taller: 'activo' },
      { label: 'repetir preparación p7', env: { PREPARAR_TALLER_P7: 'true' }, previousEsTallerP7: 'pausa', taller: 'pausa' },
    ];
    for (const phase of phases) {
      const base = { env: phase.env, previousEsTallerP7: phase.previousEsTallerP7 };
      const valid = runVerification({
        ...base,
        apiHealthHeaders: healthHeaders({ taller: phase.taller }),
      });
      assert.equal(valid.status, 0, `${phase.label}: ${valid.stdout}${valid.stderr}`);
      assert.match(valid.summary, /PASS QA\./, phase.label);
      for (const [label, apiHealthHeaders] of [
        ['ausente', healthHeaders({ taller: phase.taller, clubCorte: null })],
        ['duplicado', `${healthHeaders({ taller: phase.taller })}x-maca-club-corte: ${CLUB_CORTE}\r\n`],
        ['alterado', healthHeaders({ taller: phase.taller, clubCorte: OTHER_CLUB_CORTE })],
        ['no canónico', healthHeaders({ taller: phase.taller, clubCorte: '2026-12-20T12:00:00+00:00' })],
        ['fecha imposible', healthHeaders({ taller: phase.taller, clubCorte: '2026-02-30T12:00:00.000Z' })],
      ]) {
        const r = runVerification({ ...base, apiHealthHeaders });
        assert.equal(r.status, 1, `${phase.label} ${label}`);
        assert.ok(!r.summary.includes('PASS QA.'), `${phase.label} ${label}`);
        assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], `${phase.label} ${label}`);
        assert.match(r.summary, /Wrangler restauró la versión anterior/, `${phase.label} ${label}`);
      }
    }
  });

  it('#640 sonda Club: primera preparación p7 desde p6 sin corte previo exige un corte canónico derivado de metadata', () => {
    const base = { env: { PREPARAR_TALLER_P7: 'true' }, previousEsTallerP7: 'p6' };
    for (const [label, clubCorte] of [
      ['con milisegundos', CLUB_CORTE],
      ['sin milisegundos canónico', '2026-12-20T12:00:00Z'],
    ]) {
      const valid = runVerification({
        ...base,
        apiHealthHeaders: healthHeaders({ taller: 'pausa', clubCorte }),
      });
      assert.equal(valid.status, 0, `${label}: ${valid.stdout}${valid.stderr}`);
      assert.match(valid.summary, /PASS QA\./, label);
    }
    for (const [label, apiHealthHeaders] of [
      ['ausente', healthHeaders({ taller: 'pausa', clubCorte: null })],
      ['duplicado', `${healthHeaders({ taller: 'pausa' })}x-maca-club-corte: ${CLUB_CORTE}\r\n`],
      ['no canónico', healthHeaders({ taller: 'pausa', clubCorte: '2026-12-20T12:00:00+00:00' })],
      ['fecha imposible', healthHeaders({ taller: 'pausa', clubCorte: '2026-02-30T12:00:00.000Z' })],
    ]) {
      const r = runVerification({ ...base, apiHealthHeaders });
      assert.equal(r.status, 1, label);
      assert.ok(!r.summary.includes('PASS QA.'), label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
  });

  it('#628 /health (200 ok) y /api/v1/health (401 con cabeceras) se prueban por separado y en ese orden', () => {
    const probeHealth = text.match(/^ {10}probe_health\(\) \{\n[\s\S]*?^ {10}\}$/m)?.[0];
    assert.ok(probeHealth, 'falta probe_health');
    assert.match(probeHealth, /\$qa_origin\/health\?/);
    assert.doesNotMatch(probeHealth, /\/api\/v1\/health\?/);
    assert.match(probeHealth, /== 200/);
    assert.match(probeHealth, /grep -qx 'ok' "\$output"/);

    const probeHealthApi = text.match(/^ {10}probe_health_api\(\) \{\n[\s\S]*?^ {10}\}$/m)?.[0];
    assert.ok(probeHealthApi, 'falta probe_health_api');
    assert.match(probeHealthApi, /\$qa_origin\/api\/v1\/health\?/);
    assert.doesNotMatch(probeHealthApi, /\$qa_origin\/health\?/);
    assert.match(probeHealthApi, /-D "\$headers"/);
    assert.match(probeHealthApi, /== 401/);

    assert.match(
      text,
      /if probe_health "\$temporary\/health" \\\n\s+&& probe_health_api "\$temporary\/health-headers" \\\n\s+&& worker_health_ok "\$temporary\/health-headers" "\$post_deploy_version" \\/,
    );
  });

  it('#628 rechaza y revierte si /health y /api/v1/health intercambian 200 y 401', () => {
    for (const [label, options] of [
      ['invertidos', { healthStatus: '401', apiHealthStatus: '200' }],
      ['API health sin el 401', { healthStatus: '200', apiHealthStatus: '200' }],
    ]) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.ok(!r.summary.includes('PASS QA.'), label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
  });

  it('#628 rechaza y revierte si /health no responde 200 con cuerpo ok', () => {
    for (const [label, options] of [
      ['cuerpo distinto', { healthBody: 'no' }],
      ['estado distinto', { healthStatus: '503' }],
    ]) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.ok(!r.summary.includes('PASS QA.'), label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
  });

  it('#628 rechaza y revierte si las marcas del Worker solo están en /health y faltan en /api/v1/health', () => {
    const r = runVerification({
      healthHeaders: healthHeaders(),
      apiHealthHeaders: 'content-type: application/json\r\n',
    });
    assert.equal(r.status, 1);
    assert.ok(!r.summary.includes('PASS QA.'));
    assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`]);
    assert.match(r.summary, /Wrangler restauró la versión anterior/);
  });

  it('si queda Worker anterior, SHA viejo, estado distinto o marcador duplicado, revierte al Worker previo seguro', () => {
    const cases = [
      ['versión anterior', { apiHealthHeaders: healthHeaders({ version: PREVIOUS }) }],
      ['SHA distinto', { apiHealthHeaders: healthHeaders({ sha: OTHER_RELEASE_SHA }) }],
      ['pedidos en estado distinto', { apiHealthHeaders: healthHeaders({ pedidos: 'pausa' }) }],
      ['Presentaciones en estado distinto', { apiHealthHeaders: healthHeaders({ presentaciones: 'pausa' }) }],
      ['versión duplicada', { apiHealthHeaders: `${healthHeaders()}x-maca-pedidos-version: ${NEW_VERSION}\r\n` }],
      ['estado duplicado', { apiHealthHeaders: `${healthHeaders()}x-maca-pedidos-estado: activo\r\n` }],
      ['estado taller duplicado', { apiHealthHeaders: `${healthHeaders()}x-maca-taller-estado: activo\r\n` }],
      ['SHA duplicado', { apiHealthHeaders: `${healthHeaders()}x-maca-release-sha: ${RELEASE_SHA}\r\n` }],
      ['despliegue anterior', { versions: versionsAfter({ newest: PREVIOUS }), apiHealthHeaders: healthHeaders({ version: PREVIOUS }) }],
      ['versiones activas duplicadas', {
        versions: versionsAfter({
          newestVersions: [
            { version_id: NEW_VERSION, percentage: 100 },
            { version_id: PREVIOUS, percentage: 100 },
          ],
        }),
      }],
    ];
    for (const [label, options] of cases) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.ok(!r.summary.includes('PASS QA.'), label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
  });

  it('#640 en activación y rama normal no revierte si el lector previo no quedó verificado o el estado p7 no corresponde', () => {
    for (const env of [{ ACTIVAR_TALLER_P7: 'true' }, {}]) {
      const r = runVerification({
        env,
        apiHealthHeaders: healthHeaders({ pedidos: 'pausa', taller: env.ACTIVAR_TALLER_P7 ? 'pausa' : 'activo' }),
        previousEsLectorPedidos: 'false',
      });
      assert.equal(r.status, 1, JSON.stringify(env));
      assert.deepEqual(r.calls, [], JSON.stringify(env));
      assert.match(r.summary, /Rollback bloqueado/, JSON.stringify(env));
    }
    const wrongTaller = runVerification({
      env: { PREPARAR_TALLER_P7: 'true' },
      apiHealthHeaders: healthHeaders({ taller: 'activo' }),
      previousEsTallerP7: 'activo',
    });
    assert.equal(wrongTaller.status, 1);
    assert.deepEqual(wrongTaller.calls, []);
    assert.match(wrongTaller.summary, /Rollback bloqueado/);
  });

  it('#629 rollback seguro: primera activación solo vuelve al lector previo en pausa compatible; actualización activa conserva el activo compatible', () => {
    const failure = { healthBody: 'no' };
    for (const [label, options] of [
      ['primera activación vuelve al pausa previo', { env: { QA_CLIENT_PROFILES_WRITES117: 'true' }, previousFichasEstado: 'pausa', ...failure }],
      ['actualización activa vuelve al activo previo', { env: { QA_CLIENT_PROFILES_WRITES117: 'true' }, previousFichasEstado: 'activo', ...failure }],
      ['lector en pausa vuelve al pausa previo', { env: { QA_CLIENT_PROFILES_WRITES117: 'false' }, previousFichasEstado: 'pausa', ...failure }],
      ['publicación inicial false vuelve al legado', { env: {}, previousFichasEstado: 'legado', ...failure }],
    ]) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
    for (const [label, options] of [
      ['primera activación no vuelve al legado sin lector', { env: { QA_CLIENT_PROFILES_WRITES117: 'true' }, previousFichasEstado: 'legado', previousEsLectorFichas: 'false', ...failure }],
      ['activación no vuelve a pausa no verificada', { env: { QA_CLIENT_PROFILES_WRITES117: 'true' }, previousFichasEstado: 'pausa', previousEsLectorFichas: 'false', ...failure }],
      ['actualización activa no vuelve a activo no verificado', { env: { QA_CLIENT_PROFILES_WRITES117: 'true' }, previousFichasEstado: 'activo', previousEsLectorFichas: 'false', ...failure }],
    ]) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.deepEqual(r.calls, [], label);
      assert.match(r.summary, /Rollback bloqueado/, label);
    }
  });

  it('#640 rollback: primera preparación vuelve al p6 verificado, primera activación al p7 pausado y normal al p7 activo verificado', () => {
    const cases = [
      ['preparación desde p6', { env: { PREPARAR_TALLER_P7: 'true' }, previousEsTallerP7: 'p6', healthBody: 'no' }],
      ['preparación desde p7 en pausa', { env: { PREPARAR_TALLER_P7: 'true' }, previousEsTallerP7: 'pausa', healthBody: 'no' }],
      ['activación desde p7 en pausa', { env: { ACTIVAR_TALLER_P7: 'true' }, previousEsTallerP7: 'pausa', healthBody: 'no' }],
      ['normal desde p7 activo', { env: {}, previousEsTallerP7: 'activo', healthBody: 'no' }],
    ];
    for (const [label, options] of cases) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.deepEqual(r.calls, [`rollback ${PREVIOUS} --yes --message Restauración automática de QA`], label);
      assert.match(r.summary, /Wrangler restauró la versión anterior/, label);
    }
    for (const [label, options] of [
      ['normal no vuelve a p7 en pausa', { env: {}, previousEsTallerP7: 'pausa', healthBody: 'no' }],
      ['activación no vuelve a p6', { env: { ACTIVAR_TALLER_P7: 'true' }, previousEsTallerP7: 'p6', healthBody: 'no' }],
    ]) {
      const r = runVerification(options);
      assert.equal(r.status, 1, label);
      assert.deepEqual(r.calls, [], label);
      assert.match(r.summary, /Rollback bloqueado/, label);
    }
  });
});

describe('aviso de privacidad en la web publicada (m2)', () => {
  it('EXPO_PUBLIC_PRIVACY_URL sale de una variable del entorno o del repositorio, nunca escrita en el flujo', () => {
    const text = flow('deploy-qa.yml');
    const lines = text.split('\n').filter((line) => /EXPO_PUBLIC_PRIVACY_URL:/.test(line));
    assert.deepEqual(lines.map((line) => line.trim()), ['EXPO_PUBLIC_PRIVACY_URL: ${{ vars.EXPO_PUBLIC_PRIVACY_URL }}']);
    assert.ok(text.indexOf('EXPO_PUBLIC_PRIVACY_URL:') < text.indexOf('npm run export:web'), 'llega antes de exportar');
  });
});
