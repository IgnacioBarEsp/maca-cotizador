// Decision A1 of #65: QA and production deploy src/isolated.ts. The daily backup (cron and Workflow) goes through that
// entry with the same workshop marker as fetch, and nothing starts without a valid WORKSHOP_ID.
import { env } from 'cloudflare:test';
import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { STATUS_KEY } from '../src/backup-format';
import type { BackupParams } from '../src/backup';
import isolated, { BackupWorkflow, hasWorkshopId, isolatedEnv, type IsolatedEnv } from '../src/isolated';

const WORKSHOP = 'lab-a';
const step = { do: async (_name: string, callback: () => Promise<unknown>) => callback() } as unknown as WorkflowStep;

/** A BACKUP_WORKFLOW stand-in that records the instances the cron asks for. */
function recordingWorkflow(): { binding: Workflow<BackupParams>; created: { id?: string; params?: BackupParams }[] } {
  const created: { id?: string; params?: BackupParams }[] = [];
  const binding = {
    create: async (options?: { id?: string; params?: BackupParams }) => {
      created.push({ id: options?.id, params: options?.params });
      return {} as WorkflowInstance;
    },
  } as unknown as Workflow<BackupParams>;
  return { binding, created };
}

function controllerAt(iso: string): ScheduledController {
  return { scheduledTime: Date.parse(iso), cron: '0 9 * * *', noRetry: () => {} } as ScheduledController;
}

function eventFor(id: string): WorkflowEvent<BackupParams> {
  return { payload: { id }, timestamp: new Date(), instanceId: `respaldo-${id}` } as WorkflowEvent<BackupParams>;
}

/**
 * workerd only lets the runtime construct a WorkflowEntrypoint, so the test calls the isolated run() on a stand-in
 * `this` that carries the raw env, as the runtime instance would. run() replaces that env with the marked one.
 */
function runIsolatedWorkflow(raw: IsolatedEnv, id: string): { target: { env: IsolatedEnv }; result: Promise<string> } {
  const target = { env: raw };
  return { target, result: BackupWorkflow.prototype.run.call(target as unknown as BackupWorkflow, eventFor(id), step) };
}

describe('entrada aislada: respaldo diario', () => {
  it('marca el env con WORKSHOP_ID igual que fetch', () => {
    const marked = isolatedEnv({ ...env, WORKSHOP_ID: WORKSHOP });
    expect(marked.isolatedWorkshop).toEqual({ id: WORKSHOP });
    expect(hasWorkshopId({ ...env, WORKSHOP_ID: WORKSHOP })).toBe(true);
    for (const bad of [undefined, '', ' lab-a', 'Lab-A', '-lab', 'a'.repeat(65)]) {
      expect(hasWorkshopId({ ...env, WORKSHOP_ID: bad }), String(bad)).toBe(false);
    }
  });

  it('el cron de la entrada aislada arranca la instancia del día', async () => {
    const { binding, created } = recordingWorkflow();
    await isolated.scheduled(controllerAt('2026-12-20T09:00:00.000Z'), { ...env, BACKUP_WORKFLOW: binding, WORKSHOP_ID: WORKSHOP });
    expect(created).toEqual([{ id: 'respaldo-2026-12-20', params: { id: '2026-12-20' } }]);
  });

  it('sin WORKSHOP_ID, o con uno inválido, el cron falla y no arranca nada', async () => {
    for (const bad of [undefined, '', 'Taller Mal']) {
      const { binding, created } = recordingWorkflow();
      await expect(
        isolated.scheduled(controllerAt('2026-12-21T09:00:00.000Z'), { ...env, BACKUP_WORKFLOW: binding, WORKSHOP_ID: bad }),
      ).rejects.toThrow('respaldo_sin_taller');
      expect(created).toEqual([]);
    }
  });

  it('el Workflow de la entrada aislada copia con el env marcado', async () => {
    const { target, result } = runIsolatedWorkflow({ ...env, WORKSHOP_ID: WORKSHOP }, '2026-12-22');
    expect(await result).toBe('ok');
    expect(target.env.isolatedWorkshop).toEqual({ id: WORKSHOP });
    const status = JSON.parse((await env.KV.get(STATUS_KEY)) ?? '{}') as { estado?: string; id?: string };
    expect(status).toMatchObject({ estado: 'ok', id: '2026-12-22' });
  });

  it('sin WORKSHOP_ID el Workflow falla antes de leer o escribir nada', async () => {
    const before = await env.KV.get(STATUS_KEY);
    const { target, result } = runIsolatedWorkflow({ ...env, WORKSHOP_ID: undefined }, '2026-12-23');
    await expect(result).rejects.toThrow('respaldo_sin_taller');
    expect(target.env.isolatedWorkshop).toBeUndefined();
    expect(await env.KV.get(STATUS_KEY)).toBe(before);
  });
});
