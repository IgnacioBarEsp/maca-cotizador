import type {CatalogDeps} from '../catalog/repository';
import type {Binding117,Catalog117} from './openEditor117';
import type {Scope117} from '../../../shared/src/domain/recipe-edit117';
import type {Fields} from '../../../shared/src/protocol/types';
import {pairedFields117, readPaired117, type Header117} from '../../../shared/src/domain/paired-quote117';
import {prepare117} from './readEditor117';
import type {Details117} from '../../../shared/src/domain/quote-details117';

export type Port117={deps:CatalogDeps;current:(ctx:Catalog117)=>boolean};
export type Stored117={state:Binding117;base:Fields;details?:Details117};

function nonBlankTrimmed(v:string):boolean{return v.length>0&&v===v.trim();}
function isEntry(v:unknown):v is Header117['entry']{return v==='modelo'||v==='cero'||v==='presupuesto';}
function authorOk(author:string):boolean{const t=author.trim();return t.length>0&&t!=='local';}
function copyFields(f:Fields):Fields{const out:Fields={};for(const [k,v] of Object.entries(f))out[k]=v;return out;}
function sameFields(a:Fields,b:Fields):boolean{const ak=Object.keys(a);if(ak.length!==Object.keys(b).length)return false;for(const k of ak){if(!Object.prototype.hasOwnProperty.call(b,k)||a[k]!==b[k])return false;}return true;}

export async function saveEditor117(port:Port117,ctx:Catalog117,state:Binding117,expected:Scope117,entry:Header117['entry'],base:Fields|null,details?:Details117):Promise<Stored117|null>{
 try{
  const deps=port.deps;
  const author=deps.author;
  if(!authorOk(author)||!isEntry(entry))return null;
  const workshop=ctx.data.workshop;
  const proposal=expected.proposal;
  if(!nonBlankTrimmed(workshop)||!nonBlankTrimmed(expected.workshop)||!nonBlankTrimmed(proposal))return null;
  if(expected.workshop!==workshop||expected.session!==ctx.data.sessionKey)return null;
  if(!port.current(ctx))return null;
  if(prepare117(state,ctx,expected,'check')===null)return null;
 if(base===null){
  const createdAt=deps.now();
  const fields=pairedFields117(state.pair,expected,{createdBy:author,createdAt,entry,useSeasonPrices:ctx.data.season},details);
  if(fields===null)return null;
  const owner={workshop:ctx.data.workshop,proposal:expected.proposal,session:ctx.data.sessionKey};
  const saved=readPaired117(fields,owner);
  if(saved===null)return null;
  await deps.engine.create('quote',proposal,fields,async()=>{if(!port.current(ctx))throw new Error('stale');});
  if(!port.current(ctx))return null;
  return {state,base:copyFields(fields),...(saved.details!==undefined?{details:saved.details}:{})};
 }
  const expectedBase=copyFields(base);
  const owner={workshop:ctx.data.workshop,proposal:expected.proposal,session:ctx.data.sessionKey};
  const prior=readPaired117(expectedBase,owner);
 if(prior===null)return null;
 if(prior.details!==undefined&&details===undefined)return null;
  if(!prior.parts.every(old=>state.pair.parts.some(cur=>cur.id===old.id)))return null;
  const oldEntry=expectedBase['entry'];
  const oldSeason=expectedBase['useSeasonPrices'];
  const createdBy=expectedBase['createdBy'];
  const createdAt=expectedBase['createdAt'];
  if(!isEntry(oldEntry)||oldEntry!==entry)return null;
  if(typeof oldSeason!=='boolean'||oldSeason!==ctx.data.season)return null;
  if(typeof createdBy!=='string'||!authorOk(createdBy)||typeof createdAt!=='string'||createdAt.trim()==='')return null;
 const fields=pairedFields117(state.pair,expected,{createdBy,createdAt,entry:oldEntry,useSeasonPrices:oldSeason},details);
 if(fields===null)return null;
 const saved=readPaired117(fields,owner);
 if(saved===null)return null;
 await deps.engine.update('quote',proposal,fields,(existing)=>{
  if(!port.current(ctx)||existing.id!==proposal||existing.deleted||!sameFields(existing.fields,expectedBase))throw new Error('stale');
 });
 if(!port.current(ctx))return null;
 return {state,base:copyFields(fields),...(saved.details!==undefined?{details:saved.details}:{})};
 }catch{return null;}
}

export async function reopenEditor117(port:Port117,ctx:Catalog117,proposal:string):Promise<Stored117|null>{
 try{
  const workshop=ctx.data.workshop;
  if(!nonBlankTrimmed(workshop)||!nonBlankTrimmed(proposal))return null;
  if(!port.current(ctx)||!authorOk(port.deps.author))return null;
  const record=await port.deps.store.getRecord('quote',proposal);
  if(!port.current(ctx)||!authorOk(port.deps.author))return null;
  if(!record||record.deleted||record.id!==proposal)return null;
  const createdBy=record.fields['createdBy'];
  if(typeof createdBy!=='string'||!authorOk(createdBy))return null;
  const pair=readPaired117(record.fields,{workshop:ctx.data.workshop,proposal,session:ctx.data.sessionKey});
  if(pair===null)return null;
const {details: _privateDetails,...recipePair}=pair; const state:Binding117={pair:recipePair,catalogKey:ctx.key,typed:new Map<string,string>()};
  if(!port.current(ctx)||prepare117(state,ctx,pair.scope,'check')===null)return null;
  if(!port.current(ctx))return null;
  return pair.details!==undefined?{state,base:copyFields(record.fields),details:pair.details}:{state,base:copyFields(record.fields)};
 }catch{return null;}
}
