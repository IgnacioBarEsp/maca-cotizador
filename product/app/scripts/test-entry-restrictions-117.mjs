import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serveRouteFixture } from './web-route-fixture.mjs';

const EMAIL='restricciones594@example.test',PASSWORD='clave-ficticia-594';
const AUTH='https://identitytoolkit.googleapis.com';
const MARKER_KEY='marker594',MARKER_VALUE='marker-local-594';
const TOKEN=['eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0',Buffer.from(JSON.stringify({sub:'u',email:EMAIL})).toString('base64url'),'x'].join('.');
const NOTES={
 needs:'Escribe otra vez tu contraseña para seguir. Lo pendiente se conserva.',
 device:'Este teléfono se desconectó de la cuenta. Entra otra vez con tu cuenta.',
 account:'Tu cuenta ya no tiene acceso a MACA.',
};
// Exact screen copy from src/order/people117.ts (SIN_ACCESO_TITULO117 / SIN_ACCESO_TEXTO117).
const SIN_ACCESO={
 screen:'SinAcceso117',
 title:'Sin acceso',
 copy:'Tu cuenta de este taller no tiene acceso. Pide a una administradora que te devuelva el acceso.',
 signOut:'Cerrar sesión',
};
const DENIED={
 needs:{status:401,body:{error:'unauthenticated'}},
 device:{status:403,body:{error:'device_revoked'}},
 account:{status:403,body:{error:'device_revoked',revoked:'account'}},
};
const MAX_DENIED_PULLS=2,MAX_TOTAL_PULLS=4;
const SEED_SETTING_RECORD = {
  entity: 'setting',
  id: 'global',
  revision: 1,
  lastOpId: null,
  updatedBy: 'sistema',
  seq: 1,
  deleted: false,
  fields: {
    createdBy: 'sistema',
    createdAt: '2026-11-13T00:00:00Z',
    factors: JSON.stringify([
      { id: 'f100', label: '100 %', multiplier: '2.6', isBase: true },
      { id: 'f80', label: '80 %', multiplier: '1.8', isBase: false },
      { id: 'f75', label: '75 %', multiplier: '1.75', isBase: false },
    ]),
    depositPercent: 50,
    leadTimeHours: 48,
    shifts: JSON.stringify([
      { id: 't1', label: 'Turno 1', start: '11:30', end: '14:30', weekdays: [2, 3, 4, 5, 6] },
      { id: 't1-lunes', label: 'Turno 1 (lunes)', start: '12:30', end: '14:30', weekdays: [1] },
      { id: 't2', label: 'Turno 2', start: '15:00', end: '18:00', weekdays: [1, 2, 3, 4, 5, 6] },
    ]),
    noDeliveryWeekdays: JSON.stringify([0]),
    noDeliveryDates: JSON.stringify([]),
    specialDates: JSON.stringify([]),
    shiftChangeCutoff: '20:00',
    cancelWindowHours: 48,
    settleBeforeShipping: true,
    zones: JSON.stringify([]),
    retentionClientMonths: 24,
    retentionRecipientDays: 30,
    retentionOpenQuoteDays: 90,
  },
};
const EDGE=['chromium',{channel:'msedge'}],BROWSERS={edge:EDGE,msedge:EDGE,chromium:['chromium',{}],webkit:['webkit',{}],firefox:['firefox',{}]};

