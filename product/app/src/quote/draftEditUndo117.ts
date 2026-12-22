import { trimDecimal } from '../../../shared/src/domain/catalog';
import { Rational } from '../../../shared/src/domain/rational';
import { changePair117 } from '../../../shared/src/domain/quote-options117';
import type { Row117 } from '../../../shared/src/domain/recipe-edit117';
import { discountState117, reconcileDiscountV2_117, undoAppliedDiscount117 } from './discountV2_117';
import type { Binding117, Catalog117 } from './openEditor117';
import { recipeQuantityUnit117 } from './repository';

type DraftEdit117 = { option: string; label: string } & (
  | { kind: 'discountApplied'; previous: Binding117 }
  | { kind: 'supplyAdded'; rowId: string; added: Rational }
);

const draftEdits = new WeakMap<Binding117, DraftEdit117>();
const zero = Rational.of(0);

export function draftEditNotice117(binding: Binding117 | null): DraftEdit117 | undefined {
  return binding ? draftEdits.get(binding) : undefined;
}

export function rememberDiscountApplication117(before: Binding117, after: Binding117, ctx: Catalog117): void {
  const discount = discountState117(after, ctx, after.pair.scope);
  if (!discount || discount.amountCents === null) return;
  const amount = (discount.amountCents / 100).toLocaleString('es-MX', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  draftEdits.set(after, {
    kind: 'discountApplied', option: after.pair.scope.option, previous: before,
    label: `Descuento de $${amount} aplicado.`,
  });
}

export function rememberSupplyAddition117(before: Binding117, after: Binding117): boolean {
  const option = after.pair.scope.option;
  const rows = before.pair.parts.find(part => part.id === option)?.recipe.rows;
  const nextRows = after.pair.parts.find(part => part.id === option)?.recipe.rows;
  if (!rows || !nextRows) return false;
  const prior = new Map(rows.map(row => [row.id, row.line.qty]));
  const changed = nextRows.filter(row => row.line.qty !== prior.get(row.id));
  const row = changed[0];
  if (changed.length !== 1 || !row) return false;
  const total = Rational.fromDecimal(row.line.qty);
  const added = total.sub(Rational.fromDecimal(prior.get(row.id) ?? '0'));
  if (added.compare(zero) <= 0) return false;
  const quantity = trimDecimal(row.line.qty);
  const unit = recipeQuantityUnit117(row.line, Number(quantity));
  const missing = row.line.packagePriceCents === 0 ? ' Falta su costo.' : '';
  draftEdits.set(after, {
    kind: 'supplyAdded', option, rowId: row.id, added,
    label: `${row.line.name}: ${quantity} ${unit} en la receta.${missing}`,
  });
  return true;
}

export function carryDraftEdit117(before: Binding117, after: Binding117): DraftEdit117['kind'] | null {
  const receipt = draftEdits.get(before);
  const part = receipt && after.pair.parts.find(item => item.id === receipt.option);
  if (!receipt || !part) return null;
  if (receipt.kind === 'supplyAdded') {
    const row = part.recipe.rows.find(item => item.id === receipt.rowId);
    if (!row || Rational.fromDecimal(row.line.qty).compare(receipt.added) < 0) return null;
  } else if (!after.discountV2?.v2?.[receipt.option]) {
    return null;
  }
  draftEdits.set(after, receipt);
  return receipt.kind;
}

export function undoDraftEdit117(binding: Binding117, ctx: Catalog117): Binding117 | null {
  const receipt = draftEdits.get(binding);
  if (!receipt) return null;
  const active = binding.pair.scope.option;
  const pair = active === receipt.option ? binding.pair
    : changePair117(binding.pair, binding.pair.scope, { kind: 'choose', id: receipt.option });
  if (!pair) return null;
  let next: Binding117 | null;
  if (receipt.kind === 'discountApplied') {
    next = undoAppliedDiscount117({ ...binding, pair }, ctx, receipt.previous);
  } else {
    const part = pair.parts.find(item => item.id === receipt.option);
    const row = part?.recipe.rows.find(item => item.id === receipt.rowId);
    if (!part || !row) return null;
    const remaining = Rational.fromDecimal(row.line.qty).sub(receipt.added);
    if (remaining.compare(zero) < 0) return null;
    const rows = part.recipe.rows.flatMap((item): Row117[] => {
      if (item.id !== receipt.rowId) return [item];
      return remaining.isZero() ? [] : [{ ...item, line: { ...item.line, qty: trimDecimal(remaining.toFixed(7)) } }];
    });
    const revision = part.recipe.scope.revision + 1;
    if (!Number.isSafeInteger(revision)) return null;
    const recipe = { rows, scope: { ...part.recipe.scope, revision } };
    const updated = changePair117(pair, pair.scope, { kind: 'resize', size: part.size, status: part.status, recipe });
    next = updated && reconcileDiscountV2_117({ ...binding, pair: updated }, ctx);
  }
  if (!next || next.pair.scope.option === active) return next;
  const restored = changePair117(next.pair, next.pair.scope, { kind: 'choose', id: active });
  return restored ? { ...next, pair: restored } : null;
}
