import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRouteFixture,serveRouteFixture} from './web-route-fixture.mjs';
import {checkWorkshopLayout} from './workshop-nav-layout.mjs';

const acts=p=>p.evaluate(()=>document.body.dataset.actions||'');
const waitActs=(p,v)=>p.waitForFunction(v=>document.body.dataset.actions===v,v,{timeout:5000});
async function aria(p,id,want){
  await p.getByTestId(id).waitFor({state:'visible',timeout:5000});
  assert.equal(await p.getByTestId(id).getAttribute('aria-label'),want);
}
async function one(p,id){
  await p.waitForFunction(id=>document.querySelector('[data-testid="tab-'+id+'"]')?.getAttribute('aria-current')==='page',id,{timeout:5000});
  const st=await p.getByRole('button',{includeHidden:true}).evaluateAll(es=>es.map(e=>({s:e.getAttribute('aria-current')==='page',v:!!(e.offsetWidth||e.offsetHeight||e.getClientRects().length)})));
  assert.equal(st.filter(x=>x.s).length,1,'one selected');
  assert.equal(st.filter(x=>x.s&&x.v).length,1,'selected visible');
  const t=p.getByTestId('tab-'+id);
  await t.waitFor({state:'visible',timeout:5000});
  assert.equal(await t.getAttribute('aria-current'),'page','selected '+id);
}
async function drag(p,from,to,abort=false){
  const a=await p.getByTestId('tab-'+from).boundingBox(),b=await p.getByTestId('tab-'+to).boundingBox();
  assert.ok(a&&b,'tab boxes');
  const x1=a.x+a.width/2,y1=a.y+a.height/2,x2=b.x+b.width/2,y2=b.y+b.height/2;
  await p.mouse.move(x1,y1); await p.mouse.down(); await p.waitForTimeout(40);
  await p.mouse.move(x2,y2,{steps:14}); await p.waitForTimeout(60);
  if(abort){const nav=await p.getByTestId('workshop-nav').boundingBox(); assert.ok(nav,'dock box'); await p.mouse.move(x2,Math.max(1,nav.y-160),{steps:8});}
  await p.mouse.up();
}

