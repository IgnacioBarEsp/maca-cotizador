import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRouteFixture,serveRouteFixture} from './web-route-fixture.mjs';

const WIDTHS=[320,360,390,768,850,851,911,912,1024,1160],TOL=2;
const clean=s=>String(s??'').trim().replace(/\s+/g,' ');
const axRe=s=>new RegExp('^\\s*'+clean(s).split(' ').map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s*')+'\\s*$','i');
const normActs=raw=>{try{const v=typeof raw==='string'?JSON.parse(raw||'[]'):raw,arr=Array.isArray(v)?v:(Array.isArray(v?.actions)?v.actions:[]);return arr.map(x=>x&&typeof x==='object'&&!x.kind&&x.action&&typeof x.action==='object'?x.action:x);}catch{return[];}};

test('quote editor 117',{timeout:420000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'editor-117-'));
  let server,browser,origin,unexpected=0; const errors=[]; let cap=process.env.MACA_EDITOR_CAPTURE_DIR||'';
  try{
    if(cap)await mkdir(cap,{recursive:true});
    const web=await buildRouteFixture(dir,{fixture:'Editor117Fixture',wrapper:'Editor117Fixture'});
    server=await serveRouteFixture(web); origin='http://127.0.0.1:'+server.address().port;
    const bp=typeof web?.path==='string'?web.path:(typeof web?.url==='string'&&web.url.startsWith('/')?web.url:'/');
    const baseUrl=origin+(bp.startsWith('/')?bp:'/'+bp);
    const url=o=>baseUrl+(baseUrl.includes('?')?'&':'?')+new URLSearchParams(Object.entries(o).filter(([,v])=>v!==undefined&&v!==null).map(([k,v])=>[k,String(v)])).toString();
    const {chromium}=await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    browser=await chromium.launch({channel:'msedge',headless:true});
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:800}});
    const page=await context.newPage(); page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{const t=m.type(); if(t==='error'||t==='warning')errors.push('console '+t);});
    await page.route('**/*',async route=>{const u=new URL(route.request().url()); if(u.origin===origin){if(u.pathname==='/favicon.ico')return route.fulfill({status:204}); return route.continue();} if(u.protocol==='data:'||u.protocol==='blob:'||u.protocol==='about:')return route.continue(); unexpected++; return route.abort();});
    const T=id=>page.getByTestId(id);
    const fonts=()=>page.evaluate(async()=>{await document.fonts.ready;});
    const go=async(o,testid='editor-body')=>{await page.goto(url(o),{waitUntil:'load'}); await T(testid).waitFor(); await fonts(); await page.waitForTimeout(180);};
    const acts=()=>page.evaluate(()=>document.body.dataset.actions||'[]').then(normActs), cnt=async()=>(await acts()).length;
    const waitNew=async n=>{await page.waitForFunction(n=>{try{const v=JSON.parse(document.body.dataset.actions||'[]'),a=Array.isArray(v)?v:(v?.actions||[]);return a.length>n}catch{return false}},n); const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r()))); await frame(); await frame(); const a=await acts(); assert.equal(a.length,n+1); return a.at(-1);};
    const waitOffers=n=>page.waitForFunction(n=>document.querySelectorAll('[data-testid^="budget-offer-"]').length===n,n);
    const offerText=async i=>clean(await T('budget-offer-'+i).innerText());
    const ax=loc=>loc.evaluate(el=>el.getAttribute('aria-label')||el.innerText||el.textContent||'').then(clean);
    const box=id=>page.evaluate(id=>{const e=document.querySelector('[data-testid="'+id+'"]');if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};},id);
    const waitTotal=async exp=>{await T('editor-total').waitFor(); await page.waitForFunction(exp=>{const e=document.querySelector('[data-testid="editor-total"]'); if(!e)return false; const n=Number((e.textContent||'').replace(/[^0-9.]/g,'')); return Number.isFinite(n)&&Math.abs(n-Number(exp))<0.005;},String(exp));};
    const openPrice=async()=>{ if(await T('editor-price').count()===0){ await T('editor-price-edit').click(); await T('editor-price').waitFor(); } };

