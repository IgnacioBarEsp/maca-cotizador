// Contrato de flujo (#219). Funciones puras: leen el código como texto y comparan lo que encuentran con el registro.
// No importan pantallas ni cambian nada visible; la prueba las corre sobre src/ui y src/shell.

export type Tab = 'cotizar' | 'pedidos' | 'clientes' | 'catalogo' | 'ajustes';
/** Dónde ocurre una acción, según la regla 9 de 08: sobre el dato, en una hoja corta o en otra pantalla. */
export type Place = 'dato' | 'hoja' | 'pantalla';
/**
 * Cómo se vuelve atrás de una acción que borra o mueve dinero.
 * - confirmar: pide confirmarla en su lugar antes de hacerla.
 * - deshacer: la hace y ofrece «Deshacer».
 * - sin-guardar: cambia un borrador que no se guarda hasta otra acción.
 * - inverso: otra acción a la vista la revierte (− y +).
 * - pendiente: hoy no tiene vuelta atrás; lleva el issue que lo resuelve.
 */
export type Guard = 'confirmar' | 'deshacer' | 'sin-guardar' | 'inverso' | 'pendiente';

export interface ScreenEntry {
  file: string;
  name: string;
}

export interface FlowStep {
  screen: string;
  action: string;
  result: string;
  place: Place;
}

export interface Flow {
  id: string;
  name: string;
  tab: Tab | 'arranque';
  trigger: string;
  steps: FlowStep[];
  /** Toques del caso usual y del caso largo, contados en el recorrido automatizado o en el código. */
  taps: { usual: number; long: number | null; source: 'recorrido' | 'codigo' };
  remember: string;
  exit: string;
  endState: string;
}

export interface GuardedAction {
  label: string;
  file: string;
  kind: 'borra' | 'dinero';
  guard: Guard;
  how: string;
  issue?: number;
}

export interface FlowRegistry {
  screens: Record<string, ScreenEntry>;
  flows: Flow[];
  guarded: GuardedAction[];
}

export interface SourceFile {
  path: string;
  text: string;
}

export interface Found {
  name: string;
  file: string;
}

const COMPONENT = /^(?:export )?(?:default )?function ([A-Z]\w*)/gm;
const RENDERS_SCREEN = /<(Screen|BackBar)\b/;
const TAB_ROOT = /tab === '(\w+)' && <([A-Z]\w*)/g;

/**
 * Una pantalla es un componente que dibuja `<Screen>` o `<BackBar>`, o la raíz de una pestaña en el shell.
 * Los componentes se cortan en cada `function Nombre(` del nivel superior del archivo.
 */
export function discoverScreens(files: SourceFile[]): Found[] {
  const found = new Map<string, Found>();
  for (const { path, text } of files) {
    const hits = [...text.matchAll(COMPONENT)];
    hits.forEach((hit, index) => {
      const name = hit[1] ?? '';
      const end = hits[index + 1]?.index ?? text.length;
      if (RENDERS_SCREEN.test(text.slice(hit.index, end))) found.set(name, { name, file: path });
    });
  }
  const components = new Map<string, string>();
  for (const { path, text } of files) for (const hit of text.matchAll(COMPONENT)) components.set(hit[1] ?? '', path);
  for (const { text } of files) {
    for (const hit of text.matchAll(TAB_ROOT)) {
      const name = hit[2] ?? '';
      const file = components.get(name);
      if (file && !found.has(name)) found.set(name, { name, file });
    }
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const VERB = '(?:Borrar|Quitar|Eliminar|Anular|Descartar|Cancelar pedido|Cancelar cotización|Liquidar|Pagó todo|Guardar pago|Guardar venta|Confirmar pedido|Olvidé mi clave)';
const LITERALS = [
  new RegExp(`'(${VERB}[^'\\n]*)'`, 'g'),
  new RegExp(`"(${VERB}[^"\\n]*)"`, 'g'),
  new RegExp('`(' + VERB + '[^`]*)`', 'g'),
  new RegExp(`>\\s*(${VERB}[^<{\\n]*?)\\s*<`, 'g'),
];

/** Escribe una etiqueta con sus partes variables como «…», para que el registro la nombre una sola vez. */
export function normalizeLabel(raw: string): string {
  return raw.replace(/\$\{[^}]*(\{[^}]*\}[^}]*)*\}/g, '…').replace(/\s+$/, ' …').trim();
}

