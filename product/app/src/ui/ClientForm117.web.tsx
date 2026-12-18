import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ClientPort117 } from '../quote/clientTypes117';
import { startNewClient } from '../quote/newClient';
import { clientInputOf, type ClientInput, type ClientRecord } from '../quote/repository';
import { completePhone } from '../quote/phone';

type P={people:ClientPort117;original:ClientRecord|null;seed:string;close:()=>void;saved:(id:string,channel?:ClientInput['channel'])=>void};
const CH:readonly ClientInput['channel'][]=['whatsapp','instagram','visita','telefono'];
const L:Record<ClientInput['channel'],string>={whatsapp:'WhatsApp',instagram:'Instagram',facebook:'Facebook',visita:'Mostrador',plataforma:'Plataforma',otro:'Otro',telefono:'Teléfono'};
const H={minHeight:48} as const;
const GONE='La ficha ya no está disponible. Cierra y vuelve a abrirla.';
const start=(o:ClientRecord|null,s:string):ClientInput=>{if(o)return {...clientInputOf(o)};const {name,phone}=startNewClient(s,null);return {name,phone,channel:'whatsapp',notes:''};};

export function ClientForm117({people,original,seed,close,saved}:P){
 const [v,setV]=useState<ClientInput>(()=>start(original,seed));
 const options:readonly ClientInput['channel'][]=original&&!CH.includes(original.channel)?[...CH,original.channel]:CH;
 const [err,setErr]=useState('');
 const [pending,setPending]=useState(false);
 const [locked,setLocked]=useState(false);
 const [race,setRace]=useState<ClientRecord|null>(null);
 const busy=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 const base=original?clientInputOf(original):undefined;
 const raw=v.phone.trim();
 const key=raw===''?null:completePhone(raw);
 const bad=raw!==''&&key===null;
 const dup=key===null?[]:people.clients.filter(c=>c.id!==original?.id&&completePhone(c.phone??'')===key);
 const matches=race&&race.id!==original?.id&&key!==null&&completePhone(race.phone??'')===key&&!dup.some(c=>c.id===race.id)?[...dup,race]:dup;
 const origKey=base?completePhone(base.phone):null;
 const blocked=matches.length>0&&(!original||key!==origKey||race!==null);
 const change=(patch:Partial<ClientInput>)=>{setV(x=>({...x,...patch}));if(!locked)setErr('');if('phone' in patch)setRace(null);};
 const shut=()=>{if(!busy.current)close();};
 const open=(id:string)=>{if(!busy.current&&!locked)saved(id);};
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(busy.current||locked)return;
  const next:ClientInput={...v,name:v.name.trim(),phone:raw};
  if(next.name===''){setErr('El nombre es obligatorio.');return;}
  if(bad){setErr('Revisa el teléfono.');return;}
  if(blocked||!people.current()){if(!people.current())setErr(GONE);return;}
  busy.current=true;setPending(true);setErr('');
  try{
   const r=await people.save(original?.id??null,next,base);
   if(!alive.current)return;
   busy.current=false;setPending(false);
   if(!people.current()){setErr(GONE);return;}
    if(r.status==='saved'){saved(r.id,next.channel);return;}
   if(r.status==='duplicate'){setRace(r.client);setErr('Ese número ya está en Clientes'+(r.client.name?': '+r.client.name:'')+'.');return;}
   setLocked(true);
   setErr('No se guardó: la ficha cambió mientras la editabas. Cierra y vuelve a abrirla para revisar los cambios.');
  }catch{
   if(!alive.current)return;
   busy.current=false;setPending(false);
   setErr(people.current()?'No se pudo guardar. Inténtalo de nuevo.':GONE);
  }
 }
 return (
  <form className="clientForm" onSubmit={e=>void submit(e)} noValidate>
   <div className="head">
    <h2>{original?'Editar ficha':'Nuevo cliente'}</h2>
    <button type="button" className="btn light" style={H} data-testid="client-form-close" onClick={shut} disabled={pending}>Cerrar</button>
   </div>
   <div className="stack">
    {original&&<label>Nombre<input data-testid="client-name" required value={v.name} onChange={e=>change({name:e.target.value})}/></label>}
    <label>Teléfono<input data-testid="client-phone" type="tel" value={v.phone} onChange={e=>change({phone:e.target.value})}/></label>
    {matches.length>0&&<div className="stack" aria-live="polite">
     <small>{original?'Este teléfono también está en Clientes':'Este número ya está en Clientes'}</small>
     {matches.map(c=>original?<p key={c.id}>{c.name} · {L[c.channel]}</p>:<button key={c.id} type="button" className="link" style={H} onClick={()=>open(c.id)}>Usar ficha de {c.name} · {L[c.channel]}</button>)}
     {blocked&&original&&<small>Revisa el teléfono para guardar.</small>}
    </div>}
    {!original&&<label>Nombre<input data-testid="client-name" required value={v.name} onChange={e=>change({name:e.target.value})}/></label>}
    <label>Canal<select data-testid="client-channel" value={v.channel} onChange={e=>change({channel:e.target.value as ClientInput['channel']})}>{options.map(k=><option key={k} value={k}>{L[k]}</option>)}</select></label>
    <label>Notas internas<textarea data-testid="client-notes" value={v.notes} onChange={e=>change({notes:e.target.value})}/></label>
    {err&&<p className="msg warn" role="alert">{err}</p>}
    <div className="actions"><button type="submit" className="btn" style={H} data-testid="client-save" disabled={pending||blocked||locked}>Guardar cliente</button></div>
   </div>
  </form>
 );
}
