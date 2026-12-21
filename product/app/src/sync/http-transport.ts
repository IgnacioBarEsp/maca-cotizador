import { NetworkError, type Transport, type TransportResponse } from '../../../shared/src/protocol/engine';
import { PROTOCOL_VERSION, type PullResponse, type PushRequest, type PushResponse } from '../../../shared/src/protocol/types';
import type { ImageTransport, StoredImage } from '../catalog/images';

/** Photos are bigger than a sync batch, so they get their own limit. */
export const IMAGE_TIMEOUT_MS = 30_000;

/** Same-origin transport: the Worker serves the web app, /api/v1 and /img from one origin. */
export class HttpTransport implements Transport, ImageTransport {
  constructor(
    private readonly baseUrl: string,
    private readonly credential: () => string | null,
    private readonly timeoutMs = 10_000,
  ) {}

  push(request: PushRequest): Promise<TransportResponse<PushResponse>> {
    return this.call('/api/v1/push', { method: 'POST', body: JSON.stringify(request) });
  }

  pull(cursor: number, epoch: string, pricingReceipts: readonly string[] = []): Promise<TransportResponse<PullResponse>> {
    const query = new URLSearchParams({ cursor: String(cursor), epoch });
    for (const id of pricingReceipts) query.append('pricingReceipt', id);
    return this.call(`/api/v1/pull?${query}`, { method: 'GET' });
  }

  /** #566 M1(b): the group of merged client cards for one client id. */
  clubClientIds(clientId: string): Promise<TransportResponse<{ clientIds: string[] }>> {
    return this.call(`/api/v1/club/group?${new URLSearchParams({ clientId })}`, { method: 'GET' });
  }

  /** Uploads one photo: 'ok' stored, 'retry' offline or server failure, 'limited' the server asks to wait, 'rejected' refused. */
  async putImage(key: string, type: string, bytes: Uint8Array): Promise<'ok' | 'retry' | 'rejected' | 'limited'> {
    const credential = this.credential();
    if (!credential) return 'retry';
    try {
      const response = await this.raw(`/api/v1/images/${key}`, { method: 'PUT', body: bytes as unknown as BodyInit, headers: { authorization: `Device ${credential}`, 'content-type': type } }, IMAGE_TIMEOUT_MS);
      if (response.ok) return 'ok';
      if (response.status === 429) return 'limited';
      return response.status >= 500 || response.status === 401 ? 'retry' : 'rejected';
    } catch {
      return 'retry';
    }
  }

  /** Downloads one photo. The 30 s limit covers the whole body, not only the headers: a download that stalls halfway
   *  is cut and the photo stays pending, so its frame does not wait forever (#269). */
  async getImage(key: string): Promise<StoredImage | null> {
    const credential = this.credential();
    if (!credential) return null;
    return this.withTimeout(IMAGE_TIMEOUT_MS, async (signal) => {
      const response = await fetch(`${this.baseUrl}/api/v1/images/${key}`, { method: 'GET', headers: { authorization: `Device ${credential}` }, signal });
      if (!response.ok) return null;
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = '';
      for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
      return { type: response.headers.get('content-type') ?? 'image/jpeg', base64: btoa(binary) };
    });
  }

  /** Runs `run` under one abort signal and clears the timer whatever happens. */
  private async withTimeout<T>(timeoutMs: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await run(controller.signal);
    } finally {
      clearTimeout(timer);
    }
  }

  private async raw(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(`${this.baseUrl}${path}`, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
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
