import assert from 'node:assert/strict';
import { mkdir, stat, writeFile } from 'node:fs/promises';

const root = 'http://127.0.0.1:8090';
const port = process.env.MACA_QA_PORT || '9229';
const output = process.env.MACA_QA_OUTPUT || 'capturas/nosotras-taller-codex';
const list = await fetch(`http://127.0.0.1:${port}/json/list`).then(response => response.json());
const socket = new WebSocket(list.find(target => target.type === 'page').webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

const pending = new Map();
const errors = [];
const photos = new Map();
let sequence = 0;

socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  const { id, method, params } = message;
  if (id) {
    const { resolve, reject } = pending.get(id);
    pending.delete(id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  }
  if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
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

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function until(expression, timeout = 10000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const value = await evaluate(expression);
    if (value) return value;
    await delay(60);
  }
  throw new Error(`Tiempo agotado: ${expression}`);
}

async function viewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await send('Emulation.setTouchEmulationEnabled', { enabled: width < 600 });
}

async function visit(hash, view) {
  await send('Page.navigate', { url: `${root}/?qa=${Date.now()}${hash}` });
  await until(`document.readyState === 'complete' && document.body.dataset.activeView === '${view}' && !!window.MacaLandingsDebug`);
  await until('!MacaApp.getIntroState().active', 4000);
  await evaluate('Promise.race([document.fonts.ready.then(() => true), new Promise(resolve => setTimeout(resolve, 1300))])');
}

async function screenshot(folder, filename) {
  const image = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await writeFile(`${output}/${folder}/${filename}.png`, Buffer.from(image.data, 'base64'));
}

async function scroll(y) {
  await evaluate(`scrollTo({top:${Math.round(y)},behavior:'instant'}); true`);
  await delay(410);
  assert(Math.abs(await evaluate('scrollY') - y) < 3, `Posición de scroll ${y}`);
}

async function center(selector) {
  await until(`document.querySelector('${selector}')?.offsetHeight > 0`);
  await evaluate(`document.querySelector('${selector}').scrollIntoView({block:'center',behavior:'instant'}); true`);
  await delay(420);
}

async function auditPhotos(selector) {
  const target = `${selector} img[src*="/maca-ig/web/"]`;
  await until(`[...document.querySelectorAll('${target}')].every(img => img.complete && img.naturalWidth > 0)`);
  const found = await evaluate(`[...document.querySelectorAll('${target}')].map(img => ({
    path: img.getAttribute('src'), lazy: img.loading, decoding: img.decoding, alt: img.alt,
    width: Number(img.getAttribute('width')), height: Number(img.getAttribute('height')),
    naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight
  }))`);
  assert(found.length, selector);
  for (const photo of found) {
    assert.equal(photo.lazy, 'lazy');
    assert.equal(photo.decoding, 'async');
    assert(photo.alt.length > 20);
    // Cierre 7 dic: algunas fotos ahora llevan srcset (680w / 1305w); el navegador puede elegir cualquiera, así que se exige la misma proporción (reserva de espacio sin CLS) en lugar del mismo tamaño en píxeles.
    assert(Math.abs(photo.width / photo.height - photo.naturalWidth / photo.naturalHeight) < 0.005, `${photo.path}: proporción ${photo.width}x${photo.height} vs ${photo.naturalWidth}x${photo.naturalHeight}`);
    const bytes = (await stat(photo.path)).size;
    assert(bytes < 200_000, `${photo.path} pesa ${bytes}`);
    photos.set(photo.path.split('/').at(-1), bytes);
  }
}

const founderState = `(() => {
  const track = document.querySelector('.founder-track');
  const sticky = document.querySelector('.founder-sticky');
  const panels = [...document.querySelectorAll('[data-founder-panel]')];
  const active = panels.find(el => !el.inert);
  return {
    y: scrollY, sticky: sticky.getBoundingClientRect().top,
    span: track.offsetHeight - innerHeight,
    active: active.querySelector('h2').id,
    notes: [...active.querySelectorAll('.founder-note')].map(node => Number(node.style.getPropertyValue('--ink-in'))),
    layers: panels.filter(el => !el.inert).length,
    hiddenGood: panels.every(el => el.inert === (el.getAttribute('aria-hidden') === 'true')),
    overflow: document.documentElement.scrollWidth > innerWidth
  };
})()`;

