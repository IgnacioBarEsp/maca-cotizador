import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRouteFixture,serveRouteFixture} from './web-route-fixture.mjs';

test('second option picker 117',{timeout:420000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),'second-117-'));
  let server,browser,origin,unexpected=0; const errors=[]; let cap=process.env.MACA_SECOND_CAPTURE_DIR||'';
  try{
    if(cap)await mkdir(cap,{recursive:true});
    const web=await buildRouteFixture(dir,{fixture:'Second117Fixture',wrapper:'Second117Fixture'});
    server=await serveRouteFixture(web); origin='http://127.0.0.1:'+server.address().port;
    const bp=typeof web?.path==='string'?web.path:(typeof web?.url==='string'&&web.url.startsWith('/')?web.url:'/');
    const baseUrl=origin+(bp.startsWith('/')?bp:'/'+bp);
    const url=o=>baseUrl+(baseUrl.includes('?')?'&':'?')+new URLSearchParams(Object.entries(o).filter(([,v])=>v!==undefined&&v!==null).map(([k,v])=>[k,String(v)])).toString();
    const {chromium}=await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
    browser=await chromium.launch({channel:'msedge',headless:true});
    const context=await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:800}});
    const page=await context.newPage();
    const requested=[];

    const attachPage=async p=>{
      p.setDefaultTimeout(5000);
      p.on('pageerror',e=>errors.push(String(e)));
      p.on('console',m=>{const t=m.type(); if(t==='error'||t==='warning')errors.push('console '+t+(t==='warning'?' '+m.text().slice(0,150):''));});
      await p.route('**/*',async route=>{
        const u=new URL(route.request().url());
        if(u.origin===origin){
          requested.push(u.href);
          if(u.pathname==='/favicon.ico')return route.fulfill({status:204});
          return route.continue();
        }
        if(u.protocol==='data:'||u.protocol==='blob:'||u.protocol==='about:')return route.continue();
        unexpected++; return route.abort();
      });
    };
    await attachPage(page);

    const T=id=>page.getByTestId(id);
    const fontsOn=async p=>{await p.evaluate(async()=>{await document.fonts.ready;});};
    const goOn=async(p,o,testid='editor-body')=>{await p.goto(url(o),{waitUntil:'load'}); await p.getByTestId(testid).waitFor(); await fontsOn(p); await p.waitForTimeout(180);};
    const go=o=>goOn(page,o);
    const roundNum=v=>typeof v==='number'&&Number.isFinite(v)?Math.round(v*100)/100:v;
    const roundRect=r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([kk,vv])=>[kk,roundNum(vv)])):roundNum(v)]));
    const captureOn=async(p,c,rects)=>{
      const name=`second-initial-${c.w}x${c.h}-${c.night?'night':'day'}-${c.scale}`;
      await p.screenshot({path:join(cap,name+'.png')});
      await writeFile(join(cap,name+'.json'),JSON.stringify(roundRect(rects),null,2));
    };
    const rectOfOn=async(p,id)=>{const l=p.getByTestId(id); await l.waitFor({state:'visible'}); return l.evaluate(el=>{const r=el.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height};});};
    const activeInfoOn=p=>p.evaluate(()=>{
      const d=document.querySelector('[data-testid="second-dialog"]');
      const a=document.activeElement;
      const t=a&&a.closest?a.closest('[data-testid]'):null;
      return {inside:!!(d&&a&&d.contains(a)),id:(a&&a.getAttribute('data-testid'))||(t?t.getAttribute('data-testid'):null)};
    });
    const assertTrapOn=async(p,key,tabs=10)=>{
      const expectIds=['second-close','second-row-a1','second-row-b1','second-blank']; const seen=new Set();
      let a=await activeInfoOn(p); if(a.inside&&a.id)seen.add(a.id);
      for(let i=0;i<tabs;i++){
        await p.keyboard.press(key);
        a=await activeInfoOn(p);
        assert.ok(a.inside,`keyboard focus escaped second-dialog after ${key} ${i+1}`);
        if(a.id)seen.add(a.id);
      }
      for(const id of expectIds)assert.ok(seen.has(id),`keyboard could not reach ${id}; reached ${[...seen].join(',')}`);
    };
    const dialogGoneOn=async p=>{
      await p.waitForFunction(()=>!document.querySelector('[data-testid="second-dialog"]'));
      assert.equal(await p.getByTestId('second-dialog').count(),0);
    };
    const dialogHiddenOn=async p=>{
      await p.waitForFunction(()=>{
        const el=document.querySelector('[data-testid="second-dialog"]'); if(!el)return true;
        const r=el.getBoundingClientRect(); const s=getComputedStyle(el);
        return s.display==='none'||s.visibility==='hidden'||r.width===0||r.height===0;
      });
      assert.equal(await p.getByTestId('second-dialog').isVisible().catch(()=>false),false);
    };
    const openPickerOn=async p=>{
      await p.getByTestId('editor-compare').click();
      const dlg=p.getByRole('dialog',{name:'Elige otra opción'});
      await dlg.waitFor({state:'visible'});
      assert.equal(await p.getByRole('dialog',{name:'Elige otra opción'}).count(),1); assert.equal(await dlg.getByTestId('second-dialog').count(),1);
      await p.getByTestId('second-dialog').waitFor({state:'visible'});
      await p.getByTestId('second-close').waitFor({state:'visible'});
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      await p.waitForFunction(()=>document.activeElement?.getAttribute('data-testid')==='second-close');
      await fontsOn(p); await p.waitForTimeout(80);
    };
    const visibleSecondRowsOn=p=>p.evaluate(()=>[...document.querySelectorAll('[data-testid^="second-row-"]')].filter(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none';}).map(e=>e.getAttribute('data-testid').slice('second-row-'.length)));
    const assertDefaultRows=async p=>{
      assert.deepEqual(await visibleSecondRowsOn(p),['a1','b1']);
      const a=await p.getByTestId('second-row-a1').innerText();
      const b=await p.getByTestId('second-row-b1').innerText();
      assert.match(a,/Aurora/); assert.match(a,/\$10\.40/);
      assert.match(b,/Brisa/); assert.match(b,/\$7\.80/);
      for(const id of ['second-row-a1','second-row-b1','second-blank']){
        const ok=await p.getByTestId(id).evaluate(el=>el.tagName==='BUTTON'||el.getAttribute('role')==='button');
        assert.ok(ok,`${id} should be a button`);
      }
      assert.match(await p.getByTestId('second-blank').innerText(),/Otra desde cero/);
    };
    const readControlOn=async(p,id)=>{
      const l=p.getByTestId(id); await l.waitFor({state:'visible'});
      return l.evaluate(el=>{
        if(el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT')return String(el.value);
        if(el.isContentEditable)return el.innerText;
        return String(el.getAttribute('aria-valuenow')??el.textContent??'').trim();
      });
    };
    const waitValueOn=async(p,id,v)=>{
      await p.getByTestId(id).waitFor({state:'visible'});
      await p.waitForFunction(([id,v])=>{
        const el=document.querySelector(`[data-testid="${id}"]`); if(!el)return false;
        let cur;
        if(el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT')cur=String(el.value);
        else if(el.isContentEditable)cur=el.innerText;
        else cur=String(el.getAttribute('aria-valuenow')??el.textContent??'').trim();
        return cur===v;
      },[id,v]);
      assert.equal(await readControlOn(p,id),v);
    };
    const readPriceOn=async p=>{const l=p.getByTestId('editor-total'); await l.waitFor({state:'visible'}); return (await l.innerText()).trim();};
    const waitPriceOn=async(p,v)=>{await p.getByTestId('editor-total').waitFor({state:'visible'}); await p.waitForFunction(v=>{const e=document.querySelector('[data-testid="editor-total"]'); if(!e)return false; const n=Number((e.textContent||'').replace(/[^0-9.]/g,'')); return Number.isFinite(n)&&Math.abs(n-Number(v))<0.005;},String(v));};
    const setDescOn=async(p,v)=>{const l=p.getByTestId('editor-description'); await l.waitFor({state:'visible'}); await l.fill(v);};
    const optionIdsOn=p=>p.evaluate(()=>[...document.querySelectorAll('[data-testid^="editor-option-"]')].map(e=>e.getAttribute('data-testid')));
    const waitSelectedOn=async(p,id)=>{
      await p.waitForFunction(id=>{
        const el=document.querySelector(`[data-testid="${id}"]`); if(!el)return false;
        const a=el.getAttribute('aria-selected'); if(a!==null)return a==='true';
        const pr=el.getAttribute('aria-pressed'); if(pr!==null)return pr==='true';
        if(el.hasAttribute('data-selected'))return el.getAttribute('data-selected')==='true';
        const c=el.getAttribute('aria-current'); if(c!==null)return c!=='false';
        return /(^|\s|_)(selected|active)(\s|$|_)/i.test(String(el.className||''));
      },id);
    };
    const waitFocusedOn=async(p,id)=>{await p.waitForFunction(id=>new Promise(r=>requestAnimationFrame(()=>r(document.activeElement?.getAttribute('data-testid')===id))),id);};
    const selectOptionOn=async(p,n)=>{await p.getByTestId('editor-option-'+n).click(); await waitSelectedOn(p,'editor-option-'+n);};
    const snapshotOn=async(p,count=2)=>{
      const snap=[];
      for(let i=0;i<count;i++){
        const id='editor-option-'+i;
        await selectOptionOn(p,i);
        snap.push({tab:id,label:(await p.getByTestId(id).innerText()).trim(),desc:await readControlOn(p,'editor-description'),price:await readPriceOn(p),qty:await p.getByTestId('editor-qty-0').count()?await readControlOn(p,'editor-qty-0'):null});
      }
      return snap;
    };
    const dispatchOn=(p,name)=>p.evaluate(n=>{document.dispatchEvent(new Event(n,{bubbles:true}));},name);
    const minTargetsOn=async(p,ids)=>{for(const id of ids){const r=await rectOfOn(p,id); assert.ok(r.width>=48&&r.height>=48,`${id} target ${r.width}x${r.height} < 48px`);}};
    const assertNoOverflowOn=async(p,w)=>{
      const o=await p.evaluate(()=>({doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,win:window.innerWidth}));
      assert.ok(o.doc<=o.win+1,`document horizontal overflow ${o.doc}>${o.win} at ${w}`);
      assert.ok(o.body<=o.win+1,`body horizontal overflow ${o.body}>${o.win} at ${w}`);
      const d=await p.getByTestId('second-dialog').evaluate(el=>({sw:el.scrollWidth,cw:el.clientWidth}));
      assert.ok(d.sw<=d.cw+2,`dialog horizontal overflow ${d.sw}>${d.cw} at ${w}`);
    };

    await go({});
    await openPickerOn(page);
    await assertDefaultRows(page);
    await assertTrapOn(page,'Tab');
    await assertTrapOn(page,'Shift+Tab');
    await page.keyboard.press('Escape');
    await dialogGoneOn(page);
    await waitFocusedOn(page,'editor-compare');
    assert.equal(await T('editor-option-1').count(),0);
    assert.equal(await T('editor-option-0').count(),0);
    assert.equal(await T('editor-compare').count(),1);
    await T('editor-compare').waitFor({state:'visible'});

    await go({});
    const initialResetDesc=await readControlOn(page,'editor-description');
    await setDescOn(page,initialResetDesc+' reset-117');
    await openPickerOn(page);
    await dispatchOn(page,'second-lock');
    await dialogHiddenOn(page);
    await dispatchOn(page,'second-unlock');
    await T('second-dialog').waitFor({state:'visible'});
    await T('second-close').waitFor({state:'visible'});
    await dispatchOn(page,'second-reset');
    await dialogGoneOn(page);
    await waitValueOn(page,'editor-description',initialResetDesc);
    assert.equal(await T('editor-option-1').count(),0);
    assert.equal(await T('editor-compare').count(),1);

    await go({});
    const firstDesc='Primera opción 117';
    await setDescOn(page,firstDesc);
    assert.equal(await readControlOn(page,'editor-description'),firstDesc);
    const firstPrice=await readPriceOn(page);
    const firstQty=await T('editor-qty-0').count()?await readControlOn(page,'editor-qty-0'):null;
    await openPickerOn(page);
    assert.deepEqual(await visibleSecondRowsOn(page),['a1','b1']);
    await page.keyboard.press('Tab');
    assert.equal((await activeInfoOn(page)).id,'second-row-a1');
    await page.keyboard.press('Enter');
    await dialogGoneOn(page);
    await waitSelectedOn(page,'editor-option-1');
    await waitFocusedOn(page,'editor-option-1');
    assert.deepEqual(await optionIdsOn(page),['editor-option-0','editor-option-1']);
    assert.equal(await T('editor-compare').count(),0);
    await waitValueOn(page,'editor-qty-0','2');
    await waitPriceOn(page,'10.4');
    const secondInitialDesc=await readControlOn(page,'editor-description');
    assert.notEqual(secondInitialDesc,firstDesc,'second option description inherited first');
    await selectOptionOn(page,0);
    assert.equal(await readControlOn(page,'editor-description'),firstDesc);
    assert.equal(await readPriceOn(page),firstPrice);
    if(firstQty!==null)assert.equal(await readControlOn(page,'editor-qty-0'),firstQty);
    await selectOptionOn(page,1);
    const secondDesc='Segunda opción 117';
    await setDescOn(page,secondDesc);
    await selectOptionOn(page,0);
    assert.equal(await readControlOn(page,'editor-description'),firstDesc);
    await selectOptionOn(page,1);
    assert.equal(await readControlOn(page,'editor-description'),secondDesc);
    const original=await snapshotOn(page,2);

    await waitSelectedOn(page,'editor-option-1');
    await T('editor-removeOpt').click();
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid^="editor-option-"]')].length===0);
    await T('editor-compare').waitFor({state:'visible'});
    await page.getByText('Opción retirada',{exact:true}).first().waitFor({state:'visible'});
    await T('editor-undo').waitFor({state:'visible'});
    await waitFocusedOn(page,'editor-undo');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid^="editor-option-"]')].length===2);
    assert.deepEqual(await optionIdsOn(page),['editor-option-0','editor-option-1']);
    await waitSelectedOn(page,'editor-option-1');
    await waitFocusedOn(page,'editor-option-1');
    assert.deepEqual(await snapshotOn(page,2),original);

    await selectOptionOn(page,0);
    await T('editor-removeOpt').click();
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid^="editor-option-"]')].length===0);
    await T('editor-compare').waitFor({state:'visible'});
    assert.equal(await readControlOn(page,'editor-description'),secondDesc);
    assert.equal(await readPriceOn(page),'$10.40');
    await page.getByText('Opción retirada',{exact:true}).first().waitFor({state:'visible'});
    await T('editor-undo').waitFor({state:'visible'});
    await waitFocusedOn(page,'editor-undo');
    await page.keyboard.press('Enter');
    await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid^="editor-option-"]')].length===2);
    assert.deepEqual(await optionIdsOn(page),['editor-option-0','editor-option-1']);
    await waitSelectedOn(page,'editor-option-0');
    await waitFocusedOn(page,'editor-option-0');
    assert.deepEqual(await snapshotOn(page,2),original);

    await go({});
    await openPickerOn(page);
    await T('second-blank').click();
    await dialogGoneOn(page);
    await waitSelectedOn(page,'editor-option-1');
    assert.deepEqual(await optionIdsOn(page),['editor-option-0','editor-option-1']);
    assert.equal(await T('editor-option-2').count(),0);
    assert.equal(await T('editor-compare').count(),0);
    assert.equal(await T('editor-qty-0').count(),0);

    await go({reject:1});
    await openPickerOn(page);
    await T('second-row-a1').click();
    const rejectedMessage = T('second-rejected');
    await rejectedMessage.waitFor({state:'visible'});
    assert.equal((await rejectedMessage.textContent())?.trim(),'Revisa los insumos');
    await T('second-blank').waitFor({state:'visible'});
    assert.equal(await page.evaluate(() => {
      const active = document.activeElement;
      return Boolean(active && active.closest('dialog,[role=dialog]'));
    }),true);
    assert.deepEqual(await optionIdsOn(page),[]);
    assert.equal(await T('second-dialog').isVisible(),true);
    await T('second-blank').click();
    await dialogGoneOn(page);
    await waitSelectedOn(page,'editor-option-1');
    assert.deepEqual(await optionIdsOn(page),['editor-option-0','editor-option-1']);

    await go({long:1,reject:1});
    await openPickerOn(page);
    const longRejectedRow = T('second-row-e24');
    await longRejectedRow.scrollIntoViewIfNeeded();
    await longRejectedRow.click();
    const longRejectedMessage = T('second-rejected');
    await longRejectedMessage.waitFor({state:'visible'});
    assert.equal((await longRejectedMessage.textContent())?.trim(),'Revisa los insumos');
    assert.ok(await longRejectedMessage.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const hit = document.elementFromPoint(x, y);
      const dialog = el.closest('dialog,[role="dialog"]');
      return r.width > 0 && r.height > 0 && r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight && dialog !== null && dialog.contains(el) && hit !== null && (hit === el || el.contains(hit)) && dialog.contains(hit);
    }));
    assert.deepEqual(await optionIdsOn(page),[]);
    assert.equal(await T('second-dialog').isVisible(),true);
    await page.keyboard.press('Escape');
    await dialogGoneOn(page);
    await go({empty:1});
    await openPickerOn(page);
    assert.deepEqual(await visibleSecondRowsOn(page),[]);
    assert.equal(await T('second-row-a1').count(),0);
    assert.equal(await T('second-row-b1').count(),0);
    await T('second-blank').waitFor({state:'visible'});
    assert.match(await T('second-blank').innerText(),/Otra desde cero/);
    await T('second-blank').click();
    await dialogGoneOn(page);
    await waitSelectedOn(page,'editor-option-1');
    assert.deepEqual(await optionIdsOn(page),['editor-option-0','editor-option-1']);
    assert.equal(await T('editor-qty-0').count(),0);

    await go({budget:1});
    await openPickerOn(page);
    assert.deepEqual(await visibleSecondRowsOn(page),['a1','b1']);
    assert.match(await T('second-row-a1').innerText(),/\$10\.40/);
    await page.keyboard.press('Tab');
    assert.equal((await activeInfoOn(page)).id,'second-row-a1');
    await page.keyboard.press('Enter');
    await dialogGoneOn(page);
    await waitSelectedOn(page,'editor-option-1');
    await waitPriceOn(page,'9');

    await go({long:1});
    await openPickerOn(page);
    const longRow=T('second-row-e24');
    for(let i=0;i<12&&!(await longRow.count());i++){
      await page.evaluate(()=>{
        const d=document.querySelector('[data-testid="second-dialog"]'); if(!d)return;
        const sc=[...d.querySelectorAll('*')].find(e=>{const s=getComputedStyle(e); return (s.overflowY==='auto'||s.overflowY==='scroll')&&e.scrollHeight>e.clientHeight+4;});
        const el=sc||d; el.scrollTop=el.scrollHeight;
      });
      await page.waitForTimeout(60);
    }
    await longRow.waitFor({state:'attached'});
    await longRow.scrollIntoViewIfNeeded();
    await longRow.click();
    await dialogGoneOn(page);
    await waitSelectedOn(page,'editor-option-1');
    assert.deepEqual(await optionIdsOn(page),['editor-option-0','editor-option-1']);

    const mh=w=>w===390?844:w>=768?900:800;
    const cases=[];
    for(const w of [320,360,390,768,850,851,911,912,1024,1160])for(const night of [false,true])cases.push({w,h:mh(w),night,scale:1});
    for(const w of [320,360,768])for(const night of [false,true])cases.push({w,h:mh(w),night,scale:2});
    for(const night of [false,true])cases.push({w:800,h:360,night,scale:1});
    for(const c of cases){
      const ctx=await browser.newContext({serviceWorkers:'block',viewport:{width:c.w,height:c.h},deviceScaleFactor:1});
      const mp=await ctx.newPage();
      try{
        await attachPage(mp);
        await goOn(mp,{night:c.night?1:0,scale:c.scale});
        await openPickerOn(mp);
        await mp.waitForTimeout(120);
        await assertNoOverflowOn(mp,c.w);
        await minTargetsOn(mp,['second-dialog','second-row-a1','second-row-b1','second-blank','second-close']);
        const rects={
          'second-dialog':await rectOfOn(mp,'second-dialog'),
          'second-row-a1':await rectOfOn(mp,'second-row-a1'),
          'second-row-b1':await rectOfOn(mp,'second-row-b1'),
          'second-blank':await rectOfOn(mp,'second-blank')
        };
        if(cap)await captureOn(mp,c,rects);
      }finally{await ctx.close().catch(()=>{});}
    }

    assert.ok(!requested.some(u=>/unsafe/i.test(u)),'unsafe photo was requested');
    assert.equal(unexpected,0);
    assert.deepEqual(errors,[]);
  }finally{
    if(browser)await browser.close().catch(()=>{});
    if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
    await rm(dir,{recursive:true,force:true});
  }
});
