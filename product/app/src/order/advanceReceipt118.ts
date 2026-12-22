import type { OrderState } from '../../../shared/src/domain/order';
import type { OrderRecord } from './repository';

/**
 * #657 Major 1: recibo del avance confirmado de Agenda. Deshacer exige exactamente este estado,
 * historial, campos, revisión (si existe) y pagos; el escritor y su CAS lo vuelven a comprobar.
 */
export type AdvanceUndoReceipt118 = {
  orderId: string;
  from: OrderState;
  to: OrderState;
  /** Exact operation that confirmed the advance (Worker/CAS ACK); must agree with lastOpId when revision moved. */
  ackOpId: string | null;
  expectedRevision: number | null;
  expectedStateHistory: string;
  expectedFields: string;
  expectedPayments: string;
  expectedPaid: number;
  expectedBalance: number;
};

export const ADVANCE_CHANGED_118 = 'El avance cambió. Revisa el pedido y vuelve a intentarlo.';

type FingerprintValue = unknown;

/** Serialización estable para el recibo: el orden de propiedades no altera la identidad. */
export function huellaEstable118(value: FingerprintValue): string {
  const seen = new WeakSet<object>();
  const normalize = (entry: FingerprintValue): FingerprintValue => {
    if (entry === null || typeof entry !== 'object') return entry;
    if (Array.isArray(entry)) return entry.map(normalize);
    if (seen.has(entry)) return '[ciclo]';
    seen.add(entry);
    const out: Record<string, FingerprintValue> = {};
    for (const key of Object.keys(entry as Record<string, FingerprintValue>).sort()) {
      const next = (entry as Record<string, FingerprintValue>)[key];
      if (next !== undefined) out[key] = normalize(next);
    }
    return out;
  };
  return JSON.stringify(normalize(value)) ?? '';
}

function huellaPagos118(row: { payments: readonly unknown[]; paid: number; balance: number }): string {
  const payments = [...row.payments]
    .map((payment) => huellaEstable118(payment))
    .sort();
  return huellaEstable118({ payments, paid: row.paid, balance: row.balance });
}

function huellaCampos118(order: { fields: Record<string, unknown> }): string {
  return huellaEstable118(order.fields);
}

function huellaHistorial118(order: { fields: Record<string, unknown>; stateHistory?: readonly unknown[] }): string {
  const raw = order.fields.stateHistory;
  if (typeof raw === 'string') return raw;
  return huellaEstable118(order.stateHistory ?? []);
}

type ReceiptRow118 = {
  order: Pick<OrderRecord, 'id' | 'fields' | 'stateHistory' | 'state' | 'revision' | 'lastOpId'>;
  payments: readonly unknown[];
  paid: number;
  balance: number;
};

/** Identidad de una fila confirmada; `null` si la lectura aAn es optimista o el estado no corresponde. */
export function crearReciboAvance118(
  antes: Pick<AgendaItem117Like, 'order'>,
  action: 'prepare' | 'ready' | 'route',
  despues: AgendaItem117Like,
): AdvanceUndoReceipt118 | null {
  if (despues.reloading === true) return null;
  if (antes.order.id !== despues.order.id) return null;
  const target: OrderState = action === 'prepare' ? 'en_produccion' : action === 'ready' ? 'listo' : 'en_camino';
  if (despues.order.state !== target) return null;
  const history = despues.order.stateHistory;
  const last = history[history.length - 1];
  if (!last || last.from !== antes.order.state || last.to !== target) return null;
  return {
    orderId: despues.order.id,
    from: antes.order.state,
    to: target,
    ackOpId: typeof despues.advanceOpId === 'string' && despues.advanceOpId.length > 0 ? despues.advanceOpId : null,
    expectedRevision: typeof despues.order.revision === 'number' ? despues.order.revision : null,
    expectedStateHistory: huellaHistorial118(despues.order),
    expectedFields: huellaCampos118(despues.order),
    expectedPayments: huellaPagos118(despues),
    expectedPaid: despues.paid,
    expectedBalance: despues.balance,
  };
}

type AgendaItem117Like = {
  order: Pick<OrderRecord, 'id' | 'fields' | 'stateHistory' | 'state' | 'revision' | 'lastOpId'>;
  payments: readonly unknown[];
  paid: number;
  balance: number;
  reloading?: boolean;
  advanceOpId?: string;
};

type ReceiptEvidence118 = {
  /** Pending outbox order ops read when checking a local row that has not applied the ACK yet. */
  pendingOpIds?: readonly string[];
};

/** Same confirmed operation: our exact ACKed op, or our exact advance op still pending before the ACK. */
function mismaIdentidadAvance118(
  order: { revision?: number; lastOpId?: string | null },
  receipt: AdvanceUndoReceipt118,
  evidence: ReceiptEvidence118 = {},
): boolean {
  const currentRevision = typeof order.revision === 'number' ? order.revision : null;
  const sameRevision = receipt.expectedRevision === null && currentRevision === null
    ? true
    : currentRevision === receipt.expectedRevision;
  if (receipt.ackOpId === null) return sameRevision;
  const exactAck = typeof order.lastOpId === 'string' && order.lastOpId === receipt.ackOpId;
  if (exactAck) return true;
  if (!sameRevision) return false;
  // Before the ACK: only the exact advance op still pending in this device's outbox may chain the undo.
  return evidence.pendingOpIds?.includes(receipt.ackOpId) === true;
}

/** Content of the confirmed advance: state, history, fields, payments and balance must match exactly. */
export function coincideReciboAvanceContenido118(row: ReceiptRow118, receipt: AdvanceUndoReceipt118): boolean {
  if (row.order.id !== receipt.orderId) return false;
  if (row.order.state !== receipt.to) return false;
  if (huellaHistorial118(row.order) !== receipt.expectedStateHistory) return false;
  if (huellaCampos118(row.order) !== receipt.expectedFields) return false;
  if (huellaPagos118(row) !== receipt.expectedPayments) return false;
  if (row.paid !== receipt.expectedPaid || row.balance !== receipt.expectedBalance) return false;
  return true;
}

/** Comprobación completa contra la fila releída (incluye pagos, saldo e identidad exacta de la operación). */
export function coincideReciboAvance118(
  row: ReceiptRow118,
  receipt: AdvanceUndoReceipt118,
  evidence: ReceiptEvidence118 = {},
): boolean {
  if (!coincideReciboAvanceContenido118(row, receipt)) return false;
  return mismaIdentidadAvance118(row.order, receipt, evidence);
}

/** Guarda atómica del CAS del motor: solo ve el registro actual del pedido. */
export function coincideReciboAvanceRegistro118(
  current: { fields: Record<string, unknown>; revision?: number; lastOpId?: string | null },
  receipt: AdvanceUndoReceipt118,
  evidence: ReceiptEvidence118 = {},
): boolean {
  const record = {
    fields: current.fields,
  };
  if (!mismaIdentidadAvance118(current, receipt, evidence)) return false;
  if (current.fields.state !== receipt.to) return false;
  if (huellaHistorial118(record) !== receipt.expectedStateHistory) return false;
  if (huellaCampos118(record) !== receipt.expectedFields) return false;
  return true;
}
