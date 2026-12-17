import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildRouteFixture,serveRouteFixture} from './web-route-fixture.mjs';

const ROWS=`supply|Compras|Faltantes por periodo y existencias|bag
quotes|Mis cotizaciones|Borradores, enviadas y aceptadas|quote
stock|Flores e insumos|Precios habituales y de temporada|flower
catalog|Administrar ramos|Recetas y tamaños|list
manage|Mi página|Vitrina, ramos, fotos, reseñas y blog|storefront
season|Ventas por temporada|Cobros, promedio y ramos más vendidos|graph
workshopSettings|Ajustes del taller|Existencias y seguimiento de pedidos|gear
rules|Reglas y precios|Anticipo, turnos, zonas y referencias|gear
review|Pagos por revisar|Movimientos que necesitan revisión|wallet
dates|Fechas y promociones|Fechas especiales y días sin envío|cal
alerts|Avisos|Resumen del día y recordatorios|bell
people|Personas del taller|Acceso y permisos|people
bin|Papelera|Recuperar registros y pedidos cancelados|back
account|Mi cuenta|Iniciar sesión o crear cuenta|people
preferences|Preferencias|Apariencia, sonido, movimiento y PIN|gear
guide|Ayuda y recorrido|Recorridos, decisiones y supuestos|info`.trim().split('\n').map(s=>s.split('|'));
const IDS=ROWS.map(r=>r[0]);
const GH='https://api.github.com/repos/IgnacioBarEsp/maca-cotizador/releases?per_page=100&page=1';
const APK='Descargar APK para Android';
const vis=(a={})=>ROWS.filter(([id])=>(id!=='people'||a.admin)&&(id!=='bin'||a.hasBin!==false));
const sub=(r,a,p=0)=>r[0]==='account'&&a?'Ana Prueba':r[0]==='people'&&p>0?(p===1?'1 solicitud por aprobar':`${p} solicitudes por aprobar`):r[2];

async function settle(p){await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})));await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});await p.waitForTimeout(50);}
async function checkTitle(p){const l=p.getByTestId('more-title');await l.waitFor({state:'visible'});assert.equal((await l.textContent()).trim(),'Más');const k=await l.evaluate(e=>({t:e.tagName,r:e.getAttribute('role'),l:e.getAttribute('aria-level')}));assert.ok(k.t==='H1'||(k.r==='heading'&&k.l==='1'));await p.getByTestId('more-body').waitFor({state:'visible'});}
async function checkRows(p,exp,acc=null,pending=0,limited=false){
 const got=await p.locator('[data-testid]').evaluateAll(es=>es.map(e=>e.dataset.testid));
 assert.deepEqual(got.filter(id=>id.startsWith('more-')&&IDS.includes(id.slice(5))),exp.map(r=>'more-'+r[0]));
 for(const r of exp){const [id,t]=r,s=sub(r,acc,pending),l=p.getByTestId('more-'+id);await l.waitFor({state:'visible'});
  const x=await l.evaluate(e=>({r:e.getAttribute('role'),a:e.getAttribute('aria-label'),xs:[...e.querySelectorAll('*')].filter(n=>!n.children.length&&(n.textContent||'').trim()).map(n=>[n.textContent.trim(),n.getClientRects().length>0])}));
  const label=t+', '+s+(limited&&id==='manage'?', Requiere permiso para editar catálogo, precios y reglas':'');assert.equal(x.r,'button');assert.equal(x.a,label);assert.equal(await p.getByRole('button',{name:label,exact:true}).and(p.getByTestId('more-'+id)).count(),1);assert.ok(x.xs.some(v=>v[1]&&v[0]===t));assert.ok(x.xs.some(v=>v[1]&&v[0]===s));
 }
}
const acts=p=>p.evaluate(()=>document.body.dataset.actions||'');

test('more117',{timeout:300000},async()=>{
 const dir=await mkdtemp(join(tmpdir(),'more117-'));
 let server,browser,origin,mediaDir=process.env.MACA_WELCOME_MEDIA_DIR,captureDir=process.env.MACA_MORE_CAPTURE_DIR,api=0,unexpected=0;
 try{
  const web=await buildRouteFixture(dir,{fixture:'More117Fixture',wrapper:'More117Fixture'});
  server=await serveRouteFixture(web);origin='http://127.0.0.1:'+server.address().port;
  const {chromium}=await import(pathToFileURL(process.env.MACA_PLAYWRIGHT_MODULE).href);
  browser=await chromium.launch({channel:'msedge',headless:true});
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:800}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(req.url()===GH){api++;const ok=api>1;return route.fulfill({status:ok?200:503,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:ok?'[]':'{}'});}
   if(u.origin===origin){if(u.pathname==='/favicon.ico')return route.fulfill({status:204});if(u.pathname==='/flower.svg'&&mediaDir)return route.fulfill({path:join(mediaDir,'flower.svg'),contentType:'image/svg+xml'});return route.continue();}
   unexpected++;return route.abort('blockedbyclient');
  });
  const go=async q=>{await page.goto(origin+'/'+(q?'?'+q:''),{waitUntil:'load'});await settle(page);};

  await go('pending=4');await checkTitle(page);
  const guest=vis({admin:false,hasBin:true,pending:4});await checkRows(page,guest);
