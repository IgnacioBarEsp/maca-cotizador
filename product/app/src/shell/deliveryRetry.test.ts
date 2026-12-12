import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deliveryRetryDue, syncChangedView } from './syncRefresh';

const session = readFileSync(join(__dirname, 'useSession.ts'), 'utf8');
const quietPass = { report: { state: 'synced', pushed: 0, pulled: 0, conflicts: 0, failed: 0, gone: 0, pending: 0, epochChanged: false } as never, ordersBefore: true, ordersAfter: true, photos: null };

describe('reintento de turnos y zonas que quedó pendiente (re-revisión 4 de #95, Q1; nit 1 de la re-revisión de Q1)', () => {
  it('un conflicto nuevo reaplica sin preguntar por pendientes', async () => {
    let asked = false;
    expect(await deliveryRetryDue(2, async () => { asked = true; return true; })).toEqual({ due: true, fromEarlierPass: false });
    expect(asked).toBe(false);
  });

  it('sin conflicto nuevo, reaplica cuando una pasada anterior dejó un reintento, y eso cuenta como cambio (m-2)', async () => {
    const retry = await deliveryRetryDue(0, async () => true);
    expect(retry).toEqual({ due: true, fromEarlierPass: true });
    const shown = quietPass.report;
    expect(syncChangedView({ ...quietPass, shown, retriedDelivery: retry.fromEarlierPass })).toBe(true);
    expect(syncChangedView({ ...quietPass, shown, retriedDelivery: false })).toBe(false);
  });

  it('sin conflicto ni pendiente no reaplica; si la tienda falla, espera a la siguiente pasada', async () => {
    expect(await deliveryRetryDue(0, async () => false)).toEqual({ due: false, fromEarlierPass: false });
    expect(await deliveryRetryDue(0, async () => { throw new Error('tienda'); })).toEqual({ due: false, fromEarlierPass: false });
  });

  it('la sincronización usa esa decisión y la pasa a la vista', () => {
    expect(session).toContain('deliveryRetryDue(result.conflicts, () => hasDeliveryRetries(current.store))');
    expect(session).toContain('rebaseDeliveryConflicts(current, localDate(new Date()))');
    expect(session).toContain('ordersBefore, ordersAfter, photos, retriedDelivery })');
    // Cómo se usa (m-1 de la revisión de estas pruebas): reaplicar según la decisión, no solo con un conflicto nuevo, y
    // pasar a la vista si el reintento venía de una pasada anterior.
    expect(session).toMatch(/if \(retry\.due\) \{\s*const rebase = await rebaseDeliveryConflicts\(current, localDate\(new Date\(\)\)\)/);
    expect(session).toContain('const retriedDelivery = retry.fromEarlierPass;');
  });
});
