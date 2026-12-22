import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ClientPort117 } from '../quote/clientTypes117';
import {
  CLIENT_PORTRAIT_ACCEPT, CLIENT_PORTRAIT_MAX_BYTES, CLIENT_PORTRAIT_REMOVED_STATUS,
  CLIENT_PORTRAIT_RESTORED_STATUS, CLIENT_PORTRAIT_SAVE_STATUS, CLIENT_PORTRAIT_SIZE_ERROR,
  canonicalInstagram117, clientExtras117, clientPortrait117,
  type ClientInput117, type PortraitUndo117,
} from '../quote/clientTypes117';
import { AVATAR_ERRORS, fileToAvatar } from '../order/accountProfile117';
import { startNewClient } from '../quote/newClient';
import { clientInputOf, type ClientInput, type ClientRecord } from '../quote/repository';
import { completePhone } from '../quote/phone';
import { clientChannelRequiresPhone } from '../../../shared/src/domain/quote';

type P={people:ClientPort117;original:ClientRecord|null;seed:string;close:()=>void;saved:(id:string,channel?:ClientInput['channel'],undo?:PortraitUndo117)=>void;requestCloseRef?:{current:(()=>void)|null}};
const CH:readonly ClientInput['channel'][]=['whatsapp','instagram','visita','telefono'];
const L:Record<ClientInput['channel'],string>={whatsapp:'WhatsApp',instagram:'Instagram',facebook:'Facebook',visita:'Mostrador',plataforma:'Plataforma',otro:'Otro',telefono:'Teléfono'};
const H={minHeight:48} as const;
const GONE='La ficha ya no está disponible. Cierra y vuelve a abrirla.';
const start=(o:ClientRecord|null,s:string):ClientInput117=>{
 const extras=o?clientExtras117(o):{portrait117:null,instagramHandle117:null};
 if(o)return {...clientInputOf(o),...extras};
 const {name,phone}=startNewClient(s,null);
 return {name,phone,channel:'whatsapp',notes:'',...extras};
};
const initialsOf=(name:string):string=>{
 const parts=name.trim().split(/\s+/).filter(Boolean);
 if(parts.length===0)return '·';
 const first=parts[0]?.charAt(0)??'';
 const last=parts.length>1?parts[parts.length-1]?.charAt(0)??'':'';
 return (first+last).toUpperCase();
};

function CameraIcon(){
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>;
}

