import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';

import {
  PRIVATE_SOURCE_DIRS,
  REQUIRED_GUIDES,
  validatePrivateSources,
  VISUAL_REVIEW_FROM,
  changeCreatedOn,
  validateDesignAudit,
  validateResidencyState,
} from './check-residency-state.mjs';

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function writeText(root, relativePath, text = '# fixture\n') {
  const filePath = path.join(root, ...relativePath.split('/'));
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text);
}

function createFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maca-residency-state-'));
  const source = 'docs/residencia/README.md';
  const evidence = 'docs/residencia/evidence/E-test.md';
  writeText(root, 'README.md', '[Residencia](docs/residencia/README.md)\n');
  const guideIndex = REQUIRED_GUIDES
    .map((guide) => `[Guía](<${guide.replace('docs/residencia/', '')}>)`)
    .join('\n');
  writeText(root, source, `# Índice\n\n${guideIndex}\n`);
  writeText(root, evidence);
  for (const guide of REQUIRED_GUIDES) {
    writeText(root, guide, '# fixture\n\n[Fuente](../README.md)\n');
  }

  const artifact = {
    schemaVersion: '1.0.0',
    change: 'fixture-change',
    issue: 83,
    reviewedOn: '2026-08-28',
    evidenceRef: evidence,
    reviews: REQUIRED_GUIDES.map((guide) => ({
      guide,
      status: 'reviewed-no-change',
      rationale: 'La guía fue comparada con su fuente y permanece vigente.',
      canonicalSources: [source],
    })),
  };
  const artifactPath = path.join(root, 'openspec', 'changes', 'fixture-change', 'residency-state-review.json');
  writeJson(artifactPath, artifact);
  const readinessPath = path.join(root, 'openspec', 'changes', 'fixture-change', 'readiness.json');
  writeJson(readinessPath, { surfaces: ['documentation', 'harness-tooling'] });

  return { root, artifact, artifactPath, readinessPath };
}

function withFixture(run) {
  const fixture = createFixture();
  try {
    run(fixture);
  } finally {
    fs.rmSync(fixture.root, { recursive: true, force: true });
  }
}

test('acepta una revisión completa y confinada', () => {
  withFixture(({ root }) => {
    assert.deepEqual(validateResidencyState({ root, change: 'fixture-change' }), {
      ok: true,
      change: 'fixture-change',
      errors: [],
    });
  });
});

test('rechaza la ausencia del artefacto', () => {
  withFixture(({ root, artifactPath }) => {
    fs.rmSync(artifactPath);
    const result = validateResidencyState({ root, change: 'fixture-change' });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /Falta .*residency-state-review\.json/);
  });
});

test('recupera el gate al restaurar el artefacto retirado', () => {
  withFixture(({ root, artifact, artifactPath }) => {
    fs.rmSync(artifactPath);
    assert.equal(validateResidencyState({ root, change: 'fixture-change' }).ok, false);
    writeJson(artifactPath, artifact);
    assert.equal(validateResidencyState({ root, change: 'fixture-change' }).ok, true);
  });
});

function dropChanges(root) {
  fs.rmSync(path.join(root, 'openspec', 'changes', 'fixture-change'), { recursive: true });
  writeText(root, 'openspec/changes/archive/2026-01-01-viejo/tasks.md');
}

test('sin changes activos dice SKIP, no PASS ni FAIL', () => {
  withFixture(({ root }) => {
    dropChanges(root);
    assert.deepEqual(validateResidencyState({ root }), { ok: true, skipped: true, change: null, errors: [] });
  });
});

test('sin changes activos todavía rechaza un README que perdió una guía', () => {
  withFixture(({ root }) => {
    dropChanges(root);
    writeText(root, 'docs/residencia/README.md', '# Índice\n');
    const result = validateResidencyState({ root });
    assert.equal(result.ok, false);
    assert.notEqual(result.skipped, true);
    assert.match(result.errors.join('\n'), /no enlaza la guía requerida/);
  });
});

test('con un solo change activo lo encuentra sin --change', () => {
  withFixture(({ root }) => {
    const result = validateResidencyState({ root });
    assert.equal(result.ok, true);
    assert.equal(result.change, 'fixture-change');
  });
});

