export interface SentOptionInput {
  optionId: string;
  variantId: string;
  priceCents: number;
}

export interface SentOption {
  readonly optionId: string;
  readonly variantId: string;
  readonly priceCents: number;
}

export interface SendInput {
  workshopId: string;
  proposalId: string;
  versionId: string;
  options: readonly SentOptionInput[];
}

export interface Sent {
  readonly workshopId: string;
  readonly proposalId: string;
  readonly versionId: string;
  readonly options: readonly SentOption[];
  readonly accepted: SentOption | null;
}

export interface SentSelection {
  workshopId: string;
  proposalId: string;
  versionId: string;
  optionId: string;
  variantId: string;
}

export interface Reservation {
  readonly proposalId: string;
  readonly versionId: string;
  readonly folio: string;
  readonly deviceId: string;
  readonly operationId: string;
  readonly orderId: string | null;
  readonly cancelled: boolean;
  readonly accepted: SentOption | null;
  readonly options: readonly SentOption[];
}

export interface Book {
  readonly workshopId: string;
  readonly reservations: readonly Reservation[];
}

function fail(message = "invalid"): never {
  throw new Error(message);
}

function id(value: unknown): string {
  if (typeof value !== "string" || value.length === 0 || value.trim() !== value) {
    fail();
  }
  return value;
}

function frozenOption(option: SentOption): SentOption {
  const optionId = id(option.optionId);
  const variantId = id(option.variantId);
  const priceCents = option.priceCents;
  if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
    fail("price");
  }
  return Object.freeze({ optionId, variantId, priceCents });
}

function sameOption(left: SentOption, right: SentOption): boolean {
  return left.optionId === right.optionId &&
    left.variantId === right.variantId &&
    left.priceCents === right.priceCents;
}

function sameOptions(left: readonly SentOption[], right: readonly SentOption[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let i = 0; i < left.length; i++) {
    const leftOption = left[i];
    const rightOption = right[i];
    if (leftOption === undefined || rightOption === undefined) {
      return false;
    }
    if (!sameOption(leftOption, rightOption)) {
      return false;
    }
  }
  return true;
}



const freezeBook = (workshopId: string, reservations: readonly Reservation[]): Book =>
  Object.freeze({ workshopId, reservations: Object.freeze(reservations.slice()) });

export function send(input: SendInput): Sent {
  const workshopId = id(input.workshopId);
  const proposalId = id(input.proposalId);
  const versionId = id(input.versionId);
  if (!Array.isArray(input.options) || input.options.length === 0) {
    fail("options");
  }
  const options: SentOption[] = [];
  const optionIds = new Set<string>();
  for (let i = 0; i < input.options.length; i++) {
    const raw = input.options[i];
    if (raw === undefined || !Object.hasOwn(input.options, i)) {
      fail("dense");
    }
    const option = frozenOption(raw);
    if (optionIds.has(option.optionId)) {
      fail("optionId");
    }
    optionIds.add(option.optionId);
    options.push(option);
  }
  return Object.freeze({
    workshopId,
    proposalId,
    versionId,
    options: Object.freeze(options),
    accepted: null,
  });
}

export function accept(current: Sent, selection: SentSelection): Sent {
  const workshopId = id(selection.workshopId);
  const proposalId = id(selection.proposalId);
  const versionId = id(selection.versionId);
  const optionId = id(selection.optionId);
  const variantId = id(selection.variantId);
  if (
    workshopId !== current.workshopId ||
    proposalId !== current.proposalId ||
    versionId !== current.versionId
  ) {
    fail("scope");
  }
  const option = current.options.find(
    candidate => candidate.optionId === optionId && candidate.variantId === variantId,
  );
  if (!option) {
    fail("option");
  }
  if (current.accepted !== null) {
    if (sameOption(current.accepted, option)) {
      return current;
    }
    fail("accepted");
  }
  return Object.freeze({
    workshopId: current.workshopId,
    proposalId: current.proposalId,
    versionId: current.versionId,
    options: current.options,
    accepted: option,
  });
}

