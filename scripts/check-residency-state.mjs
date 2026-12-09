import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PRIVATE_SOURCE_DIRS = [
  'docs/Residencia documentos tal cual',
  'docs/residencia/private',
  'residencia-sources',
  // Material de MACA que usa la landing local (#148, D-048): fotos, 3D derivado y reseñas.
  'landing/assets/ramos',
  'landing/assets/ramos-norm',
  'landing/assets/3d-web-v2',
  'landing/assets/resenas',
  'landing/assets/fotos/maca-ig',
  'landing/assets/3d-crudo',
  'landing/assets/3d-proyectado',
  'landing/assets/3d-proyectado-v3',
  'landing/assets/3d-armado',
  'landing/assets/3d-web',
  'landing/assets/3d-web-v3',
  'landing/capturas',
];

const PRIVACY_SENTINEL = '.privacy-sentinel';

export const REQUIRED_GUIDES = [
  'docs/residencia/guia/00 EMPIEZA AQUI.md',
  'docs/residencia/guia/01 PLAN DEL PROYECTO.md',
  'docs/residencia/guia/02 PREGUNTAS PARA MACA.md',
  'docs/residencia/guia/03 PLAN DE ACCION.md',
  'docs/residencia/guia/04 REGISTRO DE ACTUALIZACIONES.md',
  'docs/residencia/guia/05 AUDITORIA DE ALCANCE Y TITULACION.md',
];

const ALLOWED_STATUSES = new Set([
  'updated',
  'reviewed-no-change',
  'not-applicable',
]);

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function resolveConfined(root, relativePath, label, errors) {
  if (typeof relativePath !== 'string' || relativePath.trim() === '') {
    errors.push(`${label} debe ser una ruta relativa no vacía.`);
    return null;
  }

  if (path.isAbsolute(relativePath)) {
    errors.push(`${label} debe permanecer dentro del repositorio: ${relativePath}`);
    return null;
  }

  const absoluteRoot = path.resolve(root);
  const absolutePath = path.resolve(absoluteRoot, relativePath.split('/').join(path.sep));
  const prefix = `${absoluteRoot}${path.sep}`;
  if (absolutePath !== absoluteRoot && !absolutePath.startsWith(prefix)) {
    errors.push(`${label} sale del repositorio: ${relativePath}`);
    return null;
  }

  return absolutePath;
}

function normalizedPath(filePath) {
  const resolved = path.resolve(filePath);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
}

function linkedLocalFiles(repositoryRoot, guidePath, errors) {
  const content = fs.readFileSync(guidePath, 'utf8');
  const links = new Set();
  const markdownLink = /\[[^\]]+\]\((?:<([^>]+)>|([^\s)]+))\)/g;
  let match;

  while ((match = markdownLink.exec(content)) !== null) {
    const target = (match[1] ?? match[2]).trim();
    if (target.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(target)) {
      continue;
    }

    let decoded;
    try {
      decoded = decodeURIComponent(target.split('#')[0]);
    } catch {
      errors.push(`La guía contiene un enlace con codificación inválida: ${target}`);
      continue;
    }

    const absoluteTarget = path.resolve(path.dirname(guidePath), decoded.split('/').join(path.sep));
    const relativeTarget = path.relative(repositoryRoot, absoluteTarget).split(path.sep).join('/');
    const confinedTarget = resolveConfined(repositoryRoot, relativeTarget, 'enlace de guía', errors);
    if (!confinedTarget) {
      continue;
    }
    if (!fs.existsSync(confinedTarget)) {
      errors.push(`La guía enlaza un archivo inexistente: ${relativeTarget}`);
      continue;
    }
    links.add(normalizedPath(confinedTarget));
  }

  return links;
}

function discoverChange(root, requestedChange, errors) {
  const changesRoot = path.join(root, 'openspec', 'changes');
  if (requestedChange) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(requestedChange)) {
      errors.push(`Nombre de change inválido: ${requestedChange}`);
      return null;
    }
    return requestedChange;
  }

  if (!fs.existsSync(changesRoot)) {
    errors.push('No existe openspec/changes.');
    return null;
  }

  const active = fs.readdirSync(changesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'archive')
    .map((entry) => entry.name)
    .sort();

  if (active.length !== 1) {
    errors.push(`Se esperaba un único change activo y se encontraron ${active.length}: ${active.join(', ') || 'ninguno'}.`);
    return null;
  }

  return active[0];
}

