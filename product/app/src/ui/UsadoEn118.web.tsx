// Hoja de lectura «Ramos que lo usan» (#657): por insumo, lista ramos activos del catálogo real.
// Sin escrituras, sin costos y sin ramos inactivos; el foco entra a la hoja y vuelve a su disparador.
import { useEffect, useRef, useState } from 'react';
import type { ModelRecord } from '../catalog/repository';
import { ramosQueUsan118, type RamoUsadoEn118 } from '../catalog/usadoEn118';
import { ModalDialog117 } from './modalDialog117';

type Estado118 =
  | { status: 'loading' }
  | { status: 'ready'; ramos: readonly RamoUsadoEn118[] }
  | { status: 'error' };

const usadoEnStyle118 = `
.usedIn118{display:grid;gap:12px;min-width:0;padding:8px 0}
.usedIn118 .usedInHead{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px}
.usedIn118 h2{margin:0;font:400 1.5rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
.usedIn118 .usedInSub{margin:4px 0 0;color:var(--k-dim,#516173);font:400 .95rem/1.4 var(--k-sans,system-ui,sans-serif)}
.usedIn118 .usedInList{display:grid;gap:0;margin:0;padding:0;list-style:none}
.usedIn118 .usedInItem{display:flex;align-items:center;min-height:48px;padding:8px 0;border-bottom:1px solid var(--k-rule,#e1d9ca);color:var(--k-ink,#183551);font:400 1.05rem/1.3 var(--k-serif,Georgia,serif);overflow-wrap:anywhere}
.usedIn118 .usedInNote{margin:0;color:var(--k-dim,#516173);font:400 .95rem/1.4 var(--k-sans,system-ui,sans-serif)}
.usedIn118 .usedInError{margin:0;color:#a3261b;font:400 .92rem/1.4 var(--k-sans,system-ui,sans-serif)}
`;

export function UsadoEn118({
  material,
  loadModels,
  returnFocusTo,
  onClose,
}: {
  material: { id: string; name: string };
  loadModels: () => Promise<readonly ModelRecord[]>;
  returnFocusTo?: HTMLElement | null;
  onClose: () => void;
}) {
  const [state, setState] = useState<Estado118>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const loadRef = useRef(loadModels);
  loadRef.current = loadModels;

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    let task: Promise<readonly ModelRecord[]>;
    try {
      task = Promise.resolve(loadRef.current());
    } catch {
      setState({ status: 'error' });
      return () => { alive = false; };
    }
    task.then((models) => {
      if (!alive) return;
      setState({ status: 'ready', ramos: ramosQueUsan118(models, material.id) });
    }, () => {
      if (alive) setState({ status: 'error' });
    });
    return () => { alive = false; };
  }, [material.id, attempt]);

  return (
    <ModalDialog117
      className="clientDialog"
      labelledBy="used-in-title"
      testId="used-in-sheet"
      returnFocusTo={returnFocusTo}
      onEscape={onClose}
    >
      <style>{usadoEnStyle118}</style>
      <div className="usedIn118">
        <div className="usedInHead">
          <div>
            <h2 id="used-in-title">Ramos que lo usan</h2>
            <p className="usedInSub">{material.name}</p>
          </div>
          <button
            type="button"
            className="btn light"
            data-testid="used-in-close"
            data-autofocus
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
        {state.status === 'loading' ? <p className="usedInNote" role="status">Leyendo los ramos…</p> : null}
        {state.status === 'error' ? (
          <p className="usedInError" role="alert" data-testid="used-in-error">
            No se pudieron leer los ramos.{' '}
            <button type="button" className="link" onClick={() => setAttempt((value) => value + 1)}>
              Reintentar
            </button>
          </p>
        ) : null}
        {state.status === 'ready' ? (
          state.ramos.length > 0 ? (
            <ul className="usedInList" data-testid="used-in-list">
              {state.ramos.map((ramo) => (
                <li key={ramo.id} className="usedInItem" data-ramo-id={ramo.id}>{ramo.name}</li>
              ))}
            </ul>
          ) : (
            <p className="usedInNote" data-testid="used-in-empty">Todavía no se usa en un ramo.</p>
          )
        ) : null}
      </div>
    </ModalDialog117>
  );
}
