import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent, SyntheticEvent } from 'react';
import { parseStockKey541 } from '../../../shared/src/domain/shelf117';
import type { Change541, ShelfRow541 } from '../order/purchaseTypes117';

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
  if (total <= 0) return '';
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
};

export default CountShelf117;

export function CountShelf117({
  rows,
  close,
  submit,
  busy = false,
  error = '',
  single = false,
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || lockedRef.current) return;

    setLocalError('');

    const changed: { key: string; total: number }[] = [];
    let firstInvalid: ShelfRow541 | null = null;

    for (const row of uniqueRows) {
      const raw = values.get(row.key) ?? formatQuantity(row.total);
      const parsed = parseQuantity(raw);
      if (parsed === null) {
        if (firstInvalid === null) firstInvalid = row;
        continue;
      }
      if (parsed !== row.total) {
        changed.push({ key: row.key, total: parsed });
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

    if (changed.some((entry) => lockedPresentationKeys.has(entry.key))) {
      setLocalError(PRESENTATION_HOLD_STOCK_ERROR);
      return;
    }

    if (changed.length === 0) {
      requestClose();
      return;
    }

    lockedRef.current = true;
    setLocked(true);
    submit({ kind: 'count', values: changed });
  };

  const message = localError !== '' ? localError : error;
  const controlsLocked = busy || locked;

  return (
    <dialog
      ref={dialogRef}
      className="shelfSheet"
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
        <h2 id="buyCountTitle">En el taller</h2>
        <p id="buyCountDesc">
          ¿Cuánto tienes en total? Incluye lo apartado para los ramos listos.
        </p>
        {hasLockedPresentations ? (
          <p className="msg" role="status" data-testid="stock-dialog-hold-notice">
            Las existencias con presentación están en solo lectura por la pausa.
            Las legadas se pueden editar.
          </p>
        ) : null}

        {!single ? (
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
        ) : null}

        {uniqueRows.map((row) => (
          <label
            key={row.key}
            className="shelfField"
            hidden={!visibleKeys.has(row.key)}
          >
            <span>
              {row.name} · {row.unit}
            </span>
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
              placeholder="0"
              value={values.get(row.key) ?? formatQuantity(row.total)}
              onChange={(event) => updateValue(row.key, event.target.value)}
              disabled={controlsLocked || lockedPresentationKeys.has(row.key)}
            />
          </label>
        ))}

        {message !== '' ? (
          <p id="buyCountError" className="warn" role="alert">
            {message}
          </p>
        ) : null}

        <div className="shelfFoot">
          <button
            type="button"
            className="btn light"
            onClick={requestClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="btn"
            data-testid="buy-submit"
            disabled={controlsLocked || allRowsPresentationLocked}
          >
            Guardar existencias
          </button>
        </div>
      </form>
    </dialog>
  );
}
