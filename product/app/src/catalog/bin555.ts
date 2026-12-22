import type { Conflict, FailedOp, LocalRecord, PendingOp } from '../../../shared/src/protocol/store';
import type { Fields } from '../../../shared/src/protocol/types';
import { activeDuplicate555, chargesAdvanceAgain555, foldText555, isBinned555, reactivationState555, refundablePayments555, type BinKind555, type RefundPayment555 } from '../../../shared/src/domain/bin555';
import { localDate } from '../../../shared/src/domain/quote';
import { validateRecord } from '../../../shared/src/domain/dictionary';
import { readOrderMarksIndex118 } from '../../../shared/src/domain/order-marks118';
import type { CancelOutcome, OrderState, StateChange } from '../../../shared/src/domain/order';
import { isBinnedPresentation, isValidPresentationBin } from '../../../shared/src/domain/presentation-bin117';
import type { CatalogDeps } from './repository';
import type { Model } from '../../../shared/src/domain/catalog';
import { changePresentationBin117 } from './materials117';
import type { QuoteBinEntry118 } from '../quote/marks118';

/**
 * Papelera del taller (#555): what the bin lists and its three writes. Moving and recovering write only `binnedAt117`
 * on the revision this phone read; reactivating a cancelled order appends one entry to its history. The server repeats
 * every check (who recovers, duplicates, retired delivery data), so these are the phone's first line, not the rule.
 */

export type BinFilter555 = 'all' | 'quote' | 'client' | 'order' | 'model' | 'material';
export type BinEntity555 = BinKind555 | 'order' | 'quote';

export type BinEntry555 = {
  kind: BinEntity555;
  id: string;
  /** Client, bouquet or supply name; for an order, its description. */
  name: string;
  /** Folio of an order. */
  folio: string | null;
  /** Recipient of an order, searched with the folio. */
  recipient: string | null;
  /** When it went to the bin: `binnedAt117`, or `cancelledAt` for an order. */
  since: string;
  /** An order whose delivery data the retention already retired: it is not reactivated. */
  retired: boolean;
  /** What the cancellation recorded: a refund or a credit is named before reactivating. */
  outcome: CancelOutcome | null;
  /** The state a cancelled order returns to. */
  returnsTo: OrderState | null;
  /** The cancellation refunded the money: reactivating asks for the advance again (M2). */
  advanceAgain: boolean;
  /** Cancelled with a refund: what reactivating writes down as given back, one reversal per payment (M2, vuelta 3). */
  refundCents: number;
  /** Receipts that reactivating reverses; confirming checks the same set, not only its total. */
  refundReceipts?: { id: string; amountCents: number }[];
  /** Server revision read with the entry; confirming rejects if the order changed meanwhile. */
  revision?: number;
  /** Order state read with the entry; confirming rejects if it is no longer cancelled. */
  state?: string | null;
  deliveryDate: string | null;
  /** Set only on a retired presentation row: stable parent ficha and presentation ids. */
  materialId?: string;
  presentationId?: string;
  /** Ficha and presentation names; the row shows both without duplicating the main material. */
  presentationName?: string;
  /** Price and package size shown on the row, read from the presentation or its ficha. */
  packagePriceCents?: number | null;
  unitsPerPackage?: number | null;
  presentationUnit?: string | null;
  /** Canonical presentation-list fingerprint read with the row, for the restore revision check. */
  fingerprint?: string;
  /** Prior active flag of the retired presentation, kept by presentation-bin117. */
  previousActive117?: boolean;
  /** Destination ficha id when this material is the source of a merge (#609); it is not recovered generically. */
  mergedInto117?: string;
  /** #648: order/quote row whose reversible mark (`binnedAt117`) is the sidecar, not the canonical record. */
  binnedByMark?: boolean;
  /** #648: quote status shown in the single Papelera of Más. */
  quoteStatus?: string | null;
};

/** Literal notice shown for a merged source and thrown by the generic restore path. */
export const MERGED_MATERIAL_NOTICE555 = 'Abre Ver recibo de unión en la ficha que quedó para deshacer.';

/** True only when the record carries the merge marker; `active: false` alone is not enough. */
export function isMergedMaterialFields555(fields: Fields): boolean {
  const target = fields.mergedInto117;
  return typeof target === 'string' && target.trim().length > 0;
}

/** True only for a material row marked as the source of a merge, never for ordinary binned supplies. */
export function isMergedMaterialBinEntry555(entry: Pick<BinEntry555, 'kind' | 'mergedInto117'>): boolean {
  return entry.kind === 'material'
    && typeof entry.mergedInto117 === 'string'
    && entry.mergedInto117.trim().length > 0;
}

/** True only for a row of a retired presentation inside a material ficha. */
export function isPresentationBinEntry555(entry: Pick<BinEntry555, 'materialId' | 'presentationId'>): boolean {
  return typeof entry.materialId === 'string' && entry.materialId.length > 0
    && typeof entry.presentationId === 'string' && entry.presentationId.length > 0;
}

/** Name shown for a row: ficha and presentation when the row is a retired presentation. */
export function presentationBinName555(entry: Pick<BinEntry555, 'name' | 'presentationName'>): string {
  const presentation = entry.presentationName?.trim();
  return presentation ? `${entry.name} · ${presentation}` : entry.name;
}

export const BIN_LABELS555: Record<BinEntity555, string> = {
  client: 'Clienta',
  order: 'Pedido',
  quote: 'Cotización',
  model: 'Ramo',
  material: 'Insumo',
};

