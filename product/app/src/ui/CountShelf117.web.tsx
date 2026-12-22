import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, SyntheticEvent } from 'react';
import { parseStockKey541 } from '../../../shared/src/domain/shelf117';
import type { Change541, ShelfRow541 } from '../order/purchaseTypes117';
import type { MaterialRecord } from '../catalog/repository';
import { MaterialIcon118 } from './MaterialGlyph118';

const MAX_HUNDREDTHS = 9_999_900;
const PRESENTATION_HOLD_STOCK_ERROR =
  'Las existencias con presentación están en pausa. No se guardaron cambios.';

declare const process: { env: Record<string, string | undefined> };

function isPresentationStock541(row: ShelfRow541): boolean {
  return parseStockKey541(row.key)?.presentationId != null;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function parseQuantity(raw: string): number | null {
  const value = raw.trim();
  if (value === '') return 0;

  const match = /^(\d*)(?:[.,](\d{0,2}))?$/.exec(value);
  if (!match) return null;

  const wholePart = match[1] ?? '';
  const fractionPart = match[2] ?? '';
  if (wholePart === '' && fractionPart === '') return null;

  const whole = wholePart === '' ? 0 : Number(wholePart);
  if (!Number.isSafeInteger(whole)) return null;

  const fraction = Number((fractionPart + '00').slice(0, 2));
  const total = whole * 100 + fraction;

  if (!Number.isSafeInteger(total) || total < 0 || total > MAX_HUNDREDTHS) {
    return null;
  }
  return total;
}

function formatQuantity(total: number): string {
  if (total <= 0) return '0';
  const whole = Math.floor(total / 100);
  const fraction = total % 100;
  if (fraction === 0) return String(whole);
  const fractionText = String(fraction).padStart(2, '0').replace(/0+$/, '');
  return `${whole}.${fractionText}`;
}

type Props = {
  rows: readonly ShelfRow541[];
  close: () => void;
  submit: (change: Change541) => void;
  busy?: boolean;
  error?: string;
  single?: boolean;
  items?: readonly MaterialRecord[];
};

export default CountShelf117;

export function CountShelf117({
  rows,
  close,
  submit,
  busy = false,
  error = '',
  single = false,
  items = [],
}: Props) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRefs = useRef(new Map<string, HTMLInputElement>());
  const lockedRef = useRef(false);
  const wasBusyRef = useRef(false);

  const uniqueRows = useMemo(() => {
    const byKey = new Map<string, ShelfRow541>();
    for (const row of rows) byKey.set(row.key, row);
    return Array.from(byKey.values());
  }, [rows]);
  const materialsById = useMemo(() => {
    const map = new Map<string, MaterialRecord>();
    for (const item of items) map.set(item.id, item);
    return map;
  }, [items]);
  const presentationsHold =
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';
  const lockedPresentationKeys = useMemo(() => {
    if (!presentationsHold) return new Set<string>();
    return new Set(
      uniqueRows.filter(isPresentationStock541).map((row) => row.key),
    );
  }, [presentationsHold, uniqueRows]);
  const hasLockedPresentations = lockedPresentationKeys.size > 0;
  const allRowsPresentationLocked =
    hasLockedPresentations &&
    uniqueRows.every((row) => lockedPresentationKeys.has(row.key));

  const [values, setValues] = useState<Map<string, string>>(() => {
    const initial = new Map<string, string>();
    for (const row of uniqueRows) initial.set(row.key, formatQuantity(row.total));
    return initial;
  });
  const [search, setSearch] = useState('');
  const [revealKey, setRevealKey] = useState<string | null>(null);
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  const [localError, setLocalError] = useState('');
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    return () => {
      if (!dialog.open) return;
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    };
  }, []);

  useEffect(() => {
    if (busy) {
      wasBusyRef.current = true;
      return;
    }
    if (wasBusyRef.current) {
      wasBusyRef.current = false;
      lockedRef.current = false;
      setLocked(false);
    }
  }, [busy]);

  useEffect(() => {
    if (!busy && error !== '') {
      lockedRef.current = false;
      setLocked(false);
    }
  }, [busy, error]);

  const normalizedSearch = normalizeText(search.trim());

  const visibleKeys = useMemo(() => {
    const visible = new Set<string>();
    for (const row of uniqueRows) {
      const haystack = normalizeText(`${row.name} ${row.unit}`);
      if (
        normalizedSearch === '' ||
        haystack.includes(normalizedSearch) ||
        row.key === revealKey
      ) {
        visible.add(row.key);
      }
    }
    return visible;
  }, [uniqueRows, normalizedSearch, revealKey]);

  useEffect(() => {
    if (pendingFocus === null) return;
    const input = inputRefs.current.get(pendingFocus);
    if (!input) return;
    input.focus();
    setPendingFocus(null);
  }, [pendingFocus, visibleKeys]);

  const parsed = useMemo(() => {
    const entries: { row: ShelfRow541; total: number | null }[] = [];
    for (const row of uniqueRows) {
      const raw = values.get(row.key) ?? formatQuantity(row.total);
      entries.push({ row, total: parseQuantity(raw) });
    }
    return entries;
  }, [uniqueRows, values]);

  const changed = parsed.filter(
    (entry): entry is { row: ShelfRow541; total: number | null } =>
      entry.total === null || entry.total !== entry.row.total,
  );
  const changedCount = changed.length;
  const invalidEntry = parsed.find((entry) => entry.total === null);

  const requestClose = () => {
    if (busy) return;
    const dialog = dialogRef.current;
    if (dialog?.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
    close();
  };

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (busy) return;
    requestClose();
  };

  const updateValue = (key: string, raw: string) => {
    setValues((previous) => {
      const next = new Map(previous);
      next.set(key, raw);
      return next;
    });
    if (localError !== '') setLocalError('');
  };

  const stepRow = (row: ShelfRow541, delta: number): void => {
    if (busy || locked || lockedPresentationKeys.has(row.key)) return;
    const raw = values.get(row.key) ?? formatQuantity(row.total);
    const current = parseQuantity(raw);
    const base = current ?? row.total;
    const next = Math.max(0, Math.min(MAX_HUNDREDTHS, base + delta * 100));
    updateValue(row.key, formatQuantity(next));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || lockedRef.current) return;

    setLocalError('');

    const changedRows: { key: string; total: number }[] = [];
    let firstInvalid: ShelfRow541 | null = null;

    for (const entry of parsed) {
      if (entry.total === null) {
        if (firstInvalid === null) firstInvalid = entry.row;
        continue;
      }
      if (entry.total !== entry.row.total) {
        changedRows.push({ key: entry.row.key, total: entry.total });
      }
    }

    if (firstInvalid !== null) {
      setLocalError(
        'Usa una cantidad entre 0 y 99,999, con hasta dos decimales.',
      );
      setRevealKey(firstInvalid.key);
      setPendingFocus(firstInvalid.key);
      return;
    }

    if (changedRows.some((entry) => lockedPresentationKeys.has(entry.key))) {
      setLocalError(PRESENTATION_HOLD_STOCK_ERROR);
      return;
    }

    if (changedRows.length === 0) {
      requestClose();
      return;
    }

    lockedRef.current = true;
    setLocked(true);
    submit({ kind: 'count', values: changedRows });
  };

  const message = localError !== '' ? localError : error;
  const controlsLocked = busy || locked;

  const wanted = uniqueRows.filter(
    (row) => row.required > 0 || row.orders.length > 0,
  );
  const wantedKeys = new Set(wanted.map((row) => row.key));
  const others = uniqueRows.filter((row) => !wantedKeys.has(row.key));
  const grouped = !single && wanted.length > 0 && others.length > 0;
  const groupA = grouped ? wanted : uniqueRows;
  const groupB = grouped ? others : [];

  const rowView = (row: ShelfRow541) => {
    const raw = values.get(row.key) ?? formatQuantity(row.total);
    const total = parseQuantity(raw);
    const rowChanged = total !== null && total !== row.total;
    const bad = total === null;
    const keyInfo = parseStockKey541(row.key);
    const material = keyInfo ? materialsById.get(keyInfo.materialId) : undefined;
    const lockedRow = lockedPresentationKeys.has(row.key);
    const presentation = keyInfo?.presentationId != null;
    return (
      <div
        key={row.key}
        className={`k3-crow${rowChanged ? ' k3-ch' : ''}${bad ? ' k3-bad' : ''}`}
        data-testid="buy-count-row"
        data-k3key={row.key}
        hidden={!visibleKeys.has(row.key)}
      >
        <MaterialIcon118
          kind={material?.kind}
          name={row.name}
          icon={material?.icon}
          color={material?.color}
        />
        <span className="k2-mid">
          <span className="k2-name">{row.name}</span>
          <small>
            {row.unit}
            {rowChanged && total !== null ? (
              <span className="k3-was">{` · tenías ${formatQuantity(row.total)}`}</span>
            ) : null}
            {lockedRow ? ' · En pausa' : presentation ? ' · Presentación' : ''}
          </small>
        </span>
        <span className="k3-step">
          <button
            type="button"
            className="k3-b"
            aria-label={`Uno menos de ${row.name}`}
            disabled={controlsLocked || lockedRow || (total ?? 0) <= 0}
            onClick={() => stepRow(row, -1)}
          >
            −
          </button>
          <input
            ref={(element) => {
              if (element) {
                inputRefs.current.set(row.key, element);
              } else {
                inputRefs.current.delete(row.key);
              }
            }}
            data-testid="buy-count"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            aria-label={`${row.name} · ${row.unit}`}
            aria-invalid={bad || undefined}
            value={raw}
            onChange={(event) => updateValue(row.key, event.target.value)}
            disabled={controlsLocked || lockedRow}
          />
          <button
            type="button"
            className="k3-b"
            aria-label={`Uno más de ${row.name}`}
            disabled={controlsLocked || lockedRow}
            onClick={() => stepRow(row, 1)}
          >
            +
          </button>
        </span>
      </div>
    );
  };

  const visibleIn = (list: readonly ShelfRow541[]) =>
    list.filter((row) => visibleKeys.has(row.key)).length;

  return (
    <dialog
      ref={dialogRef}
      className="shelfSheet k3-shelf-dialog"
      aria-labelledby="buyCountTitle"
      aria-describedby={
        message !== ''
          ? 'buyCountDesc buyCountError'
          : 'buyCountDesc'
      }
      onCancel={handleCancel}
    >
      <form
        className="stack"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={busy || locked}
      >
        <div className="ck118 k3-count">
          <div className="k3-shelf-head">
            <h2 id="buyCountTitle">En el taller</h2>
            <p id="buyCountDesc" className="ck-note">
              ¿Cuánto tienes? Cuenta también lo apartado para ramos listos.
            </p>
          </div>
          <div className="k3-shelf-body">
            {hasLockedPresentations ? (
              <p className="msg" role="status" data-testid="stock-dialog-hold-notice">
                Las existencias con presentación están en solo lectura por la pausa.
                Las legadas se pueden editar.
              </p>
            ) : null}

            {!single ? (
              <label className="ck-search k3-find">
                <span aria-hidden="true">⌕</span>
                <input
                  data-testid="buy-search"
                  type="search"
                  aria-label="Buscar material"
                  placeholder="Buscar flor o material"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setRevealKey(null);
                  }}
                  disabled={controlsLocked}
                />
              </label>
            ) : null}

            {grouped ? (
              <>
                {visibleIn(groupA) > 0 ? (
                  <section aria-label="Para tus pedidos">
                    <h3 className="ck-grp">
                      Para tus pedidos <small>{groupA.length}</small>
                    </h3>
                    {groupA.map(rowView)}
                  </section>
                ) : null}
                {visibleIn(groupB) > 0 ? (
                  <section aria-label="Lo demás">
                    <h3 className="ck-grp">
                      Lo demás <small>{groupB.length}</small>
                    </h3>
                    {groupB.map(rowView)}
                  </section>
                ) : null}
              </>
            ) : (
              groupA.map(rowView)
            )}

            {visibleIn(uniqueRows) === 0 ? (
              <p className="k2-none" role="status">
                {uniqueRows.length === 0 ? 'No hay existencias para contar.' : 'Nada con ese nombre.'}
              </p>
            ) : null}

            {message !== '' ? (
              <p id="buyCountError" className="msg warn" role="alert">
                {message}
              </p>
            ) : null}
          </div>

          <div className="shelfFoot k3-foot">
            <button
              type="button"
              className="btn light ck-btn ck-secondary"
              onClick={requestClose}
              disabled={busy}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn ck-btn"
              data-testid="buy-submit"
              disabled={
                controlsLocked ||
                allRowsPresentationLocked ||
                changedCount === 0
              }
            >
              {changedCount === 0
                ? 'Guardar cambios'
                : changedCount === 1
                  ? 'Guardar 1 cambio'
                  : `Guardar ${changedCount} cambios`}
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
