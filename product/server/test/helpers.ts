import { SELF, env } from 'cloudflare:test';
import { SignJWT, generateKeyPair, importJWK, type JWK } from 'jose';
import { storedNumbers, type QuoteSnapshotLine } from '../../shared/src/domain/quote';
import { orderQuoteSnapshot } from '../../shared/src/domain/order';
import type { Factor } from '../../shared/src/domain/pricing';
import { MemoryRecordStore, NetworkError, SyncEngine, type Transport, type TransportResponse } from '../../shared/src/protocol/index';
import { PROTOCOL_VERSION, type Fields, type LinkResponse, type PullResponse, type PushRequest, type PushResponse } from '../../shared/src/protocol/types';

/** A material that passes the dictionary (D-044); tests override the fields they care about. Fictitious data. */
export function materialFields(patch: Fields = {}): Fields {
  return {
    createdBy: 'uid-ficticio',
    createdAt: '2026-11-13T18:00:00Z',
    name: 'Material ficticio',
    kind: 'flor',
    recipeUnit: 'tallo',
    packagePriceCents: 1500,
    unitsPerPackage: 1,
    applyFactor: true,
    active: true,
    ...patch,
  };
}

const quoteLines: QuoteSnapshotLine[] = [
  {
    type: 'material', materialId: 'mat-ficticio', name: 'Flor ficticia', kind: 'flor', recipeUnit: 'tallo',
    measure: 'unidad', qty: '1', packagePriceCents: 100, unitsPerPackage: 1, seasonApplied: false, applyFactor: true,
  },
];
const quoteFactors: Factor[] = [{ id: 'f100', label: '100 %', multiplier: '2.6', isBase: true }];

/** Valid fictitious quote with the same snapshot lines across price edits. */
export function quoteFields(client: TestClient, finalPriceCents = 1000, patch: Fields = {}): Fields {
  const numbers = storedNumbers(quoteLines, quoteFactors, finalPriceCents);
  return {
    createdBy: client.link.uid,
    createdAt: '2026-11-13T18:00:00Z',
    entry: 'modelo',
    title: 'Ramo ficticio',
    lines: JSON.stringify(quoteLines),
    useSeasonPrices: false,
    costCents: numbers.costCents,
    references: JSON.stringify(numbers.references),
    finalPriceCents,
    effectiveFactor: numbers.effectiveFactor,
    status: 'borrador',
    shareImage: false,
    ...patch,
  };
}

export function quotePriceFields(finalPriceCents: number): Fields {
  return { finalPriceCents, effectiveFactor: storedNumbers(quoteLines, quoteFactors, finalPriceCents).effectiveFactor };
}

export async function acceptedQuote(client: TestClient, quoteId: string, cents = 1000): Promise<Fields> {
  const fields = quoteFields(client, cents, { clientId: 'cliente-ficticio' });
  const sentAt = '2026-11-13T18:00:00Z';
  const sent = { status: 'enviada', sentAt, validUntil: '2026-11-16' };
  const accepted = { status: 'aceptada', acceptedAt: sentAt };
  await client.engine.create('quote', quoteId, fields);
  await client.engine.update('quote', quoteId, sent);
  await client.engine.update('quote', quoteId, accepted);
  return { ...fields, ...sent, ...accepted };
}

export function orderFields(client: TestClient, quoteId: string, quote: Fields, patch: Fields = {}): Fields {
  return {
    ...orderQuoteSnapshot(quote),
    quoteId, origin: quote.entry === 'mostrador' ? 'mostrador' : 'propio',
    shippingCents: 0, totalCents: quote.finalPriceCents ?? null,
    deliveryDate: '2026-11-29', modality: 'recoleccion',
    state: 'pendiente_anticipo', stateHistory: '[]',
    createdAt: '2026-11-13T18:00:00Z', createdBy: client.link.uid,
    ...patch,
  };
}

export function paymentFields(client: TestClient, orderId: string, amountCents: number, patch: Fields = {}): Fields {
  return {
    orderId, amountCents, method: 'efectivo', effectiveDate: '2026-11-13',
    createdAt: '2026-11-13T18:00:00Z', createdBy: client.link.uid,
    ...patch,
  };
}

export function confirmOrderFields(client: TestClient): Fields {
  const at = '2026-11-13T18:10:00Z';
  const by = client.link.uid;
  return {
    state: 'confirmado',
    stateHistory: JSON.stringify([{ from: 'pendiente_anticipo', to: 'confirmado', by, at }]),
    ruleOverrides: JSON.stringify([{ rule: 'anticipo', reason: 'Acuerdo de prueba', by, at }]),
  };
}

export function clientFields(client: TestClient, patch: Fields = {}): Fields {
  return { createdBy: client.link.uid, createdAt: '2026-11-13T18:00:00Z', name: 'Cliente ficticio', phone: '+525550000000', channel: 'whatsapp', ...patch };
}

export const BASE_URL = 'https://spike.test';

export interface TokenOptions {
  sub: string;
  audience?: string;
  issuer?: string;
  authTimeOffsetSeconds?: number;
  expiresInSeconds?: number;
  foreignKey?: boolean;
  email?: string;
  emailVerified?: boolean;
}

