import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, SyntheticEvent } from 'react';
import type { MaterialRecord } from '../catalog/repository';
import { normalizeName } from '../../../shared/src/domain/catalog';
import type {
  MaterialMergeMaterialPreview117,
  MaterialMergePresentationPreview117,
  MaterialMergePreviewResponse117,
  MaterialMergePreviewView117,
  MaterialMergeReceiptSummary117,
  MergeMaterialsProps117,
} from './mergeMaterialsTypes117';
import {
  mergeConflict117,
  mergeCost117 as cost117,
  mergeDate117 as date117,
  mergeEntity117 as ENTITY117,
  mergeFail117,
  mergeHistoric117 as historic117,
  mergeLine117 as line117,
  mergeMaterialCost117 as materialCost117,
  mergeMoney117 as money117,
  mergePort117 as http117,
  mergeReceiptFor117,
  mergeStock117 as stock117,
  loadMergeReceipt117 as load117,
  newMergeOpId117 as newOpId117,
  saveMergeReceipt117 as save117,
} from './mergeMaterialsTypes117';
import { mergeMaterialsStyle117 } from './mergeMaterialsStyle117';

const REFLOW117 = `
.merge117{max-width:100vw}
.merge117 .sheet{overflow-x:hidden}
.merge117 .row>*{min-width:0;max-width:100%}
.merge117 .actions button,.merge117 .btn{white-space:normal;overflow-wrap:anywhere}
.merge117 .card,.merge117 .msg{max-width:100%}
.merge117 .over{padding:12px}
@media(max-width:380px){
  dialog.merge117{max-width:100vw}
  .merge117 .sheet{padding:14px;gap:16px}
  .merge117 .card{padding:12px}
  .merge117 .actions{gap:8px}
  .merge117 .over{padding:8px}
}
`;

function Pres117({ p, note }: { p: MaterialMergePresentationPreview117; note: string }) {
  const isHistoric = historic117(p);
  return (
    <li className="card">
      <div className="row">
        <b>{p.label.trim() || 'Sin nombre'}</b>
        <span className={isHistoric ? 'badge warn' : 'badge ok'}>{isHistoric ? 'Histórica · intacta' : 'Activa'}</span>
      </div>
      <small>{`${cost117(p)} · Paquete ${money117(p.packagePriceCents)} (${p.unitsPerPackage} ${p.recipeUnit})${p.seasonPriceCents != null ? ` · Temporada ${money117(p.seasonPriceCents)}` : ''}${p.size ? ` · ${p.size}` : ''}${p.colorId ? ` · Color ${p.colorId}` : ''}`}</small>
      <small>{note}</small>
    </li>
  );
}

function Active117({ label, m, note }: { label: string; m: MaterialMergeMaterialPreview117; note: string }) {
  const list = m.presentations.filter((p) => !historic117(p));
  return (
    <div className="card">
      <b>{`${label} · ${m.name}`}</b>
      <small>{materialCost117(m)}</small>
      <ul className="list">
        {list.length > 0 ? list.map((p) => <Pres117 key={p.id} p={p} note={note} />) : <li><small>Sin presentación activa.</small></li>}
      </ul>
    </div>
  );
}

