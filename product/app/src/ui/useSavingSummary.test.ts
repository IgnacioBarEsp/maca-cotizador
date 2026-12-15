import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Operation } from '../../../shared/src/protocol/types';
import type { SyncReport } from '../../../shared/src/protocol/engine';
import type { FailedOp } from '../../../shared/src/protocol/store';
import type { RecoveredEntry } from '../sync/recovered';

// The summary reads Platform only to ask the browser about its network; this is the phone.
// M6 switches it to the browser in its own tests.
const platform = vi.hoisted(() => ({ OS: 'android' }));
vi.mock('react-native', () => ({ Platform: platform }));
const { networkStatus, savingInput, savingSummaryOf } = await import('./useSavingSummary');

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
      // Review B: the rejected quote kept no copy to erase here (no `erasingFailed`), so only the two copies are only here.
      detail: 'Revisa abajo lo que falta resolver. Estado: tu cuenta respondió; 2 de los avisos de abajo siguen solo en este teléfono.',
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

describe('revisión B: la línea de «Guardado y avisos» dice qué sigue solo en este teléfono, caso por caso', () => {
  const kept: FailedOp = { localSeq: 2, op: { ...op, opId: 'op-2', entity: 'model', entityId: 'ramo-sol' }, reason: 'bad_fields:name:texto',
    record: { entity: 'model', id: 'ramo-sol', revision: 3, fields: { name: 'Ramo Sol' } } as unknown as FailedOp['record'] };
  const conflict = { opId: 'op-3', op: { ...op, opId: 'op-3', entity: 'client', entityId: 'ficha' },
    current: { entity: 'client', id: 'ficha', revision: 2, fields: { name: 'Ana' } } };

  it('un rechazo que conservó lo guardado y un conflicto no se describen como «solo en este teléfono»', () => {
    const both = { ...api, failed: [kept], conflicts: [conflict], recovered: [], erasingFailed: new Map() } as unknown as Parameters<typeof savingInput>[0];
    const summary = savingSummaryOf(both, null, () => '');
    expect(summary.label).toBe('2 por resolver');
    expect(summary.detail).toBe('Revisa abajo lo que falta resolver. Estado: tu cuenta respondió; abajo dice qué pasó con cada cambio.');
    expect(summary.detail).not.toMatch(/solo en este teléfono/);
  });

  it('cuenta solo lo que nunca llegó a la cuenta: la copia recuperada y la creación rechazada que se borraría', () => {
    const mixed = { ...api, failed: [rejected, kept], conflicts: [conflict], recovered: [copy('D1-0007')],
      erasingFailed: new Map([['op-1', { title: 'Boda' }]]) } as unknown as Parameters<typeof savingInput>[0];
    expect(savingInput(mixed)).toMatchObject({ notices: 3, recovered: 1, onlyHere: 2 });
    expect(savingSummaryOf(mixed, null, () => '').detail)
      .toBe('Revisa abajo lo que falta resolver. Estado: tu cuenta respondió; 2 de los avisos de abajo siguen solo en este teléfono.');
  });
});

describe('M6: la vista sigue a la red del navegador sin esperar otra sincronización', () => {
  afterEach(() => {
    platform.OS = 'android';
    vi.unstubAllGlobals();
  });

  it('al perder la red con un cambio en cola cambia a «Sin conexión · 1 solo aquí» y al volver a «Por guardar»', () => {
    platform.OS = 'web';
    const browser = new EventTarget();
    const net = { onLine: true };
    vi.stubGlobal('window', browser);
    vi.stubGlobal('navigator', net);
    const waiting = { ...api, pending: 1, failed: [], recovered: [], erasingFailed: new Map() } as unknown as Parameters<typeof savingInput>[0];
    const changed = vi.fn();
    const stop = networkStatus.subscribe(changed);
    expect(savingSummaryOf(waiting, null, () => '').label).toBe('Por guardar · 1 solo aquí');

    net.onLine = false;
    browser.dispatchEvent(new Event('offline'));
    expect(changed).toHaveBeenCalledTimes(1);
    expect(networkStatus.getSnapshot()).toBe(false);
    expect(savingSummaryOf(waiting, null, () => '').label).toBe('Sin conexión · 1 solo aquí');

    net.onLine = true;
    browser.dispatchEvent(new Event('online'));
    expect(changed).toHaveBeenCalledTimes(2);
    expect(savingSummaryOf(waiting, null, () => '').label).toBe('Por guardar · 1 solo aquí');

    stop();
    browser.dispatchEvent(new Event('offline'));
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it('en el teléfono no hay eventos de red de ventana: suscribirse no falla y no dice nada de la red', () => {
    vi.stubGlobal('window', {});
    const stop = networkStatus.subscribe(() => {});
    expect(networkStatus.getSnapshot()).toBeUndefined();
    stop();
  });
});

describe('Hora: «Guardado · hh:mm» es la última lectura completa, que confirma todo lo enviado', () => {
  it('solo lleva hora cuando no queda nada en cola: con un cambio en cola no hay hora de un envío sin confirmar', () => {
    const clean = { ...api, failed: [], recovered: [], erasingFailed: new Map() } as unknown as Parameters<typeof savingInput>[0];
    expect(savingSummaryOf(clean, '2026-12-14T16:42:00Z', () => '10:42').label).toBe('Guardado · 10:42');
    expect(savingSummaryOf({ ...clean, pending: 1 }, '2026-12-14T16:42:00Z', () => '10:42').label).toBe('Por guardar · 1 solo aquí');
  });
});
