import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRouteFixture,serveRouteFixture} from './web-route-fixture.mjs';

test('supply picker 117',{timeout:420000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'supply-117-'));
  let server,browser,origin,unexpected=0; const errors=[]; let cap=process.env.MACA_SUPPLY_CAPTURE_DIR||'';
  try{
    if(cap)await mkdir(cap,{recursive:true});
    const web=await buildRouteFixture(dir,{fixture:'Supply117Fixture',wrapper:'Supply117Fixture'});
    server=await serveRouteFixture(web); origin='http://127.0.0.1:'+server.address().port;
    const bp=typeof web?.path==='string'?web.path:(typeof web?.url==='string'&&web.url.startsWith('/')?web.url:'/');
    const baseUrl=origin+(bp.startsWith('/')?bp:'/'+bp);
    const url=o=>baseUrl+(baseUrl.includes('?')?'&':'?')+new URLSearchParams(Object.entries(o).filter(([,v])=>v!==undefined&&v!==null).map(([k,v])=>[k,String(v)])).toString();
    const {chromium}=await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    browser=await chromium.launch({channel:'msedge',headless:true});
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:800}});
    const page=await context.newPage(); page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(String(e)));
page.on('console',m=>{const t=m.type(); if(t==='error'||t==='warning')errors.push('console '+t+(t==='warning'?' '+m.text().slice(0,150):''));});
    await page.route('**/*',async route=>{const u=new URL(route.request().url()); if(u.origin===origin){if(u.pathname==='/favicon.ico')return route.fulfill({status:204}); return route.continue();} if(u.protocol==='data:'||u.protocol==='blob:'||u.protocol==='about:')return route.continue(); unexpected++; return route.abort();});

    const T=id=>page.getByTestId(id);
    const fonts=()=>page.evaluate(async()=>{await document.fonts.ready;});
    const go=async(o,testid='editor-body')=>{await page.goto(url(o),{waitUntil:'load'}); await T(testid).waitFor(); await fonts(); await page.waitForTimeout(180);};
    const closed=async()=>{await T('supply-dialog').waitFor({state:'detached'}); assert.equal(await T('supply-dialog').count(),0);};
