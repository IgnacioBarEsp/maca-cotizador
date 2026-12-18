import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFlowContract, discoverGuardedLabels, discoverScreens, type FlowRegistry, type SourceFile } from './contract';
import { FLOWS } from './registry';

const APP = join(__dirname, '..', '..');

/** Lee los .ts y .tsx de cada carpeta y de sus subcarpetas, sin pruebas ni declaraciones. */
function read(dirs: string[]): SourceFile[] {
  const files: SourceFile[] = [];
  for (const dir of dirs) {
    for (const name of readdirSync(join(APP, dir))) {
      const path = `${dir}/${name}`;
      if (statSync(join(APP, path)).isDirectory()) files.push(...read([path]));
      else if (/\.tsx?$/.test(name) && !/\.test\./.test(name) && !name.endsWith('.d.ts')) {
        files.push({ path, text: readFileSync(join(APP, path), 'utf8') });
      }
    }
  }
  return files;
}

const views = read(['src/ui', 'src/shell', 'src/nav']);
// src/sync: «Borrar …» de lo perdido al restaurar borra la única copia (revisión nube 262a, M1).
const labelSources = read(['src/ui', 'src/shell', 'src/quote', 'src/order', 'src/sync']);
const screens = discoverScreens(views);
const labels = discoverGuardedLabels(labelSources);

// Los casos negativos usan un registro pequeño y archivos escritos aquí, para no depender de las pantallas reales.
const HOME = "import { Screen } from './kit';\nexport function Home() {\n  return <Screen><Text>Inicio</Text></Screen>;\n}\n";
const DETAIL = "export const Detail = () => (\n  <BackBar label='Inicio' />\n);\nexport function Helper() {\n  return null;\n}\n";

function tiny(): FlowRegistry {
  return {
    screens: { Home: { file: 'src/ui/Home.tsx', name: 'Inicio' }, Detail: { file: 'src/ui/Detail.tsx', name: 'Detalle' } },
    flows: [{
      id: 'F-X', name: 'Ver un pedido', tab: 'pedidos', trigger: 'Toca un pedido',
      steps: [
        { screen: 'Home', action: 'Toca el pedido', result: 'Su detalle', place: 'dato' },
        { screen: 'Detail', action: '«Borrar ramo»', result: 'El ramo fuera', place: 'dato' },
      ],
      taps: { usual: 2, long: null, source: 'codigo' },
      remember: 'El pedido', exit: 'Atrás', endState: 'Nada cambia',
    }],
    guarded: [{ label: 'Borrar ramo', file: 'src/ui/Detail.tsx', kind: 'borra', guard: 'confirmar', how: 'Pide confirmarlo' }],
  };
}

const tinyFiles: SourceFile[] = [{ path: 'src/ui/Home.tsx', text: HOME }, { path: 'src/ui/Detail.tsx', text: `${DETAIL}const x = 'Borrar ramo';\n` }];
const tinyScreens = () => discoverScreens(tinyFiles);
const tinyLabels = () => discoverGuardedLabels(tinyFiles);

