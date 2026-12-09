import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, realpathSync,
  renameSync, rmSync, statSync, unlinkSync, writeFileSync,
} from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { rm } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const thesis = path.join(root, "docs/residencia/tesis");
const bodyMarker = "THESISBODYSTART";
const coverFields = {
  documento: "REPORTE FINAL DE RESIDENCIA PROFESIONAL",
  institucion: "[Nombre de la institución]",
  programa: "[Programa educativo]",
  titulo: "[Título registrado del proyecto]",
  alumno: "[Nombre del alumno]",
  control: "[Número de control]",
  etiquetaAsesorInterno: "Asesor interno",
  asesorInterno: "[Nombre del asesor interno]",
  etiquetaAsesorExterno: "Asesor externo",
  asesorExterno: "[Nombre del asesor externo]",
  empresa: "[Nombre de la empresa]",
  lugarFecha: "[Lugar y fecha de entrega]",
  periodo: "[Periodo escolar]",
};
const required = [
  "capitulo-1-generalidades.md",
  "capitulo-2-marco-contextual.md",
  "capitulo-3-marco-teorico.md",
  "capitulo-4-metodologia.md",
  "capitulo-5-desarrollo.md",
];
const text = (file) => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const style = (name, body) => '::: {custom-style="' + name + '"}\n' + body.trim() + '\n:::\n';

function literal(value) {
  return value.replace(/[\\\x60*_[\]<>#{}!|~^]/g, "\\$&");
}

export function renderCover(template, data = {}) {
  for (const [key, value] of Object.entries(data)) {
    if (!Object.hasOwn(coverFields, key) || typeof value !== "string" || /[\r\n\u0000]/.test(value)) {
      throw new Error("Campo de portada inválido.");
    }
  }
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!Object.hasOwn(coverFields, key)) throw new Error("Marcador de portada desconocido.");
    return literal(data[key]?.trim() || coverFields[key]);
  });
}