const open=async()=>{await T('editor-addLine').click(); await T('supply-dialog').waitFor({state:'visible'}); await T('supply-search').waitFor({state:'visible'}); await fonts(); await page.waitForTimeout(120);};
    const counters=()=>page.evaluate(()=>({picked:document.body.dataset.picked,created:document.body.dataset.created}));
    const expectCounters=async(p,c)=>{
      await page.waitForFunction(([p,c])=>{const b=document.body.dataset; return b.picked===String(p)&&b.created===String(c);},[p,c]);
      const v=await counters(); assert.equal(v.picked,String(p)); assert.equal(v.created,String(c));
    };
    const storage=()=>page.evaluate(()=>({local:localStorage.length,session:sessionStorage.length}));
    const visibleRows=()=>page.evaluate(()=>[...document.querySelectorAll('[data-testid^="supply-row-"]')].filter(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';}).map(e=>e.getAttribute('data-testid').slice('supply-row-'.length)).sort());
    const waitRows=async ids=>{
      const want=[...ids].sort();
      await page.waitForFunction(w=>{
        const got=[...document.querySelectorAll('[data-testid^="supply-row-"]')].filter(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';}).map(e=>e.getAttribute('data-testid').slice('supply-row-'.length)).sort();
        return JSON.stringify(got)===JSON.stringify(w);
      },want);
      assert.deepEqual(await visibleRows(),want);
    };
    const rectOf=async id=>{const l=T(id); await l.waitFor({state:'visible'}); return l.evaluate(el=>{const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height};});};
const roundNum=v=>typeof v==='number'&&Number.isFinite(v)?Math.round(v*100)/100:v; const roundRect=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([kk,vv])=>[kk,roundNum(vv)])):roundNum(v)]));
    const capture=async(state,c,rects)=>{
      const name=`picker-${state}-${c.w}x${c.h}-${c.night?'night':'day'}-${c.scale}`;
      await page.screenshot({path:join(cap,name+'.png')});
      await writeFile(join(cap,name+'.json'),JSON.stringify(roundRect(rects),null,2));
    };
    const waitValue=async(id,v)=>{
      await T(id).waitFor({state:'visible'});
      await page.waitForFunction(([id,v])=>{const el=document.querySelector(`[data-testid="${id}"]`); return !!el&&String(el.value)===v;},[id,v]);
      assert.equal(await T(id).inputValue(),v);
    };
    const waitTotal=async v=>{
      await T('editor-total').waitFor({state:'visible'});
      await page.waitForFunction(v=>{const e=document.querySelector('[data-testid="editor-total"]'); if(!e)return false; const n=Number((e.textContent||'').replace(/[^0-9.]/g,'')); return Number.isFinite(n)&&Math.abs(n-Number(v))<0.005;},String(v));
    };
    const activeInfo=()=>page.evaluate(()=>{
      const d=document.querySelector('[data-testid="supply-dialog"]');
      const a=document.activeElement;
      const t=a&&a.closest?a.closest('[data-testid]'):null;
      return {inside:!!(d&&a&&d.contains(a)),id:t?t.getAttribute('data-testid'):null};
    });
    const assertTrap=async(expectIds,tabs=14)=>{
      const seen=new Set();
      let a=await activeInfo(); if(a.inside&&a.id)seen.add(a.id);
      for(let i=0;i<tabs;i++){
        await page.keyboard.press('Tab');
        a=await activeInfo();
        assert.ok(a.inside,`keyboard focus escaped supply-dialog after Tab ${i+1}`);
        if(a.id)seen.add(a.id);
      }
      for(const id of expectIds)assert.ok(seen.has(id),`keyboard could not reach ${id}; reached ${[...seen].join(',')}`);
    };
    const near=(a,b,t=1.5)=>Math.abs(a-b)<=t;
    const assertDialogLayout=(d,w,h)=>{
      if(w<=670){
        assert.ok(near(d.x,0),`dialog x ${d.x} expected full width at ${w}`);
        assert.ok(near(d.width,w),`dialog width ${d.width} expected ${w} at ${w}`);
        assert.ok(near(d.y+d.height,h),`dialog bottom ${d.y+d.height} expected ${h} at ${w}`);
      }else{
        assert.ok(near(d.width,530),`dialog width ${d.width} expected 530 at ${w}`);
        assert.ok(near(d.x+d.width/2,w/2),`dialog horizontal center ${d.x+d.width/2} expected ${w/2} at ${w}`);
        assert.ok(near(d.y+d.height/2,h/2),`dialog vertical center ${d.y+d.height/2} expected ${h/2} at ${w}`);
      }
      assert.ok(d.x>=-1.5&&d.y>=-1.5&&d.x+d.width<=w+1.5&&d.y+d.height<=h+1.5,`dialog out of viewport ${JSON.stringify(d)} at ${w}x${h}`);
    };
    const assertNoOverflow=async w=>{
      const o=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,win:window.innerWidth}));
      assert.ok(o.doc<=o.win+1,`document horizontal overflow ${o.doc}>${o.win} at ${w}`);
      assert.ok(o.body<=o.win+1,`body horizontal overflow ${o.body}>${o.win} at ${w}`);
      const d=await T('supply-dialog').evaluate(el=>({sw:el.scrollWidth,cw:el.clientWidth}));
      assert.ok(d.sw<=d.cw+2,`dialog horizontal overflow ${d.sw}>${d.cw} at ${w}`);
    };
    const minTargets=async ids=>{for(const id of ids){const r=await rectOf(id); assert.ok(r.width>=48&&r.height>=48,`${id} target ${r.width}x${r.height} < 48px`);}};
    const scrollMetrics=()=>T('supply-dialog').evaluate(dialog=>{
      const els=[dialog,...dialog.querySelectorAll('*')];
      const el=els.filter(e=>{const s=getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY)&&e.scrollHeight>e.clientHeight+2;}).sort((a,b)=>(b.scrollHeight-b.clientHeight)-(a.scrollHeight-a.clientHeight))[0];
      return el?{top:el.scrollTop,sh:el.scrollHeight,ch:el.clientHeight}:null;
    });

    await go({});
    await open();
    await T('supply-search').fill('Rosa');
    assert.equal(await T('supply-search').inputValue(),'Rosa');
    const journeyUrl=page.url();
    await page.evaluate(()=>window.dispatchEvent(new Event('supply-lock')));
    await T('supply-dialog').waitFor({state:'hidden'});
    assert.equal(await T('supply-dialog').isVisible(),false);
    assert.equal(await T('supply-search').count(),0);
    await page.keyboard.press('Escape');
    assert.equal(await T('supply-dialog').isVisible(),false);
    assert.equal(await T('supply-search').count(),0);
    await page.evaluate(()=>window.dispatchEvent(new Event('supply-unlock')));
    await T('supply-dialog').waitFor({state:'visible'});
    assert.equal(await T('supply-dialog').isVisible(),true);
    await page.waitForFunction(()=>{
      const a=document.activeElement;
      return !!a && (a.id==='supply-close' || a.getAttribute('data-testid')==='supply-close');
    });
    {
      const noOutline=await T('supply-search').evaluate(el=>{
        const s=getComputedStyle(el.parentElement);
        return s.outlineStyle==='none' || parseFloat(s.outlineWidth)===0;
      });
      assert.equal(noOutline,true);
      assert.equal(await T('supply-search').inputValue(),'Rosa');
    }
    {
      const a=await activeInfo(); assert.equal(a.inside,true); assert.equal(a.id,'supply-close');
    }
    assert.equal(await T('supply-search').inputValue(),'Rosa');
    await T('supply-close').click(); await closed(); await expectCounters(0,0);
    assert.equal(await T('editor-qty-0').count(),0);
    assert.equal(page.url(),journeyUrl);

    await go({});