export function copy(current: Sent, proposalId: string, versionId: string): Sent {
  const p = id(proposalId);
  const v = id(versionId);
  if (p === current.proposalId || v === current.versionId) {
    fail("keys");
  }
  return send({
    workshopId: current.workshopId,
    proposalId: p,
    versionId: v,
    options: current.options,
  });
}

export function book(workshopId: string): Book {
  return freezeBook(id(workshopId), []);
}

export function reserve(bookState: Book, sent: Sent, deviceId: string, operationId: string, folio: string): Book {
  const device = id(deviceId);
  const operation = id(operationId);
  const fol = id(folio);
  const workshopId = id(sent.workshopId);
  if (bookState.workshopId !== workshopId) {
    fail("workshop");
  }
  const op = bookState.reservations.find(r => r.deviceId === device && r.operationId === operation);
  if (op) {
    if (op.proposalId !== sent.proposalId || op.versionId !== sent.versionId || op.folio !== fol) {
      fail("operation");
    }
    if (!sameOptions(sent.options, op.options)) {
      fail("snapshot");
    }
    return bookState;
  }
  if (bookState.reservations.some(r => r.proposalId === sent.proposalId && r.versionId === sent.versionId)) {
    fail("quote");
  }
  if (bookState.reservations.some(r => r.folio === fol)) {
    fail("folio");
  }
  const options = send(sent).options;
  const entry: Reservation = Object.freeze({
    proposalId: sent.proposalId,
    versionId: sent.versionId,
    folio: fol,
    deviceId: device,
    operationId: operation,
    orderId: null,
    cancelled: false,
    accepted: null,
    options,
  });
  return freezeBook(bookState.workshopId, [...bookState.reservations, entry]);
}

export function link(bookState: Book, sent: Sent, orderId: string): Book {
  const order = id(orderId);
  const workshopId = id(sent.workshopId);
  if (bookState.workshopId !== workshopId) {
    fail("workshop");
  }
  const accepted = sent.accepted;
  if (accepted === null) {
    fail("accepted");
  }
  const option = sent.options.find(candidate => sameOption(candidate, accepted));
  if (!option) {
    fail("accepted");
  }
  const entry = bookState.reservations.find(
    r => r.proposalId === sent.proposalId && r.versionId === sent.versionId,
  );
  if (!entry) {
    fail("reservation");
  }
  if (!sameOptions(sent.options, entry.options)) {
    fail("snapshot");
  }
  if (entry.cancelled) {
    fail("cancelled");
  }
  if (entry.orderId !== null) {
    if (entry.orderId !== order) {
      fail("order");
    }
    if (entry.accepted === null || !sameOption(entry.accepted, option)) {
      fail("accepted");
    }
    return bookState;
  }
  if (bookState.reservations.some(r => r.orderId === order)) {
    fail("order-used");
  }
  const chosen = frozenOption(option);
  const reservations = bookState.reservations.map(r =>
    r === entry ? Object.freeze({ ...r, orderId: order, accepted: chosen }) : r,
  );
  return freezeBook(bookState.workshopId, reservations);
}

export function cancel(bookState: Book, sent: Sent): Book {
  const workshopId = id(sent.workshopId);
  if (bookState.workshopId !== workshopId) {
    fail("workshop");
  }
  const entry = bookState.reservations.find(
    r => r.proposalId === sent.proposalId && r.versionId === sent.versionId,
  );
  if (!entry) {
    fail("reservation");
  }
  if (!sameOptions(sent.options, entry.options)) {
    fail("snapshot");
  }
  if (entry.cancelled) {
    fail("cancelled");
  }
  const reservations = bookState.reservations.map(r =>
    r === entry ? Object.freeze({ ...r, cancelled: true }) : r,
  );
  return freezeBook(bookState.workshopId, reservations);
}
