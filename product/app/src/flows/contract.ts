// Contrato de flujo (#219). Funciones puras: leen el código con el parser de TypeScript y comparan lo que encuentran
// con el registro. No importan pantallas ni cambian nada visible; la prueba las corre sobre src/ui y src/shell.
import ts from 'typescript';

export type Tab = 'hoy' | 'pedidos' | 'clientas' | 'catalogo' | 'ajustes';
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
  kind: 'borra' | 'dinero' | 'navega';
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

function parse({ path, text }: SourceFile): ts.SourceFile {
  const kind = path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, kind);
}

function unwrap(node: ts.Expression): ts.Expression {
  return ts.isParenthesizedExpression(node) ? unwrap(node.expression) : node;
}

/** Un valor que es un componente: una función flecha, una expresión `function` o una de ellas envuelta en `memo(…)` o `forwardRef(…)`. */
function isComponentValue(node: ts.Expression): boolean {
  const value = unwrap(node);
  if (ts.isArrowFunction(value) || ts.isFunctionExpression(value)) return true;
  return ts.isCallExpression(value) && value.arguments.some((argument) => isComponentValue(argument));
}

/** Los componentes del nivel superior de un archivo: `function Nombre`, `const Nombre = () =>` y sus variantes exportadas. */
function components(source: ts.SourceFile): { name: string; node: ts.Node }[] {
  const found: { name: string; node: ts.Node }[] = [];
  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name && /^[A-Z]/.test(statement.name.text)) {
      found.push({ name: statement.name.text, node: statement });
    } else if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        const { name, initializer } = declaration;
        if (ts.isIdentifier(name) && /^[A-Z]/.test(name.text) && initializer && isComponentValue(initializer)) {
          found.push({ name: name.text, node: initializer });
        }
      }
    }
  }
  return found;
}

function visit(node: ts.Node, each: (node: ts.Node) => void): void {
  each(node);
  ts.forEachChild(node, (child) => visit(child, each));
}

function contains(node: ts.Node, test: (node: ts.Node) => boolean): boolean {
  let hit = false;
  visit(node, (child) => {
    if (!hit && test(child)) hit = true;
  });
  return hit;
}

function jsxTag(node: ts.Node): string | null {
  if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) return node.tagName.getText();
  if (ts.isJsxElement(node)) return node.openingElement.tagName.getText();
  return null;
}

// Una pantalla es la que dibuja la vuelta «‹ …»: la del kit (Screen, BackBar) o la del sistema base (TopBar, la del
// editor y la de la tarjeta de cotización) y SettingsPage, la hoja de papel de Ajustes. Door es la de antes de entrar:
// bienvenida, cuenta, clave y candado.
const SCREEN_TAGS = new Set(['Screen', 'BackBar', 'TopBar', 'EditorTopBar', 'CardTopBar', 'SettingsPage', 'Door']);

/** La raíz de una pestaña: `function OrdersTab() { … return <OrdersScreen … />; }` en src/nav. */
function tabRoot(node: ts.Node): string | null {
  if (!ts.isFunctionDeclaration(node) || !/Tab$/.test(node.name?.text ?? '')) return null;
  const last = node.body?.statements.at(-1);
  return last && ts.isReturnStatement(last) && last.expression ? jsxTag(unwrap(last.expression)) : null;
}

function webWorkshopScreen(node: ts.Node, name: string): boolean {
  return contains(node, (child) => {
    const opening = ts.isJsxElement(child)
      ? child.openingElement
      : ts.isJsxSelfClosingElement(child)
        ? child
        : null;
    if (!opening) return false;
    const tag = opening.tagName.getText();
    if (tag !== 'main' && tag !== 'div') return false;
    return opening.attributes.properties.some((attribute) =>
      ts.isJsxAttribute(attribute) &&
      attribute.name.getText() === 'data-workshop-screen' &&
      attribute.initializer !== undefined &&
      ts.isStringLiteral(attribute.initializer) &&
      attribute.initializer.text === name,
    );
  });
}

export function discoverScreens(files: SourceFile[]): Found[] {
  const found = new Map<string, Found>();
  const owners = new Map<string, string>();
  const roots: string[] = [];
  for (const file of files) {
    const source = parse(file);
    for (const { name, node } of components(source)) {
      owners.set(name, file.path);
      // Las barras y la vitrina del sistema son piezas, no pantallas; la puerta también.
      if (SCREEN_TAGS.has(name) || file.path.includes('/ui/system/') || file.path.endsWith('/shell/Door.tsx')) continue;
      const web = file.path.endsWith('.web.tsx') && webWorkshopScreen(node, name);
      if (contains(node, (child) => SCREEN_TAGS.has(jsxTag(child) ?? '')) || web) {
        const previous = found.get(name);
        // La variante web es la pantalla del recorrido web cuando el mismo componente tiene variante nativa.
        if (!previous || (file.path.endsWith('.web.tsx') && !previous.file.endsWith('.web.tsx'))) {
          found.set(name, { name, file: file.path });
        }
      }
    }
    visit(source, (node) => {
      const root = tabRoot(node);
      if (root) roots.push(root);
    });
  }
  for (const name of roots) {
    const file = owners.get(name);
    if (file && !found.has(name)) found.set(name, { name, file });
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Los comienzos de etiqueta que borran o mueven dinero. Una etiqueta nueva con otro verbo se agrega aquí (design.md de #219). */
export const GUARDED_VERBS = [
  'Borrar', 'Quitar', 'Eliminar', 'Anular', 'Descartar', 'Restaurar', 'Retirar', 'Unir fichas', 'Salir sin guardar', 'Cancelar pedido',
  'Cancelar cotización', 'Liquidar', 'Pagó todo', 'Guardar pago', 'Guardar venta', 'Registrar venta', 'Confirmar pedido', 'Apartar con', 'Apartar sin anticipo', 'Olvidé mi clave',
  'Deshacer la carga', 'Canjear', 'Mover a la papelera', 'Reactivar', 'Desactivar', 'Ocultar',
];
const STARTS = new RegExp(`^(?:${GUARDED_VERBS.join('|')})`);

/** Un texto de JSX con sus partes variables como «…»: `<Text>Quitar {name}</Text>` es «Quitar …». */
function jsxLabel(element: ts.JsxElement): string | null {
  if (!element.children.some((child) => ts.isJsxText(child) && child.text.trim())) return null;
  const text = element.children
    .map((child) => (ts.isJsxText(child) ? child.text : ts.isJsxExpression(child) && !child.expression ? '' : '…'))
    .join('');
  return text.replace(/\s+/g, ' ').trim();
}

/** Un literal con sus partes variables como «…»; un espacio final es una concatenación: `'Quitar ' + name` es «Quitar …». */
function literalLabel(node: ts.Node): string | null {
  let raw: string;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) raw = node.text;
  else if (ts.isTemplateExpression(node)) raw = node.head.text + node.templateSpans.map((span) => `…${span.literal.text}`).join('');
  else return null;
  return raw.replace(/\s+$/, ' …').trim();
}

/** Las etiquetas que borran o mueven dinero, leídas de los textos del código; los comentarios no cuentan. */
export function discoverGuardedLabels(files: SourceFile[]): Found[] {
  const found = new Map<string, Found>();
  for (const file of files) {
    visit(parse(file), (node) => {
      const name = ts.isJsxElement(node) ? jsxLabel(node) : literalLabel(node);
      if (name && STARTS.test(name)) found.set(`${file.path}|${name}`, { name, file: file.path });
    });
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
