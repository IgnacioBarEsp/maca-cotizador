import { useEffect, useMemo, useRef, useState } from 'react';
import type { MaterialsProps117 } from '../catalog/materialTypes117';
import type { MaterialRecord } from '../catalog/repository';
import { formatMoney } from '../catalog/format';
import { price117 } from '../catalog/materialForm117';
import type { SheetPort117 } from '../catalog/sheetService117';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { COST_REVIEW_FRESH_MS_117 } from '../../../shared/src/domain/page-prices117';
import { isPendingPresentation, unitCostCents } from '../../../shared/src/domain/material-presentations';
import { parseStockKey541 } from '../../../shared/src/domain/shelf117';
import { purchases117 } from '../order/purchases117';
import type { Source541 } from '../order/purchaseTypes117';
import { MaterialForm117 } from './MaterialForm117.web';
import { Sheet117 } from './Sheet117.web';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { materialStyle117 } from './materialStyle117';
import { binStyle555, useBinMove555 } from './MoveToBin555.web';
import { usePresentationView117 } from './usePresentationView117';
import {
  materialListRows117,
  type MaterialListRow117,
} from '../quote/catalog117';
import { catalogoV118Style } from './catalogoV118Style';
import { MaterialIcon118, StockBucket118, KIND_ORDER_118, kindKey118, kindLabel118 } from './MaterialGlyph118';
import { registrarFilaGestos118 } from './gestosWeb118';
import { hayDomGestos118 } from './gestosAdaptadores118';
import { crearSpecMateriales118 } from './gestosFilas118';
import { UsadoEn118 } from './UsadoEn118.web';

type Notice117 = { text: string; warn: boolean };
type KindFilter118 = 'todos' | 'flor' | 'follaje' | 'insumo' | 'adicional' | 'surtido' | 'revisar';

const FILTERS118: readonly [KindFilter118, string][] = [
  ['todos', 'Todos'],
  ['flor', 'Flores'],
  ['follaje', 'Follaje'],
  ['insumo', 'Insumos'],
  ['adicional', 'Adicionales'],
  ['surtido', 'Surtidos'],
  ['revisar', 'Por revisar'],
];

function basePrice117(m: MaterialRecord): number {
  return unitCostCents(m);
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
    const expiry = checked + COST_REVIEW_FRESH_MS_117;
    const expiryLabel = new Date(expiry).toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'America/Mexico_City',
    });
    chunks.push(`${expiry >= now ? 'Vigente hasta el ' : 'Vencido desde el '}${expiryLabel}`);
  }

  if (!m.applyFactor) chunks.push('Se cobra a su precio');

  const pendingPresentations = (m.presentations ?? []).filter(isPendingPresentation);
  if (pendingPresentations.length > 0) {
    const labels = pendingPresentations.map(
      (presentation) => presentation.label.trim() || 'Sin nombre',
    );
    chunks.push(`Costo pendiente: ${labels.join(', ')}`);
  }

  return chunks.join(' · ');
}

function presentationSummary117(row: MaterialListRow117<MaterialRecord>): string {
  const chunks: string[] =
    row.packageCostCents === null
      ? [row.pending ? 'Costo pendiente' : 'Costo por revisar']
      : [
          ...(row.unitCostCents !== null
            ? [`${formatMoney(row.unitCostCents)} / ${row.unit}`]
            : []),
          `${formatMoney(row.packageCostCents)} por paquete de ${row.unitsPerPackage}`,
        ];

  if (row.packageCostCents === null) {
    chunks.push(`${row.unitsPerPackage} ${row.unit} por paquete`);
  }
  if (row.seasonApplied) {
    const until = row.presentation?.base === true ? row.material.seasonUntil117 : null;
    chunks.push(
      typeof until === 'string' && until.trim() !== ''
        ? `Temporada hasta ${until}`
        : 'Temporada',
    );
  }
  if (!row.material.applyFactor) chunks.push('Se cobra a su precio');

  const summary = chunks.join(' · ');
  return row.qualifier ? `${row.qualifier} · ${summary}` : summary;
}

function needsReview117(m: MaterialRecord, today: string): boolean {
  const current = price117(m, today);
  const checked = Date.parse(m.costChecked117 ?? '');
  const now = Date.now();
  return (
    !Number.isFinite(checked)
    || checked > now
    || current <= 0
    || (m.presentations ?? []).some(isPendingPresentation)
  );
}

function fmtQty118(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
}