describe('flow contract (#219)', () => {
  it('discovers web workshop screens only by their own data-workshop-screen literal', () => {
    const web = (name: string, tag: string, attr: string): SourceFile => ({
      path: `src/web/${name}.web.tsx`,
      text: `export function ${name}() { return <${tag}${attr}><span /></${tag}>; }`,
    });
    const names = discoverScreens([
      web('WebMain', 'main', ' data-workshop-screen="WebMain"'),
      web('WebDiv', 'div', ' data-workshop-screen="WebDiv"'),
      web('NoAttr', 'main', ''),
      web('OtherName', 'main', ' data-workshop-screen="Otra"'),
    ]).map((screen) => screen.name);
    expect(names).toContain('WebMain');
    expect(names).toContain('WebDiv');
    expect(names).not.toContain('NoAttr');
    expect(names).not.toContain('OtherName');
  });

  it('finds the screens and the actions that delete or move money', () => {
    expect(screens.length).toBeGreaterThanOrEqual(20);
    expect(screens.map((screen) => screen.name)).toContain('OrderDetail');
    expect(labels.map((label) => label.name)).toContain('Anular pago');
  });

  it('has no orphan screen, no broken step and no undeclared action', () => {
    expect(checkFlowContract(FLOWS, screens, labels)).toEqual([]);
  });

  it('10-flujos.md counts the guarded actions as the registry declares them (second re-review of #95, m-N3)', () => {
    const doc = readFileSync(join(APP, '..', '..', 'docs', 'residencia', 'ux', '10-flujos.md'), 'utf8');
    const row = (name: string) => Number(new RegExp(`^\\| ${name} \\| (\\d+) \\|`, 'm').exec(doc)?.[1]);
    const count = (guard: string) => FLOWS.guarded.filter((entry) => entry.guard === guard).length;
    expect(Number(/El registro declara (\d+)\./.exec(doc)?.[1])).toBe(FLOWS.guarded.length);
    expect({
      confirmar: row('Confirmar en su lugar'), deshacer: row('«Deshacer»'), 'sin-guardar': row('Sin guardar hasta otra acción'),
      inverso: row('Inversa a la vista'),
    }).toEqual({ confirmar: count('confirmar'), deshacer: count('deshacer'), 'sin-guardar': count('sin-guardar'), inverso: count('inverso') });
  });

  it('every flow carries its tap count', () => {
    for (const flow of FLOWS.flows) expect(flow.taps.usual, flow.id).toBeGreaterThan(0);
  });

  it('a small registry that matches its code passes', () => {
    expect(tinyScreens().map((screen) => screen.name)).toEqual(['Detail', 'Home']);
    expect(checkFlowContract(tiny(), tinyScreens(), tinyLabels())).toEqual([]);
  });

  it('fails when a screen is added without a flow, also as an arrow function', () => {
    const newFile = { path: 'src/ui/NewScreen.tsx', text: 'export const NewScreen = () => <Screen />;\n' };
    const appended = { path: 'src/ui/Detail.tsx', text: `${DETAIL}export const Later = memo(function Later() {\n  return <Screen />;\n});\n` };
    const fromNewFile = checkFlowContract(tiny(), discoverScreens([...tinyFiles, newFile]), tinyLabels());
    expect(fromNewFile).toContain('Pantalla sin registrar: NewScreen (src/ui/NewScreen.tsx).');
    const fromExistingFile = checkFlowContract(tiny(), discoverScreens([tinyFiles[0] as SourceFile, appended]), tinyLabels());
    expect(fromExistingFile).toContain('Pantalla sin registrar: Later (src/ui/Detail.tsx).');
    expect(fromExistingFile.some((problem) => problem.includes('Helper'))).toBe(false);
    const registry = tiny();
    registry.screens.NewScreen = { file: 'src/ui/NewScreen.tsx', name: 'Nueva' };
    expect(checkFlowContract(registry, discoverScreens([...tinyFiles, newFile]), tinyLabels()))
      .toContain('Pantalla huérfana: NewScreen no pertenece a ningún flujo.');
  });

  it('fails when a step points to a screen that no longer exists', () => {
    const gone = checkFlowContract(tiny(), discoverScreens([tinyFiles[0] as SourceFile]), tinyLabels());
    expect(gone).toContain('Pantalla registrada que ya no existe: Detail.');
    expect(gone).toContain('Paso roto: F-X paso 2 apunta a Detail, que ya no existe.');
    const registry = tiny();
    const first = registry.flows[0]?.steps[0];
    if (!first) throw new Error('El registro pequeño no tiene pasos.');
    first.screen = 'PantallaQueNoExiste';
    expect(checkFlowContract(registry, tinyScreens(), tinyLabels())).toContain('Paso roto: F-X paso 1 apunta a PantallaQueNoExiste, que no está registrada.');
  });
  it('keeps «Olvidé mi clave» as the only guarded navega action while Root still guards deletion', () => {
    expect(FLOWS.guarded.filter((entry) => entry.kind === 'navega').map(({ label, file, guard }) => ({ label, file, guard }))).toEqual([{ label: 'Olvidé mi clave', file: 'src/ui/EntryForm117.tsx', guard: 'sin-guardar' }]);
    expect(FLOWS.guarded).toContainEqual(expect.objectContaining({ file: 'src/shell/Root.tsx', label: 'Olvidé mi clave', kind: 'borra', guard: 'confirmar' }));
  });
  it('fails when an action that deletes or moves money declares no way back', () => {
    const added = [...tinyLabels(), { name: 'Borrar todo', file: 'src/ui/Detail.tsx' }];
    expect(checkFlowContract(tiny(), tinyScreens(), added))
      .toContain('Acción sin declarar: «Borrar todo» en src/ui/Detail.tsx no dice su «Deshacer» o su confirmación.');
    const registry = tiny();
    registry.guarded = [{ label: 'Borrar ramo', file: 'src/ui/Detail.tsx', kind: 'borra', guard: 'pendiente', how: 'Borra sin confirmar' }];
    expect(checkFlowContract(registry, tinyScreens(), tinyLabels())).toContain('«Borrar ramo» no tiene vuelta atrás y no nombra el issue que la resuelve.');
  });

  it('reads labels from the code, not from comments', () => {
    const text = [
      '// "Borrar todo"',
      '/* "Anular pago" */',
      "const accept = 'image/*';",
      "const keep = 'Borrar // y seguir';",
      'const a = `Quitar ${n} de ${fmt({ a: 1 })}`;',
      "const b = 'Quitar ' + name;",
      '<Text>Borrar este ramo</Text>;',
      '<Text>Quitar {name}</Text>;',
    ].join('\n');
    expect(discoverGuardedLabels([{ path: 'x.tsx', text }]).map((label) => label.name))
      .toEqual(['Borrar // y seguir', 'Borrar este ramo', 'Quitar …', 'Quitar … de …']);
  });
});
