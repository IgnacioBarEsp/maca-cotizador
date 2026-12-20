import { useState } from 'react';
import type { MaterialsProps117 } from '../catalog/materialTypes117';
import type { MaterialRecord } from '../catalog/repository';
import { formatMoney } from '../catalog/format';
import { price117 } from '../catalog/materialForm117';
import type { SheetPort117 } from '../catalog/sheetService117';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { unitCostCents } from '../../../shared/src/domain/material-presentations';
import { MaterialForm117 } from './MaterialForm117.web';
import { Sheet117 } from './Sheet117.web';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { materialStyle117 } from './materialStyle117';
import { binStyle555, useBinMove555 } from './MoveToBin555.web';

type Notice117 = { text: string; warn: boolean };

function basePrice117(m: MaterialRecord): number {
  return unitCostCents(m);
}

function stockGlyph117(extra: boolean) {
  return (
    <span className="stockGlyph" aria-hidden="true">
      {extra ? (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
          aria-hidden="true"
        >
          <path d="M5.5 8.5h13l-1 11h-11l-1-11Z" />
          <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="2.2" />
          <path d="M12 9.8c-.8-2.7-.3-5 1.5-5.6 1.9-.6 2.7 1.8 1.2 4" />
          <path d="M14.2 12c2.7-.8 5-.3 5.6 1.5.6 1.9-1.8 2.7-4 1.2" />
          <path d="M12 14.2c.8 2.7.3 5-1.5 5.6-1.9.6-2.7-1.8-1.2-4" />
          <path d="M9.8 12c-2.7.8-5 .3-5.6-1.5-.6-1.9 1.8-2.7 4-1.2" />
        </svg>
      )}
    </span>
  );
}

function summary117(m: MaterialRecord, today: string): string {
  const current = price117(m, today);
  const base = basePrice117(m);
  const chunks: string[] = [`${formatMoney(current)} / ${m.recipeUnit}`];

  if (m.unitsPerPackage > 1) {
    chunks.push(`${formatMoney(m.packagePriceCents)} por paquete de ${m.unitsPerPackage}`);
  }

  if (current !== base && m.seasonUntil117) {
    chunks.push(`Temporada hasta ${m.seasonUntil117}`);
  }

  const checked = Date.parse(m.costChecked117 ?? '');
  const now = Date.now();
  if (!Number.isFinite(checked) || checked > now || current <= 0) {
    chunks.push('Costo por revisar');
  } else {
    const expiry = checked + 72 * 3600000;
    const expiryLabel = new Date(expiry).toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'America/Mexico_City',
    });
    chunks.push(`${expiry >= now ? 'Vigente hasta el ' : 'Vencido desde el '}${expiryLabel}`);
  }

  if (!m.applyFactor) {
    chunks.push('Se cobra a su precio');
  }

  return chunks.join(' · ');
}

