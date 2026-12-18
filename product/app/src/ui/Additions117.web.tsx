import * as React from 'react';
import { checkChoices545, choices545, detailSource545 } from '../order/additions117';
import type { Agreed117 } from '../order/bookingRules117';
import { money117 } from '../quote/publicCard117';
import type { Catalog117 } from '../quote/openEditor117';
import { extrasCents545, normalizeExtras545 } from '../../../shared/src/domain/additions117';
import type { Extra545 } from '../../../shared/src/domain/additions117';
import { unitCostCents } from '../../../shared/src/domain/material-presentations';
import { localDate } from '../../../shared/src/domain/quote';

const STYLE117 = `
.answer117 .extra117 {
  min-width: 0;
}
.answer117 .extra117 *,
.answer117 .extra117 *::before,
.answer117 .extra117 *::after {
  box-sizing: border-box;
}
.answer117 .extra117 [hidden] {
  display: none !important;
}
.answer117 .extra117 .extra117-title {
  margin: 0;
  font-size: 1.125rem;
  line-height: 1.3;
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  color: var(--ink, #183551);
}
.answer117 .extra117 .extra117-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.answer117 .extra117 .extra117-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  border: 1px solid #6b7c8f;
  border-radius: 8px;
  background: var(--card, #ffffff);
  color: var(--ink, #183551);
}
.answer117 .extra117 .extra117-row-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1 1 180px;
  min-width: 0;
}
.answer117 .extra117 .extra117-row-label {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.answer117 .extra117 .extra117-row-amount {
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.answer117 .extra117 .extra117-row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.answer117 .extra117 .extra117-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.answer117 .extra117 .extra117-btn,
.answer117 .extra117 .extra117-mini,
.answer117 .extra117 .extra117-close,
.answer117 .extra117 .extra117-preset,
.answer117 .extra117 .extra117-choice {
  min-height: 48px;
  border-radius: 6px;
  font: inherit;
  cursor: pointer;
}
.answer117 .extra117 .extra117-link {
  display: inline-flex;
  flex-wrap: wrap;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 0 1 auto;
  min-width: 48px;
  min-height: 48px;
  padding: 10px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--ink, #183551);
  font: inherit;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  text-decoration: underline;
  cursor: pointer;
}
.answer117 .extra117 .extra117-plus {
  display: inline-block;
  flex: 0 0 auto;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1;
  text-decoration: none;
}
.answer117 .extra117 .extra117-remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 48px;
  width: 48px;
  height: 48px;
  min-width: 48px;
  min-height: 48px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--ink, #183551);
  font: inherit;
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
}
.answer117 .extra117 .extra117-row-label-link {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  align-self: flex-start;
  min-width: 48px;
  min-height: 48px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--ink, #183551);
  font: inherit;
  font-weight: 600;
  line-height: 1.25;
  text-align: left;
  text-decoration: underline;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.answer117 .extra117 .extra117-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 1 1 170px;
  min-width: 0;
  padding: 12px 16px;
  border: 1px solid var(--button, #204766);
  background: var(--button, #204766);
  color: var(--button-ink, #ffffff);
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
}
.answer117 .extra117 .extra117-mini {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  padding: 10px 14px;
  border: 1px solid #6b7c8f;
  background: var(--card, #ffffff);
  color: var(--ink, #183551);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.2;
}
.answer117 .extra117 .extra117-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 48px;
  width: 48px;
  height: 48px;
  padding: 0;
  border: 1px solid #6b7c8f;
  background: var(--card, #ffffff);
  color: var(--ink, #183551);
  font-size: 1.5rem;
  line-height: 1;
}
.answer117 .extra117 .extra117-btn:disabled,
.answer117 .extra117 .extra117-mini:disabled,
.answer117 .extra117 .extra117-close:disabled,
.answer117 .extra117 .extra117-preset:disabled,
.answer117 .extra117 .extra117-choice:disabled,
.answer117 .extra117 .extra117-input:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.answer117 .extra117 .extra117-check input:focus-visible,
.answer117 .extra117 .extra117-btn:focus-visible,
.answer117 .extra117 .extra117-mini:focus-visible,
.answer117 .extra117 .extra117-close:focus-visible,
.answer117 .extra117 .extra117-preset:focus-visible,
.answer117 .extra117 .extra117-choice:focus-visible,
.answer117 .extra117 .extra117-input:focus-visible {
  outline: 3px solid #155eef;
  outline-offset: 2px;
}
.answer117 .extra117 .extra117-dialog {
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: 100%;
  height: 100%;
  max-height: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  overflow: hidden;
}
.answer117 .extra117 .extra117-dialog[open] {
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.answer117 .extra117 .extra117-dialog::backdrop {
  background: rgba(10, 25, 40, 0.55);
}
.answer117 .extra117 .extra117-dialog-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  max-width: 560px;
  max-height: min(92dvh, 760px);
  overflow: auto;
  padding: 20px;
  padding-left: max(20px, env(safe-area-inset-left, 0px));
  padding-right: max(20px, env(safe-area-inset-right, 0px));
  padding-bottom: max(20px, env(safe-area-inset-bottom, 0px));
  border: 1px solid #6b7c8f;
  border-radius: 16px 16px 0 0;
  background: var(--paper, #fffbf2);
  color: var(--ink, #183551);
  box-shadow: 0 -8px 28px rgba(10, 25, 40, 0.24);
}
.answer117 .extra117 .extra117-dialog-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}
.answer117 .extra117 .extra117-dialog-title {
  flex: 1 1 180px;
  margin: 0;
  min-width: 0;
  font-size: 1.125rem;
  line-height: 1.3;
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
}
.answer117 .extra117 .extra117-dialog-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.answer117 .extra117 .extra117-dialog-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  min-width: 0;
}
.answer117 .extra117 .extra117-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-weight: 600;
}
.answer117 .extra117 .extra117-check {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  font-weight: 600;
  cursor: pointer;
}
.answer117 .extra117 .extra117-check input {
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  accent-color: var(--button, #204766);
  outline: 2px solid var(--ink, #183551);
  outline-offset: 1px;
}
.answer117 .extra117 .extra117-input {
  width: 100%;
  min-width: 0;
  min-height: 48px;
  padding: 10px 12px;
  border: 1px solid #6b7c8f;
  border-radius: 6px;
  background: #ffffff;
  color: var(--ink, #183551);
  font: inherit;
  font-size: 1rem;
  line-height: 1.3;
}
.answer117 .extra117 .extra117-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.answer117 .extra117 .extra117-preset {
  min-width: 48px;
  padding: 8px 12px;
  border: 1px solid #6b7c8f;
  background: #ffffff;
  color: var(--ink, #183551);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.2;
}
.answer117 .extra117 .extra117-choice-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.answer117 .extra117 .extra117-choice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid #6b7c8f;
  background: #ffffff;
  color: var(--ink, #183551);
  text-align: left;
}
.answer117 .extra117 .extra117-choice-text {
  display: flex;
  flex-direction: column;
  flex: 1 1 140px;
  min-width: 0;
}
.answer117 .extra117 .extra117-choice strong {
  margin-left: auto;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.answer117 .extra117 .extra117-thumb {
  flex: 0 0 auto;
  width: 48px;
  height: 48px;
  object-fit: cover;
  border: 1px solid #6b7c8f;
  border-radius: 6px;
}
.answer117 .extra117 .extra117-status {
  min-height: 1.5em;
  font-weight: 600;
}
.answer117 .extra117 .extra117-error {
  color: #9b1c1c;
  font-weight: 600;
  overflow-wrap: anywhere;
}
@media (min-width: 640px) {
  .answer117 .extra117 .extra117-dialog[open] {
    align-items: center;
  }
  .answer117 .extra117 .extra117-dialog-card {
    max-height: min(88dvh, 760px);
    padding: 20px;
    border-radius: 12px;
    box-shadow: 0 14px 44px rgba(10, 25, 40, 0.28);
  }
}
`;