await go({mode:'editor'});
assert.equal(clean(await T('editor-title').innerText()),'Aurora','header takes the bouquet name');
assert.equal(await T('editor-recipe').getByText('Guardar como ramo nuevo',{exact:true}).count(),0,'new bouquet action is not on the recipe paper');
assert.equal(await T('editor-newModel').count(),0,'old recipe action is gone');
assert.equal(clean(await T('editor-total').innerText()),'$31.20');
assert.equal(await T('editor-price').count(),0,'footer shows one price before opening the pencil');
assert.equal(await T('editor-price-edit').getAttribute('aria-label'),'Escribir otro precio');
for(const id of ['editor-total','editor-price-edit','editor-save','editor-book']) assert.equal(await T('editor-footer').getByTestId(id).count(),1,id+' lives in the footer');
assert.equal((await T('editor-footer').innerText()).match(/\$31\.20/g)?.length,1,'single visible price in footer');
await T('editor-price-edit').click();
await T('editor-price').waitFor();
assert.equal(await T('editor-total').count(),0,'editing replaces the displayed price');
assert.equal(await T('editor-price').inputValue(),'31.2');
assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'editor-price');
await T('editor-price').fill('44.5');
await T('editor-price').blur();
await waitTotal('44.5');
assert.equal(await T('editor-total').count(),1);
assert.equal(await T('editor-price').count(),0);
assert.equal((await T('editor-footer').innerText()).match(/\$44\.50/g)?.length,1,'one visible price after editing');
assert.equal(await T('editor-menu').getAttribute('aria-label'),'Más opciones de cotización');
await T('editor-menu').click();
await page.waitForFunction(()=>JSON.parse(document.body.dataset.actions||'[]').some(a=>a.kind==='menu'));

await go({mode:'home'},'home-budget');
await T('home-budget').click();
await T('budget-panel').waitFor();
await waitOffers(0);
await T('budget-input').fill('25');
await page.waitForFunction(()=>{const e=document.querySelector('[data-testid="budget-offer-0"]');return !!e&&(e.textContent||'').includes('Aurora · Grande');});
await T('budget-offer-0').click();
await T('editor-body').waitFor();
await waitTotal('25');
assert.equal(await T('editor-price').count(),0,'manual price is single until edited');
await T('editor-plus-0').click();
await waitTotal('25');
await T('editor-rule-0').click();
await waitTotal('36.4');
await go({mode:'editor'});
await T('editor-size-0').click();
await T('editor-qty-0').fill('1.15');
await T('editor-qty-0').blur();
assert.match(clean(await T('editor-cost').innerText()),/\$2\.30(?!\d)/);
assert.match(clean(await T('editor-recipe').innerText()),/\$2\.30(?!\d)/);
await go({mode:'editor'});
await T('editor-save').focus();
await page.keyboard.press('Tab');
assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'editor-book');
await T('editor-channel').focus();
await page.keyboard.press('Enter');
assert.equal(await T('editor-channel').getAttribute('aria-expanded'),'true');
await page.keyboard.press('Tab');
await page.keyboard.press('Enter');
    await page.waitForFunction(()=>document.activeElement?.getAttribute('data-testid')==='editor-channel');
assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'editor-channel');
assert.equal(await T('editor-channel').getAttribute('aria-expanded'),'false');
await go({mode:'editor'});
await T('editor-qty-0').fill('0');
await T('editor-qty-0').blur();
await T('editor-undo').waitFor();
const e117Undo=await T('editor-undo').elementHandle();
assert.ok(e117Undo);
await T('editor-qty-0').fill('0');
await T('editor-qty-0').blur();
await page.waitForFunction(el=>!el.isConnected,e117Undo);
await T('editor-undo').waitFor();
assert.equal(await e117Undo.evaluate(el=>el.isConnected),false);
assert.equal(await T('editor-undo').isVisible(),true);
await T('editor-undo').focus();
await page.waitForTimeout(7250);
assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'editor-undo');
assert.equal(await T('editor-undo').isVisible(),true);
await page.keyboard.press('Enter');
const e117Qty=page.locator('[data-testid^="editor-qty-"]');
assert.equal(await e117Qty.count(),1);
assert.equal(await T('editor-qty-0').inputValue(),'2');
assert.ok((await T('editor-qty-0').evaluate(el=>{let n=el.parentElement; while(n&&!n.textContent?.includes('Lirio')) n=n.parentElement; return !!n;})));
await go({mode:'editor',two:1});
await T('editor-removeOpt').click();
assert.equal(await T('editor-option-1').isVisible(),false);
await T('editor-undo').waitFor();
const e117UndoBox=await box('editor-undo');
assert.ok(e117UndoBox&&e117UndoBox.w>=48&&e117UndoBox.h>=48);
await T('editor-undo').click();
await T('editor-option-1').waitFor();
assert.equal(await T('editor-option-1').isVisible(),true);
await go({mode:'editor'});
await T('editor-photo').click();
await T('editor-noPhoto').click();
await T('editor-undo').click();
await T('editor-noPhoto').waitFor();
assert.equal(await T('editor-noPhoto').isVisible(),true);
await T('editor-qty-0').fill('0');
await T('editor-qty-0').blur();
await T('editor-undo').waitFor();
await T('editor-undo').click();
assert.equal(await T('editor-qty-0').inputValue(),'3');
await T('editor-qty-0').fill('0');
await T('editor-qty-0').blur();
await T('editor-undo').waitFor();
await page.evaluate(()=>window.dispatchEvent(new CustomEvent('lab-session',{detail:{workshop:'Z'}})));
await T('editor-undo').waitFor({state:'detached'});
assert.equal(await T('editor-qty-0').inputValue(),'3');
await T('editor-qty-0').fill('');
await T('editor-qty-0').pressSequentially('0.5');
await T('editor-qty-0').blur();
assert.equal(await T('editor-qty-0').inputValue(),'0.5');
await T('editor-size-1').click();
await T('editor-qty-0').fill('3');
await T('editor-plus-0').click();
assert.equal(await T('editor-qty-0').inputValue(),'4');
await T('editor-size-1').click();
assert.equal(await T('editor-qty-0').inputValue(),'4');
let n117=0,ev117=null,adj117='',total117='',refs117='';
await go({mode:'home',night:'1',scale:'1'},'home-budget');
await T('home-budget').click();
await T('budget-panel').waitFor();
await waitOffers(0);
await T('budget-input').fill('400');
await waitOffers(3);
await T('budget-offer-0').waitFor();
await T('budget-offer-0').click();
await T('editor-body').waitFor();
await waitTotal('31.2');
assert.equal(await T('editor-qty-0').inputValue(),'3');
adj117=clean(await T('editor-price-panel').innerText());
assert.match(adj117,/Precio efectivo ×2\.60 · Igual a «\+160 %»/);
assert.match(adj117,/Presupuesto de \$400\. Quedan \$368\.80\./);
n117=await cnt();
await T('editor-back').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'back');
assert.equal(ev117.option,'A');
assert.equal(ev117.workshop,'W');
assert.equal(ev117.sessionKey,'lab:W');
await T('budget-panel').waitFor();
assert.equal(await T('budget-input').inputValue(),'400');
await page.setViewportSize({width:1160,height:900});
await go({mode:'home'},'home-quick-b1');
await T('home-quick-b1').click();
await T('editor-body').waitFor();
await T('editor-price-panel').waitFor();
assert.doesNotMatch(clean(await T('editor-price-panel').innerText()),/Presupuesto de/);
await page.setViewportSize({width:360,height:800});

await go({mode:'home',night:'1',scale:'1'},'home-budget');
await T('home-budget').click();
await T('budget-panel').waitFor();
await T('budget-input').fill('500');
await T('budget-offer-0').waitFor();
await T('budget-offer-0').click();
await T('editor-body').waitFor();
await T('editor-price-panel').waitFor();
assert.match(clean(await T('editor-price-panel').innerText()),/Presupuesto de \$500/);

