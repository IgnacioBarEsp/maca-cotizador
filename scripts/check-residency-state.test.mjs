import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';

import {
  changeCreatedOn,
  PRIVATE_SOURCE_DIRS,
  REQUIRED_GUIDES,
  isVaraRow,
  requiresVara,
  validatePrivateSources,
  validateDesignAudit,
  validateResidencyState,
  VARA_SINCE,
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
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío: alguien que no la diseñó | PASA, «calcular el factor» |\n| Primer vistazo: la cantidad grande primero | PASA |', errors);
  assert.deepEqual(errors, []);
});

test('rechaza un change ui sin prueba en frío o con la prueba sin PASA (#150)', () => {
  const missing = [];
  validateDesignAudit(['documentation', 'ui'], '# E-099\n\nSolo pruebas de código.', missing);
  assert.match(missing.join('\n'), /debe registrar la prueba en frío/);
  const failing = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | FALLA: no entendió el factor |', failing);
  assert.match(failing.join('\n'), /FALLA sin «aceptado por Ignacio»/);
  const vague = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | pendiente |\n| Primer vistazo | PASA |', vague);
  assert.match(vague.join('\n'), /ninguna fila dice PASA/);
});

test('un FALLA aceptado por Ignacio se archiva; uno sin aceptar, no (#154)', () => {
  const ok = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |\n| Primer vistazo | FALLA, aceptado por Ignacio el 30 de noviembre: el título se ve primero |', ok);
  assert.deepEqual(ok, []);
  const mixed = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |\n| Primer vistazo (reposo) | PASA |\n| Primer vistazo (fila elegida) | FALLA: el botón ganó |', mixed);
  assert.match(mixed.join('\n'), /primer vistazo con FALLA sin «aceptado por Ignacio»/);
});

test('no exige la prueba en frío a un change sin superficie ui (#150)', () => {
  const errors = [];
  validateDesignAudit(['documentation', 'infra-deploy'], 'Sin interfaz.', errors);
  assert.deepEqual(errors, []);
});

test('rechaza un change ui con prueba en frío pero sin primer vistazo, o con el vistazo en FALLA (#150)', () => {
  const missing = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |', missing);
  assert.match(missing.join('\n'), /primer vistazo/);
  const failing = [];
  validateDesignAudit(['documentation', 'ui'], '| Prueba en frío | PASA |\n| Primer vistazo | FALLA: el botón ganó |', failing);
  assert.match(failing.join('\n'), /primer vistazo con FALLA sin «aceptado por Ignacio»/);
});

test('la vara se pide a los changes creados desde el 10 de diciembre de 2026 o sin fecha (#214)', () => {
  assert.equal(VARA_SINCE, '2026-12-10');
  assert.equal(requiresVara('2026-12-09'), false);
  assert.equal(requiresVara('2026-12-10'), true);
  assert.equal(requiresVara('2027-01-15'), true);
  assert.equal(requiresVara(null), true);
  assert.equal(requiresVara('ayer'), true);
  assert.equal(requiresVara('2026-02-30'), true, 'una fecha que no existe cuenta como sin fecha');
  assert.equal(requiresVara('2026-11-31'), true);
});

test('con la vara, un change ui sin su fila o con FALLA sin aceptar no se archiva (#214)', () => {
  const rows = '| Prueba en frío | PASA |\n| Primer vistazo | PASA |';
  const missing = [];
  validateDesignAudit(['documentation', 'ui'], rows, missing, { vara: true });
  assert.match(missing.join('\n'), /debe registrar la vara \(ruido medido\)/);
  const failing = [];
  validateDesignAudit(['documentation', 'ui'], `${rows}\n| Vara (ruido medido) | FALLA: 6 estilos, 8 líneas y 3 títulos |`, failing, { vara: true });
  assert.match(failing.join('\n'), /la vara \(ruido medido\) con FALLA sin «aceptado por Ignacio»/);
  const vague = [];
  validateDesignAudit(['documentation', 'ui'], `${rows}\n| Vara (ruido medido) | pendiente |`, vague, { vara: true });
  assert.match(vague.join('\n'), /la vara \(ruido medido\), pero ninguna fila dice PASA/);
  const passing = [];
  validateDesignAudit(['documentation', 'ui'], `${rows}\n| Vara (ruido medido): 4 · 0 · 11 · 21 · 1 | PASA |`, passing, { vara: true });
  assert.deepEqual(passing, []);
  const accepted = [];
  validateDesignAudit(['documentation', 'ui'], `${rows}\n| Vara (ruido medido): 6 · 8 · 8 · 19 · 3 | FALLA, aceptado por Ignacio el 10 de diciembre: el detalle lleva la receta |`, accepted, { vara: true });
  assert.deepEqual(accepted, []);
  const before = [];
  validateDesignAudit(['documentation', 'ui'], rows, before);
  assert.deepEqual(before, [], 'sin la opción sigue la regla de #150 y #154');
  const noUi = [];
  validateDesignAudit(['documentation'], 'Sin interfaz.', noUi, { vara: true });
  assert.deepEqual(noUi, []);
});

