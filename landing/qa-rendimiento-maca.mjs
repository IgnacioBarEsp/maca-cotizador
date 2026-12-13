import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = new URL(process.env.MACA_QA_ORIGIN || 'http://127.0.0.1:8090').origin;
const output = process.env.MACA_QA_OUTPUT || 'capturas/rendimiento-nosotras-sonido-codex';
const port = process.env.MACA_QA_PORT || '9230';
const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(response => response.json());
const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
let traceDone;
let sweepReached = false;
const pending = new Map();
const errors = [];
socket.addEventListener('message', ({ data }) => {
  const { id, result, error, method, params } = JSON.parse(data);
  if (id) {
    const { resolve, reject } = pending.get(id);
    pending.delete(id);
    if (error) reject(new Error(error.message));
    else resolve(result);
  }
  if (method === 'Tracing.tracingComplete') traceDone?.(params.stream);
  if (method === 'Runtime.bindingCalled' && params.name === 'macaQAReached') sweepReached = true;
  if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
  if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map(arg => arg.value || arg.description).join(' '));
  if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(`${params.entry.text} ${params.entry.url || ''}`.trim());
});

function send(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(expression, timeout = 15000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const value = await evaluate(expression);
    if (value) return value;
    await delay(50);
  }
  throw new Error('No se confirmó ' + expression);
}
async function visit(hash = '') {
  const search = '?qa-maca=' + Date.now();
  await send('Page.navigate', { url: origin + '/' + search + hash });
  await until(`location.search === ${JSON.stringify(search)} && document.readyState === 'complete' && !!window.MacaLandingsDebug && !MacaApp.getIntroState().active`);
  await evaluate('Promise.race([document.fonts.ready.then(() => true), new Promise(resolve => setTimeout(resolve, 1800))])');
}
async function viewport(width, height, deviceScaleFactor = 1) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: width < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: width < 600 });
}
const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });

async function screenshot(folder, name) {
  await mkdir(`${output}/${folder}`, { recursive: true });
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await writeFile(`${output}/${folder}/${name}.png`, Buffer.from(data, 'base64'));
}
async function click(selector) {
  const literal = JSON.stringify(selector);
  await until(`document.querySelector(${literal})?.getBoundingClientRect().width > 0`);
  await evaluate(`document.querySelector(${literal}).click(); true`);
}

async function curtainCheck() {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await viewport(width, height);
    await motion('no-preference');
    await visit();
    const nav = width === 390 ? '.mobile-view-dock' : '.view-nav';
    const running = "document.querySelector('#view-curtain').classList.contains('is-running')";
    for (const [selector, view, title, filename] of [
      [`${nav} [data-switch-view="como-pedir"]`, 'como-pedir', 'Cómo pedir y políticas', 'ramos-a-como-pedir'],
      [`${nav} [data-switch-view="nosotras"]`, 'nosotras', "Detrás de cada d'tallito", 'como-pedir-a-nosotras'],
      ['.brand-link', 'home', 'Nuestros ramos', 'nosotras-al-logo']
    ]) {
      await click(selector);
      await until(`${running} && document.querySelector('#curtain-title').textContent === ${JSON.stringify(title)} && document.querySelector('#curtain-petals').children.length > 0`);
      await delay(590);
      await screenshot('cortina', width + '-' + filename);
      if (view === 'como-pedir') {
        await click('#view-curtain');
        assert.equal(await evaluate(running), false);
      }
      await until(`document.body.dataset.activeView === '${view}' && !(${running})`);
    }
    await click(`${nav} [data-switch-view="home"]`);
    assert.equal(await evaluate(running), false);
    await click(`${nav} [data-switch-view="como-pedir"]`);
    await until(running);
    await click('#view-curtain');
    await evaluate('history.back(); true');
    await until(`document.body.dataset.activeView === 'home' && !(${running})`);
    await motion('reduce');
    await click(`${nav} [data-switch-view="nosotras"]`);
    await until(`document.body.dataset.activeView === 'nosotras' && !(${running})`);
    if (width === 1440) {
      await motion('no-preference');
      await evaluate("addEventListener('pageshow', event => { window.qaRestored = event.persisted; }, {once:true}); true");
      await click('.brand-link');
      await until(running);
      await send('Page.navigate', { url: 'about:blank' });
      await until("location.href === 'about:blank'");
      await evaluate('history.back(); true');
      await until(`document.body?.dataset.activeView === 'home' && !(${running})`);
      console.log('Historial entre documentos · regreso directo', await evaluate('window.qaRestored === true ? "(bfcache)" : "(navegación histórica)"'));
    }
    console.log(`Cortina ${width} · destinos, salto, historial, vista actual y movimiento reducido`);
  }
  await motion('no-preference');
}

