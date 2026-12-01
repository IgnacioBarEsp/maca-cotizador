import { describe, expect, it } from 'vitest';
import type { PushRequest } from '../../shared/src/protocol/types';
import { simulate } from './simulator';

const SEEDS = Number(process.env.SIMULATOR_SEEDS ?? '12');
const STEPS = Number(process.env.SIMULATOR_STEPS ?? '150');
const totals: Record<string, number> = {};

describe('simulador de convergencia', () => {
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    it(`semilla ${seed}: converge sin violar invariantes con fallas de red`, async () => {
      const result = await simulate({ seed, clients: 3, steps: STEPS, faultRate: 0.15 });
      for (const [key, value] of Object.entries(result.stats)) totals[key] = (totals[key] ?? 0) + value;
      // The seed in the message is enough to replay the run.
      expect(result.violations, `semilla ${seed} · ${JSON.stringify(result.stats)}`).toEqual([]);
    });
  }

  it('las semillas ejercitan conflictos, borrados, fusiones, fallas de red y folios repetidos', () => {
    // Guards against a simulator that silently stops exercising the hard cases.
    for (const key of ['conflicts', 'pricingConflicts', 'gone', 'clientMerge', 'sync_offline', 'folioCounterReset', 'paymentReverse']) {
      expect(totals[key] ?? 0, `${key} · ${JSON.stringify(totals)}`).toBeGreaterThan(0);
    }
  });

  it('detecta un cliente defectuoso que duplica pagos con ids nuevos (caso negativo)', async () => {
    let duplicated = false;
    // Negative control: a client bug that re-sends payments once with fresh ids. Reversals are left
    // out because the server already rejects a second reversal of the same payment.
    const echo = (request: PushRequest): PushRequest | null => {
      const appends = request.ops.filter((op) => op.kind === 'append' && !op.fields.reverses);
      if (appends.length === 0 || duplicated) return null;
      duplicated = true;
      return { ...request, ops: appends.map((op) => ({ ...op, opId: crypto.randomUUID(), entityId: `dup-${crypto.randomUUID()}` })) };
    };
    let violations: string[] = [];
    for (let seed = 101; seed <= 110 && !duplicated; seed += 1) {
      violations = (await simulate({ seed, clients: 2, steps: 120, faultRate: 0, echo })).violations;
    }
    expect(duplicated).toBe(true);
    expect(violations.some((violation) => violation.startsWith('pago duplicado'))).toBe(true);
  });
});
