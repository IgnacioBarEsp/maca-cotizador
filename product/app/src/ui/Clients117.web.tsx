import { useEffect, useRef, useState } from 'react';
import { channels117, type ClientsProps117, type PortraitUndo117 } from '../quote/clientTypes117';
import { searchClients, type ClientRecord } from '../quote/repository';
import { ClientForm117 } from './ClientForm117.web';
import { ClientProfile117 } from './ClientProfile117.web';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { clubStyle117 } from './clubStyle117';
import { Reward117 } from './Reward117.web';
import {
  clubPendingNotice117,
  clubSettlementNotice117,
  type ClubAck117,
  type Club117,
  type ClubPort117,
  type ClubTrack117,
  type GiftPickup117,
} from '../club/club117';
import { binStyle555, useBinMove555 } from './MoveToBin555.web';

const clientPortraitStyle117 = `.answer117.people117 .clientForm label{display:flex;flex-direction:column;gap:6px}.answer117.people117 .clientClose{display:inline-grid;place-items:center;width:48px;height:48px;min-width:48px;min-height:48px;padding:0;border:2px solid #895d22;border-radius:50%;background:transparent;color:#183551;font:400 1.7rem/1 Georgia,serif;cursor:pointer}.answer117.people117 .clientPortraitBlock{display:flex;flex-direction:column;gap:8px;min-width:0}.answer117.people117 .clientPortrait{display:flex;align-items:flex-start;gap:12px;min-width:0}.answer117.people117 .clientPortraitPreview{width:64px;height:70px;flex:0 0 64px;padding:0;overflow:hidden}.answer117.people117 .clientPortraitPreview img,.answer117.people117 .clientPortraitPhoto img{display:block;width:100%;height:100%;object-fit:cover}.answer117.people117 .clientPortraitPhoto{flex-basis:64px;width:64px;height:70px;padding:0;overflow:hidden}.answer117.people117 .clientPortraitActions{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0}.answer117.people117 .clientPhotoAction,.answer117.people117 .clientPhotoUndo{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:6px 4px;border:0;background:transparent;color:#183551;font:600 .95rem/1.2 "Jakarta600",system-ui,sans-serif;text-decoration:underline;text-underline-offset:.18em;cursor:pointer}.answer117.people117 .clientPhotoAction.danger{color:#a3261b}.answer117.people117 .clientPhotoUndo{border:1px solid #895d22;border-radius:6px;padding-inline:10px}.answer117.people117 .clientPhotoUndo::before{content:"← "}.answer117.people117 .clientPhotoStatus{margin:0;color:#5b6b7c;font-size:.86rem;line-height:1.4}.answer117.people117 .clientPhotoStatus:empty{display:none}.answer117.people117 .fieldError{margin:0;color:#a3261b;font-size:.88rem;line-height:1.4}.answer117.people117 .photoUndoNotice{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border-left:5px solid #895d22;background:#fff3d6;color:#183551}.answer117.people117 .photoUndoNotice .link{min-height:48px}.answer117.people117 .srOnly117{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.answer117.people117 .clientForm .clientClose{width:48px;padding:0}`;
const RETRY_ACK_MS = 500;
const CLUB_ACK_STATUSES: readonly ClubAck117['status'][] = ['pending', 'acknowledged', 'reconciled', 'rejected', 'conflict', 'stale'];

type ClubNotice117 = { scope: string; clientId: string; opId?: string; text: string; tone: 'info' | 'error' };

function isClubAck117(value: unknown, opId: string): value is ClubAck117 {
  if (value === null || typeof value !== 'object') return false;
  const ack = value as { status?: unknown; opId?: unknown; reason?: unknown };
  if (ack.opId !== opId || typeof ack.status !== 'string') return false;
  if (!CLUB_ACK_STATUSES.includes(ack.status as ClubAck117['status'])) return false;
  return ack.status !== 'rejected' || typeof ack.reason === 'string';
}

function readOnline117(): boolean {
  try {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  } catch {
    return true;
  }
}

const initials = (name: string): string => {
  const p = name.trim().split(/\s+/).filter(Boolean);
  const a = p[0]?.charAt(0) ?? '';
  const b = p.length > 1 ? p[p.length - 1]?.charAt(0) ?? '' : '';
  return (a + b).toLocaleUpperCase('es');
};