function summarize(samples, wheel, positions, direction, trackEnd) {
  assert(wheel.length > 40, 'Chrome entregó menos eventos de rueda de los previstos');
  const first = wheel[0][0];
  const last = wheel.at(-1)[0] + 24;
  const duringWheel = samples.filter(([time]) => time >= first && time <= last);
  const finish = duringWheel.findIndex(([, y]) => direction > 0 ? y >= trackEnd : y <= 1);
  const active = finish === -1 ? duringWheel : duringWheel.slice(0, finish + 1);
  const gaps = active.slice(1).map((row, index) => row[0] - active[index][0]).sort((a, b) => a - b);
  const trajectory = positions.filter(([time]) => time >= first && time <= last);
  const reversals = trajectory.slice(1).filter((row, index) => (row[1] - trajectory[index][1]) * direction < -0.5);
  const ys = active.map(row => row[1]);
  const extrema = [Math.min(...ys), Math.max(...ys)];
  assert(extrema[0] < 120 && extrema[1] >= trackEnd - 120,
    `La rueda debe recorrer toda la pista. Rango ${extrema}, fin ${trackEnd}, eventos ${wheel.length}, dirección ${direction}`);
  return {
    p95Ms: Number(gaps[Math.ceil((gaps.length - 1) * .95)].toFixed(2)),
    over32: gaps.filter(gap => gap > 32).length,
    frames: gaps.length,
    wheelEvents: wheel.length,
    reversals: reversals.length,
    scrollMin: extrema[0],
    scrollMax: extrema[1],
    endTime: active.at(-1)[0]
  };
}

async function sweep(direction, trackEnd) {
  sweepReached = false;
  await evaluate(`(() => {
    const frames = [], wheel = [], positions = [];
    let id;
    let arrived = false;
    const scroll = () => positions.push([performance.now(), scrollY]);
    const input = event => wheel.push([performance.now(), event.deltaY, scrollY]);
    function frame(now) {
      frames.push([now, scrollY]);
      if (!arrived && ${direction > 0 ? 'scrollY >= ' + trackEnd : 'scrollY <= 1'}) {
        arrived = true;
        macaQAReached('');
      }
      id = requestAnimationFrame(frame);
    }
    addEventListener('wheel', input, {capture: true, passive: true});
    addEventListener('scroll', scroll, {passive: true});
    id = requestAnimationFrame(frame);
    window.finishMacaQA = () => {
      cancelAnimationFrame(id);
      removeEventListener('wheel', input, true);
      removeEventListener('scroll', scroll);
      delete window.finishMacaQA;
      return {frames, wheel, positions};
    };
    return true;
  })()`);
  const count = Math.ceil(trackEnd / 100) * 5;
  const start = performance.now();
  const deliveries = [];
  for (let index = 0; index < count && !sweepReached; index++) {
    const wait = start + index * 24 - performance.now();
    if (wait > 0) await delay(wait);
    if (sweepReached) break;
    deliveries.push(send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 670, y: 416, deltaX: 0, deltaY: 100 * direction }));
  }
  await Promise.all(deliveries);
  await delay(350);
  const data = await evaluate('finishMacaQA()');
  return { summary: summarize(data.frames, data.wheel, data.positions, direction, trackEnd), data, wheelCommands: deliveries.length };
}