test('con varios changes activos falla y pide cuál', () => {
  withFixture(({ root }) => {
    writeText(root, 'openspec/changes/otro-change/tasks.md');
    const result = validateResidencyState({ root });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /se encontraron 2: fixture-change, otro-change\. Indica cuál con --change/);
  });
});

test('pedir un change que no existe, o ninguno por nombre, nunca se omite', () => {
  withFixture(({ root }) => {
    dropChanges(root);
    for (const change of ['no-existe', '', null, false, 0]) {
      const result = validateResidencyState({ root, change });
      assert.equal(result.ok, false);
      assert.notEqual(result.skipped, true);
    }
  });
});

test('sin changes activos rechaza un enlace roto dentro de una guía', () => {
  withFixture(({ root }) => {
    dropChanges(root);
    writeText(root, REQUIRED_GUIDES[2], '# fixture\n\n[Fuente](../NO-EXISTE.md)\n');
    const result = validateResidencyState({ root });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /enlaza un archivo inexistente: docs\/residencia\/NO-EXISTE\.md/);
  });
});

test('un archivo suelto en openspec/changes no cuenta como cero changes', () => {
  withFixture(({ root }) => {
    dropChanges(root);
    writeText(root, 'openspec/changes/.gitkeep', '');
    assert.equal(validateResidencyState({ root }).skipped, true);
    writeText(root, 'openspec/changes/mi-change.md');
    const result = validateResidencyState({ root });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /Entrada inesperada en openspec\/changes: mi-change\.md/);
  });
});

test('la línea de comandos con cero changes: SKIP y salida 0, y los fallos siguen siendo fallos', () => {
  withFixture(({ root }) => {
    dropChanges(root);
    const script = path.join(import.meta.dirname, 'check-residency-state.mjs');
    const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
    const inRepo = (...args) => assert.equal(spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }).status, 0);
    inRepo('init', '--quiet');
    writeText(root, '.gitignore', PRIVATE_SOURCE_DIRS.map((directory) => `/${directory}/`).join('\n') + '\n');

    const clean = run();
    assert.equal(clean.status, 0, clean.stderr);
    assert.match(clean.stdout, /^SKIP residency-state-review: /);
    assert.doesNotMatch(clean.stdout, /PASS residency-state-review/);

    // Un nombre mal pedido no se convierte en SKIP; «no-existe» solo es lo que llega si npm se queda con «--change».
    for (const args of [['--change'], ['--change=no-existe'], ['no-existe'], ['--Change', 'x'], ['--change', 'a', 'b'], ['--change', 'no-existe']]) {
      const wrong = run(...args);
      assert.equal(wrong.status, 1, args.join(' '));
      assert.match(wrong.stderr, /FAIL residency-state-review/);
      assert.doesNotMatch(wrong.stdout, /SKIP/);
    }

    writeText(root, 'docs/residencia/private/nota.md');
    inRepo('add', '--force', 'docs/residencia/private/nota.md');
    const leaked = run();
    assert.equal(leaked.status, 1);
    assert.match(leaked.stderr, /FAIL private-sources/);
  });
});

const invalidCases = [
  {
    name: 'ruta fuera del repositorio',
    mutate: (artifact) => { artifact.reviews[0].canonicalSources = ['../outside.md']; },
    expected: /sale del repositorio/,
  },
  {
    name: 'estado desconocido',
    mutate: (artifact) => { artifact.reviews[0].status = 'pending'; },
    expected: /status no es válido/,
  },
  {
    name: 'guía duplicada',
    mutate: (artifact) => { artifact.reviews[1].guide = artifact.reviews[0].guide; },
    expected: /guía está duplicada/,
  },
  {
    name: 'justificación vacía',
    mutate: (artifact) => { artifact.reviews[0].rationale = ' '; },
    expected: /rationale debe explicar/,
  },
  {
    name: 'fuente canónica inexistente',
    mutate: (artifact) => { artifact.reviews[0].canonicalSources = ['docs/residencia/no-existe.md']; },
    expected: /No existe la fuente canónica/,
  },
  {
    name: 'evidencia inexistente',
    mutate: (artifact) => { artifact.evidenceRef = 'docs/residencia/evidence/no-existe.md'; },
    expected: /No existe la evidencia declarada/,
  },
  {
    name: 'fuente no enlazada desde la guía',
    mutate: (artifact, root) => {
      writeText(root, artifact.reviews[0].guide, '# fixture sin enlace\n');
    },
    expected: /no enlaza su fuente canónica/,
  },
  {
    name: 'guía ausente del índice de residencia',
    mutate: (_artifact, root) => {
      writeText(root, 'docs/residencia/README.md', '# índice sin guías\n');
    },
    expected: /README\.md no enlaza la guía requerida/,
  },
];