type DialogState117 = { mode: 'bouquet' } | { mode: 'detail'; index: number | null };
type DetailExtra117 = Extract<Extra545, { kind: 'detail' }>;
type ModelExtra117 = Extract<Extra545, { kind: 'model' }>;

function supplyNames117(ctx: Catalog117): string[] {
  return Array.from(ctx.data.supplies.values())
    .filter((supply) => supply.active && !supply.pending && supply.applyFactor === false)
    .map((supply) => supply.name);
}
function collectSuggestions117(ctx: Catalog117, extras: readonly Extra545[], ideas: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (raw: string): void => {
    const value = raw.trim();
    if (value.length === 0) return;
    const key = value.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    out.push(value);
  };
  for (const extra of extras) {
    if (extra.kind === 'detail') add(extra.name);
  }
  for (const name of supplyNames117(ctx)) add(name);
  for (const name of ideas) add(name);
  return out;
}

function safePhoto117(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (value.startsWith('blob:')) return value;
  if (/^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(value)) return value;
  return null;
}

function photoFor117(ctx: Catalog117, id: string): string | null {
  const photos = ctx.data.photos;
  if (photos === undefined) return null;
  return safePhoto117(photos.get(id));
}

function moneyOrZero117(cents: number): string {
  return money117(Number.isFinite(cents) ? cents : 0);
}