assert.equal(await page.getByTestId('more-people').count(),0);assert.equal(await acts(page),'');assert.equal(await page.getByText(/solicitud(?:es)? por aprobar/i).count(),0);assert.equal(await page.getByRole('button',{name:/solicitud(?:es)? por aprobar/i}).count(),0);
for(let i=0;i<guest.length;i++){
 const id=guest[i][0],l=page.getByTestId('more-'+id);
 if(!i){
  await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
  for(let t=0;t<80&&!(await page.evaluate(id=>document.activeElement?.dataset?.testid==='more-'+id,id));t++){await page.keyboard.press('Tab');await page.waitForFunction(()=>!!document.activeElement&&document.activeElement!==document.body);}
  await page.waitForFunction(id=>{const e=document.activeElement;if(!e||e.dataset.testid!=='more-'+id)return false;const s=getComputedStyle(e),c=s.outlineColor,a=c.startsWith('rgba(')?parseFloat(c.slice(c.lastIndexOf(',')+1)):1;return s.outlineStyle==='solid'&&s.outlineWidth==='3px'&&c!=='transparent'&&a>0;},id);
  const o=await l.evaluate(e=>{const s=getComputedStyle(e);return {focused:e===document.activeElement,style:s.outlineStyle,width:s.outlineWidth,color:s.outlineColor};});
  assert.equal(o.focused,true);assert.equal(o.style,'solid');assert.equal(o.width,'3px');assert.ok(o.color!=='transparent'&&(!o.color.startsWith('rgba(')||parseFloat(o.color.slice(o.color.lastIndexOf(',')+1))>0),'outline not visible');
  await page.keyboard.press('Enter');
 }else await l.click();
 const want=guest.slice(0,i+1).map(r=>r[0]).join(',');
 await page.waitForFunction(e=>document.body.dataset.actions===e,want);
}
  assert.equal(await acts(page),guest.map(r=>r[0]).join(','));assert.equal(api,0);
  const dl=page.getByRole('button',{name:APK,exact:true});
  await dl.click();await page.getByText(/No pudimos comprobar/).waitFor({state:'visible'});assert.equal(api,1);
  await dl.click();await page.getByText(/Todavía no hay/).waitFor({state:'visible'});assert.equal(api,2);

  const full=vis({admin:true,hasBin:true,pending:1});
 await go('admin=1&pending=1&account=1');await checkRows(page,full,'Ana Prueba',1);assert.equal(await acts(page),'');
  await page.getByTestId('more-people').click();await page.getByTestId('more-account').click();await page.waitForFunction(()=>document.body.dataset.actions==='people,account');
 await go('admin=1&pending=3&account=1');await checkRows(page,full,'Ana Prueba',3);assert.equal(await page.getByTestId('more-people').count(),1);
  await page.getByTestId('more-account').click();await page.waitForFunction(()=>document.body.dataset.actions==='account');

  await go('limited=1&bin=0');await checkRows(page,vis({admin:false,hasBin:false,pending:0}),null,0,true);
 for(const id of ['bin','people'])assert.equal(await page.getByTestId('more-'+id).count(),0);
  await page.getByTestId('more-manage').click();await page.waitForFunction(()=>document.body.dataset.actions==='catalogPermission');

  if(captureDir)await mkdir(captureDir,{recursive:true});
  const caps=[],vrows=vis({admin:false,hasBin:true,pending:0});
for(const [w,h,scale] of [[320,800,2],[320,800,1],[360,800,1],[1024,900,1],[1160,900,1]])for(const night of [0,1]){
   await page.setViewportSize({width:w,height:h});
   const q=new URLSearchParams();if(night)q.set('night','1');if(scale===2)q.set('scale','2');if(mediaDir)q.set('media','1');
   await go(q.toString());await checkTitle(page);await checkRows(page,vrows);
const loaded=await page.evaluate(async ids=>{await document.fonts.ready;const es=[document.querySelector(`[data-testid='more-title']`),...ids.map(id=>document.querySelector(`[data-testid='more-${id}']`))];return document.fonts.status==='loaded'&&es.every(e=>{if(!e)return false;const t=e.textContent||'';if(!t.trim())return false;const s=getComputedStyle(e);return document.fonts.check(`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`,t);});},vrows.map(r=>r[0]));assert.ok(loaded,'more117 fonts not loaded');
const m=await page.evaluate(ids=>{
    const vw=innerWidth,els=[...document.querySelectorAll('[data-testid^="more-"]')].filter(e=>e.dataset.testid!=='more-body');
    const boxes=ids.map(id=>{const e=document.querySelector(`[data-testid="more-${id}"]`),r=e.getBoundingClientRect();return {id,h:r.height};});
    const bad=els.filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left<-.5||r.right>vw+.5||e.scrollWidth>e.clientWidth+1)}).map(e=>e.dataset.testid);
    const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};};
    return {sw:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth),vw,bad,boxes,first:box(document.querySelector('[data-testid="more-supply"]')),title:box(document.querySelector('[data-testid="more-title"]'))};
   },vrows.map(r=>r[0]));
