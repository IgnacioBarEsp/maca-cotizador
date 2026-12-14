// «Llevarlo a mi cuenta» (P-43, #374): how a change saved without an account becomes a change of the account's new
// device. Pure, so the app uses it on the phone and the Worker's tests send its output to the real Worker (#384).
import { formatFolio, PROTOCOL_VERSION, PUSH_BATCH_LIMIT, type EntityName, type Fields, type OpResult, type Operation } from './types';
import { recordKey } from './store';

/**
 * What travels when she takes her work without an account to her account (P-43, #374): clients, quotes, orders and
 * payments, which have ids of their own. Prices and the catalog stay out: the account keeps its own, and a phone without
 * an account starts from the house's catalog, whose ids every account shares, so a change there would overwrite the shop.
 */
export const CARRIED: readonly EntityName[] = ['client', 'quote', 'order', 'payment'];

/** The outbox split into what travels and what stays out, in the order it was saved. */
export function splitCarried(ops: readonly Operation[]): { carried: Operation[]; left: Operation[] } {
  const born = new Set<string>();
  const carried: Operation[] = [];
  const left: Operation[] = [];
  for (const op of ops) {
    const key = recordKey(op.entity, op.entityId);
    // A change to a record that was not created here (the house's sample data) has nothing to land on in the account.
    if (CARRIED.includes(op.entity) && (op.kind === 'create' || op.kind === 'append' || born.has(key))) {
      born.add(key);
      carried.push(op);
    } else left.push(op);
  }
  return { carried, left };
}

/** The author of what she does without an account (LOCAL_AUTHOR in useSession). */
export const LOCAL_AUTHOR_ID = 'local';

/**
 * The same fields with the account as their author (revisión #384, Blocker): the Worker takes a client, quote, order or
 * payment only from its own uid (createdBy, deliveryCapturedBy, and «by» in stateHistory, ruleOverrides and deliveries).
 */
export function reauthor(fields: Fields, uid: string): Fields {
  const swap = (value: unknown, key: string): unknown => {
    if (value === LOCAL_AUTHOR_ID && (key === 'by' || key.endsWith('By'))) return uid;
    if (Array.isArray(value)) return value.map((item) => swap(item, ''));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, swap(v, k)]));
    return value;
  };
  const out: Fields = {};
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string' && (value.startsWith('[') || value.startsWith('{')) && value.includes(`"${LOCAL_AUTHOR_ID}"`)) {
      try {
        out[key] = JSON.stringify(swap(JSON.parse(value), key));
        continue;
      } catch {
        // Not JSON: kept as written.
      }
    }
    out[key] = swap(value, key) as Fields[string];
  }
  return out;
}

export const reauthorOp = (op: Operation, uid: string): Operation => ({
  ...op,
  fields: reauthor(op.fields, uid),
  ...(op.counterQuote ? { counterQuote: { ...op.counterQuote, fields: reauthor(op.counterQuote.fields, uid) } } : {}),
  ...(op.initialPayment ? { initialPayment: { ...op.initialPayment, fields: reauthor(op.initialPayment.fields, uid) } } : {}),
});

/**
 * One change as the account's new device and author. An order gets a folio of the device, the same one each time
 * (`folios` keeps them by order id); `nextFolio` gives the next number.
 */
export function carryOp(op: Operation, target: { uid: string; deviceId: string; deviceCode: string }, folios: Map<string, string>, nextFolio: () => number): Operation {
  let fields = op.fields;
  if (op.entity === 'order' && typeof fields.folio === 'string') {
    const folio = folios.get(op.entityId) ?? formatFolio(target.deviceCode, nextFolio());
    folios.set(op.entityId, folio);
    fields = { ...fields, folio };
  }
  return reauthorOp({ ...op, deviceId: target.deviceId, fields }, target.uid);
}

/**
 * Sends the carried changes as the new device before anything is erased (revisión #384, Blocker): the phone is wiped
 * only once the account took every one. Returns the changes it refused; a change it already had counts as taken.
 */
export async function sendCarried(entry: { ops: readonly Operation[]; carried?: { opIds: readonly string[] } }, epoch: string, push: (request: { protocolVersion: number; epoch: string; ops: Operation[] }) => Promise<OpResult[]>): Promise<OpResult[]> {
  const ids = new Set(entry.carried?.opIds ?? []);
  const ops = entry.ops.filter((op) => ids.has(op.opId));
  const refused: OpResult[] = [];
  // The Worker may answer only the first changes of a batch (its query budget): the rest go again, in order, and a
  // change never answered counts as not arrived, so nothing is erased (revisión #384, prueba con el Worker real).
  let waiting = ops;
  while (waiting.length > 0) {
    const batch = waiting.slice(0, PUSH_BATCH_LIMIT);
    const results = await push({ protocolVersion: PROTOCOL_VERSION, epoch, ops: batch });
    const answered = new Set(results.map((result) => result.opId));
    refused.push(...results.filter((result) => result.status !== 'applied' && result.status !== 'duplicate'));
    if (!batch.some((op) => answered.has(op.opId))) break;
    waiting = waiting.filter((op) => !answered.has(op.opId));
  }
  refused.push(...waiting.map((op): OpResult => ({ opId: op.opId, status: 'invalid', record: null, reason: 'sin_respuesta' })));
  return refused;
}

