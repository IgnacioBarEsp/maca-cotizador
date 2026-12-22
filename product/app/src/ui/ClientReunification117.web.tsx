import * as React from 'react';

export interface ReunificationProfile {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly channel: string;
  readonly notes?: string | null;
}

export interface ReunificationCounts {
  readonly orders: number;
  readonly quotes: number;
  readonly seals: number;
  readonly folios?: readonly string[];
}

export interface ReunificationCard {
  readonly profile: ReunificationProfile;
  readonly counts: ReunificationCounts;
}

export interface ReunificationJoin {
  readonly id: string;
  readonly title: string;
  readonly by: string;
  /** Display-ready value, as returned by the parent's `when(x.at)`. */
  readonly at: string;
  readonly keep: string;
  readonly second: string;
  /** Every member of the join, for filtering history of any member (#629). */
  readonly memberIds?: readonly string[];
  /** Parent-computed equivalent of `canSplit(x)`. */
  readonly canSplit: boolean;
  /** Why the active latest join cannot be split (for example blocked Club attribution). */
  readonly blockedReason?: string | null;
  readonly split?: {
    readonly by: string;
    readonly at: string;
  } | null;
}

export interface ReunificationRecovery {
  readonly orders: number;
  readonly quotes: number;
  readonly seals: number;
}

export interface ReunificationSplit {
  readonly joinId: string;
  readonly saved: ReunificationProfile;
  readonly savedMembers?: readonly ReunificationProfile[];
  readonly current: ReunificationProfile;
  readonly recovery: ReunificationRecovery;
  readonly notesEditedSinceJoin: boolean;
}

export interface ReunificationUndo {
  readonly key?: string;
  readonly label: string;
  readonly message?: string;
  readonly onUndo: () => void;
  readonly autoFocus?: boolean;
  readonly disabled?: boolean;
}

export interface ClientReunification117Props {
  readonly primary: ReunificationCard;
  readonly secondary?: ReunificationCard | null;
  readonly history?: readonly ReunificationJoin[];
  /** When set, history keeps only joins where `keep`, `second` or `memberIds` matches. */
  readonly historyFor?: string | null;
  readonly split?: ReunificationSplit | null;
  readonly busy?: boolean;
  readonly rejected?: string | null;
  /** Why «Reunir fichas» is blocked for this pair (for example Club attribution). */
  readonly joinBlockedReason?: string | null;
  readonly undo?: ReunificationUndo | null;
  readonly embedded?: boolean;
  readonly onBack: () => void;
  readonly onMerge: () => void;
  readonly onKeepSeparate: () => void;
  readonly onOpenSplit: (joinId: string) => void;
  readonly onConfirmSplit: (joinId: string) => void;
  readonly onCloseSplit: () => void;
}

