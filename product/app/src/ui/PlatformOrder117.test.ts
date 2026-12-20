import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFlowContract, discoverScreens, type FlowRegistry } from '../flows/contract';
import { FLOWS } from '../flows/registry';

const FILE = 'src/ui/PlatformOrder117.web.tsx';
const source = readFileSync(join(process.cwd(), FILE), 'utf8');

describe('PlatformOrder117 · capa de contrato en Node', () => {
  it('descubre la pantalla en el dueño directo con el atributo literal sobre un div', () => {
    expect(discoverScreens([{ path: FILE, text: source }])).toEqual([
      { name: 'PlatformOrder117', file: FILE },
    ]);
  });

  it('coincide con el registro y con los pasos de flujo que la usan', () => {
    const entry = FLOWS.screens.PlatformOrder117;
    expect(entry).toBeDefined();
    if (!entry) return;
    expect(entry.file).toBe(FILE);

    const flows = FLOWS.flows
      .filter((flow) => flow.steps.some((step) => step.screen === 'PlatformOrder117'))
      .map((flow) => ({
        ...flow,
        steps: flow.steps.filter((step) => step.screen === 'PlatformOrder117'),
      }));
    expect(flows.length).toBeGreaterThan(0);

    const registry: FlowRegistry = {
      screens: { PlatformOrder117: entry },
      flows,
      guarded: [],
    };
    const screens = discoverScreens([{ path: FILE, text: source }]);
    expect(checkFlowContract(registry, screens, [])).toEqual([]);
  });

  it('conserva el dialog modal y el div existente que envuelve la pantalla', () => {
    expect(source).toContain('export function PlatformOrder117(props: PlatformOrder117Props)');
    expect(source).toMatch(/<dialog\b/);
    expect(source).toMatch(/<section\b/);
    expect(source).toContain('<div className="wrap" data-workshop-screen="PlatformOrder117">');
    expect(source).not.toMatch(/<dialog\b[^>]*data-workshop-screen/);
  });
});