async function traceStats(stream) {
  const chunks = [];
  let chunk;
  do {
    chunk = await send('IO.read', { handle: stream });
    chunks.push(chunk.base64Encoded ? Buffer.from(chunk.data, 'base64').toString() : chunk.data);
  } while (!chunk.eof);
  await send('IO.close', { handle: stream });
  const tracked = ['Layout', 'UpdateLayoutTree', 'Paint', 'RasterTask', 'FireAnimationFrame', 'EventDispatch'];
  const stats = Object.fromEntries(tracked.map(key => [key, { count: 0, ms: 0 }]));
  for (const event of JSON.parse(chunks.join('')).traceEvents) {
    if (event.ph !== 'X' || !stats[event.name]) continue;
    const stat = stats[event.name];
    stat.count++;
    stat.ms += event.dur / 1000;
  }
  for (const stat of Object.values(stats)) stat.ms = Number(stat.ms.toFixed(2));
  return stats;
}

async function measure(label) {
  await viewport(1440, 900);
  await send('Runtime.addBinding', { name: 'macaQAReached' });
  const results = {};
  for (const rate of [1, 4]) {
    await send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await visit('#como-pedir');
    await delay(650);
    const engine = await evaluate('MacaLandingsDebug.getFluidState().engine');
    const trackEnd = (await evaluate("MacaLandingsDebug.getSceneScrollRange('s4')")).endY;
    await send('Emulation.setCPUThrottlingRate', { rate });
    await send('Tracing.start', {
      categories: 'devtools.timeline,disabled-by-default-devtools.timeline',
      transferMode: 'ReturnAsStream'
    });
    const down = await sweep(1, trackEnd);
    const up = await sweep(-1, trackEnd);
    const stream = new Promise(resolve => { traceDone = resolve; });
    await send('Tracing.end');
    const trace = await traceStats(await stream);
    const gaps = [down, up].flatMap(({ data, summary: sweepSummary }) => {
      const start = data.wheel[0][0];
      const end = sweepSummary.endTime;
      const frames = data.frames.filter(([time]) => time >= start && time <= end);
      return frames.slice(1).map(([time], i) => time - frames[i][0]);
    }).sort((a, b) => a - b);
    const summary = {
      engine, p95Ms: Number(gaps[Math.ceil((gaps.length - 1) * .95)].toFixed(2)), frames: gaps.length,
      over32: gaps.filter(gap => gap > 32).length, reversals: down.summary.reversals + up.summary.reversals
    };
    results[rate] = { summary, down, up, trace };
    console.log(label, rate + '×', summary, trace, down.summary, up.summary);
    if (label === 'despues') {
      assert(summary.p95Ms <= (rate === 1 ? 20 : 34), 'Se superó la meta de tiempo por cuadro');
      assert.equal(summary.reversals, 0);
    }
  }
  await send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await mkdir(output, { recursive: true });
  await writeFile(`${output}/rendimiento-${label}.txt`, JSON.stringify(results));

  if (process.argv.includes('--referencias')) {
    await visit('#como-pedir');
    const end = (await evaluate("MacaLandingsDebug.getSceneScrollRange('s4')")).endY;
    for (const progress of [0, 0.10, 0.201, 0.28, 0.37, 0.526, 0.62, 0.756, 0.84, 0.976, 1]) {
      await evaluate(`scrollTo({top:${Math.round(end * progress)},behavior:'instant'}); true`);
      await delay(550);
      await screenshot(`comparacion-${label}`, String(Math.round(progress * 1000)).padStart(4, '0'));
    }
  }
}

async function scrollAt(y) {
  await evaluate(`scrollTo({top:${Math.round(y)},behavior:'instant'}); true`);
  await delay(390);
}

async function founderPhotos() {
  const images = '.founder-photo-crop img';
  await until(`[...document.querySelectorAll('${images}')].every(img => img.complete && img.naturalWidth)`);
  const photos = await evaluate(`[...document.querySelectorAll('${images}')].map(img => {
    const pixels = img.currentSrc.endsWith('-2x.webp') ? Number(img.dataset.nativeWidth) : Number(img.getAttribute('width'));
    const css = img.getBoundingClientRect().width;
    return { file: img.currentSrc.split('/').pop(), pixels, css, dpr: devicePixelRatio };
  })`);
  assert.equal(photos.length, 2);
  photos.forEach(({ pixels, css, dpr }) => {
    assert(css * dpr <= pixels + 0.5, 'El retrato excede el tamaño nativo');
  });
  return photos;
}

