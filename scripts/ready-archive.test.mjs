import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createReadyArchive } from './ready-archive.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = 'scripts/check-residency-state.mjs';
const PROJECT_OS = 'node_modules/create-project-engineering-os/bin/project-os.mjs';

function harness(responses = []) {
  const calls = [];
  const output = [];
  const error = [];
  let cursor = 0;

  const spawn = (command, args, options) => {
    calls.push({ command, args, options });
    const response = responses[cursor];
    cursor += 1;
    if (response instanceof Error) throw response;
    return response ?? { status: 0 };
  };

  const stdout = { write: (chunk) => { output.push(String(chunk)); } };
  const stderr = { write: (chunk) => { error.push(String(chunk)); } };
  const run = createReadyArchive({ spawn, stdout, stderr });

  return {
    calls,
    run,
    stdout: () => output.join(''),
    stderr: () => error.join(''),
  };
}

test('ejecuta precontrol y readiness-check en orden con argumentos exactos', () => {
  const h = harness();
  const code = h.run(['--change', 'cambio-uno']);

  assert.equal(code, 0);
  assert.equal(h.calls.length, 2);

  const [first, second] = h.calls;
  assert.equal(first.command, process.execPath);
  assert.deepEqual(first.args, [CHECK, '--change', 'cambio-uno']);
  assert.equal(first.options.cwd, ROOT);
  assert.equal(first.options.shell, false);
  assert.equal(first.options.windowsHide, true);

  assert.equal(second.command, process.execPath);
  assert.deepEqual(second.args, [
    PROJECT_OS,
    'readiness-check',
    '--target',
    '.',
    '--phase',
    'archive',
    '--change',
    'cambio-uno',
  ]);
  assert.equal(second.options.cwd, ROOT);
  assert.equal(second.options.shell, false);
  assert.equal(second.options.windowsHide, true);
});

test('usa el mismo selector en ambos pasos para dos cambios simulados', () => {
  const h = harness([
    { status: 0 },
    { status: 0 },
    { status: 0 },
    { status: 0 },
  ]);

  assert.equal(h.run(['--change', 'cambio-uno']), 0);
  assert.equal(h.run(['--run-local', '--change', 'cambio-dos']), 0);
  assert.equal(h.calls.length, 4);

  assert.deepEqual(h.calls[0].args, [CHECK, '--change', 'cambio-uno']);
  assert.deepEqual(h.calls[1].args, [
    PROJECT_OS,
    'readiness-check',
    '--target',
    '.',
    '--phase',
    'archive',
    '--change',
    'cambio-uno',
  ]);
  assert.deepEqual(h.calls[2].args, [CHECK, '--change', 'cambio-dos']);
  assert.deepEqual(h.calls[3].args, [
    PROJECT_OS,
    'readiness-check',
    '--target',
    '.',
    '--phase',
    'archive',
    '--run-local',
    '--change',
    'cambio-dos',
  ]);
});

test('--json envía el preámbulo a stderr y conserva stdout del segundo', () => {
  const h = harness([
    { status: 0, stdout: 'preambulo\n' },
    { status: 0, stdout: '{"ok":true}\n' },
  ]);

  const code = h.run(['--change', 'cambio-uno', '--json']);

  assert.equal(code, 0);
  assert.equal(h.stdout(), '{"ok":true}\n');
  assert.equal(h.stderr(), 'preambulo\n');
  assert.deepEqual(h.calls[0].args, [CHECK, '--change', 'cambio-uno']);
  assert.equal(h.calls[0].options.stdio[1], 'pipe');
  assert.deepEqual(h.calls[1].args.slice(-1), ['--json']);
  assert.equal(h.calls[1].options.stdio[1], 'pipe');
});

