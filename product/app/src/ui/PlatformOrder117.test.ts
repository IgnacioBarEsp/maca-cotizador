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

  it('sigue el mismo opId por outbox/failed/conflicts y no abre hasta el ACK canónico', () => {
    const hook = readFileSync(join(process.cwd(), 'src/ui/usePlatformOrder117.ts'), 'utf8');
    expect(hook).toContain('platformOrderAckState117');
    expect(hook).toContain('listPending()');
    expect(hook).toContain('listFailed()');
    expect(hook).toContain('listConflicts()');
    expect(hook).toContain('result.order.pending === true');
    expect(hook).toContain("result.kind === 'rejected'");
    expect(hook).toContain("result.kind === 'existing'");
    expect(hook).toContain('PLATFORM_ORDER_PENDING_NOTICE_117');
  });

  it('distingue rechazo tardío, pendiente offline y ACK aplicado en la pantalla', () => {
    expect(source).toContain('data-testid="platform-pending"');
    expect(source).toContain('data-op-id={pending.opId}');
    expect(source).toContain('PLATFORM_ORDER_PENDING_NOTICE_117');
    expect(source).toContain('disabled={h.busy || pending !== null}');
  });

  it('separa el reset de identidad del refresco del puerto y recupera el pendiente por alcance', () => {
    const hook = readFileSync(join(process.cwd(), 'src/ui/usePlatformOrder117.ts'), 'utf8');
    expect(hook).toContain('identityRef');
    expect(hook).toContain('previousPortRef');
    expect(hook).toContain('readPlatformOrderPending117');
    expect(hook).toContain('}, [sessionScope]);');
    expect(hook).toContain('}, [port]);');
    expect(hook).not.toContain('}, [port, sessionScope]);');
    expect(hook).toContain('canCaptureOrders()');
  });

  it('mantiene visible el rechazo de reglas con borrador en captura y entrega', () => {
    expect(source).toContain('{h.rulesFailed ? (');
    expect(source.match(/No se pudieron cargar las reglas de compra\./g)?.length ?? 0).toBeGreaterThanOrEqual(3);
  });

  it('hidrata el borrador desde el registro pendiente/fallido/conflicto existente sin crear otro almacenamiento', () => {
    const hook = readFileSync(join(process.cwd(), 'src/ui/usePlatformOrder117.ts'), 'utf8');
    expect(hook).toContain('platformOrderDraftFromStore117');
    expect(hook).toContain('platformOrderDraftFromFields117');
    expect(hook).toContain('readDraftOrder');
    expect(hook).toContain('dirtyCaptureRef');
    expect(hook).not.toContain('localStorage');
    expect(hook.match(/maca\.platformOrder117:pending:/g)?.length ?? 0).toBe(1);
  });
});