// Every note's text is on screen from the first frame of each portrait; only the arrows ink in (#142, 4.5).
// The panel's own fade between portraits is the transition Ignacio kept, so the ink stops at the panel.
// On phones the portrait fits its row and never covers «Cofundadora de MACA» (Codex review, round 3).
const portraitText = `(() => {
  const card = [...document.querySelectorAll('.founder-card[data-founder-panel]')].find(el => !el.inert);
  if (!card) return null;
  const ink = el => { let value = 1; for (let node = el; node !== card; node = node.parentElement) value *= Number(getComputedStyle(node).opacity); return value; };
  const texts = [...card.querySelectorAll('.founder-note :is(dt, dd)')];
  const subtitle = card.querySelector('.founder-name p').getBoundingClientRect();
  const crop = card.querySelector('.founder-photo-crop').getBoundingClientRect();
  return {
    texts: texts.length,
    ink: Math.min(...texts.map(ink)),
    hidden: texts.filter(el => getComputedStyle(el).visibility !== 'visible' || !el.getBoundingClientRect().height).length,
    subtitleClear: subtitle.bottom <= crop.top + 1 || subtitle.right <= crop.left || subtitle.left >= crop.right
  };
})()`;

// L-04 (13 dic): flechas a mano. En cada encuadre, cada flecha que se ve apunta al retrato (su punta queda más cerca de
// la foto que su cola), no tapa el texto de su nota, toma el color de la luz y no es amarilla fija. La tinta que se ve
// es la de la máscara: con la nota completa, cola y punta quedan con stroke-dashoffset 0.
const arrowAim = `(() => {
  const card = [...document.querySelectorAll('.founder-card[data-founder-panel]')].find(el => !el.inert);
  if (!card) return null;
  const crop = card.querySelector('.founder-photo-crop').getBoundingClientRect();
  const away = (x, y) => Math.hypot(Math.max(crop.left - x, 0, x - crop.right), Math.max(crop.top - y, 0, y - crop.bottom));
  const shown = el => { for (let node = el; node && node !== card; node = node.parentElement) if (getComputedStyle(node).display === 'none') return false; return true; };
  const bad = [];
  let count = 0;
  for (const note of card.querySelectorAll('.founder-note')) {
    const text = [...note.querySelectorAll('dt, dd')].map(el => el.getBoundingClientRect());
    for (const group of note.querySelectorAll('.founder-ink')) {
      if (!shown(group)) continue;
      count += 1;
      const pass = group.querySelector('.founder-ink-pass');
      const ctm = pass.getScreenCTM();
      const nums = pass.getAttribute('d').match(/-?[0-9.]+/g).map(Number);
      const tail = new DOMPoint(nums[0], nums[1]).matrixTransform(ctm);
      const tipAt = pass.getAttribute('d').indexOf('M', 1);
      const tailNums = pass.getAttribute('d').slice(0, tipAt).match(/-?[0-9.]+/g).map(Number);
      const tip = new DOMPoint(tailNums.at(-2), tailNums.at(-1)).matrixTransform(ctm);
      const box = group.getBoundingClientRect();
      const label = note.querySelector('dt').textContent;
      if (!(away(tip.x, tip.y) < away(tail.x, tail.y))) bad.push(label + ': no apunta al retrato');
      if (text.some(r => box.left < r.right - 2 && box.right > r.left + 2 && box.top < r.bottom - 2 && box.bottom > r.top + 2)) bad.push(label + ': tapa el texto');
      if (box.width < 14) bad.push(label + ': mide ' + Math.round(box.width) + ' px');
      if (getComputedStyle(group).color === 'rgb(201, 162, 39)') bad.push(label + ': sigue amarilla');
    }
  }
  return { count, bad };
})()`;