/** Quita los comentarios, para que un ejemplo escrito en uno no cuente como etiqueta. */
export function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

/** Las etiquetas que borran o mueven dinero, leídas de los textos del código. */
export function discoverGuardedLabels(files: SourceFile[]): Found[] {
  const found = new Map<string, Found>();
  for (const { path, text: raw } of files) {
    const text = stripComments(raw);
    for (const pattern of LITERALS) {
      for (const hit of text.matchAll(pattern)) {
        const name = normalizeLabel(hit[1] ?? '');
        found.set(`${path}|${name}`, { name, file: path });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.file.localeCompare(b.file) || a.name.localeCompare(b.name));
}

const GUARDS: Guard[] = ['confirmar', 'deshacer', 'sin-guardar', 'inverso', 'pendiente'];
const PLACES: Place[] = ['dato', 'hoja', 'pantalla'];

/** Devuelve los problemas del contrato; una lista vacía es un contrato cumplido. */
export function checkFlowContract(registry: FlowRegistry, screens: Found[], labels: Found[]): string[] {
  const problems: string[] = [];
  const declared = registry.screens;
  for (const screen of screens) {
    const entry = declared[screen.name];
    if (!entry) problems.push(`Pantalla sin registrar: ${screen.name} (${screen.file}).`);
    else if (entry.file !== screen.file) problems.push(`Pantalla en otro archivo: ${screen.name} está en ${screen.file}, no en ${entry.file}.`);
  }
  const existing = new Set(screens.map((screen) => screen.name));
  for (const name of Object.keys(declared)) {
    if (!existing.has(name)) problems.push(`Pantalla registrada que ya no existe: ${name}.`);
  }
  const ids = new Set<string>();
  const used = new Set<string>();
  for (const flow of registry.flows) {
    if (ids.has(flow.id)) problems.push(`Flujo repetido: ${flow.id}.`);
    ids.add(flow.id);
    if (flow.steps.length === 0) problems.push(`${flow.id} no tiene pasos.`);
    if (!Number.isInteger(flow.taps.usual) || flow.taps.usual < 1) problems.push(`${flow.id} no tiene su cuenta de toques.`);
    if (flow.taps.long !== null && flow.taps.long < flow.taps.usual) problems.push(`${flow.id}: el caso largo cuesta menos que el usual.`);
    for (const field of ['trigger', 'remember', 'exit', 'endState'] as const) {
      if (!flow[field].trim()) problems.push(`${flow.id} no dice ${field}.`);
    }
    flow.steps.forEach((step, index) => {
      if (!declared[step.screen]) problems.push(`Paso roto: ${flow.id} paso ${index + 1} apunta a ${step.screen}, que no está registrada.`);
      else if (!existing.has(step.screen)) problems.push(`Paso roto: ${flow.id} paso ${index + 1} apunta a ${step.screen}, que ya no existe.`);
      if (!PLACES.includes(step.place)) problems.push(`${flow.id} paso ${index + 1}: lugar desconocido ${step.place}.`);
      if (!step.action.trim() || !step.result.trim()) problems.push(`${flow.id} paso ${index + 1}: falta la acción o el resultado.`);
      used.add(step.screen);
    });
  }
  for (const name of Object.keys(declared)) {
    if (!used.has(name)) problems.push(`Pantalla huérfana: ${name} no pertenece a ningún flujo.`);
  }
  const key = (label: string, file: string) => `${file}|${label}`;
  const guarded = new Map(registry.guarded.map((action) => [key(action.label, action.file), action]));
  for (const label of labels) {
    if (!guarded.has(key(label.name, label.file))) problems.push(`Acción sin declarar: «${label.name}» en ${label.file} no dice su «Deshacer» o su confirmación.`);
  }
  const live = new Set(labels.map((label) => key(label.name, label.file)));
  for (const action of registry.guarded) {
    if (!live.has(key(action.label, action.file))) problems.push(`Acción declarada que ya no existe: «${action.label}» en ${action.file}.`);
    if (!GUARDS.includes(action.guard)) problems.push(`«${action.label}»: vuelta atrás desconocida ${action.guard}.`);
    if (action.guard === 'pendiente' && !action.issue) problems.push(`«${action.label}» no tiene vuelta atrás y no nombra el issue que la resuelve.`);
    if (!action.how.trim()) problems.push(`«${action.label}» no dice cómo se vuelve atrás.`);
  }
  return problems;
}
