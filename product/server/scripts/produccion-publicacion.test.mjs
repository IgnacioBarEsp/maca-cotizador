// Auditoría de publicación (19 dic 2026): punto de regreso de Time Travel y respaldo antes de migrar en
// «Publicar taller (producción)» (M1), candado contra mapas de código en la exportación web (m5) y aviso de
// privacidad en el export (m2). Datos ficticios; nada toca Cloudflare.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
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

  it('#628 bloquea las entradas históricas #615 antes de exportar, configurar o migrar', () => {
    const exportStart = text.indexOf('- name: Exportar web para QA');
    assert.ok(exportStart > 0, 'falta el paso de exportación');
    const exportStep = text.slice(exportStart, text.indexOf('\n      - name:', exportStart + 1));
    const exportGuard = exportStep.indexOf('if [[ "${EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117:-false}" == "true" || "${ACTIVAR_PRESENTACIONES:-false}" == "true" ]]; then');
    assert.ok(exportGuard > 0, 'falta el rechazo histórico en la exportación');
    assert.match(exportStep.slice(exportGuard, exportGuard + 400), /entradas históricas preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p6/);
    assert.ok(exportGuard < exportStep.indexOf('npm run export:web'), 'el rechazo va antes de exportar');

    const deployStep = text.slice(text.indexOf('- name: Configurar, migrar y publicar'));
    const deployGuard = deployStep.indexOf('if [[ "${HOLD_MATERIAL_PRESENTATIONS117:-false}" == "true" || "${ACTIVAR_PRESENTACIONES:-false}" == "true" ]]; then');
    assert.ok(deployGuard > 0, 'falta el rechazo histórico en configuración y migración');
    assert.match(deployStep.slice(deployGuard, deployGuard + 400), /entradas históricas preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p6/);
    for (const later of ["node --input-type=module <<'NODE'", 'wrangler d1 migrations apply DB --remote', 'wrangler deploy >']) {
      assert.ok(deployGuard < deployStep.indexOf(later), `el rechazo va antes de ${later}`);
    }
  });

  it('#628 rechaza las entradas históricas #615 en la compatibilidad sin migrar ni publicar', () => {
    const cases = [
      { label: 'preparar presentaciones', env: { presentacionesHold: 'true' } },
      { label: 'activar presentaciones', env: { activarPresentaciones: 'true' } },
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
        assert.match(result.stdout, /entradas históricas preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p6/, `${hold} ${label}`);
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
      compatBlock(),
      'echo "PREV_ES_LECTOR=${previous_es_lector_presentaciones:-unset}"',
      'echo "PREV_ES_LECTOR_PEDIDOS=${previous_es_lector_pedidos:-unset}"',
      'echo COMPAT_OK',
    ].join('\n');
    const scriptFile = join(dir, 'run.sh');
    writeFileSync(scriptFile, script);
    return spawnSync('bash', [scriptFile.replaceAll('\\', '/')], {
      encoding: 'utf8',
      env: {
        ...process.env,
        HOLD_ACCOUNT_REMOVAL117: hold,
        HOLD_MATERIAL_PRESENTATIONS117: presentacionesHold,
        ACTIVAR_PRESENTACIONES: activarPresentaciones,
        PREPARAR_PEDIDOS: prepararPedidos,
        ACTIVAR_PEDIDOS: activarPedidos,
        EXPO_PUBLIC_API_URL: apiUrl,
        GITHUB_RUN_ID: '123',
        GITHUB_SHA: githubSha,
        FAKE_HEADERS: headers,
        FAKE_STATUS: status,
        FAKE_PRESENTACIONES_HEADERS: presentacionesHeaders,
        FAKE_PRESENTACIONES_STATUS: presentacionesStatus,
        FAKE_PEDIDOS_HEADERS: pedidosHeaders,
        FAKE_PEDIDOS_STATUS: pedidosStatus,
      },
    });
  };

  const PERSONAS_OK = 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PRESENTACIONES_BASE = 'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PRESENTACIONES_ACTIVO = `${PRESENTACIONES_BASE}x-maca-presentaciones-estado: activo\r\n`;
  const PRESENTACIONES_PAUSA = `${PRESENTACIONES_BASE}x-maca-presentaciones-estado: pausa\r\n`;
  const PEDIDOS_BASE = 'x-maca-pedidos-revision: 1\r\nx-maca-pedidos-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PEDIDOS_ACTIVO = `${PEDIDOS_BASE}x-maca-pedidos-estado: activo\r\n`;
  const PEDIDOS_PAUSA = `${PEDIDOS_BASE}x-maca-pedidos-estado: pausa\r\n`;
  const RELEASE_HEADER = `x-maca-release-sha: ${RELEASE_SHA}\r\n`;
  const RELEASE_OLD_HEADER = `x-maca-release-sha: ${OTHER_RELEASE_SHA}\r\n`;
  const P6_ESTABLE = {
    presentacionesStatus: '401',
    presentacionesHeaders: PRESENTACIONES_ACTIVO,
    pedidosStatus: '401',
    pedidosHeaders: PEDIDOS_ACTIVO,
  };
  const p6Modes = [
    { label: 'normal', prepararPedidos: 'false', activarPedidos: 'false', pedidosHeaders: PEDIDOS_ACTIVO },
    { label: 'preparación', prepararPedidos: 'true', activarPedidos: 'false', pedidosHeaders: 'content-type: application/json\r\n' },
    { label: 'activación', prepararPedidos: 'false', activarPedidos: 'true', pedidosHeaders: `${PEDIDOS_PAUSA}${RELEASE_HEADER}` },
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

  it('#628 activación de pedidos: rechaza un escritor p6 activo aunque traiga SHA, porque exige el lector p6 en pausa exacto', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: `${PEDIDOS_ACTIVO}${RELEASE_HEADER}`,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'));
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#628 publicación habitual de mismo contrato: exige el escritor p6 activo previo y rechaza el lector pausado', () => {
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
      pedidosHeaders: PEDIDOS_PAUSA,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'));
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#628 regular posterior: acepta 401 con escritor p6 previo activo y conserva el rollback a ese lector', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: PEDIDOS_ACTIVO,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR=true/);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#628 regular posterior: rechaza lector p5 sin marcadores p6 activos, sin migraciones', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: 'content-type: application/json\r\n',
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.match(result.stdout, /x-maca-pedidos-version: 11111111-1111-4111-8111-111111111111/);
    assert.ok(!result.stdout.includes('PREV_ES_LECTOR_PEDIDOS=true'));
    assert.ok(!result.stdout.includes('COMPAT_OK'));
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
      assert.match(result.stdout, /entradas históricas preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p6/i);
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

  it('#615 histórico: preparar_reversion_presentaciones se rechaza con cualquier base previa y no publica pausa', () => {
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
      assert.match(result.stdout, /entradas históricas preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p6/i);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#628 preparación de pedidos: acepta la base p5 con Presentaciones activa y publica p6 en pausa', () => {
    for (const [label, pedidosHeaders] of [
      ['base p5 sin marcadores de pedidos', 'content-type: application/json\r\n'],
      ['reintento sobre p6 ya en pausa', PEDIDOS_PAUSA],
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        prepararPedidos: 'true',
        activarPedidos: 'false',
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
      assert.match(result.stdout, /COMPAT_OK/);
    }
  });

  it('#628 preparación de pedidos: exige Presentaciones activa y no acepta un p6 activo como base', () => {
    for (const [presentacionesHeaders, pedidosHeaders] of [
      [PRESENTACIONES_PAUSA, 'content-type: application/json\r\n'],
      [PRESENTACIONES_ACTIVO, PEDIDOS_ACTIVO],
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        prepararPedidos: 'true',
        activarPedidos: 'false',
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders,
        pedidosStatus: '401',
        pedidosHeaders,
      });
      assert.equal(result.status, 1);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#628 activación explícita de pedidos: acepta solo el lector p6 previo exacto en pausa', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'false',
      activarPedidos: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: `${PEDIDOS_PAUSA}${RELEASE_HEADER}`,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#628 activación explícita: exige x-maca-release-sha única igual al GITHUB_SHA exacto', () => {
    for (const [label, pedidosHeaders, githubSha] of [
      ['sin cabecera SHA', PEDIDOS_PAUSA, RELEASE_SHA],
      ['SHA de otro commit', `${PEDIDOS_PAUSA}${RELEASE_OLD_HEADER}`, RELEASE_SHA],
      ['SHA duplicada', `${PEDIDOS_PAUSA}${RELEASE_HEADER}${RELEASE_HEADER}`, RELEASE_SHA],
      ['GITHUB_SHA incompleto', `${PEDIDOS_PAUSA}${RELEASE_HEADER}`, RELEASE_SHA.slice(0, 39)],
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'false',
        prepararPedidos: 'false',
        activarPedidos: 'true',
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

  it('#628 publicación normal: permite main más nuevo si el previo es un p6 activo de otro SHA', () => {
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
      pedidosHeaders: `${PEDIDOS_ACTIVO}${RELEASE_OLD_HEADER}`,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#628 preparación de pedidos: acepta el p5 real sin x-maca-release-sha antes de migrar', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      prepararPedidos: 'true',
      activarPedidos: 'false',
      githubSha: RELEASE_SHA,
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: 'content-type: application/json\r\n',
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR_PEDIDOS=true/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#628 activación, normal y preparación rechazan marcadores de pedidos ausentes, distintos o duplicados', () => {
    const modes = [
      { label: 'activación', prepararPedidos: 'false', activarPedidos: 'true', good: `${PEDIDOS_PAUSA}${RELEASE_HEADER}` },
      { label: 'normal', prepararPedidos: 'false', activarPedidos: 'false', good: PEDIDOS_ACTIVO },
      { label: 'preparación', prepararPedidos: 'true', activarPedidos: 'false', good: PEDIDOS_PAUSA },
    ];
    for (const { label, prepararPedidos, activarPedidos, good } of modes) {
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
          prepararPedidos,
          activarPedidos,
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

  it('#628 entradas exclusivas: rechaza preparar y activar pedidos en el mismo despacho', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      prepararPedidos: 'true',
      activarPedidos: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
      pedidosStatus: '401',
      pedidosHeaders: PEDIDOS_PAUSA,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se pueden preparar y activar pedidos/i);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#628 rechaza cualquier combinación de entradas históricas de Presentaciones con pedidos antes de migrar', () => {
    for (const [presentacionesHold, activarPresentaciones] of [['true', 'false'], ['false', 'true']]) {
      for (const [prepararPedidos, activarPedidos] of [['true', 'false'], ['false', 'true']]) {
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
            pedidosHeaders: PEDIDOS_PAUSA,
          });
          assert.equal(result.status, 1, `${hold}/${presentacionesHold}/${activarPresentaciones}/${prepararPedidos}/${activarPedidos}`);
          assert.match(result.stdout, /entradas históricas preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p6/i);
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
  const startAnchor = '          if [[ "${HOLD_MATERIAL_PRESENTATIONS117:-false}" != "true" && "${previous_es_lector_presentaciones:-false}" != "true" ]]; then';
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
    presentacionesHold = 'false',
    previousEsLector = 'false',
    rollback = '0',
    prepararPedidos,
    activarPedidos,
    activarPresentaciones,
    previousEsLectorPedidos,
  } = {}) => {
    const dir = mkdtempSync(join(work, 'rollback-'));
    const summary = join(dir, 'resumen.md');
    const log = join(dir, 'wrangler.log');
    const script = [
      'set -eo pipefail',
      `temporary=${JSON.stringify(dir)}`,
      'previous="11111111-1111-4111-8111-111111111111"',
      `HOLD_MATERIAL_PRESENTATIONS117=${JSON.stringify(presentacionesHold)}`,
      `previous_es_lector_presentaciones=${JSON.stringify(previousEsLector)}`,
      ...(prepararPedidos !== undefined ? [`PREPARAR_PEDIDOS=${JSON.stringify(prepararPedidos)}`] : []),
      ...(activarPedidos !== undefined ? [`ACTIVAR_PEDIDOS=${JSON.stringify(activarPedidos)}`] : []),
      ...(activarPresentaciones !== undefined ? [`ACTIVAR_PRESENTACIONES=${JSON.stringify(activarPresentaciones)}`] : []),
      ...(previousEsLectorPedidos !== undefined ? [`previous_es_lector_pedidos=${JSON.stringify(previousEsLectorPedidos)}`] : []),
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

  it('fase 2 bloquea el rollback si la versión anterior no quedó verificada como lector v5', () => {
    const r = runRollback({ presentacionesHold: 'false', previousEsLector: 'false' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Rollback bloqueado/);
    assert.match(r.summary, /Rollback bloqueado: fase 2 no puede volver a una versión sin lector v5/);
    assert.deepEqual(r.calls, []);
    assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'));
  });

  it('fase 2 con lector v5 verificado conserva el rollback al Worker previo', () => {
    const r = runRollback({ presentacionesHold: 'false', previousEsLector: 'true' });
    assert.equal(r.status, 1);
    assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
    assert.match(r.summary, /Wrangler restauró la versión anterior\. Las migraciones D1 no se revierten\./);
    assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'));
  });

  it('fase 1 conserva el rollback aunque no haya lector v5 verificado', () => {
    const r = runRollback({ presentacionesHold: 'true', previousEsLector: 'false' });
    assert.equal(r.status, 1);
    assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
    assert.match(r.summary, /Wrangler restauró la versión anterior/);
  });

  it('si Wrangler falla al revertir, avisa y no confirma el rollback', () => {
    const r = runRollback({ presentacionesHold: 'true', previousEsLector: 'false', rollback: '1' });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Falló el rollback de QA/);
    assert.match(r.summary, /Rollback no confirmado/);
    assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
  });

  it('#628 tras activar pedidos: bloquea el rollback si el Worker previo no quedó verificado como lector p6 compatible', () => {
    const r = runRollback({
      presentacionesHold: 'false',
      previousEsLector: 'true',
      prepararPedidos: 'false',
      activarPedidos: 'true',
      activarPresentaciones: 'false',
      previousEsLectorPedidos: 'false',
    });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /Rollback bloqueado/);
    assert.match(r.stdout, /lector p6 compatible de pedidos/);
    assert.match(r.summary, /no se puede volver a p5 tras la fase activa/);
    assert.deepEqual(r.calls, []);
    assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'));
  });

  it('#628 tras activar pedidos: con lector p6 en pausa verificado revierte al Worker previo exacto', () => {
    const r = runRollback({
      presentacionesHold: 'false',
      previousEsLector: 'true',
      prepararPedidos: 'false',
      activarPedidos: 'true',
      activarPresentaciones: 'false',
      previousEsLectorPedidos: 'true',
    });
    assert.equal(r.status, 1);
    assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
    assert.match(r.summary, /Wrangler restauró la versión anterior/);
    assert.ok(!r.stdout.includes('DESPUES_DEL_ROLLBACK'));
  });

  it('#628 publicación normal posterior: exige el escritor p6 activo previo y permite volver a él', () => {
    const blocked = runRollback({
      presentacionesHold: 'false',
      previousEsLector: 'true',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      activarPresentaciones: 'false',
      previousEsLectorPedidos: 'false',
    });
    assert.equal(blocked.status, 1);
    assert.match(blocked.stdout, /Rollback bloqueado/);
    assert.deepEqual(blocked.calls, []);

    const allowed = runRollback({
      presentacionesHold: 'false',
      previousEsLector: 'true',
      prepararPedidos: 'false',
      activarPedidos: 'false',
      activarPresentaciones: 'false',
      previousEsLectorPedidos: 'true',
    });
    assert.equal(allowed.status, 1);
    assert.deepEqual(allowed.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
  });

  it('#628 preparación p6 en pausa: antes de activar conserva el rollback a la base p5 verificada', () => {
    const r = runRollback({
      presentacionesHold: 'false',
      previousEsLector: 'true',
      prepararPedidos: 'true',
      activarPedidos: 'false',
      activarPresentaciones: 'false',
      previousEsLectorPedidos: 'false',
    });
    assert.equal(r.status, 1);
    assert.deepEqual(r.calls, ['rollback 11111111-1111-4111-8111-111111111111 --yes --message Restauración automática de QA']);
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
      AJUSTE_EXISTENTE: 'conservar',
    },
    d1_databases: [{ database_name: 'anterior', database_id: 'anterior' }],
    kv_namespaces: [{ id: 'anterior' }],
    ratelimits,
  });
  const runConfig = (env, base = baseConfig()) => {
    const dir = mkdtempSync(join(work, 'config-'));
    writeFileSync(join(dir, 'wrangler.app.jsonc'), JSON.stringify(base));
    const result = spawnSync(process.execPath, ['--input-type=module'], {
      cwd: dir,
      encoding: 'utf8',
      input: configScript(),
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
        ...env,
      },
    });
    const output = join(dir, 'wrangler.deploy.jsonc');
    return {
      ...result,
      output: existsSync(output) ? JSON.parse(readFileSync(output, 'utf8')) : null,
    };
  };

  it('preparación p6: apaga el literal de pedidos, conserva Presentaciones activa y publica seguimiento con el binding existente', () => {
    const result = runConfig({ PREPARAR_PEDIDOS: 'true' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.vars.RELEASE_SHA, RELEASE_SHA);
    assert.equal(result.output.vars.ORDER_EXTENSIONS117_ENABLED, undefined);
    assert.equal(result.output.vars.HOLD_MATERIAL_PRESENTATIONS117, undefined);
    assert.equal(result.output.vars.PUBLIC_TRACK, '1');
    assert.equal(typeof result.output.vars.PUBLIC_TRACK, 'string');
    assert.deepEqual(result.output.version_metadata, { binding: 'CF_VERSION_METADATA' });
    assert.deepEqual(result.output.ratelimits, baseConfig().ratelimits, 'conserva el binding existente');
    assert.deepEqual(result.output.compatibility_flags, ['nodejs_compat']);
    assert.equal(result.output.vars.AJUSTE_EXISTENTE, 'conservar');
  });

  it('#628 inyecta RELEASE_SHA como metadata de release y rechaza GITHUB_SHA ausente o no completo antes de escribir la copia', () => {
    for (const bad of ['', 'a'.repeat(39), 'a'.repeat(41), 'A'.repeat(40), 'g'.repeat(40), RELEASE_SHA.slice(0, 39)]) {
      const result = runConfig({ GITHUB_SHA: bad });
      assert.equal(result.status, 1, JSON.stringify(bad));
      assert.match(result.stderr, /GITHUB_SHA/);
      assert.equal(result.output, null, 'no queda copia de despliegue para un SHA inválido');
    }
  });

  it('activación y publicación normal: fijan ORDER_EXTENSIONS117_ENABLED al literal exacto "true" y conservan el seguimiento', () => {
    for (const env of [{ ACTIVAR_PEDIDOS: 'true' }, {}]) {
      const result = runConfig(env);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.output.vars.RELEASE_SHA, RELEASE_SHA);
      assert.equal(result.output.vars.ORDER_EXTENSIONS117_ENABLED, 'true');
      assert.equal(result.output.vars.HOLD_MATERIAL_PRESENTATIONS117, undefined);
      assert.equal(result.output.vars.PUBLIC_TRACK, '1');
      assert.deepEqual(result.output.ratelimits, baseConfig().ratelimits);
    }
  });

  it('#628 rechaza las entradas históricas #615 antes de escribir la copia p6, sin apagar pedidos ni Presentaciones', () => {
    for (const env of [
      { HOLD_MATERIAL_PRESENTATIONS117: 'true' },
      { ACTIVAR_PRESENTACIONES: 'true' },
      { HOLD_MATERIAL_PRESENTATIONS117: 'true', ACTIVAR_PRESENTACIONES: 'true' },
      { HOLD_MATERIAL_PRESENTATIONS117: 'true', PREPARAR_PEDIDOS: 'true' },
      { ACTIVAR_PRESENTACIONES: 'true', ACTIVAR_PEDIDOS: 'true' },
      { HOLD_MATERIAL_PRESENTATIONS117: 'true', PUBLIC_TRACK: '0' },
    ]) {
      const result = runConfig(env);
      assert.equal(result.status, 1, JSON.stringify(env));
      assert.match(result.stderr, /entradas históricas preparar_reversion_presentaciones y activar_presentaciones están deshabilitadas en el flujo que exporta p6/);
      assert.equal(result.output, null, 'no queda copia con pedidos, enlaces o Presentaciones apagados por la vía histórica');
    }
  });

  it('sin TRACK_RATE_LIMITER no publica seguimiento público ni escribe la copia, y no inventa protección', () => {
    for (const env of [{}, { ACTIVAR_PEDIDOS: 'true' }, { PREPARAR_PEDIDOS: 'true' }]) {
      const result = runConfig(env, baseConfig([]));
      assert.equal(result.status, 1);
      assert.match(result.stderr, /TRACK_RATE_LIMITER/);
      assert.equal(result.output, null, 'no queda una copia de despliegue que habilite seguimiento sin límite');
    }
    const historical = runConfig({ ACTIVAR_PRESENTACIONES: 'true' }, baseConfig([]));
    assert.equal(historical.status, 1);
    assert.match(historical.stderr, /entradas históricas.*p6/);
    assert.equal(historical.output, null);
  });

  it('rechaza combinaciones de entradas exclusivas antes de escribir la copia', () => {
    for (const env of [
      { PREPARAR_PEDIDOS: 'true', ACTIVAR_PEDIDOS: 'true' },
    ]) {
      const result = runConfig(env);
      assert.equal(result.status, 1, JSON.stringify(env));
      assert.match(result.stderr, /mismo despacho/);
      assert.equal(result.output, null);
    }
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
  } = {}) => [
    'x-maca-personas-revision: 1',
    `x-maca-personas-version: ${version}`,
    'x-maca-presentaciones-revision: 1',
    `x-maca-presentaciones-version: ${version}`,
    `x-maca-presentaciones-estado: ${presentaciones}`,
    'x-maca-pedidos-revision: 1',
    `x-maca-pedidos-version: ${version}`,
    `x-maca-pedidos-estado: ${pedidos}`,
    `x-maca-release-sha: ${sha}`,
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
  } = {}) => {
    const dir = mkdtempSync(join(work, 'sonda-worker-'));
    const summary = join(dir, 'summary.md');
    const log = join(dir, 'wrangler.log');
    const script = [
      'set -eo pipefail',
      `temporary=${JSON.stringify(dir)}`,
      `previous="${PREVIOUS}"`,
      `bundle="${BUNDLE}"`,
      'GITHUB_RUN_ID=123',
      'sleep() { :; }',
      ...(previousEsLectorPresentaciones !== undefined ? [`previous_es_lector_presentaciones=${JSON.stringify(previousEsLectorPresentaciones)}`] : []),
      ...(previousEsLectorPedidos !== undefined ? [`previous_es_lector_pedidos=${JSON.stringify(previousEsLectorPedidos)}`] : []),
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
        HOLD_MATERIAL_PRESENTATIONS117: 'false',
        ACTIVAR_PRESENTACIONES: 'false',
        PREPARAR_PEDIDOS: 'false',
        ACTIVAR_PEDIDOS: 'false',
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

  it('solo da PASS con el UUID nuevo exacto, el SHA esperado y los estados literales de cada fase', () => {
    const phases = [
      { label: 'normal', env: {}, presentaciones: 'activo', pedidos: 'activo' },
      { label: 'activación de pedidos', env: { ACTIVAR_PEDIDOS: 'true' }, presentaciones: 'activo', pedidos: 'activo' },
      { label: 'preparación p6', env: { PREPARAR_PEDIDOS: 'true' }, presentaciones: 'activo', pedidos: 'pausa' },
    ];
    for (const phase of phases) {
      const r = runVerification({
        env: phase.env,
        apiHealthHeaders: healthHeaders({ presentaciones: phase.presentaciones, pedidos: phase.pedidos }),
      });
      assert.equal(r.status, 0, `${phase.label}: ${r.stdout}${r.stderr}`);
      assert.match(r.summary, /PASS QA\. Worker, página con el paquete nuevo y API del taller verificados\./, phase.label);
      assert.deepEqual(r.calls, [], phase.label);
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

  it('en activación y rama normal no revierte si el lector p6 previo no quedó verificado', () => {
    for (const env of [{ ACTIVAR_PEDIDOS: 'true' }, {}]) {
      const r = runVerification({
        env,
        apiHealthHeaders: healthHeaders({ pedidos: 'pausa' }),
        previousEsLectorPedidos: 'false',
      });
      assert.equal(r.status, 1, JSON.stringify(env));
      assert.deepEqual(r.calls, [], JSON.stringify(env));
      assert.match(r.summary, /Rollback bloqueado/, JSON.stringify(env));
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