export function Materials117(props: MaterialsProps117) {
  const { items, today, back, purchase } = props;
  const [editing, setEditing] = useState<MaterialRecord | null | undefined>(undefined);
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<Notice117 | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [undo, setUndo] = useState<((live: SheetPort117) => Promise<void>) | null>(null);
  const [undoing, setUndoing] = useState(false);
  const bin = useBinMove555(props.bin);

  const normalizedQuery = normalizeName(query);
  const pendingItems: MaterialRecord[] = [];
  const foundItems: MaterialRecord[] = [];

  for (const item of items) {
    if (!item.active) {
      continue;
    }
    if (normalizedQuery.length > 0 && !normalizeName(item.name).includes(normalizedQuery)) {
      continue;
    }
    if (price117(item, today) === 0) {
      pendingItems.push(item);
    } else {
      foundItems.push(item);
    }
  }

  const closeForm = () => {
    setEditing(undefined);
  };

  const finishForm = () => {
    setEditing(undefined);
    setQuery('');
    setNotice({ text: 'Precio guardado · Revisa los borradores afectados', warn: false });
  };

  const done = (message: string, undo: (live: SheetPort117) => Promise<void>) => {
    setSheetOpen(false);
    setQuery('');
    setNotice({ text: message, warn: false });
    setUndo(() => undo);
  };
  const openSheet = () => {
    if (!props.sheet || undoing) return;
    setUndo(null);
    setSheetOpen(true);
  };
  const runUndo = async () => {
    if (undoing || undo === null || !props.sheet) return;
    setUndoing(true);
    try {
      await undo(props.sheet);
      setUndo(null);
      setNotice(null);
    } catch {
      setNotice({ text: 'No se pudo deshacer. Revisa si cambiaron los costos.', warn: true });
    } finally {
      setUndoing(false);
    }
  };
  const startEdit = (next: MaterialRecord | null) => {
    if (undoing) return;
    setUndo(null);
    setEditing(next);
  };
  if (sheetOpen && props.sheet) return (
    <div className="answer117 people117 stock117">
      <style>{answerStyle117 + clientStyle117 + materialStyle117}</style>
      <div className="wrap">
        <Sheet117
          port={props.sheet}
          items={items}
          back={() => setSheetOpen(false)}
          done={done}
        />
      </div>
    </div>
  );

  const rowFor = (m: MaterialRecord, pending: boolean) => (
    <button
      disabled={undoing}
      key={m.id}
      type="button"
      className="clientRow"
      data-testid="stock-row"
      data-material-id={m.id}
      onClick={() => startEdit(m)}
    >
      {stockGlyph117(!pending && !m.applyFactor)}
      <span className="clientCopy">
        <strong>{m.name}</strong>
        <small>{pending ? 'Sin confirmar' : summary117(m, today)}</small>
      </span>
      <span className="next" aria-hidden="true">›</span>
    </button>
  );

  return (
    <div className="answer117 people117 stock117">
      <style>{answerStyle117 + clientStyle117 + materialStyle117 + binStyle555}</style>
      <div className="wrap">
        <div className="head">
          <button
            type="button"
            className="link"
            data-testid="stock-back"
            aria-label="Volver"
            onClick={back}
          >
            Volver
          </button>
          <h1>Flores e insumos</h1>
          <div className="actions">
            <button type="button" className="btn light" onClick={purchase}>
              Compras
            </button>
            <button
              type="button"
              className="btn"
              data-testid="stock-new"
              disabled={undoing}
              onClick={() => startEdit(null)}
            >
              Añadir
            </button>
          </div>
        </div>

        <div className="panel stack">
          <button
            type="button"
            className="link"
            data-testid="stock-excel"
            disabled={!props.sheet || undoing}
            onClick={openSheet}
          >
            Pegar desde Excel
          </button>
          <p>El precio de temporada se aplica hasta la fecha que elijas. Después vuelve el habitual.</p>

          {bin.notice}
          {notice !== null && (
            <p className={notice.warn ? 'msg warn' : 'msg'} role="status">
              {notice.text}
            </p>
          )}
          {undo !== null && (
            <button
              type="button"
              className="btn"
              data-testid="sheet-undo"
              disabled={undoing || !props.sheet}
              onClick={runUndo}
            >
              Deshacer
            </button>
          )}

          <input
            className="clientSearch"
            data-testid="stock-search"
            type="search"
            placeholder="Buscar flor o insumo"
            aria-label="Buscar flor o insumo"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />

          <div id="results">
            {foundItems.map((m) => rowFor(m, false))}

            {pendingItems.length > 0 && (
              <details open={normalizedQuery.length > 0}>
                <summary>{`Del Excel por revisar · ${pendingItems.length}`}</summary>
                <p>Confirma la unidad y el costo antes de usarlos. Algunos nombres pueden ser variantes de otro insumo.</p>
                {pendingItems.map((m) => rowFor(m, true))}
              </details>
            )}

            {foundItems.length === 0 && pendingItems.length === 0 && (
              <p className="empty">
                No se encontró.{' '}
                <button type="button" className="link" onClick={() => startEdit(null)}>
                  Añadir insumo
                </button>
              </p>
            )}
          </div>
        </div>

        {editing !== undefined && (
          <MaterialForm117
            {...props}
            original={editing}
            close={closeForm}
            done={finishForm}
            {...(bin.available && editing !== null ? {
              toBin: () => {
                const target = editing;
                closeForm();
                bin.open('material', target.id, target.name);
              },
            } : {})}
          />
        )}
        {bin.sheet}
      </div>
    </div>
  );
}
