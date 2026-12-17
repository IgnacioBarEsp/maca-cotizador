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
    const cards=()=>page.locator('[data-testid^="home-card-"]');
    const actions=async()=>JSON.parse(await page.evaluate(()=>document.body.dataset.actions||'[]'));
    const bouquetActions=async()=>(await actions()).filter(a=>a.kind==='bouquet');
    const assertClean=()=>{
      assert.equal(unexpected,0,'unexpected external request');
      assert.equal(testImageBlocked,0,'disallowed test image requested');
      assert.equal(errors.length,0,errors.join('\n'));
    };
    const visibleCount=async loc=>{
      const n=await loc.count(); let c=0;
      for(let i=0;i<n;i++) if(await loc.nth(i).isVisible()) c++;
      return c;
    };
    const waitVisible=async(loc,label,timeout=5000)=>{
      const end=Date.now()+timeout;
      while(Date.now()<end){
        const n=await loc.count();
        for(let i=0;i<n;i++){const el=loc.nth(i);if(await el.isVisible())return el;}
        await page.waitForTimeout(50);
      }
      throw new Error('not visible: '+label);
    };
    const waitVisibleCount=async(loc,count,label,timeout=5000)=>{
      const end=Date.now()+timeout;
      while(Date.now()<end){
        if(await visibleCount(loc)===count)return;
        await page.waitForTimeout(50);
      }
      throw new Error(`visible count ${label}: expected ${count} got ${await visibleCount(loc)}`);
    };
    const clickVisible=async(loc,label)=>{
      const el=await waitVisible(loc,label);
      await el.click();
    };
    const clickText=(text)=>clickVisible(page.getByText(text,{exact:true}),text);
    const clickRoleButton=name=>clickVisible(page.getByRole('button',{name,exact:true}),name);
    const waitActionCount=async(count,timeout=5000)=>{
      const end=Date.now()+timeout;
      while(Date.now()<end){
        if((await actions()).length===count)return;
        await page.waitForTimeout(40);
      }
      throw new Error(`actions count: expected ${count} got ${JSON.stringify(await actions())}`);
    };
    const waitInputValue=async(loc,value,label,timeout=5000)=>{
      const end=Date.now()+timeout;
      while(Date.now()<end){
        if(await loc.inputValue()===value)return;
        await page.waitForTimeout(40);
      }
      throw new Error(`${label}: input expected ${JSON.stringify(value)} got ${JSON.stringify(await loc.inputValue())}`);
    };
    const ready=async(query='')=>{
      const qs=query?(query.startsWith('?')?query:'?'+query):'';
      await page.goto(`${origin}/${qs}`);
      await waitVisible(tid('home-body'),'home-body');
      await page.evaluate(async()=>{await document.fonts.ready;});
      await page.waitForTimeout(300);
      assertClean();
    };
    const galleryText=name=>tid('home-gallery').getByText(name,{exact:true});
    const clickCard=name=>clickVisible(galleryText(name),'card '+name);
    const openFlowers=async()=>{
      await clickVisible(tid('home-flowers'),'home-flowers');
      await waitVisible(tid('flower-search'),'flower-search');
    };
    const closeFlowerIfOpen=async()=>{
      await page.waitForTimeout(100);
      if(await visibleCount(tid('flower-close'))>0) await clickVisible(tid('flower-close'),'flower-close');
      await waitVisibleCount(tid('flower-search'),0,'flower modal closed');
    };
    const selectFlower=async name=>{
      await openFlowers();
      await clickRoleButton(name);
      await closeFlowerIfOpen();
    };

    await ready();
    await waitVisible(page.getByText('Guardado aquí',{exact:true}),'Guardado aquí');
    assert.equal((await (await waitVisible(tid('home-title'),'home-title')).textContent()).trim(),'Cotizar');
    assert.equal((await (await waitVisible(tid('home-date'),'home-date')).textContent()).trim(),'Jueves, 17 de diciembre');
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
    await clickVisible(tid('home-budget'),'home-budget'); await waitActionCount(2);
    await clickVisible(tid('home-save'),'home-save'); await waitActionCount(3);
    await clickVisible(tid('home-agenda'),'home-agenda'); await waitActionCount(4);
    await clickVisible(tid('home-quotes'),'home-quotes'); await waitActionCount(5);
    await clickVisible(tid('home-waiting'),'home-waiting'); await waitActionCount(6);
    assert.equal(await visibleCount(tid('home-flowers')),0,'empty home has no home-flowers');
    assert.equal(await visibleCount(tid('home-filters')),0,'empty home has no filters');
    assert.deepEqual(await actions(),[
      {kind:'start'},
      {kind:'budget'},
      {kind:'sync'},
      {kind:'agenda'},
      {kind:'quotes'},
      {kind:'waiting'}
    ],'empty home actions');

    await ready('?state=stock');
    await waitVisible(page.getByText('Armar un ramo',{exact:true}),'Armar un ramo');
    assert.equal(await visibleCount(cards()),0,'stock has no bouquets');
    await ready('?state=inactive');
    await waitVisible(page.getByText('Añadir flores e insumos',{exact:true}),'Añadir flores e insumos');
    assert.equal(await visibleCount(cards()),0,'inactive has no bouquets');
    assert.equal(await visibleCount(tid('home-filters')),0,'inactive has no filters');
    await clickVisible(page.getByRole('button',{name:'Añadir flores e insumos',exact:true}),'Añadir flores e insumos');
    assert.deepEqual(await actions(),[
      {kind:'supply'}
    ],'inactive add supplies action');

    await ready('?offline=1');
    await waitVisible(page.getByText('Sin conexión',{exact:true}),'Sin conexión');
    assert.equal(await tid('home-save').locator('svg').count(),0,'offline home-save has no svg');


    await ready('?state=filled');
    await waitVisibleCount(cards(),2,'filled cards');
    await waitVisible(galleryText('Aurora'),'Aurora card');
    await waitVisible(galleryText('Brisa'),'Brisa card');
    await waitVisible(page.getByRole('button',{name:'Favorito Aurora',exact:true}),'Favorito Aurora');
    await waitVisible(page.getByRole('button',{name:'Opciones de Aurora',exact:true}),'Opciones de Aurora');
    await openFlowers();
    await waitVisible(page.getByText('Buscar flor',{exact:true}),'Buscar flor');
    assert.ok((await tid('flower-backdrop').evaluate((el)=>el.tabIndex))<0,'flower-backdrop not tabbable');
    const captureDir=process.env.MACA_QUOTE_HOME_CAPTURE_DIR;
    if(captureDir) await page.screenshot({path:join(captureDir,'home-flowers-360.png')});
    await page.keyboard.press('Escape');
    await waitVisibleCount(tid('flower-search'),0,'flowers closed');
    assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'home-flowers','Escape restores home-flowers focus');
    assert.deepEqual(await actions(),[],'Escape emits no action');
    await clickVisible(page.getByRole('button',{name:'Opciones de Aurora',exact:true}),'Opciones de Aurora');
    await waitActionCount(1);
    assert.deepEqual(await actions(),[{kind:'options',id:'b1'}],'options button emits options b1 once');
    assert.equal((await bouquetActions()).length,0,'options button never bouquet');
    await tid('home-card-0').focus();
    await page.keyboard.press('Shift+F10');
    await waitActionCount(2);
    assert.deepEqual(await actions(),[{kind:'options',id:'b1'},{kind:'options',id:'b1'}],'Shift+F10 emits options b1 once');
    assert.equal((await bouquetActions()).length,0,'Shift+F10 never bouquet');
    assert.equal(await page.getByRole('button',{name:'Favorito Aurora',exact:true}).getAttribute('aria-pressed'),'true','Favorito Aurora pressed before click');
    await clickVisible(page.getByRole('button',{name:'Favorito Aurora',exact:true}),'Favorito Aurora');
    assert.equal(await page.getByRole('button',{name:'Favorito Aurora',exact:true}).getAttribute('aria-pressed'),'false','Favorito Aurora unpressed after click');
    assert.equal((await bouquetActions()).length,0,'favorite does not open bouquet');
    await clickVisible(tid('home-favorites'),'home-favorites');
    assert.equal(await tid('home-favorites').getAttribute('aria-pressed'),'true','Favoritos chip pressed after select');
    await waitVisibleCount(cards(),0,'favorites none');
    await waitVisible(tid('home-empty'),'home-empty favorites');
    await clickVisible(tid('home-all'),'home-all');
    await waitVisibleCount(cards(),2,'restored all cards');
    await clickCard('Aurora');
    await waitVisibleCount(tid('home-empty'),0,'not empty after default card click');
    {
      const end=Date.now()+5000;
      while(Date.now()<end&&(await bouquetActions()).length<1) await page.waitForTimeout(40);
      const b=await bouquetActions();
      assert.equal(b.length,1,'default Aurora bouquet action once');
      assert.deepEqual(b.at(-1),{kind:'bouquet',id:'b1',sizeId:null},'Aurora default sizeId');
    }
    const search=await waitVisible(tid('home-search'),'home-search');
    await search.fill('BRÍSA');
    await waitVisibleCount(cards(),1,'BRÍSA filter');
    await waitVisible(galleryText('Brisa'),'Brisa search');
    assert.equal(await visibleCount(galleryText('Aurora')),0,'BRÍSA hides Aurora');
    await search.fill('NO-EXISTE');
    await waitVisible(tid('home-empty'),'home-empty search');
    await waitVisible(tid('home-clear'),'home-clear');
    await waitVisibleCount(cards(),0,'no match cards');
    await clickVisible(tid('home-clear'),'home-clear');
    await waitInputValue(tid('home-search'),'','home-search');
    await waitVisibleCount(cards(),2,'cleared search cards');

    await openFlowers();
    const fsearch=await waitVisible(tid('flower-search'),'flower-search');
    await fsearch.fill('NO-EXISTE');
    await waitVisibleCount(page.locator('[data-testid^="flower-option-"]'),0,'flower search nonmatch');
    await page.keyboard.press('Escape');
    await waitVisibleCount(tid('flower-search'),0,'flower Escape closed');
    await waitVisibleCount(cards(),2,'flower Escape cancels');

    await selectFlower('Lirio');
    await waitVisibleCount(cards(),2,'Lirio both cards');
    await waitVisible(galleryText('Aurora'),'Lirio Aurora');
    await waitVisible(galleryText('Brisa'),'Lirio Brisa');
    assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'home-flowers','focus returns to home-flowers');
    await search.fill('Aurora');
    await waitVisibleCount(cards(),1,'Aurora filter');
    assert.ok((await tid('home-card-0').getAttribute('aria-label')??'').includes('Desde $24'),'Aurora card Desde $24');
    await search.fill('');
    await waitVisibleCount(cards(),2,'clear filter');
    {
      const before=(await bouquetActions()).length;
      await clickCard('Aurora');
      const end=Date.now()+5000;
      while(Date.now()<end&&(await bouquetActions()).length<before+1) await page.waitForTimeout(40);
      const b=await bouquetActions();
      assert.equal(b.length,before+1,'Lirio Aurora one new action');
      assert.deepEqual(b.at(-1),{kind:'bouquet',id:'b1',sizeId:'g'},'Lirio Aurora sizeId g');
    }

    await selectFlower('Mixtos');
    await waitVisibleCount(cards(),1,'Mixtos single card');
    await waitVisible(galleryText('Aurora'),'Mixtos Aurora');
    assert.equal(await visibleCount(galleryText('Brisa')),0,'Mixtos hides Brisa');
    {
      const before=(await bouquetActions()).length;
      await clickCard('Aurora');
      const end=Date.now()+5000;
      while(Date.now()<end&&(await bouquetActions()).length<before+1) await page.waitForTimeout(40);
      const b=await bouquetActions();
      assert.equal(b.length,before+1,'Mixtos Aurora one new action');
      assert.deepEqual(b.at(-1),{kind:'bouquet',id:'b1',sizeId:'g'},'Mixtos Aurora sizeId g');
    }

    await (await waitVisible(tid('home-search'),'home-search')).fill('Aurora');
    await waitVisibleCount(cards(),1,'pre-swap search one card');
    await page.evaluate(()=>window.dispatchEvent(new Event('lab-session')));
    await waitInputValue(tid('home-search'),'','home-search after session swap');
    await waitVisibleCount(cards(),1,'session swap one card');
    await waitVisible(galleryText('Brisa'),'session swap Brisa');
    assert.equal(await visibleCount(galleryText('Aurora')),0,'session swap hides Aurora');
    assert.equal(await visibleCount(page.getByRole('button',{name:'Opciones de Brisa',exact:true})),0,'session swap Brisa has no options button');
    assert.deepEqual(await actions(),[],'session swap clears actions');
    assertClean();

    await ready('?state=broken');
    await waitVisible(tid('home-pending'),'home-pending broken');
    await waitVisible(page.getByText('Revisar insumos',{exact:true}),'Revisar insumos');
    await clickVisible(tid('home-review'),'Por revisar');
    await waitVisibleCount(cards(),1,'review filter one card');
    await waitVisible(galleryText('Aurora'),'review Aurora');
    await waitVisible(page.getByRole('button',{name:/Aurora[\s\S]*Revisar insumos/}),'Aurora accessible Revisar insumos');
    assert.equal(await visibleCount(galleryText('Brisa')),0,'review hides Brisa');

    await page.setViewportSize({width:1160,height:900});
    await ready('?state=feed');
    for(const t of ['Pedido 1','Pedido 2','Pedido 3']) await waitVisible(page.getByText(t,{exact:true}),t);
    assert.equal(await visibleCount(page.getByText('Pedido 4',{exact:true})),0,'today capped 3');
    await waitVisible(page.getByText('¿La enviaste? · Envio 1',{exact:true}),'¿La enviaste? · Envio 1');
    for(const t of ['Borrador 1','Borrador 2']) await waitVisible(page.getByText(t,{exact:true}),t);
    assert.equal(await visibleCount(page.getByText('Borrador 3',{exact:true})),0,'drafts capped 2');
    for(const t of ['Espera 1','Espera 2']) await waitVisible(page.getByText(t,{exact:true}),t);
    assert.equal(await visibleCount(page.getByText('Espera 3',{exact:true})),0,'waiting capped 2');
    await clickText('Pedido 1'); await waitActionCount(1);
    await clickText('¿La enviaste? · Envio 1'); await waitActionCount(2);
    await clickText('Borrador 1'); await waitActionCount(3);
    await clickText('Espera 1'); await waitActionCount(4);
    assert.deepEqual((await actions()).map(a=>a.id),['today1','review1','draft1','waiting1'],'feed action ids');
    assert.deepEqual((await actions()).map(a=>a.kind),['order','quote','quote','quote'],'feed action kinds');

    await page.setViewportSize({width:360,height:800});
    await ready('?state=feed');
    await waitVisible(tid('home-pending'),'mobile feed pending');
    await waitVisible(page.getByText('Revisar insumos',{exact:true}),'mobile Revisar insumos');
    assertClean();
  }finally{
    if(browser)await browser.close().catch(()=>{});
    if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
    await rm(dir,{recursive:true,force:true});
  }
});
