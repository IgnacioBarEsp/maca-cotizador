import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CHANGE_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const CHECK_SCRIPT = 'scripts/check-residency-state.mjs';
const PROJECT_OS_SCRIPT = 'node_modules/create-project-engineering-os/bin/project-os.mjs';

export function parseArgs(argv) {
  if (!Array.isArray(argv)) return { ok: false, message: 'argumentos inválidos' };

  let change;
  let runLocal = false;
  let json = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--change') {
      if (change !== undefined) return { ok: false, message: '--change está repetido' };
      const value = argv[index + 1];
      if (typeof value !== 'string' || value.startsWith('--')) {
        return { ok: false, message: '--change requiere un valor' };
      }
      if (!CHANGE_PATTERN.test(value)) {
        return { ok: false, message: 'nombre de cambio inválido' };
      }
      change = value;
      index += 1;
    } else if (arg === '--run-local') {
      if (runLocal) return { ok: false, message: '--run-local está repetido' };
      runLocal = true;
    } else if (arg === '--json') {
      if (json) return { ok: false, message: '--json está repetido' };
      json = true;
    } else {
      return { ok: false, message: 'argumento no permitido: ' + String(arg) };
    }
  }

  if (change === undefined) return { ok: false, message: 'falta --change NOMBRE' };
  return { ok: true, change, runLocal, json };
}

export function createReadyArchive({
  spawn = spawnSync,
  execPath = process.execPath,
  root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  stdout = process.stdout,
  stderr = process.stderr,
} = {}) {
  if (typeof spawn !== 'function') throw new TypeError('spawn inválido');
  if (typeof execPath !== 'string' || execPath.length === 0) throw new TypeError('execPath inválido');
  if (typeof root !== 'string' || root.length === 0) throw new TypeError('root inválido');
  if (!stdout || typeof stdout.write !== 'function') throw new TypeError('stdout inválido');
  if (!stderr || typeof stderr.write !== 'function') throw new TypeError('stderr inválido');

  function launch(args, captureStdout) {
    let result;
    try {
      result = spawn(execPath, args, {
        cwd: root,
        windowsHide: true,
        shell: false,
        stdio: ['inherit', captureStdout ? 'pipe' : 'inherit', 'inherit'],
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      stderr.write('ready-archive: no se pudo lanzar node: ' + detail + '\n');
      return { ok: false, code: 1, output: undefined };
    }

    if (!result || typeof result !== 'object') {
      stderr.write('ready-archive: respuesta de spawn inválida\n');
      return { ok: false, code: 1, output: undefined };
    }
    if (result.error) {
      const detail = result.error instanceof Error ? result.error.message : String(result.error);
      stderr.write('ready-archive: error de spawn: ' + detail + '\n');
      return { ok: false, code: 1, output: result.stdout };
    }
    if (typeof result.status !== 'number') {
      stderr.write('ready-archive: proceso sin código de salida\n');
      return { ok: false, code: 1, output: result.stdout };
    }
    if (result.status !== 0) {
      return { ok: false, code: result.status > 0 ? result.status : 1, output: result.stdout };
    }
    return { ok: true, code: 0, output: result.stdout };
  }

  return function run(argv = []) {
    const parsed = parseArgs(argv);
    if (!parsed.ok) {
      stderr.write('ready-archive: ' + parsed.message + '\n');
      return 1;
    }

    const first = launch([CHECK_SCRIPT, '--change', parsed.change], parsed.json);
    if (parsed.json && first.output !== undefined && first.output !== null && first.output.length > 0) {
      stderr.write(first.output);
    }
    if (!first.ok) return first.code;

    const second = launch(
      [PROJECT_OS_SCRIPT, 'readiness-check', '--target', '.', '--phase', 'archive', ...argv],
      parsed.json,
    );
    if (parsed.json && second.output !== undefined && second.output !== null && second.output.length > 0) {
      stdout.write(second.output);
    }
    return second.ok ? 0 : second.code;
  };
}

export function runReadyArchive(argv, options = {}) {
  return createReadyArchive(options)(argv);
}

const IS_MAIN = process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (IS_MAIN) {
  process.exitCode = runReadyArchive(process.argv.slice(2));
}