await go({mode:'home',night:'1',scale:'1'},'home-budget');
await T('home-budget').click();
await T('budget-panel').waitFor();
await T('budget-input').fill('500');
await T('budget-start').click();
await T('editor-body').waitFor();
await T('editor-price-panel').waitFor();
assert.match(clean(await T('editor-price-panel').innerText()),/Presupuesto de \$500/);
await go({mode:'editor',night:'1',scale:'1'});
await waitTotal('31.2');
adj117=clean(await T('editor-price-panel').innerText());
assert.match(adj117,/Precio efectivo ×2\.60 · Igual a «\+160 %»/);
total117=clean(await T('editor-total').innerText());
assert.ok(total117.includes('31.2'));
n117=await cnt();
await T('editor-plus-0').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'plus');
assert.equal(ev117.option,'A');
assert.equal(ev117.workshop,'W');
assert.equal(ev117.sessionKey,'lab:W');
assert.equal(ev117.proposal,'q');
assert.equal(ev117.id,'s1');
if(ev117.value!==undefined) assert.equal(ev117.value,'4');
assert.equal(await T('editor-qty-0').inputValue(),'4');
await waitTotal('36.4');
total117=clean(await T('editor-total').innerText());
assert.ok(total117.includes('36.4'));
n117=await cnt();
await T('editor-qty-0').fill('5');
ev117=await waitNew(n117);
assert.equal(ev117.kind,'qty');
assert.equal(ev117.option,'A');
assert.equal(ev117.id,'s1');
assert.equal(ev117.value,'5');
await waitTotal('41.6');
total117=clean(await T('editor-total').innerText());
assert.ok(total117.includes('41.6'));
n117=await cnt();
await openPrice();
await T('editor-price').fill('99.5');
ev117=await waitNew(n117);
assert.ok(['price','manual'].includes(ev117.kind));
if(ev117.value!==undefined) assert.equal(ev117.value,'99.5');
await T('editor-price').blur();
await waitTotal('99.5');
n117=await cnt();
await T('editor-minus-0').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'minus');
assert.equal(ev117.option,'A');
assert.equal(ev117.id,'s1');
assert.equal(await T('editor-qty-0').inputValue(),'4');
await waitTotal('99.5');
n117=await cnt();
await T('editor-auto').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'auto');
await waitTotal('36.4');
adj117=clean(await T('editor-price-panel').innerText());
assert.match(adj117,/\+160 %/);

await go({mode:'editor',night:'1',scale:'2'});
refs117=clean(await T('editor-refs').innerText());
assert.ok(refs117.includes('+160'));
assert.ok(refs117.includes('+80'));
assert.ok(refs117.includes('+75'));
n117=await cnt();
await T('editor-rule-1').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'rule');
assert.equal(ev117.option,'A');
await waitTotal('21.6');
adj117=clean(await T('editor-price-panel').innerText());
assert.match(adj117,/\+80 %/);
n117=await cnt();
await T('editor-rule-2').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'rule');
await waitTotal('21');
n117=await cnt();
await T('editor-rule-0').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'rule');
await waitTotal('31.2');

await go({mode:'editor',night:'1',scale:'1'});
n117=await cnt();
await T('editor-size-0').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'size');
assert.equal(ev117.option,'A');
assert.equal(await T('editor-qty-0').inputValue(),'2');
await waitTotal('10.4');

await go({mode:'editor',night:'1',scale:'1'});
for(const [id,kind] of [['editor-save','save'],['editor-preview','preview'],['editor-book','book']]){
  n117=await cnt();
  await T(id).press('Enter');
  ev117=await waitNew(n117);
  assert.equal(ev117.kind,kind);
  assert.equal(ev117.option,'A');
  assert.equal(ev117.workshop,'W');
  assert.equal(ev117.sessionKey,'lab:W');
}