for (const invalidCase of invalidCases) {
  test(`rechaza ${invalidCase.name}`, () => {
    withFixture(({ root, artifact, artifactPath }) => {
      invalidCase.mutate(artifact, root);
      writeJson(artifactPath, artifact);
      const result = validateResidencyState({ root, change: 'fixture-change' });
      assert.equal(result.ok, false);
      assert.match(result.errors.join('\n'), invalidCase.expected);
    });
  });
}

test('rechaza un readiness sin la superficie documentation (D-042)', () => {
  withFixture(({ root, readinessPath }) => {
    writeJson(readinessPath, { surfaces: ['ui'] });
    const result = validateResidencyState({ root, change: 'fixture-change' });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /debe declarar la superficie documentation/);
  });
});

test('rechaza la ausencia de readiness.json', () => {
  withFixture(({ root, readinessPath }) => {
    fs.rmSync(readinessPath);
    const result = validateResidencyState({ root, change: 'fixture-change' });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /Falta .*readiness\.json/);
  });
});

test('rechaza un readiness.json que no es JSON', () => {
  withFixture(({ root, readinessPath }) => {
    fs.writeFileSync(readinessPath, '{ surfaces: ');
    const result = validateResidencyState({ root, change: 'fixture-change' });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /readiness\.json no contiene JSON válido/);
  });
});

const emptyGitConfigDir = fs.mkdtempSync(path.join(os.tmpdir(), 'maca-gitconfig-'));
const emptyGitConfig = path.join(emptyGitConfigDir, 'config');
fs.writeFileSync(emptyGitConfig, '');
after(() => {
  fs.rmSync(emptyGitConfigDir, { recursive: true, force: true });
});

function isolatedGit(root, args) {
  return spawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    windowsHide: true,
    env: {
      ...process.env,
      GIT_CEILING_DIRECTORIES: path.dirname(root),
      GIT_CONFIG_GLOBAL: emptyGitConfig,
      GIT_CONFIG_NOSYSTEM: '1',
    },
  });
}

function withGitFixture(ignoredDirectories, run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maca-private-sources-'));
  try {
    const init = isolatedGit(root, ['init', '--quiet']);
    assert.equal(init.status, 0, init.stderr);
    writeText(root, '.gitignore', `${ignoredDirectories.map((directory) => `${directory}/`).join('\n')}\n`);
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('acepta carpetas privadas ignoradas aunque no existan', () => {
  withGitFixture(PRIVATE_SOURCE_DIRS, (root) => {
    assert.deepEqual(validatePrivateSources({ root, git: isolatedGit }), { ok: true, errors: [] });
  });
});

test('rechaza una carpeta privada sin regla de ignorado', () => {
  const [missing, ...rest] = PRIVATE_SOURCE_DIRS;
  withGitFixture(rest, (root) => {
    const result = validatePrivateSources({ root, git: isolatedGit });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((error) => error.includes(`no está ignorada por Git: ${missing}/`)), result.errors.join('\n'));
  });
});

test('rechaza un archivo privado rastreado a pesar de la regla', () => {
  withGitFixture(PRIVATE_SOURCE_DIRS, (root) => {
    const privateFile = `${PRIVATE_SOURCE_DIRS[0]}/fuente-ficticia.txt`;
    writeText(root, privateFile, 'contenido ficticio\n');
    const added = isolatedGit(root, ['add', '--force', '--', privateFile]);
    assert.equal(added.status, 0, added.stderr);
    const result = validatePrivateSources({ root, git: isolatedGit });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /archivo\(s\) privado\(s\) rastreado\(s\)/);
    assert.match(result.errors.join('\n'), /fuente-ficticia\.txt/);
  });
});

