import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { assemble, references, renderCover } from "./exportar.mjs";

const template = readFileSync(new URL("preliminares.md", import.meta.url), "utf8");

test("la portada predeterminada muestra marcadores y escapa datos explícitos", () => {
  const document = renderCover(template);
  assert.match(document, /Nombre del alumno/);
  assert.match(document, /Nombre del asesor interno/);
  assert.match(document, /Nombre del asesor externo/);
  assert.match(document, /Nombre de la empresa/);
  assert.match(renderCover(template, { alumno: "Persona *Ficticia*" }), /Persona \\\*Ficticia\\\*/);
  assert.throws(() => renderCover(template, { alumno: "Línea\n# título" }), /inválido/);
  assert.throws(() => renderCover(template, { unknown: "dato" }), /inválido/);
});

test("la bibliografía preserva títulos, elimina duplicados y omite las notas de verificación", () => {
  const input = [
    "Beta. (s. f.). *Manual*. https://example.org/manual",
    "Verificado: párrafo editorial.",
    "| Alpha. (2022). *Control interno* | Texto |",
    "Alpha, A. (2020). *Una fuente*. Editorial.",
    "Beta. (s. f.-a). *Manual*. https://example.org/manual/",
  ].join("\n");
  assert.deepEqual(references(input), [
    "Alpha, A. (2020). *Una fuente*. Editorial.",
    "Beta. (s. f.-a). *Manual*. https://example.org/manual/",
  ]);
});

test("el ensamblado ordena los capítulos, etiqueta sus leyendas y detecta insumos faltantes", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "thesis-test-"));
  try {
    const names = ["generalidades", "marco-contextual", "marco-teorico", "metodologia", "desarrollo"];
    const digits = ["I", "II", "III", "IV", "V"];
    for (const [i, name] of names.entries()) {
      writeFileSync(path.join(dir, "capitulo-" + (i + 1) + "-" + name + ".md"),
        "# CAPÍTULO " + digits[i] + "\n\n**Tabla " + (i + 1) + ".1.** Ejemplo\n\n**Figura " + (i + 1) + ".1**\n\n*Diagrama*\n\n(INEGI, 2025). Fission AI (s. f.).");
    }
    writeFileSync(path.join(dir, "referencias.md"), "Autor, A. (2026). *Una fuente*. Editorial.");
    const joined = assemble(dir, template);
    const sections = [...joined.matchAll(/^# CAPÍTULO (I+V?|IV|V)$/gm)].map((match) => match[1]);
    assert.deepEqual(sections, digits);
    assert.match(joined, /INEGI, 2025a/);
    assert.match(joined, /Fission AI \(s\. f\.-a\)/);
    assert.equal((joined.match(/Thesis Table Caption/g) ?? []).length, 5);
    assert.equal((joined.match(/Thesis Figure Caption/g) ?? []).length, 5);
    for (const index of ["CONTENTS", "TABLES", "FIGURES"]) assert.match(joined, new RegExp("THESISINDEX" + index));
    assert.ok(joined.lastIndexOf("# Fuentes de información") > joined.indexOf("# CAPÍTULO V"));
    rmSync(path.join(dir, "capitulo-4-metodologia.md"));
    assert.throws(() => assemble(dir, template), /Falta un capítulo requerido/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