export function Materials117(props: MaterialsProps117) {
  const { items, today, back, purchase } = props;
  const season = props.season ?? false;
  const presentationView = usePresentationView117();
  const [editing, setEditing] = useState<MaterialRecord | null | undefined>(undefined);
  const [focusPresentationId, setFocusPresentationId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<KindFilter118>('todos');
  const [notice, setNotice] = useState<Notice117 | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [undo, setUndo] = useState<((live: SheetPort117) => Promise<void>) | null>(null);
  const [undoing, setUndoing] = useState(false);
  const [stockSource, setStockSource] = useState<Source541 | null>(null);
  const [usadoEn, setUsadoEn] = useState<{ id: string; name: string; opener: HTMLElement | null } | null>(null);
  const bin = useBinMove555(props.bin);

  const loadStock = props.loadStock;
  const loadStockRef = useRef(loadStock);
  loadStockRef.current = loadStock;
  useEffect(() => {
    const read = loadStockRef.current;
    if (!read) return;
    let alive = true;
    const load = () => {
      read()
        .then((source) => { if (alive) setStockSource(source); })
        .catch(() => { /* la lectura de cubetas falla en silencio */ });
    };
    void load();
    const onFocus = () => { load(); };
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus);
    return () => {
      alive = false;
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus);
    };
  }, []);

  const stockByMaterial = useMemo(() => {
    const map = new Map<string, { available: number; required: number; pack: number; unit: string }>();
    if (!stockSource) return map;
    try {
      const view = purchases117(stockSource, { from: '', to: '' });
      for (const material of items) {
        const rows = view.rows.filter((row) => parseStockKey541(row.key)?.materialId === material.id);
        if (rows.length === 0) continue;
        const available = rows.reduce((sum, row) => sum + row.total, 0) / 100;
        const required = rows.reduce((sum, row) => sum + row.required, 0) / 100;
        const pack = Math.max(1, ...rows.map((row) => row.pack || 1), material.unitsPerPackage || 1);
        map.set(material.id, { available, required, pack, unit: material.recipeUnit });
      }
    } catch {
      return map;
    }
    return map;
  }, [items, stockSource]);

  const normalizedQuery = normalizeName(query);
  const rows = materialListRows117(items, presentationView, query, { today, season });
  const pendingRows: MaterialListRow117<MaterialRecord>[] = [];
  const foundRows: MaterialListRow117<MaterialRecord>[] = [];

  for (const row of rows) {
    const pending = row.presentation ? false : price117(row.material, today) === 0;
    if (pending) {
      if (kindFilter === 'todos' || kindFilter === 'revisar' || row.material.kind === kindFilter) {
        pendingRows.push(row);
      }
    } else {
      foundRows.push(row);
    }
  }

  const filteredRows = foundRows.filter((row) => {
    if (kindFilter === 'todos') return true;
    if (kindFilter === 'revisar') return needsReview117(row.material, today) || row.pending;
    return row.material.kind === kindFilter;
  });

  const groupedRows = KIND_ORDER_118
    .map((kind) => ({
      kind,
      label: kindLabel118(kind === 'otro' ? 'otro' : kind),
      rows: filteredRows.filter((row) => kindKey118(row.material.kind) === kind),
    }))
    .filter((group) => group.rows.length > 0);

  const closeForm = () => {
    setEditing(undefined);
    setFocusPresentationId(null);
  };

  const finishForm = () => {
    setEditing(undefined);
    setFocusPresentationId(null);
    setQuery('');
    setNotice({ text: 'Precio guardado · Revisa los borradores afectados', warn: false });
    const read = loadStockRef.current;
    if (read) read().then((source) => setStockSource(source)).catch(() => undefined);
  };

  const done = (message: string, undoAction: (live: SheetPort117) => Promise<void>) => {
    setSheetOpen(false);
    setQuery('');
    setNotice({ text: message, warn: false });
    setUndo(() => undoAction);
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
  const startEdit = (next: MaterialRecord | null, presentationId: string | null = null) => {
    if (undoing) return;
    setUndo(null);
    setFocusPresentationId(next ? presentationId : null);
    setEditing(next);
  };
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const binRef = useRef(bin);
  binRef.current = bin;
  const binSheetRef = useRef(bin.sheet !== null);
  binSheetRef.current = bin.sheet !== null;
  const undoingRef = useRef(undoing);
  undoingRef.current = undoing;
  const todayRef = useRef(today);
  todayRef.current = today;
  const startEditRef = useRef(startEdit);
  startEditRef.current = startEdit;
  const purchaseRef = useRef(purchase);
  purchaseRef.current = purchase;
  const loadModelsRef = useRef(props.loadModels);
  loadModelsRef.current = props.loadModels;
  const abrirUsadoEn = (material: { id: string; name: string }, opener: HTMLElement | null) => {
    if (typeof loadModelsRef.current !== 'function') return;
    const actual = itemsRef.current.find((item) => item.id === material.id);
    setUsadoEn({ id: material.id, name: actual?.name ?? material.name, opener });
  };
  useEffect(() => {
    if (!hayDomGestos118() || editing !== undefined || sheetOpen || usadoEn !== null) return;
    const spec = crearSpecMateriales118({
      materialDe: (el) => {
        const id = el.getAttribute('data-material-id') ?? '';
        if (!id) return null;
        const material = itemsRef.current.find((item) => item.id === id);
        if (!material) return null;
        return {
          id: material.id,
          name: material.name,
          presentationId: el.getAttribute('data-presentation-id') || null,
        };
      },
      puede: () => !undoingRef.current && !binSheetRef.current,
      editar: (insumo) => {
        const actual = itemsRef.current.find((item) => item.id === insumo.id);
        if (actual) startEditRef.current(actual, insumo.presentationId ?? null);
      },
      verCompras: () => { purchaseRef.current(); },
      usadoEn: (insumo, origen) => { abrirUsadoEn({ id: insumo.id, name: insumo.name }, origen); },
      puedeUsadoEn: () => typeof loadModelsRef.current === 'function',
      moverPapelera: (insumo) => {
        if (binRef.current.available) binRef.current.open('material', insumo.id, insumo.name);
      },
      puedePapelera: () => binRef.current.available,
      resumen: (insumo) => {
        const actual = itemsRef.current.find((item) => item.id === insumo.id);
        return actual ? summary117(actual, todayRef.current) : '';
      },
    });
    const desregistrar = registrarFilaGestos118(spec);
    return () => { desregistrar(); };
  }, [editing, sheetOpen, usadoEn]);
  if (sheetOpen && props.sheet) return (
    <div className="answer117 people117 stock117 ck118">
      <style>{answerStyle117 + clientStyle117 + materialStyle117 + catalogoV118Style}</style>
      <div className="wrap">
        <Sheet117 port={props.sheet} items={items} back={() => setSheetOpen(false)} done={done} />
      </div>
    </div>
  );

  const rowFor = (row: MaterialListRow117<MaterialRecord>, pending: boolean) => {
    const m = row.material;
    const presentation = row.presentation;
    const review = needsReview117(m, today) || Boolean(row.pending);
    const isFlower = m.kind === 'flor' || m.kind === 'follaje';
    const stock = stockByMaterial.get(m.id);
    const available = stock?.available ?? 0;
    const required = stock?.required ?? 0;
    const pack = stock?.pack ?? Math.max(1, m.unitsPerPackage || 1);
    const short = isFlower && required > available;
    const ratio = isFlower
      ? (required > 0 ? Math.min(1, available / required) : Math.min(1, available / pack))
      : 0;
    const level: 'vacia' | 'poca' | 'llena' = ratio <= 0 ? 'vacia' : ratio < 1 ? 'poca' : 'llena';
    const unit = m.recipeUnit;
    const stockNote = isFlower
      ? `${available > 0 ? `, en el taller ${fmtQty118(available)} ${unit}${available === 1 ? '' : 's'}` : ', no hay en el taller'}${short ? `, faltan ${fmtQty118(required - available)} para tus pedidos` : ''}`
      : '';
    const rowSummary = presentation
      ? presentationSummary117(row)
      : pending
        ? 'Sin confirmar'
        : summary117(m, today);
    return (
      <button
        disabled={undoing}
        key={row.key}
        type="button"
        className="k3-row"
        data-testid="stock-row"
        data-kind={m.kind}
        data-material-id={m.id}
        data-presentation-id={presentation?.id}
        data-presentation-view={presentationView === 'separate' ? 'separate' : undefined}
        data-cub={isFlower ? level : '-'}
        data-falta={short ? '' : undefined}
        aria-label={`${m.name}${review ? ', ' + (pending ? 'Sin confirmar' : 'Costo por revisar') : ''}${stockNote}`}
        onClick={() => startEdit(m, presentation?.id ?? null)}
      >
        {isFlower ? (
          <StockBucket118 level={level} short={short} />
        ) : null}
        <MaterialIcon118 kind={m.kind} name={m.name} icon={m.icon} color={m.color} />
        <span className="k2-mid">
          <span className="k2-name">{m.name}</span>
          <small>{rowSummary}</small>
        </span>
        <span className="k2-end">
          {review ? <small className="k3-note k3-warn">{pending ? 'Sin confirmar' : 'Costo por revisar'}</small> : null}
          {presentation ? (row.unitCostCents !== null ? <small>{formatMoney(row.unitCostCents)} / {row.unit}</small> : null) : null}
        </span>
      </button>
    );
  };

  return (
    <div className="answer117 people117 stock117 ck118" data-workshop-screen="Materials117">
      <style>{answerStyle117 + clientStyle117 + materialStyle117 + binStyle555 + catalogoV118Style}</style>
      <div className="ck-wrap">
        <div className="ck-head">
          <button
            type="button"
            className="ck-link"
            data-testid="stock-back"
            aria-label="Volver"
            onClick={back}
          >
            Volver
          </button>
          <h1>Flores e insumos</h1>
          <div className="ck-actions">
            <button type="button" className="ck-link" data-testid="stock-purchases" onClick={purchase}>
              Compras
            </button>
            <button
              type="button"
              className="ck-btn ck-small"
              data-testid="stock-new"
              disabled={undoing}
              onClick={() => startEdit(null)}
            >
              Añadir
            </button>
          </div>
        </div>

        <div className="k3-links">
          <button
            type="button"
            className="ck-link"
            data-testid="stock-excel"
            disabled={!props.sheet || undoing}
            onClick={openSheet}
          >
            Pegar desde Excel
          </button>
        </div>

        <div className="ck-search">
          <span aria-hidden="true">⌕</span>
          <input
            data-testid="stock-search"
            type="search"
            placeholder="Buscar flor o insumo"
            aria-label="Buscar flor o insumo"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
        </div>

        <div className="ck-filters" role="group" aria-label="Filtrar por tipo">
          {FILTERS118.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className="ck-seg-btn"
              role="radio"
              aria-checked={kindFilter === value}
              data-testid={`stock-filter-${value}`}
              onClick={() => setKindFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        {bin.notice}
        {notice !== null && (
          <p className={notice.warn ? 'msg warn' : 'msg'} role="status">{notice.text}</p>
        )}
        {undo !== null && (
          <button
            type="button"
            className="ck-btn ck-secondary"
            data-testid="sheet-undo"
            disabled={undoing || !props.sheet}
            onClick={runUndo}
          >
            Deshacer
          </button>
        )}

        <div id="results" data-presentation-view={presentationView === 'separate' ? 'separate' : undefined}>
          {groupedRows.map((group) => (
            <section key={group.kind} aria-label={group.label}>
              <h2 className="ck-grp">{group.label} <small>{group.rows.length}</small></h2>
              {group.rows.map((row) => rowFor(row, false))}
            </section>
          ))}

          {pendingRows.length > 0 && (
            <details open={normalizedQuery.length > 0} className="k3-pend">
              <summary>{`Del Excel, por revisar · ${pendingRows.length}`}</summary>
              <p className="ck-note">Confirma la unidad y el costo antes de usarlos. Algunos nombres pueden ser variantes de otro insumo.</p>
              {pendingRows.map((row) => rowFor(row, true))}
            </details>
          )}

          {filteredRows.length === 0 && pendingRows.length === 0 && (
            <div className="ck-empty">
              {normalizedQuery.trim() !== '' ? `Ningún insumo con «${query.trim()}».` : kindFilter !== 'todos' ? 'No hay insumos con ese filtro.' : 'Aún no tienes flores ni insumos.'}
              {normalizedQuery.trim() !== '' ? (
                <button type="button" className="ck-btn ck-secondary" onClick={() => setQuery('')}>Limpiar búsqueda</button>
              ) : null}
              <button type="button" className="ck-btn" onClick={() => startEdit(null)}>Añadir insumo</button>
            </div>
          )}
        </div>

        {editing !== undefined && (
          <MaterialForm117
            key={`${editing === null ? 'new' : editing.id}\u0002${props.merge?.scope ?? ''}`}
            {...props}
            original={editing}
            focusPresentationId={focusPresentationId}
            close={closeForm}
            done={finishForm}
            {...(editing !== null && typeof props.loadModels === 'function'
              ? { openUsedIn: () => abrirUsadoEn({ id: editing.id, name: editing.name }, null) }
              : {})}
            {...(bin.available && editing !== null ? {
              toBin: () => {
                const target = editing;
                closeForm();
                bin.open('material', target.id, target.name);
              },
            } : {})}
          />
        )}
        {usadoEn !== null && typeof props.loadModels === 'function' ? (
          <UsadoEn118
            key={usadoEn.id}
            material={{ id: usadoEn.id, name: usadoEn.name }}
            loadModels={props.loadModels}
            returnFocusTo={usadoEn.opener}
            onClose={() => setUsadoEn(null)}
          />
        ) : null}
        {bin.sheet}
      </div>
    </div>
  );
}