assert.equal((await T('editor-addLine').getAttribute('aria-label'))?.trim(),'Añadir flores e insumos');
    assert.equal(await T('supply-dialog').count(),0);
    await expectCounters(0,0);
    assert.deepEqual(await storage(),{local:0,session:0});
    const home=page.url();

    await open();
    await waitRows(['s1','s2']);
    const dialogText=await T('supply-dialog').innerText();
    assert.ok(dialogText.includes('Flores e insumos'));
assert.equal((await T('supply-close').getAttribute('aria-label'))?.trim(),'Cerrar');
    assert.equal(await T('supply-search').getAttribute('placeholder'),'Buscar…');
    assert.ok((await T('supply-search').getAttribute('aria-label'))==='Buscar'||dialogText.includes('Buscar'),'search label Buscar');
    assert.equal((await T('supply-create').innerText()).trim(),'Nueva flor o insumo');
    assert.ok((await T('supply-row-s1').innerText()).includes('Rosa roja'));
    assert.ok((await T('supply-row-s2').innerText()).includes('Lirio'));
    await T('supply-close').click();
await closed(); assert.equal(await T('editor-addLine').evaluate(el=>el===document.activeElement),true);
    assert.equal(page.url(),home);

    await open();
    await assertTrap(['supply-close','supply-search','supply-create','supply-row-s1','supply-row-s2']);
    await T('supply-close').click();
    await closed();

    await open();
    await T('supply-search').fill('Rosa');
    const searchBox = await T('supply-search').boundingBox();
    assert.ok(searchBox, 'supply-search bounding box');
    await page.mouse.click(searchBox.x + searchBox.width - 8, searchBox.y + searchBox.height / 2);
    assert.equal(await T('supply-search').inputValue(), '');
    assert.equal(await T('supply-row-s1').isVisible(), true);
    assert.equal(await T('supply-row-s2').isVisible(), true);
    assert.equal(await T('supply-search').evaluate((el) => el === document.activeElement), true);
    await page.keyboard.type('search');
    await T('supply-search').fill('');
    await page.keyboard.press('Escape');
    await closed();

    await open();
    await T('supply-search').fill('  RÓSA ');
    await waitRows(['s1']);
    await T('supply-search').fill('zzz');
    await T('supply-empty').waitFor({state:'visible'});
    await waitRows([]);
