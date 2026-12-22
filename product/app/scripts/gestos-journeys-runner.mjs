#!/usr/bin/env node
// Runner E3 de recorridos J1–J3 (#657). Arma un Worker/D1 aislado, origen local, contexto Edge limpio y app
// ConnectedQuote117 montada por recorrido; invoca runJourneyN({ page, context, lab, origin }) del script del autor.
// Uso: node scripts/gestos-journeys-runner.mjs [--journey 1|2|3|1,2,3] [--timeout-ms 300000] [--json]
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  buildBootstrapWeb,
  closeBrowserFast,
  launchEdge,
  loadPlaywright,
  openMountedEdge,
  readIdbFailed,
  readIdbSummary,
  serveWeb,
  startWorkerLab,
  waitBootSynced,
} from './gestos-journeys-harness.mjs';

export const JOURNEY_FILES = Object.freeze({
  1: 'journey1-v118.mjs',
  2: 'journey2-v118.mjs',
  3: 'journey3-v118.mjs',
});

function parseNumbers(raw) {
  const numbers = String(raw ?? '1,2,3').split(',').map((part) => Number(part.trim())).filter((n) => n === 1 || n === 2 || n === 3);
  if (numbers.length === 0) throw new Error('--journey debe ser 1, 2, 3 o una lista como 1,2,3.');
  return [...new Set(numbers)];
}

async function loadJourney(number) {
  const file = JOURNEY_FILES[number];
  assert.ok(file, `Recorrido desconocido: ${number}`);
  const full = join(import.meta.dirname, file);
  const mod = await import(pathToFileURL(full).href).catch((error) => {
    const cause = error instanceof Error ? error.message : String(error);
    throw new Error(`No se pudo cargar ${file}: ${cause}`);
  });
  const fn = mod[`runJourney${number}`];
  assert.equal(typeof fn, 'function', `${file} debe exportar runJourney${number}({ page, context, lab, origin }).`);
  return fn;
}

/**
 * Ejecuta los recorridos pedidos. Cada uno recibe D1 aislado, origen local propio y contexto Edge limpio;
 * el bootstrap montado deja sesión sintética, material/ramo ficticios y ninguna cotización/pedido/pago.
 */
export async function runJourneys({ numbers = [1, 2, 3], timeoutMs = 300_000, keepWork = false, log = console } = {}) {
  const selected = [...new Set(numbers)];
  const fns = new Map();
  for (const number of selected) fns.set(number, await loadJourney(number));
  const work = await mkdtemp(join(tmpdir(), 'maca-gestos-118-journeys-'));
  const results = [];
  let web = null;
  try {
    web = await buildBootstrapWeb(work);
    const playwright = await loadPlaywright();
    for (const number of selected) {
      const started = Date.now();
      let lab = null;
      let mounted = null;
      let browser = null;
      let edge = null;
      try {
        lab = await startWorkerLab();
        mounted = await serveWeb(web);
        browser = await launchEdge(playwright);
        edge = await openMountedEdge(lab, mounted.origin, { playwright, browser, timeout: 30_000 });
        const boot = await waitBootSynced(edge.page, 45_000);
        let timer;
        const timeout = new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error(`J${number} excedió ${timeoutMs} ms.`)), timeoutMs);
        });
        try {
          await Promise.race([
            Promise.resolve().then(() => fns.get(number)({ page: edge.page, context: edge.context, lab, origin: mounted.origin })),
            timeout,
          ]);
        } finally {
          clearTimeout(timer);
        }
        if (edge.errors.length > 0) throw new Error(`pageerror: ${edge.errors.join(' | ')}`);
        const result = {
          journey: number,
          status: 'PASS',
          durationMs: Date.now() - started,
          bootMaterial: boot['data-boot-material'] ?? '',
          bootModel: boot['data-boot-model'] ?? '',
        };
        results.push(result);
        log.log(`PASS J${number} (${result.durationMs} ms)`);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        let diagnostics = null;
        if (edge) {
          try {
            const status = edge.page.getByTestId('gestos-boot-status');
            const attrs = await status.count()
              ? await status.evaluate((node) => Object.fromEntries(Array.from(node.attributes).map((attr) => [attr.name, attr.value])))
              : null;
            const bodyText = (await edge.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').trim().slice(-1200);
            const idb = await readIdbSummary(edge.page, attrs?.['data-idb'] ?? 'maca').catch(() => null);
            const idbFailed = await readIdbFailed(edge.page, attrs?.['data-idb'] ?? 'maca').catch(() => []);
            diagnostics = {
              boot: attrs,
              idb,
              idbFailed,
              bodyText,
              pageErrors: [...edge.errors],
              consoleErrors: [...edge.consoleErrors].slice(-5),
              apiErrors: edge.requests.filter((entry) => entry.status >= 400).slice(-5),
            };
          } catch { diagnostics = null; }
        }
        const result = { journey: number, status: 'FAIL', durationMs: Date.now() - started, error: message, diagnostics };
        results.push(result);
        log.error(`FAIL J${number}: ${message}`);
        if (diagnostics) log.error(`DIAG J${number}: ${JSON.stringify(diagnostics)}`);
      } finally {
        await closeBrowserFast(browser);
        mounted?.server?.closeAllConnections?.();
        mounted?.server?.close();
        if (lab) {
          await Promise.race([
            lab.dispose().catch(() => undefined),
            new Promise((resolve) => setTimeout(resolve, 15_000)),
          ]);
        }
      }
    }
  } finally {
    if (!keepWork) await rm(work, { recursive: true, force: true }).catch(() => undefined);
  }
  return { results, failed: results.filter((entry) => entry.status !== 'PASS').length, work: keepWork ? work : null };
}

async function main(argv) {
  let numbers = [1, 2, 3];
  let timeoutMs = 300_000;
  let json = false;
  let keepWork = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--journey') numbers = parseNumbers(argv[++index]);
    else if (arg.startsWith('--journey=')) numbers = parseNumbers(arg.slice('--journey='.length));
    else if (arg === '--timeout-ms') timeoutMs = Number(argv[++index]);
    else if (arg.startsWith('--timeout-ms=')) timeoutMs = Number(arg.slice('--timeout-ms='.length));
    else if (arg === '--json') json = true;
    else if (arg === '--keep-work') keepWork = true;
    else if (arg === '--help' || arg === '-h') {
      console.log('Uso: node scripts/gestos-journeys-runner.mjs [--journey 1|2|3|1,2,3] [--timeout-ms 300000] [--json] [--keep-work]');
      return 0;
    } else throw new Error(`Opción desconocida: ${arg}`);
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('--timeout-ms inválido.');
  const summary = await runJourneys({ numbers, timeoutMs, keepWork, log: json ? { log() {}, error() {} } : console });
  if (json) console.log(JSON.stringify(summary, null, 2));
  return summary.failed > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then((code) => { process.exitCode = code; }).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
