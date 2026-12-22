import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRouteFixture,serveRouteFixture} from './web-route-fixture.mjs';
import {checkQuoteLayout} from './quote-home-layout.mjs';

test('quote home 117',{timeout:420000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'quote-home-117-'));
  let server,browser,origin,unexpected=0,testImageBlocked=0;
  const mediaDir=process.env.MACA_WELCOME_MEDIA_DIR,errors=[];
  try{
    const web=await buildRouteFixture(dir,{fixture:'QuoteHome117Fixture',wrapper:'QuoteHome117Fixture'});
    server=await serveRouteFixture(web); origin='http://127.0.0.1:'+server.address().port;
    const {chromium}=await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    browser=await chromium.launch({channel:'msedge',headless:true});
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:800}});
    const page=await context.newPage(); page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',m=>{const t=m.type();if(t==='error'||t==='warning'){const sig=t==='warning'?(String(m.text()).split(':')[0]??'').slice(0,80):'';errors.push('console '+t+(sig?' '+sig:''));}});
    await page.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url());
      if(u.origin===origin){
        if(u.pathname==='/favicon.ico') return route.fulfill({status:204});
        if(u.pathname==='/flower.svg'&&mediaDir) return route.fulfill({path:join(mediaDir,'flower.svg'),contentType:'image/svg+xml'});
        return route.continue();
      }
      if(u.hostname==='example.invalid'&&u.pathname==='/test.png'){testImageBlocked++;return route.abort('blockedbyclient');}
      unexpected++;return route.abort('blockedbyclient');
    });
    const tid=id=>page.locator(`[data-testid="${id}"]`);
    const actions=async()=>JSON.parse(await page.evaluate(()=>document.body.dataset.actions||'[]'));
    const assertClean=()=>{assert.equal(unexpected,0,'unexpected external request');assert.equal(testImageBlocked,0,'disallowed test image requested');assert.equal(errors.length,0,errors.join('\n'));};
    const visibleCount=async loc=>{const n=await loc.count();let c=0;for(let i=0;i<n;i++)if(await loc.nth(i).isVisible())c++;return c;};
    const waitVisible=async(loc,label,timeout=5000)=>{
      const end=Date.now()+timeout;
      while(Date.now()<end){const n=await loc.count();for(let i=0;i<n;i++){const el=loc.nth(i);if(await el.isVisible())return el;}await page.waitForTimeout(50);}
      throw new Error('not visible: '+label);
    };
    const waitVisibleCount=async(loc,count,label,timeout=5000)=>{
      const end=Date.now()+timeout;
      while(Date.now()<end){if(await visibleCount(loc)===count)return;await page.waitForTimeout(50);}
      throw new Error(`visible count ${label}: expected ${count} got ${await visibleCount(loc)}`);
    };
    const clickVisible=async(loc,label)=>{const el=await waitVisible(loc,label);await el.click();};
    const waitActionCount=async(count,timeout=5000)=>{
      const end=Date.now()+timeout;
      while(Date.now()<end){if((await actions()).length===count)return;await page.waitForTimeout(40);}
      throw new Error(`actions count: expected ${count} got ${JSON.stringify(await actions())}`);
    };
    const ready=async(query='')=>{
      const qs=query?(query.startsWith('?')?query:'?'+query):'';
      await page.goto(`${origin}/${qs}`);
      await waitVisible(tid('home-body'),'home-body');
      await page.evaluate(async()=>{await document.fonts.ready;});
      await page.waitForTimeout(300);
      assertClean();
    };

    await ready();
    await waitVisible(page.getByText('Guardado aquí',{exact:true}),'Guardado aquí');
    assert.equal((await (await waitVisible(tid('home-title'),'home-title')).textContent()).trim(),'¿Cómo quieres cotizar hoy?','principal question, not a duplicate Cotizar heading');
    assert.equal(await visibleCount(tid('home-catalog-head')),0,'Inicio does not embed the F2 catalog heading');
    assert.equal(await visibleCount(tid('home-search')),0,'Inicio does not embed the F2 catalog search');
    assert.equal(await visibleCount(page.locator('[data-testid^="home-card-"]')),0,'Inicio does not embed the F2 card grid');
    for(const id of ['home-start','home-catalog-mode','home-budget']) assert.equal(await visibleCount(tid(id)),1,`Inicio mode card ${id}`);
    assert.deepEqual(await actions(),[]);
    await checkQuoteLayout(page,origin,Boolean(mediaDir),process.env.MACA_QUOTE_HOME_CAPTURE_DIR);
    await page.setViewportSize({width:360,height:800});
    await ready();
    await waitVisible(page.getByText('Guardado aquí',{exact:true}),'Guardado aquí');

    let tabbed=false;
    for(let i=0;i<40;i++){
      await page.keyboard.press('Tab');
      const onStart=await page.evaluate(()=>Boolean(document.activeElement?.closest('[data-testid="home-start"]')));
      if(onStart){tabbed=true;break;}
    }
    assert.ok(tabbed,'tab reaches home-start');
    await page.keyboard.press('Enter');
    await waitActionCount(1);
    assert.deepEqual(await actions(),[{kind:'start'}],'Enter on home-start only once');
    await clickVisible(tid('home-catalog-mode'),'home-catalog-mode'); await waitActionCount(2);
    await clickVisible(tid('home-budget'),'home-budget'); await waitActionCount(3);
    await clickVisible(tid('home-save'),'home-save'); await waitActionCount(4);
    await clickVisible(tid('home-quotes-all'),'home-quotes-all'); await waitActionCount(5);
    await clickVisible(tid('home-waiting'),'home-waiting'); await waitActionCount(6);
    assert.deepEqual(await actions(),[
      {kind:'start'},
      {kind:'catalog'},
      {kind:'budget'},
      {kind:'sync'},
      {kind:'quotes'},
      {kind:'waiting'}
    ],'home actions');
    assert.equal(await page.locator('[data-testid="home-quotes"]').count(),1,'single Mis cotizaciones panel');
    assert.equal(await page.locator('[data-testid="home-quotes-all"]').count(),1,'single Ver todas link');

    await ready('?state=stock');
    await waitVisible(tid('home-body'),'stock home');
    assert.equal(await visibleCount(page.locator('[data-testid^="home-card-"]')),0,'stock has no cards on Inicio');
    assert.equal(await visibleCount(tid('home-quick-b1')),0,'stock has no quick row');
    await ready('?state=inactive');
    assert.equal(await visibleCount(page.locator('[data-testid^="home-card-"]')),0,'inactive has no cards on Inicio');
    assert.equal(await visibleCount(tid('home-search')),0,'inactive has no F2 search on Inicio');

    await ready('?offline=1');
    await waitVisible(page.getByText('Sin conexión',{exact:true}),'Sin conexión');
    assert.equal(await tid('home-save').locator('svg').count(),0,'offline home-save has no svg');

    await ready('?state=filled');
    assert.equal(await visibleCount(page.locator('[data-testid^="home-card-"]')),0,'mobile Inicio has no card grid');
    assert.equal(await visibleCount(tid('home-quick-b1')),0,'mobile Inicio has no quick list');
    assert.equal(await visibleCount(tid('home-quotes')),1,'mobile shows Mis cotizaciones paper panel');
    assert.equal(await visibleCount(tid('home-quotes-all')),1,'mobile shows one Ver todas link');
    await page.setViewportSize({width:1160,height:900});
    await ready('?state=filled');
    await waitVisible(tid('home-quick-b1'),'desktop quick Aurora');
    await waitVisible(tid('home-quick-b2'),'desktop quick Brisa');
    assert.equal(await visibleCount(page.locator('[data-testid^="home-card-"]')),0,'desktop Inicio keeps cards out of Inicio');
    await clickVisible(tid('home-quick-b1'),'home-quick-b1');
    await waitActionCount(1);
    assert.deepEqual(await actions(),[{kind:'bouquet',id:'b1',sizeId:null}],'quick row opens bouquet once');

    await ready('?state=broken');
    await waitVisible(tid('home-pending'),'home-pending broken');
    await clickVisible(tid('home-pending'),'home-pending');
    await waitActionCount(1);
    assert.deepEqual(await actions(),[{kind:'pending'}],'pending row action');

    await page.setViewportSize({width:360,height:800});
    await ready('?state=filled');
    await page.evaluate(()=>window.dispatchEvent(new Event('lab-session')));
    await page.waitForTimeout(120);
    assert.deepEqual(await actions(),[],'session swap clears actions');
    assert.equal(await visibleCount(tid('home-title')),1,'session swap keeps principal heading');
    assert.equal(await visibleCount(page.locator('[data-testid^="home-card-"]')),0,'session swap keeps Inicio free of F2 cards');

    await page.setViewportSize({width:1160,height:900});
    await ready('?state=feed');
    for(const t of ['Pedido 1','Pedido 2','Pedido 3']) await waitVisible(page.getByText(t,{exact:true}),t);
    assert.equal(await visibleCount(page.getByText('Pedido 4',{exact:true})),0,'today capped 3');
    await waitVisible(page.getByText('¿La enviaste? · Envio 1',{exact:true}),'¿La enviaste? · Envio 1');
    for(const t of ['Borrador 1','Borrador 2','Borrador 3']) await waitVisible(page.getByText(t,{exact:true}),t);
    assert.equal(await page.locator('[data-testid="home-quotes"]').count(),1,'one Mis cotizaciones list');
    assert.equal(await page.locator('[data-testid="home-quotes-all"]').count(),1,'one Ver todas link');
    for(const t of ['Espera 1','Espera 2']) await waitVisible(page.getByText(t,{exact:true}),t);
    assert.equal(await visibleCount(page.getByText('Espera 3',{exact:true})),0,'waiting capped 2');
    const clickText=async(text)=>clickVisible(page.getByText(text,{exact:true}),text);
    await clickText('Pedido 1'); await waitActionCount(1);
    await clickText('¿La enviaste? · Envio 1'); await waitActionCount(2);
    await clickText('Borrador 1'); await waitActionCount(3);
    await clickText('Espera 1'); await waitActionCount(4);
    assert.deepEqual((await actions()).map(a=>a.id),['today1','review1','draft1','waiting1'],'feed action ids');
    assert.deepEqual((await actions()).map(a=>a.kind),['order','quote','quote','quote'],'feed action kinds');

    await page.setViewportSize({width:360,height:800});
    await ready('?state=feed');
    await waitVisible(tid('home-pending'),'mobile feed pending');
    assert.equal(await visibleCount(tid('home-quotes')),1,'mobile feed keeps Mis cotizaciones paper panel');
    assertClean();
  }finally{
    if(browser)await browser.close().catch(()=>{});
    if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
    await rm(dir,{recursive:true,force:true});
  }
});
