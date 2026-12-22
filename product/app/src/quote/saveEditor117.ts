import type {CatalogDeps} from '../catalog/repository';
import type {Binding117,Catalog117} from './openEditor117';
import type {Scope117} from '../../../shared/src/domain/recipe-edit117';
import type {Fields} from '../../../shared/src/protocol/types';
import {pairedFields117, readPaired117, type Header117} from '../../../shared/src/domain/paired-quote117';
import {prepare117} from './readEditor117';
import {transition117, type Details117} from '../../../shared/src/domain/quote-details117';
import {answerFields117,confirmFields117,readSentFields117,undoFields117} from '../../../shared/src/domain/sent-fields117';
import type {Confirmation117} from '../../../shared/src/domain/confirmation117';
import type {Answer117} from '../../../shared/src/domain/answer117';
import {validateRecord} from '../../../shared/src/domain/dictionary';
import { syncPersistedSeason117, type StepOptions117 } from './season117';
import { activeReviewPrice117, reconcileDiscountV2_117, type DiscountBook117 } from './discountV2_117';
import { loadDiscountBook117, quoteDiscountCompanionFields117 } from './discountV2Store117';
export type Port117={deps:CatalogDeps;current:(ctx:Catalog117)=>boolean;staged?:ReadonlyMap<string,string>};
const STAMP117:unique symbol=Symbol('quoteBaseStamp117');
type Stamp117={readonly pending:string}|{readonly revision:number;readonly lastOpId:string|null};
export type Stored117={state:Binding117;base:Fields;details?:Details117};
function stamped117(fields:Fields,pending:string|null,revision=0,last:string|null=null):Fields{
 const out:Fields={...fields};
 const stamp:Stamp117=pending!==null?{pending}:{revision,lastOpId:last};
 Object.defineProperty(out,STAMP117,{value:Object.freeze(stamp),enumerable:true,writable:false,configurable:false});
 return out;
}
function stampOf117(fields:Fields):Stamp117|null{
 const value=(fields as unknown as Record<PropertyKey,unknown>)[STAMP117];
 if(typeof value!=='object'||value===null||!Object.isFrozen(value))return null;
 const o=value as Record<string,unknown>;
 const keys=Object.keys(o);
 if(keys.length===1&&keys[0]==='pending'){
  if(typeof o.pending==='string'&&o.pending.length>0)return value as unknown as Stamp117;
  return null;
 }
 if(keys.length===2&&keys.includes('revision')&&keys.includes('lastOpId')){
  if(typeof o.revision==='number'&&Number.isInteger(o.revision)&&o.revision>=0&&(o.lastOpId===null||typeof o.lastOpId==='string'))return value as unknown as Stamp117;
 }
 return null;
}

