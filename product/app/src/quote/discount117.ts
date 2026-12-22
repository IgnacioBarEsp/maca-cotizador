import type {Binding117,Catalog117} from './openEditor117';
import {prepare117,read117} from './readEditor117';
import {changePair117} from '../../../shared/src/domain/quote-options117';
import type {Scope117} from '../../../shared/src/domain/recipe-edit117';
import {editorPrice117} from '../../../shared/src/domain/editor-price117';
import {parseMoney} from '../../../shared/src/domain/money';
import {Rational} from '../../../shared/src/domain/rational';
import {activeReviewPrice117} from './discountV2_117';

export type Promo117={id:string;name:string;from:string;to:string;pct:string};
export type Discount117={kind:'discount';amount:string;reason:string}|{kind:'promo';id:string;day:string;promos:readonly Promo117[]};

function dayValid117(day:string):boolean{
 if(typeof day!=='string')return false;
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
 if(!m)return false;
 const y=m[1],mo=m[2],d=m[3];
 if(!y||!mo||!d)return false;
 const year=Number(y),month=Number(mo),date=Number(d);
 if(year<1||month<1||month>12||date<1)return false;
 const leap=year%4===0&&(year%100!==0||year%400===0);
 let days=0;
 switch(month){
  case 2:days=leap?29:28;break;
  case 4:case 6:case 9:case 11:days=30;break;
  default:days=31;
 }
 return date<=days;
}

function pctValid117(pct:string):boolean{
 if(typeof pct!=='string')return false;
 if(!/^\d+(?:\.\d{1,6})?$/.test(pct))return false;
 const parts=pct.split('.');
 const whole=parts[0];
 if(!whole)return false;
 const frac=parts[1]??'';
 let n:bigint;
 try{n=BigInt(whole);}catch{return false;}
 if(n>=100n)return false;
 if(n>0n)return true;
 return frac.split('').some(c=>c!=='0');
}

export function validPromos117(promos:readonly Promo117[],day:string):Promo117[]{
 if(!Array.isArray(promos))return [];
 if(!dayValid117(day))return [];
 const counts=new Map<string,number>();
 for(const p of promos){
  if(!p||typeof p!=='object')continue;
  if(typeof p.id!=='string')continue;
  counts.set(p.id,(counts.get(p.id)??0)+1);
 }
 return promos.filter(p=>{
  if(!p||typeof p!=='object')return false;
  if(typeof p.id!=='string'||typeof p.name!=='string'||typeof p.from!=='string'||typeof p.to!=='string'||typeof p.pct!=='string')return false;
  if(counts.get(p.id)!==1)return false;
  if(!p.id||p.id!==p.id.trim())return false;
  if(!p.name.trim()||('Promoción · '+p.name).length>500)return false;
  if(!dayValid117(p.from)||!dayValid117(p.to)||p.from>p.to)return false;
  if(day<p.from||day>p.to)return false;
  return pctValid117(p.pct);
 });
}
function readyAdjustment117(state:Binding117,ctx:Catalog117,expected:Scope117):boolean{
 if(prepare117(state,ctx,expected,'check')!==null)return true;
 if(read117(state,ctx,expected,{job:'',channel:'',clientName:null,channels:[]})===null)return false;
 if(state.pair.parts.length!==2)return false;
 const active=state.pair.parts.find(p=>p.id===expected.option);
 if(!active)return false;
 const inactive=state.pair.parts.find(p=>p.id!==expected.option);
 if(!inactive||inactive.recipe.rows.length!==0)return false;
 const typed=new Map(state.typed);
 typed.delete(inactive.id);
 const binding:Binding117={...state,pair:{...state.pair,parts:[active]},typed};
 return prepare117(binding,ctx,expected,'check')!==null;
}

export function applyDiscount117(state:Binding117,ctx:Catalog117,expected:Scope117,action:Discount117):Binding117|null{
 if(!readyAdjustment117(state,ctx,expected))return null;
 if(!action||typeof action!=='object')return null;
 const part=state.pair.parts.find(p=>p.id===expected.option);
 if(!part)return null;
 const priced=editorPrice117(part.recipe.rows.map(row=>row.line),state.pair.factors,state.pair.budget,part.intent,part.status);
 if(!priced)return null;
 let cents:number;
 let reason:string;
 let source:'discount'|'promo';
 if(action.kind==='discount'){
  if(typeof action.reason!=='string'||!action.reason.trim())return null;
  const priceCents=priced.priceCents;
  if(!Number.isSafeInteger(priceCents)||priceCents<=0)return null;
  if(typeof action.amount!=='string')return null;
  const amount=parseMoney(action.amount);
  if(typeof amount!=='number'||!Number.isSafeInteger(amount)||amount<=0||amount>=priceCents)return null;
  cents=priceCents-amount;
  reason=action.reason;
  source='discount';
 }else if(action.kind==='promo'){
  const promo=validPromos117(action.promos,action.day).find(p=>p.id===action.id);
  if(!promo)return null;
  const normalCents=priced.normalCents;
  if(!Number.isSafeInteger(normalCents)||normalCents<=0)return null;
  const rounded=Rational.of(normalCents).mul(Rational.of(100).sub(Rational.fromDecimal(promo.pct))).div(Rational.of(100)).roundHalfUp();
  cents=Number(rounded);
  reason='Promoción · '+promo.name;
  source='promo';
 }else return null;
 if(!Number.isSafeInteger(cents)||cents<=0)return null;
 const pair=changePair117(state.pair,expected,{kind:'intent',intent:{kind:'fixed',cents,reason,source}});
 if(!pair)return null;
 const typed=new Map(state.typed);
 typed.delete(expected.option);
 let next:Binding117={...state,pair,typed};
 const book=state.discountV2;
 if(book){
  const v2={...book.v2}; delete v2[expected.option];
  const legacy={...book.legacy}; delete legacy[expected.option];
  if(Object.keys(v2).length===0&&Object.keys(legacy).length===0){const {discountV2:_gone,...rest}=next;next=rest;}
  else next={...next,discountV2:{...(Object.keys(v2).length>0?{v2}:{}),...(Object.keys(legacy).length>0?{legacy}:{})}};
 }
 if(!readyAdjustment117(next,ctx,pair.scope))return null;
 return next;
}

export function prepareCustomer117(state:Binding117,ctx:Catalog117,expected:Scope117,versionId:string):ReturnType<typeof prepare117>{
 if(activeReviewPrice117(state,ctx,expected))return null;
 const prepared=prepare117(state,ctx,expected,versionId);
 if(prepared===null)return null;
 const meta=(state as Binding117 & {discountV2?:{v2?:Record<string,{reason?:unknown}>}}).discountV2?.v2;
 for(const part of state.pair.parts){
  const intent=part.intent;
  if(intent.kind==='fixed'&&(intent.source==='discount'||intent.source==='promo')&&!intent.reason?.trim()&&meta?.[part.id]===undefined)return null;
 }
 return prepared;
}