function parseQty117(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d{1,3}$/.test(value)) return null;
  const qty = Number(value);
  if (!Number.isInteger(qty) || qty < 1 || qty > 999) return null;
  return qty;
}

function parseCents117(raw: string): number | null {
  const value = raw.trim();
  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(value)) return null;
  const parts = value.split('.');
  const wholePart = parts[0];
  if (wholePart === undefined) return null;
  const fractionPart = parts[1] ?? '';
  const whole = Number(wholePart);
  if (!Number.isSafeInteger(whole) || whole < 0 || whole > 999999) return null;
  const fraction = Number((fractionPart + '00').slice(0, 2));
  if (!Number.isSafeInteger(fraction)) return null;
  const cents = whole * 100 + fraction;
  if (!Number.isSafeInteger(cents) || cents > 99999900) return null;
  return cents;
}

function centsToDecimal117(cents: number): string {
  const whole = Math.floor(cents / 100);
  const fraction = cents % 100;
  return `${whole}.${String(fraction).padStart(2, '0')}`;
}

function rowInfo117(
  extra: Extra545,
  aName: string,
  aSize: string,
  baseCents: number,
): { label: string; amount: string } {
  if (extra.kind === 'same') {
    const size = aSize.trim();
    return {
      label: `Otro igual · ${aName}${size.length > 0 ? ` · ${size}` : ''}`,
      amount: moneyOrZero117(baseCents),
    };
  }
  if (extra.kind === 'model') {
    return {
      label: `${extra.name} · ${extra.size}`,
      amount: moneyOrZero117(extra.price),
    };
  }
  const baseUnit = extra.unit.length > 0 ? extra.unit : 'pieza';
  const unitLabel = extra.qty === 1 || baseUnit.endsWith('s') ? baseUnit : `${baseUnit}s`;
  return {
    label: `${extra.name} · ${extra.qty} ${unitLabel}`,
    amount: extra.free ? 'De regalo' : moneyOrZero117(extra.qty * extra.price),
  };
}