test('el gate lee la fecha del change: uno ui en curso desde antes no pide la vara; uno nuevo, sí (#214)', () => {
  withFixture(({ root, artifact, readinessPath }) => {
    writeJson(readinessPath, { surfaces: ['documentation', 'ui'] });
    writeText(root, artifact.evidenceRef, '| Prueba en frío | PASA |\n| Primer vistazo | PASA |\n');
    const yaml = path.join(root, 'openspec', 'changes', 'fixture-change', '.openspec.yaml');

    writeText(root, 'openspec/changes/fixture-change/.openspec.yaml', 'schema: spec-driven\ncreated: 2026-12-09\n');
    assert.equal(changeCreatedOn(root, 'fixture-change'), '2026-12-09');
    assert.deepEqual(validateResidencyState({ root, change: 'fixture-change' }).errors, []);

    fs.writeFileSync(yaml, 'schema: spec-driven\ncreated: 2026-12-10\n');
    const fresh = validateResidencyState({ root, change: 'fixture-change' });
    assert.equal(fresh.ok, false);
    assert.match(fresh.errors.join('\n'), /debe registrar la vara/);

    fs.rmSync(yaml);
    assert.equal(changeCreatedOn(root, 'fixture-change'), null);
    assert.match(validateResidencyState({ root, change: 'fixture-change' }).errors.join('\n'), /debe registrar la vara/);

    fs.writeFileSync(yaml, 'schema: spec-driven\ncreated: 2026-12-10\n');
    writeText(root, artifact.evidenceRef, '| Prueba en frío | PASA |\n| Primer vistazo | PASA |\n| Vara (ruido medido): 4 · 0 · 11 · 21 · 1 | PASA |\n');
    assert.deepEqual(validateResidencyState({ root, change: 'fixture-change' }).errors, []);
  });
});

test('la fila de la vara está en la tabla, con sus 5 medidas; la prosa no cuenta ni bloquea (#214)', () => {
  assert.equal(isVaraRow('| Vara (ruido medido) | PASA |'), true);
  assert.equal(isVaraRow('| Varas medidas, Tu cuenta | PASA |'), true);
  assert.equal(isVaraRow('El detalle anterior salió FALLA en la vara.'), false);
  assert.equal(isVaraRow('| Prueba en frío | PASA, se comparó con la vara |'), false, 'solo la primera celda nombra la fila');
  const rows = '| Prueba en frío | PASA |\n| Primer vistazo | PASA |';
  const prose = [];
  validateDesignAudit(['documentation', 'ui'], `${rows}\n| Vara (ruido medido): 4 · 0 · 11 · 21 · 1 | PASA |\nEl detalle anterior salió FALLA en la vara.`, prose, { vara: true });
  assert.deepEqual(prose, [], 'una frase de historia no bloquea');
  const unmeasured = [];
  validateDesignAudit(['documentation', 'ui'], `${rows}\n| Vara | PASA sin medir |`, unmeasured, { vara: true });
  assert.match(unmeasured.join('\n'), /la vara \(ruido medido\) sin sus 5 medidas/);
  const onlyProse = [];
  validateDesignAudit(['documentation', 'ui'], `${rows}\nSe comparó con la vara y PASA.`, onlyProse, { vara: true });
  assert.match(onlyProse.join('\n'), /debe registrar la vara \(ruido medido\).*tabla del paso 5/);
});
