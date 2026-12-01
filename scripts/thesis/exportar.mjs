import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, realpathSync, renameSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { rm } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const thesis = path.join(root, "docs/residencia/tesis");
const coverFields = {
  institucion: "[Nombre de la institución]",
  programa: "[Programa educativo]",
  titulo: "[Título registrado del proyecto]",
  alumno: "[Nombre del alumno]",
  control: "[Número de control]",
  asesorInterno: "[Nombre del asesor interno]",
  asesorExterno: "[Nombre del asesor externo]",
  empresa: "[Nombre de la empresa]",
  lugarFecha: "[Lugar y fecha de entrega]",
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
    .map((entry) => entry.value);
}

function chapter(markdown, sourceDir) {
  return markdown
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
    })
    .replace(/(?<!!)\[([^\]\n]+)\]\((<[^>\n]+>|[^)\s]+)\)/g, (match, label, destination) => {
      const uri = destination.replace(/^<|>$/g, "");
      if (uri.startsWith("#") || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(uri)) return match;
      const [target, anchor] = uri.split("#", 2);
      const repoPath = path.posix.normalize(path.posix.join("docs/residencia/tesis", target));
      if (repoPath.startsWith("../") || /(?:^|\/)(?:private|dist)(?:\/|$)/i.test(repoPath)) return label;
      return "[" + label + "](https://github.com/IgnacioBarEsp/maca-cotizador/blob/main/" + encodeURI(repoPath) + (anchor ? "#" + encodeURI(anchor) : "") + ")";
    });
}

export function assemble(sourceDir, template, cover = {}) {
  const sections = [renderCover(template, cover)];
  const optional = (name) => {
    const file = path.join(sourceDir, name);
    if (existsSync(file)) sections.push(chapter(text(file), sourceDir));
  };
  optional("introduccion-general.md");
  for (const name of required) {
    const file = path.join(sourceDir, name);
    if (!existsSync(file)) throw new Error("Falta un capítulo requerido: " + name);
    sections.push(chapter(text(file), sourceDir));
  }
  optional("capitulo-6-resultados.md");
  optional("conclusiones.md");
  optional("competencias.md");
  const bibliography = references(text(path.join(sourceDir, "referencias.md")));
  if (!bibliography.length) throw new Error("La bibliografía no contiene entradas.");
  sections.push("# Fuentes de información\n\n" + style("Thesis Reference", bibliography.join("\n\n")));
  optional("glosario.md");
  return sections.join("\n\n");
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
  const pandoc = process.env.THESIS_PANDOC ?? path.join(process.env.LOCALAPPDATA ?? "", "Pandoc/pandoc.exe");
  const office = process.env.THESIS_LIBREOFFICE ?? "C:/Program Files/LibreOffice/program/soffice.exe";
  const uno = path.join(path.dirname(office), "python.exe");
  for (const [label, file] of [["Pandoc", pandoc], ["LibreOffice", office], ["Python de LibreOffice", uno]]) {
    if (!existsSync(file)) throw new Error(label + " no está disponible en la ruta configurada.");
  }
  const content = assemble(thesis, text(path.join(here, "preliminares.md")), inputCover(args[1]));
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
      source, "--from=markdown", "--to=docx", "--metadata=lang:es-MX",
      "--resource-path=" + thesis, "--reference-doc=" + path.join(here, "reference.docx"), "--output=" + raw,
    ], "Pandoc");
    const profile = pathToFileURL(profileDir).href;
    processOffice = spawn(office, [
      "-env:UserInstallation=" + profile, "--headless", "--nologo", "--nodefault", "--nofirststartwizard",
      "--accept=pipe,name=" + pipe + ";urp;StarOffice.ServiceManager",
    ], { windowsHide: true, stdio: "ignore" });
    processOffice.on("error", () => {});
    tool(uno, [path.join(here, "maquetar.py"), pipe, raw, docx, pdf], "LibreOffice");
    for (const filename of ["tesis.docx", "tesis.pdf"]) {
      if (!statSync(path.join(temporary, filename)).size) throw new Error("Artefacto vacío: " + filename);
    }
    for (const filename of ["tesis.docx", "tesis.pdf"]) {
      renameSync(path.join(temporary, filename), path.join(dist, filename));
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
