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

test('budget panel 117',{timeout:420000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'budget-117-'));
  let server,browser,origin,unexpected=0; const errors=[]; let cap=process.env.MACA_BUDGET_CAPTURE_DIR||'';
  try{
    if(cap)await mkdir(cap,{recursive:true});
    const web=await buildRouteFixture(dir,{fixture:'Budget117Fixture',wrapper:'Budget117Fixture'});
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
    const go=async(o,expect='budget')=>{await page.goto(url(o),{waitUntil:'load'}); await T(expect==='budget'?'budget-panel':'home-budget').waitFor(); await fonts(); await page.waitForTimeout(180);};
    const acts=()=>page.evaluate(()=>document.body.dataset.actions||'[]').then(normActs), cnt=async()=>(await acts()).length;
    const waitNew=async n=>{await page.waitForFunction(n=>{try{const v=JSON.parse(document.body.dataset.actions||'[]'),a=Array.isArray(v)?v:(v?.actions||[]);return a.length>n}catch{return false}},n); const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r()))); await frame(); await frame(); const a=await acts(); assert.equal(a.length,n+1); return a.at(-1);};
    const waitOffers=n=>page.waitForFunction(n=>document.querySelectorAll('[data-testid^="budget-offer-"]').length===n,n);
    const offerText=async i=>clean(await T('budget-offer-'+i).innerText());
    const ax=loc=>loc.evaluate(el=>el.getAttribute('aria-label')||el.innerText||el.textContent||'').then(clean);
    const box=id=>page.evaluate(id=>{const e=document.querySelector('[data-testid="'+id+'"]');if(!e)return null;const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};},id);

    await go({night:0,scale:1,empty:0,direct:0,history:0},'home');
    await T('home-budget').click(); await T('budget-panel').waitFor(); await T('budget-body').waitFor();
    assert.equal(await cnt(),0);
    const backName=await ax(T('budget-back')); assert.ok(backName); await page.getByRole('button',{name:axRe(backName)}).first().waitFor();
    await T('budget-input').fill(''); let n=await cnt(); await T('budget-start').click(); assert.deepEqual(await waitNew(n),{kind:'start',workshop:'W',amountCents:null});
    for(const v of [400,600,800,1200]){await T('budget-'+v).click(); await page.waitForFunction(v=>{const el=document.querySelector('[data-testid="budget-input"]');return el&&String(el.value||'').replace(/[^0-9.]/g,'').includes(String(v));},v); await waitOffers(3);}
    await T('budget-400').click(); await waitOffers(3); await T('budget-heading').waitFor(); let o0=await offerText(0),o1=await offerText(1),o2=await offerText(2);
    assert.match(o0,/\$31\.20/); assert.match(o1,/\$10\.40/); assert.match(o2,/\$7\.80/);
    await T('budget-input').fill('12.34.56'); await waitOffers(0);
    await T('budget-input').fill('1'); await waitOffers(3); await page.waitForFunction(()=>/Faltan\s*\$/.test(document.querySelector('[data-testid="budget-offer-0"]')?.textContent||''));
    o0=await offerText(0); o1=await offerText(1); o2=await offerText(2);
    assert.match(o0,/Faltan\s*\$4\.25/); assert.match(o0,/\$7\.80/);
    assert.match(o1,/Faltan\s*\$6(?![\d.])/); assert.match(o1,/\$10\.40/);
    assert.match(o2,/Faltan\s*\$20(?![\d.])/); assert.match(o2,/\$31\.20/);
    n=await cnt(); await T('budget-offer-0').click(); assert.deepEqual(await waitNew(n),{kind:'bouquet',workshop:'W',amountCents:100,id:'b2',sizeId:null,priceCents:780});

    await go({night:0,scale:1,empty:0,direct:1,history:1});
    await T('budget-input').fill('400'); await waitOffers(3);
    const h0=await offerText(0),hv=[...h0.matchAll(/\$([\d,]+(?:\.\d{1,2})?)/g)].map(m=>Math.round(parseFloat(m[1].replace(/,/g,''))*100));
    assert.match(h0,/\$28(?!\d)/); assert.ok(hv.includes(2800),'accepted history '+h0); assert.ok(hv.every(v=>v<=3120),'unaccepted history '+h0);

    await go({night:0,scale:1,empty:0,direct:1,history:0});
    await T('budget-input').fill('22.50'); await waitOffers(3); assert.match(await offerText(0),/\$31\.20/);
    n=await cnt(); await T('budget-offer-0').click(); assert.deepEqual(await waitNew(n),{kind:'bouquet',workshop:'W',amountCents:2250,id:'b1',sizeId:'g',priceCents:2250});

    await go({direct:1,empty:1});
    await T('budget-input').fill('400'); await waitOffers(0);
    const supName=await ax(T('budget-supply')); assert.ok(supName); await page.getByRole('button',{name:axRe(supName)}).first().waitFor();
    n=await cnt(); await T('budget-supply').click(); assert.deepEqual(await waitNew(n),{kind:'supply'});
    n=await cnt(); await T('budget-supply').focus(); await page.keyboard.press('Enter'); assert.deepEqual(await waitNew(n),{kind:'supply'});

    await go({direct:1});
    const inp=T('budget-input'); await inp.focus(); await page.keyboard.press('Control+A'); await page.keyboard.type('400'); await waitOffers(3);
    n=await cnt(); await T('budget-offer-0').focus(); await page.keyboard.press('Enter'); assert.deepEqual(await waitNew(n),{kind:'bouquet',workshop:'W',amountCents:40000,id:'b1',sizeId:'g',priceCents:3120});

    await page.evaluate(()=>window.dispatchEvent(new CustomEvent('lab-session',{detail:{workshop:'Z',sessionKey:'Z',state:'empty',empty:true}})));
    await page.waitForFunction(()=>{const el=document.querySelector('[data-testid="budget-input"]');return el&&String(el.value||'')==='';});
    assert.equal(await T('budget-input').inputValue(),'');
    await waitOffers(0); assert.equal(await page.locator('[data-testid^="budget-offer-"]').count(),0);
    await page.waitForFunction(()=>{try{const v=JSON.parse(document.body.dataset.actions||'[]'),a=Array.isArray(v)?v:(v?.actions||[]);return a.length===0}catch{return true}});
    assert.equal(await cnt(),0);
    await T('budget-panel').waitFor();
    await T('budget-400').click(); await waitOffers(0);
    n=await cnt(); await T('budget-start').click(); assert.deepEqual(await waitNew(n),{kind:'start',workshop:'Z',amountCents:40000});

    n=await cnt(); await T('budget-back').focus(); await page.keyboard.press('Enter'); await T('home-budget').waitFor(); assert.equal(await cnt(),n);

    const measure=async(o,state)=>{
      await page.evaluate(()=>new Promise(r=>{const s=document.querySelector('[data-testid="budget-scroll"]');if(s)s.scrollTop=0;requestAnimationFrame(()=>requestAnimationFrame(r));}));
      if(cap){const nm=`budget117_${o.width}x${o.height}_${o.night?'night':'light'}_s${o.scale}_${state}`;await page.screenshot({path:join(cap,nm+'-before.png')});}
      const pre={panel:await box('budget-panel'),input:await box('budget-input'),results:await box('budget-results'),back:await box('budget-back'),supply:await box('budget-supply'),start:await box('budget-start')};
      const ov=await page.evaluate(()=>({iw:innerWidth,ih:innerHeight,sw:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)}));
      assert.ok(ov.sw<=ov.iw+1,`overflow ${ov.sw}>${ov.iw} @${o.width}x${o.height} n${o.night} s${o.scale} ${state}`);
      const offerDiag=await page.evaluate(()=>{
        const rows=[...document.querySelectorAll('[data-testid^="budget-offer-"]')];
        const g=el=>{const r=el.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom};};
        const hit=(a,b)=>Math.max(0,Math.min(a.r,b.r)-Math.max(a.x,b.x))>1&&Math.max(0,Math.min(a.b,b.b)-Math.max(a.y,b.y))>1;
        const bad=[];
        rows.forEach((row,i)=>{
          const kids=[...row.children],text=kids[1],tk=text?[...text.children]:[],title=tk[0],meta=tk[1],price=kids[2];
          if(kids.length<3||kids.length>4||tk.length!==2||!title||!meta||!price){bad.push({i,row:g(row),title:title?g(title):null,meta:meta?g(meta):null,price:price?g(price):null});return;}
          const rr=g(row),t=g(title),m=g(meta),p=g(price);
          const ok=[t,m,p].every(q=>q.w>0&&q.h>0&&q.x>=rr.x-1&&q.y>=rr.y-1&&q.r<=rr.r+1&&q.b<=rr.b+1);
          if(!ok||hit(t,m)||hit(t,p)||hit(m,p))bad.push({i,row:rr,title:t,meta:m,price:p});
        });
        return{count:rows.length,bad};
      });
      assert.deepEqual(offerDiag,{count:state==='empty'?0:3,bad:[]},`budget offers ${state} @${o.width}x${o.height} n${o.night} s${o.scale}`);
      if(o.width===360&&o.height===800&&!o.night&&o.scale===1&&state==='fits'){assert.ok(pre.panel&&pre.input&&pre.results,'baseline rects'); assert.ok(Math.abs(pre.panel.y-194.28)<=TOL,`panel top ${pre.panel.y}`); assert.ok(Math.abs(pre.input.y-221.89)<=TOL,`input y ${pre.input.y}`); assert.ok(Math.abs(pre.input.h-50)<=TOL,`input h ${pre.input.h}`); assert.ok(Math.abs(pre.results.y-368.89)<=TOL,`results y ${pre.results.y}`);}
      const sv=await page.evaluate(()=>{const root=document.querySelector('[data-testid="budget-panel"]')||document.body,re=/empezar|iniciar|comenzar|pedir|solicitar|presupuest/i; const cand=[...root.querySelectorAll('[data-testid="budget-start"],[role="button"],button')].filter(el=>{const r=el.getBoundingClientRect();if(!(r.width&&r.height))return false;const t=((el.getAttribute('aria-label')||'')+' '+(el.innerText||el.textContent||'')).trim();return el.getAttribute('data-testid')==='budget-start'||re.test(t);}); if(!cand.length)return{ok:false}; const last=cand.sort((a,b)=>b.getBoundingClientRect().bottom-a.getBoundingClientRect().bottom)[0]; last.scrollIntoView({block:'center',inline:'nearest'}); const r=last.getBoundingClientRect(); return{ok:true,top:r.top,bottom:r.bottom,ih:innerHeight};});
      assert.ok(sv.ok,'no start action'); assert.ok(sv.top>=-1&&sv.bottom<=sv.ih+1,`last start out of view ${sv.top}-${sv.bottom}/${sv.ih} @${o.width}x${o.height} n${o.night} s${o.scale} ${state}`);
      await page.waitForTimeout(60);
      const cut=await page.evaluate(()=>{const root=document.querySelector('[data-testid="budget-panel"]')||document.body,vw=innerWidth,sels='[data-testid="budget-back"],[data-testid="budget-input"],[data-testid^="budget-400"],[data-testid^="budget-600"],[data-testid^="budget-800"],[data-testid^="budget-1200"],[data-testid="budget-supply"],[data-testid="budget-start"],[data-testid^="budget-offer-"],[role="button"],button',els=[...new Set([...root.querySelectorAll(sels)])],cut=[]; for(const el of els){const r=el.getBoundingClientRect();if(!(r.width>0&&r.height>0))continue;const id=el.getAttribute('data-testid')||el.tagName,cs=getComputedStyle(el); if(r.left<-1||r.right>vw+1)cut.push('h:'+id+':'+Math.round(r.left)+'-'+Math.round(r.right)); if(el.scrollWidth>el.clientWidth+1&&cs.overflowX!=='visible')cut.push('clipx:'+id); let p=el.parentElement,yStop=false; while(p&&p!==document.body){const ps=getComputedStyle(p),pr=p.getBoundingClientRect(); if(/(hidden|clip)/.test(ps.overflowX)&&(r.left<pr.left-1||r.right>pr.right+1)){cut.push('ancx:'+id);break;} if(!yStop&&/(auto|scroll)/.test(ps.overflowY))yStop=true; if(!yStop&&/(hidden|clip)/.test(ps.overflowY)&&(r.top<pr.top-1||r.bottom>pr.bottom+1)){cut.push('ancy:'+id);break;} p=p.parentElement;}} return cut;});
      assert.deepEqual(cut,[],`cut actions ${o.width}x${o.height} n${o.night} s${o.scale} ${state}: ${cut.join(',')}`);
      const post=await box('budget-start'),fx=v=>v==null?null:+v.toFixed(2);
      const g={width:o.width,height:o.height,night:o.night,scale:o.scale,state:state==='empty'?0:state==='fits'?1:2,innerWidth:ov.iw,innerHeight:ov.ih,scrollWidth:ov.sw,overflowX:ov.sw>ov.iw+1?1:0,cutCount:cut.length,panelTop:fx(pre.panel?.y),panelLeft:fx(pre.panel?.x),panelW:fx(pre.panel?.w),inputTop:fx(pre.input?.y),inputLeft:fx(pre.input?.x),inputH:fx(pre.input?.h),resultsTop:fx(pre.results?.y),resultsH:fx(pre.results?.h),startTop:fx(post?.y),startBottom:fx(post?.bottom),backTop:fx(pre.back?.y),supplyTop:fx(pre.supply?.y)};
      if(cap){const nm=`budget117_${o.width}x${o.height}_${o.night?'night':'light'}_s${o.scale}_${state}`; await page.screenshot({path:join(cap,nm+'.png')}); await writeFile(join(cap,nm+'.json'),JSON.stringify(g,null,2));}
    };

    const combos=[];
    for(const width of WIDTHS)for(const night of [0,1])combos.push({width,height:width===390?844:width>=768?900:800,night,scale:1});
    for(const width of [320,1024])for(const night of [0,1])combos.push({width,height:width>=768?900:800,night,scale:2});
    for(const o of combos){
      await page.setViewportSize({width:o.width,height:o.height});
      await go({night:o.night,scale:o.scale,empty:0,direct:1,history:0});
      for(const state of ['empty','fits','closest']){
        if(state==='empty'){await T('budget-input').fill(''); await waitOffers(0);}
        else if(state==='fits'){await T('budget-input').fill('400'); await waitOffers(3);}
        else{await T('budget-input').fill('1'); await waitOffers(3); await page.waitForFunction(()=>/Faltan\s*\$/.test(document.querySelector('[data-testid="budget-offer-0"]')?.textContent||''));}
        await measure(o,state);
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