await go({mode:'editor',night:'1',scale:'1'});
n117=await cnt();
await T('editor-description').fill('Nota A');
ev117=await waitNew(n117);
assert.equal(ev117.kind,'description');
assert.equal(ev117.option,'A');
if(ev117.value!==undefined) assert.equal(ev117.value,'Nota A');
n117=await cnt();
await T('editor-compare').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'compare');
assert.equal(ev117.option,'A');
await T('editor-option-1').waitFor();
assert.match(clean(await T('editor-price-panel').innerText()),/Brisa/);
n117=await cnt();
await T('editor-plus-0').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'plus');
assert.equal(ev117.option,'B');
assert.equal(ev117.workshop,'W');
assert.equal(ev117.sessionKey,'lab:W');
n117=await cnt();
await T('editor-description').fill('Nota B');
ev117=await waitNew(n117);
assert.equal(ev117.kind,'description');
assert.equal(ev117.option,'B');
if(ev117.value!==undefined) assert.equal(ev117.value,'Nota B');
n117=await cnt();
await T('editor-option-0').click();
ev117=await waitNew(n117);
assert.ok(['option','switch'].includes(ev117.kind));
assert.equal(await T('editor-description').inputValue(),'Nota A');
assert.match(clean(await T('editor-price-panel').innerText()),/Aurora/);
n117=await cnt();
await T('editor-option-1').click();
ev117=await waitNew(n117);
assert.ok(['option','switch'].includes(ev117.kind));
assert.equal(await T('editor-description').inputValue(),'Nota B');
n117=await cnt();
await T('editor-removeOpt').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'removeOpt');
await page.waitForFunction(()=>!document.querySelector('[data-testid="editor-option-1"]'));
assert.equal(await T('editor-description').inputValue(),'Nota A');

await go({mode:'editor',night:'1',scale:'2',two:'1'});
assert.match(clean(await T('editor-price-panel').innerText()),/Brisa/);
assert.equal(await T('editor-qty-0').inputValue(),'1');
n117=await cnt();
await T('editor-plus-0').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'plus');
assert.equal(ev117.option,'B');

await go({mode:'editor',night:'1',scale:'1'});
n117=await cnt();
await openPrice();
await T('editor-price').fill('55.5');
ev117=await waitNew(n117);
assert.ok(['price','manual'].includes(ev117.kind));
await T('editor-price').blur();
n117=await cnt();
await T('editor-description').fill('stale');
ev117=await waitNew(n117);
assert.equal(ev117.kind,'description');
await page.evaluate(()=>document.dispatchEvent(new CustomEvent('lab-session',{detail:{workshop:'Z',sessionKey:'lab:Z',proposal:'q',value:'Z'},bubbles:true})));
await waitTotal('31.2');
assert.equal(await T('editor-description').inputValue(),'');
assert.equal((await acts()).filter(e=>e.workshop==='W').length,0);
assert.match(clean(await T('editor-price-panel').innerText()),/\+160 %/);
n117=await cnt();
await T('editor-plus-0').click();
ev117=await waitNew(n117);
assert.equal(ev117.kind,'plus');
assert.equal(ev117.option,'A');
assert.equal(ev117.workshop,'Z');
assert.equal(ev117.sessionKey,'lab:Z');
assert.equal(ev117.proposal,'q');