// D-042: every change declares the documentation surface, because that universal profile does not admit
// "not applicable". Without it, the evidence the gate requires (issue-link, adversarial-review and
// product-surface-review) could be marked not applicable with a product profile's condition.
function validateDeclaredSurfaces(repositoryRoot, change, errors) {
  const readinessPath = path.join(repositoryRoot, 'openspec', 'changes', change, 'readiness.json');
  if (!fs.existsSync(readinessPath)) {
    errors.push(`Falta openspec/changes/${change}/readiness.json.`);
    return;
  }

  let readiness;
  try {
    readiness = JSON.parse(fs.readFileSync(readinessPath, 'utf8'));
  } catch (error) {
    errors.push(`readiness.json no contiene JSON válido: ${error.message}`);
    return;
  }

  if (!isObject(readiness) || !Array.isArray(readiness.surfaces) || !readiness.surfaces.includes('documentation')) {
    errors.push('readiness.json debe declarar la superficie documentation (D-042).');
    return null;
  }
  return readiness.surfaces;
}

// #150, protocolo 08: un change con superficie ui no se archiva sin la prueba en frío registrada en su
// evidencia. Vale igual para cualquier agente, porque el gate de archivo es el mismo para todos.
// #214: un change creado desde el 10 de diciembre de 2026 también registra la vara, el ruido medido con
// `npm run design:noise`. Los creados antes, archivados o en curso, siguen con la regla anterior.
export const VARA_SINCE = '2026-12-10';

// Sin una fecha real de calendario no se sabe si el change es anterior: se le pide la vara.
export function requiresVara(created) {
  const text = String(created ?? '');
  const date = new Date(`${text}T00:00:00Z`);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
  return !valid || text >= VARA_SINCE;
}

// La fila de la vara es una fila de la tabla del paso 5 cuya primera celda la nombra, para que la prosa que la
// menciona no cuente ni bloquee. Se registra con sus 5 medidas (estilos, líneas, acciones, textos y títulos).
export function isVaraRow(line) {
  const cell = /^\s*\|([^|]*)\|/.exec(line);
  return Boolean(cell && /\bvaras?\b/i.test(cell[1]));
}

const hasFiveMeasures = (line) => (line.match(/\d+/g) ?? []).length >= 5;

