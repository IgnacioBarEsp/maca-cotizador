import { useEffect, useRef, useState } from 'react';
import type { BinKind555 } from '../../../shared/src/domain/bin555';
import type { BinPort555 } from '../catalog/bin555';

/**
 * Hoja «Mover a la papelera» (#555, P-121). Opens with the focus on keeping the record; the red link moves it. Nothing is
 * written until the link is pressed, and closing the sheet in any way keeps the record.
 */

export const BIN_NOTE555 = 'Se conservan pedidos, pagos y cotizaciones. Puedes recuperar este registro en Más → Papelera.';
export const BIN_NOTICE555 = 'En Más → Papelera.';
export const BIN_ASK_ADMIN555 = 'Pide a una administradora que recupere el registro.';

const KEEP555: Record<BinKind555, string> = {
  client: 'Conservar ficha',
  model: 'Conservar ramo',
  material: 'Conservar insumo',
};

export const binStyle555 = `
.answer117 .link.red{color:#a53235}
.answer117 .binNote{margin:0;color:#425267}
.answer117 .binNotice{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0;padding:10px 12px;border-radius:12px;background:#183551;color:#fff}
.answer117 .binNotice .link{color:#fff}
`;

export function MoveToBin555({ kind, name, keep, move }: {
  kind: BinKind555;
  name: string;
  keep: () => void;
  move: () => Promise<void>;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const keepRef = useRef<HTMLButtonElement | null>(null);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
    keepRef.current?.focus();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const confirm = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      await move();
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : 'No se pudo mover a la papelera.');
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="clientDialog"
      aria-labelledby="bin-move-title"
      data-testid="bin-move-sheet"
      onCancel={(event) => {
        event.preventDefault();
        if (!busyRef.current) keep();
      }}
    >
      <div className="clientForm stack">
        <h2 id="bin-move-title">Mover a la papelera</h2>
        <p><b>{name}</b></p>
        <p className="binNote">{BIN_NOTE555}</p>
        {error ? <div className="msg warn" role="alert">{error}</div> : null}
        <div className="dialogActions">
          <button ref={keepRef} type="button" className="btn" data-testid="bin-keep" disabled={busy} onClick={keep}>
            {KEEP555[kind]}
          </button>
          <button type="button" className="link red" data-testid="bin-move" disabled={busy} aria-busy={busy} onClick={() => { void confirm(); }}>
            Mover a la papelera
          </button>
        </div>
      </div>
    </dialog>
  );
}

/** Aviso «En Más → Papelera.» with Deshacer, after a move. */
export function BinNotice555({ undo, busy, error }: { undo: () => void; busy: boolean; error: string }) {
  return (
    <div className="stack">
      <p className="binNotice" role="status" data-testid="bin-notice">
        <span>{BIN_NOTICE555}</span>
        <button type="button" className="link" data-testid="bin-undo" disabled={busy} aria-busy={busy} onClick={undo}>
          Deshacer
        </button>
      </p>
      {error ? <p className="msg warn" role="alert">{error}</p> : null}
    </div>
  );
}

type Pending555 = { kind: BinKind555; id: string; name: string };

/** State of the sheet and of the notice with Deshacer for one screen. */
export function useBinMove555(port: BinPort555 | undefined) {
  const [sheet, setSheet] = useState<Pending555 | null>(null);
  const [moved, setMoved] = useState<Pending555 | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return {
    available: port !== undefined,
    open: (kind: BinKind555, id: string, name: string) => { setError(''); setSheet({ kind, id, name }); },
    sheet: sheet && port ? (
      <MoveToBin555
        kind={sheet.kind}
        name={sheet.name}
        keep={() => setSheet(null)}
        move={async () => {
          await port.move(sheet.kind, sheet.id);
          setSheet(null);
          setMoved(sheet);
        }}
      />
    ) : null,
    notice: moved && port ? (
      <BinNotice555
        busy={busy}
        error={error}
        undo={() => {
          if (busy) return;
          setBusy(true);
          setError('');
          port.undo(moved.kind, moved.id).then(() => {
            setMoved(null);
          }, (cause: unknown) => {
            setError(cause instanceof Error && cause.message ? cause.message : 'No se pudo deshacer.');
          }).finally(() => setBusy(false));
        }}
      />
    ) : null,
    /** The record just moved, so the screen can leave its detail. */
    moved,
    dismiss: () => { setMoved(null); setError(''); },
  };
}
