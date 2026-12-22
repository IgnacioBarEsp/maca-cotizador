import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRouteFixture,serveRouteFixture} from './web-route-fixture.mjs';

test('workspace 117', {timeout:420000}, async()=>{
  const dir=await mkdtemp(join(tmpdir(),'workspace-117-'));
  let server,browser,origin,unexpected=0; const errors=[]; const cap=process.env.MACA_WORKSPACE_CAPTURE_DIR||'';
  try{
    if(cap)await mkdir(cap,{recursive:true});
    const web=await buildRouteFixture(dir,{fixture:'Workspace117Fixture',wrapper:'Workspace117Fixture'});
    server=await serveRouteFixture(web); origin='http://127.0.0.1:'+server.address().port;
    const bp=typeof web?.path==='string'?web.path:(typeof web?.url==='string'&&web.url.startsWith('/')?web.url:'/');
    const baseUrl=origin+(bp.startsWith('/')?bp:'/'+bp);
    const url=o=>baseUrl+(baseUrl.includes('?')?'&':'?')+new URLSearchParams(Object.entries(o).filter(([,v])=>v!==undefined&&v!==null).map(([k,v])=>[k,String(v)])).toString();
    const {chromium}=await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    browser=await chromium.launch({channel:'msedge',headless:true});
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:800}});
    const page=await context.newPage(); const requested=[];
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{const t=m.type(); if(t==='error'||t==='warning')errors.push('console '+t+(t==='warning'?' '+m.text().slice(0,150):''));});
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin===origin){requested.push(u.href); if(u.pathname==='/favicon.ico')return route.fulfill({status:204}); return route.continue();}
      if(u.protocol==='data:'||u.protocol==='blob:'||u.protocol==='about:')return route.continue();
      unexpected++; return route.abort();
    });

    const T=id=>page.getByTestId(id);
    const fontsOn=async(p=page)=>{await p.evaluate(async()=>{await document.fonts.ready;});};
    const settle=async(ms=140)=>{await fontsOn(); await page.waitForTimeout(ms);};
    const go=async(o,testid='home-start')=>{await page.goto(url(o),{waitUntil:'load'}); await T(testid).waitFor(); await settle();};
    const val=async id=>await T(id).evaluate(e=>('value'in e)?String(e.value):(e.dataset.value??e.getAttribute('aria-valuenow')??e.textContent??'').trim());
    const wval=async(id,exp)=>{await T(id).waitFor(); await page.waitForFunction(([id,exp])=>{const e=document.querySelector(`[data-testid="${id}"]`); if(!e)return false; const v=('value'in e)?String(e.value):(e.dataset.value??e.getAttribute('aria-valuenow')??e.textContent??'').trim(); return v===exp;},[id,String(exp)]); assert.equal(await val(id),String(exp),id);};
    const wtot=async exp=>{await T('editor-total').waitFor(); await page.waitForFunction(exp=>{const e=document.querySelector('[data-testid="editor-total"]'); if(!e)return false; const n=Number((e.textContent||'').replace(/[^0-9.]/g,'')); return Number.isFinite(n)&&Math.abs(n-Number(exp))<0.005;},String(exp));};
    const setPrice=async value=>{ if(await T('editor-price').count()===0){ await T('editor-price-edit').click(); await T('editor-price').waitFor(); } await T('editor-price').fill(value); await T('editor-price').blur(); await T('editor-total').waitFor(); };
    const wtext=async(id,frag)=>{await T(id).waitFor(); await page.waitForFunction(([id,frag])=>{const e=document.querySelector(`[data-testid="${id}"]`); return !!e&&(e.textContent||'').includes(frag);},[id,frag]);};
    const wattr=async(id,name,exp)=>{await T(id).waitFor(); await page.waitForFunction(([id,name,exp])=>{const e=document.querySelector(`[data-testid="${id}"]`); return !!e&&e.getAttribute(name)===exp;},[id,name,String(exp)]);};
    const gone=async id=>T(id).waitFor({state:'detached'});
    const ds=()=>page.evaluate(()=>({...document.body.dataset}));
    const wds=async(k,v)=>page.waitForFunction(([k,v])=>(document.body.dataset[k]??'')===v,[k,String(v)]);
    const nav=async state=>{const screen={home:'home-start',budget:'budget-body',editor:'editor-body'}[state]; await T(screen).waitFor(); assert.equal(await page.locator('[data-testid^="tab-"]').count(),4,'nav count '+state); for(const id of ['home','agenda','clients','more'])assert.equal(await T('tab-'+id).count(),1,'tab-'+id); assert.equal(await T(screen).count(),1,screen);};
    const noOpts=async()=>{await page.waitForFunction(()=>document.querySelectorAll('[data-testid^="editor-option-"]').length===0); assert.equal(await page.locator('[data-testid^="editor-option-"]').count(),0);};
    const lock=async id=>{await page.evaluate(()=>window.dispatchEvent(new Event('workspace-lock'))); await T(id).waitFor({state:'detached'}); assert.equal(await T('editor-body').isVisible(),false); assert.equal(await T('tab-home').isVisible(),false); await page.evaluate(()=>window.dispatchEvent(new Event('workspace-unlock'))); await T(id).waitFor();};
    const invoke=async(id,kb)=>{const l=T(id); if(kb){await l.focus(); await page.keyboard.press('Enter');}else await l.click();};
    const session=()=>page.evaluate(()=>Object.fromEntries(Object.entries(document.body.dataset).filter(([k])=>k==='epoch')));

    await go({}); await nav('home');
    await T('home-start').click(); await T('editor-body').waitFor(); await nav('editor');