// La fecha de creación que OpenSpec escribe en .openspec.yaml, o null si no hay.
export function changeCreatedOn(repositoryRoot, change) {
  const file = path.join(repositoryRoot, 'openspec', 'changes', change, '.openspec.yaml');
  if (!fs.existsSync(file)) return null;
  const match = /^created:\s*['"]?(\d{4}-\d{2}-\d{2})/m.exec(fs.readFileSync(file, 'utf8'));
  return match ? match[1] : null;
}

export function validateDesignAudit(surfaces, evidenceText, errors, { vara = false } = {}) {
  if (!Array.isArray(surfaces) || !surfaces.includes('ui')) return;
  const lines = String(evidenceText ?? '').split(/\r?\n/);
  const checks = [
    { label: 'la prueba en frío', matches: (line) => /prueba en fr[ií]o/i.test(line) },
    { label: 'la prueba del primer vistazo', matches: (line) => /primer vistazo/i.test(line) },
  ];
  if (vara) checks.push({ label: 'la vara (ruido medido)', matches: isVaraRow, measured: true });
  for (const { label, matches, measured } of checks) {
    const rows = lines.filter(matches);
    // Las pruebas son señales (#154): un FALLA vale si Ignacio aceptó ese diseño, y lo dice la fila.
    const accepted = (line) => /\bFALLA\b/.test(line) && /aceptad[oa] por Ignacio/i.test(line);
    const unaccepted = rows.filter((line) => /\bFALLA\b/.test(line) && !accepted(line));
    const decided = rows.filter((line) => /\bPASA\b/.test(line) || accepted(line));
    if (rows.length === 0) {
      errors.push(`El change declara la superficie ui: su evidencia debe registrar ${label} (protocolo 08, #150${measured ? ' y #214, en una fila de la tabla del paso 5' : ''}).`);
    } else if (unaccepted.length > 0) {
      errors.push(`La evidencia registra ${label} con FALLA sin «aceptado por Ignacio» (protocolo 08, #154).`);
    } else if (decided.length === 0) {
      errors.push(`La evidencia registra ${label}, pero ninguna fila dice PASA ni «FALLA, aceptado por Ignacio» (protocolo 08, #154).`);
    } else if (measured && !decided.some(hasFiveMeasures)) {
      errors.push(`La evidencia registra ${label} sin sus 5 medidas: estilos, líneas, acciones, textos y títulos (protocolo 08, #214).`);
    }
  }
}

export function validateResidencyState({ root = process.cwd(), change: requestedChange } = {}) {
  const repositoryRoot = path.resolve(root);
  const errors = [];
  const change = discoverChange(repositoryRoot, requestedChange, errors);
  if (!change) {
    return { ok: false, change: null, errors };
  }

  const artifactPath = path.join(
    repositoryRoot,
    'openspec',
    'changes',
    change,
    'residency-state-review.json',
  );
  if (!fs.existsSync(artifactPath)) {
    errors.push(`Falta openspec/changes/${change}/residency-state-review.json.`);
    return { ok: false, change, errors };
  }

  let artifact;
  try {
    artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  } catch (error) {
    errors.push(`residency-state-review.json no contiene JSON válido: ${error.message}`);
    return { ok: false, change, errors };
  }

  if (!isObject(artifact)) {
    errors.push('El artefacto debe ser un objeto JSON.');
    return { ok: false, change, errors };
  }

  if (artifact.schemaVersion !== '1.0.0') {
    errors.push('schemaVersion debe ser 1.0.0.');
  }
  if (artifact.change !== change) {
    errors.push(`change debe ser ${change}.`);
  }
  if (!Number.isInteger(artifact.issue) || artifact.issue < 1) {
    errors.push('issue debe ser un entero positivo.');
  }
  if (typeof artifact.reviewedOn !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(artifact.reviewedOn)) {
    errors.push('reviewedOn debe usar YYYY-MM-DD.');
  }

  const evidencePath = resolveConfined(repositoryRoot, artifact.evidenceRef, 'evidenceRef', errors);
  if (evidencePath && !fs.existsSync(evidencePath.split('#')[0])) {
    errors.push(`No existe la evidencia declarada: ${artifact.evidenceRef}`);
  }

  if (!Array.isArray(artifact.reviews)) {
    errors.push('reviews debe ser un arreglo.');
    return { ok: false, change, errors };
  }

  const byGuide = new Map();
  for (const [index, review] of artifact.reviews.entries()) {
    const prefix = `reviews[${index}]`;
    if (!isObject(review)) {
      errors.push(`${prefix} debe ser un objeto.`);
      continue;
    }

    if (typeof review.guide !== 'string') {
      errors.push(`${prefix}.guide debe ser una ruta.`);
      continue;
    }
    if (byGuide.has(review.guide)) {
      errors.push(`La guía está duplicada en reviews: ${review.guide}`);
    } else {
      byGuide.set(review.guide, review);
    }

    if (!ALLOWED_STATUSES.has(review.status)) {
      errors.push(`${prefix}.status no es válido: ${review.status ?? 'ausente'}`);
    }
    if (typeof review.rationale !== 'string' || review.rationale.trim() === '') {
      errors.push(`${prefix}.rationale debe explicar la revisión.`);
    }
    if (!Array.isArray(review.canonicalSources) || review.canonicalSources.length === 0) {
      errors.push(`${prefix}.canonicalSources debe incluir al menos una fuente.`);
    } else {
      const uniqueSources = new Set();
      const canonicalPaths = [];
      for (const source of review.canonicalSources) {
        if (uniqueSources.has(source)) {
          errors.push(`${prefix}.canonicalSources contiene una ruta duplicada: ${source}`);
          continue;
        }
        uniqueSources.add(source);
        const sourcePath = resolveConfined(repositoryRoot, source, `${prefix}.canonicalSources`, errors);
        if (sourcePath && !fs.existsSync(sourcePath)) {
          errors.push(`No existe la fuente canónica declarada: ${source}`);
        } else if (sourcePath) {
          canonicalPaths.push({ source, sourcePath });
        }
      }

      const guidePath = resolveConfined(repositoryRoot, review.guide, `${prefix}.guide`, errors);
      if (guidePath && fs.existsSync(guidePath)) {
        const links = linkedLocalFiles(repositoryRoot, guidePath, errors);
        for (const { source, sourcePath } of canonicalPaths) {
          if (!links.has(normalizedPath(sourcePath))) {
            errors.push(`La guía ${review.guide} no enlaza su fuente canónica: ${source}`);
          }
        }
      }
    }
  }

  for (const guide of REQUIRED_GUIDES) {
    if (!byGuide.has(guide)) {
      errors.push(`Falta revisar la guía requerida: ${guide}`);
    }
    const guidePath = resolveConfined(repositoryRoot, guide, 'guide', errors);
    if (guidePath && !fs.existsSync(guidePath)) {
      errors.push(`No existe la guía requerida: ${guide}`);
    }
  }

  for (const guide of byGuide.keys()) {
    if (!REQUIRED_GUIDES.includes(guide)) {
      errors.push(`reviews contiene una guía no reconocida: ${guide}`);
    }
  }

  if (artifact.reviews.length !== REQUIRED_GUIDES.length) {
    errors.push(`reviews debe contener exactamente ${REQUIRED_GUIDES.length} entradas.`);
  }

  const surfaces = validateDeclaredSurfaces(repositoryRoot, change, errors);
  const evidenceFile = evidencePath ? evidencePath.split('#')[0] : null;
  validateDesignAudit(surfaces, evidenceFile && fs.existsSync(evidenceFile) ? fs.readFileSync(evidenceFile, 'utf8') : '', errors,
    { vara: requiresVara(changeCreatedOn(repositoryRoot, change)) });

  const rootReadme = path.join(repositoryRoot, 'README.md');
  const residenceReadme = path.join(repositoryRoot, 'docs', 'residencia', 'README.md');
  if (!fs.existsSync(rootReadme)) {
    errors.push('Falta README.md en la raíz del repositorio.');
  }
  if (!fs.existsSync(residenceReadme)) {
    errors.push('Falta docs/residencia/README.md.');
  }
  if (fs.existsSync(rootReadme) && fs.existsSync(residenceReadme)) {
    const rootLinks = linkedLocalFiles(repositoryRoot, rootReadme, errors);
    if (!rootLinks.has(normalizedPath(residenceReadme))) {
      errors.push('README.md no enlaza docs/residencia/README.md.');
    }

    const residenceLinks = linkedLocalFiles(repositoryRoot, residenceReadme, errors);
    for (const guide of REQUIRED_GUIDES) {
      const guidePath = path.join(repositoryRoot, ...guide.split('/'));
      if (!residenceLinks.has(normalizedPath(guidePath))) {
        errors.push(`docs/residencia/README.md no enlaza la guía requerida: ${guide}`);
      }
    }
  }

  return { ok: errors.length === 0, change, errors };
}

function runGit(root, args) {
  return spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true });
}