async function founderCaptures(width, height, folder, sampleOnly) {
  await visit('#nosotras');
  await until("document.querySelector('#view-nosotras').classList.contains('has-founder-motion')");
  const span = await evaluate("document.querySelector('.founder-track').offsetHeight - innerHeight");
  const positions = new Set([0, ...[.22,.31,.50,.57,.69,.80,.91,.995].map(g => Math.round(span * g))]);
  if (!sampleOnly) {
    for (let y = height / 2; y < span; y += height / 2) positions.add(Math.round(y));
  }
  for (const y of [...positions].sort((a,b) => a-b)) {
    await scrollAt(y);
    const state = await evaluate(`(() => {
      const panels = [...document.querySelectorAll('[data-founder-panel]')];
      const active = panels.filter(node => !node.inert);
      return {
        count: active.length,
        phase: active[0]?.getAttribute('aria-labelledby'),
        overflow: document.documentElement.scrollWidth > innerWidth,
        stickyY: document.querySelector('.founder-sticky').getBoundingClientRect().top,
        accessible: panels.every(node => node.inert === (node.getAttribute('aria-hidden') === 'true'))
      };
    })()`);
    assert(state.accessible && !state.overflow && state.count === 1 && Math.abs(state.stickyY) < 2);
    await screenshot(folder, `nosotras-${String(y).padStart(4, '0')}-${state.phase}`);
  }
  console.log(`${width} · ${positions.size} vistas de Nosotras`, await founderPhotos());
}

async function visualCheck() {
  const sampleOnly = process.argv.includes('--muestra');
  const only = Number(process.env.MACA_QA_WIDTH);
  for (const [width, height] of [[1440,900],[1280,800],[390,844]].filter(([width]) => !only || width === only)) {
    const folder = `${width}x${height}`;
    await viewport(width, height);
    await founderCaptures(width, height, folder, sampleOnly);
    if (sampleOnly) continue;

    await visit();
    assert(await evaluate(`document.querySelector('#catalogo').nextElementSibling.id === 'vitrina-3d'
      && document.querySelector('#vitrina-3d').nextElementSibling.id === 'home-nosotras'
      && document.querySelector('#home-nosotras-titulo').textContent === "Así se hace un d'tallito"
      && !document.querySelector('#view-home .workshop-photos')`));
    await evaluate("document.querySelector('#home-nosotras').scrollIntoView({block:'center',behavior:'instant'}); true");
    await until("document.querySelector('#home-nosotras img').complete");
    await delay(250);
    await screenshot(folder, 'inicio-dtallito');

    await visit('#como-pedir');
    // Teléfono (L-04, 13 dic): Cómo pedir va en flujo, sin pista ni capas inertes; se fotografía cada sección.
    if (width < 640) {
      assert.equal(await evaluate('MacaLandingsDebug.getFluidState().mode'), 'lite');
      for (const [selector, title] of [['.cp-layer-s1','azul'],['#pasos-reserva','pasos'],['.cp-s3-m1','ruta'],['.cp-s3-m4','tienda'],['#politicas-preguntas','politicas']]) {
        await evaluate("document.documentElement.classList.remove('cp-lite-snap'); true");
        await scrollAt(await evaluate(`scrollY + document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().top`));
        await evaluate("document.documentElement.classList.add('cp-lite-snap'); true");
        assert(!await evaluate("!!document.querySelector('.cp-master-track [inert]')"));
        await screenshot(folder, 'como-pedir-' + title);
      }
      continue;
    }
    const end = (await evaluate("MacaLandingsDebug.getSceneScrollRange('s4')")).endY;
    for (const [g, title] of [[.08,'azul'],[.37,'pasos'],[.6,'ruta'],[.84,'tienda'],[.976,'politicas']]) {
      await scrollAt(end * g);
      assert(await evaluate("document.querySelectorAll('.cp-layer:not([inert])').length === 1"));
      await screenshot(folder, 'como-pedir-' + title);
    }
  }
  if (!sampleOnly) {
    for (const [width, height, dpr] of [[1440,900,2],[390,844,3]]) {
      await viewport(width, height, dpr);
      await visit('#nosotras');
      const span = await evaluate("document.querySelector('.founder-track').offsetHeight - innerHeight");
      await scrollAt(span * .5);
      const photos = await founderPhotos();
      assert(photos.every(({file}) => file.endsWith('-2x.webp')));
      console.log(`Nitidez ${width} con DPR ${dpr}`, photos);
    }
  }
}

