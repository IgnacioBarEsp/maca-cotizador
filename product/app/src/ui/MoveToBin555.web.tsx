import { useEffect, useRef, useState } from 'react';
import { UNDO_WINDOW_555_MS, type BinKind555 } from '../../../shared/src/domain/bin555';
import {
  duplicateRestoreNotice555, isLateUndoReason555, isScopeError555, nextAttemptId555, pendingAttempts555,
  pendingFromAttempts555, pendingStatus555, restorePendingNotice555, restoredNotice555, stateWaitsFor555,
  withPendingAttempts555,
  type BinEntry555, type BinPendingAttempt555, type BinPort555, type BinTrack555, type BinTrackerBinding555,
  type BinTrackerState555, type RestoreState555, type RestoreTrack555,
} from '../catalog/bin555';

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
  const hold555 = process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';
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

  if (hold555) return null;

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
  const hold555 = process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';
  const undoRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { undoRef.current?.focus(); }, []);
  if (hold555) return null;
  return (
    <div className="stack">
      <p className="binNotice" role="status" data-testid="bin-notice">
        <span>{BIN_NOTICE555}</span>
        <button ref={undoRef} type="button" className="link" data-testid="bin-undo" disabled={busy} aria-busy={busy} onClick={undo}>
          Deshacer
        </button>
      </p>
      {error ? <p className="msg warn" role="alert" data-testid="bin-alert">{error}</p> : null}
    </div>
  );
}

type Pending555 = { kind: BinKind555; id: string; name: string };
type Moved555 = Pending555 & { opId: string; at: number };
type Undoing555 = Pending555 & { opId: string; at: number; scope: string | null };

const joinText555 = (previous: string, next: string): string => {
  const before = previous.trim();
  const after = next.trim();
  if (!before) return after;
  if (!after || before.includes(after)) return before;
  return `${before} ${after}`;
};

const undoRejectionBase555 = (reason: string, name: string | null, late: boolean): string => {
  if (isLateUndoReason555(reason)) return BIN_UNDO_LATE555;
  if (reason === 'forbidden') return late ? BIN_UNDO_LATE555 : BIN_ASK_ADMIN555;
  if (reason === 'duplicate_active') return duplicateRestoreNotice555(name);
  if (reason === 'gone') return 'Ya no está disponible.';
  if (reason === 'conflict') return 'Otra persona cambió la ficha. Sigue en la papelera.';
  if (reason === 'scope') return 'La sesión cambió. Vuelve a abrir la papelera.';
  return 'No se pudo deshacer. Sigue en la papelera.';
};

