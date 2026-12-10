import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFlowContract, discoverGuardedLabels, discoverScreens, type FlowRegistry, type SourceFile } from './contract';
import { FLOWS } from './registry';

const APP = join(__dirname, '..', '..');

function read(dirs: string[]): SourceFile[] {
  const files: SourceFile[] = [];
  for (const dir of dirs) {
    for (const name of readdirSync(join(APP, dir))) {
      if (!/\.tsx?$/.test(name) || /\.test\./.test(name) || name.endsWith('.d.ts')) continue;
      files.push({ path: `${dir}/${name}`, text: readFileSync(join(APP, dir, name), 'utf8') });
    }
  }
  return files;
}

const views = read(['src/ui', 'src/shell']);
const labelSources = read(['src/ui', 'src/shell', 'src/quote', 'src/order']);
const screens = discoverScreens(views);
const labels = discoverGuardedLabels(labelSources);

function clone(): FlowRegistry {
  return JSON.parse(JSON.stringify(FLOWS)) as FlowRegistry;
}

describe('flow contract (#219)', () => {
  it('finds the screens and the actions that delete or move money', () => {
    expect(screens.length).toBeGreaterThanOrEqual(20);
    expect(screens.map((screen) => screen.name)).toContain('OrderDetail');
    expect(labels.map((label) => label.name)).toContain('Anular pago');
  });

  it('has no orphan screen, no broken step and no undeclared action', () => {
    expect(checkFlowContract(FLOWS, screens, labels)).toEqual([]);
  });

  it('every flow carries its tap count', () => {
    for (const flow of FLOWS.flows) expect(flow.taps.usual, flow.id).toBeGreaterThan(0);
  });

  it('fails when a screen is added without a flow', () => {
    const added = [...screens, { name: 'NewScreen', file: 'src/ui/NewScreen.tsx' }];
    expect(checkFlowContract(FLOWS, added, labels)).toContain('Pantalla sin registrar: NewScreen (src/ui/NewScreen.tsx).');
    const registry = clone();
    registry.screens.NewScreen = { file: 'src/ui/NewScreen.tsx', name: 'Nueva' };
    expect(checkFlowContract(registry, added, labels)).toContain('Pantalla huérfana: NewScreen no pertenece a ningún flujo.');
  });

  it('fails when a step points to a screen that no longer exists', () => {
    const gone = screens.filter((screen) => screen.name !== 'OrderReceiptScreen');
    const problems = checkFlowContract(FLOWS, gone, labels);
    expect(problems).toContain('Pantalla registrada que ya no existe: OrderReceiptScreen.');
    expect(problems.some((problem) => problem.startsWith('Paso roto: F-09'))).toBe(true);
    const registry = clone();
    const first = registry.flows[0]?.steps[0];
    if (!first) throw new Error('El registro no tiene pasos.');
    first.screen = 'PantallaQueNoExiste';
    expect(checkFlowContract(registry, screens, labels)).toContain('Paso roto: F-01 paso 1 apunta a PantallaQueNoExiste, que no está registrada.');
  });

  it('fails when an action that deletes or moves money declares no way back', () => {
    const added = [...labels, { name: 'Borrar todo', file: 'src/ui/OrderDetail.tsx' }];
    expect(checkFlowContract(FLOWS, screens, added))
      .toContain('Acción sin declarar: «Borrar todo» en src/ui/OrderDetail.tsx no dice su «Deshacer» o su confirmación.');
    const registry = clone();
    const pending = registry.guarded.find((action) => action.guard === 'pendiente');
    if (pending) delete pending.issue;
    expect(checkFlowContract(registry, screens, labels).some((problem) => problem.includes('no nombra el issue'))).toBe(true);
  });

  it('reads labels from the code, not from comments', () => {
    const found = discoverGuardedLabels([{ path: 'x.tsx', text: '// "Borrar todo"\n/* "Anular pago" */\nconst a = `Quitar ${n} de ${m}`;\n<Text>Borrar este ramo</Text>' }]);
    expect(found.map((label) => label.name)).toEqual(['Borrar este ramo', 'Quitar … de …']);
  });
});