async function founders(folder, height) {
  await visit('#nosotras', 'nosotras');
  await until(`document.querySelector('.has-founder-motion') && document.querySelector('.founder-card--daniela img').complete`);
  // Cierre 7 dic: la entrada de las notas tarda ~1 s tras la carga (a 300 ms la tinta mide 0, a 1.5 s mide 1); se espera a que se asiente.
  await new Promise(resolve => setTimeout(resolve, 1500));
  const { span } = await evaluate(founderState);
  const positions = new Set([0, ...[0.07, 0.29, 0.41, 0.49, 0.68, 0.79, 0.91].map(fraction => Math.round(span * fraction))]);
  if (!process.argv.includes('--muestra')) {
    for (let y = Math.round(height / 2); y <= span; y += Math.round(height / 2)) positions.add(y);
  }
  for (const y of [...positions].sort((a, b) => a - b)) {
    await scroll(y);
    const state = await evaluate(founderState);
    assert.equal(state.layers, 1);
    assert(state.hiddenGood && !state.overflow);
    assert(Math.abs(state.sticky) < 2);
    const text = await evaluate(portraitText);
    const aim = await evaluate(arrowAim);
    if (aim && text) {
      assert(aim.count >= 5, `${state.active} en ${y}: ${aim.count} flechas visibles`);
      assert.deepEqual(aim.bad, [], `${state.active} en ${y}`);
    }
    if (text) {
      assert.equal(text.texts, 10, `${state.active}: cinco notas con título y texto`);
      assert(text.ink > 0.99 && !text.hidden, `${state.active} en ${y}: las notas se leen desde el primer encuadre`);
      assert(text.subtitleClear, `${state.active} en ${y}: el retrato no tapa «Cofundadora de MACA»`);
    }
    if (state.active === 'founder-daniela' && state.notes[2] > 0.98) {
      assert(await evaluate(`(() => {
        const note = document.querySelector('.founder-card--daniela .founder-note:nth-child(3)');
        const label = note.querySelector('dt').getBoundingClientRect();
        // K-27 C (tanda 2, 8 dic): en el teléfono las notas van al lado de la foto y usan la flecha larga reflejada,
        // así que la rama corta solo aplica si su flecha se muestra.
        const compact = note.querySelector('.founder-arrow-compact');
        // L-04: en el teléfono la nota 3 usa su propia flecha de lado (.founder-arrow--tel), que apunta a la foto.
        const phone = note.querySelector('.founder-arrow--tel');
        if (getComputedStyle(phone).display !== 'none') {
          const arrow = phone.getBoundingClientRect();
          const tip = new DOMPoint(95, 12).matrixTransform(phone.querySelector('.founder-ink-pass').getScreenCTM());
          const crop = document.querySelector('.founder-card--daniela .founder-photo-crop').getBoundingClientRect();
          return arrow.width >= 30 && arrow.right <= label.left + 1 && tip.x > crop.left && tip.x < crop.right + 4;
        }
        if (innerWidth <= 679 && getComputedStyle(compact).display !== 'none') {
          const arrow = compact.getBoundingClientRect();
          return arrow.width > 0 && arrow.right < label.left;
        }
        const arrow = note.querySelector('.founder-arrow-wide');
        const point = new DOMPoint(95, 87).matrixTransform(arrow.querySelector('.founder-ink-pass').getScreenCTM());
        const crop = document.querySelector('.founder-card--daniela .founder-photo-crop').getBoundingClientRect();
        return arrow.getBoundingClientRect().right < label.left && point.x > crop.left && point.x < crop.right
          && point.y > crop.top + crop.height * .21 && point.y < crop.bottom;
      })()`), 'La flecha de Flor favorita queda fuera del texto y apunta al retrato');
    }
    await screenshot(folder, `nosotras-${String(y).padStart(4, '0')}-${state.active.replace('founder-', '')}`);
  }
  await auditPhotos('#view-nosotras');
  // Stephanie's window is 0.30–0.57 of the track (FOUNDER_WINDOWS in landings.js); El taller follows it.
  await scroll(span * 0.52);
  const full = await evaluate(founderState);
  await scroll(span * 0.34);
  const reversed = await evaluate(founderState);
  assert.equal(full.active, 'founder-stephanie');
  assert(full.notes[3] > reversed.notes[3] + 0.4, 'El trazo se revierte al subir');
}

async function sections(folder) {
  // El taller lives inside Nosotras, in the 0.57–0.79 window of the track (FOUNDER_WINDOWS in landings.js).
  await visit('#nosotras', 'nosotras');
  await until(`document.querySelector('.has-founder-motion')`);
  const { span } = await evaluate(founderState);
  const parallax = `[...document.querySelectorAll('.workshop-photo')].map(el =>
    new DOMMatrixReadOnly(getComputedStyle(el).transform).m42)`;
  await scroll(span * 0.62);
  await auditPhotos('#taller-maca');
  await screenshot(folder, 'nosotras-taller');
  const initial = await evaluate(parallax);
  await scroll(span * 0.74);
  const advanced = await evaluate(parallax);
  assert(advanced[0] < initial[0] && advanced[1] > initial[1], 'Las fotos se desplazan en sentidos opuestos');
  await scroll(span * 0.62);
  const returned = await evaluate(parallax);
  assert(returned.every((value, i) => Math.abs(value - initial[i]) < 0.3), 'El parallax se revierte al subir');

  await visit('', 'home');

  await center('#home-nosotras');
  await auditPhotos('#home-nosotras');
  await screenshot(folder, 'inicio-avance-nosotras');

  await visit('#como-pedir', 'como-pedir');
  const address = await evaluate(`(() => {
    const scene = MacaLandingsDebug.getSceneScrollRange('s3');
    return scene.startY + scene.span * 0.89;
  })()`);
  await scroll(address);
  await until(`!document.querySelector('.cp-s3-m4').inert`);
  // K-05 C (tanda 2, 8 dic): «Dónde y cuándo» va sin foto. Si la foto está oculta, no se audita (es lazy y no se
  // descarga); se exige que la dirección y las acciones quepan en el cuadro.
  const storePhotoShown = await evaluate(`getComputedStyle(document.querySelector('.cp-store-photo')).display !== 'none'`);
  if (storePhotoShown) await auditPhotos('.cp-s3-m4');
  assert(await evaluate(`(() => {
    const inView = (el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight - 28; };
    const figure = document.querySelector('.cp-store-photo');
    const photoOk = getComputedStyle(figure).display === 'none' || inView(figure);
    return photoOk && inView(document.querySelector('.cp-s3-address')) && inView(document.querySelector('.cp-s3-actions'));
  })()`));
  await screenshot(folder, 'donde-y-cuando-tienda');
}

