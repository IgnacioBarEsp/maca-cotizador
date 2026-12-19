import { useEffect, useRef, useState } from 'react';
import { UNDO_WINDOW_555_MS, type BinKind555 } from '../../../shared/src/domain/bin555';
import type { BinPort555 } from '../catalog/bin555';

/**
 * Hoja «Mover a la papelera» (#555, P-121). Opens with the focus on keeping the record; the red link moves it. Nothing is
 * written until the link is pressed, and closing the sheet in any way keeps the record. The texts name the type instead
 * of «registro» (m7).
 */

const THIS555: Record<BinKind555, string> = { client: 'este cliente', model: 'este ramo', material: 'este insumo' };

export const binNote555 = (kind: BinKind555): string =>
  `Se conservan pedidos, pagos y cotizaciones. Puedes recuperar ${THIS555[kind]} en Más → Papelera.`;
export const BIN_NOTICE555 = 'En Más → Papelera.';
export const BIN_ASK_ADMIN555 = 'Pide a una administradora que lo recupere.';
/** For an account that is not an administrator: Deshacer lasts 15 minutes, then only an administrator recovers it (m6, m2). */
export const BIN_ONLY_ADMIN555 = 'Puedes deshacerlo durante 15 minutos. Después, solo una administradora puede recuperarlo.';
/** Deshacer pressed after those 15 minutes by an account that is not an administrator (m2, vuelta 3). */
export const BIN_UNDO_LATE555 = 'Pasaron 15 minutos. Pide a una administradora que lo recupere.';

/** «2 ramos quedan por revisar: Luna y Sol.» for the bouquets that use a supply moved to the bin (M3). */
export function affectedText555(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  // m4 (vuelta 3): three names at most, then «y N más», so a supply used by many bouquets keeps a short sheet.
  const shown = names.length > 3 ? [...names.slice(0, 3), `${names.length - 3} más`] : [...names];
  const list = shown.length === 1 ? shown[0] : `${shown.slice(0, -1).join(', ')} y ${shown[shown.length - 1]}`;
  return names.length === 1 ? `1 ramo queda por revisar: ${list}.` : `${names.length} ramos quedan por revisar: ${list}.`;
}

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

export function MoveToBin555({ kind, name, keep, move, affected = [], admin = true }: {
  kind: BinKind555;
  name: string;
  keep: () => void;
  move: () => Promise<void>;
  affected?: readonly string[];
  admin?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const keepRef = useRef<HTMLButtonElement | null>(null);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const review = affectedText555(affected);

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
        <p className="binNote">{binNote555(kind)}</p>
        {review ? <p className="msg warn" data-testid="bin-affected">{review}</p> : null}
        {admin ? null : <p className="binNote" data-testid="bin-only-admin">{BIN_ONLY_ADMIN555}</p>}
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

/** Aviso «En Más → Papelera.» with Deshacer, after a move. Deshacer takes the focus when it appears (m9). */
export function BinNotice555({ undo, busy, error }: { undo: () => void; busy: boolean; error: string }) {
  const undoRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { undoRef.current?.focus(); }, []);
  return (
    <div className="stack">
      <p className="binNotice" role="status" data-testid="bin-notice">
        <span>{BIN_NOTICE555}</span>
        <button ref={undoRef} type="button" className="link" data-testid="bin-undo" disabled={busy} aria-busy={busy} onClick={undo}>
          Deshacer
        </button>
      </p>
      {error ? <p className="msg warn" role="alert">{error}</p> : null}
    </div>
  );
}

type Pending555 = { kind: BinKind555; id: string; name: string };
type Moved555 = Pending555 & { opId: string; at: number };

/** State of the sheet and of the notice with Deshacer for one screen. */
export function useBinMove555(port: BinPort555 | undefined) {
  const [sheet, setSheet] = useState<Pending555 | null>(null);
  const [moved, setMoved] = useState<Moved555 | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return {
    available: port !== undefined,
    open: (kind: BinKind555, id: string, name: string) => { setError(''); setSheet({ kind, id, name }); },
    sheet: sheet && port ? (
      <MoveToBin555
        kind={sheet.kind}
        name={sheet.name}
        affected={port.affected(sheet.kind, sheet.id)}
        admin={port.admin}
        keep={() => setSheet(null)}
        move={async () => {
          const opId = await port.move(sheet.kind, sheet.id);
          setSheet(null);
          setMoved({ ...sheet, opId, at: Date.now() });
        }}
      />
    ) : null,
    notice: moved && port ? (
      <BinNotice555
        busy={busy}
        error={error}
        undo={() => {
          if (busy) return;
          // m2 (vuelta 3): the server takes Deshacer from someone who is not an administrator only within 15 minutes.
          if (!port.admin && Date.now() - moved.at >= UNDO_WINDOW_555_MS) {
            setError(BIN_UNDO_LATE555);
            return;
          }
          setBusy(true);
          setError('');
          port.undo(moved.kind, moved.id, moved.opId).then(() => {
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