export function validatePrivateSources({
  root = process.cwd(),
  directories = PRIVATE_SOURCE_DIRS,
  git = runGit,
} = {}) {
  const repositoryRoot = path.resolve(root);
  const errors = [];

  const probe = git(repositoryRoot, ['rev-parse', '--is-inside-work-tree']);
  if (probe.error || probe.status !== 0 || probe.stdout.trim() !== 'true') {
    errors.push('No se pudieron verificar las carpetas privadas: la raíz no es un repositorio Git accesible.');
    return { ok: false, errors };
  }

  for (const directory of directories) {
    const ignored = git(repositoryRoot, ['check-ignore', '--quiet', '--no-index', '--', `${directory}/${PRIVACY_SENTINEL}`]);
    if (ignored.status === 1) {
      errors.push(`La carpeta privada no está ignorada por Git: ${directory}/`);
    } else if (ignored.status !== 0) {
      errors.push(`No se pudo verificar el ignorado de ${directory}/: ${ignored.stderr?.trim() || 'error de git'}`);
    }

    const tracked = git(repositoryRoot, ['ls-files', '-z', '--', `:(icase)${directory}`]);
    if (tracked.status !== 0) {
      errors.push(`No se pudieron listar los archivos rastreados de ${directory}/.`);
      continue;
    }
    const files = tracked.stdout.split('\0').filter(Boolean);
    if (files.length > 0) {
      const sample = files.slice(0, 5).join(', ');
      errors.push(`Hay ${files.length} archivo(s) privado(s) rastreado(s) en ${directory}/: ${sample}${files.length > 5 ? ', …' : ''}`);
    }
  }

  return { ok: errors.length === 0, errors };
}

function parseChangeArgument(argv) {
  const index = argv.indexOf('--change');
  return index === -1 ? undefined : argv[index + 1];
}

const isMain = process.argv[1]
  && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const result = validateResidencyState({ change: parseChangeArgument(process.argv.slice(2)) });
  if (result.ok) {
    console.log(`PASS residency-state-review: ${result.change}`);
  } else {
    console.error(`FAIL residency-state-review: ${result.change ?? 'sin change'}`);
    for (const error of result.errors) {
      console.error(`- ${error}`);
    }
    process.exitCode = 1;
  }

  const privacy = validatePrivateSources();
  if (privacy.ok) {
    console.log(`PASS private-sources: ${PRIVATE_SOURCE_DIRS.length} carpetas privadas ignoradas y sin archivos rastreados`);
  } else {
    console.error('FAIL private-sources');
    for (const error of privacy.errors) {
      console.error(`- ${error}`);
    }
    process.exitCode = 1;
  }
}