async function key(name, shift = false) {
  const code = { Tab: 9, Enter: 13 }[name];
  const base = { key: name, code: name, windowsVirtualKeyCode: code, modifiers: shift ? 8 : 0 };
  await send('Input.dispatchKeyEvent', name === 'Enter' ? { ...base, type: 'keyDown', text: '\r' } : { ...base, type: 'rawKeyDown' });
  await send('Input.dispatchKeyEvent', { ...base, type: 'keyUp' });
}

async function keyboardAndReduced() {
  await viewport(1280, 800);
  await visit('#nosotras', 'nosotras');
  await evaluate(`document.querySelector('.founder-index a').focus(); true`);
  await key('Tab');
  await key('Enter');
  await until(`document.activeElement.id === 'founder-stephanie' && !document.activeElement.closest('[inert]')`);
  await key('Tab', true);
  await until(`document.activeElement.getAttribute('href') === '#founder-mothers-day'`);
  await key('Enter');
  await until(`document.activeElement.id === 'founder-mothers-day'`);
  await key('Tab');
  await until(`document.activeElement.matches('#view-nosotras .chapter-next-link')`);

  await visit('#nosotras', 'nosotras');
  const span = (await evaluate(founderState)).span;
  const wheel = deltaY => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 570, y: 430, deltaX: 0, deltaY });
  // Stephanie's hold is 0.50 (FOUNDER_HOLDS in landings.js): a short wheel snaps to it from below and from above.
  await scroll(span * .42);
  await wheel(18);
  await until(`Math.abs(scrollY / ${span} - .50) < .005`);
  await scroll(span * .555);
  await wheel(-16);
  await until(`Math.abs(scrollY / ${span} - .50) < .005`);

  const motion = value => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
  await viewport(390, 844);
  await motion('reduce');
  await visit('#nosotras', 'nosotras');
  assert(await evaluate(`(() => {
    const panels = [...document.querySelectorAll('[data-founder-panel]')];
    return getComputedStyle(document.querySelector('.founder-sticky')).position !== 'sticky' &&
      panels.every((el, index) => !el.inert && (!index || panels[index - 1].getBoundingClientRect().bottom <= el.getBoundingClientRect().top));
  })()`));
  await mkdir(`${output}/movimiento-reducido`, { recursive: true });
  await center('.founder-card--daniela');
  await screenshot('movimiento-reducido', '390x844-daniela');
  await center('.founder-card--stephanie');
  await screenshot('movimiento-reducido', '390x844-stephanie');
  await center('.founder-finale');
  await screenshot('movimiento-reducido', '390x844-cierre');
  await center('#taller-maca');  // El taller is part of Nosotras; with reduced motion its photos do not drift.
  assert(await evaluate(`[...document.querySelectorAll('.workshop-photo')].every(el => getComputedStyle(el).transform === 'none')`));
  await motion('no-preference');
}

try {
  await Promise.all(['Page', 'Runtime', 'Log'].map(domain => send(`${domain}.enable`)));
  const widths = [[1440, 900], [1280, 800], [390, 844], [360, 800]];
  const only = Number(process.env.MACA_QA_WIDTH);
  for (const [width, height] of widths.filter(([width]) => !only || width === only)) {
    await viewport(width, height);
    const folder = `${width}x${height}`;
    await mkdir(`${output}/${folder}`, { recursive: true });
    await founders(folder, height);
    await sections(folder);
    console.log(`${folder} · retratos, cierre, taller, tienda y avance`);
  }
  if (!process.argv.includes('--muestra')) {
    await keyboardAndReduced();
    console.log('Teclado, ajuste asistido y movimiento reducido · correctos');
  }
  console.log(JSON.stringify(Object.fromEntries(photos), null, 2));
} finally {
  console.log(JSON.stringify({ errors: [...new Set(errors)] }, null, 2));
  socket.close();
  if (errors.length) process.exitCode = 1;
}