export function references(markdown) {
  const entries = new Map();
  const date = /^(.+?\.)\s+\((\d{4}[a-z]?(?:,[^)]+)?|s\.\s*f\.(?:-[a-z])?)\)\.\s+(.+)$/iu;
  for (const row of markdown.split("\n")) {
    const value = row.trim().replace(/^Instituto Nacional de Estadística y Geografía\. \(2025, 6 de mayo\)/, "Instituto Nacional de Estadística y Geografía. (2025a, 6 de mayo)");
    const parsed = date.exec(value);
    if (!parsed || /^[#|*>-]/.test(value)) continue;
    const [, author, year, content] = parsed;
    const url = content.match(/https?:\/\/[^\s<]+/)?.[0].replace(/[.,;)\/]+$/, "");
    const key = author.toLocaleLowerCase("es") + "|" + (url ?? year + "|" + content);
    const previous = entries.get(key);
    const suffix = /^s\.\s*f\.-[a-z]$/i.test(year) || /^\d{4}[a-z]/i.test(year);
    if (!previous || (suffix && !previous.suffix)) entries.set(key, { value, author, year, suffix });
  }
  const collator = new Intl.Collator("es", { numeric: true, sensitivity: "base" });
  return [...entries.values()]
    .sort((a, b) => collator.compare(a.author, b.author) || collator.compare(a.year, b.year) || collator.compare(a.value, b.value))
    // Paths in internal references read as plain text, not as code, in the printed thesis.
    .map((entry) => entry.value.replace(/`([^`\n]+)`/g, "$1"));
}

const anchors = new Map([
  ["introduccion-general.md", "introducción-general"],
  ["capitulo-1-generalidades.md", "capítulo-i.-generalidades-del-proyecto"],
  ["capitulo-2-marco-contextual.md", "capítulo-ii.-marco-contextual"],
  ["capitulo-3-marco-teorico.md", "capítulo-iii.-marco-teórico"],
  ["capitulo-4-metodologia.md", "capítulo-iv.-metodología"],
  ["capitulo-5-desarrollo.md", "capítulo-v.-desarrollo-del-sistema"],
  ["capitulo-6-resultados.md", "capítulo-vi.-resultados"],
  ["conclusiones.md", "conclusiones"],
  ["referencias.md", "fuentes-de-información"],
  ["competencias.md", "competencias-desarrolladas-o-aplicadas"],
  ["glosario.md", "anexo-a.-glosario"],
  ["anexos.md", "anexos"],
]);
const privateRepository = /^https?:\/\/(?:www\.)?github\.com\/IgnacioBarEsp\/maca-cotizador(?:\/|$)/i;

export function normalizeLinks(markdown) {
  return markdown.replace(/(?<!!)\[([^\]\n]+)\]\((<[^>\n]+>|[^)\s]+)\)/g, (match, label, destination) => {
    const uri = destination.replace(/^<|>$/g, "");
    if (uri.startsWith("#")) return match;
    if (/^(?:mailto:|tel:)/i.test(uri)) return match;
    if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(uri)) {
      // Internal repository links do not travel with the external PDF.
      return privateRepository.test(uri) ? label : match;
    }
    const [target] = uri.split("#", 2);
    const base = path.posix.basename(target);
    const anchor = base === "referencias.md" ? "fuentes-de-información" : anchors.get(base);
    return anchor ? "[" + label + "](#" + anchor + ")" : label;
  });
}

function chapter(markdown, sourceDir) {
  return normalizeLinks(markdown
    // The thesis reference notes assign these suffixes at compilation.
    .replace(/(\bINEGI(?:,\s*|\s+\())2025(?=[),;])/g, (_, author) => author + "2025a")
    .replace(/(\b(?:Fission AI|GitHub)(?:,\s*|\s+\())s\.\s*f\.(?=[),;])/g, (_, author) => author + "s. f.-a")
    .replace(/^(#[^\n]+\n\n)> \*\*(?:Capítulo aprobado|Aprobado por|Pendiente de aprobación)[^\n]*\n(?:>[^\n]*\n)*\n?/u, "$1")
    .replace(/^(\*\*(Tabla|Figura) \d+\.\d+\.?\*\*)(?:[ \t]+([^\n]+)|\n\n(\*[^\n]+\*))$/gm,
      (_, label, type, inline, separate) => style(type === "Tabla" ? "Thesis Table Caption" : "Thesis Figure Caption", label + " " + (inline ?? separate)))
    .replace(/(!\[[^\]\n]*\]\((figuras\/[-\w.]+\.png)\))(?=\n|$)/gi, (match, image, file) => {
      const bytes = readFileSync(path.join(sourceDir, file));
      const width = Math.min(6.25, 6.1 * bytes.readUInt32BE(16) / bytes.readUInt32BE(20));
      return image + "{width=" + width.toFixed(2) + "in}";
    }));
}

export function assemble(sourceDir, template, cover = {}) {
  const sections = [renderCover(template, cover)];
  const optional = (name) => {
    const file = path.join(sourceDir, name);
    if (existsSync(file)) sections.push(chapter(text(file), sourceDir));
  };
  // The Introduction belongs to the Roman-numbered front matter.
  optional("introduccion-general.md");
  sections.push(bodyMarker);
  for (const name of required) {
    const file = path.join(sourceDir, name);
    if (!existsSync(file)) throw new Error("Falta un capítulo requerido: " + name);
    sections.push(chapter(text(file), sourceDir));
  }
  optional("capitulo-6-resultados.md");
  optional("conclusiones.md");
  optional("competencias.md");
  const bibliography = references(text(path.join(sourceDir, "referencias.md"))).map(normalizeLinks);
  if (!bibliography.length) throw new Error("La bibliografía no contiene entradas.");
  sections.push("# Fuentes de información\n\n" + style("Thesis Reference", bibliography.join("\n\n")));
  // The glossary is Anexo A; its heading keeps that name so links to it find the same anchor.
  const annexFile = path.join(sourceDir, "anexos.md");
  const glossaryFile = path.join(sourceDir, "glosario.md");
  const glossary = existsSync(glossaryFile)
    ? text(glossaryFile).replace(/^# Glosario[ \t]*\r?\n/, "# Anexo A. Glosario\n")
    : "";
  if (existsSync(annexFile)) {
    // Inside the Anexos chapter of the Anexo XXVIII every glossary heading drops one level.
    const nested = glossary.replace(/^(#{1,5}) /gm, "#$1 ");
    sections.push(chapter(text(annexFile).replace("<!-- THESIS-GLOSARIO -->", nested.trim()), sourceDir));
  } else if (glossary) {
    sections.push(chapter(glossary, sourceDir));
  }
  return sections.join("\n\n");
}

export function findOnPath(name, env = process.env) {
  if (!name) return null;
  const searchPath = env.PATH ?? env.Path ?? env.path ?? "";
  const extensions = process.platform === "win32"
    ? (env.PATHEXT ?? ".COM;.EXE;.BAT;.CMD").split(";").filter(Boolean)
    : [""];
  const names = path.extname(name) ? [name] : [...extensions.map((extension) => name + extension), name];
  for (const directory of searchPath.split(path.delimiter).filter(Boolean)) {
    for (const candidate of names) {
      const file = path.join(directory, candidate);
      if (existsSync(file)) return path.resolve(file);
    }
  }
  return null;
}

export function resolveExecutable(value, env = process.env) {
  if (!value) return null;
  if (path.isAbsolute(value) || value.includes("/") || value.includes("\\")) {
    return existsSync(value) ? path.resolve(value) : null;
  }
  return findOnPath(value, env);
}

function firstExisting(candidates) {
  return candidates.find((candidate) => candidate && existsSync(candidate)) ?? null;
}

export function resolveTools(env = process.env) {
  const localPandoc = path.join(env.LOCALAPPDATA ?? "", "Pandoc/pandoc.exe");
  const pandoc = env.THESIS_PANDOC
    ? resolveExecutable(env.THESIS_PANDOC, env)
    : findOnPath("pandoc", env) ?? firstExisting([localPandoc]);
  if (!pandoc) {
    throw new Error("Pandoc no está disponible: configure THESIS_PANDOC o agréguelo al PATH.");
  }
  const office = env.THESIS_LIBREOFFICE
    ? resolveExecutable(env.THESIS_LIBREOFFICE, env)
    : findOnPath("soffice", env) ?? firstExisting([
      env.ProgramFiles && path.join(env.ProgramFiles, "LibreOffice/program/soffice.exe"),
      "C:/Program Files/LibreOffice/program/soffice.exe",
      "C:/Program Files (x86)/LibreOffice/program/soffice.exe",
      "/usr/bin/soffice",
      "/usr/local/bin/soffice",
      "/Applications/LibreOffice.app/Contents/MacOS/soffice",
    ]);
  if (!office) {
    throw new Error("LibreOffice no está disponible: configure THESIS_LIBREOFFICE o agregue soffice al PATH.");
  }
  const uno = env.THESIS_UNO_PYTHON
    ? resolveExecutable(env.THESIS_UNO_PYTHON, env)
    : firstExisting([
      path.join(path.dirname(office), "python.exe"),
      path.join(path.dirname(office), "python3"),
    ]);
  if (!uno) {
    throw new Error("Python de LibreOffice no está disponible: configure THESIS_UNO_PYTHON.");
  }
  return { pandoc, office, uno };
}

export function publishPair(entries, options = {}) {
  const rename = options.rename ?? renameSync;
  const remove = options.remove ?? rmSync;
  const nonce = randomUUID();
  const backups = [];
  const placed = [];
  try {
    for (const { to } of entries) {
      if (existsSync(to)) {
        const backup = to + ".respaldo-" + nonce;
        rename(to, backup);
        backups.push({ backup, to });
      }
    }
    for (const { from, to } of entries) {
      rename(from, to);
      placed.push(to);
    }
  } catch (error) {
    for (const to of placed) {
      try { remove(to, { force: true }); } catch { /* la restauración continúa */ }
    }
    for (const { backup, to } of backups.reverse()) {
      try { rename(backup, to); } catch { /* se conserva el respaldo disponible */ }
    }
    throw error;
  }
  for (const { backup } of backups) {
    try { remove(backup, { force: true }); } catch { /* el respaldo queda para revisión */ }
  }
}

export async function withExportLock(directory, action) {
  const lock = path.join(directory, ".export.lock");
  const deadline = Date.now() + 600000;
  for (;;) {
    try {
      const descriptor = openSync(lock, "wx");
      writeFileSync(descriptor, String(process.pid));
      closeSync(descriptor);
      break;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      try {
        if (Date.now() - statSync(lock).mtimeMs > 1800000) {
          unlinkSync(lock);
          continue;
        }
      } catch { /* el bloqueo desapareció mientras se consultaba */ }
      if (Date.now() > deadline) throw new Error("Otra exportación mantiene el bloqueo de publicación.");
      await delay(500);
    }
  }
  try {
    return await action();
  } finally {
    try { unlinkSync(lock); } catch { /* el bloqueo ya no existe */ }
  }
}

function inputCover(file) {
  if (!file) return {};
  const resolved = realpathSync(path.resolve(file));
  if (!statSync(resolved).isFile()) throw new Error("El archivo de portada debe ser un JSON privado.");
  const local = path.relative(root, resolved);
  if (!path.isAbsolute(local) && !local.startsWith(".." + path.sep)) {
    const result = spawnSync("git", ["check-ignore", "-q", "--", local], { cwd: root, windowsHide: true });
    if (result.status !== 0) throw new Error("El archivo de portada debe quedar fuera de Git.");
  }
  const data = JSON.parse(text(resolved));
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Se esperaba un objeto de datos de portada.");
  return data;
}

const logoSlots = ["arribaIzquierda", "arribaDerecha", "abajoIzquierda", "abajoDerecha"];

// The cover logos are institutional images kept outside Git; the private JSON names their paths.
export function coverLogos(data = {}) {
  const { logos, ...fields } = data;
  if (logos === undefined) return { fields, logos: {} };
  if (!logos || typeof logos !== "object" || Array.isArray(logos)) throw new Error("Los logotipos deben ser un objeto.");
  const result = {};
  for (const [slot, file] of Object.entries(logos)) {
    if (!logoSlots.includes(slot) || typeof file !== "string" || !/\.(png|jpe?g)$/i.test(file)) {
      throw new Error("Logotipo de portada inválido.");
    }
    const resolved = path.resolve(file);
    if (!existsSync(resolved) || !statSync(resolved).isFile()) throw new Error("No existe el logotipo de portada: " + slot);
    result[slot] = resolved;
  }
  return { fields, logos: result };
}

function tool(binary, args, label) {
  const result = spawnSync(binary, args, { cwd: thesis, encoding: "utf8", windowsHide: true, timeout: 240000 });
  if (result.error || result.status !== 0) {
    throw new Error(label + ": " + (result.error?.message ?? (result.stderr || result.stdout || "falló la ejecución").trim()));
  }
}

export async function run(args) {
  if (args.length && (args.length !== 2 || args[0] !== "--cover")) {
    throw new Error("Uso: node scripts/thesis/exportar.mjs [--cover archivo-privado.json]");
  }
  const { pandoc, office, uno } = resolveTools();
  const { fields, logos } = coverLogos(inputCover(args[1]));
  const content = assemble(thesis, text(path.join(here, "preliminares.md")), fields);
  const dist = path.join(thesis, "dist");
  mkdirSync(dist, { recursive: true });
  if (path.dirname(realpathSync(dist)) !== realpathSync(thesis)) throw new Error("La ruta de salida debe estar dentro de la tesis.");
  const temporary = mkdtempSync(path.join(dist, ".export-"));
  const profileDir = mkdtempSync(path.join(tmpdir(), "thesis-office-"));
  const pipe = "thesis-" + randomUUID();
  let processOffice;
  try {
    const source = path.join(temporary, "tesis.md");
    const raw = path.join(temporary, "borrador.docx");
    const docx = path.join(temporary, "tesis.docx");
    const pdf = path.join(temporary, "tesis.pdf");
    writeFileSync(source, content, "utf8");
    tool(pandoc, [
      source, "--from=markdown+autolink_bare_uris+lists_without_preceding_blankline", "--to=docx", "--metadata=lang:es-MX",
      "--resource-path=" + thesis, "--reference-doc=" + path.join(here, "reference.docx"), "--output=" + raw,
    ], "Pandoc");
    const profile = pathToFileURL(profileDir).href;
    processOffice = spawn(office, [
      "-env:UserInstallation=" + profile, "--headless", "--nologo", "--nodefault", "--nofirststartwizard",
      "--accept=pipe,name=" + pipe + ";urp;StarOffice.ServiceManager",
    ], { windowsHide: true, stdio: "ignore" });
    processOffice.on("error", () => {});
    const logoFile = path.join(temporary, "logos.json");
    writeFileSync(logoFile, JSON.stringify(logos), "utf8");
    tool(uno, [path.join(here, "maquetar.py"), pipe, raw, docx, pdf, logoFile], "LibreOffice");
    for (const filename of ["tesis.docx", "tesis.pdf"]) {
      if (!statSync(path.join(temporary, filename)).size) throw new Error("Artefacto vacío: " + filename);
    }
    await withExportLock(dist, () => {
      publishPair([
        { from: path.join(temporary, "tesis.docx"), to: path.join(dist, "tesis.docx") },
        { from: path.join(temporary, "tesis.pdf"), to: path.join(dist, "tesis.pdf") },
      ]);
    });
    for (const filename of ["tesis.docx", "tesis.pdf"]) {
      console.log(path.join(dist, filename));
    }
  } finally {
    processOffice?.kill();
    for (const [directory, parent] of [[temporary, dist], [profileDir, tmpdir()]]) {
      if (path.dirname(realpathSync(directory)) !== realpathSync(parent)) throw new Error("Ruta temporal inesperada.");
      try {
        await delay(400);
        await rm(directory, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
      } catch (error) {
        console.warn("No se pudo retirar un directorio temporal de la exportación: " + error.code);
      }
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await run(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
