// D-060 (13 dic 2026): el repositorio es público. Los dos flujos de APK exigían un repositorio privado y se
// negaban a compilar. Con el repositorio público siguen compilando, pero la Release queda como borrador: solo la ven
// quienes escriben en el repositorio. El APK intermedio (cifrado desde la revisión de Codex) se borra al firmar. Estas pruebas fallan con ae3b1d4.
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

for (const [file, publish, artifact, prerelease] of [
  ['apk-produccion.yml', 'Publicar Release de producción', 'maca-apk-produccion-cifrado', false],
  ['release-apk.yml', 'Publicar Release', 'maca-apk-cifrado', true],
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

    it('publica como borrador solo cuando el repositorio es público', () => {
      const block = step(text, publish);
      assert.match(block, /REPO_PRIVATE: \$\{\{ github\.event\.repository\.private \}\}/);
      const privado = block.match(/if \[\[ "\$REPO_PRIVATE" == true \]\]; then\n([\s\S]*?)\n\s*else\n([\s\S]*?)\n\s*fi/);
      assert.ok(privado, 'falta la rama privado/público');
      assert.ok(!/--draft/.test(privado[1]), 'la rama privada no debe crear borrador');
      assert.match(privado[2], /visibility=\(--draft\)/);
      assert.match(block, /gh release create [^\n]*\\\n[^\n]*\\\n[^\n]*"\$\{visibility\[@\]\}"/);
      if (prerelease) assert.match(block, /--prerelease "\$\{visibility\[@\]\}"/);
      else assert.ok(!/--prerelease/.test(block), 'producción no es pre-release');
    });

    it('el resumen dice si quedó como borrador', () => {
      const block = step(text, publish);
      assert.match(block, /kind="Release en borrador[^"]*"/);
      assert.match(block, /echo "PASS APK[^"]*\$kind[^"]*" >> "\$GITHUB_STEP_SUMMARY"/);
    });

    it('borra el APK cifrado de los artefactos aunque la firma falle', () => {
      // CX-65R4: el borrado vive en su propio job, que corre siempre (también si la compilación falla).
      const job = text.slice(text.indexOf('\n  limpiar-artefactos:'));
      assert.match(job, /\n {4}if: \$\{\{ always\(\)[^\n]*\}\}\n/);
      assert.match(job, /permissions:\n {6}actions: write\n/);
      const block = step(job, 'Borrar los artefactos intermedios');
      assert.ok(block.includes(`.name == "${artifact}"`), 'busca el artefacto equivocado');
      assert.match(block, /gh api -X DELETE "repos\/\$GITHUB_REPOSITORY\/actions\/artifacts\/\$id"/);
      const build = text.slice(text.indexOf('\n  build:'), text.indexOf('\n  sign-and-release:'));
      const upload = build.slice(build.indexOf('actions/upload-artifact@'));
      assert.match(upload, new RegExp(`^[^\\n]*\\n\\s+with:\\n\\s+name: ${artifact}\\n`), 'el nombre no coincide con el que se sube');
    });
  });
}
