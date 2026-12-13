import { mkdir, readdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const origin = 'http://127.0.0.1:8090';
const output = process.env.MACA_QA_OUTPUT || 'capturas/como-pedir-codex';
const port = process.env.MACA_QA_PORT || '9229';
const tabs = await fetch(`http://127.0.0.1:${port}/json/list`).then(response => response.json());
const socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let sequence = 0;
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
  if (method === 'Runtime.exceptionThrown') {
    const detail = params.exceptionDetails;
    errors.push([detail.text, detail.exception?.description, detail.url].filter(Boolean).join(' · '));
  }
  if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map(arg => arg.value || arg.description).join(' '));
  if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(`${params.entry.text} ${params.entry.url || ''}`.trim());
});

function send(method, params = {}) {
  const id = ++sequence;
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
async function until(expression, timeout = 8000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const value = await evaluate(expression);
    if (value) return value;
    await delay(65);
  }
  throw new Error(`Tiempo agotado: ${expression}`);
}

async function viewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: width < 600 });
}

async function route(hash) {
  await send('Page.navigate', { url: `${origin}/?qa=${Date.now()}${hash}` });
  await until(`document.readyState === 'complete' && !!window.MacaLandingsDebug`, 20000);
  await evaluate('Promise.race([document.fonts.ready.then(() => true), new Promise(resolve => setTimeout(resolve, 2000))])');
  if (hash === '#como-pedir') await until('!window.MacaApp?.getIntroState().active');
}

async function scroll(y) {
  await evaluate(`window.scrollTo({top:${y},behavior:'instant'}); true`);
  await delay(36);
  await until(`Math.abs(scrollY - ${y}) < 3 && (() => { const p = MacaLandingsDebug.getComoPedirProgress(); return !p || Math.abs(p.g - p.targetG) < .00026 })()`);
}

async function capture(folder, name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await writeFile(`${output}/${folder}/${name}.png`, Buffer.from(data, 'base64'));
}

const sizes = [[1440, 900], [1280, 800], [414, 896], [390, 844], [360, 740]];
const padded = number => String(Math.round(number)).padStart(5, '0');
const displayState = `(() => {
  const [track, sticky, faq] = ['.cp-master-track','.cp-master-sticky','.cp-policies-faq-wrap'].map(selector => document.querySelector(selector));
  const box = sticky.getBoundingClientRect();
  const visible = element => getComputedStyle(element).visibility === 'visible' && Number(getComputedStyle(element).opacity) > .01;
  return {
    y: scrollY,
    g: MacaLandingsDebug.getComoPedirProgress().g,
    bg: getComputedStyle(document.body).backgroundColor,
    wide: document.documentElement.scrollWidth > innerWidth,
    sticky: [getComputedStyle(sticky).position, Math.round(box.top), Math.round(box.height)],
    track: Math.round(scrollY + track.getBoundingClientRect().bottom - innerHeight),
    faq: Math.round(scrollY + faq.getBoundingClientRect().top),
    faqTitleTop: Math.round(document.querySelector('#cp-faq-title').getBoundingClientRect().top),
    layers: [...track.querySelectorAll('.cp-layer')].filter(visible).map(el => el.dataset.cpLayer),
    active: [...track.querySelectorAll('.cp-layer:not([inert])')].map(el => el.dataset.cpLayer),
    words: [...track.querySelectorAll('.cp-pay-word')].filter(el => visible(el) && visible(el.closest('.cp-s3-moment')) && visible(el.closest('.cp-layer'))).map(el => el.textContent.trim()),
    hiddenMismatch: [...track.querySelectorAll('[data-cp-interactive]')].some(el => el.inert !== (el.getAttribute('aria-hidden') === 'true'))
  };
})()`;

