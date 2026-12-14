// D-060 (13 dic 2026): el repositorio es público. Los dos flujos de APK exigían un repositorio privado y se
// negaban a compilar. Con el repositorio público siguen compilando, pero la Release queda como borrador: solo la ven
// quienes escriben en el repositorio, igual que antes con el repositorio privado. Estas pruebas fallan con ae3b1d4.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const flow = (name) => readFileSync(join(ROOT, '.github', 'workflows', name), 'utf8');

/** The run block of the step whose name matches, up to the next step. */
const step = (text, name) => {
  const start = text.search(new RegExp(`- name: ${name}`));
  assert.ok(start >= 0, `falta el paso «${name}»`);
  const rest = text.slice(start + 1);
  const next = rest.search(/\n {6}- (name|uses):/);
  return next < 0 ? text.slice(start) : text.slice(start, start + 1 + next);
};

for (const [file, publish] of [
  ['apk-produccion.yml', 'Publicar Release de producción'],
  ['release-apk.yml', 'Publicar Release'],
]) {
  describe(`${file} con el repositorio público (D-060)`, () => {
    const text = flow(file);

    it('ya no exige un repositorio privado para compilar', () => {
      assert.ok(!/REPO_PRIVATE" != true/.test(text), 'la comprobación de repositorio privado sigue');
      assert.ok(!/Se necesita un repositorio privado/.test(text));
    });

    it('sigue exigiendo una etiqueta vX.Y.Z', () => {
      assert.match(text, /\^v\[0-9\]\+\\\.\[0-9\]\+\\\.\[0-9\]\+\$/);
    });

    it('publica como borrador cuando el repositorio es público', () => {
      const block = step(text, publish);
      assert.match(block, /REPO_PRIVATE: \$\{\{ github\.event\.repository\.private \}\}/);
      assert.match(block, /if \[\[ "\$REPO_PRIVATE" == true \]\]; then/);
      assert.match(block, /visibility=\(--draft\)/);
      assert.match(block, /gh release create [^\n]*\\\n[^\n]*\\\n[^\n]*"\$\{visibility\[@\]\}"/);
    });

    it('el resumen dice si quedó como borrador', () => {
      const block = step(text, publish);
      assert.match(block, /borrador/);
    });
  });
}