function classifyWarning(text){
 const value=String(text??'').toLowerCase();
 if(/service.?worker|registration blocked|\bsw\b/.test(value))return 'service-worker';
 if(/react|hydration|hydrat|act\(|unique "key"|cannot update a component|setstate/.test(value))return 'react';
 if(/indexeddb|idb|transaction|quota/.test(value))return 'indexeddb';
 if(/content security policy|\bcsp\b|sandbox|cross-origin/.test(value))return 'security';
 if(/deprecated|deprecation/.test(value))return 'deprecation';
 if(/failed to load resource|net::|network|cors|fetch|err_/.test(value))return 'network';
 if(/expo|metro/.test(value))return 'expo';
 return 'other';
}

async function tabHomeDiagnostics(page,state,error,captureDir,tag){
 let screenshot='';
 if(captureDir){
  const path=join(captureDir,`entry-117-${tag}-needs-reentry-tab-home.png`);
  await page.screenshot({path,fullPage:true}).then(()=>{screenshot=path;}).catch(()=>{});
 }
 const visibleHeading=await page.evaluate(()=>{
  const shown=element=>{
   if(!(element instanceof Element))return false;
   const style=getComputedStyle(element),box=element.getBoundingClientRect();
   return style.display!=='none'&&style.visibility!=='hidden'&&style.opacity!=='0'&&box.width>0&&box.height>0;
  };
  const node=Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"],[aria-level],[data-testid="welcome-heading"]')).find(shown);
  if(!node)return null;
  return {
   text:(node.innerText??node.textContent??'').replace(/\s+/g,' ').trim().slice(0,160),
   testId:node.getAttribute('data-testid')??'',
  };
 }).catch(()=>null);
 const consoleWarnings=Object.fromEntries(Object.entries(state.warnings??{}).filter(([,count])=>count>0));
 const consoleWarningCount=Object.values(consoleWarnings).reduce((sum,count)=>sum+count,0);
 return JSON.stringify({
  error:String(error?.message??error??'unknown'),
  counts:{
   signIns:state.signIns,links:state.links,pulls:state.pulls,denied:state.denied,
   dataPulls:state.dataPulls,accountReads:state.accountCreds.length,
   unexpected:state.unexpected.length,consoleWarnings:consoleWarningCount,
  },
  visibleHeading,
  consoleWarnings,
  ...(screenshot?{screenshot}:{}),
 });
}

async function idb(page,key,value){
 return page.evaluate(async({key,value})=>{
  const out=[];
  for(const {name} of await indexedDB.databases()){
   const db=await new Promise((ok,bad)=>{const r=indexedDB.open(name);r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);});
   if(db.objectStoreNames.contains('meta')){
    const row=await new Promise((ok,bad)=>{
     const tx=db.transaction('meta',value===undefined?'readonly':'readwrite');
     const q=value===undefined?tx.objectStore('meta').get(key):tx.objectStore('meta').put({key,value});
     if(value===undefined)q.onsuccess=()=>ok(q.result);else tx.oncomplete=()=>ok(1);
    });
    if(value===undefined){if(row!==undefined)out.push({name,value:row?.value});}else out.push(name);
   }
   db.close();
  }
  return out;
 },{key,value});
}