// Cómo pedir ligera (L-07, 13 dic): en teléfono no hay pista; la guía va en flujo y sin «Seis tiempos clave».
const liteState = `(() => {
  const top = selector => Math.round(scrollY + document.querySelector(selector).getBoundingClientRect().top);
  return {
    mode: MacaLandingsDebug.getFluidState().mode,
    wide: document.documentElement.scrollWidth > innerWidth,
    sticky: getComputedStyle(document.querySelector('.cp-master-sticky')).position,
    s4: getComputedStyle(document.querySelector('.cp-layer-s4')).display,
    snap: getComputedStyle(document.documentElement).scrollSnapType,
    hero: top('.cp-layer-s1'), steps: top('#pasos-reserva'), where: top('#horarios-envios'), faq: top('#politicas-preguntas'),
    hidden: [...document.querySelectorAll('.cp-step-slide, .cp-s3-moment, .cp-pay-word')].filter(el => getComputedStyle(el).visibility !== 'visible').length,
    keys: document.querySelectorAll('.cp-lite-keys li').length,
    inert: !!document.querySelector('.cp-master-track [inert]')
  };
})()`;

async function liteSnapshots(width, height, folder) {
  const state = await evaluate(liteState);
  assert.equal(state.mode, 'lite', `${folder}: debía ir en modo ligero`);
  assert(!state.wide, `${folder}: desborde horizontal`);
  assert.equal(state.sticky, 'static');
  assert.equal(state.s4, 'none', `${folder}: «Seis tiempos clave» no va en teléfono`);
  assert(state.snap.includes('y'), `${folder}: sin paradas de scroll`);
  assert(state.hero < state.steps && state.steps < state.where && state.where < state.faq, `${folder}: secciones fuera de orden`);
  assert(state.faq < height * 6.5, `${folder}: la guía mide ${(state.faq / height).toFixed(1)} pantallas antes de las preguntas`);
  assert.equal(state.hidden, 0);
  assert.equal(state.keys, 6, `${folder}: faltan las seis cifras sobre las preguntas`);
  assert(!state.inert);
  for (const [selector, name] of [['.cp-layer-s1', '01-portada'], ['#pasos-reserva', '02-pasos'], ['#horarios-envios', '03-donde-y-cuando'],
    ['.cp-s3-m3', '04-pagos'], ['#politicas-preguntas', '05-preguntas']]) {
    await evaluate(`document.documentElement.classList.remove('cp-lite-snap'); document.querySelector('${selector}').scrollIntoView({block:'start',behavior:'instant'}); document.documentElement.classList.add('cp-lite-snap'); true`);
    await delay(420);
    assert(await evaluate(`[...document.querySelectorAll('.cp-step-slide, .cp-s3-moment, .policy-group')].filter(el => {
      const box = el.getBoundingClientRect();
      return box.top < innerHeight * .8 && box.bottom > 0;
    }).every(el => Number(getComputedStyle(el).opacity) > .99)`), `${folder} ${name}: algo visible quedó transparente`);
    await capture(folder, `ligera-${name}`);
  }
  console.log(`${folder} · modo ligero: ${(state.faq / height).toFixed(1)} pantallas hasta las preguntas, cinco capturas`);
}