await go({mode:'editor',empty:'1',night:'1',scale:'1'});
await T('editor-body').waitFor();
assert.equal(await cnt(),0);
assert.equal(await T('editor-qty-0').count(),0);
assert.equal(clean(await T('editor-total').innerText()),'Revisar precio');
assert.equal(await T('editor-price').count(),0);
assert.equal(clean(await T('editor-title').innerText()),'Ramo a medida','custom header falls back to Ramo a medida');
assert.ok(!/NaN|Infinity/.test(clean(await T('editor-body').innerText())));
if(await T('editor-job').count()===0) await T('editor-job-toggle').click();
await T('editor-job').fill('Aniversario');
await page.waitForFunction(()=>document.querySelector('[data-testid="editor-title"]')?.textContent?.trim()==='Aniversario');
await T('editor-name').fill('Ramo azul');
await page.waitForFunction(()=>document.querySelector('[data-testid="editor-title"]')?.textContent?.trim()==='Ramo azul');
for(const width of [360,390])for(const night of [0,1]){
  await page.setViewportSize({width,height:width===390?844:800});
  await go({mode:'editor',empty:'1',night,scale:'2'});
  const splitAudit=await page.evaluate(()=>{
    const targets=['editor-title','editor-price-name','editor-card-name'].map((id,index)=>{
      const matches=[...document.querySelectorAll(`[data-testid="${id}"]`)];
      if(matches.length!==1)return {id,count:matches.length,heading:false,lines:[],words:[]};
      const el=matches[0];
      const own=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
      const text=own?own.textContent:el.textContent;
      const node=own??el.firstChild;
      const lines=[]; let curTop=null; let cur='';
      if(node&&node.nodeType===3){
        for(let i=0;i<text.length;i++){
          const range=document.createRange(); range.setStart(node,i); range.setEnd(node,i+1);
          const rect=range.getBoundingClientRect(); if(rect.width===0&&rect.height===0)continue;
          const top=Math.round(rect.top);
          if(curTop===null||Math.abs(top-curTop)<=2){cur+=text[i]; if(curTop===null)curTop=top;}
          else{lines.push(cur);cur=text[i];curTop=top;}
        }
      }
      if(cur)lines.push(cur);
      return {
        id,
        count:1,
        heading:el.getAttribute('role')==='heading'||/^h[1-6]$/i.test(el.tagName),
        lines,
        words:lines.join(' ').trim().split(/\s+/),
      };
    });
    const actions=['editor-total','editor-price-edit','editor-save','editor-book'].map(id=>[id,document.querySelectorAll(`[data-testid="${id}"]`).length]);
    const textOf=el=>String(el.textContent??'').replace(/\s+/g,' ').trim();
    const headingTitles=[...document.querySelectorAll('[role="heading"]')]
      .filter(el=>textOf(el)==='Ramo a medida')
      .map(el=>el.getAttribute('data-testid'));
    return {
      targets,
      actions,
      headingTitles,
      oldRecipeAction:document.querySelectorAll('[data-testid="editor-newModel"]').length,
      scrollW:document.documentElement.scrollWidth,
      innerW:innerWidth,
    };
  });
  assert.deepEqual(splitAudit.targets.map(t=>[t.id,t.count]),[['editor-title',1],['editor-price-name',1],['editor-card-name',1]],`${width} ${night} one header, one price title and one card title`);
  for(const hit of splitAudit.targets){
    if(hit.id!=='editor-card-name')assert.equal(hit.heading,true,`${width} ${night} ${hit.id} is a heading`);
    assert.deepEqual(hit.words,['Ramo','a','medida'],`${width} ${night} ${hit.id} keeps «medida» whole`);
    assert.ok(hit.lines.length<=2,`${width} ${night} ${hit.id} reflows by words only`);
  }
  assert.deepEqual(splitAudit.headingTitles,['editor-title','editor-price-name'],`${width} ${night} semantic headings carry the two titles once each`);
  assert.deepEqual(splitAudit.actions,[['editor-total',1],['editor-price-edit',1],['editor-save',1],['editor-book',1]],`${width} ${night} unique footer actions and price`);
  assert.equal(splitAudit.oldRecipeAction,0,`${width} ${night} saved bouquet is not on the recipe`);
  assert.ok(splitAudit.scrollW<=splitAudit.innerW+1,`${width} ${night} 200% no horizontal overflow`);
}
    const E117_TOL=2;
    const fsp=await import('node:fs/promises');
    const e117Ids=['editor-title','editor-price-panel','editor-cost','editor-refs','editor-price','editor-recipe','editor-qty-0','editor-total','editor-photo','editor-description','editor-footer'];
    const e117Frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const e117Top=async()=>{
      await page.evaluate(()=>{
        const s=document.querySelector('[data-testid="editor-scroll"]');
        if(s){s.scrollTop=0;s.scrollLeft=0;}
        window.scrollTo(0,0);
      });
      await e117Frames();
    };
    const e117Rects=()=>page.evaluate(ids=>{
      const v=n=>Math.round(n*100)/100;
      const rr=id=>{
        const e=document.querySelector('[data-testid="'+id+'"]');
        if(!e)return null;
        const b=e.getBoundingClientRect();
        return{x:v(b.x),y:v(b.y),w:v(b.width),h:v(b.height),right:v(b.right),bottom:v(b.bottom)};
      };
      const out={};
      for(const id of ids)out[id]=rr(id);
      return out;
    },e117Ids);
    const e117Audit=()=>page.evaluate(()=>{
      const root=document.querySelector('[data-testid="editor-body"]');
      if(!root)return {badOverflow:['no-root'],small:[],clipped:[],overlap:true,missing:true};
      const rootR=root.getBoundingClientRect();
      const vw=window.innerWidth;
      const vis=e=>{
        const s=getComputedStyle(e),r=e.getBoundingClientRect();
        return s.display!=='none'&&s.visibility!=='hidden'&&r.width>0&&r.height>0;
      };
      const footer=document.querySelector('[data-testid="editor-footer"]');
      const footerR=footer?footer.getBoundingClientRect():null;
      const ctrls=[...new Set([...root.querySelectorAll('button,input,textarea,select,a,[role="button"]'),...(footer?[...footer.querySelectorAll('button,input,textarea,select,a,[role="button"]')]:[])])].filter(vis);
      const badOverflow=[],small=[],clipped=[];
      if(footerR&&(footerR.left<-1||footerR.right>vw+1))badOverflow.push('editor-footer');
      for(const e of ctrls){
        const r=e.getBoundingClientRect();
        const inFooter=footer&&footer.contains(e);
        if(inFooter?(r.left<-1||r.right>vw+1):(r.left<Math.max(-1,rootR.left-1)||r.right>Math.min(vw,rootR.right)+1))badOverflow.push(e.dataset.testid||e.tagName);
        if(e.matches('button,input,textarea,select,[role="button"]')){
          if(r.width<48||r.height<48)small.push({id:e.dataset.testid||e.tagName,w:Math.round(r.width),h:Math.round(r.height)});
        }
      }
      for(const scope of [root,footer].filter(Boolean))for(const e of scope.querySelectorAll('*')){
        if(!vis(e))continue;
        const hasText=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
        if(!hasText)continue;
        const s=getComputedStyle(e);
        if((s.overflowX==='hidden'||s.overflowX==='clip'||s.whiteSpace==='nowrap')&&e.scrollWidth>e.clientWidth+1)clipped.push(e.dataset.testid||e.tagName);
        if((s.overflowY==='hidden'||s.overflowY==='clip')&&e.scrollHeight>e.clientHeight+1)clipped.push((e.dataset.testid||e.tagName)+':y');
      }
      const rr=id=>{
        const e=document.querySelector('[data-testid="'+id+'"]');
        return e?e.getBoundingClientRect():null;
      };
      const q=rr('editor-qty-0'),p=rr('editor-plus-0'),m=rr('editor-minus-0');
      const overlap=(a,b)=>{
        if(!a||!b)return false;
        return a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
      };
      return {badOverflow,small,clipped,overlap:overlap(q,p)||overlap(q,m),missing:!q||!p||!m};
    });
    const e117Reach=async base=>{
      for(const id of ['editor-compare','editor-removeOpt','editor-footer','editor-preview','editor-save','editor-book','editor-price-edit']){
        const loc=T(id);
        if(await loc.count()===0)continue;
        await loc.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest'}));
        await e117Frames();
        const ok=await loc.evaluate((el,tol)=>{
          const r=el.getBoundingClientRect();
          return r.width>0&&r.height>0&&r.left>=-tol&&r.right<=innerWidth+tol&&r.top>=-tol&&r.bottom<=innerHeight+tol;
        },E117_TOL);
        assert.equal(ok,true,`${base} reach ${id}`);
      }
    };
    const e117Measure=async(o,state)=>{
      await e117Top();
      const base=`editor117_${o.width}x${o.height}_n${o.night}_s${o.scale}_${state}`;
      if(cap) await page.screenshot({path:join(cap,base+'.png')});
      if(cap) await fsp.writeFile(join(cap,base+'.json'),JSON.stringify(await e117Rects(),null,2));
      const a=await e117Audit();
      assert.deepEqual(a.badOverflow,[],`${base} horizontal overflow`);
      assert.deepEqual(a.clipped,[],`${base} clipped text`);
      assert.deepEqual(a.small,[],`${base} min button`);
      assert.equal(a.overlap,false,`${base} stepper overlap`);
      assert.equal(a.missing,false,`${base} missing stepper`);
      if(state==='initial'&&o.width===360&&o.height===800&&o.scale===1){
        const recipe=await box('editor-recipe-board'),price=await box('editor-price-board'),card=await box('editor-card-board'),footer=await box('editor-footer');
        assert.ok(recipe&&price&&card&&footer,`${base} boards and receipt`);
        assert.ok(recipe.y<price.y&&price.y<card.y,`${base} mobile boards stack recipe, gain, card`);
        const panel=await box('editor-price-panel'),refs=await box('editor-refs');
        assert.ok(panel&&refs,`${base} price panel and margin tags`);
        assert.ok(panel.y>=price.y-E117_TOL&&panel.y+panel.h<=price.y+price.h+E117_TOL,`${base} price panel inside green tablita`);
        assert.ok(refs.y>=panel.y-E117_TOL&&refs.y+refs.h<=panel.y+panel.h+E117_TOL,`${base} margin tags inside gain tablita`);
        assert.ok(footer.y>=0&&footer.y+footer.h<=o.height+E117_TOL,`${base} receipt reachable at phone bottom`);
        const footerInner=await T('editor-footer').innerText();
        assert.equal((footerInner.match(/\$31\.20/g)||[]).length,1,`${base} single visible price`);
        assert.equal(await T('editor-price').count(),0,`${base} no price input until pencil`);
        for(const id of ['editor-total','editor-price-edit','editor-save','editor-book']) assert.equal(await T('editor-footer').getByTestId(id).count(),1,`${base} ${id} in footer`);
      }
    assert.equal((await T('editor-compare').count()) + (await T('editor-removeOpt').count()), 1);
    for (const id of ['editor-footer', 'editor-preview', 'editor-book', 'editor-save', 'editor-total', 'editor-price-edit']) {
      assert.equal(await T(id).count(), 1);
    }
    await e117Reach(base);
      await page.evaluate(()=>{
        const s=document.querySelector('[data-testid="editor-scroll"]');
        if(s)s.scrollTop=s.scrollHeight;
        window.scrollTo(0,document.documentElement.scrollHeight);
      });
      await e117Frames();
      if(cap) await page.screenshot({path:join(cap,base+'-bottom.png')});
      if(cap) await fsp.writeFile(join(cap,base+'-bottom.json'),JSON.stringify(await e117Rects(),null,2));
      await e117Top();
    };
    const combos=[];
    for(const width of WIDTHS)for(const night of [0,1])combos.push({width,height:width===390?844:width>=768?900:800,night,scale:1});
    for(const width of [320,360,390,1024])for(const night of [0,1])combos.push({width,height:width===390?844:width>=768?900:800,night,scale:2});
    for(const o of combos){
      await page.setViewportSize({width:o.width,height:o.height});
      for(const state of ['initial','stepped','two']){
        await go({night:o.night,scale:o.scale,two:state==='two'?1:0,empty:0,direct:1,history:0});
        if(state==='stepped'){
          await T('editor-plus-0').click();
          await e117Top();
        }
        await e117Measure(o,state);
      }
    }
    assert.equal(unexpected,0,'external requests');
    assert.deepEqual(errors,[]);
  }finally{
    if(browser)await browser.close().catch(()=>{});
    if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
    await rm(dir,{recursive:true,force:true});
  }
});