// #629: scoped to the component, inherits the v1.17 theme. Transparent content, no card wrapper or white cards;
// Volver sits above the serif title and the source-first comparison stacks on mobile with prototype spacing and rules.
const STYLE = `
.maca-reunify117{box-sizing:border-box;width:100%;max-width:100%;min-width:0;padding:0;background:transparent;color:#152e52;font:400 1rem/1.45 "Jakarta600",system-ui,sans-serif;overflow-wrap:anywhere;text-align:left}
.maca-reunify117 *,.maca-reunify117 *::before,.maca-reunify117 *::after{box-sizing:border-box}
.maca-reunify117 :is(.r-compare,.r-change,.r-splitPanel) :is(h1,h2,h3,p,small,b,button,summary,span,dt,dd){max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere}
.maca-reunify117 :is(button,summary){min-height:48px;min-width:48px;touch-action:manipulation}
.maca-reunify117 :is(button,summary):focus-visible{outline:3px solid #155eef;outline-offset:2px}
.maca-reunify117 .r-head{display:flex;flex-direction:column;flex-wrap:nowrap;align-items:flex-start;justify-content:flex-start;gap:12px;min-width:0;margin:0 0 20px;padding:0 0 16px;border-bottom:1px solid #e3e2dc}
.maca-reunify117 .r-head h1,.maca-reunify117 .r-compare h2,.maca-reunify117 .r-splitPanel h2,.maca-reunify117 .r-splitPanel h3{margin:0;font-family:"Caslon400",Georgia,serif;font-weight:400;line-height:1.15;color:#152e52}
.maca-reunify117 .r-head h1{font-size:clamp(1.75rem,5vw,2.25rem)}
.maca-reunify117 .r-compare h2{font-size:clamp(1.3rem,3.5vw,1.55rem)}
.maca-reunify117 .r-splitPanel h2{font-size:1.75rem}
.maca-reunify117 .r-splitPanel h3{font-size:1.3rem}
.maca-reunify117 .r-stack{display:flex;flex-direction:column;gap:10px;min-width:0}
.maca-reunify117 .r-joinCompare{gap:0}
.maca-reunify117 .r-joinCompare .r-stack{gap:10px}
.maca-reunify117 .r-split{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));align-items:start;gap:12px;min-width:0;margin:0;padding-bottom:18px;border-bottom:1px solid #e3e2dc}
.maca-reunify117 .r-split>*{min-width:0}
.maca-reunify117 .r-contact{gap:10px;min-width:0;padding:0;border:0;border-radius:0;background:transparent}
.maca-reunify117 .r-contact p,.maca-reunify117 .r-outcome p{margin:0}
.maca-reunify117 .r-notes{display:block;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5}
.maca-reunify117 small.r-notes,.maca-reunify117 .r-notes{font-size:.95rem}
.maca-reunify117 .r-outcome{gap:10px;margin-top:14px;padding:0;border:0;border-radius:0;background:transparent}
.maca-reunify117 .r-facts{display:flex;flex-direction:column;gap:6px;min-width:0;margin:2px 0;padding:0}
.maca-reunify117 .r-fact{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px;min-width:0;margin:0;padding:0;border:0;border-radius:0;background:transparent}
.maca-reunify117 .r-fact dt,.maca-reunify117 .r-fact dd{margin:0}
.maca-reunify117 .r-fact dt{font-size:.92rem;color:#40566b}
.maca-reunify117 .r-fact dd{font-weight:700}
.maca-reunify117 .r-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px;min-width:0;margin-top:4px}
.maca-reunify117 .r-actions>*{flex:1 1 170px;max-width:100%}
.maca-reunify117 .r-btn.r-btn,.maca-reunify117 .r-link.r-link{display:inline-flex;align-items:center;justify-content:center;width:auto;max-width:100%;min-height:48px;min-width:48px;padding:12px 16px;border-radius:13px;font:600 .95rem/1.25 "Jakarta600",system-ui,sans-serif;text-align:center;text-decoration:none;white-space:normal;overflow-wrap:anywhere;cursor:pointer;appearance:none;touch-action:manipulation}
.maca-reunify117 .r-btn.r-btn{border:1px solid #183e76;background:#183e76;color:#fff}
.maca-reunify117 .r-link.r-link{padding:10px 12px;border:1px solid #6f7f8f;background:transparent;color:#152e52;text-decoration:underline}
.maca-reunify117 .r-head .r-link.r-link{flex:0 1 auto;width:auto}
.maca-reunify117 :is(.r-btn,.r-link):disabled{opacity:.6;cursor:not-allowed}
.maca-reunify117 .r-history{min-width:0;margin-block:14px;border-block:1px solid #e3e2dc}
.maca-reunify117 .r-history>summary,.maca-reunify117 .r-compare summary{min-height:52px;padding:14px 0;cursor:pointer;overflow-wrap:anywhere;font-weight:600;line-height:1.35}
.maca-reunify117 .r-folios{min-width:0}
.maca-reunify117 .r-folios summary{font-size:.95rem}
.maca-reunify117 .r-folios p{margin:0;padding:0 0 10px}
.maca-reunify117 .r-change{display:grid;justify-items:start;gap:5px;min-width:0;padding:15px 0}
.maca-reunify117 .r-change+.r-change{border-top:1px solid #e3e2dc}
.maca-reunify117 .r-change b{font:400 1.2rem/1.34 "Caslon400",Georgia,serif}
.maca-reunify117 .r-change small{color:#40566b;line-height:1.45}
.maca-reunify117 .r-change small.r-blocked{color:#895d22}
.maca-reunify117 .r-change .r-link.r-link{margin-top:4px}
.maca-reunify117 .r-alert{margin:0;padding:12px;border-left:5px solid #895d22;background:#fff3d6;color:#152e52}
.maca-reunify117 .r-compare>.r-alert{margin-bottom:14px}
.maca-reunify117 .r-outcome>.r-alert{margin-top:0}
.maca-reunify117 .r-notice{position:fixed;inset-inline:0;margin-inline:auto;bottom:max(16px,env(safe-area-inset-bottom));z-index:70;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 14px;width:min(520px,calc(100vw - 24px));max-width:calc(100vw - 24px);padding:10px 12px 10px 16px;border:1px solid #6f7f8f;border-radius:14px;background:#fbfaf6;color:#152e52;box-shadow:0 10px 30px rgba(21,46,82,.22)}
.maca-reunify117 .r-noticeText{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}
.maca-reunify117 .r-notice>.r-btn:only-child{margin-left:auto}
.maca-reunify117.has-undo{padding-bottom:calc(180px + env(safe-area-inset-bottom))}
.maca-reunify117:focus{outline:none}
.maca-reunify117 .r-compare h1:focus-visible{outline:3px solid #155eef;outline-offset:2px}
.maca-reunify117 .r-veil{position:fixed;inset:0;z-index:50;place-items:center;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:20px;border:0;background:rgba(21,46,82,.48);color:#152e52;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
.maca-reunify117 .r-veil[open]{display:grid}
.maca-reunify117 .r-veil::backdrop{background:transparent}
.maca-reunify117 .r-splitPanel{display:flex;flex-direction:column;gap:12px;width:min(560px,100%);max-width:100%;max-height:calc(100dvh - 40px);min-width:0;padding:22px;border:1px solid #6f7f8f;border-radius:16px;background:#fbfaf6;color:#152e52;overflow-x:hidden;overflow-y:auto;box-shadow:0 18px 50px rgba(21,46,82,.28)}
.maca-reunify117 .r-splitPanel p{margin:0}
.maca-reunify117 .r-splitPanel .r-facts{margin:2px 0}
.maca-reunify117 .r-splitPanel .r-actions{margin-top:2px}
.maca-reunify117 .r-srOnly{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
@media (hover:hover){.maca-reunify117 .r-btn.r-btn:not(:disabled):hover{background:#102d58;border-color:#102d58}.maca-reunify117 .r-link.r-link:not(:disabled):hover{background:#eef2f7}}
.maca-reunify117 :is(.r-btn,.r-link):not(:disabled):active{transform:translateY(1px)}
@media (max-width:620px){.maca-reunify117 .r-split{grid-template-columns:1fr}.maca-reunify117 .r-actions>*{flex-basis:100%}.maca-reunify117 .r-veil{padding:12px}.maca-reunify117 .r-notice{bottom:calc(96px + env(safe-area-inset-bottom))}.maca-reunify117 .r-splitPanel{max-height:calc(100dvh - 24px);padding:16px}}
`;