test('rechaza un archivo privado rastreado con otra combinación de mayúsculas', () => {
  withGitFixture(PRIVATE_SOURCE_DIRS, (root) => {
    const variant = `${PRIVATE_SOURCE_DIRS[0].toLowerCase()}/variante-ficticia.txt`;
    writeText(root, variant, 'contenido ficticio\n');
    const added = isolatedGit(root, ['add', '--force', '--', variant]);
    assert.equal(added.status, 0, added.stderr);
    const result = validatePrivateSources({ root, git: isolatedGit });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /variante-ficticia\.txt/);
  });
});

test('no declara éxito si la raíz no es un repositorio Git', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maca-sin-git-'));
  try {
    const result = validatePrivateSources({ root, git: isolatedGit });
    assert.equal(result.ok, false);
    assert.match(result.errors.join('\n'), /no es un repositorio Git accesible/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('un change con superficie ui exige la prueba en frío con PASA en su evidencia (#150)', () => {
  const errors = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío: alguien que no la diseñó | PASA, «calcular el factor» |\n| Primer vistazo: la cantidad grande primero | PASA |', errors, '2026-12-08');
  assert.deepEqual(errors, []);
});

test('rechaza un change ui sin prueba en frío o con la prueba sin PASA (#150)', () => {
  const missing = [];
  validateDesignAudit(['documentation', 'ui'], '# E-099\n\nSolo pruebas de código.', missing, '2026-12-08');
  assert.match(missing.join('\n'), /debe registrar la prueba en frío/);
  const failing = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | FALLA: no entendió el factor |', failing, '2026-12-08');
  assert.match(failing.join('\n'), /FALLA sin «aceptado por Ignacio»/);
  const vague = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | pendiente |\n| Primer vistazo | PASA |', vague, '2026-12-08');
  assert.match(vague.join('\n'), /ninguna fila dice PASA/);
});

test('un FALLA aceptado por Ignacio se archiva; uno sin aceptar, no (#154)', () => {
  const ok = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |\n| Primer vistazo | FALLA, aceptado por Ignacio el 30 de noviembre: el título se ve primero |', ok, '2026-12-08');
  assert.deepEqual(ok, []);
  const mixed = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |\n| Primer vistazo (reposo) | PASA |\n| Primer vistazo (fila elegida) | FALLA: el botón ganó |', mixed, '2026-12-08');
  assert.match(mixed.join('\n'), /primer vistazo con FALLA sin «aceptado por Ignacio»/);
});

test('no exige la prueba en frío a un change sin superficie ui (#150)', () => {
  const errors = [];
  validateDesignAudit(['documentation', 'infra-deploy'], 'Sin interfaz.', errors);
  assert.deepEqual(errors, []);
});

test('rechaza un change ui con prueba en frío pero sin primer vistazo, o con el vistazo en FALLA (#150)', () => {
  const missing = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |', missing, '2026-12-08');
  assert.match(missing.join('\n'), /primer vistazo/);
  const failing = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |\n| Primer vistazo | FALLA: el botón ganó |', failing, '2026-12-08');
  assert.match(failing.join('\n'), /primer vistazo con FALLA sin «aceptado por Ignacio»/);
});

const VISUAL_REVIEW = [
  '| Revisión visual | Elegido por Ignacio el 10 de diciembre: estructura B |',
  '| ¿Huecos muertos o acciones lejos? | No |',
  '| ¿Patrón fuera de su alcance? | No |',
  '| ¿Un símbolo con dos significados? | No |',
  '| ¿De la misma familia que Clientes? | Sí |',
].join('\n');

test('un change ui nuevo se archiva con la «Revisión visual» y sin filas de prueba en frío (#216)', () => {
  const errors = [];
  validateDesignAudit(['documentation', 'ui'], VISUAL_REVIEW, errors, VISUAL_REVIEW_FROM);
  assert.deepEqual(errors, []);
});

test('un change ui nuevo sin «Revisión visual», sin la elección de Ignacio o sin las cuatro preguntas no se archiva (#216)', () => {
  const missing = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |\n| Primer vistazo | PASA |', missing, '2026-12-10');
  assert.match(missing.join('\n'), /Revisión visual/);
  const notChosen = [];
  validateDesignAudit(['documentation', 'ui'], VISUAL_REVIEW.replace('Elegido por Ignacio', 'Pendiente'), notChosen, '2026-12-10');
  assert.match(notChosen.join('\n'), /qué se eligió y quién/);
  const noQuestions = [];
  validateDesignAudit(['documentation', 'ui'], '| Revisión visual | Elegido por Ignacio |', noQuestions, '2026-12-10');
  assert.match(noQuestions.join('\n'), /qué se eligió y quién/);
  assert.match(noQuestions.join('\n'), /huecos, alcance, símbolo, familia/);
});

test('un change ui anterior a #216 conserva la regla de la prueba en frío (#216)', () => {
  const errors = [];
  validateDesignAudit(['documentation', 'ui'], VISUAL_REVIEW, errors, '2026-12-08');
  assert.match(errors.join('\n'), /prueba en frío/);
});

test('un change ui sin fecha «created:» válida no adivina la regla (#216, m8)', () => {
  const undated = [];
  validateDesignAudit(['documentation', 'ui'], VISUAL_REVIEW, undated);
  assert.match(undated.join('\n'), /created:/);
  const malformed = [];
  validateDesignAudit(['documentation', 'ui'], VISUAL_REVIEW, malformed, '9 dic');
  assert.match(malformed.join('\n'), /created:/);
});

const E043_TABLE = (choice) => [
  '| Revisión visual | A | B | C |',
  '|---|---|---|---|',
  '| ¿Huecos muertos o acciones lejos? | No | No | No |',
  '| ¿Patrón fuera de alcance? | No | No | No |',
  '| ¿Un símbolo con dos significados? | No | No | No |',
  '| ¿Misma familia que Clientes y Precios? | Sí | Sí | Sí |',
  `| Elegido por Ignacio | ${choice} |`,
].join('\n');

test('la tabla de E-043 pasa con la elección de Ignacio y no pasa con «Pendiente» (#216, M1)', () => {
  const chosen = [];
  validateDesignAudit(['documentation', 'ui'], E043_TABLE('— | Sí, 10 de diciembre | —'), chosen, '2026-12-10');
  assert.deepEqual(chosen, []);
  const pending = [];
  validateDesignAudit(['documentation', 'ui'], E043_TABLE('Pendiente | Pendiente | Pendiente'), pending, '2026-12-10');
  assert.match(pending.join('\n'), /qué se eligió y quién/);
});

const GALLERY_ROWS = [
  '| P | Pantalla y flujo | Variantes | Elegida | Quién y por qué | Críticas externas | Regla que rompe | Estado |',
  '|---|---|---|---|---|---|---|---|',
  '| P-05 | Detalle del pedido, F-08 | A, B, C | B | Delegación: menos toques | Gemini y kimi | Ninguna | programada |',
  '| P-12 | Cobrar, F-07 | A, B | A | Delegación: la de la casa | ChatGPT y argon | Ninguna | prototipo |',
  '| L-02 | Landing: vista previa | A, B, C | C | Delegación: la miniatura cuadrada | gemma-26b | Ninguna | programada |',
].join('\n');

test('una elección por delegación pasa con su fila de galería y no pasa sin número, sin fila o sin decidir (#227)', () => {
  const delegate = (choice) => VISUAL_REVIEW.replace('Elegido por Ignacio el 10 de diciembre: estructura B', choice);
  const withGallery = [];
  validateDesignAudit(['documentation', 'ui'], delegate('Elegido por delegación: estructura B, galería P-05'), withGallery, '2026-12-10', GALLERY_ROWS);
  assert.deepEqual(withGallery, []);
  const rowForm = [];
  validateDesignAudit(['documentation', 'ui'], E043_TABLE('— | B, P-12 | —').replace('Elegido por Ignacio', 'Elegido por delegación'), rowForm, '2026-12-10', GALLERY_ROWS);
  assert.deepEqual(rowForm, []);
  const noNumber = [];
  validateDesignAudit(['documentation', 'ui'], delegate('Elegido por delegación: estructura B'), noNumber, '2026-12-10', GALLERY_ROWS);
  assert.match(noNumber.join('\n'), /número de galería/);
  const landing = [];
  validateDesignAudit(['documentation', 'ui'], delegate('Elegido por delegación: imagen C, galería L-02'), landing, '2026-12-11', GALLERY_ROWS);
  assert.deepEqual(landing, []);
  const landingNoRow = [];
  validateDesignAudit(['documentation', 'ui'], delegate('Elegido por delegación: imagen C, L-09'), landingNoRow, '2026-12-11', GALLERY_ROWS);
  assert.match(landingNoRow.join('\n'), /L-09 no tiene su fila/);
  const noRow = [];
  validateDesignAudit(['documentation', 'ui'], delegate('Elegido por delegación: estructura B, P-99'), noRow, '2026-12-10', GALLERY_ROWS);
  assert.match(noRow.join('\n'), /P-99 no tiene su fila/);
  for (const undecided of ['pendiente', 'por definir', 'a definir', 'sin decidir', 'TBD']) {
    const pending = [];
    validateDesignAudit(['documentation', 'ui'], delegate(`Elegido por delegación: ${undecided}, P-05`), pending, '2026-12-10', GALLERY_ROWS);
    assert.match(pending.join('\n'), /qué se eligió y quién/, undecided);
  }
});


test('el gate lee la tabla: rechaza «pendiente», prosa sin tabla y respuestas vacías (#216, M1)', () => {
  const pendingInline = [];
  validateDesignAudit(['documentation', 'ui'], VISUAL_REVIEW.replace('Elegido por Ignacio el 10 de diciembre: estructura B', 'Elegido por Ignacio: pendiente'), pendingInline, '2026-12-10');
  assert.match(pendingInline.join('\n'), /qué se eligió y quién/);
  const prose = [];
  validateDesignAudit(['documentation', 'ui'], 'Revisión visual: elegido por Ignacio. Sin huecos, nada fuera de alcance, ningún símbolo doble y misma familia.', prose, '2026-12-10');
  assert.match(prose.join('\n'), /tabla «Revisión visual»/);
  const empty = [];
  validateDesignAudit(['documentation', 'ui'], VISUAL_REVIEW.replace('| ¿Patrón fuera de su alcance? | No |', '| ¿Patrón fuera de su alcance? |  |'), empty, '2026-12-10');
  assert.match(empty.join('\n'), /falta: alcance/);
  const elsewhere = [];
  validateDesignAudit(['documentation', 'ui'], `El alcance se revisó.\n\n${VISUAL_REVIEW.replace('| ¿Patrón fuera de su alcance? | No |\n', '')}`, elsewhere, '2026-12-10');
  assert.match(elsewhere.join('\n'), /falta: alcance/);
});

test('lee la fecha de creación del change desde .openspec.yaml (#216)', () => {
  withFixture(({ root }) => {
    assert.equal(changeCreatedOn(root, 'fixture-change'), null);
    writeText(root, 'openspec/changes/fixture-change/.openspec.yaml', 'schema: spec-driven\ncreated: 2026-12-10\n');
    assert.equal(changeCreatedOn(root, 'fixture-change'), '2026-12-10');
  });
});

test('el gate completo aplica la regla nueva a un change ui creado desde #216', () => {
  withFixture(({ root, readinessPath, artifact }) => {
    writeJson(readinessPath, { surfaces: ['documentation', 'ui'] });
    writeText(root, 'openspec/changes/fixture-change/.openspec.yaml', 'schema: spec-driven\ncreated: 2026-12-10\n');
    writeText(root, artifact.evidenceRef, '# E-test\n\n| Prueba en frío | PASA |\n| Primer vistazo | PASA |\n');
    assert.match(validateResidencyState({ root, change: 'fixture-change' }).errors.join('\n'), /Revisión visual/);
    writeText(root, artifact.evidenceRef, `# E-test\n\n${VISUAL_REVIEW}\n`);
    assert.deepEqual(validateResidencyState({ root, change: 'fixture-change' }).errors, []);
  });
});