/** State of the sheet and of the notice with Deshacer for one screen. */
export function useBinMove555(port: BinPort555 | undefined, trackerOverride?: BinTrackerBinding555) {
  const hold555 = process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === 'true';
  const [sheet, setSheet] = useState<Pending555 | null>(null);
  const [moved, setMoved] = useState<Moved555 | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [undoing, setUndoing] = useState<Undoing555 | null>(null);
  const alive = useRef(true);
  const portRef = useRef(port);
  portRef.current = port;
  const trackerRef = useRef<BinTrackerBinding555 | undefined>(trackerOverride ?? port?.tracker);
  trackerRef.current = trackerOverride ?? port?.tracker;
  const undoInFlight = useRef(false);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const updateTracker = (scope: string | null, updater: (previous: BinTrackerState555) => BinTrackerState555) => {
    const binding = trackerRef.current;
    if (!binding) return;
    if (scope !== null && binding.scope !== scope) return;
    // A late result of another session/scope must not overwrite the current tracker.
    binding.update((previous) => (previous.scope === binding.scope ? updater(previous) : previous));
  };

  /** Synchronous claim/release in the shell tracker, tied to the scope in flight. */
  const transactTracker = (
    scope: string | null,
    updater: (previous: BinTrackerState555) => BinTrackerState555 | null,
  ): BinTrackerState555 | null => {
    const binding = trackerRef.current;
    if (!binding) return null;
    if (scope !== null && binding.scope !== scope) return null;
    const scoped = (previous: BinTrackerState555): BinTrackerState555 | null => {
      if (previous.scope !== binding.scope) return null;
      const next = updater(previous);
      return next && next.scope === binding.scope ? next : null;
    };
    if (binding.transact) return binding.transact(scoped);
    let next: BinTrackerState555 | null = null;
    binding.update((previous) => {
      const applied = scoped(previous);
      if (!applied) return previous;
      next = applied;
      return applied;
    });
    return next;
  };

  const settleUndo = (current: Undoing555, state: RestoreState555) => {
    if (state.status === 'pending') return;
    const late = Date.now() - current.at >= UNDO_WINDOW_555_MS;
    if (state.status === 'restored') {
      updateTracker(current.scope, (previous) => {
        const remaining = previous.tracks.filter((item) => !(item.action === 'restore' && item.track.opId === current.opId));
        const nextStatus = previous.alert ? previous.status : restoredNotice555(current.name);
        return { ...previous, tracks: remaining, status: nextStatus };
      });
      if (alive.current) {
        setUndoing(null);
        setBusy(false);
        setError('');
        setMoved(null);
      }
      return;
    }
    const base = state.status === 'duplicate'
      ? duplicateRestoreNotice555(state.name ?? current.name)
      : undoRejectionBase555(state.reason, current.name, late);
    const trackerText = state.status === 'duplicate'
      ? base
      : (current.name.trim() ? `${current.name.trim()}: ${base}` : base);
    updateTracker(current.scope, (previous) => {
      const remaining = previous.tracks.filter((item) => !(item.action === 'restore' && item.track.opId === current.opId));
      return { ...previous, tracks: remaining, status: '', alert: joinText555(previous.alert, trackerText) };
    });
    if (alive.current) {
      setUndoing(null);
      setBusy(false);
      setError(base);
    }
  };

  // Reuse the same restoreState port as the Papelera screen: while the outbox keeps the op it stays pending, even offline.
  useEffect(() => {
    if (!undoing || undoInFlight.current) return;
    const portNow = portRef.current;
    if (!portNow?.restoreState) return;
    const current = undoing;
    const restoreState = portNow.restoreState;
    const track: RestoreTrack555 = { opId: current.opId, kind: current.kind, id: current.id };
    undoInFlight.current = true;
    void restoreState(track).then((state) => {
      undoInFlight.current = false;
      settleUndo(current, state);
    }, (cause: unknown) => {
      undoInFlight.current = false;
      if (isScopeError555(cause)) settleUndo(current, { status: 'rejected', reason: 'scope' });
      // A transient/offline read leaves the notice pending and retries on the next render/snapshot.
    });
  });

  const startUndo = async (current: Moved555) => {
    const portNow = portRef.current;
    if (!portNow) {
      if (alive.current) setBusy(false);
      return;
    }
    const binding = trackerRef.current;
    const actionScope = binding?.scope ?? null;
    const entry: BinEntry555 = {
      kind: current.kind, id: current.id, name: current.name, folio: null, recipient: null,
      since: new Date(current.at).toISOString(), retired: false, outcome: null, returnsTo: null,
      advanceAgain: false, refundCents: 0, deliveryDate: null,
    };
    const attemptId = nextAttemptId555('undo');
    let reserved = false;
    let blocked = false;
    let beforeClaim: { status: string; alert: string } | null = null;
    let claimed: { status: string; alert: string } | null = null;
    if (binding?.transact) {
      const attempt: BinPendingAttempt555 = { attemptId, action: 'restore', entry };
      const next = transactTracker(actionScope, (previous) => {
        if (stateWaitsFor555(previous, 'restore', entry)) {
          blocked = true;
          return null;
        }
        beforeClaim = { status: previous.status, alert: previous.alert };
        const attempts = [...pendingAttempts555(previous), attempt];
        const base = withPendingAttempts555(previous, attempts);
        const status = pendingStatus555(previous.tracks, pendingFromAttempts555(attempts));
        claimed = { status, alert: '' };
        return { ...base, status, alert: '' };
      });
      if (next === null) {
        if (alive.current) {
          setUndoing(null);
          setBusy(false);
          if (!blocked) setError('La sesión cambió. Vuelve a abrir la papelera.');
        }
        return;
      }
      reserved = true;
    }
    const settleReservation = (updater: (previous: BinTrackerState555) => BinTrackerState555): boolean => {
      if (!reserved) {
        updateTracker(actionScope, updater);
        return true;
      }
      const applied = transactTracker(actionScope, (previous) => {
        const attempts = pendingAttempts555(previous).filter((item) => item.attemptId !== attemptId);
        return updater(withPendingAttempts555(previous, attempts));
      });
      reserved = false;
      return applied !== null;
    };
    const releaseReservation = (): void => {
      if (!reserved) return;
      const before = beforeClaim;
      const claimedState = claimed;
      transactTracker(actionScope, (previous) => {
        const attempts = pendingAttempts555(previous);
        if (!attempts.some((item) => item.attemptId === attemptId)) return null;
        const next = withPendingAttempts555(previous, attempts.filter((item) => item.attemptId !== attemptId));
        if (before && claimedState && previous.status === claimedState.status && previous.alert === claimedState.alert) {
          return { ...next, status: before.status, alert: before.alert };
        }
        return next;
      });
      reserved = false;
    };
    try {
      const result = await portNow.undo(current.kind, current.id, current.opId);
      if (result === undefined) {
        if (alive.current) {
          setUndoing(null);
          setBusy(false);
          setMoved(null);
        }
        return;
      }
      if (result.status === 'restored') {
        settleReservation((previous) => {
          const before = beforeClaim;
          const claimedState = claimed;
          if (before && claimedState && previous.status === claimedState.status && previous.alert === claimedState.alert) {
            return {
              ...previous,
              status: before.alert ? before.status : restoredNotice555(current.name),
              alert: before.alert,
            };
          }
          return {
            ...previous,
            status: previous.alert ? previous.status : restoredNotice555(current.name),
          };
        });
        if (alive.current) {
          setUndoing(null);
          setBusy(false);
          setMoved(null);
          setError('');
        }
        return;
      }
      if (result.status === 'duplicate') {
        const text = duplicateRestoreNotice555(result.name);
        settleReservation((previous) => {
          const before = beforeClaim;
          const claimedState = claimed;
          const baseAlert = before && claimedState && previous.status === claimedState.status && previous.alert === claimedState.alert
            ? before.alert
            : previous.alert;
          return { ...previous, status: '', alert: joinText555(baseAlert, text) };
        });
        if (alive.current) {
          setUndoing(null);
          setBusy(false);
          setError(text);
        }
        return;
      }
      const track: RestoreTrack555 = { opId: result.opId, kind: current.kind, id: current.id };
      const item: BinTrack555 = { action: 'restore', track, name: current.name, entry, undoAt: current.at };
      settleReservation((previous) => {
        const already = previous.tracks.some((existing) => existing.action === 'restore' && (
          existing.track.opId === track.opId
          || (existing.track.kind === current.kind && existing.track.id === current.id)
        ));
        const nextTracks = already ? previous.tracks : [...previous.tracks, item];
        return { ...previous, tracks: nextTracks, status: restorePendingNotice555(current.name), alert: '' };
      });
      if (alive.current) {
        setUndoing({
          opId: result.opId, kind: current.kind, id: current.id, name: current.name, at: current.at, scope: actionScope,
        });
        setBusy(true);
        setError('');
      }
    } catch (cause) {
      if (alive.current) {
        setError(cause instanceof Error && cause.message ? cause.message : 'No se pudo deshacer.');
        setBusy(false);
      }
    } finally {
      releaseReservation();
    }
  };

  return {
    available: !hold555 && port !== undefined,
    open: (kind: BinKind555, id: string, name: string) => {
      if (hold555) return;
      setError(''); setSheet({ kind, id, name });
    },
    sheet: !hold555 && sheet && port ? (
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
    notice: !hold555 && moved && port ? (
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
          setUndoing(null);
          setBusy(true);
          setError('');
          void startUndo(moved);
        }}
      />
    ) : null,
    /** The record just moved, so the screen can leave its detail. */
    moved: hold555 ? null : moved,
    dismiss: () => { setMoved(null); setError(''); setUndoing(null); setBusy(false); },
  };
}
