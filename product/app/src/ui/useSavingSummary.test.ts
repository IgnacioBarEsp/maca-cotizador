import { describe, expect, it, vi } from 'vitest';
import type { Operation } from '../../../shared/src/protocol/types';
import type { SyncReport } from '../../../shared/src/protocol/engine';
import type { FailedOp } from '../../../shared/src/protocol/store';
import type { RecoveredEntry } from '../sync/recovered';

// The summary reads Platform only to ask the browser about its network; this is the phone.
vi.mock('react-native', () => ({ Platform: { OS: 'android' } }));
const { savingInput, savingSummaryOf } = await import('./useSavingSummary');

const op: Operation = { opId: 'op-1', deviceId: 'equipo', entity: 'quote', entityId: 'cotizacion', kind: 'update', fields: {}, protocolVersion: 1 };
const rejected: FailedOp = { localSeq: 1, op, reason: 'bad_fields:title:texto', record: null };
const copy = (id: string, hidden?: boolean): RecoveredEntry => ({ entity: 'order', id, label: `Pedido ${id}`, ...(hidden && { hidden }) });
const synced: SyncReport = { state: 'synced', pushed: 1, conflicts: 0, gone: 0, failed: 1, pulled: 0, pending: 0, epochChanged: false };

// Review 15 of #402: the count comes from the session's own rows, not from a number injected into the words.
const api = {
  session: { linkedCode: 'A1' }, report: synced, pending: 0, failed: [rejected], conflicts: [],
  recovered: [copy('D1-0007'), copy('D1-0008'), copy('D1-0009', true)],
} as unknown as Parameters<typeof savingInput>[0];

describe('#402, revisión 5 y 15: «Guardado y avisos» cuenta las filas reales tras una sincronización exitosa', () => {
  it('un rechazo y dos copias visibles (la oculta no cuenta) son 3 por resolver, sin decir que todo está en la cuenta', () => {
    expect(savingInput(api)).toMatchObject({ linked: true, state: 'synced', pending: 0, notices: 1, recovered: 2 });
    const summary = savingSummaryOf(api, '2026-12-14T16:42:00Z', () => '10:42');
    expect(summary).toEqual({
      label: '3 por resolver', tone: 'warn', needsAction: true,
      detail: 'Revisa abajo lo que falta resolver. Estado: tu cuenta respondió, pero lo de abajo sigue solo en este teléfono.',
    });
    expect(summary.detail).not.toMatch(/al día|nada pendiente|guardado en tu cuenta/);
  });

  it('sin rechazos ni copias, la misma sincronización sí dice «Guardado» y que todo está en la cuenta', () => {
    const clean = { ...api, failed: [], recovered: [copy('D1-0009', true)] };
    expect(savingSummaryOf(clean, '2026-12-14T16:42:00Z', () => '10:42')).toEqual({
      label: 'Guardado · 10:42', tone: 'ok', needsAction: false,
      detail: 'No hay nada pendiente. Estado: todo está guardado en tu cuenta y al día.',
    });
  });

  it('en el teléfono, una cuenta vinculada sin informe todavía no dice «Guardado»', () => {
    expect(savingSummaryOf({ ...api, report: null, failed: [], recovered: [] }, '2026-12-14T16:42:00Z', () => '10:42'))
      .toMatchObject({ label: 'Comprobando…', tone: 'calm' });
  });
});