const wheel = (deltaY, x = 655, y = 430) => send('Input.dispatchMouseEvent', {
  type: 'mouseWheel', x, y, deltaX: 0, deltaY
});

async function snapCheck() {
  await viewport(1440,900);
  await visit('#como-pedir');
  const end = (await evaluate("MacaLandingsDebug.getSceneScrollRange('s4')")).endY;
  await scrollAt(end * .02);
  await wheel(20);
  await until('MacaLandingsDebug.getFluidState().snapActive');
  const was = await evaluate('scrollY');
  await wheel(100);
  await until('!MacaLandingsDebug.getFluidState().snapActive && MacaLandingsDebug.getFluidState().lastSnap.cancelled');
  await until(`scrollY > ${was} + 50`);
  console.log('Ajuste asistido · la rueda cancela el ajuste que ya estaba en curso');
}

async function trustedClick(selector) {
  const { x, y } = await evaluate(`(() => {
    const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return {x: rect.x + rect.width / 2, y: rect.y + rect.height / 2};
  })()`);
  await send('Input.dispatchMouseEvent', { type:'mousePressed', button:'left', clickCount:1, x, y });
  await send('Input.dispatchMouseEvent', { type:'mouseReleased', button:'left', clickCount:1, x, y });
}

async function soundCheck() {
  await viewport(1280, 800);
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.qaAudio = {starts: [], stops: 0, gains: [], attempts: []};
    const originalStart = AudioBufferSourceNode.prototype.start;
    const originalStop = AudioBufferSourceNode.prototype.stop;
    const originalRamp = AudioParam.prototype.linearRampToValueAtTime;
    const originalTarget = AudioParam.prototype.setTargetAtTime;
    AudioBufferSourceNode.prototype.start = function (...args) {
      qaAudio.starts.push(this.loop ? 'brisa' : window.qaCurrentCue);
      return originalStart.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      if (this.loop) qaAudio.stops++;
      return originalStop.apply(this, args);
    };
    AudioParam.prototype.linearRampToValueAtTime = function (value, ...args) {
      qaAudio.gains.push(value);
      return originalRamp.call(this, value, ...args);
    };
    AudioParam.prototype.setTargetAtTime = function (value, ...args) {
      if (value < 1) qaAudio.gains.push(value);
      return originalTarget.call(this, value, ...args);
    };
  ` });
  await visit('#como-pedir');
  const oldPreference = await evaluate("localStorage.getItem('maca_landing_sound_v1')");
  try {
    await evaluate("localStorage.setItem('maca_landing_sound_v1', 'false'); true");
    await visit('#como-pedir');
    for (let i = 0; i < 5; i++) { await wheel(100); await delay(35); }
    assert.deepEqual(await evaluate('qaAudio.starts'), []);
    assert.equal(await evaluate("performance.getEntriesByType('resource').filter(({ name }) => name.includes('/assets/sonidos/')).length"), 0);
    await scrollAt(0);
    await trustedClick('#sound-toggle');
    await until("document.querySelector('#sound-toggle').getAttribute('aria-pressed') === 'true'");
    await evaluate(`(() => {
      const play = MacaApp.playScrollCue;
      MacaApp.playScrollCue = (cue, marker) => {
        window.qaCurrentCue = cue;
        play(cue, marker);
      };
      return true;
    })()`);
    await delay(550);
    for (let i = 0; i < 9; i++) { await wheel(75); await delay(32); }
    await until("qaAudio.starts.includes('brisa')");
    await until("qaAudio.stops > 0");
    await delay(425);
    assert.equal(await evaluate("qaAudio.starts.filter(sound => sound === 'brisa').length"), 1);
    await until('!MacaLandingsDebug.getFluidState().snapActive');

    async function cueNear(section, local, cue) {
      await delay(225);
      await until('!MacaLandingsDebug.getFluidState().snapActive');
      const range = await evaluate(`MacaLandingsDebug.getSceneScrollRange('${section}')`);
      const y = range.startY + range.span * local;
      const before = await evaluate(`qaAudio.starts.filter(key => key === '${cue}').length`);
      await scrollAt(y - 70);
      await delay(460);
      assert(Math.abs(await evaluate('scrollY') - (y - 70)) < 3, 'Preparación del sonido ' + cue);
      for (let i = 0; i < 4; i++) { await wheel(39); await delay(32); }
      await until(`qaAudio.starts.filter(key => key === '${cue}').length > ${before}`);
    }
    await cueNear('s1', .58, 'caja');
    await cueNear('s1', .78, 'liston');
    assert(await evaluate("qaAudio.gains.includes(0.5)"), 'La brisa baja al sonar la caja o el listón');
    await cueNear('s2', .25, 'viaje-tarjeta');
    await cueNear('s2', .972, 'viaje-cierre');
    await cueNear('s3', .059, 'entrega-mapa');
    await cueNear('s3', .402, 'entrega-turnos');
    await cueNear('s3', .56, 'entrega-pago');
    await cueNear('s4', .76, 'politicas-folio');
    await delay(160);
    await click('.policy-faq-summary');
    await until("MacaApp.getSoundEventLog().some(({ moment, tag }) => moment === 'politicas-folio' && tag === 'acordeon-politicas')");
    const guideEvents = await evaluate("MacaApp.getSoundEventLog().filter(({ tag }) => tag.startsWith('como-pedir-') || tag === 'acordeon-politicas')");
    console.table(guideEvents.map(({ time, moment, file, tag }) => ({ time, moment, file, tag })));
    await delay(820);
    await until('!MacaLandingsDebug.getFluidState().snapActive');
    await scrollAt(0);
    await trustedClick('#sound-toggle');
    await until("document.querySelector('#sound-toggle').getAttribute('aria-pressed') === 'false'");
    const mutedCount = await evaluate('qaAudio.starts.length');
    for (let i = 0; i < 4; i++) { await wheel(60); await delay(30); }
    assert.equal(await evaluate('qaAudio.starts.length'), mutedCount);
    console.log('Sonido de la guía · silencio y carga voluntaria, caja, listón, brisa, viaje, entrega y políticas');

    const tagCues = `(() => {
      const play = MacaApp.playScrollCue;
      MacaApp.playScrollCue = (cue, marker) => { qaAudio.attempts.push(cue); window.qaCurrentCue = cue; play(cue, marker); };
      return true;
    })()`;
    async function enableNarration() {
      if (await evaluate("document.querySelector('#sound-toggle').getAttribute('aria-pressed') === 'true'")) {
        await trustedClick('#sound-toggle');
      }
      await trustedClick('#sound-toggle');
      await until("document.querySelector('#sound-toggle').getAttribute('aria-pressed') === 'true'");
    }
    await visit('#nosotras');
    await enableNarration();
    await evaluate(tagCues);
    await delay(420);
    for (let i = 0; i < 6; i++) { await wheel(65); await delay(34); }
    await until("qaAudio.starts.includes('lapiz')");

    await motion('reduce');
    await visit('#como-pedir');
    await enableNarration();
    await evaluate(tagCues);
    await delay(420);
    for (let i = 0; i < 5; i++) { await wheel(70); await delay(35); }
    assert(!await evaluate("qaAudio.starts.includes('brisa')"));
    async function staticCue(selector, cue) {
      const y = await evaluate(`scrollY + document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect().top - innerHeight * .46`);
      await scrollAt(y - 80);
      await delay(450);
      for (let i = 0; i < 4; i++) { await wheel(35); await delay(33); }
      await until(`qaAudio.starts.includes(${JSON.stringify(cue)})`);
    }
    await staticCue('.cp-step-slide:nth-child(2)', 'viaje-tarjeta');
    await staticCue('.cp-s3-m1', 'entrega-mapa');
    await staticCue('.cp-s3-m3', 'entrega-pago');
    await staticCue('.cp-policies-faq-wrap', 'politicas-folio');
    assert(!await evaluate("qaAudio.starts.includes('brisa')"));
    await visit('#nosotras');
    await enableNarration();
    await staticCue('#founder-mothers-day', 'firma');
    console.log('Nosotras y movimiento reducido · lápiz al dibujar y señales puntuales en el recorrido estático');

    // En el navegador real se comprueba que todas las tomas decodifican y que el último archivo se excluye.
    const pools = await evaluate(`(async () => {
      const result = {};
      for (const moment of ['roce-amplio', 'transicion', 'firma']) {
        MacaApp.clearSoundEventLog();
        for (let i = 0; i < 44; i++) {
          MacaApp.playSound(moment, { cooldownMs: 0 });
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        result[moment] = MacaApp.getSoundEventLog().filter(event => event.moment === moment).map(event => event.file);
      }
      return result;
    })()`);
    for (const [moment, count] of [['roce-amplio', 5], ['transicion', 5], ['firma', 4]]) {
      const files = pools[moment];
      assert.equal(new Set(files).size, count, moment);
      assert(files.every((file, index) => index === 0 || file !== files[index - 1]), moment);
    }
    await visit();
    await enableNarration();
    await click('#bouquet-grid .bouquet-card');
    await until("MacaApp.getSoundEventLog().some(({tag}) => tag === 'detalle-ramo')");
    await click('#dialog-close');
    await until("!document.querySelector('#ramo-dialog').open");
    await click('.view-nav [data-switch-view="resenas"]');
    const polaroid = '#polaroid-deck [data-open-proof]';
    await until(`document.querySelector(${JSON.stringify(polaroid)})?.getBoundingClientRect().width > 0`);
    await evaluate(`document.querySelector(${JSON.stringify(polaroid)}).scrollIntoView({block:'center',behavior:'instant'}); true`);
    await delay(160);
    await trustedClick(polaroid);
    await until("document.querySelector('#proof-dialog').open");
    await until("MacaApp.getSoundEventLog().some(({tag}) => tag === 'captura-resena')");
    const pair = await evaluate("MacaApp.getSoundEventLog().filter(({ tag }) => ['detalle-ramo', 'captura-resena'].includes(tag))");
    assert.deepEqual(pair.map(({ moment }) => moment), ['roce-amplio', 'roce-amplio']);
    assert.notEqual(pair[0].file, pair[1].file);
    console.log('Variantes · 5 para Ramos y Reseñas, 5 para cortina, 4 para firma. Sin tomas consecutivas repetidas.');
  } catch (error) {
    console.log('Estado de audio al fallar', await evaluate(`({scrollY, url:location.hash, enabled:MacaApp.scrollSoundsEnabled(), pressed:document.querySelector('#sound-toggle').getAttribute('aria-pressed'), ...qaAudio})`));
    throw error;
  } finally {
    await evaluate(`(() => {
      const value = ${JSON.stringify(oldPreference)};
      if (value === null) localStorage.removeItem('maca_landing_sound_v1');
      else localStorage.setItem('maca_landing_sound_v1', value);
    })()`);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await motion('no-preference');
  }
}

async function check3D() {
  await viewport(1280, 800);
  async function observeScan(beam) {
    await evaluate(`(() => {
      window.qaScan = new Set();
      const el = document.querySelector('${beam}');
      new MutationObserver(() => ['is-down','is-up'].forEach(name => {
        if (el.classList.contains(name)) qaScan.add(name);
      })).observe(el, {attributes:true,attributeFilter:['class']});
      return true;
    })()`);
  }
  async function loaded(slot, wrap) {
    const src = await until(`(() => {
      const model = document.querySelector('${slot} model-viewer');
      return model?.loaded && document.querySelector('${wrap}').classList.contains('is-ready') && model.getAttribute('src');
    })()`, 25000);
    assert.equal(new URL(src, origin).pathname, '/assets/3d-web-v2/lyla.glb');
    assert.deepEqual(await evaluate('[...qaScan]'), ['is-down','is-up']);
    await delay(470);
  }

  await visit();
  await until("!document.querySelector('#vitrina-3d').hidden");
  await observeScan('#showcase-scan-beam');
  await evaluate("document.querySelector('#vitrina-3d').scrollIntoView({block:'start',behavior:'instant'}); true");
  await loaded('#showcase-model-slot', '#showcase-model-wrap');
  await screenshot('regresion-3d', 'vitrina-lyla-1280x800');

  await visit();
  await observeScan('#dialog-scan-beam');
  const card = '#bouquet-grid [data-ramo-id="lyla"]';
  await until(`!!document.querySelector(${JSON.stringify(card)})`);
  await evaluate(`document.querySelector(${JSON.stringify(card)}).scrollIntoView({block:'center',behavior:'instant'}); true`);
  await click(card);
  await until("document.querySelector('#ramo-dialog').open && document.querySelector('#dialog-title').textContent === 'Lyla'");
  await delay(350);
  assert.equal(await evaluate("document.querySelector('#dialog-3d-toggle').textContent"), 'Ver en 3D');
  await click('#dialog-3d-toggle');
  await loaded('#dialog-3d-slot', '#dialog-3d-wrap');
  await screenshot('regresion-3d', 'detalle-lyla-1280x800');
  console.log('3D · Lyla y los dos recorridos de la línea dorada en la vitrina y en el detalle');
}

async function accessibilityCheck() {
  await viewport(1280,800);
  await visit('#nosotras');
  await evaluate("document.querySelector('.founder-index a:nth-child(2)').focus(); true");
  await send('Input.dispatchKeyEvent', {type:'rawKeyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await send('Input.dispatchKeyEvent', {type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  assert.equal(await evaluate("document.activeElement.getAttribute('href')"), '#taller-maca-titulo');
  await send('Input.dispatchKeyEvent', {type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});
  await send('Input.dispatchKeyEvent', {type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await until("document.activeElement.id === 'taller-maca-titulo' && !document.activeElement.closest('[inert]')");

  await motion('reduce');
  await viewport(390,844);
  await visit('#nosotras');
  assert(await evaluate(`(() => {
    const panels = [...document.querySelectorAll('[data-founder-panel]')];
    return panels.length === 4 && getComputedStyle(document.querySelector('.founder-sticky')).position !== 'sticky'
      && panels.every((el, i) => !el.inert && (!i || panels[i-1].getBoundingClientRect().bottom <= el.getBoundingClientRect().top));
  })()`));
  await evaluate("document.querySelector('#taller-maca').scrollIntoView({block:'center',behavior:'instant'}); true");
  await until("[...document.querySelectorAll('#taller-maca img')].every(img => img.complete && img.naturalWidth)");
  await screenshot('movimiento-reducido', 'nosotras-taller-390x844');
  await motion('no-preference');
  console.log('Nosotras · foco por teclado en El taller y cuatro capítulos en flujo con movimiento reducido');
}

try {
  await Promise.all(['Page', 'Runtime', 'Log'].map(domain => send(`${domain}.enable`)));
  if (process.argv.includes('--cortina')) await curtainCheck();
  const measureAt = process.argv.indexOf('--medir');
  if (measureAt >= 0) await measure(process.argv[measureAt + 1]);
  if (process.argv.includes('--visual')) await visualCheck();
  if (process.argv.includes('--snap')) await snapCheck();
  if (process.argv.includes('--accesibilidad')) await accessibilityCheck();
  if (process.argv.includes('--sonido')) await soundCheck();
  if (process.argv.includes('--3d')) await check3D();
} finally {
  socket.close();
  console.log('Errores de consola', [...new Set(errors)]);
  if (errors.length) process.exitCode = 1;
}