async function snapshots() {
  const only = Number(process.env.MACA_QA_WIDTH);
  for (const [width, height] of sizes.filter(([width]) => !only || width === only)) {
    const folder = `${width}x${height}`;
    await mkdir(`${output}/${folder}`, { recursive: true });
    await viewport(width, height);
    await route('#como-pedir');
    if (width < 640) {
      await liteSnapshots(width, height, folder);
      continue;
    }
    await scroll(0);
    const start = await evaluate(displayState);
    const transitionPositions = [.198, .278, .363, .447, .523, .527, .532, .598, .61, .704, .72, .734, .75, .762, .781, .798, .865, .949, .978, 1];
    const pictures = new Set(transitionPositions.map(g => Math.round(start.track * g)));
    const max = await evaluate('document.documentElement.scrollHeight - innerHeight');
    const last = Math.min(max, start.faq + Math.round(height * 1.35));
    if (!process.argv.includes('--muestra')) {
      for (let y = 0; y < last; y += height / 2) pictures.add(Math.round(y));
    }
    pictures.add(last);
    const previous = new Map((await readdir(`${output}/${folder}`)).filter(file => /^\d{5}-.*\.png$/.test(file))
      .map(file => [Number(file.slice(0, 5)), file.slice(0, -4)]));
    previous.forEach((_, y) => pictures.add(y));
    const introOnly = process.argv.includes('--solo-intro');
    const states = [];
    for (const y of [...pictures].sort((a, b) => a - b)) {
      if (y > max || (introOnly && y > start.track * 0.219)) continue;
      await scroll(y);
      if (y >= start.faq - height * 0.4) await delay(310);
      const state = await evaluate(displayState);
      assert(!state.wide, `${folder} x ${y}: desborde horizontal`);
      assert(!state.hiddenMismatch, `${folder} x ${y}: inert y aria-hidden difieren`);
      assert(state.words.length <= 1, `${folder} x ${y}: se superpusieron formas de pago`);
      if (y < start.track) {
        assert.deepEqual(state.sticky, ['sticky', 0, height]);
        assert(state.layers.length >= 1);
      }
      if (y === start.track) assert(state.faqTitleTop < height / 2, `${folder}: hueco entre cifras y preguntas`);
      await capture(folder, previous.get(y) || `${padded(y)}-${state.layers.join('') || 'preguntas'}`);
      states.push(state);
    }
    if (introOnly) {
      console.log(`${folder} · ${states.length} capturas de la entrada actualizadas`);
      continue;
    }
    for (const g of [0.89, 0.75, 0.58, 0.39, 0.15, 0]) {
      const y = Math.round(start.track * g);
      await scroll(y);
      const reverse = await evaluate(displayState);
      assert(Math.abs(reverse.g - g) < .001);
      if (g === 0) assert.deepEqual(reverse.layers, ['s1']);
    }
    console.log(`${folder} · ${states.length} capturas y seis paradas en reversa`);
  }
}

async function key(name, shift = false) {
  const codes = { Tab: 9, Enter: 13, Escape: 27, ArrowLeft: 37, ArrowRight: 39 };
  const params = { key: name, code: name, windowsVirtualKeyCode: codes[name], modifiers: shift ? 8 : 0 };
  await send('Input.dispatchKeyEvent', name === 'Enter' ? { ...params, type: 'keyDown', text: '\r' } : { ...params, type: 'rawKeyDown' });
  await send('Input.dispatchKeyEvent', { ...params, type: 'keyUp' });
}

async function focused(selector) {
  try {
    await until(`document.activeElement.matches(${JSON.stringify(selector)}) && !document.activeElement.closest('[inert]')`, 2500);
  } catch (error) {
    const focus = await evaluate(`({ y: scrollY, id: document.activeElement.id, tag: document.activeElement.tagName })`);
    throw new Error(`${error.message} · foco actual ${JSON.stringify(focus)}`, { cause: error });
  }
}

async function tabTo(selector, shift = false) {
  await key('Tab', shift);
  await focused(selector);
}

async function click(selector) {
  await until(`!!document.querySelector(${JSON.stringify(selector)})`);
  await evaluate(`document.querySelector(${JSON.stringify(selector)}).click(); true`);
}