export function ClientForm117({people,original,seed,close,saved,requestCloseRef}:P){
 const writers=process.env.EXPO_PUBLIC_WORKSHOP_P7_WRITERS_ENABLED==='true';
 const [initial]=useState<ClientInput117>(()=>start(original,seed));
 const [v,setV]=useState<ClientInput117>(initial);
 const options:readonly ClientInput['channel'][]=original&&!CH.includes(original.channel)?[...CH,original.channel]:CH;
 const [err,setErr]=useState('');
 const [pending,setPending]=useState(false);
 const [locked,setLocked]=useState(false);
 const [race,setRace]=useState<ClientRecord|null>(null);
 const [leaveOpen,setLeaveOpen]=useState(false);
 const [igBad,setIgBad]=useState(false);
 const [photoBusy,setPhotoBusy]=useState(false);
 const [photoError,setPhotoError]=useState('');
 const [photoStatus,setPhotoStatus]=useState('');
 const [lastRemoved,setLastRemoved]=useState<string|null>(null);
 const busy=useRef(false),alive=useRef(true);
 const photoJob=useRef(0),photoBusyRef=useRef(false),chooserPending=useRef(false);
 const focusAction=useRef(false),focusUndo=useRef(false);
 const photoInput=useRef<HTMLInputElement|null>(null),photoAction=useRef<HTMLButtonElement|null>(null),undoPhoto=useRef<HTMLButtonElement|null>(null);
 const closeButton=useRef<HTMLButtonElement|null>(null),leaveDialog=useRef<HTMLDialogElement|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;photoJob.current+=1;};},[]);
 const originalExtras=original?clientExtras117(original):{portrait117:null,instagramHandle117:null};
 const base:ClientInput117|undefined=original?{...clientInputOf(original),...(writers||originalExtras.portrait117!==null?{portrait117:originalExtras.portrait117}:{}),...(writers||originalExtras.instagramHandle117!==null?{instagramHandle117:originalExtras.instagramHandle117}:{})}:undefined;
 const raw=v.phone.trim();
 const key=raw===''?null:completePhone(raw);
 const bad=raw!==''&&key===null;
 const dup=key===null?[]:people.clients.filter(c=>c.id!==original?.id&&completePhone(c.phone??'')===key);
 const matches=race&&race.id!==original?.id&&key!==null&&completePhone(race.phone??'')===key&&!dup.some(c=>c.id===race.id)?[...dup,race]:dup;
 const origKey=base?completePhone(base.phone):null;
 const blocked=matches.length>0&&(!original||key!==origKey||race!==null);
 const photoDraft=writers?clientPortrait117({portrait117:v.portrait117}):null;
 const instagramRaw=v.instagramHandle117??'';
 const instagram=canonicalInstagram117(instagramRaw);
 const badIg=instagramRaw.trim()!==''&&instagram===null;
 const dirty=original
  ? v.name!==initial.name||v.phone!==initial.phone||v.channel!==initial.channel||v.notes!==initial.notes||(v.portrait117??null)!==(initial.portrait117??null)||(v.instagramHandle117??null)!==(initial.instagramHandle117??null)
  : v.name.trim()!==''||v.phone.trim()!==''||v.notes.trim()!==''||v.channel!==initial.channel||(writers&&((v.portrait117??null)!==null||(v.instagramHandle117??'').trim()!==''));
 const change=(patch:Partial<ClientInput117>)=>{setV(x=>({...x,...patch}));if(!locked)setErr('');if('phone' in patch)setRace(null);if('instagramHandle117' in patch)setIgBad(false);};
 const closeNow=()=>{if(!busy.current)close();};
 const shut=()=>{if(busy.current)return;if(writers&&dirty){setLeaveOpen(true);return;}closeNow();};
 const open=(id:string)=>{if(!busy.current&&!locked)saved(id);};
 useEffect(()=>{
  if(!requestCloseRef)return;
  requestCloseRef.current=shut;
  return ()=>{if(requestCloseRef.current===shut)requestCloseRef.current=null;};
 });
 useEffect(()=>{
  const dialog=leaveDialog.current;
  if(!dialog)return;
  if(leaveOpen){
   if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}
   const target=dialog.querySelector?.('[data-autofocus="true"]') as HTMLElement|null|undefined;
   target?.focus?.();
  }else if(dialog.open||dialog.hasAttribute?.('open')){
   if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');
   closeButton.current?.focus?.();
  }
 },[leaveOpen]);
 useEffect(()=>{
  if(focusUndo.current&&!photoDraft&&lastRemoved){focusUndo.current=false;undoPhoto.current?.focus?.();}
 },[photoDraft,lastRemoved]);
 useEffect(()=>{
  if(focusAction.current){focusAction.current=false;photoAction.current?.focus?.();}
 },[photoDraft,lastRemoved,photoBusy]);
 const restorePhotoFocus=()=>{photoAction.current?.focus?.();};
 useEffect(()=>{
  if(!writers)return;
  const win=typeof window!=='undefined'?window as Window:undefined;
  const onFocus=()=>{if(!chooserPending.current)return;chooserPending.current=false;restorePhotoFocus();};
  win?.addEventListener?.('focus',onFocus);
  const input=photoInput.current;
  const onCancel=()=>{chooserPending.current=false;if(input){try{input.value='';}catch{}}restorePhotoFocus();};
  input?.addEventListener?.('cancel',onCancel);
  return ()=>{win?.removeEventListener?.('focus',onFocus);input?.removeEventListener?.('cancel',onCancel);};
 },[writers]);
 function openPhotoChooser(){
  if(busy.current||locked||photoBusyRef.current)return;
  chooserPending.current=true;
  photoAction.current?.focus?.();
  if(typeof photoInput.current?.click==='function')photoInput.current.click();
 }
 async function pickPhoto(event:ChangeEvent<HTMLInputElement>){
  const input=event.currentTarget;
  const file=input.files?.[0]??null;
  try{input.value='';}catch{}
  chooserPending.current=false;
  if(!file){restorePhotoFocus();return;}
  if(busy.current||locked||photoBusyRef.current){restorePhotoFocus();return;}
  const job=photoJob.current+1;photoJob.current=job;
  photoBusyRef.current=true;setPhotoBusy(true);setPhotoError('');setPhotoStatus('');
  if(!locked)setErr('');
  try{
   const avatar=await fileToAvatar(file,CLIENT_PORTRAIT_MAX_BYTES);
   if(!alive.current||job!==photoJob.current)return;
   setV(x=>({...x,portrait117:avatar}));
   setLastRemoved(null);
   setPhotoStatus(CLIENT_PORTRAIT_SAVE_STATUS);
  }catch(failure){
   if(!alive.current||job!==photoJob.current)return;
   const shown=failure instanceof Error?failure.message:'';
   const known=Object.values(AVATAR_ERRORS).some(text=>text===shown);
   setPhotoError(shown===AVATAR_ERRORS.size?CLIENT_PORTRAIT_SIZE_ERROR:known?shown:AVATAR_ERRORS.canvas);
  }finally{
   if(job===photoJob.current&&alive.current){photoBusyRef.current=false;setPhotoBusy(false);focusAction.current=true;}
   restorePhotoFocus();
  }
 }
 function removePhoto(){
  if(busy.current||locked||photoBusyRef.current||!photoDraft)return;
  photoJob.current+=1;photoBusyRef.current=false;setPhotoBusy(false);
  setLastRemoved(photoDraft);
  setV(x=>({...x,portrait117:null}));
  setPhotoError('');setPhotoStatus(CLIENT_PORTRAIT_REMOVED_STATUS);
  if(!locked)setErr('');
  focusUndo.current=true;
 }
 function undoRemove(){
  if(busy.current||locked||!lastRemoved)return;
  setV(x=>({...x,portrait117:lastRemoved}));
  setLastRemoved(null);setPhotoError('');setPhotoStatus(CLIENT_PORTRAIT_RESTORED_STATUS);
  focusAction.current=true;
 }
 async function saveForm(){
  if(busy.current||locked)return;
  const canonicalIg=instagramRaw.trim()===''?null:canonicalInstagram117(instagramRaw);
  if(writers&&instagramRaw.trim()!==''&&canonicalIg===null){setIgBad(true);setErr('Revisa el usuario de Instagram.');return;}
  const next:ClientInput117={...v,name:v.name.trim(),phone:raw};
  if(writers){next.portrait117=clientPortrait117({portrait117:v.portrait117});next.instagramHandle117=canonicalIg;}
  else if(original){
   if(originalExtras.portrait117===null)delete next.portrait117;else next.portrait117=originalExtras.portrait117;
   if(originalExtras.instagramHandle117===null)delete next.instagramHandle117;else next.instagramHandle117=originalExtras.instagramHandle117;
  }else{delete next.portrait117;delete next.instagramHandle117;}
  const initialPhoneKey=initial.phone.trim()===''?null:completePhone(initial.phone.trim());
  const nextPhoneKey=raw===''?null:key;
  const contactChanged=!original||next.channel!==initial.channel||nextPhoneKey!==initialPhoneKey;
  if (clientChannelRequiresPhone(next.channel) && nextPhoneKey === null && contactChanged) { setErr('El teléfono es obligatorio para WhatsApp y Teléfono.'); return; }
  if(next.name===''){setErr('El nombre es obligatorio.');return;}
  if(bad){setErr('Revisa el teléfono.');return;}
  if(blocked||!people.current()){if(!people.current())setErr(GONE);return;}
  busy.current=true;setPending(true);setErr('');
  try{
   const r=await people.save(original?.id??null,next,base);
   if(!alive.current)return;
   busy.current=false;setPending(false);
   if(!people.current()){setErr(GONE);return;}
   if(r.status==='saved'){
    let undo:PortraitUndo117|undefined;
    if(writers&&original){
     const before=clientPortrait117(original);
     const after=clientPortrait117({portrait117:next.portrait117});
     if(before!==null&&after===null)undo={photo:before,base:{...next,portrait117:null}};
    }
    if(undo)saved(r.id,next.channel,undo);else saved(r.id,next.channel);
    return;
   }
   if(r.status==='duplicate'){setRace(r.client);setErr('Ese número ya está en Clientes'+(r.client.name?': '+r.client.name:'')+'.');return;}
   setLocked(true);
   setErr('No se guardó: la ficha cambió mientras la editabas. Cierra y vuelve a abrirla para revisar los cambios.');
  }catch{
   if(!alive.current)return;
   busy.current=false;setPending(false);
   setErr(people.current()?'No se pudo guardar. Inténtalo de nuevo.':GONE);
  }
 }
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();
  await saveForm();
 }
 return (
  <>
  <form className="clientForm" onSubmit={e=>void submit(e)} noValidate>
   <div className="head">
    <h2>{original?'Editar ficha':'Nuevo cliente'}</h2>
    <button ref={closeButton} type="button" className="clientClose" aria-label="Cerrar" data-testid="client-form-close" onClick={shut} disabled={pending}><span aria-hidden="true">×</span></button>
   </div>
   <div className="stack">
    {writers&&(
     <div className="clientPortraitBlock">
      <div className="clientPortrait">
       <span className={`initials clientPortraitPreview${photoDraft?' hasPhoto':''}`} data-testid="client-portrait">
        {photoDraft?<img src={photoDraft} alt={`Foto de ${v.name.trim()||'la clienta'}`}/>:<span aria-hidden="true">{initialsOf(v.name)}</span>}
       </span>
       <div className="clientPortraitActions">
        <input ref={photoInput} id="client-portrait-file" name="portrait117" data-testid="client-portrait-file" type="file" className="srOnly117" accept={CLIENT_PORTRAIT_ACCEPT} aria-label={photoDraft?'Cambiar foto':'Añadir foto'} tabIndex={-1} disabled={pending||locked||photoBusy} onChange={e=>void pickPhoto(e)}/>
        <button ref={photoAction} type="button" className="clientPhotoAction" data-testid="client-photo-action" disabled={pending||locked||photoBusy} onClick={openPhotoChooser}>
         <CameraIcon/><span>{photoBusy?'Preparando foto…':photoDraft?'Cambiar foto':'Añadir foto'}</span>
        </button>
        {photoDraft?<button type="button" className="clientPhotoAction danger" data-testid="client-photo-remove" disabled={pending||locked||photoBusy} onClick={removePhoto}>Quitar foto</button>:null}
        {!photoDraft&&lastRemoved?<button ref={undoPhoto} type="button" className="clientPhotoUndo" data-testid="client-photo-undo" disabled={pending||locked} onClick={undoRemove}>Deshacer</button>:null}
       </div>
      </div>
      <p className="clientPhotoStatus" role="status" aria-live="polite" data-testid="client-photo-status">{photoStatus}</p>
      {photoError?<p className="fieldError" role="alert" data-testid="client-photo-error">{photoError}</p>:null}
     </div>
    )}
    {original&&<label htmlFor="client-name">Nombre<input id="client-name" name="name" data-testid="client-name" required value={v.name} onChange={e=>change({name:e.target.value})}/></label>}
    <label htmlFor="client-phone">Teléfono<input id="client-phone" name="phone" data-testid="client-phone" type="tel" value={v.phone} onChange={e=>change({phone:e.target.value})}/></label>
    {matches.length>0&&<div className="stack" aria-live="polite">
     <small>{original?'Este teléfono también está en Clientes':'Este número ya está en Clientes'}</small>
     {matches.map(c=>original?<p key={c.id}>{c.name} · {L[c.channel]}</p>:<button key={c.id} type="button" className="link" style={H} onClick={()=>open(c.id)}>Usar ficha de {c.name} · {L[c.channel]}</button>)}
     {blocked&&original&&<small>Revisa el teléfono para guardar.</small>}
    </div>}
    {!original&&<label htmlFor="client-name">Nombre<input id="client-name" name="name" data-testid="client-name" required value={v.name} onChange={e=>change({name:e.target.value})}/></label>}
    <label htmlFor="client-channel">Canal<select id="client-channel" name="channel" data-testid="client-channel" value={v.channel} onChange={e=>change({channel:e.target.value as ClientInput['channel']})}>{options.map(k=><option key={k} value={k}>{L[k]}</option>)}</select></label>
    {writers&&v.channel==='instagram'&&<label htmlFor="client-instagram117">Usuario de Instagram<input id="client-instagram117" name="instagramHandle117" data-testid="client-instagram" value={instagramRaw} autoComplete="off" placeholder="@usuario" aria-invalid={igBad||badIg?true:undefined} onChange={e=>change({instagramHandle117:e.target.value})}/></label>}
    <label htmlFor="client-notes">Notas internas<textarea id="client-notes" name="notes" data-testid="client-notes" value={v.notes} onChange={e=>change({notes:e.target.value})}/></label>
    {err&&<p className="msg warn" role="alert">{err}</p>}
    <div className="actions"><button type="submit" className="btn" style={H} data-testid="client-save" disabled={pending||blocked||locked}>Guardar cliente</button></div>
   </div>
  </form>
  {writers&&(
   <dialog ref={leaveDialog} className="clientDialog" aria-labelledby="client-leave-title" data-testid="client-leave" onCancel={e=>{e.preventDefault();e.stopPropagation?.();if(!busy.current)setLeaveOpen(false);}}>
    {leaveOpen?<div className="stack" style={{padding:'22px'}}>
     <h2 id="client-leave-title">¿Guardar los cambios?</h2>
     <p>{v.name.trim()?`Tienes datos sin guardar de ${v.name.trim()}.`:'Tienes datos sin guardar.'}</p>
     <div className="actions">
      <button type="button" className="btn" style={H} data-testid="client-leave-save" disabled={pending||locked} onClick={()=>{if(busy.current||locked)return;setLeaveOpen(false);void saveForm();}}>Guardar</button>
      <button type="button" className="btn light" style={H} data-testid="client-leave-discard" disabled={pending} onClick={()=>{if(busy.current)return;setLeaveOpen(false);closeNow();}}>Descartar</button>
      <button type="button" className="btn light" style={H} data-testid="client-leave-stay" data-autofocus="true" disabled={pending} onClick={()=>{if(!busy.current)setLeaveOpen(false);}}>Seguir editando</button>
     </div>
    </div>:null}
   </dialog>
  )}
  </>
 );
}