/** Signs a Firebase-shaped ID token with the test key (or with an unknown key for negative cases). */
export async function signToken(options: TokenOptions): Promise<string> {
  const projectId = env.FIREBASE_PROJECT_ID;
  const now = Math.floor(Date.now() / 1000);
  const key = options.foreignKey
    ? (await generateKeyPair('RS256')).privateKey
    : await importJWK(JSON.parse(env.TEST_SIGNING_JWK) as JWK, 'RS256');
  return new SignJWT({ auth_time: now + (options.authTimeOffsetSeconds ?? 0), firebase: { sign_in_provider: 'password' },
    ...(options.email ? { email: options.email, email_verified: options.emailVerified ?? false } : {}) })
    .setProtectedHeader({ alg: 'RS256', kid: 'spike-test-key' })
    .setSubject(options.sub)
    .setIssuer(options.issuer ?? `https://securetoken.google.com/${projectId}`)
    .setAudience(options.audience ?? projectId)
    .setIssuedAt(now)
    .setExpirationTime(now + (options.expiresInSeconds ?? 3600))
    .sign(key);
}

export async function allow(uid: string): Promise<void> {
  await env.DB.prepare('INSERT OR IGNORE INTO allowlist (uid) VALUES (?)').bind(uid).run();
}

export async function callLink(body: unknown): Promise<Response> {
  return SELF.fetch(`${BASE_URL}/api/v1/link`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function linkDevice(uid = `uid-${crypto.randomUUID()}`): Promise<LinkResponse & { uid: string }> {
  await allow(uid);
  const response = await callLink({ idToken: await signToken({ sub: uid }) });
  if (response.status !== 200) throw new Error(`link falló con ${response.status}: ${await response.text()}`);
  return { ...((await response.json()) as LinkResponse), uid };
}

export interface FaultPlan {
  /** Probability that a request never reaches the server. */
  beforeSend: number;
  /** Probability that the server applies the request but the response is lost. */
  afterResponse: number;
}

export type Random = () => number;

/** Deterministic PRNG so a failing simulator run can be replayed from its seed. */
export function mulberry32(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class WorkerTransport implements Transport {
  faults: FaultPlan = { beforeSend: 0, afterResponse: 0 };
  /** Optional hook to tamper with outgoing push requests (negative cases). */
  tamper?: (request: PushRequest) => PushRequest;
  /** Optional buggy-client behaviour: sends a second request after the real one and ignores its answer. */
  echo?: (request: PushRequest) => PushRequest | null;
  /** Optional observer of every response (diagnostic headers in the budget checks). */
  observe?: (path: string, response: Response) => void;
  pullVersion = PROTOCOL_VERSION;

  constructor(
    public credential: string,
    private readonly random: Random = Math.random,
  ) {}

  async push(request: PushRequest): Promise<TransportResponse<PushResponse>> {
    const body = this.tamper ? this.tamper(request) : request;
    const response = await this.call<PushResponse>('/api/v1/push', { method: 'POST', body: JSON.stringify(body) });
    const echoed = this.echo?.(request);
    if (echoed) await this.call('/api/v1/push', { method: 'POST', body: JSON.stringify(echoed) }).catch(() => undefined);
    return response;
  }

  pull(cursor: number, epoch: string, pricingReceipts: readonly string[] = []): Promise<TransportResponse<PullResponse>> {
    const query = new URLSearchParams({ cursor: String(cursor), epoch });
    for (const id of pricingReceipts) query.append('pricingReceipt', id);
    return this.call(`/api/v1/pull?${query}`, { method: 'GET' });
  }

  private async call<T>(path: string, init: RequestInit): Promise<TransportResponse<T>> {
    if (this.random() < this.faults.beforeSend) throw new NetworkError();
    const response = await SELF.fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { authorization: `Device ${this.credential}`, 'content-type': 'application/json', 'x-protocol-version': String(this.pullVersion) },
    });
    this.observe?.(path, response);
    const body = (await response.json()) as T;
    if (this.random() < this.faults.afterResponse) throw new NetworkError();
    return { status: response.status, body };
  }
}

export interface TestClient {
  link: LinkResponse & { uid: string };
  store: MemoryRecordStore;
  transport: WorkerTransport;
  engine: SyncEngine;
}

export async function newClient(uid?: string, random?: Random): Promise<TestClient> {
  const link = await linkDevice(uid);
  const store = new MemoryRecordStore();
  const transport = new WorkerTransport(link.credential, random);
  const negotiated = await new WorkerTransport(link.credential).pull(0, link.epoch);
  const capabilities = (negotiated.body as PullResponse).capabilities ?? [];
  await store.setMeta({ epoch: link.epoch, folioServerHigh: String(link.folioHighWater), ordersCapability: capabilities.includes('orders-v1') ? 'orders-v1' : null });
  const engine = new SyncEngine(store, transport, { deviceId: link.deviceId, deviceCode: link.deviceCode }, () => crypto.randomUUID());
  return { link, store, transport, engine };
}

export function deviceOf(client: TestClient): { id: string; code: string; uid: string; role: 'admin'; permissions: [] } {
  return { id: client.link.deviceId, code: client.link.deviceCode, uid: client.link.uid, role: 'admin', permissions: [] };
}

export async function serverRecord(entity: string, id: string) {
  return env.DB.prepare('SELECT revision, last_op_id, deleted_at, fields FROM records WHERE entity = ? AND id = ?')
    .bind(entity, id)
    .first<{ revision: number; last_op_id: string | null; deleted_at: string | null; fields: string }>();
}
