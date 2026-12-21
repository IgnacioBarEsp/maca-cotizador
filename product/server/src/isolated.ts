// Isolated workshop entry (E-443, decision A1 of #65): QA and production deploy this entry with their own WORKSHOP_ID.
// fetch, the backup cron and the backup Workflow all see the same isolatedWorkshop marker, so the daily backup keeps
// running as it did with the historic entry (src/index.ts).
import type { WorkflowEvent, WorkflowStep } from 'cloudflare:workers';
import { BackupWorkflow as HistoricBackupWorkflow, startDailyBackup, type BackupParams } from './backup';
import {
  clientProfilesWrites117Enabled,
  isCanonicalIsoUtc,
  normalizeIsoUtc,
  orderExtensions117Enabled,
  presentationWriterHeld,
  workshopP7State,
  type Env,
} from './env';
import worker from './index';

export type IsolatedEnv = Env & {
  WORKSHOP_ID?: string;
  /** Cloudflare version metadata binding used by the deploy workflow (CF_VERSION_METADATA). */
  CF_VERSION_METADATA?: { id?: unknown; timestamp?: unknown };
  /** Public release metadata injected by the deploy workflow; only exposed on /api/v1/health. */
  RELEASE_SHA?: string;
};

/** Same pattern that guardIsolatedWorkshop accepts (index.ts). */
const WORKSHOP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
/** Full lowercase Git commit SHA injected as release metadata by the deploy workflow. */
const RELEASE_SHA_PATTERN = /^[0-9a-f]{40}$/;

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
    const response = await worker.fetch(request, isolatedEnv(env));
    if (request.method === 'GET' && new URL(request.url).pathname === '/api/v1/health') {
      const headers = new Headers(response.headers);
      headers.set('X-Maca-Personas-Revision', '1');
      headers.set('X-Maca-Presentaciones-Revision', '1');
      headers.set('X-Maca-Presentaciones-Estado', presentationWriterHeld(env) ? 'pausa' : 'activo');
      headers.set('X-Maca-Pedidos-Revision', '1');
      headers.set('X-Maca-Pedidos-Estado', orderExtensions117Enabled(env) ? 'activo' : 'pausa');
      headers.set('X-Maca-Taller-Revision', '7');
      const p7State = workshopP7State(env);
      headers.set('X-Maca-Taller-Estado', p7State);
      headers.set('X-Maca-Fichas-Revision', '1');
      headers.set('X-Maca-Fichas-Estado', clientProfilesWrites117Enabled(env) ? 'activo' : 'pausa');
      const configuredCutoff = env.CLUB_HISTORICAL_CUTOFF117;
      const clubCutoff = isCanonicalIsoUtc(configuredCutoff)
        ? configuredCutoff
        : p7State === 'pausa' && (configuredCutoff === undefined || configuredCutoff === '')
          ? normalizeIsoUtc(env.CF_VERSION_METADATA?.timestamp)
          : null;
      if (clubCutoff !== null) headers.set('X-Maca-Club-Corte', clubCutoff);
      if (typeof env.RELEASE_SHA === 'string' && RELEASE_SHA_PATTERN.test(env.RELEASE_SHA)) {
        headers.set('X-Maca-Release-Sha', env.RELEASE_SHA);
      }
      const metadata = env.CF_VERSION_METADATA !== undefined ? env.CF_VERSION_METADATA : env.MACA_VERSION_METADATA;
      const versionId = metadata?.id;
      if (
        typeof versionId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(versionId)
      ) {
        headers.set('X-Maca-Personas-Version', versionId);
        headers.set('X-Maca-Presentaciones-Version', versionId);
        headers.set('X-Maca-Pedidos-Version', versionId);
      }
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }
    return response;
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
