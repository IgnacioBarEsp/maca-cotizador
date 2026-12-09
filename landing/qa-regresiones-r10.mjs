import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.MACA_QA_ORIGIN || "http://127.0.0.1:8090/";
const CHROME = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = Number(process.env.MACA_QA_CDP_PORT || 9262);
const OUT = new URL("./capturas/regresiones-r10/", import.meta.url);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const report = { checks: [], diagnostics: {}, errors: [], badResponses: [] };
const failures = [];

await mkdir(OUT, { recursive: true });
const userData = mkdtempSync(path.join(os.tmpdir(), "maca-r10-"));
const chrome = spawn(CHROME, [
  "--headless=new", "--disable-gpu", "--mute-audio", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${userData}`, "about:blank",
], { stdio: "ignore", windowsHide: true });
let socket;
let targetId;

function check(name, pass, details = null) {
  report.checks.push({ name, pass: Boolean(pass), details });
  if (!pass) failures.push(name);
}
async function run(name, fn) {
  try { await fn(); } catch (error) {
    report.errors.push(`${name}: ${error.message}`);
    failures.push(`${name}: ${error.message}`);
  }
}

try {
  const until = Date.now() + 10000;
  while (Date.now() < until) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch (_err) {}
    await pause(100);
  }
  const target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
  targetId = target.id;
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Runtime.exceptionThrown") report.errors.push(message.params.exceptionDetails?.text || "Runtime exception");
    if (message.method === "Network.responseReceived" && message.params.response.status >= 400) report.badResponses.push(message.params.response.url);
    const callback = pending.get(message.id);
    if (!callback) return;
    pending.delete(message.id);
    if (message.error) callback.reject(new Error(message.error.message));
    else callback.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const callId = ++id;
    pending.set(callId, { resolve, reject });
    socket.send(JSON.stringify({ id: callId, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "Eval fallida");
    return result.result.value;
  };
  const waitFor = async (expression, timeout = 10000) => {
    const stopAt = Date.now() + timeout;
    while (Date.now() < stopAt) {
      if (await evaluate(expression)) return;
      await pause(50);
    }
    throw new Error(`Timeout: ${expression}`);
  };
  const viewport = async (width, height) => {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send("Emulation.setTouchEmulationEnabled", { enabled: width < 600 });
  };
  const navigate = async (query = "visita=qa-r10&ligero=0&ambiente=dia") => {
    await send("Page.navigate", { url: `${BASE}?${query}` });
    await waitFor("document.readyState === 'complete' && !!window.MacaAtmosphere && !!window.MacaCielo");
    await pause(350);
  };
  const setAtmosphere = async (light) => {
    await evaluate(`document.querySelector('[data-atmosphere-option="${light}"]')?.click(); true`);
    await waitFor(`document.body.dataset.atmosphere === '${light}' && MacaCielo.__debug.anims === 0`, 9000);
    await pause(100);
  };
  const setFase = async (phase) => {
    await evaluate(`MacaAtmosphere.setFase(${JSON.stringify(phase)}); true`);
    await waitFor(`(document.documentElement.dataset.fase || '') === '${phase}' && MacaCielo.__debug.anims === 0`, 9000);
    await pause(100);
  };
  const switchView = async (view) => {
    await evaluate(`document.querySelector('[data-switch-view="${view}"]')?.click(); true`);
    await waitFor(`document.body.dataset.activeView === '${view}' && !document.getElementById('view-curtain').classList.contains('is-running')`, 6000);
    await pause(100);
  };
  const petals = () => evaluate(`(() => {
    const breeze = document.querySelector('.motivo-breeze');
    return {
      count: document.querySelectorAll('.motivo-fall').length,
      breeze: breeze ? { display: getComputedStyle(breeze).display, visibility: getComputedStyle(breeze).visibility, opacity: getComputedStyle(breeze).opacity } : null,
      falls: [...document.querySelectorAll('.motivo-fall')].map((el) => ({
        connected: el.isConnected,
        display: getComputedStyle(el).display,
        drop: getComputedStyle(el).animationPlayState,
        spin: getComputedStyle(el.firstElementChild).animationPlayState,
        transform: getComputedStyle(el).transform,
        animations: el.getAnimations({ subtree: true }).map((a) => a.playState)
      }))
    };
  })()`);

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await viewport(390, 844);
  await navigate();

  await run("cortina-madrugada", async () => {
    await setAtmosphere("noche");
    await setFase("madrugada");
    await evaluate("document.querySelector('[data-switch-view=resenas]').click(); true");
    await pause(330);
    const state = await evaluate(`(() => ({
      running: document.getElementById('view-curtain').classList.contains('is-running'),
      stars: [...document.querySelectorAll('#curtain-petals .curtain-star')].map((svg) => ({
        fills: [...svg.children].map((node) => node.getAttribute('fill')),
        opacity: Number(getComputedStyle(svg).opacity),
        playing: svg.getAnimations().some((a) => a.playState === 'running')
      })),
      mist: document.querySelectorAll('#curtain-petals .curtain-mist').length,
      gradient: getComputedStyle(document.querySelector('.curtain-wave-front')).backgroundImage
    }))()`);
    report.diagnostics.curtain = state;
    const fills = new Set(state.stars.flatMap((star) => star.fills).map((color) => color.toUpperCase()));
    check("Cortina conserva 14 estrellas y 2 brumas", state.running && state.stars.length === 14 && state.mist === 2, state);
    check("Cortina restaura champán, durazno y lila", ["#F6D98B", "#F6B898", "#DEC6F4"].every((color) => fills.has(color)), [...fills]);
    check("Destellos visibles y animados en plena cortina", state.stars.some((star) => star.opacity > 0.1 && star.playing), state.stars);
    check("Cortina conserva degradado también en modo no ligero", state.gradient.includes("linear-gradient"), state.gradient);
    await waitFor("!document.getElementById('view-curtain').classList.contains('is-running')");
  });

  await run("cortina-sincronizada-y-espectro", async () => {
    await switchView("home");
    await setAtmosphere("atardecer");
    await evaluate("document.querySelector('[data-switch-view=resenas]').click(); true");
    await pause(140);
    await evaluate("document.querySelector('[data-atmosphere-option=noche]').click(); true");
    const samples = [];
    for (let i = 0; i < 8; i += 1) {
      await pause(90);
      samples.push(await evaluate(`(() => ({
        expected: MacaCielo.currentSkyHex(),
        // La cortina escribe sus colores en #view-curtain; la ola los hereda.
        actual: [1,2,3].map((n) => document.getElementById('view-curtain').style.getPropertyValue('--curtain-c' + n)),
        wave: getComputedStyle(document.querySelector('.curtain-wave-front')).getPropertyValue('--curtain-c1').trim(),
        theme: document.querySelector('meta[name=theme-color]').content,
        T: MacaCielo.skyT()
      }))()`));
    }
    report.diagnostics.curtainSync = samples;
    const comparable = samples.slice(1);
    check("Cortina copia el cielo durante todo el cruce", comparable.every((row) => JSON.stringify(row.expected) === JSON.stringify(row.actual)), comparable);
    check("theme-color tiene un solo dueño durante el viaje", comparable.every((row) => row.theme === row.expected[0]), comparable);
    const math = await evaluate(`(() => {
      const d = MacaCielo.__debug, rows = [];
      for (let t = .52; t <= .8001; t += .002) {
        const c = d.skyAt(t);
        rows.push({ t, hex: [0,3,6].map((i) => d.hex(c.slice(i, i + 3))) });
      }
      return rows;
    })()`);
    check("El espectro Atardecer→Noche no pasa por blanco", math.every((row) => row.hex.every((color) => color !== "#FFFFFF")), math.filter((row) => row.hex.includes("#FFFFFF")));
    await waitFor("!document.getElementById('view-curtain').classList.contains('is-running')");
    await setAtmosphere("noche");
  });

  await run("petals-regreso", async () => {
    await setFase("");
    await setAtmosphere("dia");
    const initial = await petals();
    const initialNodes = await evaluate(`[...document.querySelectorAll('.motivo-fall')].map((el, i) => { el.dataset.qaNode = String(i); return el.dataset.qaNode; })`);
    for (const view of ["como-pedir", "resenas", "redes", "nosotras", "home"]) await switchView(view);
    for (const light of ["noche", "atardecer", "dia"]) await setAtmosphere(light);
    await evaluate("document.querySelector('[data-action=next]')?.click(); document.querySelector('[data-action=next]')?.click(); true");
    const first = await petals();
    await pause(420);
    const second = await petals();
    report.diagnostics.petals = { initial, first, second };
    check("Brisa conserva exactamente 5 nodos móviles", first.count === 5 && second.count === 5, { initial: initial.count, first: first.count });
    check("Brisa visible al volver a Día", first.breeze?.visibility === "visible" && Number(first.breeze?.opacity) > 0.9, first.breeze);
    check("Caída y giro reanudados tras vistas, pistas y luces", first.falls.every((el) => el.connected && el.drop === "running" && el.spin === "running"), first.falls);
    check("Pétalos se mueven realmente al regresar", first.falls.some((el, i) => el.transform !== second.falls[i].transform), { first: first.falls.map((el) => el.transform), second: second.falls.map((el) => el.transform) });
    check("Sin nodos duplicados ni reemplazados", JSON.stringify(initialNodes) === JSON.stringify(await evaluate(`[...document.querySelectorAll('.motivo-fall')].map((el) => el.dataset.qaNode)`)));
    check("Sin animaciones de vaivén pendientes fuera de Día", first.falls.every((el) => el.animations.every((state) => state === "running" || state === "finished")), first.falls);
  });

  await run("hold-lunar", async () => {
    await setAtmosphere("noche");
    await setFase("");
    await evaluate("document.getElementById('audio-settings').hidden = false; true");
    const point = await evaluate(`(() => { const r = document.querySelector('.atmo-sky-toggle-panel').getBoundingClientRect(); return { x: r.left + 54, y: r.top + 15, moveX: r.left + 76 }; })()`);
    const event = (type, x) => evaluate(`document.querySelector('.atmo-sky-toggle-panel').dispatchEvent(new PointerEvent('${type}', { bubbles: true, pointerId: 7, isPrimary: true, button: 0, buttons: 1, clientX: ${x}, clientY: ${point.y} })); true`);
    await event("pointerdown", point.x);
    await event("pointermove", point.moveX);
    // Diseño (#195): el hold de 600 ms separa la luna; Madrugada se confirma al soltar, para poder arrastrar de vuelta antes.
    const pop = () => evaluate("document.querySelector('.atmo-sky-toggle-panel').dataset.madrugadaPop || ''");
    await pause(350);
    check("350 ms no activa Madrugada", (await evaluate("MacaAtmosphere.getState().phase")) !== "madrugada" && (await pop()) !== "out");
    await pause(500);
    check("850 ms: el hold de 600 ms ya separó la luna", (await pop()) === "out");
    await event("pointerup", point.moveX);
    await pause(250);
    check("Al soltar tras el hold se activa Madrugada", (await evaluate("MacaAtmosphere.getState().phase")) === "madrugada");
    await evaluate("document.getElementById('audio-settings').hidden = true; true");
  });

  await run("rafagas-por-punto", async () => {
    await setFase("");
    await setAtmosphere("dia");
    await switchView("home");
    const before = await evaluate("MacaInteracciones.getState().totalBursts");
    await evaluate(`(() => { const el = document.querySelector('#view-home h1'), r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, button: 0, clientX: r.left + 8, clientY: r.top + 8 })); return true; })()`);
    await pause(50);
    const afterText = await evaluate("MacaInteracciones.getState().totalBursts");
    check("Texto ya no bloquea la ráfaga", afterText === before + 1, { before, afterText });
    await pause(310);
    await evaluate(`(() => { const el = document.querySelector('.filter-pill'), r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, button: 0, clientX: r.left + 8, clientY: r.top + 8 })); return true; })()`);
    const afterButton = await evaluate("MacaInteracciones.getState().totalBursts");
    check("Un botón sigue excluido y conserva su acción", afterButton === afterText, { afterText, afterButton });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await pause(310);
    await evaluate(`(() => { const el = document.querySelector('#view-home h1'), r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, isPrimary: true, button: 0, clientX: r.left + 8, clientY: r.top + 8 })); return true; })()`);
    check("Movimiento reducido no genera toques", (await evaluate("MacaInteracciones.getState().totalBursts")) === afterButton);
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  });

  await run("dialogos-moviles", async () => {
    for (const [width, height] of [[360, 800], [390, 844]]) {
      await viewport(width, height);
      await switchView("home");
      await evaluate("document.querySelector('[data-open-ramo]').click(); true");
      await waitFor("document.getElementById('ramo-dialog').open");
      await pause(180);
      const initial = await evaluate(`(() => {
        const dialog = document.getElementById('ramo-dialog'), cta = document.getElementById('dialog-whatsapp').getBoundingClientRect(), box = dialog.getBoundingClientRect();
        return { cta: { top: cta.top, bottom: cta.bottom }, dialog: { top: box.top, bottom: box.bottom }, scroll: dialog.scrollHeight - dialog.clientHeight };
      })()`);
      report.diagnostics[`ramo-${width}`] = initial;
      check(`CTA de ramo visible al abrir ${width}×${height}`, initial.cta.top >= initial.dialog.top && initial.cta.bottom <= initial.dialog.bottom + 1, initial);
      await evaluate("document.getElementById('dialog-3d-toggle').click(); true");
      await pause(500);
      const controls = await evaluate(`(() => ({
        front: getComputedStyle(document.querySelector('#dialog-3d-controls [data-viewer-action=front]')).display,
        top: getComputedStyle(document.querySelector('#dialog-3d-controls [data-viewer-action=top]')).display,
        rotate: getComputedStyle(document.querySelector('#dialog-3d-controls [data-viewer-action=toggle-rotate]')).display,
        toggleText: document.getElementById('dialog-3d-toggle').textContent,
        ctaBottom: document.getElementById('dialog-whatsapp').getBoundingClientRect().bottom,
        dialogBottom: document.getElementById('ramo-dialog').getBoundingClientRect().bottom
      }))()`);
      report.diagnostics[`ramo-controles-${width}`] = controls;
      check(`Controles 3D móviles simplificados ${width}`, controls.front === "none" && controls.top === "none" && controls.rotate !== "none" && controls.toggleText === "Ver foto", controls);
      check(`CTA de ramo sigue visible en 3D ${width}`, controls.ctaBottom <= controls.dialogBottom + 1, controls);
      await evaluate("document.getElementById('dialog-close').click(); true");
      await switchView("resenas");
      await evaluate("document.querySelector('[data-open-proof]').click(); true");
      await waitFor("document.getElementById('proof-dialog').open");
      await pause(200);
      const proof = await evaluate(`(() => {
        const dialog = document.getElementById('proof-dialog'), cta = document.getElementById('proof-whatsapp').getBoundingClientRect(), box = dialog.getBoundingClientRect();
        // K-06 a K-09 C (tanda 2): la cruz cuelga de la esquina de la polaroid y el visor no recorta (overflow visible).
        // Entonces lo que importa es que nada del visor salga de la pantalla, no el desborde interno.
        const visible = getComputedStyle(dialog).overflowX === 'visible';
        const outside = Math.max(0, ...[...dialog.querySelectorAll('*')].map((el) => { const r = el.getBoundingClientRect(); return r.width ? Math.max(r.right - innerWidth, -r.left) : 0; }));
        return { cta: { top: cta.top, bottom: cta.bottom }, dialog: { top: box.top, bottom: box.bottom }, overflow: dialog.scrollHeight - dialog.clientHeight, horizontal: visible ? outside : dialog.scrollWidth - dialog.clientWidth, overflowX: getComputedStyle(dialog).overflowX };
      })()`);
      report.diagnostics[`proof-${width}`] = proof;
      check(`Reseña y CTA caben en primer encuadre ${width}×${height}`, proof.cta.top >= proof.dialog.top && proof.cta.bottom <= proof.dialog.bottom + 1 && proof.overflow <= 2 && proof.horizontal <= 1, proof);
      await evaluate("document.getElementById('proof-close').click(); true");
    }
    // Los botones viven en el panel «Sonido y ambiente»: se miden con el panel abierto (cerrado miden 0 px).
    const playerSizes = await evaluate(`(() => {
      const panel = document.getElementById('audio-settings'), wasHidden = panel.hidden;
      panel.hidden = false;
      const sizes = [...document.querySelectorAll('.player-btn')].map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
      panel.hidden = wasHidden;
      return sizes;
    })()`);
    check("Reproductor usa objetivos de 48 px", playerSizes.length === 3 && playerSizes.every(([w, h]) => w >= 48 && h >= 48), playerSizes);
    // K-28 D y K-30 G (tanda 2, 8 dic): el botón flotante deja el verde y comparte el único acento de acción de la luz.
    const fab = await evaluate(`(() => { const f = getComputedStyle(document.getElementById('wa-fab')), p = document.querySelector('.btn-primary[data-whatsapp-cta]'); return { fab: f.backgroundColor, ink: f.color, primary: p ? getComputedStyle(p).backgroundColor : null }; })()`);
    const lum = (rgb) => { const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map((v) => { const c = Number(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const fabContrast = (Math.max(lum(fab.fab), lum(fab.ink)) + 0.05) / (Math.min(lum(fab.fab), lum(fab.ink)) + 0.05);
    check("WhatsApp lleva el acento de acción de la luz", fab.fab === fab.primary && !/rgba\(.*, 0\)$/.test(fab.fab) && fabContrast >= 4.5, { ...fab, contrast: Math.round(fabContrast * 100) / 100 });
  });

  await run("nosotras-geometria", async () => {
    await viewport(390, 844);
    await switchView("nosotras");
    const rows = [];
    for (const hold of [0, .22, .50, .69, .91, 1]) {
      await evaluate(`(() => { const track = document.querySelector('.founder-track'), top = track.getBoundingClientRect().top + scrollY, span = track.offsetHeight - innerHeight; scrollTo({ top: top + span * ${hold}, behavior: 'instant' }); return true; })()`);
      await pause(500);
      rows.push(await evaluate(`(() => {
        const panel = document.querySelector('[data-founder-panel]:not([inert])');
        if (!panel) return null;
        const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
        const items = [...panel.querySelectorAll('.founder-name, .founder-photo-crop, .founder-portrait-quote, .founder-note, .workshop-title, .workshop-photos, .founder-finale-copy, .founder-finale-photo')].filter((el) => getComputedStyle(el).visibility !== 'hidden').map((el) => ({ name: el.className, rect: rect(el) }));
        const overlaps = [];
        for (let i = 0; i < items.length; i += 1) for (let j = i + 1; j < items.length; j += 1) {
          const a = items[i].rect, b = items[j].rect;
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) overlaps.push([items[i].name, items[j].name]);
        }
        return { hold: ${hold}, panel: panel.className, items, overlaps, viewport: { width: innerWidth, height: innerHeight } };
      })()`));
    }
    report.diagnostics.nosotras = rows;
  });

  check("Sin respuestas HTTP ≥400", report.badResponses.length === 0, report.badResponses);
  check("Sin excepciones JS", report.errors.length === 0, report.errors);
  report.failures = failures;
  await writeFile(new URL("report.json", OUT), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (failures.length) process.exitCode = 1;
} finally {
  socket?.close();
  if (targetId) { try { await fetch(`http://127.0.0.1:${PORT}/json/close/${targetId}`); } catch (_err) {} }
  chrome.kill();
  await rm(userData, { recursive: true, force: true }).catch(() => {});
}