assert.equal((await T('supply-empty').innerText()).replace(/\s+/g,' ').trim(),'No se encontró. Añadir insumo');
    await T('supply-create-empty').waitFor({state:'visible'});
    assert.equal((await T('supply-create-empty').innerText()).trim(),'Añadir insumo');
    await T('supply-create-empty').click();
    await closed();
    await expectCounters(0,1);
    assert.equal(page.url(),home);

    await go({});
    await expectCounters(0,0);
    const addUrl=page.url();
    assert.equal(await T('editor-qty-0').count(),0);
    await open(); await T('supply-row-s1').click(); await closed(); await expectCounters(1,0);
    await waitValue('editor-qty-0','1'); await waitTotal('5.2');
    await open(); await T('supply-row-s1').click(); await closed(); await expectCounters(2,0);
    await waitValue('editor-qty-0','2'); await waitTotal('10.4');
    assert.equal(page.url(),addUrl);

    await go({});
    await expectCounters(0,0);
    const resetUrl=page.url();
    await open(); await T('supply-row-s1').click(); await closed(); await expectCounters(1,0);
    await waitValue('editor-qty-0','1');
    await open(); await T('supply-search').fill('Rosa');
    await page.evaluate(()=>window.dispatchEvent(new Event('supply-reset')));
    await closed(); await expectCounters(0,0);
    assert.equal(await T('editor-qty-0').count(),0);