function restoreSplitOpener(opener: HTMLElement | null): void {
  if (!opener || !opener.isConnected || typeof window === 'undefined') return;
  const restore = (): void => {
    if (!opener.isConnected) return;
    const rect = opener.getBoundingClientRect();
    const tabBar = typeof document === 'undefined' ? null : document.querySelector<HTMLElement>('[role="tablist"]');
    const tabTop = tabBar?.getBoundingClientRect().top;
    const safeBottom = tabTop !== undefined && tabTop > 0 && tabTop < window.innerHeight
      ? tabTop
      : Math.max(0, window.innerHeight - 64);
    if (rect.top < 0 || rect.bottom > safeBottom) {
      try {
        opener.scrollIntoView?.({ block: 'center', inline: 'nearest' });
      } catch {
        // Focus still returns to the opener if scrolling is unavailable.
      }
    }
    try { opener.focus({ preventScroll: true }); } catch { opener.focus?.(); }
  };
  if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(restore);
  else restore();
}

function labelCount(n: number, word: string, plural = `${word}s`): string {
  return `${n} ${n === 1 ? word : plural}`;
}

function joinNotes(first?: string | null, second?: string | null): string {
  const notes = [first, second].filter((note): note is string => Boolean(note));
  return [...new Set(notes)].join('\n');
}

