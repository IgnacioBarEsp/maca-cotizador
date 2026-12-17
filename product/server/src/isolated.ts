import type { Env } from './env';
import worker from './index';

export default {
  async fetch(request: Request, env: Env & { WORKSHOP_ID?: string }): Promise<Response> {
    return worker.fetch(request, { ...env, isolatedWorkshop: { id: env.WORKSHOP_ID } });
  },
};