async function scenario(browser,origin,mode){
 const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
 context.setDefaultTimeout(10000);context.setDefaultNavigationTimeout(15000);
 const state={signIns:0,links:0,pulls:0,denied:0,creds:[],deniedCreds:[],deniedStatuses:[],linkCredentials:[],dataPulls:0,accountCreds:[],accountStatuses:[],warnings:{},unexpected:[]};
 const reply=(route,status,body)=>route.fulfill({status,headers:{'content-type':'application/json','access-control-allow-origin':origin},body:JSON.stringify(body)});
 const abort=(route,reason)=>{state.unexpected.push(reason);return route.abort();};
 const options=(route,methods,headers)=>route.fulfill({status:204,headers:{'access-control-allow-origin':origin,'access-control-allow-methods':methods,'access-control-allow-headers':headers}});
 await context.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url()),method=req.method();
  if(url.origin===AUTH&&url.pathname==='/v1/accounts:signInWithPassword'){
   if(method==='OPTIONS')return options(route,'POST, OPTIONS','authorization, content-type');
   if(method==='POST'){state.signIns+=1;return reply(route,200,{idToken:TOKEN});}
   return abort(route,'auth-method');
  }
  if(url.origin!==origin)return abort(route,`external:${url.origin}`);
  if(!url.pathname.startsWith('/api/'))return route.continue();
  if(url.pathname==='/api/v1/push')return abort(route,`push-forbidden:${method}`);
  if(method==='OPTIONS')return options(route,'GET, POST, OPTIONS','authorization, content-type, x-protocol-version');
  if(method==='POST'&&url.pathname==='/api/v1/link'){
   if(state.links>=2)return abort(route,'extra-link');
   state.links+=1;
   const credential=state.links===1?'a':'b';
   state.linkCredentials.push(credential);
   return reply(route,200,{deviceId:'d594',deviceCode:'AA',uid:'u',credential,epoch:'e594',folioHighWater:0,protocolVersion:1});
  }
  if(method==='GET'&&url.pathname==='/api/v1/pull'){
   const auth=req.headers().authorization,denial=DENIED[mode];
   state.pulls+=1;state.creds.push(auth);
   if(!denial)return abort(route,'mode');
   if(mode==='needs'&&state.links>=2){
    if(auth!=='Device b')return abort(route,'credential');
    const raw=url.searchParams.get('cursor'),cursor=raw===null||raw===''?0:Number(raw);
    if(!Number.isInteger(cursor)||cursor<0)return abort(route,'cursor');
    state.dataPulls+=1;
    return reply(route,200,{records:cursor===0?[SEED_SETTING_RECORD]:[],epoch:'e594',nextCursor:cursor===0?SEED_SETTING_RECORD.seq:cursor,hasMore:false,folioHighWater:0});
   }
   if(auth!=='Device a')return abort(route,'credential');
   if(state.denied>=MAX_DENIED_PULLS)return abort(route,'pull-loop');
   state.denied+=1;state.deniedCreds.push(auth);state.deniedStatuses.push(denial.status);
   return reply(route,denial.status,denial.body);
  }
  if(method==='GET'&&url.pathname==='/api/v1/account'){
   const auth=req.headers().authorization,denial=DENIED[mode];
   if(mode==='needs'&&state.links>=2&&auth==='Device b'){
    state.accountCreds.push(auth);state.accountStatuses.push(200);
    return reply(route,200,{uid:'u',name:'Prueba',role:'colaboradora',permissions:[]});
   }
   if(auth==='Device a'){
    state.accountCreds.push(auth);state.accountStatuses.push(denial.status);
    return reply(route,denial.status,denial.body);
   }
   return abort(route,'account-credential');
  }
  return abort(route,`api:${method}:${url.pathname}`);
 });
 const page=await context.newPage();
 page.on('console',message=>{
  const type=message.type();
  if(type!=='warning'&&type!=='warn')return;
  const kind=classifyWarning(message.text());
  state.warnings[kind]=(state.warnings[kind]??0)+1;
 });
 return {context,page,state};
}