assert.equal(await T('editor-qty-0').count(),0); await T('editor-name').fill('Ramo azul'); if(await T('editor-job').count()===0) await T('editor-job-toggle').click(); await T('editor-job').fill('Aniversario'); await T('editor-channel').click(); await T('editor-channel-0').click(); await wtext('editor-channel','WhatsApp');
    await T('editor-addLine').click(); await T('supply-dialog').waitFor();
    await T('supply-search').fill('Rosa'); await lock('supply-dialog'); await wval('supply-search','Rosa');
    await T('supply-search').fill('Rosa'); await T('supply-row-s1').click(); await gone('supply-dialog');
    await wval('editor-qty-0','1'); await wtot('5.2');
    await T('editor-addLine').click(); await T('supply-dialog').waitFor();
    await T('supply-search').fill('Rosa'); await T('supply-row-s1').click(); await gone('supply-dialog');
    await wval('editor-qty-0','2'); await wtot('10.4');
    await T('editor-plus-0').click(); await wval('editor-qty-0','3'); await wtot('15.6');
    await setPrice('20'); await wtot('20');
    await T('editor-plus-0').click(); await wval('editor-qty-0','4'); await wtot('20');
    await T('editor-compare').click(); await T('second-dialog').waitFor();
    await lock('second-dialog');
    await T('second-row-b1').click(); await gone('second-dialog');
    await wattr('editor-option-1','aria-pressed','true'); await wval('editor-qty-0','1'); await wtot('7.8');
    await T('editor-option-0').click(); await wattr('editor-option-0','aria-pressed','true'); await wval('editor-qty-0','4'); await wtot('20');
    await T('editor-removeOpt').click(); await noOpts(); await T('editor-undo').waitFor();