test('workshop nav 117',{timeout:300000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'workshop-nav-117-'));
  let server,browser,origin,unexpected=0,avatarBlocked=0;
  const mediaDir=process.env.MACA_WELCOME_MEDIA_DIR,errors=[];
  try{
    const web=await buildRouteFixture(dir,{fixture:'WorkshopFrame117Fixture',wrapper:'WorkshopFrame117Fixture'});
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
      if(u.hostname==='example.invalid'&&u.pathname==='/avatar.png'){avatarBlocked++; return route.abort('blockedbyclient');}
      unexpected++; return route.abort('blockedbyclient');
    });
    const ready=async(url=origin)=>{
      await page.goto(url);
      await page.getByTestId('workshop-header').waitFor({state:'visible',timeout:5000});
      await page.getByTestId('more-body').waitFor({state:'visible',timeout:5000});
      await page.evaluate(async()=>{await document.fonts.ready;});
      await page.waitForTimeout(300);
    };
    await ready();
    await one(page,'more');
    for(const label of ['Cotizar','Agenda','Clientes','Más']){
      const b=page.getByRole('button',{name:label,exact:true});
      assert.equal(await b.count(),1,'one role button '+label);
      await b.waitFor({state:'visible',timeout:5000});
      assert.equal((await b.innerText()).trim(),label,'visible label '+label);
    }
    await aria(page,'workshop-alerts','Avisos · 0');
    await aria(page,'workshop-account','Mi cuenta · Sin sesión');
    let hit=false;
    for(let i=0;i<40&&!hit;i++){await page.keyboard.press('Tab'); hit=await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')==='MACA · Ir a Cotizar');}
    assert.ok(hit,'brand via Tab');
    assert.ok(await page.evaluate(()=>{const e=document.activeElement;if(!e)return false;const s=getComputedStyle(e);const w=parseFloat(s.outlineWidth)||0;const outline=s.outlineStyle!=='none'&&w>0&&s.outlineColor!=='rgba(0, 0, 0, 0)';const shadow=!!s.boxShadow&&s.boxShadow!=='none';return e.matches(':focus-visible')&&(outline||shadow);}),'brand focus ring visible');
    await page.keyboard.press('Enter'); await waitActs(page,'home'); await one(page,'home');
    for(const id of ['agenda','clients','more']){await page.getByTestId('tab-'+id).click(); await one(page,id);}
    await waitActs(page,'home,agenda,clients,more');
    await page.getByTestId('workshop-alerts').click(); await waitActs(page,'home,agenda,clients,more,alerts'); await one(page,'more');
    await page.getByTestId('workshop-account').click(); await waitActs(page,'home,agenda,clients,more,alerts,account'); await one(page,'more');
    assert.equal(await acts(page),'home,agenda,clients,more,alerts,account');
    await ready(origin+'/?account=1&alerts=15&late=11&avatar=1');
    await one(page,'more');
    await aria(page,'workshop-account','Cuenta de Ana Prueba');
    await aria(page,'workshop-alerts','Avisos · 15 · 11 pedidos vencidos');
    await page.getByText('9+',{exact:true}).first().waitFor({state:'visible',timeout:5000});
    assert.equal(avatarBlocked,0,'avatar never blocked');
    assert.equal(unexpected,0,'no external requests');
    await ready(origin);
    assert.equal(await page.getByText('Ana Prueba',{exact:true}).count(),0,'guest name absent');
    await aria(page,'workshop-account','Mi cuenta · Sin sesión');
    await ready(origin+'/?hold=1');
    await page.getByTestId('tab-agenda').click();
    await waitActs(page,'agenda'); await page.waitForTimeout(100);
    assert.equal(await acts(page),'agenda','held single request');
    await one(page,'more');
    await ready();
    await drag(page,'more','agenda'); await page.waitForTimeout(400);
    await waitActs(page,'agenda'); assert.equal(await acts(page),'agenda','one drag event'); await one(page,'agenda');
    await drag(page,'agenda','clients',true); await page.waitForTimeout(400);
    assert.equal(await acts(page),'agenda','cancelled drag'); await one(page,'agenda');
    await ready(origin+'/?still=1');
    await drag(page,'more','agenda'); await page.waitForTimeout(400);
    await waitActs(page,'agenda'); assert.equal(await acts(page),'agenda','still drag event'); await one(page,'agenda');
    {
      await page.setViewportSize({width:360,height:800});
      await ready(origin+'/?still=1');
      const face=await page.evaluate(()=>{const fs=[...document.querySelectorAll('[data-testid=workshop-face]')]; const s=fs.map(f=>f.matches('svg')?f:f.querySelector('svg')).find(Boolean); const c=s&&s.closest('[data-testid=workshop-face]'); return {svg:!!s,z:c?Number(getComputedStyle(c).zIndex):NaN};});
      assert.ok(face.svg,'workshop-face svg');
      assert.ok(face.z>0,'workshop-face z-index');
      let hit=false;
      for(let i=0;i<35&&!hit;i++){await page.keyboard.press('Tab'); hit=await page.evaluate(()=>!!document.activeElement?.closest('[data-testid=tab-home]'));}
      assert.ok(hit,'tab-home reached by Tab');
      const ring=await page.evaluate(()=>{const a=document.activeElement; return !!a&&[...a.querySelectorAll('*')].some(d=>{const s=getComputedStyle(d); const r=d.getBoundingClientRect(); return ['Top','Right','Bottom','Left'].every(k=>s['border'+k+'Width']==='2px')&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0&&r.width>0&&r.height>0;});});
      assert.ok(ring,'tab-home visible focus ring');
      await page.keyboard.press('Enter');
      await waitActs(page,'home');
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const sb=await page.getByTestId('workshop-sprig').boundingBox();
      const hb=await page.getByTestId('tab-home').boundingBox();
      assert.ok(sb&&hb,'still sprig and tab-home boxes');
      const stillDist=Math.abs(sb.x+sb.width/2-(hb.x+hb.width/2));
      assert.ok(stillDist<=2,`still sprig aligned (${stillDist})`);
      await page.setViewportSize({width:1024,height:900});
      await ready(origin+'/?scale=2');
      const ob=await page.getByTestId('workshop-sprig').boundingBox();
      assert.ok(ob,'sprig initial box');
      const oldX=ob.x+ob.width/2;
      await page.evaluate(()=>{const xs=[]; window.__sprigXs=xs; document.querySelector('[data-testid=tab-home]')?.addEventListener('click',()=>{const t0=performance.now(); const tick=()=>{const r=document.querySelector('[data-testid=workshop-sprig]')?.getBoundingClientRect(); if(r) xs.push(r.left+r.width/2); if(performance.now()-t0<140) requestAnimationFrame(tick);}; requestAnimationFrame(tick);},{once:true});});
      await page.getByTestId('tab-home').click();
      await page.waitForTimeout(450);
      const xs=await page.evaluate(()=>window.__sprigXs);
      const nb=await page.getByTestId('workshop-sprig').boundingBox();
      const hb2=await page.getByTestId('tab-home').boundingBox();
      assert.ok(nb&&hb2,'moving sprig and tab-home boxes');
      const newX=nb.x+nb.width/2;
      const motionDist=Math.abs(newX-(hb2.x+hb2.width/2));
      assert.ok(motionDist<=2,`motion sprig aligned (${motionDist})`);
      const lo=Math.min(oldX,newX)+3;
      const hi=Math.max(oldX,newX)-3;
      assert.ok(xs.some(x=>x>lo&&x<hi),'sprig passed between centers');
      await page.getByTestId('tab-agenda').focus();
      await page.keyboard.press('Space');
      await waitActs(page,'home,agenda');
      assert.equal(await acts(page),'home,agenda','space activates agenda');
      await one(page,'agenda');
      await page.setViewportSize({width:360,height:800});
    }
    await ready();
    {
      const ab=await page.getByTestId('tab-agenda').boundingBox();
      assert.ok(ab,'agenda tab box');
      const ax=ab.x+ab.width/2,ay=ab.y+ab.height/2;
      await page.mouse.move(ax,ay); await page.mouse.down();
      await page.mouse.move(ax,ay+14); await page.waitForTimeout(400);
      await page.mouse.up(); await page.waitForTimeout(20);
      assert.equal(await acts(page),'','vertical jitter is not a drag');
      await page.getByTestId('tab-clients').focus();
      await page.keyboard.press('Enter');
      await waitActs(page,'clients'); await one(page,'clients');
    }
    {
      const firstSize=page.viewportSize();
      for(const w of [320,1024]){
        await page.setViewportSize({width:w,height:900});
        for(const [night,bg] of [['0','rgb(161, 100, 29)'],['1','rgb(239, 193, 123)']]){
          await ready(origin+`/?scale=2&account=1&night=${night}&alerts=3`);
          assert.equal(await page.getByTestId('workshop-dot').evaluate(el=>getComputedStyle(el).backgroundColor),bg,`${w} night=${night} dot`);
        await ready(origin+`/?scale=2&account=1&night=${night}&alerts=15&late=11`);
        assert.equal(await page.getByTestId('workshop-dot').count(),0,`${w} night=${night} dot hidden with badge`);
        const name=await page.getByTestId('workshop-alerts').getAttribute('aria-label')||'';
        assert.match(name,/\b15\b/,`${w} night=${night} alerts name`);
        assert.match(name,/\b11\b/,`${w} night=${night} late name`);
        const badge=await page.getByTestId('workshop-badge').boundingBox();
        const alerts=await page.locator('[data-testid="workshop-alerts"] svg, svg[data-testid="workshop-alerts"]').first().boundingBox();
        assert.ok(badge&&alerts,`${w} night=${night} badge/alerts boxes`);
        const overlap=Math.max(0,Math.min(badge.x+badge.width,alerts.x+alerts.width)-Math.max(badge.x,alerts.x))*Math.max(0,Math.min(badge.y+badge.height,alerts.y+alerts.height)-Math.max(badge.y,alerts.y));
        assert.equal(overlap,0,`${w} night=${night} badge/alerts overlap`);
        assert.equal(await page.getByTestId('workshop-badge').evaluate(el=>getComputedStyle(el).backgroundColor),night==='1'?'rgb(255, 197, 168)':'rgb(137, 57, 35)',`${w} night=${night} badge color`);
        const face=page.getByTestId('workshop-face');
        assert.ok(await face.isVisible()&&(await face.innerText()).includes('A'),`${w} night=${night} initial A`);
        assert.ok(Number(await face.evaluate(el=>getComputedStyle(el).zIndex))>0,`${w} night=${night} face z-index`);
        if(process.env.MACA_NAV_CAPTURE_DIR){
          const fs=await import('node:fs/promises');
          await fs.mkdir(process.env.MACA_NAV_CAPTURE_DIR,{recursive:true});
          await page.getByTestId('workshop-header').screenshot({path:join(process.env.MACA_NAV_CAPTURE_DIR,`nav-${w}-${night}.png`)});
        }
      }
      }
      await page.setViewportSize({width:1160,height:900});
      await ready(origin+'/?scale=2&still=1');
      await page.getByTestId('tab-agenda').focus();
      await page.setViewportSize({width:1650,height:900});
      await page.waitForTimeout(400);
      assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'tab-agenda','focus retained across resize');
      const sprig=await page.getByTestId('workshop-sprig').boundingBox();
      const more=await page.getByTestId('tab-more').boundingBox();
      assert.ok(sprig&&more,'sprig/more boxes');
      assert.ok(Math.abs((sprig.x+sprig.width/2)-(more.x+more.width/2))<=2,'sprig aligned to more');
      await drag(page,'more','clients');
      await waitActs(page,'clients'); assert.equal(await acts(page),'clients','resize drag event'); await one(page,'clients');
      if(firstSize) await page.setViewportSize(firstSize);
    }
    await ready();
    await checkWorkshopLayout(page,origin,Boolean(mediaDir),process.env.MACA_NAV_CAPTURE_DIR);
    assert.equal(unexpected,0,'unexpected external request');
    assert.equal(errors.length,0,errors.join('\n'));
    assert.equal(avatarBlocked,0,'avatar still never blocked');
  }finally{
    if(browser)await browser.close().catch(()=>{});
    if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
    await rm(dir,{recursive:true,force:true});
  }
});
