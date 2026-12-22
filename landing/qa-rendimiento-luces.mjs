// Mide la landing en una luz: carga, reposo, scroll, cambio de apartado y cambio de luz. Solo usa CDP, así que sirve igual
// para Chrome de la PC (--remote-debugging-port) y para un teléfono (adb forward tcp:9333 localabstract:chrome_devtools_remote).
// Uso: node landing/qa-rendimiento-luces.mjs --origen http://localhost:8391 --puerto 9333 --luz atardecer [--movil] [--cpu 4]
// Abre su propia pestaña y la cierra; no toca las demás. Escribe un renglón JSON por ronda.
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : (process.argv[i + 1] ?? "").startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
const origen = arg("origen", "http://localhost:8391"), puerto = arg("puerto", "9333"), luz = arg("luz", "dia"), movil = arg("movil", false), cpu = +arg("cpu", 1);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// Chrome para Android no deja crear pestañas por CDP: se abre antes con «adb shell am start … -d <origen>/?sonda» y aquí se usa
// solo la que tenga esa dirección (--pestana sonda).
const marca = arg("pestana", "");
const pestana = marca ? (await fetch(`http://127.0.0.1:${puerto}/json/list`).then((r) => r.json())).find((t) => t.type === "page" && t.url.startsWith("http://localhost:") && t.url.includes(marca))
  : await fetch(`http://127.0.0.1:${puerto}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
if (!pestana) throw new Error("No encontré la pestaña de la sonda");
const ws = new WebSocket(pestana.webSocketDebuggerUrl.replace("localhost", "127.0.0.1"));
await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
let id = 0; const espero = new Map(), errores = [];
ws.onmessage = ({ data }) => { const m = JSON.parse(data);
  if (m.id) { const [r, x] = espero.get(m.id); espero.delete(m.id); m.error ? x(new Error(m.error.message)) : r(m.result); }
  if (m.method === "Runtime.exceptionThrown") errores.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 200)); };
const cdp = (method, params = {}) => new Promise((r, x) => { espero.set(++id, [r, x]); ws.send(JSON.stringify({ id, method, params })); });
const js = async (e) => { const r = await cdp("Runtime.evaluate", { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const medidas = async () => Object.fromEntries((await cdp("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
const tramo = async (accion, ms) => {
  await js("window.__q.length=0"); const a = await medidas(), cuadros = js(`new Promise(r=>{const f=[];let a=performance.now(),s=a;const k=()=>{const n=performance.now();f.push(n-a);a=n;n-s<${ms}?requestAnimationFrame(k):r(f)};requestAnimationFrame(k)})`);
  await accion(); const f = (await cuadros).slice(1), b = await medidas(), o = [...f].sort((x, y) => x - y), n = f.length, d = (k) => +(((b[k] - a[k]) * 1000) / n).toFixed(2);
  const q = await js("window.__q"), peor = q.sort((x, y) => y.d - x.d)[0];
  return { fps: Math.round((1000 * n) / f.reduce((x, y) => x + y, 0)), p95: Math.round(o[(n * 0.95) | 0]), msCuadro: d("TaskDuration"), estilo: d("RecalcStyleDuration"), peorTarea: peor ? `${peor.d} ${peor.s}` : 0 };
};
const r = { luz };
try {
  for (const d of ["Page", "Runtime", "Performance", "Network"]) await cdp(d + ".enable");
  if (movil) { await cdp("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 3, mobile: true }); await cdp("Emulation.setTouchEmulationEnabled", { enabled: true }); }
  if (cpu > 1) await cdp("Emulation.setCPUThrottlingRate", { rate: cpu });
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `window.__q=[];window.__lcp=0;window.__tbt=0;
    new PerformanceObserver(l=>l.getEntries().forEach(e=>{const s=[...e.scripts].sort((a,b)=>b.duration-a.duration)[0];__q.push({t:e.startTime|0,d:e.duration|0,s:s?s.sourceURL.split('/').pop().split('?')[0]+' '+(s.duration|0)+' (forzado '+(s.forcedStyleAndLayoutDuration|0)+')':'pintado'})})).observe({type:'long-animation-frame',buffered:true});
    new PerformanceObserver(l=>l.getEntries().forEach(e=>__tbt+=Math.max(0,e.duration-50))).observe({type:'longtask',buffered:true});
    new PerformanceObserver(l=>l.getEntries().forEach(e=>__lcp=e.startTime|0)).observe({type:'largest-contentful-paint',buffered:true});` });
  await cdp("Page.navigate", { url: `${origen}/?ambiente=${luz === "madrugada" ? "noche" : luz}&qa=${Date.now()}&${marca}` });
  for (let i = 0; i < 300 && !(await js("document.readyState==='complete'&&!!window.MacaApp").catch(() => false)); i++) await espera(100);
  await espera(11000);
  if (luz === "madrugada") { await js("window.MacaAtmosphere?.setFase('madrugada')"); await espera(3500); }
  r.carga = await js("({fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime|0,lcp:__lcp,tbt:__tbt|0,peores:__q.sort((a,b)=>b.d-a.d).slice(0,3).map(x=>x.t+'+'+x.d+' '+x.s),nodos:document.querySelectorAll('*').length})");
  r.reposo = await tramo(() => espera(100), 2000);
  const alto = await js("innerHeight"), ancho = await js("innerWidth");
  const baja = async () => { for (let i = 0; i < 2; i++) await cdp("Input.synthesizeScrollGesture", { x: ancho >> 1, y: (alto * 0.7) | 0, yDistance: -1600, speed: 1800, gestureSourceType: ancho < 680 ? "touch" : "mouse" }); };
  r.scroll = await tramo(baja, 2600); await js("scrollTo(0,0)"); await espera(500);
  r.apartados = {};
  for (const vuelta of [1, 2]) for (const v of ["como-pedir", "resenas", "nosotras", "home"]) { const t = await tramo(() => js(`document.querySelector('[data-switch-view="${v}"]').click()`), 1700); r.apartados[v + vuelta] = `${t.fps}fps ${t.peorTarea}`; }
  const otra = luz === "atardecer" ? "dia" : "atardecer";
  r.cambioLuz = await tramo(() => js(`document.querySelector('[data-atmosphere-option="${otra}"]').click()`), 3000);
  r.errores = errores;
} finally { if (!marca) await fetch(`http://127.0.0.1:${puerto}/json/close/${pestana.id}`).catch(() => {}); ws.close(); }
console.log(JSON.stringify(r, null, 1).replace(/\n\s{2,}/g, " "));