await T('editor-undo').click(); await T('editor-option-0').waitFor(); await wattr('editor-option-0','aria-pressed','true'); await wval('editor-qty-0','4'); await wtot('20'); await wval('editor-name','Ramo azul'); if(await T('editor-job').count()===0) await T('editor-job-toggle').click(); await wval('editor-job','Aniversario'); await wtext('editor-channel','WhatsApp');
    await page.evaluate(()=>window.dispatchEvent(new Event('workspace-clone'))); await settle();
    await wtot('20'); assert.equal(await T('editor-name').inputValue(),'Ramo azul');
    const n0=Number((await ds()).n);
    await T('editor-save').click(); await wds('last','save'); assert.equal(Number((await ds()).n),n0+1);
    await T('editor-back').click(); await wds('last','back'); assert.equal(Number((await ds()).n),n0+2);
    let d=await ds(); assert.equal(d.scope,'w0','scope w0'); assert.equal(d.parts,'2','parts 2'); await T('editor-body').waitFor(); await nav('editor');
    const s0=await session();
    await T('editor-addLine').click(); await T('supply-dialog').waitFor(); await T('supply-search').fill('Lirio');
    if(await T('workspace-reset').count())await T('workspace-reset').click(); else await page.evaluate(()=>window.dispatchEvent(new Event('workspace-reset')));
    await T('home-start').waitFor(); await wds('epoch','1'); await wds('n','0');
    assert.equal(await T('editor-body').count(),0); assert.equal(await T('supply-dialog').count(),0); assert.equal(await T('second-dialog').count(),0); assert.equal((await ds()).times,undefined,'no onSuspend for another workshop'); await nav('home');
    const s1=await session(); assert.ok(Object.keys(s1).length>0,'session/catalog present'); assert.notDeepEqual(s1,s0,'catalog session changed');
    await T('home-start').click(); await T('editor-body').waitFor(); await nav('editor');
    await T('editor-addLine').click(); await T('supply-dialog').waitFor(); await wval('supply-search','');
    await T('supply-search').fill('Rosa'); await T('supply-row-s1').click(); await gone('supply-dialog');
    await wval('editor-qty-0','1'); await wtot('5.2');
    assert.equal(await T('editor-preview').isEnabled(),true,'preview enabled on valid recipe');
    await T('editor-preview').click(); await wds('scope','w1'); await wds('parts','1'); await wds('last','preview'); await wds('n','1');
    d=await ds(); assert.equal(d.scope,'w1'); assert.equal(d.parts,'1');
    await page.evaluate(()=>window.dispatchEvent(new Event('workspace-refresh')));
    await T('home-start').waitFor(); await wds('held','1'); await wds('times','1'); await gone('editor-body');

    await go({}); await nav('home');
    await T('home-catalog-mode').click(); await T('catalog-title').waitFor(); await fontsOn();
    await T('home-flowers').click(); await T('flower-search').waitFor(); await T('flower-search').fill('Rosa');
    await T('flower-option-0').click(); await wtext('home-card-0','Aurora');
    assert.equal(await page.locator('[data-testid^="home-card-"]').count(),1);
    await T('flower-all').click(); await gone('flower-search');
    await T('home-card-0').click(); await T('editor-body').waitFor(); await nav('editor');
    await wtot('10.4'); await wval('editor-qty-0','2'); await noOpts();
    await T('editor-size-1').click(); await wval('editor-qty-0','6'); await wtot('31.2');
    await T('editor-size-0').click(); await wval('editor-qty-0','2'); await wtot('10.4'); await noOpts();
    await T('editor-qty-0').fill('0'); await T('editor-qty-0').blur(); await T('editor-undo').waitFor(); await noOpts();
    await T('editor-undo').click(); await wval('editor-qty-0','2'); await wtot('10.4'); await noOpts();
    await T('editor-qty-0').fill('3'); await T('editor-qty-0').blur(); await wval('editor-qty-0','3');
    await T('editor-addLine').click(); await T('supply-dialog').waitFor(); await T('supply-row-s2').click(); await gone('supply-dialog');
    await setPrice('40'); await wtot('40');
    await T('editor-size-1').click();
    await wval('editor-qty-0','6'); await wtot('40'); assert.equal(await page.getByText('Receta de tamaño Grande').isVisible(),true);
    await T('editor-undo').click();
    await wval('editor-qty-0','3'); await wval('editor-qty-1','1'); await wtot('40');

    await go({}); await context.setOffline(true); await nav('home');
    await T('home-budget').click(); await T('budget-body').waitFor(); await nav('budget');
    await T('budget-back').click(); await T('home-start').waitFor(); await nav('home');
    await T('home-budget').click(); await T('budget-body').waitFor();
    await T('budget-400').click(); await wtext('budget-offer-0','Aurora · Grande');
    await T('budget-offer-0').click(); await T('editor-body').waitFor(); await nav('editor');
    await wtot('31.2'); await wval('editor-qty-0','6');
    await context.setOffline(false); await go({}); await T('home-budget').click(); await T('budget-body').waitFor(); await nav('budget');
    await T('budget-start').click(); await T('editor-body').waitFor(); await nav('editor');
    assert.equal(await T('budget-body').count(),0,'blank budget opens editor'); assert.equal(await T('editor-qty-0').count(),0,'zero lines');

    const shot=async(name,w,h,theme,scale)=>{if(!cap)return; await settle(160); await page.screenshot({path:join(cap,`workspace-117-${name}-${w}x${h}-${theme}-${scale}.png`),fullPage:false,animations:'disabled'});};
    const mvs=[[320,800,1],[360,800,1],[390,844,1],[768,900,1],[1024,900,1],[1160,900,1],[800,360,1],[320,800,2],[768,900,2]];
    for(const night of [0,1])for(const [w,h,scale] of mvs){
      const theme=night?'night':'day'; await page.setViewportSize({width:w,height:h}); await go({night,scale}); await nav('home');
      const kb=night===0&&scale===1&&w===360&&h===800;
      await shot('home',w,h,theme,scale);
      await invoke('home-budget',kb); await T('budget-body').waitFor(); await nav('budget');
      await invoke('budget-400',kb); await wtext('budget-offer-0','Aurora · Grande');
      await shot('budget',w,h,theme,scale);
      await invoke('budget-offer-0',kb); await T('editor-body').waitFor(); await nav('editor');
      await shot('editor-before',w,h,theme,scale);
      await T('editor-addLine').click(); await T('supply-dialog').waitFor();
      if(!(await T('supply-row-s2').count()))await T('supply-search').fill('Lirio');
      await T('supply-row-s2').click(); await gone('supply-dialog');
      await wtot('39');
      await T('editor-compare').click(); await T('second-dialog').waitFor();
      await T('second-row-b1').click(); await gone('second-dialog');
      await wval('editor-qty-0','1'); await wattr('editor-option-1','aria-pressed','true');
      await shot('editor-after',w,h,theme,scale);
      const ov=await page.evaluate(()=>({b:document.body.scrollWidth,d:document.documentElement.scrollWidth,i:window.innerWidth}));
      assert.ok(ov.b<=ov.i+1,`body overflow ${w}x${h} ${theme} s${scale}: ${ov.b}>${ov.i}`);
      assert.ok(ov.d<=ov.i+1,`doc overflow ${w}x${h} ${theme} s${scale}: ${ov.d}>${ov.i}`);
    }

    assert.equal(unexpected,0,'nonlocal requests');
    assert.ok(requested.every(u=>new URL(u).origin===origin),'local only');
    assert.deepEqual(errors,[]);
  }finally{
    if(browser)await browser.close().catch(()=>{});
    if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
    await rm(dir,{recursive:true,force:true});
  }
});
