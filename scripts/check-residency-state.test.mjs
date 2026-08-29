import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { REQUIRED_GUIDES, validateResidencyState } from './check-residency-state.mjs';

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

  return { root, artifact, artifactPath };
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