assert.equal(await T('editor-price').count(),0); assert.equal((await T('editor-total').innerText()).trim(),'Revisar precio'); assert.equal(await T('editor-price-edit').count(),1);
    await page.waitForTimeout(160);
    assert.equal(await T('supply-dialog').count(),0);
    assert.equal(await T('editor-qty-0').count(),0);
    assert.equal(page.url(),resetUrl);
    await open();
    assert.equal(await T('supply-search').inputValue(),'');
    await waitRows(['s1','s2']);
    await T('supply-close').click(); await closed(); await expectCounters(0,0);
    assert.deepEqual(await storage(),{local:0,session:0});

    await go({});
    await open();
    {
      const a=await activeInfo(); assert.equal(a.inside,true); assert.equal(a.id,'supply-close');
      assert.equal(await page.getByRole('dialog',{name:'Flores e insumos'}).count(),1);
      await page.keyboard.press('Shift+Tab');
      assert.equal((await activeInfo()).inside,true);
    }

    await go({});
    await open();
    for(let i=0;i<20;i++){ if((await activeInfo()).id==='supply-create') break; await page.keyboard.press('Tab'); }
    assert.equal((await activeInfo()).id,'supply-create');
    await page.keyboard.press('Enter');
    await closed();
    await expectCounters(0,1);

    await go({});
    await open();
    await T('supply-row-s1').click();
    await closed();
    await expectCounters(1,0);
    await T('editor-qty-0').fill('9999');
    await T('editor-qty-0').blur();
    await waitValue('editor-qty-0','9999');
    await open();
    await T('supply-search').fill('Rosa');
    await T('supply-row-s1').click();
    const rejected=T('supply-rejected');
    await rejected.waitFor({state:'visible'});
    assert.equal((await rejected.innerText()).trim(),'Escribe una cantidad menor que 10,000.');
    assert.equal(await T('supply-search').inputValue(),'Rosa');
    await expectCounters(1,0);
    await T('supply-close').click();
    await closed();
    await waitValue('editor-qty-0','9999');
    const widths=[320,360,390,768,850,851,911,912,1024,1160];
    const heightFor=w=>w===390?844:w>=768?900:800;
    const cases=[];
    for(const w of widths)for(const night of [false,true])cases.push({w,h:heightFor(w),night,scale:1});
    for(const w of [320,360,768])for(const night of [false,true])cases.push({w,h:heightFor(w),night,scale:2});
    for(const c of cases){
      await page.setViewportSize({width:c.w,height:c.h});
      await go({night:c.night?1:undefined,scale:c.scale});
      await expectCounters(0,0);
      await open();
      await waitRows(['s1','s2']);
      const rects={
        'supply-dialog':await rectOf('supply-dialog'),
        'supply-search':await rectOf('supply-search'),
        'supply-create':await rectOf('supply-create'),
        'supply-row-s1':await rectOf('supply-row-s1'),
        'supply-row-s2':await rectOf('supply-row-s2')
      };
      assertDialogLayout(rects['supply-dialog'],c.w,c.h);
      await assertNoOverflow(c.w);
      await minTargets(['supply-close','supply-create','supply-row-s1','supply-row-s2']);
      if(cap)await capture('initial',c,rects);
      await assertTrap(['supply-close','supply-search','supply-create','supply-row-s1','supply-row-s2']);
      await T('supply-search').fill('zzz');
      await T('supply-empty').waitFor({state:'visible'});
      await waitRows([]);
      assert.equal((await activeInfo()).id,'supply-search');
      const er={
        'supply-dialog':await rectOf('supply-dialog'),
        'supply-search':await rectOf('supply-search'),
        'supply-create':await rectOf('supply-create'),
        'supply-empty':await rectOf('supply-empty'),
        'supply-create-empty':await rectOf('supply-create-empty')
      };
      assertDialogLayout(er['supply-dialog'],c.w,c.h);
      await assertNoOverflow(c.w);
      await minTargets(['supply-close','supply-create','supply-create-empty']);
      if(cap)await capture('empty',c,er);
      await assertTrap(['supply-close','supply-search','supply-create','supply-create-empty']);
    }

    await page.setViewportSize({width:360,height:800});
    await go({long:1});
    await expectCounters(0,0);
    const longUrl=page.url();
    await open();
    await T('supply-row-e1').waitFor({state:'visible'});
    await assertNoOverflow(360);
    const sc0=await scrollMetrics();
    assert.ok(sc0&&sc0.sh>sc0.ch+2,`long supply list must be scrollable: ${JSON.stringify(sc0)}`);
    await page.mouse.move(180,600);
    for(let i=0;i<20&&!(await T('supply-row-e24').count());i++){await page.mouse.wheel(0,600); await page.waitForTimeout(80);}
    await T('supply-row-e24').waitFor({state:'attached'});
    await T('supply-row-e24').scrollIntoViewIfNeeded();
    await T('supply-row-e24').waitFor({state:'visible'});
    assert.ok((await T('supply-row-e24').innerText()).includes('Flor extra 24'));
    assert.ok((await T('supply-row-e24').innerText()).includes('$2 / tallo · $24 por paquete de 12'));
    assert.ok((await T('supply-row-e23').innerText()).includes('/ metro · Se cobra a su precio'));
    const sc1=await scrollMetrics();
    assert.ok(sc1&&sc1.top>sc0.top,`long supply list did not scroll: ${JSON.stringify({sc0,sc1})}`);
    await assertNoOverflow(360);
    await T('supply-row-e24').click();
    await closed();
    await expectCounters(1,0);
    await T('editor-qty-0').waitFor({state:'visible'});
    assert.equal(await T('editor-qty-0').inputValue(),'1');
    assert.equal(page.url(),longUrl);

    assert.equal(unexpected,0);
    assert.deepEqual(errors,[]);
  }finally{
    if(browser)await browser.close().catch(()=>{});
    if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
    await rm(dir,{recursive:true,force:true});
  }
});