assert.ok(m.sw<=m.vw+.5);assert.deepEqual(m.bad,[]);for(const b of m.boxes)assert.ok(b.h>=48);
if(scale===1&&mediaDir){const r=w===320?{x:20,y:80.96875,width:280,height:100.765625}:w===360?{x:20,y:88.25,width:320,height:80.515625}:w===1024?{x:27,y:132.59375,width:461,height:89.21875}:w===1160?{x:95,y:132.59375,width:461,height:92.15625}:null;assert.ok(r);assert.ok(Math.abs(m.first.x-r.x)<=.5&&Math.abs(m.first.y-r.y)<=.5&&Math.abs(m.first.width-r.width)<=.5&&Math.abs(m.first.height-r.height)<=.5,`${w} first ${JSON.stringify(m.first)}`);}
   caps.push({viewport:`${w}x${h}${scale===2?'@2':''}-${night?'night':'day'}`,first:m.first,title:m.title});
   const tag=`more117-${w}x${h}${scale===2?'-scale2':''}-${night?'night':'day'}`;
   await page.screenshot(captureDir?{path:join(captureDir,tag+'-top.png')}:{});
   await page.evaluate(()=>{for(let n=document.querySelector('[data-testid="more-body"]');n;n=n.parentElement)if(n.scrollHeight>n.clientHeight+1)n.scrollTop=n.scrollHeight;window.scrollTo(0,document.documentElement.scrollHeight);});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const ab=await dl.boundingBox();assert.ok(ab&&ab.width>0&&ab.height>0&&ab.x>=-.5&&ab.y>=-.5&&ab.x+ab.width<=w+.5&&ab.y+ab.height<=h+.5,`${w}x${h} Android ${JSON.stringify(ab)}`);
await page.screenshot(captureDir?{path:join(captureDir,tag+'-bottom.png')}:{});
  }
   await page.setViewportSize({width:360,height:800});await go('');
   const classic=await page.addStyleTag({content:`:has(> [data-testid='more-body']){width:344px!important}`});
   await page.waitForFunction(()=>{const b=document.querySelector(`[data-testid='more-body']`);if(!b)return false;const p=b.parentElement.getBoundingClientRect(),r=b.getBoundingClientRect();return Math.abs(p.width-344)<=.5&&Math.abs(r.width-304)<=.5&&Math.abs(r.left-p.left-20)<=.5&&Math.abs(p.right-r.right-20)<=.5;},undefined,{timeout:3000});
   const classicRect=await page.evaluate(()=>{const b=document.querySelector(`[data-testid='more-body']`);const p=b.parentElement.getBoundingClientRect(),r=b.getBoundingClientRect();return {bw:r.width,left:r.left-p.left,right:p.right-r.right};});
   assert.ok(Math.abs(classicRect.bw-304)<=.5&&Math.abs(classicRect.left-20)<=.5&&Math.abs(classicRect.right-20)<=.5,JSON.stringify(classicRect));
   await classic.evaluate(el=>el.remove());
    for(const [w,ew] of [[850,760],[851,803],[911,863],[912,408],[1024,461]]){
      await page.setViewportSize({width:w,height:900});
      await go('');
      const rs=await page.evaluate(()=>{
        const a=document.querySelector(`[data-testid='more-supply']`).getBoundingClientRect(),
          b=document.querySelector(`[data-testid='more-quotes']`).getBoundingClientRect();
        return {sx:a.x,sy:a.y,sw:a.width,sr:a.right,sb:a.bottom,qx:b.x,qy:b.y,ql:b.left,qt:b.top};
      });
      assert.ok(Math.abs(rs.sw-ew)<=.5,`${w} width ${ew}: `+JSON.stringify(rs));
      if(w<912){
        assert.ok(Math.abs(rs.sx-rs.qx)<=.5,`${w} same x: `+JSON.stringify(rs));
        assert.ok(rs.qt>=rs.sb-.5,`${w} stacked: `+JSON.stringify(rs));
      }else{
        assert.ok(Math.abs(rs.sy-rs.qy)<=.5,`${w} same y: `+JSON.stringify(rs));
        assert.ok(Math.abs(rs.ql-rs.sr-48)<=.5,`${w} gap 48: `+JSON.stringify(rs));
      }
    }
   if(captureDir)await writeFile(join(captureDir,'more117-boxes.json'),JSON.stringify(caps,null,2));
  assert.equal(api,2);assert.equal(unexpected,0);assert.deepEqual(errors,[]);
 }finally{
  if(browser)await browser.close().catch(()=>{});
  if(server)await new Promise(res=>{try{server.close(()=>res());server.closeAllConnections?.();}catch{res()}});
  await rm(dir,{recursive:true,force:true});
 }
});