test('acepta --run-local y --json en cualquier orden y los reenvía sin cambios', () => {
  const h = harness();
  const argv = ['--json', '--run-local', '--change', 'cambio-uno'];

  assert.equal(h.run(argv), 0);
  assert.deepEqual(h.calls[0].args, [CHECK, '--change', 'cambio-uno']);
  assert.deepEqual(h.calls[1].args, [
    PROJECT_OS,
    'readiness-check',
    '--target',
    '.',
    '--phase',
    'archive',
    ...argv,
  ]);
});

test('rechaza selector ausente, sin valor o repetido sin lanzar procesos', () => {
  const cases = [
    [],
    ['--run-local'],
    ['--json'],
    ['--change'],
    ['--change', 'cambio-uno', '--change', 'cambio-dos'],
  ];

  for (const argv of cases) {
    const h = harness();
    assert.equal(h.run(argv), 1);
    assert.equal(h.calls.length, 0);
    assert.match(h.stderr(), /ready-archive:/);
  }
});

test('rechaza flags extra, duplicados, target, fase y rutas o nombres inválidos', () => {
  const cases = [
    ['--change', 'CAMBIO'],
    ['--change', '../otro'],
    ['--change', 'foo/bar'],
    ['--change', 'foo\\bar'],
    ['--change', 'foo.bar'],
    ['--change', '--run-local'],
    ['--change=alpha'],
    ['--change', 'alpha', '--target', 'otro'],
    ['--change', 'alpha', '--phase', 'ready'],
    ['--change', 'alpha', '--extra'],
    ['--change', 'alpha', '--json', '--json'],
    ['--change', 'alpha', '--run-local', '--run-local'],
    ['--change', 'alpha', 'posicional'],
  ];

  for (const argv of cases) {
    const h = harness();
    assert.equal(h.run(argv), 1);
    assert.equal(h.calls.length, 0);
    assert.match(h.stderr(), /ready-archive:/);
  }
});

test('si el precontrol falla no ejecuta el segundo paso y propaga el código', () => {
  const h = harness([{ status: 9, stdout: 'preambulo\n' }]);
  const code = h.run(['--change', 'cambio-uno', '--json']);

  assert.equal(code, 9);
  assert.equal(h.calls.length, 1);
  assert.equal(h.stdout(), '');
  assert.equal(h.stderr(), 'preambulo\n');
});

test('propaga fallo del segundo paso y su stdout json', () => {
  const h = harness([
    { status: 0, stdout: 'preambulo\n' },
    { status: 4, stdout: '{"ok":false}\n' },
  ]);
  const code = h.run(['--change', 'cambio-uno', '--json']);

  assert.equal(code, 4);
  assert.equal(h.calls.length, 2);
  assert.equal(h.stdout(), '{"ok":false}\n');
  assert.equal(h.stderr(), 'preambulo\n');
});

test('status nulo en el segundo paso también es fallo', () => {
  const h = harness([{ status: 0 }, { status: null }]);

  assert.equal(h.run(['--change', 'cambio-uno']), 1);
  assert.equal(h.calls.length, 2);
});

test('constructor fallido rechaza spawn no inyectable', () => {
  assert.throws(() => createReadyArchive({ spawn: null }), /spawn/);
  assert.throws(() => createReadyArchive({ spawn: 'no' }), /spawn/);
});

test('propaga error de spawn o status nulo como fallo sin segundo paso', () => {
  const cases = [
    [{ status: null, error: new Error('ENOENT') }],
    [{ status: null }],
  ];

  for (const responses of cases) {
    const h = harness(responses);
    assert.equal(h.run(['--change', 'cambio-uno']), 1);
    assert.equal(h.calls.length, 1);
    assert.match(h.stderr(), /ready-archive:/);
  }
});

test('captura excepción al lanzar spawn y falla sin segundo paso', () => {
  const h = harness([new Error('boom')]);
  const code = h.run(['--change', 'cambio-uno']);

  assert.equal(code, 1);
  assert.equal(h.calls.length, 1);
  assert.match(h.stderr(), /boom/);
});
