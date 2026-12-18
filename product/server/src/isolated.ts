// Isolated workshop entry (E-443, decision A1 of #65): QA and production deploy this entry with their own WORKSHOP_ID.
// fetch, the backup cron and the backup Workflow all see the same isolatedWorkshop marker, so the daily backup keeps
// running as it did with the historic entry (src/index.ts).
import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';
import { BackupWorkflow as HistoricBackupWorkflow, startDailyBackup, type BackupParams } from './backup';
import type { Env } from './env';
import worker from './index';

export type IsolatedEnv = Env & { WORKSHOP_ID?: string };

/** Same pattern that guardIsolatedWorkshop accepts (index.ts). */
const WORKSHOP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

/** The env every handler of this entry sees: the bindings plus the workshop marker taken from WORKSHOP_ID. */
export function isolatedEnv(env: IsolatedEnv): Env {
  return { ...env, isolatedWorkshop: { id: env.WORKSHOP_ID } };
}

/** True when WORKSHOP_ID has the shape of a workshop id. Without it the backup does not start. */
export function hasWorkshopId(env: IsolatedEnv): boolean {
  return typeof env.WORKSHOP_ID === 'string' && WORKSHOP_ID_PATTERN.test(env.WORKSHOP_ID);
}

/**
 * Backup Workflow of the isolated entry. Wrangler binds BACKUP_WORKFLOW by class name, so it keeps the name
 * BackupWorkflow and runs the same backup with the marked env.
 */
export class BackupWorkflow extends HistoricBackupWorkflow {
  override async run(event: WorkflowEvent<BackupParams>, step: WorkflowStep): Promise<string> {
    const raw = this.env as IsolatedEnv;
    // An instance that runs without WORKSHOP_ID fails visibly instead of copying with no workshop marker.
    if (!hasWorkshopId(raw)) throw new Error('respaldo_sin_taller');
    this.env = isolatedEnv(raw);
    return super.run(event, step);
  }
}

export default {
  async fetch(request: Request, env: IsolatedEnv): Promise<Response> {
    // Without a valid WORKSHOP_ID, guardIsolatedWorkshop answers server_error on every /api/v1 route.
    return worker.fetch(request, isolatedEnv(env));
  },

  async scheduled(controller: ScheduledController, env: IsolatedEnv): Promise<void> {
    // The cron fails (Cloudflare shows it, and the backup watcher sees no new backup) instead of starting a copy
    // with no workshop marker.
    if (!hasWorkshopId(env)) {
      console.error('respaldo_no_iniciado', 'sin_taller');
      throw new Error('respaldo_sin_taller');
    }
    await startDailyBackup(isolatedEnv(env), controller.scheduledTime);
  },
};