export function Additions117({
  ctx,
  a,
  extras,
  busy,
  ideas,
  onChange,
}: {
  ctx: Catalog117;
  a: Agreed117;
  extras: Extra545[];
  busy: boolean;
  ideas: string[];
  onChange: (extras: Extra545[]) => void;
}): React.ReactElement {
  const baseCents = Number(a.snapshot.itemsCents);
  const models = React.useMemo<ModelExtra117[]>(() => choices545(ctx), [ctx]);
  const suggestions = React.useMemo<string[]>(() => collectSuggestions117(ctx, extras, ideas), [ctx, extras, ideas]);

  const [dialog, setDialog] = React.useState<DialogState117 | null>(null);
  const [name, setName] = React.useState('');
  const [qtyText, setQtyText] = React.useState('1');
  const [priceText, setPriceText] = React.useState('');
  const [free, setFree] = React.useState(false);
  const [error, setError] = React.useState('');
  const [undo, setUndo] = React.useState<Extra545[] | null>(null);

  const dialogRef = React.useRef<HTMLDialogElement | null>(null);
  const openerRef = React.useRef<HTMLElement | null>(null);

  const titleId = 'additions117-dialog-title';
  const ideasId = 'additions117-extra-ideas';

  let existing: DetailExtra117 | undefined;
  let editIndex: number | null = null;
  if (dialog?.mode === 'detail' && dialog.index !== null) {
    const item = extras[dialog.index];
    if (item !== undefined && item.kind === 'detail') {
      existing = item;
      editIndex = dialog.index;
    }
  }

  const detailName = name.trim();
  const detailSource = detailSource545(ctx, detailName);
  const unit = detailSource.unit.length > 0 ? detailSource.unit : 'pieza';
  function changeDetailName545(next: string): void {
    setName(next);
    try {
      const materialId = detailSource545(ctx, next.trim()).materialId;
      if (materialId === null) {
        setPriceText('');
        return;
      }
      const supply = ctx.data.supplies.get(materialId);
      if (supply === undefined) {
        setPriceText('');
        return;
      }
      const seasonPriceCents = supply.seasonPriceCents;
      const packagePriceCents =
        seasonPriceCents != null &&
        (supply.seasonUntil117 == null || supply.seasonUntil117 >= localDate(new Date()))
          ? seasonPriceCents
          : supply.packagePriceCents;
      const unitCents = unitCostCents({ packagePriceCents, unitsPerPackage: supply.unitsPerPackage });
      setPriceText(centsToDecimal117(unitCents));
    } catch {
      setPriceText('');
    }
  }
  const quantityUnit = unit.endsWith('s') ? unit : `${unit}s`;
  const parsedPrice = free ? 0 : parseCents117(priceText);
  const parsedQty = parseQty117(qtyText);
  const amountText = free
    ? 'De regalo · Sin cargo'
    : parsedPrice !== null && parsedPrice > 0 && parsedQty !== null
      ? `Se suma al pedido · ${moneyOrZero117(parsedPrice * parsedQty)}`
      : '';

  React.useEffect(() => {
    if (dialog !== null) {
      const element = dialogRef.current;
      if (element !== null && !element.open) {
        element.showModal();
        const focusTarget =
          element.querySelector<HTMLElement>('[data-autofocus="true"]') ??
          element.querySelector<HTMLElement>('input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled])');
        focusTarget?.focus();
      }
      return;
    }
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener !== null && opener.isConnected) opener.focus();
  }, [dialog]);

  function closeDialog(): void {
    const element = dialogRef.current;
    if (element !== null && element.open) element.close();
    setDialog(null);
    setError('');
  }

  function commit(next: Extra545[]): boolean {
    if (busy) return false;
    const normalized = normalizeExtras545(next);
    if (normalized === null) {
      setError('Revisa los datos del detalle.');
      return false;
    }
    if (!checkChoices545(ctx, normalized)) {
      setError('Esta selección ya no está disponible.');
      return false;
    }
    const total = extrasCents545(normalized, baseCents);
    if (!Number.isFinite(total) || !Number.isInteger(total) || total < 0) {
      setError('El importe no es válido.');
      return false;
    }
    const snapshot = normalizeExtras545(extras);
    onChange(normalized);
    setUndo(snapshot);
    setError('');
    return true;
  }

  function openBouquet(trigger: HTMLElement): void {
    if (busy) return;
    openerRef.current = trigger;
    setError('');
    setDialog({ mode: 'bouquet' });
  }

  function openDetail(index: number | null, trigger: HTMLElement): void {
    if (busy) return;
    let item: DetailExtra117 | undefined;
    if (index !== null) {
      const found = extras[index];
      if (found === undefined || found.kind !== 'detail') return;
      item = found;
    }
    openerRef.current = trigger;
    setName(item?.name ?? '');
    setQtyText(String(item?.qty ?? 1));
    setPriceText(item !== undefined && item.price > 0 ? centsToDecimal117(item.price) : '');
    setFree(item?.free ?? false);
    setError('');
    setDialog({ mode: 'detail', index: item !== undefined && index !== null ? index : null });
  }

  function addChoice(extra: Extra545): void {
    if (busy) return;
    if (commit([...extras, extra])) closeDialog();
  }

  function removeAt(index: number): void {
    if (busy) return;
    if (extras[index] === undefined) return;
    commit(extras.filter((_, itemIndex) => itemIndex !== index));
  }

  function undoLast(): void {
    if (busy || undo === null) return;
    const normalized = normalizeExtras545(undo);
    if (normalized === null || !checkChoices545(ctx, normalized)) {
      setUndo(null);
      return;
    }
    const total = extrasCents545(normalized, baseCents);
    if (!Number.isFinite(total) || !Number.isInteger(total) || total < 0) {
      setUndo(null);
      return;
    }
    onChange(normalized);
    setUndo(null);
    setError('');
  }

  function saveDetail(): void {
    if (busy) return;
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      setError('Escribe el nombre del detalle.');
      return;
    }
    const qty = parseQty117(qtyText);
    if (qty === null) {
      setError('Usa una cantidad de 1 a 999.');
      return;
    }
    let priceCents = 0;
    if (!free) {
      const parsed = parseCents117(priceText);
      if (parsed === null || parsed <= 0) {
        setError('Anota el precio o elige ofrecerlo como regalo.');
        return;
      }
      priceCents = parsed;
    }
    const source = detailSource545(ctx, trimmedName);
    const detail: DetailExtra117 = {
      kind: 'detail',
      name: trimmedName,
      qty,
      price: priceCents,
      free,
      materialId: source.materialId,
      unit: source.unit.length > 0 ? source.unit : 'pieza',
    };
    const next: Extra545[] =
      editIndex === null
        ? [...extras, detail]
        : extras.map((item, index) => (index === editIndex ? detail : item));
    if (commit(next)) closeDialog();
  }

  return (
    <section className="panel stack extra117" aria-labelledby="additions117-title">
      <style>{STYLE117}</style>

      <h3 id="additions117-title" className="extra117-title">
        Ramos y detalles
      </h3>

      {extras.length > 0 ? (
        <ul className="extra117-list">
          {extras.map((extra, index) => {
            const info = rowInfo117(extra, a.name, a.size, baseCents);
            const key =
              extra.kind === 'same'
                ? `same-${index}`
                : extra.kind === 'model'
                  ? `model-${extra.id}-${extra.size}-${index}`
                  : `detail-${extra.name}-${index}`;
            return (
              <li className="extra117-row" key={key}>
                <span className="extra117-row-text">
                  {extra.kind === 'detail' ? (
                    <button
                      type="button"
                      className="extra117-row-label extra117-row-label-link"
                      onClick={(event) => openDetail(index, event.currentTarget)}
                      disabled={busy}
                      aria-label={`Editar ${extra.name}`}
                    >
                      {info.label}
                    </button>
                  ) : (
                    <span className="extra117-row-label">{info.label}</span>
                  )}
                  <span className="extra117-row-amount">{info.amount}</span>
                </span>
                <span className="extra117-row-actions">
                  <button
                    type="button"
                    data-testid="extra-remove"
                    className="extra117-remove"
                    onClick={() => removeAt(index)}
                    disabled={busy}
                    aria-label={`Quitar ${info.label}`}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className="extra117-actions">
        <button
          type="button"
          data-testid="extra-add-bouquet"
          className="extra117-link"
          onClick={(event) => openBouquet(event.currentTarget)}
          disabled={busy}
        >
          <span className="extra117-plus" aria-hidden="true">+</span>
          Otro ramo
        </button>
        <button
          type="button"
          data-testid="extra-add-detail"
          className="extra117-link"
          onClick={(event) => openDetail(null, event.currentTarget)}
          disabled={busy}
        >
          <span className="extra117-plus" aria-hidden="true">+</span>
          Añadir un detalle
        </button>
        {undo !== null ? (
          <button
            type="button"
            data-testid="extra-undo"
            className="extra117-mini"
            onClick={undoLast}
            disabled={busy}
          >
            Deshacer
          </button>
        ) : null}
      </div>

      {dialog === null && error.length > 0 ? (
        <div role="alert" className="extra117-error">
          {error}
        </div>
      ) : null}

      {dialog !== null ? (
        <dialog
          ref={dialogRef}
          className="extra117-dialog"
          aria-labelledby={titleId}
          aria-modal="true"
          onCancel={(event) => {
            event.preventDefault();
            closeDialog();
          }}
          onClose={() => {
            if (dialog !== null) {
              setDialog(null);
              setError('');
            }
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div className="extra117-dialog-card">
            <div className="extra117-dialog-head">
              <h2 id={titleId} className="extra117-dialog-title">
                {dialog.mode === 'bouquet'
                  ? 'Otro ramo para este pedido'
                  : editIndex !== null
                    ? 'Editar detalle'
                    : 'Añadir un detalle'}
              </h2>
              <button
                type="button"
                className="extra117-close"
                onClick={closeDialog}
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            {dialog.mode === 'bouquet' ? (
              <div className="extra117-choice-list">
                <button
                  type="button"
                  data-testid="extra-same"
                  data-autofocus="true"
                  className="extra117-choice"
                  onClick={() => addChoice({ kind: 'same' })}
                  disabled={busy}
                >
                  <span className="extra117-choice-text">
                    <b>Otro igual · {a.name}</b>
                    <span>{a.size}</span>
                  </span>
                  <strong>{moneyOrZero117(baseCents)}</strong>
                </button>

                {models.map((model, index) => {
                  const photo = photoFor117(ctx, model.id);
                  return (
                    <button
                      key={`${model.id}-${model.size}-${index}`}
                      type="button"
                      data-testid="extra-model"
                      className="extra117-choice"
                      onClick={() => addChoice(model)}
                      disabled={busy}
                    >
                      {photo !== null ? <img className="extra117-thumb" src={photo} alt="" /> : null}
                      <span className="extra117-choice-text">
                        <b>{model.name}</b>
                        <span>{model.size}</span>
                      </span>
                      <strong>{moneyOrZero117(model.price)}</strong>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="extra117-dialog-form">
                <label className="extra117-field">
                  Detalle o paquete
                  <input
                    className="extra117-input"
                    data-testid="extra-name"
                    data-autofocus="true"
                    list={ideasId}
                    maxLength={64}
                    placeholder="Ej. Rosa tejida"
                    value={name}
                    onChange={(event) => {
                      changeDetailName545(event.currentTarget.value);
                      if (error.length > 0) setError('');
                    }}
                    disabled={busy}
                    autoComplete="off"
                  />
                </label>

                <datalist id={ideasId}>
                  {suggestions.map((suggestion) => (
                    <option key={suggestion} value={suggestion} />
                  ))}
                </datalist>

                {suggestions.length > 0 ? (
                  <div className="extra117-presets">
                    {suggestions.slice(0, 3).map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        className="extra117-preset"
                        onClick={() => {
                          changeDetailName545(suggestion);
                          if (error.length > 0) setError('');
                        }}
                        disabled={busy}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                ) : null}

                <label className="extra117-field">
                  <span>{`Cantidad · ${quantityUnit}`}</span>
                  <input
                    className="extra117-input"
                    data-testid="extra-qty"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="999"
                    step="1"
                    value={qtyText}
                    onChange={(event) => {
                      setQtyText(event.currentTarget.value);
                      if (error.length > 0) setError('');
                    }}
                    disabled={busy}
                  />
                </label>

                <label className="extra117-check">
                  <input
                    data-testid="extra-free"
                    type="checkbox"
                    checked={free}
                    onChange={(event) => {
                      setFree(event.currentTarget.checked);
                      if (error.length > 0) setError('');
                    }}
                    disabled={busy}
                  />
                  Ofrecer como regalo
                </label>

                <label className="extra117-field" hidden={free}>
                  <span>{`Precio por ${unit} · MXN`}</span>
                  <input
                    className="extra117-input"
                    data-testid="extra-price"
                    type="number"
                    inputMode="decimal"
                    min="0.01"
                    max="999999"
                    step="0.01"
                    value={priceText}
                    onChange={(event) => {
                      setPriceText(event.currentTarget.value);
                      if (error.length > 0) setError('');
                    }}
                    disabled={busy || free}
                  />
                </label>

                <div role="status" className="extra117-status">
                  {amountText}
                </div>
                <div role="alert" className="extra117-error">
                  {error}
                </div>

                <div className="extra117-dialog-actions">
                  <button
                    type="button"
                    className="extra117-mini"
                    onClick={closeDialog}
                    disabled={busy}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    data-testid="extra-save"
                    className="extra117-btn"
                    onClick={saveDetail}
                    disabled={busy}
                  >
                    {editIndex !== null ? 'Guardar detalle' : 'Añadir al pedido'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </dialog>
      ) : null}
    </section>
  );
}
