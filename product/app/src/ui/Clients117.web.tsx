import { useEffect, useRef, useState } from 'react';
import { channels117, type ClientsProps117 } from '../quote/clientTypes117';
import { searchClients, type ClientRecord } from '../quote/repository';
import { ClientForm117 } from './ClientForm117.web';
import { ClientProfile117 } from './ClientProfile117.web';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { clubStyle117 } from './clubStyle117';
import { Reward117 } from './Reward117.web';
import type { Club117, GiftPickup117 } from '../club/club117';
import { binStyle555, useBinMove555 } from './MoveToBin555.web';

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
  const dlg = useRef<HTMLDialogElement | null>(null);
  // Club Florece (#566): the garden of the open profile, reloaded when the orders or this browser's redemptions change.
  const clubPort = props.people.club;
  const clubRef = useRef(clubPort);
  clubRef.current = clubPort;
  const [club, setClub] = useState<Club117 | null>(null);
  const [clubState, setClubState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [clubTick, setClubTick] = useState(0);
  const [clubBusy, setClubBusy] = useState(false);
  const [clubStatus, setClubStatus] = useState('');
  const hasClub = clubPort !== undefined;
  const bin = useBinMove555(props.people.bin);

  useEffect(() => { setLive(props.people.current()); }, [props.people, props.people.clients]);

  useEffect(() => {
    const port = clubRef.current;
    if (!port || !live || sel === null || picker) { setClub(null); return; }
    let on = true;
    setClub((before) => (before !== null && before.clientId !== sel ? null : before));
    setClubState('loading');
    port.load(sel).then((next) => {
      if (!on) return;
      setClub(next);
      setClubState('ready');
    }).catch(() => {
      if (!on) return;
      setClub(null);
      setClubState('error');
    });
    return () => { on = false; };
  }, [hasClub, live, sel, picker, props.people.orders, clubTick]);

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
  const choose = (id: string) => { if (props.pick) { props.pick(id); return; } setSel(id); setMode('profile'); };
  const toList = () => { setEd(null); setSel(null); setClubStatus(''); setMode('list'); };
  const newClient = () => { setEd(null); setSeed(q); setMode('form'); };
  const saved = (id: string, channel?: ClientRecord['channel']) => { setEd(null); if (props.pick) { props.pick(id,channel); return; } setSel(id); setMode('profile'); };

  const closeForm = () => {
    if (history) { props.cancel(); return; }
    if (picker) { toList(); return; }
    if (ed) { setEd(null); setMode('profile'); return; }
    toList();
  };
  const dialogCancel = () => {
    if (picker) { closePicker(); return; }
    if (mode === 'form') { closeForm(); return; }
    props.cancel();
  };

  useEffect(() => {
    if (bin.moved && sel === bin.moved.id) { setEd(null); setSel(null); setMode('list'); }
  }, [bin.moved, sel]);

  const rows = live ? searchClients([...props.people.clients], q) : [];
  const selected = live && sel ? props.people.clients.find((c) => c.id === sel) : undefined;
  const toBin = !picker && !history && bin.available && selected
    ? () => { bin.open('client', selected.id, selected.name); }
    : undefined;
  const startEdit = () => { if (!selected) { toList(); return; } setEd(selected); setSeed(selected.name); setMode('form'); };
  const openReward = () => { setClubStatus(''); setMode('reward'); };
  const toProfile = () => { setMode('profile'); };
  const redeem = async (pickup: GiftPickup117): Promise<void> => {
    const port = clubRef.current;
    if (!port || !selected || club === null) throw new Error('No se guardó el canje. Vuelve a intentar.');
    await port.redeem(selected.id, club.cardNumber, pickup);
    setClubStatus('Canje guardado · Nuevo jardín');
    setClubTick((tick) => tick + 1);
    setMode('profile');
  };
  const undoRedeem = (id: string): void => {
    const port = clubRef.current;
    if (!port || !selected || clubBusy) return;
    setClubBusy(true);
    setClubStatus('');
    port.undo(selected.id, id).then(() => {
      setClubStatus('Canje deshecho · Jardín actualizado');
      setClubTick((tick) => tick + 1);
    }).catch((error: unknown) => {
      setClubStatus(error instanceof Error && error.message ? error.message : 'No se deshizo el canje. Vuelve a intentar.');
    }).finally(() => setClubBusy(false));
  };
  const clubProps = hasClub && selected
    ? { club: club?.clientId === selected.id ? club : null, state: clubState, status: clubStatus, busy: clubBusy, writable: clubPort.canWrite(), reward: openReward, undo: undoRedeem }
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
    ? <ClientForm117 people={props.people} original={ed} seed={seed} close={closeForm} saved={saved} />
    : mode === 'profile' && selected
      ? <ClientProfile117 client={selected} props={props} back={history ? props.cancel : toList} edit={startEdit} club={clubProps} {...(toBin ? { toBin } : {})} />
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
      <style>{answerStyle117 + clientStyle117 + clubStyle117 + binStyle555}</style>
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