async function keyboardAndMotion() {
  await viewport(1280, 800);
  await route('#como-pedir');
  await until(`MacaLandingsDebug.getFluidState().engine !== 'none'`);
  await evaluate(`document.querySelector('.cp-s1-actions a').focus(); true`);
  await tabTo('.cp-s1-actions a:last-child');
  await tabTo('#guia-pasos-titulo');
  await tabTo('.cp-step-sub a');
  await tabTo('[data-jump-step="1"]');
  await tabTo('[data-jump-step="2"]');
  await key('Enter');
  await until(`MacaLandingsDebug.getComoPedirProgress().activeStep === 2`);
  await tabTo('[data-jump-step="3"]');
  await key('Enter');
  await until(`MacaLandingsDebug.getComoPedirProgress().activeStep === 3`);
  await tabTo('[data-jump-step="4"]');
  await key('Enter');
  await until(`MacaLandingsDebug.getComoPedirProgress().activeStep === 4`);
  await tabTo('.cp-s3-m1 h3');
  await tabTo('.cp-s3-m2 h3');
  await key('ArrowRight');
  await until(`MacaLandingsDebug.getComoPedirProgress().p3 > .44`);
  await key('ArrowLeft');
  await until(`MacaLandingsDebug.getComoPedirProgress().p3 < .37`);
  await tabTo('.cp-s3-m3 h3');
  await key('ArrowLeft');
  await key('ArrowLeft');
  assert.deepEqual((await evaluate(displayState)).words, ['Efectivo.']);
  await key('ArrowRight');
  assert.deepEqual((await evaluate(displayState)).words, ['Transferencia.']);
  await key('ArrowRight');
  assert.deepEqual((await evaluate(displayState)).words, ['Tarjeta.']);
  await tabTo('.cp-s3-m4 h3');
  await tabTo('.cp-s3-actions a:first-child');
  await tabTo('.cp-s3-actions a:last-child');
  assert(await evaluate(`document.querySelector('.cp-s3-actions a:first-child').href.startsWith('https://') && document.activeElement.href.startsWith('https://wa.me/')`));
  await tabTo('#politicas-titulo');
  await tabTo('#cp-faq-title');
  await tabTo('.policy-faq-summary');
  await key('Enter');
  await until('document.activeElement.parentElement.open');
  await tabTo('#cp-faq-title', true);
  await tabTo('#politicas-titulo', true);
  console.log('Teclado · Tab, Mayús+Tab, Enter y flechas en la guía y las preguntas');

  await route('#como-pedir');
  const track = (await evaluate(displayState)).track;
  const wheel = deltaY => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 620, y: 380, deltaX: 0, deltaY });
  await scroll(Math.round(track * 0.093));
  await wheel(18);
  await until(`MacaLandingsDebug.getFluidState().lastSnap?.dir === "next" && !MacaLandingsDebug.getFluidState().snapActive`);
  assert(Math.abs((await evaluate(displayState)).g - 0.112) < .004);
  await scroll(Math.round(track * 0.13));
  await wheel(-18);
  await until(`MacaLandingsDebug.getFluidState().lastSnap?.dir === "current" && !MacaLandingsDebug.getFluidState().snapActive`);
  assert(Math.abs((await evaluate(displayState)).g - 0.112) < .004);
  console.log('Rueda · ajuste asistido por arriba del 70 % y por debajo del 30 %');

  const frames = await evaluate(`new Promise(resolve => {
    const samples = [];
    let started, previous;
    const span = document.querySelector('.cp-master-track').offsetHeight - innerHeight;
    function frame(now) {
      started ??= now;
      if (previous) samples.push(now - previous);
      previous = now;
      scrollTo({ top: (now - started) / 2600 * span, behavior: "instant" });
      if (now - started < 2600) requestAnimationFrame(frame);
      else resolve(samples);
    }
    requestAnimationFrame(frame);
  })`);
  frames.sort((a,b) => a - b);
  console.log(`Cadencia · mediana ${frames[Math.floor(frames.length / 2)].toFixed(1)} ms, p95 ${frames[Math.floor(frames.length * .95)].toFixed(1)} ms`);

  // Teléfono (L-07): un deslizamiento fuerte con inercia se queda antes de las preguntas.
  await viewport(390, 844);
  await route('#como-pedir');
  assert.equal(await evaluate(`MacaLandingsDebug.getFluidState().mode`), 'lite');
  // Deslizamiento rápido con el dedo (300 px en ~20 ms) y inercia; synthesizeScrollGesture táctil no mueve
  // la página en Chrome sin pantalla, así que se mandan los toques a mano.
  const fling = async () => {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 700 }] });
    for (const y of [550, 400]) {
      await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 195, y }] });
      await delay(10);
    }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await delay(2200);
  };
  await fling();
  const flick = await evaluate(liteState);
  const afterFlick = await evaluate('scrollY');
  assert(afterFlick > 0, 'Móvil · el deslizamiento no movió la página');
  assert(afterFlick <= flick.steps + 2, `Móvil · el primer deslizamiento fuerte pasó de los pasos (${afterFlick} > ${flick.steps})`);
  await fling();
  assert(await evaluate('scrollY') <= flick.where + 2, 'Móvil · el segundo deslizamiento fuerte pasó de «Dónde y cuándo»');
  console.log(`Móvil · deslizamiento fuerte: se detuvo en ${afterFlick} px (pasos ${flick.steps}, dónde y cuándo ${flick.where})`);
  await evaluate(`scrollTo({top:0,behavior:'instant'}); true`);
  await delay(300);
  await evaluate(`document.querySelector('.cp-s1-actions a:last-child').click(); true`);
  await until(`Math.abs(document.querySelector('#politicas-preguntas').getBoundingClientRect().top) < 4`);
  console.log('Móvil · «Ir a políticas» llega a «Políticas y preguntas»');

  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  await motion('reduce');
  await until(`getComputedStyle(document.querySelector('.cp-master-sticky')).position === 'static' && !document.querySelector('.cp-master-track [inert]')`);
  await viewport(1024, 768);
  await route('#como-pedir');
  assert(await evaluate(`(() => {
    const sections = [...document.querySelectorAll('.cp-layer')];
    return sections.length === 4 && sections.every((el, i) => getComputedStyle(el).position === 'relative' &&
      (!i || sections[i - 1].getBoundingClientRect().bottom <= el.getBoundingClientRect().top + 1));
  })()`));
  assert(await evaluate(`[...document.querySelectorAll('.cp-pay-word, .cp-step-slide')].every(el => getComputedStyle(el).visibility === 'visible')`));
  await mkdir(`${output}/movimiento-reducido`, { recursive: true });
  for (const [selector, name] of [['.cp-layer-s1', '01-azul'], ['.cp-step-slide', '02-pasos'], ['.cp-s3-m2', '03-turnos-y-pagos'], ['.cp-layer-s4', '04-politicas']]) {
    await evaluate(`document.querySelector('${selector}').scrollIntoView({block:'start',behavior:'instant'}); true`);
    await capture('movimiento-reducido', `1024x768-${name}`);
  }
  await motion('no-preference');
  console.log('Movimiento reducido · cuatro secciones en flujo y todos los pasos disponibles');
}