function nonBlankTrimmed(v:string):boolean{return v.length>0&&v===v.trim();}
function isEntry(v:unknown):v is Header117['entry']{return v==='modelo'||v==='cero'||v==='presupuesto';}
function authorOk(author:string):boolean{const t=author.trim();return t.length>0&&t!=='local';}
function copyFields(f:Fields):Fields{const out:Fields={};for(const [k,v] of Object.entries(f))out[k]=v;return out;}
function sameFields(a:Fields,b:Fields):boolean{const ak=Object.keys(a);if(ak.length!==Object.keys(b).length)return false;for(const k of ak){if(!Object.prototype.hasOwnProperty.call(b,k)||a[k]!==b[k])return false;}return true;}
function sanitizedState117(saved:NonNullable<ReturnType<typeof readPaired117>>,ctx:Catalog117,useSeasonPrices?:boolean,discountV2?:DiscountBook117):Binding117{const {details:_privateDetails,...pair}=saved;return {pair,catalogKey:ctx.key,typed:new Map<string,string>(),...(useSeasonPrices===undefined?{}:{useSeasonPrices}),...(discountV2===undefined?{}:{discountV2})};}
export async function writeReview117(port:Port117,ctx:Catalog117,proposal:string,base:Fields,action:{kind:'confirm';choice:Confirmation117;sentAt:string;validUntil:string}|{kind:'undo'}|{kind:'answer';answer:Answer117|null}):Promise<Fields|null>{
 const deps=port.deps;
 if(stampOf117(base)===null||!port.current(ctx)||!authorOk(deps.author)||!nonBlankTrimmed(proposal)||!nonBlankTrimmed(ctx.data.workshop))return null;
 const copy=copyFields(base);
 const expectedBase=copyFields(copy);
 const owner={workshop:ctx.data.workshop,proposal,session:ctx.data.sessionKey};
 const result=action.kind==='confirm'?confirmFields117(copy,owner,action.choice,action.sentAt,action.validUntil):action.kind==='answer'?answerFields117(copy,owner,action.answer):undoFields117(copy,owner);
 if(!result)return null;
 const fields:Fields=typeof result==='object'?result:copy;
 if(validateRecord('quote',fields))return null;
 try{
  const op=await deps.engine.update('quote',proposal,fields,(existing,pending)=>{
   const expected=stampOf117(base);
   if(expected===null||!port.current(ctx)||existing.id!==proposal||existing.deleted||!sameFields(existing.fields,expectedBase))throw new Error('stale');
   if('pending' in expected){if(expected.pending!==(pending??existing.lastOpId))throw new Error('stale');}
   else if(pending!==null||existing.revision!==expected.revision||existing.lastOpId!==expected.lastOpId)throw new Error('stale');
  },action.kind==='confirm'?port.staged:undefined);
  return stamped117(fields,op.opId);
 }catch{return null;}
}
export async function saveEditor117(port:Port117,ctx:Catalog117,state:Binding117,expected:Scope117,entry:Header117['entry'],base:Fields|null,details?:Details117,clientId?:string|null):Promise<Stored117|null>{
 try{
   const deps=port.deps;
   const hasBaseClient=base!==null&&Object.prototype.hasOwnProperty.call(base,'clientId');
   const baseClient=hasBaseClient&&base!==null?base['clientId']:undefined;
   const effectiveClient:string|null|undefined=clientId!==undefined?clientId:(hasBaseClient?(typeof baseClient==='string'||baseClient===null?baseClient:undefined):undefined);
   const applyClient117=(fields:Fields)=>{
    if(clientId===null){if(hasBaseClient)fields['clientId']=null;return;}
    if(typeof effectiveClient==='string'){fields['clientId']=effectiveClient;return;}
     if(clientId===undefined&&hasBaseClient&&base!==null&&effectiveClient!==undefined)fields['clientId']=effectiveClient;
   };
   const assertClient117=async()=>{
    if(!port.current(ctx))throw new Error('stale');
    if(typeof effectiveClient==='string'){
     const row=await deps.store.getRecord('client',effectiveClient);
     if(!row||row.deleted||validateRecord('client',row.fields)!==null||row.fields.mergedInto!=null||row.fields.anonymizedAt!=null||!port.current(ctx))throw new Error('stale');
    }
   };
  const author=deps.author;
  if(!authorOk(author)||!isEntry(entry))return null;
  const workshop=ctx.data.workshop;
  const proposal=expected.proposal;
  if(!nonBlankTrimmed(workshop)||!nonBlankTrimmed(expected.workshop)||!nonBlankTrimmed(proposal))return null;
  if(expected.workshop!==workshop||expected.session!==ctx.data.sessionKey)return null;
  if(!port.current(ctx))return null;
  if(state.discountV2){
    const rec=reconcileDiscountV2_117(state,ctx,expected);
    if(rec===null)return null;
    state=rec;
    expected=state.pair.scope;
  }
  const {discountV2:_discountForCheck,...validationState}=state;
  if(prepare117(validationState,ctx,expected,'check')===null)return null;
  const pendingReview=activeReviewPrice117(state,ctx,expected);
  if(base===null){
    if(!transition117(null,state.pair,details))return null;
    const optIn=Object.prototype.hasOwnProperty.call(state,'useSeasonPrices');
    const season=optIn?state.useSeasonPrices:ctx.data.season;
    if(typeof season!=='boolean')return null;
    if(optIn&&typeof state.useSeasonPrices!=='boolean')return null;
    const createdAt=deps.now();
    const fields=pairedFields117(state.pair,expected,{createdBy:author,createdAt,entry,useSeasonPrices:season},details,pendingReview?{pending:true}:undefined);
    if(fields===null)return null;
    applyClient117(fields);
    const owner={workshop:ctx.data.workshop,proposal:expected.proposal,session:ctx.data.sessionKey};
    const saved=readPaired117(fields,owner);
    if(saved===null)return null;
    const next=sanitizedState117(saved,ctx,optIn?season:undefined,optIn?state.discountV2:undefined);
    if(!transition117(null,next.pair,saved.details))return null;
    let companionFields:Fields|undefined;
    if(optIn){
      const prepared=await quoteDiscountCompanionFields117(port,proposal,state.discountV2,author,createdAt);
      if(prepared===null)return null;
      companionFields=prepared;
    }
    const op=await deps.engine.create('quote',proposal,fields,assertClient117,()=>{if(!port.current(ctx))throw new Error('stale');},port.staged,companionFields!==undefined?{fields:companionFields}:undefined);
    return {state:next,base:stamped117(fields,op.opId),...(saved.details!==undefined?{details:saved.details}:{})};
  }
  const expectedBase=copyFields(base);
  const owner={workshop:ctx.data.workshop,proposal:expected.proposal,session:ctx.data.sessionKey};
  const prior=readPaired117(expectedBase,owner);
 if(prior===null)return null;
 if(prior.details!==undefined&&details===undefined)return null;
  if(!transition117(prior,state.pair,details))return null;
  const oldEntry=expectedBase['entry'];
  const oldSeason=expectedBase['useSeasonPrices'];
  const optIn=Object.prototype.hasOwnProperty.call(state,'useSeasonPrices');
  const season=optIn?state.useSeasonPrices:oldSeason;
  const createdBy=expectedBase['createdBy'];
  const createdAt=expectedBase['createdAt'];
  if(!isEntry(oldEntry)||oldEntry!==entry)return null;
  if(typeof oldSeason!=='boolean')return null;
  if(optIn){if(typeof state.useSeasonPrices!=='boolean')return null;}
  else if(oldSeason!==ctx.data.season)return null;
  if(typeof season!=='boolean')return null;
  if(typeof createdBy!=='string'||!authorOk(createdBy)||typeof createdAt!=='string'||createdAt.trim()==='')return null;
 const fields=pairedFields117(state.pair,expected,{createdBy,createdAt,entry:oldEntry,useSeasonPrices:season},details,pendingReview?{pending:true}:undefined);
 if(fields===null)return null;
 applyClient117(fields);
 if(Object.prototype.hasOwnProperty.call(expectedBase,'imageKeys')&&!Object.prototype.hasOwnProperty.call(fields,'imageKeys')){fields['imageKeys']='[]';fields['imageNotes']='{}';}
 if(Object.prototype.hasOwnProperty.call(expectedBase,'answer117')&&!Object.prototype.hasOwnProperty.call(fields,'answer117'))fields['answer117']=null;
 if(Object.prototype.hasOwnProperty.call(expectedBase,'sent117')&&!Object.prototype.hasOwnProperty.call(fields,'sent117'))fields['sent117']=null;
 if(Object.prototype.hasOwnProperty.call(expectedBase,'sentAt')&&!Object.prototype.hasOwnProperty.call(fields,'sentAt'))fields['sentAt']=null;
 if(Object.prototype.hasOwnProperty.call(expectedBase,'validUntil')&&!Object.prototype.hasOwnProperty.call(fields,'validUntil'))fields['validUntil']=null;
  const saved=readPaired117(fields,owner);
   if(saved===null)return null;
   const next=sanitizedState117(saved,ctx,optIn?season:undefined,optIn?state.discountV2:undefined);
   if(prior.details!==undefined&&saved.details===undefined)return null;
  if(!transition117(prior,next.pair,saved.details))return null;
 let companionFields:Fields|undefined;
 if(optIn){
   const prepared=await quoteDiscountCompanionFields117(port,proposal,state.discountV2,author,deps.now());
   if(prepared===null)return null;
   companionFields=prepared;
 }
const op=await deps.engine.update('quote',proposal,fields,(existing,pending)=>{
 const expected=stampOf117(base);
 if(expected===null||!port.current(ctx)||existing.id!==proposal||existing.deleted||!sameFields(existing.fields,expectedBase))throw new Error('stale');
 if('pending' in expected){if(expected.pending!==(pending??existing.lastOpId))throw new Error('stale');}
 else if(pending!==null||existing.revision!==expected.revision||existing.lastOpId!==expected.lastOpId)throw new Error('stale');
},port.staged,assertClient117,companionFields!==undefined?{fields:companionFields}:undefined);
  return {state:next,base:stamped117(fields,op.opId),...(saved.details!==undefined?{details:saved.details}:{})};
 }catch{return null;}
}

