import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import {
  assemble, coverLogos, findOnPath, normalizeLinks, publishPair, references, renderCover,
  resolveExecutable, resolveTools,
} from "./exportar.mjs";

const template = readFileSync(new URL("preliminares.md", import.meta.url), "utf8");

test("la portada predeterminada muestra marcadores y escapa datos explícitos", () => {
  const document = renderCover(template);
  for (const marker of ["Nombre del alumno", "Nombre del asesor interno", "Nombre del asesor externo", "Nombre de la empresa", "Periodo escolar"]) {
    assert.match(document, new RegExp(marker.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.match(renderCover(template, { alumno: "Persona *Ficticia*" }), /Persona \\\*Ficticia\\\*/);
  assert.match(renderCover(template, { periodo: "Agosto–diciembre de 2026" }), /Agosto–diciembre de 2026/);
  assert.match(document, /Asesor interno:\n/);
  assert.match(document, /Asesor externo:\n/);
  assert.match(renderCover(template, { etiquetaAsesorExterno: "Asesora externa" }), /Asesora externa:\n/);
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

test("la bibliografía imprime las rutas de archivo como texto normal", () => {
  const input = "Barboza Espinoza, I. (2026c). *Decisiones vigentes* [Documento interno del proyecto]. Repositorio maca-cotizador, `docs/residencia/03-decisions.md`.";
  const [entry] = references(input);
  assert.equal(entry, "Barboza Espinoza, I. (2026c). *Decisiones vigentes* [Documento interno del proyecto]. Repositorio maca-cotizador, docs/residencia/03-decisions.md.");
  assert.doesNotMatch(entry, /`/);
});

test("la bibliografía ordena autores individuales antes de colectivos y por coautor", () => {
  const lines = [
    "Kleppmann, M., Wiggins, A., y otros. (2019). *Fuente*.",
    "World Wide Web Consortium, Web Accessibility Initiative. (2026). *Fuente*.",
    "Kleppmann, M., y Beresford, A. (2017). *Fuente*.",
    "World Wide Web Consortium. (2024). *Fuente*.",
  ];
  assert.deepEqual(references(lines.join("\n")), [lines[2], lines[0], lines[3], lines[1]]);
});

test("los enlaces internos se convierten en anclas y los enlaces privados se retiran", () => {
  const input = [
    "[Metodología](capitulo-4-metodologia.md)",
    "[Capítulo IV](capitulo-4-metodologia.md#introducción)",
    "[Fuentes](referencias.md)",
    "[Externo](https://example.org/fuente)",
    "[Repositorio privado](https://github.com/IgnacioBarEsp/maca-cotizador/blob/main/docs/residencia/03-decisions.md)",
    "[Correo](mailto:ejemplo@example.org)",
    "https://example.org/bibliografia",
  ].join("\n");
  const result = normalizeLinks(input);
  assert.match(result, /\[Metodología\]\(#capítulo-iv.-metodología\)/);
  assert.match(result, /\[Fuentes\]\(#fuentes-de-información\)/);
  assert.match(result, /\[Externo\]\(https:\/\/example\.org\/fuente\)/);
  assert.match(result, /\[Correo\]\(mailto:ejemplo@example\.org\)/);
  assert.match(result, /https:\/\/example\.org\/bibliografia/);
  assert.match(result, /^Repositorio privado$/m);
  assert.doesNotMatch(result, /maca-cotizador/);
});

test("el ensamblado ordena los capítulos, etiqueta sus leyendas y detecta insumos faltantes", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "thesis-test-"));
  try {
    const names = ["generalidades", "marco-contextual", "marco-teorico", "metodologia", "desarrollo"];
    const digits = ["I", "II", "III", "IV", "V"];
    for (const [i, name] of names.entries()) {
      writeFileSync(path.join(dir, "capitulo-" + (i + 1) + "-" + name + ".md"),
        "# CAPÍTULO " + digits[i] + "\n\n**Tabla " + (i + 1) + ".1.** Ejemplo\n\n**Figura " + (i + 1) + ".1**\n\n*Diagrama*\n\n(INEGI, 2025c). Subió 200 %. Fission AI (s. f.-b).");
    }
    writeFileSync(path.join(dir, "referencias.md"), "Autor, A. (2026). *Una fuente*. Editorial.");
    const joined = assemble(dir, template);
    const sections = [...joined.matchAll(/^# CAPÍTULO (I+V?|IV|V)$/gm)].map((match) => match[1]);
    assert.deepEqual(sections, digits);
    assert.ok(joined.indexOf("THESISFRONTSTART") < joined.indexOf("# CAPÍTULO I"));
    assert.ok(joined.indexOf("THESISBODYSTART") < joined.indexOf("# CAPÍTULO I"));
    assert.match(joined, /INEGI, 2025c/);
    assert.match(joined, /200\u00a0%/);
    assert.match(joined, /Fission AI \(s\. f\.-b\)/);
    assert.equal((joined.match(/Thesis Table Caption/g) ?? []).length, 5);
    assert.equal((joined.match(/Thesis Figure Caption/g) ?? []).length, 5);
    for (const index of ["CONTENTS", "FIGURES", "TABLES"]) assert.match(joined, new RegExp("THESISINDEX" + index));
    assert.ok(joined.indexOf("THESISINDEXFIGURES") < joined.indexOf("THESISINDEXTABLES"));
    assert.ok(joined.lastIndexOf("# FUENTES DE INFORMACIÓN") > joined.indexOf("# CAPÍTULO V"));
    writeFileSync(path.join(dir, "glosario.md"), "# Glosario\n\nIntro.\n\n## Florería\n\nTérminos.");
    writeFileSync(path.join(dir, "anexos.md"), "# ANEXOS\n\n<!-- THESIS-GLOSARIO -->\n\n## Anexo B. Manual\n\nPendiente.\n\n**Tabla E.1**\n\n*Objetivos y evidencias*");
    const annexed = assemble(dir, template);
    assert.match(annexed, /^## Anexo A\. Glosario$/m);
    assert.equal((annexed.match(/Thesis Table Caption/g) ?? []).length, 6);
    assert.match(annexed, /^### Florería$/m);
    assert.ok(annexed.indexOf("## Anexo A. Glosario") < annexed.indexOf("## Anexo B. Manual"));
    assert.ok(annexed.indexOf("# ANEXOS") > annexed.lastIndexOf("# FUENTES DE INFORMACIÓN"));
    rmSync(path.join(dir, "anexos.md"));
    const plain = assemble(dir, template);
    assert.match(plain, /^# Anexo A\. Glosario$/m);
    assert.match(plain, /^## Florería$/m);
    assert.doesNotMatch(plain, /^# Glosario$/m);
    rmSync(path.join(dir, "capitulo-4-metodologia.md"));
    assert.throws(() => assemble(dir, template), /Falta un capítulo requerido/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("los logotipos de portada se separan de los campos y se validan", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "thesis-logos-"));
  try {
    const logo = path.join(dir, "logo.png");
    writeFileSync(logo, "png");
    const { fields, logos } = coverLogos({ alumno: "Persona", logos: { arribaIzquierda: logo } });
    assert.deepEqual(fields, { alumno: "Persona" });
    assert.equal(logos.arribaIzquierda, path.resolve(logo));
    assert.deepEqual(coverLogos({ alumno: "Persona" }).logos, {});
    assert.throws(() => coverLogos({ logos: { centro: logo } }), /Logotipo de portada inválido/);
    assert.throws(() => coverLogos({ logos: { arribaDerecha: path.join(dir, "logo.svg") } }), /Logotipo de portada inválido/);
    assert.throws(() => coverLogos({ logos: { abajoDerecha: path.join(dir, "falta.png") } }), /No existe el logotipo/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("la resolución de herramientas usa PATH, rutas fijadas y diagnósticos por herramienta", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "thesis-tools-"));
  const executable = path.join(dir, "pandoc.exe");
  writeFileSync(executable, "");
  const env = { PATH: dir, PATHEXT: ".EXE", LOCALAPPDATA: path.join(dir, "sin-pandoc") };
  assert.equal(findOnPath("pandoc", env)?.toLowerCase(), executable.toLowerCase());
  assert.equal(resolveExecutable("pandoc", env)?.toLowerCase(), executable.toLowerCase());
  assert.equal(resolveExecutable(path.join(dir, "no-existe.exe"), env), null);
  assert.throws(() => resolveTools({ ...env, PATH: "" }), /THESIS_PANDOC/);
  assert.throws(() => resolveTools({ ...env, THESIS_PANDOC: executable, THESIS_LIBREOFFICE: path.join(dir, "no-existe.exe") }), /THESIS_LIBREOFFICE/);
  const office = path.join(dir, "soffice.exe");
  writeFileSync(office, "");
  const soloOffice = path.join(dir, "sin-python", "soffice.exe");
  mkdirSync(path.dirname(soloOffice), { recursive: true });
  writeFileSync(soloOffice, "");
  assert.throws(() => resolveTools({ ...env, THESIS_PANDOC: "pandoc.exe", THESIS_LIBREOFFICE: soloOffice }), /THESIS_UNO_PYTHON/);
  writeFileSync(path.join(dir, "python.exe"), "");
  const tools = resolveTools({ ...env, ProgramFiles: path.join(dir, "Program Files") });
  assert.equal(tools.pandoc.toLowerCase(), executable.toLowerCase());
  rmSync(dir, { recursive: true, force: true });
});

test("la publicación atómica restaura el par original cuando falla el segundo renombrado", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "thesis-publish-"));
  try {
    const docx = path.join(dir, "tesis.docx");
    const pdf = path.join(dir, "tesis.pdf");
    writeFileSync(docx, "docx original");
    writeFileSync(pdf, "pdf original");
    const fromDocx = path.join(dir, "nuevo.docx");
    const fromPdf = path.join(dir, "nuevo.pdf");
    writeFileSync(fromDocx, "docx nuevo");
    writeFileSync(fromPdf, "pdf nuevo");
    const rename = (from, to) => {
      if (from === fromPdf) throw new Error("Falla simulada.");
      return renameSync(from, to);
    };
    assert.throws(() => publishPair([
      { from: fromDocx, to: docx },
      { from: fromPdf, to: pdf },
    ], { rename }), /Falla simulada/);
    assert.equal(readFileSync(docx, "utf8"), "docx original");
    assert.equal(readFileSync(pdf, "utf8"), "pdf original");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("cada tabla y figura de la tesis se menciona antes de aparecer", () => {
  const dir = new URL("../../docs/residencia/tesis/", import.meta.url);
  const files = [
    "introduccion-general", "capitulo-1-generalidades", "capitulo-2-marco-contextual", "capitulo-3-marco-teorico",
    "capitulo-4-metodologia", "capitulo-5-desarrollo", "capitulo-6-resultados", "conclusiones", "competencias", "anexos",
  ];
  const text = files.map((name) => readFileSync(new URL(name + ".md", dir), "utf8")).join("\n");
  const captions = [...text.matchAll(/^\*\*(Tabla|Figura) ([A-Z\d]+\.\d+)\.?\*\*/gm)];
  assert.ok(captions.length > 40);
  const missing = captions.filter(([, kind, number], i) => !new RegExp(
    "\\b" + kind + "s? (?:[A-Z\\d]+\\.\\d+(?:, | y | a ))*" + number.replace(".", "\\.") + "(?!\\d)",
  ).test(text.slice(0, captions[i].index).replace(/\s+/g, " ")));
  assert.deepEqual(missing.map(([, kind, number]) => kind + " " + number), []);
});