export function Clients117(props: ClientsProps117) {
  const picker = typeof props.pick === 'function';
  const history = !picker && props.selectedId != null;
  const [mode, setMode] = useState<'list' | 'profile' | 'form' | 'reward'>(props.selectedId && !picker ? 'profile' : 'list');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(props.selectedId ?? null);
  const [ed, setEd] = useState<ClientRecord | null>(null);
  const [seed, setSeed] = useState('');
  const [live, setLive] = useState(false);
  const [err, setErr] = useState('');
  const [photoUndo, setPhotoUndo] = useState<{ id: string; undo: PortraitUndo117 } | null>(null);
  const [headingFocusId, setHeadingFocusId] = useState<string | null>(null);
  const dlg = useRef<HTMLDialogElement | null>(null);
  const formCloseRef = useRef<(() => void) | null>(null);
  // Club Florece (#566): the garden of the open profile, reloaded when the orders or this browser's redemptions change.
  const clubPort: ClubPort117 | undefined = props.people.club;
  const clubRef = useRef(clubPort);
  clubRef.current = clubPort;
  const [club, setClub] = useState<Club117 | null>(null);
  const [clubState, setClubState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [clubTick, setClubTick] = useState(0);
  const [clubBusy, setClubBusy] = useState(false);
  const [clubHeld, setClubHeld] = useState(false);
  const [clubStatus, setClubStatus] = useState<ClubNotice117 | null>(null);
  const [clubTrack, setClubTrack] = useState<ClubTrack117 | null>(null);
  const [online, setOnline] = useState(readOnline117);
  const trackRef = useRef<ClubTrack117 | null>(null);
  const actionBusyRef = useRef(false);
  const clubHeldRef = useRef(false);
  const clubReloadVersionRef = useRef(0);
  const clubLoadSeqRef = useRef(0);
  const onlineRef = useRef(online);
  onlineRef.current = online;
  const portScope = clubPort?.scope;
  const clubScopeRef = useRef(portScope ?? '');
  if (portScope !== undefined) clubScopeRef.current = portScope;
  else if (clubScopeRef.current === '' && club?.scope) clubScopeRef.current = club.scope;
  const clubScope = clubScopeRef.current;
  const previousScopeRef = useRef<string | null>(null);
  const hasClub = clubPort !== undefined;
  const bin = useBinMove555(props.people.bin);
  const updateTrack = (next: ClubTrack117 | null): void => {
    trackRef.current = next;
    setClubTrack(next);
  };
  // Keep Club actions locked until the canonical garden/gift of the settled op has been read back.
  const holdClubReload = (): number => {
    const version = ++clubReloadVersionRef.current;
    clubHeldRef.current = true;
    setClubHeld(true);
    return version;
  };
  const releaseClubReload = (version: number): void => {
    if (!clubHeldRef.current || clubReloadVersionRef.current !== version) return;
    clubHeldRef.current = false;
    setClubHeld(false);
  };
  const clearClubHold = (): void => {
    if (!clubHeldRef.current) return;
    clubReloadVersionRef.current += 1;
    clubHeldRef.current = false;
    setClubHeld(false);
  };

  useEffect(() => { setLive(props.people.current()); }, [props.people, props.people.clients]);

  useEffect(() => {
    const update = (): void => setOnline(readOnline117());
    update();
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  useEffect(() => {
    const previous = previousScopeRef.current;
    previousScopeRef.current = clubScope;
    if (previous === null) return;
    if (previous === clubScope) return;
    // The first scope learned from a loaded garden belongs to the load already in flight; only an actual switch resets.
    if (previous === '' && portScope === undefined) return;
    trackRef.current = null;
    setClubTrack(null);
    actionBusyRef.current = false;
    setClubBusy(false);
    clearClubHold();
    setClubStatus(null);
    setClub(null);
    setClubState('loading');
    setClubTick((tick) => tick + 1);
  }, [clubScope, portScope]);

  useEffect(() => {
    const seq = ++clubLoadSeqRef.current;
    const port = clubRef.current;
    if (!port || !live || sel === null || picker) {
      setClub(null);
      clearClubHold();
      return;
    }
    const requestScope = clubScopeRef.current;
    const requestPortScope = port.scope;
    const reloadVersion = clubReloadVersionRef.current;
    let on = true;
    setClub((before) => (before !== null && before.clientId !== sel ? null : before));
    setClubState('loading');
    port.load(sel).then((next) => {
      if (!on || seq !== clubLoadSeqRef.current) return;
      if (requestPortScope !== undefined) {
        if (clubScopeRef.current !== requestScope) return;
        if (next.scope !== undefined && next.scope !== requestScope) return;
      } else if (next.scope !== undefined) {
        if (clubScopeRef.current !== requestScope) return;
        if (requestScope !== '' && next.scope !== requestScope) return;
        clubScopeRef.current = next.scope;
      }
      if (clubScopeRef.current !== requestScope && next.scope !== clubScopeRef.current) return;
      setClub(next);
      setClubState('ready');
      releaseClubReload(reloadVersion);
    }).catch(() => {
      if (!on || seq !== clubLoadSeqRef.current || clubScopeRef.current !== requestScope) return;
      // Keep the last canonical garden/gift on screen if this reload fails.
      setClub((before) => (before !== null && before.clientId === sel ? before : null));
      setClubState('error');
      releaseClubReload(reloadVersion);
    });
    return () => { on = false; };
  }, [hasClub, live, sel, picker, props.people.orders, clubTick]);

  // Follow the concrete opId until the outbox drops it and the canonical record (or a refusal) proves what happened.
  // A snapshot change, reconnection or the timer re-checks; a scope change or another opId wins over a late answer.
  useEffect(() => {
    if (!clubTrack) return;
    const track = clubTrack;
    if ((track.scope ?? '') !== clubScope) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const settle = (ack: ClubAck117): void => {
      if (cancelled || clubScopeRef.current !== clubScope || trackRef.current?.opId !== track.opId) return;
      trackRef.current = null;
      setClubTrack(null);
      setClubBusy(false);
      const notice = clubSettlementNotice117(track.action, ack);
      if (notice) {
        setClubStatus({ scope: clubScope, clientId: track.clientId, opId: track.opId, text: notice.text, tone: notice.tone });
      } else {
        setClubStatus((previous) => (
          previous && previous.scope === clubScope && previous.clientId === track.clientId && previous.opId === track.opId
            ? null
            : previous
        ));
      }
      if (ack.status !== 'pending' && ack.status !== 'stale') {
        holdClubReload();
        setClubTick((tick) => tick + 1);
      }
    };
    const check = async (): Promise<void> => {
      if (cancelled || clubScopeRef.current !== clubScope) return;
      const port = clubRef.current;
      if (!port) return;
      let ack: ClubAck117 | null = null;
      try {
        const value = await port.state(track);
        ack = isClubAck117(value, track.opId) ? value : null;
      } catch {
        ack = null;
      }
      if (cancelled || clubScopeRef.current !== clubScope || trackRef.current?.opId !== track.opId) return;
      if (!ack) {
        timer = setTimeout(() => { void check(); }, RETRY_ACK_MS);
        return;
      }
      if (ack.status === 'pending') {
        const text = clubPendingNotice117(track.action, onlineRef.current);
        setClubStatus((previous) => (
          previous && previous.scope === clubScope && previous.clientId === track.clientId && previous.opId === track.opId
            && previous.text === text && previous.tone === 'info'
            ? previous
            : { scope: clubScope, clientId: track.clientId, opId: track.opId, text, tone: 'info' }
        ));
        timer = setTimeout(() => { void check(); }, RETRY_ACK_MS);
        return;
      }
      settle(ack);
    };
    void check();
    return () => {
      cancelled = true;
      if (timer !== null) clearTimeout(timer);
    };
  }, [clubTrack, clubScope, online, props.people.orders, props.people]);

  const dialog = picker || history || mode === 'form';

  useEffect(() => {
    if (!dialog) return;
    setErr('');
    const el = dlg.current;
    if (!el) return;
    try { if (!el.open) el.showModal(); } catch { setErr('No se pudo abrir el selector.'); }
    return () => { if (el.open) el.close(); };
  }, [dialog]);

  const closePicker = () => {
    const el = dlg.current;
    if (el?.open) el.close();
    props.cancel();
  };
  const choose = (id: string) => { if (props.pick) { props.pick(id); return; } setHeadingFocusId(null); setPhotoUndo(null); setSel(id); setMode('profile'); };
  const toList = () => { setHeadingFocusId(null); setEd(null); setPhotoUndo(null); setSel(null); setClubStatus(null); setMode('list'); };
  const newClient = () => { setHeadingFocusId(null); setEd(null); setPhotoUndo(null); setSeed(q); setMode('form'); };
  const saved = (id: string, channel?: ClientRecord['channel'], undo?: PortraitUndo117) => {
    setEd(null);
    if (props.pick) { props.pick(id, channel); return; }
    setPhotoUndo(undo ? { id, undo } : null);
    setSel(id);
    setMode('profile');
    setHeadingFocusId(id);
  };

  const closeForm = () => {
    setHeadingFocusId(null);
    if (history) { props.cancel(); return; }
    if (picker) { toList(); return; }
    if (ed) { setEd(null); setMode('profile'); return; }
    toList();
  };
  const dialogCancel = () => {
    if (picker) { closePicker(); return; }
    if (mode === 'form') { const request = formCloseRef.current; if (request) request(); else closeForm(); return; }
    props.cancel();
  };

  useEffect(() => {
    if (bin.moved && sel === bin.moved.id) { setHeadingFocusId(null); setEd(null); setPhotoUndo(null); setSel(null); setMode('list'); }
  }, [bin.moved, sel]);

  const rows = live ? searchClients([...props.people.clients], q) : [];
  const selected = live && sel ? props.people.clients.find((c) => c.id === sel) : undefined;
  const toBin = !picker && !history && bin.available && selected
    ? () => { bin.open('client', selected.id, selected.name); }
    : undefined;
  const startEdit = () => { setHeadingFocusId(null); if (!selected) { toList(); return; } setPhotoUndo(null); setEd(selected); setSeed(selected.name); setMode('form'); };
  const openReward = () => {
    if (clubHeldRef.current || actionBusyRef.current) return;
    setHeadingFocusId(null);
    setClubStatus(null);
    setMode('reward');
  };
  const toProfile = () => { setHeadingFocusId(null); setMode('profile'); };
  const statusFor = (scope: string, clientId: string, text: string, tone: 'info' | 'error', opId?: string): void => {
    setClubStatus({ scope, clientId, ...(opId !== undefined ? { opId } : {}), text, tone });
  };
  const redeem = async (pickup: GiftPickup117): Promise<void> => {
    const port = clubRef.current;
    const currentClub = selected && club && club.clientId === selected.id ? club : null;
    if (!port || !selected || currentClub === null) throw new Error('No se guardó el canje. Vuelve a intentar.');
    const scope = port.scope ?? clubScopeRef.current;
    if (actionBusyRef.current || clubHeldRef.current
      || (trackRef.current && (trackRef.current.scope ?? '') === scope)) return;
    actionBusyRef.current = true;
    const clientId = selected.id;
    setClubStatus((previous) => (previous && previous.clientId === clientId && previous.scope === scope ? null : previous));
    try {
      const result = await port.redeem(clientId, currentClub.cardNumber, pickup);
      if (clubScopeRef.current !== scope) return;
      if (!result.ok) {
        const notice = clubSettlementNotice117('redeem', { status: 'rejected', opId: '', reason: result.reason });
        throw new Error(notice?.text ?? 'No se guardó el canje. Vuelve a intentar.');
      }
      const local = port.local === true;
      updateTrack({
        opId: result.opId, action: 'redeem', clientId, scope,
        cardNumber: currentClub.cardNumber,
        ...(currentClub.clientIds !== undefined ? { clientIds: currentClub.clientIds } : {}),
        ...(local ? { local: true } : {}),
      });
      statusFor(scope, clientId, clubPendingNotice117('redeem', onlineRef.current), 'info', result.opId);
      setClubTick((tick) => tick + 1);
      setHeadingFocusId(null);
      setMode('profile');
    } finally {
      actionBusyRef.current = false;
      if (clubScopeRef.current === scope) setClubBusy(false);
    }
  };
  const undoRedeem = (id: string): void => {
    const port = clubRef.current;
    if (!port || !selected || actionBusyRef.current || clubHeldRef.current) return;
    const scope = port.scope ?? clubScopeRef.current;
    if (trackRef.current && (trackRef.current.scope ?? '') === scope) return;
    const clientId = selected.id;
    actionBusyRef.current = true;
    setClubBusy(true);
    setClubStatus((previous) => (previous && previous.clientId === clientId && previous.scope === scope ? null : previous));
    void (async () => {
      try {
        const result = await port.undo(clientId, id);
        if (clubScopeRef.current !== scope) return;
        if (!result.ok) {
          const notice = clubSettlementNotice117('undo', { status: 'rejected', opId: '', reason: result.reason });
          throw new Error(notice?.text ?? 'No se deshizo el canje. Vuelve a intentar.');
        }
        const local = port.local === true;
        updateTrack({ opId: result.opId, action: 'undo', clientId, scope, redemptionId: id, ...(local ? { local: true } : {}) });
        statusFor(scope, clientId, clubPendingNotice117('undo', onlineRef.current), 'info', result.opId);
        setClubTick((tick) => tick + 1);
      } catch (error: unknown) {
        if (clubScopeRef.current !== scope) return;
        statusFor(
          scope, clientId,
          error instanceof Error && error.message ? error.message : 'No se deshizo el canje. Vuelve a intentar.',
          'error',
        );
      } finally {
        actionBusyRef.current = false;
        if (clubScopeRef.current === scope) setClubBusy(false);
      }
    })();
  };
  const pendingInScope = clubTrack !== null && (clubTrack.scope ?? '') === clubScope;
  const visibleStatus = selected && clubStatus && clubStatus.scope === clubScope && clubStatus.clientId === selected.id
    ? clubStatus
    : null;
  const clubProps = hasClub && selected
    ? {
        club: club?.clientId === selected.id ? club : null,
        state: clubState,
        status: visibleStatus?.text ?? '',
        busy: clubBusy || pendingInScope || clubHeld,
        writable: clubPort.canWrite(),
        reward: openReward,
        undo: undoRedeem,
      }
    : undefined;

  const listBody = (
    <>
      <div className="head">
        <h2>Clientes</h2>
        <div className="actions">
          {picker && props.selectedId != null ? <button type="button" className="btn light" data-testid="client-clear" onClick={() => props.pick?.(null)}>Sin cliente</button> : null}
          {picker ? <button type="button" className="btn light" data-testid="client-picker-close" aria-label="Cerrar selector de clientes" onClick={closePicker}>Cerrar</button> : null}
          <button type="button" className="btn" data-testid="client-new" onClick={newClient}>Nuevo cliente</button>
        </div>
      </div>
      <div className="panel stack">
        {bin.notice}
        <input type="search" className="clientSearch" data-testid="client-search" aria-label="Buscar cliente" placeholder="Buscar nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} />
        <div data-testid="client-list">
          {rows.length ? rows.map((c) => (
            <button key={c.id} type="button" className="clientRow" data-testid="client-row" onClick={() => choose(c.id)}>
              <span className="initials" aria-hidden="true">{initials(c.name)}</span>
              <span className="clientCopy"><span>{c.name}</span><span>{c.phone ?? 'Sin teléfono'} · {channels117[c.channel]}</span></span>
            </button>
          )) : live ? <div className="msg">No hay clientes.</div> : null}
        </div>
      </div>
    </>
  );

  const body = mode === 'form'
    ? <ClientForm117 people={props.people} original={ed} seed={seed} close={closeForm} saved={saved} requestCloseRef={formCloseRef} />
    : mode === 'profile' && selected
      ? <ClientProfile117 client={selected} props={props} back={history ? props.cancel : toList} edit={startEdit} club={clubProps} {...(toBin ? { toBin } : {})} {...(photoUndo?.id === selected.id ? { photoUndo: photoUndo.undo, onPhotoUndone: () => setPhotoUndo(null) } : {})} focusHeading={headingFocusId === selected.id} onHeadingFocused={() => setHeadingFocusId((current) => (current === selected.id ? null : current))} />
      : mode === 'reward' && selected && hasClub
        ? (clubState === 'loading' && club === null
          ? <p role="status">Cargando el jardín…</p>
          : <Reward117 key={`${selected.id}-${club?.cardNumber ?? 0}`} name={selected.name} club={club?.clientId === selected.id ? club : null} back={toProfile} confirm={redeem} />)
      : mode === 'profile' && history
        ? (
          <div className='msg warn' role='alert'>
            <div>No se encontró el cliente seleccionado.</div>
            <button type='button' onClick={props.cancel}>Volver</button>
          </div>
        )
        : listBody;

  return (
    <div className="answer117 people117">
      <style>{answerStyle117 + clientStyle117 + clientPortraitStyle117 + clubStyle117 + binStyle555}</style>
      <div className="wrap">
        {dialog ? (
          <dialog ref={dlg} className='clientDialog' aria-label={mode === 'form' ? 'Formulario de cliente' : history ? 'Historial del cliente' : picker ? 'Selector de clientes' : 'Clientes'} style={{ maxHeight: '90vh', overflowY: 'auto' }} onCancel={(e) => { e.preventDefault(); dialogCancel(); }}>
            {err ? <div className='msg warn' role='alert'>{err}</div> : null}
            {body}
          </dialog>
        ) : body}
        {bin.sheet}
      </div>
    </div>
  );
}