async function regression() {
  // Los ramos se apagan desde ramos.json con "habilitado": false (Ignacio, 10 dic): la cuenta esperada sale de ahí y no
  // de un número fijo. «Redondo» se cuenta por la técnica escrita, sin copiar la clasificación de app.js.
  const todosLosRamos = (await fetch(`${origin}/ramos.json?qa=${Date.now()}`).then(response => response.json())).ramos;
  const ramos = todosLosRamos.filter(r => r && r.habilitado !== false);
  const apagados = todosLosRamos.filter(r => r && r.habilitado === false).map(r => String(r.id));
  const total = ramos.length;
  const redondos = ramos.filter(r => !/bouquet/i.test(r.tecnica || '') && /redondo/i.test(r.tecnica || '')).length;
  assert(total >= 12 && redondos >= 1 && redondos < total, `ramos.json con una cuenta rara: ${total} habilitados, ${redondos} redondos`);
  await viewport(1280, 800);
  await route('');
  assert(await evaluate(`['full','short'].includes(MacaApp.getIntroState().mode)`));
  await until('!MacaApp.getIntroState().active');
  await until(`document.querySelectorAll('#bouquet-grid [data-ramo-id]').length === ${total}`);
  await evaluate(`['redondo','bouquet','todos'].forEach(filter => document.querySelector('[data-filter="' + filter + '"]').click()); true`);
  await until(`document.querySelectorAll('#bouquet-grid [data-ramo-id]').length === ${total} && document.querySelector('[data-filter="todos"]').getAttribute('aria-pressed') === 'true'`);
  await delay(500);
  assert.equal(await evaluate(`document.querySelectorAll('#bouquet-grid [data-ramo-id]').length`), total);
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('#bouquet-grid [data-ramo-id]')].map(el => el.dataset.ramoId).filter(id => ${JSON.stringify(apagados)}.includes(id))`), [], 'Un ramo apagado no sale en el catálogo');
  await click('[data-filter="redondo"]');
  await until(`document.querySelectorAll('#bouquet-grid [data-ramo-id]').length === ${redondos}`);
  await click('#bouquet-grid [data-ramo-id]');
  await until(`document.querySelector('#ramo-dialog').open`);
  await key('Escape');
  await until(`!document.querySelector('#ramo-dialog').open`);
  await click('[data-filter="todos"]');
  await until(`document.querySelectorAll('#bouquet-grid [data-ramo-id]').length === ${total}`);
  await evaluate(`document.querySelector('#vitrina-3d').scrollIntoView({behavior:'instant',block:'start'}); true`);
  await until(`['scan-down','error'].includes(MacaApp.getShowcaseState().phase)`, 24000);
  assert.equal(await evaluate('MacaApp.getShowcaseState().phase'), 'scan-down');
  await until(`document.querySelector('#showcase-scan-beam').classList.contains('is-up')`);
  await until(`document.querySelector('#showcase-model-wrap').classList.contains('is-ready')`);
  assert(await evaluate(`!document.querySelector('#showcase-3d-controls').hidden`));
  console.log(`Inicio y catálogo · apertura, ${total} ramos habilitados (${redondos} redondos), filtro, diálogo y línea dorada 2D→3D en ambos sentidos`);

  await click('.view-nav [data-switch-view="resenas"]');
  await until(`document.body.dataset.activeView === 'resenas'`);
  await click('#toggle-all-reviews');
  await until(`!document.querySelector('#reviews-all-gallery').hidden`);
  assert.equal(await evaluate(`document.querySelectorAll('#reviews-all-gallery [data-open-proof]').length`), 15);
  await click('#reviews-all-gallery [data-open-proof]');
  await until(`document.querySelector('#proof-dialog').open`);
  const first = await evaluate(`document.querySelector('#proof-counter').textContent`);
  await click('#proof-next');
  assert.notEqual(await evaluate(`document.querySelector('#proof-counter').textContent`), first);
  await key('Escape');
  await until(`!document.querySelector('#proof-dialog').open`);

  await click('.view-nav [data-switch-view="redes"]');
  await until(`document.body.dataset.activeView === 'redes' && document.querySelectorAll('.ig-embed-card').length === 9`);
  await click('[data-feed-filter="videos"]');
  assert(await evaluate(`[...document.querySelectorAll('.ig-embed-card:not([hidden])')].every(el => el.dataset.feedCat === 'reels')`));
  await click('[data-focus-target="#pagos-liquidacion"]');
  await until(`document.body.dataset.activeView === 'como-pedir' && MacaLandingsDebug.getComoPedirProgress().p3 > .70`);
  await evaluate('history.back(); true');
  await until(`document.body.dataset.activeView === 'redes'`);
  await click('.view-nav [data-switch-view="nosotras"]');
  await until(`document.body.dataset.activeView === 'nosotras' && document.querySelectorAll('.founder-card').length === 2`);
  console.log('Reseñas, Redes y Nosotras · álbum y visor, filtro y enlace a pagos, historial y dos fundadoras');
}

try {
  await Promise.all(['Page', 'Runtime', 'Log'].map(domain => send(`${domain}.enable`)));
  if (process.argv.includes('--antes')) {
    await mkdir(`${output}/antes`, { recursive: true });
    for (const [width, height] of sizes) {
      await viewport(width, height);
      await route('#como-pedir');
      await until('!!document.querySelector(".cp-master-sticky")');
      await scroll(0);
      await capture('antes', `${width}x${height}-inicio`);
      await evaluate(`scrollTo({top:${height},behavior:'instant'}); true`);
      await delay(500);
      await capture('antes', `${width}x${height}-una-pantalla`);
    }
  }
  if (process.argv.includes('--capturas')) {
    await snapshots();
  }
  if (process.argv.includes('--pruebas')) {
    await keyboardAndMotion();
    await regression();
  }
  if (process.argv.includes('--solo-regresion')) await regression();
} finally {
  socket.close();
  console.log(JSON.stringify({ errors: [...new Set(errors)] }, null, 2));
  if (errors.length) process.exitCode = 1;
}