export const BIN_FILTERS555: readonly { id: BinFilter555; label: string }[] = [
  { id: 'all', label: 'Todo' },
  { id: 'order', label: 'Pedidos' },
  { id: 'quote', label: 'Cotizaciones' },
  { id: 'client', label: 'Clientas' },
  { id: 'model', label: 'Ramos' },
  { id: 'material', label: 'Insumos' },
];

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim().length > 0 ? value.trim() : null);

const asRecord555 = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;

/** Reads the stored presentation list whether the store keeps it as an array or JSON text. */
function parsePresentations555(value: unknown): unknown[] | null {
  if (value === undefined || value === null) return [];
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const finiteNumber555 = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const presentationName555 = (presentation: Record<string, unknown>): string | null =>
  text(presentation.name) ?? text(presentation.label) ?? text(presentation.presentation)
  ?? text(presentation.title) ?? text(presentation.id);

type StoredPayment555 = RefundPayment555 & { method: string };

/** Payments as the store holds them, enough to know which ones a refund gave back. */
function paymentsOf555(records: readonly LocalRecord[]): StoredPayment555[] {
  return records.flatMap(({ entity, id, deleted, fields }) => {
    if (entity !== 'payment' || deleted || validateRecord('payment', fields)) return [];
    return [{
      id, orderId: String(fields.orderId), amountCents: Number(fields.amountCents), method: String(fields.method),
      reverses: typeof fields.reverses === 'string' ? fields.reverses : null,
      replaces: typeof fields.replaces === 'string' ? fields.replaces : null,
    }];
  });
}

export function readBin555(records: readonly LocalRecord[], quoteEntries: readonly QuoteBinEntry118[] = []): BinEntry555[] {
  const entries: BinEntry555[] = [];
  const payments = paymentsOf555(records);
  const orderMarks = readOrderMarksIndex118(records);
  for (const record of records) {
    if (record.deleted) continue;
    const f = record.fields;
    if (record.entity === 'order') {
      const mark = orderMarks.get(record.id);
      if (mark?.binnedAt) {
        // #648: delivered/cancelled order sent to the single Papelera with its reversible sidecar mark.
        const outcome = f.cancelOutcome === 'credito' || f.cancelOutcome === 'reembolso' || f.cancelOutcome === 'ninguno' ? f.cancelOutcome : null;
        entries.push({
          kind: 'order',
          id: record.id,
          name: text(f.description) ?? 'Pedido',
          folio: text(f.folio),
          recipient: text(f.recipientName),
          since: mark.binnedAt,
          retired: f.anonymizedAt != null,
          outcome,
          returnsTo: null,
          advanceAgain: false,
          refundCents: 0,
          refundReceipts: [],
          revision: record.revision,
          state: typeof f.state === 'string' ? f.state : null,
          deliveryDate: text(f.deliveryDate),
          binnedByMark: true,
        });
        continue;
      }
      if (f.state !== 'cancelado') continue;
      // New v1.18 cancellations carry a sidecar mark and live only in Mis pedidos › Cancelados. Legacy cancelled
      // orders without the mark remain readable and recoverable here for v1.17 compatibility.
      if (mark?.cancelledAt) continue;
      const outcome = f.cancelOutcome === 'credito' || f.cancelOutcome === 'reembolso' || f.cancelOutcome === 'ninguno' ? f.cancelOutcome : null;
      const refundReceipts = outcome === 'reembolso'
        ? refundablePayments555(record.id, payments).map(({ id, amountCents }) => ({ id, amountCents }))
        : [];
      entries.push({
        kind: 'order',
        id: record.id,
        name: text(f.description) ?? 'Pedido',
        folio: text(f.folio),
        recipient: text(f.recipientName),
        since: text(f.cancelledAt) ?? text(f.createdAt) ?? '',
        retired: f.anonymizedAt != null,
        outcome,
        returnsTo: reactivationState555(f),
        advanceAgain: chargesAdvanceAgain555(f),
        refundCents: refundReceipts.reduce((sum, payment) => sum + payment.amountCents, 0),
        refundReceipts,
        revision: record.revision,
        state: typeof f.state === 'string' ? f.state : null,
        deliveryDate: text(f.deliveryDate),
      });
      continue;
    }
    if (record.entity !== 'client' && record.entity !== 'model' && record.entity !== 'material') continue;
    if (!isBinned555(f)) {
      // A retired presentation lives inside its active material ficha: list the presentation once, never a second
      // row for the main material. A material already in the bin keeps only its own row.
      if (record.entity !== 'material') continue;
      const materialName = text(f.name);
      const stored = parsePresentations555(f.presentations);
      if (materialName === null || stored === null) continue;
      const fingerprint = JSON.stringify(stored);
      const seenPresentations = new Set<string>();
      for (const raw of stored) {
        const presentation = asRecord555(raw);
        if (!presentation) continue;
        const presentationId = text(presentation.id);
        if (presentationId === null || seenPresentations.has(presentationId)) continue;
        seenPresentations.add(presentationId);
        if (!isBinnedPresentation(presentation) || !isValidPresentationBin(presentation)) continue;
        const name = presentationName555(presentation);
        if (name === null) continue;
        const packagePriceCents = finiteNumber555(presentation.packagePriceCents)
          ?? finiteNumber555(presentation.pricePerPackageCents)
          ?? finiteNumber555(presentation.priceCents)
          ?? finiteNumber555(f.packagePriceCents);
        const unitsPerPackage = finiteNumber555(presentation.unitsPerPackage)
          ?? finiteNumber555(presentation.units)
          ?? finiteNumber555(f.unitsPerPackage);
        const unit = text(presentation.recipeUnit) ?? text(f.recipeUnit);
        entries.push({
          kind: 'material',
          id: `${record.id}:${presentationId}`,
          name: materialName,
          folio: null,
          recipient: null,
          since: String(presentation.binnedAt117),
          retired: false,
          outcome: null,
          returnsTo: null,
          advanceAgain: false,
          refundCents: 0,
          refundReceipts: [],
          revision: record.revision,
          state: 'retirada',
          deliveryDate: null,
          materialId: record.id,
          presentationId,
          presentationName: name,
          packagePriceCents,
          unitsPerPackage,
          presentationUnit: unit,
          fingerprint,
          previousActive117: presentation.previousActive117 === true,
        });
      }
      continue;
    }
    // A client the retention anonymized has no name to show or search (#555 design).
    if (record.entity === 'client' && (f.anonymizedAt != null || f.mergedInto != null)) continue;
    const name = text(f.name);
    if (name === null) continue;
    entries.push({
      kind: record.entity,
      id: record.id,
      name,
      folio: null,
      recipient: null,
      since: String(f.binnedAt117),
      retired: false,
      outcome: null,
      returnsTo: null,
      advanceAgain: false,
      refundCents: 0,
      refundReceipts: [],
      revision: record.revision,
      state: null,
      deliveryDate: null,
      ...(isMergedMaterialFields555(f) ? { mergedInto117: String(f.mergedInto117).trim() } : {}),
    });
  }
  for (const quote of quoteEntries) {
    entries.push({
      kind: 'quote',
      id: quote.id,
      name: quote.name,
      folio: null,
      recipient: null,
      since: quote.since,
      retired: false,
      outcome: null,
      returnsTo: null,
      advanceAgain: false,
      refundCents: 0,
      refundReceipts: [],
      state: null,
      deliveryDate: null,
      quoteStatus: quote.status,
      binnedByMark: true,
      ...(quote.revision === undefined ? {} : { revision: quote.revision }),
    });
  }
  return entries.sort((a, b) => b.since.localeCompare(a.since)
    || a.name.localeCompare(b.name, 'es')
    || (a.presentationName ?? '').localeCompare(b.presentationName ?? '', 'es'));
}

/** Cancelled order ready to reactivate from Mis pedidos or legacy Papelera, whether or not it carries the #648 mark. */
export function readOrderReactivationEntry555(records: readonly LocalRecord[], orderId: string): BinEntry555 | null {
  const record = records.find((entry) => entry.entity === 'order' && entry.id === orderId && !entry.deleted);
  if (!record || record.fields.state !== 'cancelado') return null;
  const mark = readOrderMarksIndex118(records).get(orderId);
  if (mark?.binnedAt) return null;
  const payments = paymentsOf555(records);
  const f = record.fields;
  const outcome = f.cancelOutcome === 'credito' || f.cancelOutcome === 'reembolso' || f.cancelOutcome === 'ninguno' ? f.cancelOutcome : null;
  const refundReceipts = outcome === 'reembolso'
    ? refundablePayments555(record.id, payments).map(({ id, amountCents }) => ({ id, amountCents }))
    : [];
  return {
    kind: 'order',
    id: record.id,
    name: text(f.description) ?? 'Pedido',
    folio: text(f.folio),
    recipient: text(f.recipientName),
    since: text(f.cancelledAt) ?? text(f.createdAt) ?? '',
    retired: f.anonymizedAt != null,
    outcome,
    returnsTo: reactivationState555(f),
    advanceAgain: chargesAdvanceAgain555(f),
    refundCents: refundReceipts.reduce((sum, payment) => sum + payment.amountCents, 0),
    refundReceipts,
    revision: record.revision,
    state: typeof f.state === 'string' ? f.state : null,
    deliveryDate: text(f.deliveryDate),
  };
}

export type BinView555 = {
  rows: BinEntry555[];
  /** Which empty text applies, or null when there are rows. */
  empty: 'bin' | 'kind' | 'search' | null;
};

/** The empty text of the bin, by what is missing; with a filter it names the type (m7). */
export function binEmptyText555(empty: NonNullable<BinView555['empty']>, filter: BinFilter555): string {
  if (empty === 'bin') return 'La papelera está vacía.';
  if (empty === 'search') return 'Sin resultados para esa búsqueda.';
  switch (filter) {
    case 'client': return 'No hay clientas en la papelera.';
    case 'order': return 'No hay pedidos en la papelera.';
    case 'quote': return 'No hay cotizaciones en la papelera.';
    case 'model': return 'No hay ramos en la papelera.';
    case 'material': return 'No hay insumos en la papelera.';
    default: return 'La papelera está vacía.';
  }
}

export function viewBin555(entries: readonly BinEntry555[], filter: BinFilter555, query: string): BinView555 {
  if (entries.length === 0) return { rows: [], empty: 'bin' };
  const ofKind = filter === 'all' ? [...entries] : entries.filter((entry) => entry.kind === filter);
  if (ofKind.length === 0) return { rows: [], empty: 'kind' };
  const needle = foldText555(query);
  if (!needle) return { rows: ofKind, empty: null };
  const rows = ofKind.filter((entry) => [entry.name, entry.presentationName ?? null, entry.folio, entry.recipient].some((value) => value !== null && foldText555(value).includes(needle)));
  return { rows, empty: rows.length === 0 ? 'search' : null };
}

const sessionChanged = (): never => {
  throw new Error('La sesión cambió. Vuelve a abrir la papelera.');
};

const gone = (): never => {
  throw new Error('Ya no está disponible.');
};

/**
 * Moves a client, bouquet or supply to the bin on the revision this phone has. Returns the id of the operation, which
 * Deshacer names as its predecessor.
 */
export async function moveToBin555(deps: CatalogDeps, live: () => boolean, entity: BinKind555, id: string): Promise<string> {
  if (!live()) return sessionChanged();
  const record = await deps.store.getRecord(entity, id);
  if (!record || record.deleted || isBinned555(record.fields)) return gone();
  const op = await deps.engine.update(entity, id, { binnedAt117: deps.now() }, (current) => {
    if (!live()) sessionChanged();
    if (current.deleted || isBinned555(current.fields)) gone();
  });
  return op.opId;
}

export type RestoreResult555 =
  | { status: 'pending'; opId: string }
  | { status: 'restored' }
  | { status: 'duplicate'; name: string };

/** A restore queued from this phone, named by the operation that took the record out of the bin. */
export type RestoreTrack555 = {
  opId: string;
  kind: BinKind555 | 'order' | 'quote';
  id: string;
  /** Set for an order/quote whose reversible mark lives in its sidecar (`orderMarks118` / `quoteMarks118`). */
  sidecar?: 'order' | 'quote';
  /** Set when restoring one presentation inside a material ficha: stable parent material id. */
  materialId?: string;
  /** Stable id of the retired presentation inside the material; absent for a whole-record restore. */
  presentationId?: string;
  /** Presentation-list fingerprint read with the entry. */
  fingerprint?: string;
  /** True on a phone without an account: nothing will confirm it from a server. */
  local?: boolean;
};

/** True when this restore track follows a retired presentation rather than a whole record. */
export function isPresentationBinTrack555(track: Pick<RestoreTrack555, 'presentationId'>): boolean {
  return typeof track.presentationId === 'string' && track.presentationId.length > 0;
}

/** Stable material id of a presentation track, whether it carries its parent id or a composite row id. */
export function presentationMaterialId555(track: Pick<RestoreTrack555, 'id' | 'materialId' | 'presentationId'>): string {
  const presentationId = track.presentationId as string;
  if (typeof track.materialId === 'string' && track.materialId.length > 0) return track.materialId;
  return track.id.endsWith(`:${presentationId}`) ? track.id.slice(0, -(presentationId.length + 1)) : track.id;
}

export type ReactivateTrack555 = {
  opId: string;
  kind: 'order';
  id: string;
  /** The state the order returns to; only a canonical record in it confirms the reactivation. */
  returnsTo: OrderState;
  /** True on a phone without an account: nothing will confirm it from a server. */
  local?: boolean;
};

export const REACTIVATION_CHANGED_555 = 'Los pagos de este pedido cambiaron. Vuelve a intentarlo.';

/** The order, its receipt set or the shown amount changed between the sheet and confirming: nothing was queued. */
export class ReactivationChanged555 extends Error {
  readonly entry: BinEntry555;
  constructor(entry: BinEntry555) {
    super(REACTIVATION_CHANGED_555);
    this.name = 'ReactivationChanged555';
    this.entry = entry;
  }
}

export type ReactivateResult555 =
  | { status: 'pending'; opId: string; returnsTo: OrderState }
  | { status: 'reactivated'; returnsTo: OrderState }
  | { status: 'changed'; entry: BinEntry555 };

/** What the queued restore means now, read from the store and the canonical record, never guessed from the tap. */
export type RestoreState555 =
  | { status: 'pending'; opId: string }
  | { status: 'restored' }
  | { status: 'duplicate'; name: string | null }
  | { status: 'rejected'; reason: string };

/** What the queued reactivation means now, read from the store and the canonical order, never guessed from the tap. */
export type ReactivateState555 =
  | { status: 'pending'; opId: string }
  | { status: 'reactivated' }
  | { status: 'rejected'; reason: string };

/** A public entry snapshot taken when its action is sent, while the port has not returned its operation yet. */
export type BinPendingEntry555 = {
  action: 'restore' | 'reactivate';
  entry: BinEntry555;
};

/** Texts shared by the Papelera screen and the Deshacer notice of «Mover a la papelera». */
export const restorePendingNotice555 = (name: string): string =>
  `Recuperación pendiente: ${name}. Te avisaremos cuando quede guardada.`;
export const restoredNotice555 = (name: string): string => `Recuperado: ${name}.`;
export const duplicateRestoreNotice555 = (name: string | null): string => {
  const clean = name?.trim() ?? '';
  return clean
    ? `Ya hay otra ficha igual: ${clean}. La copia sigue en la papelera.`
    : 'Ya hay otra ficha igual. La copia sigue en la papelera.';
};
export const restoreRefusalReason555 = (reason: string): string => {
  if (reason === 'duplicate_active') return duplicateRestoreNotice555(null);
  if (reason === 'forbidden') return 'Pide a una administradora que recupere la ficha.';
  if (reason === 'gone') return 'Ya no está disponible.';
  if (reason === 'conflict') return 'Otra persona cambió la ficha. Sigue en la papelera.';
  if (reason === 'scope') return 'La sesión cambió. Vuelve a abrir la papelera.';
  return 'No se pudo recuperar. La copia sigue en la papelera.';
};
/** The server refused an undo because the fifteen-minute window had passed. */
export const isLateUndoReason555 = (reason: string): boolean => /expir|late|vencid|window|plazo/i.test(reason);

/** Follow-up stored above the Papelera screen, tied to the workshop/session scope of the shell. */
export type BinTrack555 =
  | { action: 'restore'; track: RestoreTrack555; name: string; entry?: BinEntry555; undoAt?: number }
  | { action: 'reactivate'; track: ReactivateTrack555; name: string; folio: string | null; entry?: BinEntry555 };

type BinTargetId555 = Pick<BinEntry555, 'kind' | 'id'> & {
  materialId?: string;
  presentationId?: string;
};

const binEntryKey555 = (entry: Pick<BinEntry555, 'kind' | 'id' | 'materialId' | 'presentationId'>): string => (
  entry.kind === 'material' && isPresentationBinEntry555(entry)
    ? `material:${entry.materialId}:${entry.presentationId}`
    : `${entry.kind}:${entry.id}`
);

const restoreTrackTargetKey555 = (track: RestoreTrack555): string => (
  isPresentationBinTrack555(track)
    ? `material:${presentationMaterialId555(track)}:${track.presentationId}`
    : `${track.kind}:${track.id}`
);

/** Public snapshots of entries whose write is still pending, so the list can keep showing them. */
export function pendingEntries555(
  tracks: readonly BinTrack555[],
  sending: readonly BinPendingEntry555[] = [],
): BinEntry555[] {
  const entries: BinEntry555[] = [];
  const seen = new Set<string>();
  const add = (entry: BinEntry555 | undefined): void => {
    if (!entry) return;
    const key = binEntryKey555(entry);
    if (seen.has(key)) return;
    seen.add(key);
    entries.push(entry);
  };
  for (const item of tracks) add(item.entry);
  for (const item of sending) add(item.entry);
  return entries;
}

/** Loaded rows plus pending public snapshots, with no duplicate row for an entry the port still returns. */
export function withPendingEntries555(
  entries: readonly BinEntry555[],
  tracks: readonly BinTrack555[],
  sending: readonly BinPendingEntry555[] = [],
): BinEntry555[] {
  const loaded = new Set<string>();
  const unique = entries.filter((entry) => {
    const key = binEntryKey555(entry);
    if (loaded.has(key)) return false;
    loaded.add(key);
    return true;
  });
  const extra = pendingEntries555(tracks, sending).filter((entry) => !loaded.has(binEntryKey555(entry)));
  return extra.length === 0 ? unique : [...unique, ...extra];
}

export type BinTrackerState555 = {
  scope: string;
  tracks: BinTrack555[];
  status: string;
  alert: string;
};

/** A write sent from a screen whose operation id has not returned yet. */
export type BinPendingAttempt555 = {
  attemptId: string;
  action: BinPendingEntry555['action'];
  entry: BinEntry555;
};

export type BinTrackerStateWithAttempts555 = BinTrackerState555 & { attempts?: BinPendingAttempt555[] };

let attemptSeq555 = 0;
export const nextAttemptId555 = (prefix = 'attempt'): string => `${prefix}-${++attemptSeq555}`;

export const pendingAttempts555 = (state: BinTrackerState555): readonly BinPendingAttempt555[] =>
  (state as BinTrackerStateWithAttempts555).attempts ?? [];

export const pendingFromAttempts555 = (attempts: readonly BinPendingAttempt555[]): BinPendingEntry555[] =>
  attempts.map(({ action, entry }) => ({ action, entry }));

export const withPendingAttempts555 = (
  state: BinTrackerState555,
  attempts: readonly BinPendingAttempt555[],
): BinTrackerState555 => {
  const { scope, tracks, status, alert } = state;
  if (attempts.length === 0) return { scope, tracks, status, alert };
  const next: BinTrackerStateWithAttempts555 = { scope, tracks, status, alert, attempts: [...attempts] };
  return next;
};

export const stateWaitsFor555 = (
  state: BinTrackerState555,
  action: BinPendingAttempt555['action'],
  entry: BinTargetId555,
): boolean => {
  const target = binEntryKey555(entry);
  if (pendingAttempts555(state).some((item) => (
    item.action === action && binEntryKey555(item.entry) === target
  ))) return true;
  if (action === 'restore') {
    return state.tracks.some((item) => (
      item.action === 'restore' && restoreTrackTargetKey555(item.track) === target
    ));
  }
  return state.tracks.some((item) => item.action === 'reactivate' && item.track.id === entry.id);
};

const pendingOrderName555 = (folio: string | null, name: string): string => {
  const clean = folio?.trim() || name.trim();
  return clean ? `Pedido ${clean}` : 'Pedido';
};
const reactivatePendingText555 = (folio: string | null, name: string): string =>
  `Reactivación pendiente: ${pendingOrderName555(folio, name)}. Te avisaremos cuando quede confirmada.`;

export const pendingStatus555 = (tracks: readonly BinTrack555[], sending: readonly BinPendingEntry555[] = []): string => {
  const parts: string[] = [];
  const seen = new Set<string>();
  const add = (
    action: BinTrack555['action'],
    entry: BinTargetId555 & Pick<BinEntry555, 'name' | 'folio'> & { presentationName?: string },
  ): void => {
    const key = action === 'restore' ? `restore:${binEntryKey555(entry)}` : `reactivate:${entry.id}`;
    if (seen.has(key)) return;
    seen.add(key);
    parts.push(action === 'restore'
      ? restorePendingNotice555(presentationBinName555(entry))
      : reactivatePendingText555(entry.folio, entry.name));
  };
  for (const item of tracks) {
    if (item.action === 'restore') {
      const entry = item.entry;
      const label = entry && isPresentationBinEntry555(entry) ? presentationBinName555(entry) : item.name;
      const presentation = isPresentationBinTrack555(item.track);
      add('restore', {
        kind: item.track.kind,
        id: item.track.id,
        name: label,
        folio: null,
        ...(presentation
          ? { materialId: presentationMaterialId555(item.track), presentationId: item.track.presentationId }
          : {}),
      });
    } else {
      add('reactivate', {
        kind: item.track.kind, id: item.track.id, name: item.name, folio: item.folio,
      });
    }
  }
  for (const item of sending) add(item.action, item.entry);
  return parts.join(' ');
};

export const initialBinTracker555 = (scope: string): BinTrackerState555 => ({
  scope, tracks: [], status: '', alert: '',
});

/** Synchronous owner/scope transaction; returns null without writing when the scope changed or the updater refuses. */
export type BinTrackerTransact555 = (
  updater: (previous: BinTrackerState555) => BinTrackerState555 | null,
) => BinTrackerState555 | null;

/** What a screen or port needs to read and update the shell tracker without changing its scope. */
export type BinTrackerBinding555 = {
  scope: string;
  state: BinTrackerState555;
  update: (updater: (previous: BinTrackerState555) => BinTrackerState555) => void;
  /** Reads the current tracker state synchronously and commits the ref before the React state. */
  transact?: BinTrackerTransact555;
};

export const binTrackerForScope555 = (state: BinTrackerState555 | null | undefined, scope: string): BinTrackerState555 =>
  state && state.scope === scope ? state : initialBinTracker555(scope);

/** A changed session is a refusal, not a transient read failure that must stay pending. */
export function isScopeError555(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.message === 'La sesión cambió.' || error.name === 'LocalWriteScopeError';
}

/**
 * Reconciles a queued restore with the store: a failed or conflicted op is a refusal; while the op is in the outbox it
 * is pending (except on a local phone without an account, where the local write is already the truth); once the outbox
 * forgets it only an active canonical record confirms it. A discarded op whose record is still binned is a refusal.
 */
export function restoreState555(
  records: readonly LocalRecord[],
  pending: readonly PendingOp[],
  failed: readonly FailedOp[],
  conflicts: readonly Conflict[],
  track: RestoreTrack555,
): RestoreState555 {
  const presentation = isPresentationBinTrack555(track)
    ? {
        materialId: presentationMaterialId555(track),
        presentationId: track.presentationId as string,
      }
    : null;
  const recordId = presentation ? presentation.materialId : track.id;
  const record = records.find((entry) => entry.entity === track.kind && entry.id === recordId) ?? null;
  const failure = failed.find(({ op }) => op.opId === track.opId);
  if (failure) {
    if (failure.reason === 'duplicate_active') {
      const source: LocalRecord | null = failure.record && !failure.record.deleted
        ? {
            entity: failure.record.entity,
            id: failure.record.id,
            revision: failure.record.revision,
            lastOpId: failure.record.lastOpId,
            updatedBy: failure.record.updatedBy,
            seq: failure.record.seq,
            deleted: false,
            fields: failure.record.fields,
          }
        : record && isBinned555(record.fields) ? record : null;
      const duplicate = source ? activeDuplicate555(source, records) : null;
      return { status: 'duplicate', name: duplicate ? text(duplicate.fields.name) : null };
    }
    return { status: 'rejected', reason: failure.reason };
  }
  if (conflicts.some(({ opId }) => opId === track.opId)) return { status: 'rejected', reason: 'conflict' };
  if (track.sidecar) {
    const sidecarEntity = track.sidecar === 'order' ? 'orderMarks118' : 'quoteMarks118';
    const canonical = records.find((entry) => entry.entity === track.kind && entry.id === track.id) ?? null;
    const sidecar = records.find((entry) => (entry.entity as string) === sidecarEntity && entry.id === track.id) ?? null;
    if (pending.some(({ op }) => op.opId === track.opId)) {
      if (track.local && sidecar && !sidecar.deleted && !isBinned555(sidecar.fields)) return { status: 'restored' };
      return { status: 'pending', opId: track.opId };
    }
    if (!canonical || canonical.deleted) return { status: 'rejected', reason: 'gone' };
    if (!sidecar || sidecar.deleted) return { status: 'rejected', reason: 'discarded' };
    if (!isBinned555(sidecar.fields)) return { status: 'restored' };
    return { status: 'rejected', reason: 'discarded' };
  }
  const hasPresentation = (material: LocalRecord, presentationId: string): boolean | null => {
    const list = parsePresentations555(material.fields.presentations);
    if (list === null) return null;
    const target = list.map(asRecord555).find((item) => item !== null && item.id === presentationId);
    if (!target) return null;
    return !isBinnedPresentation(target);
  };
  if (pending.some(({ op }) => op.opId === track.opId)) {
    if (track.local) {
      if (presentation) {
        const material = records.find((entry) => entry.entity === 'material' && entry.id === presentation.materialId);
        if (material && !material.deleted && hasPresentation(material, presentation.presentationId) === true) {
          return { status: 'restored' };
        }
      } else if (record && !record.deleted && !isBinned555(record.fields)) return { status: 'restored' };
    }
    return { status: 'pending', opId: track.opId };
  }
  if (presentation) {
    const material = records.find((entry) => entry.entity === 'material' && entry.id === presentation.materialId) ?? null;
    if (!material || material.deleted) return { status: 'rejected', reason: 'gone' };
    const list = parsePresentations555(material.fields.presentations);
    if (list === null) return { status: 'rejected', reason: 'discarded' };
    const target = list.map(asRecord555).find((item) => item !== null && item.id === presentation.presentationId);
    if (!target) return { status: 'rejected', reason: 'gone' };
    if (!isBinnedPresentation(target)) return { status: 'restored' };
    return { status: 'rejected', reason: 'discarded' };
  }
  if (!record || record.deleted) return { status: 'rejected', reason: 'gone' };
  if (!isBinned555(record.fields)) return { status: 'restored' };
  return { status: 'rejected', reason: 'discarded' };
}

/**
 * Reconciles a queued reactivation with the store: a failed or conflicted op is a refusal; while the op is in the outbox
 * it is pending (except on a local phone without an account, where the local write is already the truth); once the
 * outbox forgets it only a canonical order in the returned state confirms it entered Agenda.
 */
export function reactivateState555(
  records: readonly LocalRecord[],
  pending: readonly PendingOp[],
  failed: readonly FailedOp[],
  conflicts: readonly Conflict[],
  track: ReactivateTrack555,
): ReactivateState555 {
  const order = records.find((entry) => entry.entity === 'order' && entry.id === track.id) ?? null;
  const failure = failed.find(({ op }) => op.opId === track.opId);
  if (failure) return { status: 'rejected', reason: failure.reason };
  if (conflicts.some(({ opId }) => opId === track.opId)) return { status: 'rejected', reason: 'conflict' };
  if (pending.some(({ op }) => op.opId === track.opId)) {
    if (track.local && order && !order.deleted && order.fields.state === track.returnsTo) return { status: 'reactivated' };
    return { status: 'pending', opId: track.opId };
  }
  if (!order || order.deleted) return { status: 'rejected', reason: 'gone' };
  if (order.fields.state === track.returnsTo && order.fields.state !== 'cancelado') return { status: 'reactivated' };
  return { status: 'rejected', reason: 'discarded' };
}

/**
 * Takes a record out of the bin. Before writing it looks for an active record it would duplicate (client by phone, or
 * by name without phone; bouquet or supply by name) and, if there is one, writes nothing. Otherwise it queues the write
 * and returns its operation: the screen shows it as pending until the server acknowledges it (restoreState555). Deshacer
 * passes the move's operation, so the server takes it from this phone without an administrator while nothing else was
 * written (m4).
 */
export async function restoreFromBin555(deps: CatalogDeps, live: () => boolean, entity: BinKind555, id: string, moveOpId?: string): Promise<RestoreResult555> {
  if (!live()) return sessionChanged();
  const records = await deps.store.listRecords();
  const record = records.find((entry) => entry.entity === entity && entry.id === id);
  if (!record || record.deleted || !isBinned555(record.fields)) return gone();
  if (record.entity === 'material' && isMergedMaterialFields555(record.fields)) {
    throw new Error(MERGED_MATERIAL_NOTICE555);
  }
  const duplicate = activeDuplicate555(record, records);
  if (duplicate) return { status: 'duplicate', name: String(duplicate.fields.name ?? '') };
  if (!live()) return sessionChanged();
  const check = (current: LocalRecord) => {
    if (!live()) sessionChanged();
    if (current.deleted || !isBinned555(current.fields)) gone();
    if (current.entity === 'material' && isMergedMaterialFields555(current.fields)) {
      throw new Error(MERGED_MATERIAL_NOTICE555);
    }
  };
  const op = moveOpId !== undefined
    ? await deps.engine.undoAfter555(entity, id, { binnedAt117: null }, moveOpId, check)
    : await deps.engine.update(entity, id, { binnedAt117: null }, check);
  return { status: 'pending', opId: op.opId };
}

/** The stable ids and read snapshot a retired presentation carries to its restore request. */
export type PresentationRestoreRequest555 = {
  materialId: string;
  presentationId: string;
  expectedRevision?: number;
  expectedFingerprint?: string;
};

/**
 * Restores one retired presentation through the same presentation-bin contract as the ficha (#609):
 * `changePresentationBin117(deps, live, { materialId, presentationId, action, expectedRevision, expectedFingerprint })`.
 * Only the material's presentation list is written; the main material record never goes to the bin or gets deleted.
 */
export async function restorePresentationFromBin555(
  deps: CatalogDeps,
  live: () => boolean,
  request: PresentationRestoreRequest555,
): Promise<RestoreResult555> {
  if (!live()) return sessionChanged();
  const result = await changePresentationBin117(deps, live, {
    materialId: request.materialId,
    presentationId: request.presentationId,
    action: 'restore',
    expectedRevision: request.expectedRevision,
    expectedFingerprint: request.expectedFingerprint,
  });
  if (result.opId === null) return { status: 'restored' };
  return { status: 'pending', opId: result.opId };
}

/** Restores the presentation represented by a bin row, using its stable ids and read revision/fingerprint. */
export async function restorePresentationEntry555(
  deps: CatalogDeps,
  live: () => boolean,
  entry: BinEntry555,
): Promise<RestoreResult555> {
  if (!isPresentationBinEntry555(entry)) throw new Error('La fila no es una presentación retirada.');
  if (!live()) return sessionChanged();
  return restorePresentationFromBin555(deps, live, {
    materialId: entry.materialId as string,
    presentationId: entry.presentationId as string,
    expectedRevision: entry.revision,
    expectedFingerprint: entry.fingerprint,
  });
}

function sameReceipts555(
  a: readonly { id: string; amountCents: number }[],
  b: readonly { id: string; amountCents: number }[],
): boolean {
  const key = (receipt: { id: string; amountCents: number }) => `${receipt.id}:${receipt.amountCents}`;
  const left = a.map(key).sort();
  const right = b.map(key).sort();
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function orderChanged555(confirmation: BinEntry555 | undefined, current: LocalRecord, target: OrderState): boolean {
  if (!confirmation) return false;
  if (typeof confirmation.state === 'string' && current.fields.state !== confirmation.state) return true;
  if (typeof confirmation.revision === 'number' && current.revision !== confirmation.revision) return true;
  if (confirmation.returnsTo != null && confirmation.returnsTo !== target) return true;
  return false;
}

function confirmationChanged555(
  confirmation: BinEntry555,
  record: LocalRecord,
  target: OrderState,
  receipts: readonly { id: string; amountCents: number }[],
  refundCents: number,
): boolean {
  if (orderChanged555(confirmation, record, target)) return true;
  if (typeof confirmation.refundCents === 'number' && refundCents !== confirmation.refundCents) return true;
  if (Array.isArray(confirmation.refundReceipts) && !sameReceipts555(confirmation.refundReceipts, receipts)) return true;
  return false;
}

/**
 * Returns a cancelled order to the state it left, with a new entry in its history; the screen waits for its canonical
 * ack. When the sheet passes its confirmation, the order state and revision, the applicable refund receipts and the
 * amount shown must still be the same before any write is queued; otherwise it throws ReactivationChanged555 with
 * the fresh entry so the sheet reopens showing the new amount. A refunded cancellation travels as one protected order
 * operation with the exact confirmed/current payment snapshot (`reactivateRefund117`), so the Worker writes every
 * reversal in the same batch and a linked phone sees none until the ack returns them. A local guest phone has no ack,
 * so the engine applies the reactivation and those same reversals atomically in its local store.
 */
export async function reactivateOrder555(
  deps: CatalogDeps,
  live: () => boolean,
  targetOrEntry: string | BinEntry555,
  expected?: BinEntry555,
): Promise<ReactivateResult555> {
  if (!live()) return sessionChanged();
  const id = typeof targetOrEntry === 'string' ? targetOrEntry : targetOrEntry.id;
  const confirmation = typeof targetOrEntry === 'string' ? expected : targetOrEntry;
  const records = await deps.store.listRecords();
  if (!live()) return sessionChanged();
  const record = records.find((entry) => entry.entity === 'order' && entry.id === id) ?? null;
  if (!record || record.deleted) return gone();
  const target = reactivationState555(record.fields);
  if (target === null) throw new Error(record.fields.anonymizedAt != null ? 'Se retiraron los datos de entrega por privacidad.' : 'Este pedido ya no se puede reactivar.');
  const payments = paymentsOf555(records);
  const refundable = record.fields.cancelOutcome === 'reembolso' ? refundablePayments555(id, payments) : [];
  const receipts = refundable.map(({ id: paymentId, amountCents }) => ({ id: paymentId, amountCents }));
  const refundCents = receipts.reduce((sum, receipt) => sum + receipt.amountCents, 0);
  if (confirmation && confirmationChanged555(confirmation, record, target, receipts, refundCents)) {
    const fresh = readBin555(records).find((entry) => entry.kind === 'order' && entry.id === id);
    if (!fresh) return gone();
    throw new ReactivationChanged555(fresh);
  }
  const at = deps.now();
  // #555 atomic refund: the Worker reverses exactly the payments confirmed/current here in the same batch as the order.
  const refundPayload = record.fields.cancelOutcome === 'reembolso'
    ? {
        confirmedCents: refundCents,
        reversals: refundable.map((payment) => ({ paymentId: payment.id, reversalId: deps.newId() })),
        effectiveDate: localDate(new Date(at)),
      }
    : undefined;
  const history = JSON.parse(String(record.fields.stateHistory ?? '[]')) as StateChange[];
  const patch: Fields = {
    state: target,
    stateHistory: JSON.stringify([...history, { from: 'cancelado', to: target, at, by: deps.author }]),
  };
  const op = await deps.engine.queueReactivation555(id, patch, (current) => {
    if (!live()) sessionChanged();
    if (current.deleted || current.fields.state !== 'cancelado' || reactivationState555(current.fields) !== target) gone();
    if (current.revision !== record.revision || orderChanged555(confirmation, current, target)) throw new Error(REACTIVATION_CHANGED_555);
  }, refundPayload);
  return { status: 'pending', opId: op.opId, returnsTo: target };
}

/**
 * The active bouquets that lose their price while this supply is in the bin (m4, vuelta 3): a recipe line or a size
 * recipe line that uses it as its own supply. A line that only lists it among its alternatives keeps its price.
 */
export function bouquetsLosingPrice555(models: readonly Model[], materialId: string): string[] {
  const uses = (lines: readonly { materialId: string }[] | undefined) => (lines ?? []).some((line) => line.materialId === materialId);
  return models
    .filter((model) => model.active && (uses(model.recipe) || model.variants.some((variant) => uses(variant.recipe117))))
    .map((model) => model.name);
}

/** What a screen needs to move one of its records to the bin and take it back with Deshacer. */
export type BinPort555 = {
  /** Returns the operation that moved it, for Deshacer. */
  move: (entity: BinKind555, id: string) => Promise<string>;
  /** Deshacer right after moving; throws with the text to show when it cannot. Returns the queued restore to await. */
  undo: (entity: BinKind555, id: string, moveOpId: string) => Promise<RestoreResult555 | void>;
  /** Reconciles a queued undo against the store, same as the Papelera screen: pending, confirmed, duplicate or refused. */
  restoreState?: (track: RestoreTrack555) => Promise<RestoreState555>;
  /** Shell tracker that keeps a queued undo pending across screens, tied to the workshop/session scope. */
  tracker?: BinTrackerBinding555;
  /** Names of the active bouquets left to review when this supply goes to the bin (M3). */
  affected: (entity: BinKind555, id: string) => string[];
  /** Only an administrator recovers from the bin; anyone else is told so on the sheet (m6). */
  admin: boolean;
};

/** What the Papelera screen reads and writes. */
export type BinScreenPort555 = {
  load: () => Promise<BinEntry555[]>;
  /** An administrator recovers and reactivates; anyone else reads the bin with the text that asks for one. */
  admin: boolean;
  restore: (entry: BinEntry555) => Promise<RestoreResult555>;
  /** Reconciles a queued restore against the store: pending, confirmed, duplicate or refused. */
  restoreState?: (track: RestoreTrack555) => Promise<RestoreState555>;
  /** Confirms with the entry snapshot shown in the sheet: state, revision, receipts and displayed amount. */
  reactivate: (entry: BinEntry555) => Promise<ReactivateResult555>;
  /** Reconciles a queued reactivation against the store: pending, confirmed or refused. */
  reactivateState?: (track: ReactivateTrack555) => Promise<ReactivateState555>;
};