const V={visible:true};
const btn=(page,name)=>page.getByRole('button',{name,exact:true}).filter(V);
const field=(page,label)=>page.getByLabel(label,{exact:true}).filter(V);
const tid=(page,id)=>page.getByTestId(id).filter(V);
async function openLogin(page){
 const email=field(page,'Correo');
 if(!(await email.isVisible())){
  const start=btn(page,'Iniciar sesión');
  await start.waitFor({state:'visible'});await start.click();
 }
 await email.waitFor({state:'visible'});
 assert.ok(await field(page,'Contraseña').count()===1&&await btn(page,'Entrar').count()===1);
}
async function signIn(page){
 await openLogin(page);
 await field(page,'Correo').fill(EMAIL);await field(page,'Contraseña').fill(PASSWORD);await btn(page,'Entrar').click();
}
async function expectEntry(page,note){
 await tid(page,'welcome-heading').filter({hasText:'Tu taller'}).waitFor({state:'visible'});
 await tid(page,'welcome-note').filter({hasText:note}).waitFor({state:'visible'});
 await page.getByText(note,{exact:true}).filter(V).first().waitFor({state:'visible'});
 assert.equal(await page.getByRole('tab').filter(V).count(),0);assert.equal(await tid(page,'tab-home').count(),0);
 for(const label of ['Seguir sin cuenta','Volver al taller','Actualizar'])assert.equal(await btn(page,label).count(),0,label);
 assert.ok(!(await page.locator('body').innerText()).includes('Turno 1'));
}
async function expectSinAcceso(page){
 const screen=tid(page,'sin-access-page');
 await screen.waitFor({state:'visible'});
 assert.equal(await screen.count(),1);
 assert.equal(await screen.getAttribute('data-workshop-screen'),SIN_ACCESO.screen);
 const heading=screen.getByRole('heading',{level:1,name:SIN_ACCESO.title,exact:true}).filter(V);
 await heading.waitFor({state:'visible'});
 assert.equal(await heading.count(),1);
 assert.equal((await heading.innerText()).replace(/\s+/g,' ').trim(),SIN_ACCESO.title);
 const copy=screen.getByText(SIN_ACCESO.copy,{exact:true}).filter(V);
 await copy.waitFor({state:'visible'});
 assert.equal(await copy.count(),1);
 assert.equal((await copy.innerText()).replace(/\s+/g,' ').trim(),SIN_ACCESO.copy);
 const signOut=btn(page,SIN_ACCESO.signOut);
 assert.equal(await signOut.count(),1);
 assert.equal(await tid(page,'sin-access-signout').filter(V).count(),1);
 assert.ok(await signOut.isVisible());assert.ok(await signOut.isEnabled());
 assert.equal(await page.locator('form').filter(V).count(),0);
 assert.equal(await page.locator('input:visible, textarea:visible, select:visible').count(),0);
 assert.equal(await field(page,'Correo').count(),0);assert.equal(await field(page,'Contraseña').count(),0);
 assert.equal(await btn(page,'Entrar').count(),0);
 assert.equal(await page.getByRole('tab').filter(V).count(),0);assert.equal(await tid(page,'tab-home').count(),0);
 assert.ok(!(await page.locator('body').innerText()).includes('Turno 1'));
 return signOut;
}
async function expectBienvenida(page){
 await tid(page,'welcome-heading').filter({hasText:'Tu taller'}).waitFor({state:'visible'});
 assert.equal(await tid(page,'sin-access-page').filter(V).count(),0);
 assert.equal(await page.getByRole('tab').filter(V).count(),0);assert.equal(await tid(page,'tab-home').count(),0);
}