function Preview117({ v, items, checked, busy, onCheck, onBack, onConfirm }: {
  v: MaterialMergePreviewView117;
  items: readonly MaterialRecord[];
  checked: boolean;
  busy: boolean;
  onCheck: (value: boolean) => void;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const s = v.source;
  const t = v.target;
  const all = [...s.presentations, ...t.presentations];
  const hist = all.filter(historic117);
  const pres = new Map<string, string>(all.map((p) => [p.id, p.label.trim() || 'Sin nombre'] as [string, string]));
  const mats = new Map<string, string>(items.map((m) => [m.id, m.name] as [string, string]));
  mats.set(s.id, s.name);
  mats.set(t.id, t.name);
  const models = new Map<string, string>(v.touchedModels.map((m) => [m.id, m.name] as [string, string]));
  const b = v.balances;
  return (
    <>
      <div className="card source stack">
        <div className="row"><span className="badge">Origen</span><b>{s.name}</b></div>
        <small>{`Queda inactiva${s.resulting.binnedAt117 ? ` · ${date117(s.resulting.binnedAt117)}` : ''} · Revisión ${s.revision}.`}</small>
        <div className="row"><span className="badge ok">Destino</span><b>{t.name}</b></div>
        <small>{`Ficha que queda · Revisión ${t.revision}.`}</small>
      </div>
      <section className="stack">
        <h3>Costo y presentaciones</h3>
        <Active117 label="Origen" m={s} note={`Pasa a ${t.name}; conserva nombre, costo y receta.`} />
        <Active117 label="Destino" m={t} note={`Se conserva en ${t.name}.`} />
      </section>
      <section className="stack">
        <h3>Históricos intactos</h3>
        <p className="msg notice">Cotizaciones, pedidos y precios históricos no cambian: conservan ficha, importe y recetas.</p>
        {hist.length > 0 ? <ul className="list">{hist.map((p, i) => <Pres117 key={`${p.id}-${i}`} p={p} note="No cambia de ficha, importe ni receta." />)}</ul> : <small>Sin presentaciones históricas.</small>}
        {v.snapshots.notes.map((n, i) => <small key={i}>{n}</small>)}
      </section>
      <section className="stack">
        <h3>Recetas</h3>
        {v.touchedModels.length === 0 && v.rewrittenLines.length === 0 ? <p>Sin recetas afectadas.</p> : (
          <>
            {v.touchedModels.length > 0 && <ul className="list">{v.touchedModels.map((m) => <li key={m.id}><b>{m.name}</b><small>{`${m.rewrittenLines} líneas reescritas${m.active ? '' : ' · inactivo'}${m.archived ? ' · archivado' : ''}`}</small></li>)}</ul>}
            {v.rewrittenLines.length > 0 && <ul className="list">{v.rewrittenLines.map((l, i) => <li key={i}><small>{`${models.get(l.modelId) ?? l.modelId}: ${line117(l.before, mats, pres)} → ${line117(l.after, mats, pres)}`}</small></li>)}</ul>}
          </>
        )}
      </section>
      <section className="stack">
        <h3>Saldos</h3>
        <div className="card">
          <p>{`Antes: ${stock117(b.before)}`}</p>
          <p>{`Después: ${stock117(b.after)}`}</p>
          <small>{`${b.changed ? `${b.movedCounts.length} movimientos de saldo.` : 'Sin cambios de saldo.'}${b.alreadyMigrated ? ' Saldos ya migrados.' : ''}${v.originMap.length > 0 ? ` ${v.originMap.length} orígenes reasignados.` : ''}`}</small>
          {b.movedCounts.length > 0 && <ul className="list">{b.movedCounts.map((m) => <li key={m.index}><small>{`${m.total} · ${m.fromKey} → ${m.toKey}`}</small></li>)}</ul>}
        </div>
      </section>
      <label className="check">
        <input type="checkbox" data-testid="merge-confirm-check" checked={checked} disabled={busy} onChange={(e) => onCheck(e.currentTarget.checked)} />
        <span>{`Confirmo unir «${s.name}» en «${t.name}». La ficha origen quedará inactiva.`}</span>
      </label>
      <div className="actions">
        <button type="button" className="btn light" disabled={busy} onClick={onBack}>Volver</button>
        <button type="button" className="btn" data-testid="merge-confirm" disabled={!checked || busy} onClick={onConfirm}>{busy ? 'Uniendo…' : 'Unir fichas'}</button>
      </div>
    </>
  );
}

export function MergeMaterials117(props: MergeMaterialsProps117) {
  const {
    items, close, port = http117, onChanged, onReceipt,
    scope = null, view, initialReceipt = null,
  } = props;
  // La ficha abierta es siempre el DESTINO que se conserva; la buscada es el ORIGEN archivado.
  const targetRecord = (props.target ?? props.source) as MaterialRecord;
  const [receipt, setReceipt] = useState<MaterialMergeReceiptSummary117 | null>(
    () => initialReceipt ?? load117(targetRecord.id, scope),
  );
  const [phase, setPhase] = useState<'pick' | 'preview' | 'receipt'>(() =>
    (view === 'pick' ? 'pick' : receipt ? 'receipt' : 'pick'),
  );
  const [q, setQ] = useState('');
  const [originId, setOriginId] = useState<string | null>(null);
  const [finalName, setFinalName] = useState('');
  const [preview, setPreview] = useState<MaterialMergePreviewResponse117 | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; retry?: 'preview' | 'confirm' | 'undo' } | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const conserveRef = useRef<HTMLButtonElement>(null);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const opIdRef = useRef<string | null>(null);
  const undoOpIdRef = useRef<string | null>(null);
  const refocusUndoRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      mountedRef.current = false;
      if (dialog?.open) dialog.close();
      if (openerRef.current?.isConnected) openerRef.current.focus();
    };
  }, []);

  useEffect(() => {
    if (view === 'receipt' && !receipt) {
      if (typeof port.list !== 'function') return undefined;
      let cancelled = false;
      void port.list().then((list) => {
        if (cancelled || !mountedRef.current) return;
        const found = mergeReceiptFor117(list, targetRecord.id);
        if (!found) return;
        save117(targetRecord.id, found, scope);
        setReceipt(found);
        setPhase('receipt');
        onReceipt?.(found);
      }).catch(() => undefined);
      return () => { cancelled = true; };
    }
    return undefined;
    // Sólo recupera el recibo pedido desde el menú cuando no estaba en caché local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (phase === 'pick') searchRef.current?.focus();
    else if (phase === 'preview') dialogRef.current?.querySelector<HTMLElement>('input[type=checkbox]')?.focus();
    else (undoRef.current ?? dialogRef.current?.querySelector<HTMLElement>('[data-testid="merge-close"]'))?.focus();
  }, [phase]);

  useEffect(() => {
    if (conflict) conserveRef.current?.focus();
    else if (refocusUndoRef.current) {
      refocusUndoRef.current = false;
      undoRef.current?.focus();
    }
  }, [conflict]);

  const needle = normalizeName(q);
  const matches = items.filter((m) => m.id !== targetRecord.id && m.active && (!needle || normalizeName(m.name).includes(needle)));
  const origin = matches.find((m) => m.id === originId) ?? null;

  const begin = (): boolean => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setStatus('');
    return true;
  };
  const end = (): void => {
    busyRef.current = false;
    if (mountedRef.current) setBusy(false);
  };
  const closeSheet = (): void => {
    if (busyRef.current) return;
    dialogRef.current?.close();
    close();
  };
  const dismissConflict = (text: string): void => {
    refocusUndoRef.current = true;
    setConflict(null);
    setStatus(text);
  };
  const escape = (): void => {
    if (conflict) dismissConflict('Cambios posteriores conservados. El recibo no cambió.');
    else if (!busyRef.current) closeSheet();
  };
  const back = (): void => {
    if (busyRef.current) return;
    setPreview(null);
    setPhase('pick');
    setChecked(false);
    setError(null);
    opIdRef.current = null;
  };

  const runPreview = async (): Promise<void> => {
    if (!origin || !begin()) return;
    const clean = finalName.trim();
    try {
      const res = await port.preview({
        sourceId: origin.id,
        targetId: targetRecord.id,
        ...(clean && clean !== targetRecord.name ? { name: clean } : {}),
      });
      if (!mountedRef.current) return;
      setPreview(res);
      setPhase('preview');
      setChecked(false);
      opIdRef.current = null;
    } catch (e) {
      if (mountedRef.current) setError({ text: `No se pudo revisar. ${mergeFail117(e).text}`, retry: 'preview' });
    } finally {
      end();
    }
  };

  const saveReceipt = (next: MaterialMergeReceiptSummary117): void => {
    setReceipt(next);
    // El id válido es el de la ficha abierta (destino); ella es la que conserva el recibo.
    save117(targetRecord.id, next, scope);
    onReceipt?.(next);
  };

  const runConfirm = async (): Promise<void> => {
    if (!preview || !checked || !begin()) return;
    const opId = opIdRef.current ?? (opIdRef.current = newOpId117());
    try {
      const res = await port.confirm({ previewToken: preview.previewToken, opId });
      if (!mountedRef.current) return;
      opIdRef.current = null;
      saveReceipt(res.receipt);
      setPreview(null);
      setPhase('receipt');
      setStatus(res.status === 'duplicate' ? 'La unión ya se había aplicado; este es el recibo.' : 'Fichas unidas. El recibo queda disponible.');
      onChanged?.();
    } catch (e) {
      if (mountedRef.current) setError({ text: `No se pudo unir. ${mergeFail117(e).text}`, retry: 'confirm' });
    } finally {
      end();
    }
  };

  const runUndo = async (): Promise<void> => {
    if (!receipt || receipt.reversal || !begin()) return;
    const undoOpId = undoOpIdRef.current ?? (undoOpIdRef.current = newOpId117());
    try {
      const res = await port.undo(receipt.opId, { undoOpId });
      if (!mountedRef.current) return;
      undoOpIdRef.current = null;
      saveReceipt(res.receipt);
      setStatus(res.status === 'duplicate' ? 'Sin cambios: la unión ya estaba deshecha.' : 'Sin cambios: unión deshecha. El recibo se conserva.');
      onChanged?.();
    } catch (e) {
      if (!mountedRef.current) return;
      const info = mergeFail117(e);
      if (info.r === 'already_reverted') {
        undoOpIdRef.current = null;
        setStatus('Sin cambios: la unión ya estaba deshecha.');
        return;
      }
      if (info.r && mergeConflict117.has(info.r)) {
        // El recibo sigue visible e intacto; el aviso devuelve el foco a Deshacer al cerrarse.
        setConflict(info.text);
        return;
      }
      setError({ text: `No se pudo deshacer. ${info.text}`, retry: 'undo' });
    } finally {
      end();
    }
  };

  const retry = (): void => {
    const action = error?.retry;
    if (action === 'preview') void runPreview();
    else if (action === 'confirm') void runConfirm();
    else if (action === 'undo') void runUndo();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>): void => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    escape();
  };
  const onCancel = (e: SyntheticEvent<HTMLDialogElement>): void => {
    e.preventDefault();
    escape();
  };

  return (
    <dialog ref={dialogRef} className="clientDialog merge117" aria-label="Unir fichas" onCancel={onCancel} onKeyDown={onKeyDown}>
      <style>{mergeMaterialsStyle117 + REFLOW117}</style>
      <form className="clientForm sheet" onSubmit={(e) => e.preventDefault()} aria-busy={busy}>
        <div className="head">
          <h2>{phase === 'receipt' ? 'Resultado' : 'Unir fichas'}</h2>
          <button type="button" className="btn light" data-testid="merge-close" disabled={busy || conflict !== null} onClick={closeSheet}>Cerrar</button>
        </div>

        {phase === 'pick' && (
          <>
            <div className="card stack" data-testid="merge-target">
              <span className="badge ok">Destino</span>
              <h3>{targetRecord.name}</h3>
              <small>Esta ficha se conserva. Busca la ficha origen que quedará inactiva.</small>
            </div>
            <div className="field">
              <label htmlFor="merge-search">Buscar ficha origen</label>
              <input ref={searchRef} id="merge-search" data-testid="merge-search" type="search" value={q} placeholder="Nombre de la flor o insumo origen" onChange={(e) => setQ(e.currentTarget.value)} />
            </div>
            <div className="stack" aria-label="Fichas origen">
              {matches.length === 0 ? <p className="msg">No hay otra ficha activa que coincida.</p> : matches.map((m) => (
                <button key={m.id} type="button" className="pick" aria-pressed={origin?.id === m.id} data-testid="merge-candidate" data-material-id={m.id} onClick={() => { setOriginId(m.id); setError(null); }}>
                  <b>{m.name}</b>
                  <small>{`${m.kind || 'Insumo'} · ${m.recipeUnit || 'sin unidad'}`}</small>
                </button>
              ))}
            </div>
            {origin && (
              <div className="field">
                <label htmlFor="merge-name">Nombre de la ficha que queda (opcional)</label>
                <input id="merge-name" data-testid="merge-name" type="text" value={finalName} placeholder={targetRecord.name} onChange={(e) => setFinalName(e.currentTarget.value)} />
                <small>{`Vacío o igual al destino conserva «${targetRecord.name}».`}</small>
              </div>
            )}
            <div className="actions">
              <button type="button" className="btn light" disabled={busy} onClick={closeSheet}>Cancelar</button>
              <button type="button" className="btn" data-testid="merge-preview" disabled={!origin || busy} onClick={() => void runPreview()}>{busy ? 'Revisando…' : 'Revisar unión'}</button>
            </div>
          </>
        )}

        {phase === 'preview' && preview && (
          <Preview117 v={preview.preview} items={items} checked={checked} busy={busy} onCheck={setChecked} onBack={back} onConfirm={() => void runConfirm()} />
        )}

        {phase === 'receipt' && receipt && (
          <div className="card stack" data-testid="merge-receipt">
            <div className="row">
              <h3>Recibo</h3>
              {!receipt.reversal && (
                <button ref={undoRef} type="button" className="btn light" data-testid="merge-undo" disabled={busy || conflict !== null} onClick={() => void runUndo()}>{busy ? 'Deshaciendo…' : 'Deshacer'}</button>
              )}
            </div>
            {status !== '' && <p className="msg notice" role="status">{status}</p>}
            <small className="code">{`Operación ${receipt.opId}`}</small>
            <small>{`${date117(receipt.at)} · Taller ${receipt.workshop} · Época ${receipt.epoch} · Base ${receipt.baseSeq}`}</small>
            <ul className="list">
              {receipt.changes.map((c) => <li key={`${c.entity}-${c.id}`}><small>{`${ENTITY117[c.entity] ?? c.entity} · ${c.id} · revisión ${c.revision}`}</small></li>)}
            </ul>
            {receipt.reversal && <p className="msg notice">{`Deshecho el ${date117(receipt.reversal.at)} · ${receipt.reversal.opId}`}</p>}
            <small>El recibo sigue disponible aunque cierres la hoja.</small>
          </div>
        )}

        {error && (
          <div className="msg err" role="alert">
            <span>{error.text}</span>
            {error.retry && <button type="button" className="btn light" data-testid="merge-retry" disabled={busy} onClick={retry}>Reintentar</button>}
          </div>
        )}
      </form>

      {conflict && (
        <div className="over" role="alertdialog" aria-modal="true" aria-labelledby="merge-conflict-title" aria-describedby="merge-conflict-desc">
          <div className="card stack">
            <h3 id="merge-conflict-title">No se puede deshacer</h3>
            <p id="merge-conflict-desc">{`${conflict} No se deshizo nada y el recibo queda intacto.`}</p>
            <div className="actions">
              <button ref={conserveRef} type="button" className="btn" data-testid="merge-conserve" onClick={() => dismissConflict('Cambios posteriores conservados. El recibo no cambió.')}>Conservar</button>
              <button type="button" className="btn light" data-testid="merge-unchanged" onClick={() => dismissConflict('Sin cambios. El recibo no cambió.')}>Sin cambios</button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