export async function loadSentBase117(port:Port117,ctx:Catalog117,proposal:string):Promise<Fields|null>{
 try{
  const workshop=ctx.data.workshop;
  if(!nonBlankTrimmed(workshop)||!nonBlankTrimmed(proposal))return null;
  if(!port.current(ctx)||!authorOk(port.deps.author))return null;
  const {record,pending}=await port.deps.engine.readQuoteBase117(proposal);
  if(!port.current(ctx)||!authorOk(port.deps.author))return null;
  if(!record||record.deleted||record.id!==proposal)return null;
  const createdBy=record.fields['createdBy'];
  if(typeof createdBy!=='string'||!authorOk(createdBy))return null;
  const saved=readSentFields117(record.fields,{workshop:ctx.data.workshop,session:ctx.data.sessionKey,proposal});
  if(saved===null)return null;
  return stamped117(record.fields,pending,record.revision,record.lastOpId);
 }catch{return null;}
}

export async function reopenEditor117(port:Port117,ctx:Catalog117,proposal:string,options?:StepOptions117):Promise<Stored117|null>{
 try{
  const workshop=ctx.data.workshop;
  if(!nonBlankTrimmed(workshop)||!nonBlankTrimmed(proposal))return null;
  if(!port.current(ctx)||!authorOk(port.deps.author))return null;
  const {record,pending}=await port.deps.engine.readQuoteBase117(proposal);
  if(!port.current(ctx)||!authorOk(port.deps.author))return null;
  if(!record||record.deleted||record.id!==proposal)return null;
  const createdBy=record.fields['createdBy'];
  if(typeof createdBy!=='string'||!authorOk(createdBy))return null;
  const pair=readPaired117(record.fields,{workshop:ctx.data.workshop,proposal,session:ctx.data.sessionKey});
  if(pair===null)return null;
  const optIn=options?.seasonOptIn117===true;
  const persistedSeason=record.fields['useSeasonPrices'];
  if(optIn&&typeof persistedSeason!=='boolean')return null;
  let state:Binding117=sanitizedState117(pair,ctx,optIn&&typeof persistedSeason==='boolean'?persistedSeason:undefined);
  if(optIn){
    const book=await loadDiscountBook117(port,ctx,proposal,pair);
    if(book!==undefined)state={...state,discountV2:book};
  }
  if(optIn&&persistedSeason===true){
   const synced=syncPersistedSeason117(state.pair,ctx,true,{today:options?.today});
   state={...state,pair:synced};
   if(state.discountV2){
    const rec=reconcileDiscountV2_117(state,ctx,state.pair.scope);
    if(rec===null)return null;
    state=rec;
   }
  }
  if(record.fields['finalPriceCents']===null){
    const activeId=state.pair.scope.option;
    const map=state.discountV2?.v2;
    const meta=map!==undefined&&Object.prototype.hasOwnProperty.call(map,activeId)?map[activeId]:undefined;
    if(meta===undefined||!activeReviewPrice117(state,ctx,state.pair.scope))return null;
  }
  const {discountV2:_discountForCheck,...validationState}=state;
  if(!port.current(ctx)||prepare117(validationState,ctx,state.pair.scope,'check')===null)return null;
  if(!port.current(ctx))return null;
  return pair.details!==undefined?{state,base:stamped117(record.fields,pending,record.revision,record.lastOpId),details:pair.details}:{state,base:stamped117(record.fields,pending,record.revision,record.lastOpId)};
 }catch{return null;}
}
