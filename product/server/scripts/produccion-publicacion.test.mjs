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
    const startAnchor = '          if [[ "${HOLD_ACCOUNT_REMOVAL117:-false}" != "true" ]]; then';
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

  /**
   * Runs the compatibility block with a synthetic curl; no network is used.
   * By default #615 stays in the preparation phase so the Personas cases do not need its markers;
   * activation and regular cases pass presentacionesHold: 'false' and stub health per route.
   */
  const runCompat = ({
    hold = 'false',
    status = '401',
    headers = '',
    apiUrl = 'https://api.example.test',
    presentacionesHold = 'true',
    presentacionesStatus = status,
    presentacionesHeaders = headers,
    activarPresentaciones = 'false',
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
      '  if [[ "$url" == *-presentaciones* ]]; then',
      '    printf "%s" "$FAKE_PRESENTACIONES_HEADERS" > "$header_file"',
      '    printf "%s" "$FAKE_PRESENTACIONES_STATUS"',
      '  else',
      '    printf "%s" "$FAKE_HEADERS" > "$header_file"',
      '    printf "%s" "$FAKE_STATUS"',
      '  fi',
      '}',
      'previous="11111111-1111-4111-8111-111111111111"',
      compatBlock(),
      'echo "PREV_ES_LECTOR=${previous_es_lector_presentaciones:-unset}"',
      'echo COMPAT_OK',
    ].join('\n');
    return spawnSync('bash', ['-c', script], {
      encoding: 'utf8',
      env: {
        ...process.env,
        HOLD_ACCOUNT_REMOVAL117: hold,
        HOLD_MATERIAL_PRESENTATIONS117: presentacionesHold,
        ACTIVAR_PRESENTACIONES: activarPresentaciones,
        EXPO_PUBLIC_API_URL: apiUrl,
        GITHUB_RUN_ID: '123',
        FAKE_HEADERS: headers,
        FAKE_STATUS: status,
        FAKE_PRESENTACIONES_HEADERS: presentacionesHeaders,
        FAKE_PRESENTACIONES_STATUS: presentacionesStatus,
      },
    });
  };

  const PERSONAS_OK = 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PRESENTACIONES_BASE = 'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\n';
  const PRESENTACIONES_ACTIVO = `${PRESENTACIONES_BASE}x-maca-presentaciones-estado: activo\r\n`;
  const PRESENTACIONES_PAUSA = `${PRESENTACIONES_BASE}x-maca-presentaciones-estado: pausa\r\n`;

  it('hold=true omite solo la compatibilidad', () => {
    const result = runCompat({ hold: 'true', apiUrl: 'no-es-un-origen', status: '000', headers: '' });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('acepta 401 con los marcadores de compatibilidad', () => {
    const result = runCompat({
      status: '401',
      headers: 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n',
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('rechaza 401 sin el marcador', () => {
    const result = runCompat({ status: '401', headers: 'content-type: application/json\r\n' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 200 aunque tenga el marcador', () => {
    const result = runCompat({ status: '200', headers: 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 401 con un marcador distinto de 1', () => {
    const result = runCompat({ status: '401', headers: 'x-maca-personas-revision: 10\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 401 con una versión de personas distinta de la anterior', () => {
    const result = runCompat({
      status: '401',
      headers: 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 22222222-2222-4222-8222-222222222222\r\n',
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('rechaza 401 con más de una cabecera de versión de personas', () => {
    const result = runCompat({
      status: '401',
      headers: 'x-maca-personas-revision: 1\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\nx-maca-personas-version: 11111111-1111-4111-8111-111111111111\r\n',
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
  });

  it('#615 activación explícita: acepta 401 con lector v5 previo en pausa y habilita la escritura', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_PAUSA,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR=true/);
    assert.match(result.stdout, /COMPAT_OK/);
  });

  it('#615 activación explícita: rechaza lector previo con estado activo aunque la versión sea correcta, sin migraciones', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'true',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /No se aplicaron migraciones/);
    assert.ok(!result.stdout.includes('PREV_ES_LECTOR=true'));
    assert.ok(!result.stdout.includes('COMPAT_OK'));
  });

  it('#615 regular E2: acepta 401 con escritor v5 previo activo y conserva el rollback a ese lector', () => {
    const result = runCompat({
      hold: 'false',
      presentacionesHold: 'false',
      activarPresentaciones: 'false',
      status: '401',
      headers: PERSONAS_OK,
      presentacionesStatus: '401',
      presentacionesHeaders: PRESENTACIONES_ACTIVO,
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /PREV_ES_LECTOR=true/);
    assert.match(result.stdout, /COMPAT_OK/);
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

  it('#615 conflicto de entradas: rechaza preparar y activar presentaciones en el mismo despacho, sin migraciones', () => {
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
      assert.match(result.stdout, /No se pueden|no se puede preparar la reversión y activar presentaciones/i);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#615: rechaza 401 sin marcador de presentaciones, sin migraciones', () => {
    for (const activarPresentaciones of ['true', 'false']) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones,
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: 'content-type: application/json\r\n',
      });
      assert.equal(result.status, 1, activarPresentaciones);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#615: rechaza revisión, versión o estado de presentaciones distinto del Worker previo, sin migraciones', () => {
    for (const [activarPresentaciones, bad] of [
      ['true', 'x-maca-presentaciones-revision: 2\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\nx-maca-presentaciones-estado: pausa\r\n'],
      ['true', 'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 22222222-2222-4222-8222-222222222222\r\nx-maca-presentaciones-estado: pausa\r\n'],
      ['false', 'x-maca-presentaciones-revision: 2\r\nx-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\nx-maca-presentaciones-estado: activo\r\n'],
      ['false', 'x-maca-presentaciones-revision: 1\r\nx-maca-presentaciones-version: 22222222-2222-4222-8222-222222222222\r\nx-maca-presentaciones-estado: activo\r\n'],
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones,
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: bad,
      });
      assert.equal(result.status, 1, bad);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.match(result.stdout, /x-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#615: rechaza marcador de presentaciones duplicado, sin migraciones', () => {
    for (const duplicated of [
      `${PRESENTACIONES_PAUSA}x-maca-presentaciones-version: 11111111-1111-4111-8111-111111111111\r\n`,
      `${PRESENTACIONES_PAUSA}x-maca-presentaciones-revision: 1\r\n`,
      `${PRESENTACIONES_PAUSA}x-maca-presentaciones-estado: pausa\r\n`,
    ]) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'true',
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: '401',
        presentacionesHeaders: duplicated,
      });
      assert.equal(result.status, 1);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('COMPAT_OK'));
    }
  });

  it('#615 activación: no activa ante health 418/503 aunque traiga la pausa correcta, sin migraciones', () => {
    for (const healthStatus of ['418', '503']) {
      const result = runCompat({
        hold: 'false',
        presentacionesHold: 'false',
        activarPresentaciones: 'true',
        status: '401',
        headers: PERSONAS_OK,
        presentacionesStatus: healthStatus,
        presentacionesHeaders: PRESENTACIONES_PAUSA,
      });
      assert.equal(result.status, 1, healthStatus);
      assert.match(result.stdout, /No se aplicaron migraciones/);
      assert.ok(!result.stdout.includes('PREV_ES_LECTOR=true'), healthStatus);
      assert.ok(!result.stdout.includes('COMPAT_OK'), healthStatus);
    }
  });

  it('#615 preparación: acepta lector p4 o p5 y publica la pausa con rollback previo', () => {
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
        ...previous,
      });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /PREV_ES_LECTOR=false/);
      assert.match(result.stdout, /COMPAT_OK/);
    }
  });

  /** Runs the M1 block with a fake `node` whose answers come from the environment. */
  const runBlock = ({ pending, bookmark, backup, skip }) => {
    const summary = join(mkdtempSync(join(work, 'resumen-')), 'resumen.md');
    const script = [
      'set -eo pipefail',
      'config=copia.jsonc',
      `pending=${JSON.stringify(pending)}`,
      'node() { case "$2" in punto-de-regreso) echo "punto"; return "$FAKE_BOOKMARK";; respaldo-antes-de-migrar) echo "respaldo"; return "$FAKE_BACKUP";; esac; return 9; }',
      block(),
      'echo APLICA',
    ].join('\n');
    return spawnSync('bash', ['-c', script], {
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

  const runRollback = ({ presentacionesHold = 'false', previousEsLector = 'false', rollback = '0' } = {}) => {
    const dir = mkdtempSync(join(work, 'rollback-'));
    const summary = join(dir, 'resumen.md');
    const log = join(dir, 'wrangler.log');
    const script = [
      'set -eo pipefail',
      `temporary=${JSON.stringify(dir)}`,
      'previous="11111111-1111-4111-8111-111111111111"',
      `HOLD_MATERIAL_PRESENTATIONS117=${JSON.stringify(presentacionesHold)}`,
      `previous_es_lector_presentaciones=${JSON.stringify(previousEsLector)}`,
      `wrangler() { printf '%s\\n' "$*" >> "$FAKE_LOG"; return "$FAKE_ROLLBACK"; }`,
      rollbackBlock(),
      'echo DESPUES_DEL_ROLLBACK',
    ].join('\n');
    const result = spawnSync('bash', ['-c', script], {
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
});

describe('aviso de privacidad en la web publicada (m2)', () => {
  it('EXPO_PUBLIC_PRIVACY_URL sale de una variable del entorno o del repositorio, nunca escrita en el flujo', () => {
    const text = flow('deploy-qa.yml');
    const lines = text.split('\n').filter((line) => /EXPO_PUBLIC_PRIVACY_URL:/.test(line));
    assert.deepEqual(lines.map((line) => line.trim()), ['EXPO_PUBLIC_PRIVACY_URL: ${{ vars.EXPO_PUBLIC_PRIVACY_URL }}']);
    assert.ok(text.indexOf('EXPO_PUBLIC_PRIVACY_URL:') < text.indexOf('npm run export:web'), 'llega antes de exportar');
  });
});
