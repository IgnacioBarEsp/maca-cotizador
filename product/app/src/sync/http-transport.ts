import { NetworkError, type Transport, type TransportResponse } from '../../../shared/src/protocol/engine';
import { PROTOCOL_VERSION, type PullResponse, type PushRequest, type PushResponse } from '../../../shared/src/protocol/types';

/** Same-origin transport: the Worker serves the web app, /api/v1 and /img from one origin. */
export class HttpTransport implements Transport {
  constructor(
    private readonly baseUrl: string,
    private readonly credential: () => string | null,
    private readonly timeoutMs = 10_000,
  ) {}

  push(request: PushRequest): Promise<TransportResponse<PushResponse>> {
    return this.call('/api/v1/push', { method: 'POST', body: JSON.stringify(request) });
  }

  pull(cursor: number, epoch: string): Promise<TransportResponse<PullResponse>> {
    return this.call(`/api/v1/pull?cursor=${cursor}&epoch=${encodeURIComponent(epoch)}`, { method: 'GET' });
  }

  private async call<T>(path: string, init: RequestInit): Promise<TransportResponse<T>> {
    const credential = this.credential();
    if (!credential) return { status: 401, body: { error: 'unauthenticated' } };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          authorization: `Device ${credential}`,
          'content-type': 'application/json',
          'x-protocol-version': String(PROTOCOL_VERSION),
        },
      });
      return { status: response.status, body: (await response.json()) as T };
    } catch {
      // Offline, timeout or a response cut in half: the op stays in the outbox and is retried later.
      throw new NetworkError();
    } finally {
      clearTimeout(timer);
    }
  }
}

/** Transport for the unlinked local mode: every sync attempt reports that there is no server. */
export class UnlinkedTransport implements Transport {
  push(): Promise<TransportResponse<PushResponse>> {
    return Promise.reject(new NetworkError('Dispositivo sin vincular.'));
  }

  pull(): Promise<TransportResponse<PullResponse>> {
    return Promise.reject(new NetworkError('Dispositivo sin vincular.'));
  }
}