test('entry restrictions 117',{timeout:90000},async()=>{
 const dist=process.env.MACA_ENTRY_DIST,pw=process.env.MACA_PLAYWRIGHT_MODULE??process.env.PLAYWRIGHT_MODULE;
 assert.ok(dist,'MACA_ENTRY_DIST');assert.ok(pw,'MACA_PLAYWRIGHT_MODULE');
 const requested=(process.env.MACA_BROWSER??'edge').trim().toLowerCase()||'edge',choice=BROWSERS[requested];
 assert.ok(choice,`MACA_BROWSER: ${requested}`);
 const mod=await import(pathToFileURL(pw).href);
 const type=mod[choice[0]]??mod.default?.[choice[0]]??(choice[0]==='chromium'&&typeof mod.default?.launch==='function'?mod.default:undefined);
 assert.ok(type&&typeof type.launch==='function',`Playwright ${choice[0]}`);
 const server=await serveRouteFixture(resolve(dist)),origin=`http://127.0.0.1:${server.address().port}`;
 const captureDir=process.env.MACA_ACTIVE_DIR?resolve(process.env.MACA_ACTIVE_DIR):null;
 if(captureDir)await mkdir(captureDir,{recursive:true});
 const tag=requested.replace(/[^a-z0-9_-]+/g,'-');
 const cases=[['needs',NOTES.needs,'01-needs-password'],['device',NOTES.device,'02-device-revoked'],['account',NOTES.account,'03-account-revoked']];
 let browser;
 try{
  browser=await type.launch({...choice[1],headless:true,timeout:15000});
  const shot=async(page,name)=>{if(captureDir)await page.screenshot({path:join(captureDir,`entry-117-${tag}-${name}.png`),fullPage:true});};
  for(const [mode,note,screen] of cases){
   const {context,page,state}=await scenario(browser,origin,mode);
   const denial=DENIED[mode];
   try{
    await page.goto(`${origin}/`);await signIn(page);
    if(mode==='account'){
     const signOut=await expectSinAcceso(page);
     await shot(page,screen);
     await signOut.click();await expectBienvenida(page);
    }else{
     await expectEntry(page,note);await shot(page,screen);
    }
    await openLogin(page);
    assert.deepEqual([state.signIns,state.links],[1,1]);
    assert.ok(state.pulls>=1&&state.pulls<=MAX_DENIED_PULLS,`${mode}: denied pulls ${state.pulls}`);
    assert.equal(state.denied,state.pulls);
    assert.equal(state.dataPulls,0);
    assert.deepEqual(state.linkCredentials,['a']);
    assert.ok(state.creds.every(v=>v==='Device a'));
    assert.ok(state.deniedCreds.length===state.pulls&&state.deniedCreds.every(v=>v==='Device a'));
    assert.ok(state.deniedStatuses.length===state.pulls&&state.deniedStatuses.every(status=>status===denial.status),`${mode}: exact denial status`);
    if(mode==='needs'){
     assert.ok((await idb(page,MARKER_KEY,MARKER_VALUE)).length>0);
     await field(page,'Correo').fill(EMAIL);await field(page,'Contraseña').fill(PASSWORD);await btn(page,'Entrar').click();
     try{
      await tid(page,'tab-home').waitFor({state:'visible'});
     }catch(error){
      const diagnostic=await tabHomeDiagnostics(page,state,error,captureDir,tag);
      assert.fail(`needs: tab-home was not visible after reentry; ${diagnostic}`);
     }
     const kept=await idb(page,MARKER_KEY);
     assert.ok(kept.length>0&&kept.every(row=>row.value===MARKER_VALUE));
     const firstSuccess=state.creds.indexOf('Device b');
     assert.ok(firstSuccess>=1,`reentry must use the supplied success credential: ${state.creds.join(',')}`);
     assert.ok(firstSuccess<=MAX_DENIED_PULLS,`denied pulls before reentry: ${firstSuccess}`);
     assert.equal(state.denied,firstSuccess);
     assert.ok(state.deniedStatuses.length===firstSuccess&&state.deniedStatuses.every(status=>status===denial.status));
     assert.ok(state.deniedCreds.length===firstSuccess&&state.deniedCreds.every(v=>v==='Device a')&&state.creds.slice(0,firstSuccess).every(v=>v==='Device a'));
     assert.deepEqual(state.linkCredentials,['a','b']);
     assert.deepEqual([state.signIns,state.links],[2,2]);
     assert.ok(state.creds.slice(firstSuccess).every(v=>v==='Device b'));
     assert.ok(state.pulls>firstSuccess&&state.dataPulls>=1);
     await page.waitForTimeout(600);
     assert.deepEqual([state.signIns,state.links,state.denied],[2,2,firstSuccess]);
     assert.ok(state.pulls<=MAX_TOTAL_PULLS,`pull loop: ${state.pulls}`);
     assert.ok(state.creds.slice(firstSuccess).every(v=>v==='Device b'));
    }else{
     const pullsAtEntry=state.pulls;
     await page.waitForTimeout(300);
     assert.deepEqual([state.signIns,state.links],[1,1]);
     assert.ok(state.pulls>=pullsAtEntry&&state.pulls<=MAX_DENIED_PULLS,`${mode}: repeated denied pulls ${state.pulls}`);
     assert.equal(state.denied,state.pulls);
     assert.equal(state.dataPulls,0);
     assert.deepEqual(state.linkCredentials,['a']);
     assert.ok(state.creds.every(v=>v==='Device a'));
     assert.ok(state.deniedCreds.length===state.pulls&&state.deniedCreds.every(v=>v==='Device a'));
     assert.ok(state.deniedStatuses.length===state.pulls&&state.deniedStatuses.every(status=>status===denial.status),`${mode}: repeated denial status`);
    }
    assert.deepEqual(state.unexpected,[]);
   }finally{await context.close();}
  }
 }finally{
  await browser?.close();
  await new Promise((ok,fail)=>server.close(error=>error?fail(error):ok()));
 }
});