function ContactView({ card }: { readonly card: ReunificationCard }) {
  const { profile, counts } = card;
  const folios = counts.folios ?? [];

  return (
    <section className="r-stack r-contact" aria-label={profile.name}>
      <h2>{profile.name}</h2>
      <p>{profile.phone} · {profile.channel}</p>
      <small className="r-notes">{profile.notes || 'Sin notas'}</small>
      <p>
        {labelCount(counts.orders, 'pedido')} · {labelCount(counts.quotes, 'cotización', 'cotizaciones')} · {labelCount(counts.seals, 'sello')}
      </p>
      {folios.length > 0 ? (
        <details className="r-folios">
          <summary>Ver folios</summary>
          <p>{folios.join(' · ')}</p>
        </details>
      ) : null}
    </section>
  );
}

function SplitPanel({
  split,
  busy,
  rejected,
  onConfirmSplit,
  onCloseSplit,
}: {
  readonly split: ReunificationSplit;
  readonly busy?: boolean;
  readonly rejected?: string | null;
  readonly onConfirmSplit: (joinId: string) => void;
  readonly onCloseSplit: () => void;
}) {
  const { saved, savedMembers, current, recovery } = split;
  const recovered = savedMembers && savedMembers.length > 0 ? savedMembers : [saved];
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const backRef = React.useRef<HTMLButtonElement>(null);
  const closingRef = React.useRef(false);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') {
        try {
          dialog.showModal();
        } catch {
          dialog.setAttribute('open', '');
        }
      } else {
        dialog.setAttribute('open', '');
      }
    }
    const back = backRef.current;
    if (back) {
      try { back.focus({ preventScroll: true }); } catch { back.focus?.(); }
    }
    return () => {
      if (dialog.open) {
        try {
          if (typeof dialog.close === 'function') dialog.close();
          else dialog.removeAttribute('open');
        } catch {
          dialog.removeAttribute('open');
        }
      }
    };
  }, []);

  const requestClose = (): void => {
    if (busy || closingRef.current) return;
    closingRef.current = true;
    const dialog = dialogRef.current;
    if (dialog?.open) {
      try {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      } catch {
        dialog.removeAttribute('open');
      }
    }
    onCloseSplit();
  };

  return (
    <dialog
      ref={dialogRef}
      className="r-veil"
      aria-label="Separar fichas"
      aria-busy={busy ? true : undefined}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          if (busy) {
            event.preventDefault();
            return;
          }
          requestClose();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <section className="r-splitPanel">
        <h2>Separar fichas</h2>
        {rejected ? <p className="r-alert" role="alert">{rejected}</p> : null}
        {recovered.map((profile) => (
          <React.Fragment key={profile.id}>
            <h3>{profile.name}</h3>
            <p>{profile.phone} · {profile.channel}</p>
            <p className="r-notes">{profile.notes || 'Sin notas'}</p>
          </React.Fragment>
        ))}
        <dl className="r-facts">
          <div className="r-fact">
            <dt>Recupera</dt>
            <dd>{labelCount(recovery.orders, 'pedido')} · {labelCount(recovery.quotes, 'cotización', 'cotizaciones')}</dd>
          </div>
          <div className="r-fact">
            <dt>Sellos que recupera</dt>
            <dd>{recovery.seals}</dd>
          </div>
        </dl>
        <p>Los encargos nuevos seguirán con {current.name}. Los sellos canjeados seguirán usados.</p>
        {split.notesEditedSinceJoin ? (
          <small>Las notas editadas después de la unión se conservarán en la ficha actual.</small>
        ) : null}
        <div className="r-actions">
          <button type="button" className="r-btn" disabled={busy} onClick={() => onConfirmSplit(split.joinId)}>
            Separar fichas
          </button>
          <button type="button" className="r-link" disabled={busy} onClick={requestClose} autoFocus ref={backRef}>
            Volver
          </button>
        </div>
      </section>
    </dialog>
  );
}

export function ClientReunification117({
  primary,
  secondary,
  history,
  historyFor,
  split,
  busy = false,
  rejected,
  joinBlockedReason,
  undo,
  embedded = false,
  onBack,
  onMerge,
  onKeepSeparate,
  onOpenSplit,
  onConfirmSplit,
  onCloseSplit,
}: ClientReunification117Props) {
  const records = (history ?? []).filter((record) => (
    !historyFor || record.keep === historyFor || record.second === historyFor || record.memberIds?.includes(historyFor) === true
  ));
  const mergedNotes = secondary ? joinNotes(primary.profile.notes, secondary.profile.notes) : '';
  const topAlert = rejected ?? joinBlockedReason;
  const showTopAlert = Boolean(topAlert) && !split;
  const undoRef = React.useRef<HTMLButtonElement>(null);
  const splitOpenerRef = React.useRef<HTMLElement | null>(null);
  const lastUndoKey = React.useRef<string | null>(null);
  const undoKey = undo ? (undo.key ?? `${undo.label}|${undo.message ?? ''}`) : null;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const compareHeadingRef = React.useRef<HTMLHeadingElement>(null);
  const compareOpen = Boolean(secondary);
  const wasCompareOpenRef = React.useRef(false);
  const hadSplitRef = React.useRef(false);
  const hadUndoRef = React.useRef(false);
  const undoHadFocusRef = React.useRef(false);

  React.useEffect(() => {
    const wasOpen = wasCompareOpenRef.current;
    wasCompareOpenRef.current = compareOpen;
    if (!compareOpen || wasOpen || split) return;
    const heading = compareHeadingRef.current;
    if (!heading) return;
    try { heading.focus({ preventScroll: true }); } catch { heading.focus?.(); }
  }, [compareOpen, split]);

  React.useEffect(() => {
    if (split) {
      hadSplitRef.current = true;
      return;
    }
    if (!hadSplitRef.current) return;
    hadSplitRef.current = false;
    const opener = splitOpenerRef.current;
    splitOpenerRef.current = null;
    restoreSplitOpener(opener);
  }, [split]);

  React.useEffect(() => {
    if (!undo) {
      const hadUndo = hadUndoRef.current;
      hadUndoRef.current = false;
      lastUndoKey.current = null;
      const focusedUndo = undoHadFocusRef.current;
      undoHadFocusRef.current = false;
      if (!hadUndo || !focusedUndo || typeof document === 'undefined') return;
      const active = document.activeElement;
      if (active && active !== document.body && active !== document.documentElement) return;
      const fallback = compareHeadingRef.current ?? rootRef.current;
      if (!fallback) return;
      try { fallback.focus({ preventScroll: true }); } catch { fallback.focus?.(); }
      return;
    }
    hadUndoRef.current = true;
    // Wait until the button can take focus: the acknowledgement may render it while an action is still busy.
    if (busy || undo.disabled) return;
    const key = undoKey ?? '';
    if (lastUndoKey.current === key) return;
    lastUndoKey.current = key;
    if (undo.autoFocus === false) return;
    const button = undoRef.current;
    if (!button) return;
    try { button.focus({ preventScroll: true }); } catch { button.focus?.(); }
    try {
      button.scrollIntoView?.({ block: 'center' });
    } catch {
      // Focus still lands on Deshacer even when layout APIs are unavailable.
    }
  }, [undo, undoKey, busy]);

  const openSplitFrom = (joinId: string, opener: HTMLElement | null): void => {
    splitOpenerRef.current = opener;
    onOpenSplit(joinId);
  };
  const closeSplit = (): void => {
    const opener = splitOpenerRef.current;
    splitOpenerRef.current = null;
    onCloseSplit();
    restoreSplitOpener(opener);
  };

  return (
    <div ref={rootRef} tabIndex={-1} className={`maca-reunify117${embedded ? ' is-embedded' : ''}${undo ? ' has-undo' : ''}`} aria-busy={busy ? true : undefined}>
      <style>{STYLE}</style>

      {showTopAlert ? (
        <section className="r-compare">
          <p className="r-alert" role="alert">{topAlert}</p>
        </section>
      ) : null}

      {undo ? (
        <div className="r-notice" role="status" aria-live="polite" data-testid="client-profiles-undo">
          {undo.message ? <span className="r-noticeText">{undo.message}</span> : null}
          <button
            ref={undoRef}
            type="button"
            className="r-btn"
            disabled={undo.disabled || busy}
            onClick={undo.onUndo}
            onFocus={() => { undoHadFocusRef.current = true; }}
            onBlur={(event) => {
              if (event.relatedTarget) undoHadFocusRef.current = false;
            }}
            autoFocus={undo.autoFocus ?? true}
          >
            {undo.label}
          </button>
        </div>
      ) : null}

      {secondary ? (
        <section className="r-compare" aria-label="Comparar fichas">
          <header className="r-head">
            <button type="button" className="r-link" disabled={busy} onClick={onBack}>
              Volver a Clientes
            </button>
            <h1 ref={compareHeadingRef} tabIndex={-1} autoFocus={!split}>Comparar fichas</h1>
          </header>

          <div className="r-stack r-joinCompare">
            <div className="r-split">
              <ContactView card={primary} />
              <ContactView card={secondary} />
            </div>

            <section className="r-stack r-outcome" aria-label={`Quedará ${primary.profile.name}`}>
              <h2>Quedará {primary.profile.name}</h2>
              <p>{primary.profile.phone} · {primary.profile.channel}</p>
              <p className="r-notes">{mergedNotes || 'Sin notas'}</p>
              <dl className="r-facts">
                <div className="r-fact">
                  <dt>Pedidos</dt>
                  <dd>{primary.counts.orders + secondary.counts.orders}</dd>
                </div>
                <div className="r-fact">
                  <dt>Cotizaciones</dt>
                  <dd>{primary.counts.quotes + secondary.counts.quotes}</dd>
                </div>
                <div className="r-fact">
                  <dt>Sellos disponibles</dt>
                  <dd>{primary.counts.seals + secondary.counts.seals}</dd>
                </div>
              </dl>
              <small>Podrás separarlas en Clientes → Fichas reunidas.</small>
              {joinBlockedReason ? (
                <p className="r-alert" role="alert" data-testid="client-profiles-join-blocked">{joinBlockedReason}</p>
              ) : null}
              <div className="r-actions">
                <button
                  type="button"
                  className="r-btn"
                  disabled={busy || Boolean(joinBlockedReason)}
                  onClick={onMerge}
                >
                  Reunir fichas
                </button>
                <button type="button" className="r-link" disabled={busy} onClick={onKeepSeparate}>
                  Mantener separadas
                </button>
              </div>
            </section>
          </div>
        </section>
      ) : null}

      {records.length > 0 ? (
        <details className="r-history">
          <summary>Fichas reunidas</summary>
          {records.map((record) => (
            <div className="r-change" key={record.id}>
              <b>{record.title}</b>
              <small>{record.by} · {record.at}</small>
              {record.split ? (
                <small>Separadas por {record.split.by} · {record.split.at}</small>
              ) : record.canSplit ? (
                <button
                  type="button"
                  className="r-link"
                  disabled={busy}
                  onClick={(event) => openSplitFrom(record.id, event.currentTarget)}
                >
                  Separar fichas
                </button>
              ) : record.blockedReason ? (
                <small className="r-blocked" data-testid="client-profiles-split-blocked">{record.blockedReason}</small>
              ) : (
                <small>Separa primero la unión más reciente de estas fichas.</small>
              )}
            </div>
          ))}
        </details>
      ) : null}

      {split ? (
        <SplitPanel
          split={split}
          busy={busy}
          rejected={rejected}
          onConfirmSplit={onConfirmSplit}
          onCloseSplit={closeSplit}
        />
      ) : null}
    </div>
  );
}

export default ClientReunification117;
