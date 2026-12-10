import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// QA de Luz de tarde (#142) sobre la landing servida en 8090. Capturas e informe en capturas/ (ignorada).
const BASE = process.env.MACA_QA_ORIGIN || "http://127.0.0.1:8090/";
const CAPTURES_DIR = new URL("./capturas/luz-de-tarde/", import.meta.url);
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const CDP_PORT = 9244;

await mkdir(CAPTURES_DIR, { recursive: true });

const landingHtml = await fetch(BASE).then((r) => r.text());
assert(landingHtml.includes("luz-de-tarde.js"), "index.html debe cargar luz-de-tarde.js");

const userDataDir = mkdtempSync(path.join(os.tmpdir(), "maca-luz-de-tarde-chrome-"));
const chrome = spawn(
  CHROME_PATH,
  [
    "--headless=new",
    "--disable-gpu",
    "--mute-audio",
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${userDataDir}`,
    "about:blank"
  ],
  { stdio: "ignore", windowsHide: true }
);

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForDevtools() {
  const until = Date.now() + 10000;
  while (Date.now() < until) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
      if (res.ok) return;
    } catch (_e) {}
    await pause(120);
  }
  throw new Error("Chrome CDP 9244 no respondió");
}

let socket = null;
let targetId = "";
const report = {
  moonlightAndExclusiveDecor: {},
  scrollAnimation: {},
  modalSpotlight: {},
  sublandingsContrast: {},
  skyToggleSync: {},
  responsiveGeometry: {},
  transitionSounds: {},
  transitions: {},
  rapidSwitching: {},
  checks: {},
  reducedMotion: {},
  localTimeNight: {},
  errors: []
};

try {
  await waitForDevtools();
  const target = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
  targetId = target.id;
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));

  let msgId = 0;
  const pending = new Map();
  const exceptions = [];
  socket.addEventListener("message", ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.method === "Runtime.exceptionThrown") {
      const desc = msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || "Runtime exception";
      console.error("CHROME EXCEPTION:", desc);
      exceptions.push(desc);
    }
    const cb = pending.get(msg.id);
    if (!cb) return;
    pending.delete(msg.id);
    if (msg.error) cb.reject(new Error(msg.error.message));
    else cb.resolve(msg.result);
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      pending.set(++msgId, { resolve, reject });
      socket.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async function evaluate(expression) {
    const res = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert(!res.exceptionDetails, res.exceptionDetails?.exception?.description || res.exceptionDetails?.text || "Eval error");
    return res.result.value;
  }

  async function waitFor(expression, timeoutMs = 8000) {
    const until = Date.now() + timeoutMs;
    while (Date.now() < until) {
      if (await evaluate(expression)) return;
      await pause(30);
    }
    throw new Error("Timeout esperando: " + expression);
  }

  async function click(selector) {
    // K-30 G: los radios de Luz del panel ya no se ven (0 px); el arco los reemplaza. Tocar un punto del arco lleva a la
    // luz más cercana: se toca el punto de la luz pedida en el arco visible (cabecera; en móvil, el del panel).
    const option = selector.match(/data-atmosphere-option="(\w+)"/);
    if (option && await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return !r || r.width === 0; })()`)) {
      const scope = await evaluate("document.querySelector('.site-header .arco-luz')?.getBoundingClientRect().width > 0 ? '.site-header' : '#audio-settings'");
      // En escritorio el panel abierto tapa el arco de la cabecera; en móvil el arco vive dentro del panel.
      const panelHidden = await evaluate("document.getElementById('audio-settings').hidden");
      if ((scope === ".site-header") !== panelHidden) {
        await click("#audio-settings-toggle");
        await pause(150);
      }
      await tapArc(scope, option[1]);
      return;
    }
    // Los radios de Luz viven en el panel del engrane; tocar fuera (p. ej. el altavoz) lo cierra.
    if (selector.includes("data-atmosphere-option") && await evaluate("document.getElementById('audio-settings').hidden")) {
      await click("#audio-settings-toggle");
      await pause(120);
    }
    // Las View Transitions de la landing (cierre del modal, cortina) cubren la página unos cientos de ms:
    // se espera a que el punto caiga en el elemento, como haría una persona.
    let pt = null;
    const until = Date.now() + 2500;
    do {
      pt = await evaluate(`(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        const hit = document.elementFromPoint(x, y);
        return { x, y, ready: !!hit && (hit === el || el.contains(hit)) };
      })()`);
      if (!pt || pt.ready) break;
      await pause(50);
    } while (Date.now() < until);
    assert(pt, "Elemento no encontrado para click: " + selector);
    for (const type of ["mousePressed", "mouseReleased"]) {
      await send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    }
  }

  // K-30 G (tanda 2, 8 dic): el arco del cielo reemplaza a la píldora. Tocar el sol o la luna pasa a la luz siguiente,
  // como el toque de la píldora. Los radios del arco son solo de teclado; el toque cae en su capa táctil.
  async function tapArc(scope, luz) {
    // Como click(): se espera a que el punto caiga en el arco (la cortina o el cierre del modal lo cubren un momento).
    let pt = null;
    const until = Date.now() + 2500;
    do {
      pt = await evaluate(`(() => {
        const orb = document.querySelector(${JSON.stringify(scope + " .arco-luz " + (luz ? `.arco-hit[data-luz="${luz}"]` : ".arco-orbe"))});
        if (!orb) return null;
        const r = orb.getBoundingClientRect();
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        const hit = document.elementFromPoint(x, y);
        return { x, y, ready: !!hit && !!hit.closest(".arco-luz"), hit: hit ? (hit.id || hit.className) : null };
      })()`);
      if (!pt || pt.ready) break;
      await pause(50);
    } while (Date.now() < until);
    assert(pt, "Arco no encontrado en " + scope);
    if (!pt.ready) report.arcTapCovered = (report.arcTapCovered || []).concat({ scope, hit: pt.hit });
    for (const type of ["mousePressed", "mouseReleased"]) {
      await send("Input.dispatchMouseEvent", { type, x: pt.x, y: pt.y, button: "left", clickCount: 1 });
    }
  }

  async function key(keyVal, code, vk) {
    for (const type of ["keyDown", "keyUp"]) {
      await send("Input.dispatchKeyEvent", { type, key: keyVal, code, windowsVirtualKeyCode: vk });
    }
  }

  async function snap(filename) {
    const { data } = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
    await writeFile(new URL(filename, CAPTURES_DIR), Buffer.from(data, "base64"));
  }

  async function setViewport(width, height, reduced = false) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }]
    });
  }

  async function openFresh(url) {
    // #195: la luz elegida a mano se guarda; una visita nueva empieza sin ella.
    try { await evaluate("try { localStorage.removeItem('maca_landing_atmosphere_v1'); localStorage.removeItem('maca_landing_phase_v1'); } catch (_e) {} true"); } catch (_e) {}
    await send("Page.navigate", { url });
    await waitFor("document.readyState === 'complete' && !!window.MacaApp && !!window.MacaAtmosphere && !MacaApp.getIntroState().active");
  }

  async function inspectFX() {
    return evaluate(`(() => {
      const fx = document.querySelector(".atmo-transition-fx");
      const panel = document.getElementById("audio-settings");
      const glints = fx ? Array.from(fx.querySelectorAll(".fx-glint path")).map((p) => p.getAttribute("fill")) : [];
      return {
        // #195: con el cielo (luz-cielo.js) no hay coreografía; el viaje del cielo es la capa de transición.
        fxCount: document.querySelectorAll(".atmo-transition-fx").length + (window.MacaCielo && MacaCielo.__debug.anims ? 1 : 0),
        transition: fx ? fx.dataset.transition : (window.MacaCielo && MacaCielo.__debug.anims ? MacaAtmosphere.getState().lastTrip : null),
        sunsetWaves: fx ? fx.querySelectorAll(".fx-sunset-wave").length : 0,
        pollen: fx ? fx.querySelectorAll(".fx-pollen").length : 0,
        leaves: fx ? fx.querySelectorAll(".fx-leaf").length : 0,
        twilightWaves: fx ? fx.querySelectorAll(".fx-twilight-wave").length : 0,
        fireflies: fx ? fx.querySelectorAll(".fx-firefly").length : 0,
        glints: fx ? fx.querySelectorAll(".fx-glint").length : 0,
        glintColors: glints,
        dawnGlow: fx ? fx.querySelectorAll(".fx-dawn-glow").length : 0,
        petals: fx ? fx.querySelectorAll(".fx-petal").length : 0,
        fxZ: fx ? Number(getComputedStyle(fx).zIndex) : null,
        panelZ: panel ? Number(getComputedStyle(panel).zIndex) : null,
        panelBg: panel ? getComputedStyle(panel).backgroundColor : null
      };
    })()`);
  }

  async function inspectDecor() {
    return evaluate(`(() => {
      const sunRays = document.querySelector(".atmo-rays-sun");
      const moonRays = document.querySelector(".atmo-rays-moon");
      const leftBranch = document.querySelector(".atmo-botanical-left");
      const stars = document.querySelector(".atmo-night-stars");
      const petalsLayer = document.querySelector(".petals-layer");
      const moonStop = document.querySelector("#macaMoonRayGrad stop");
      const backLayer = document.getElementById("maca-atmosphere-back");
      return {
        atmosphere: document.body.dataset.atmosphere,
        sunRaysOp: sunRays ? Number(getComputedStyle(sunRays).opacity) : null,
        moonRaysOp: moonRays ? Number(getComputedStyle(moonRays).opacity) : null,
        moonGradStartColor: moonStop ? moonStop.getAttribute("stop-color") : null,
        branchOp: leftBranch ? Number(getComputedStyle(leftBranch).opacity) : null,
        starsOp: stars ? Number(getComputedStyle(stars).opacity) : null,
        petalsOp: petalsLayer ? Number(getComputedStyle(petalsLayer).opacity) : null,
        branchYVar: backLayer ? backLayer.style.getPropertyValue("--branch-y") : ""
      };
    })()`);
  }

  async function measureContrast(selector) {
    return evaluate(`(() => {
      function parseRgb(str) {
        const m = String(str || "").match(/rgba?\\((\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?)(?:,\\s*(\\d+(?:\\.\\d+)?))?\\)/);
        if (!m) return null;
        return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
      }
      function blend(fg, bg) {
        const a = fg.a;
        return {
          r: Math.round(fg.r * a + bg.r * (1 - a)),
          g: Math.round(fg.g * a + bg.g * (1 - a)),
          b: Math.round(fg.b * a + bg.b * (1 - a)),
          a: 1
        };
      }
      function lum(c) {
        const f = [c.r, c.g, c.b].map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
      }
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const chain = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const c = parseRgb(getComputedStyle(cur).backgroundColor);
        if (c && c.a > 0) chain.unshift(c);
        cur = cur.parentElement;
      }
      let bg = { r: 245, g: 241, b: 234, a: 1 };
      for (const layer of chain) bg = layer.a >= 0.999 ? layer : blend(layer, bg);
      const fgRaw = parseRgb(getComputedStyle(el).color);
      const fg = fgRaw.a >= 0.999 ? fgRaw : blend(fgRaw, bg);
      const l1 = lum(fg);
      const l2 = lum(bg);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      return { ratio: Number(ratio.toFixed(2)), fg: getComputedStyle(el).color, bg: \`rgb(\${bg.r}, \${bg.g}, \${bg.b})\` };
    })()`);
  }

  async function measureHeaderGeometry(viewportWidth) {
    return evaluate(`(() => {
      const vw = ${viewportWidth};
      const items = [
        ["brand", ".brand-link"],
        ["nav", ".view-nav"],
        ["soundWrap", ".sound-control-wrap"],
        ["soundControls", ".sound-controls"],
        ["sky", ".site-header .arco-luz"]
      ];
      const rects = {};
      for (const [key, sel] of items) {
        const el = document.querySelector(sel);
        if (!el) { rects[key] = null; continue; }
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        rects[key] = {
          visible: cs.display !== "none" && r.width > 0 && r.height > 0,
          left: Math.round(r.left * 10) / 10,
          right: Math.round(r.right * 10) / 10,
          top: Math.round(r.top * 10) / 10,
          bottom: Math.round(r.bottom * 10) / 10,
          width: Math.round(r.width * 10) / 10,
          height: Math.round(r.height * 10) / 10
        };
      }
      function overlaps(a, b) {
        if (!a || !b || !a.visible || !b.visible) return false;
        return !(a.right <= b.left + 0.5 || a.left >= b.right - 0.5 || a.bottom <= b.top + 0.5 || a.top >= b.bottom - 0.5);
      }
      // Píldora del cielo y también navegación contra iconos de audio (choque visto a 960 px).
      const skyOverlap = ["brand", "nav", "soundWrap", "soundControls"].some((k) => overlaps(rects.sky, rects[k]))
        || overlaps(rects.nav, rects.soundControls) || overlaps(rects.brand, rects.nav);
      return {
        vw,
        rects,
        skyInsideViewport: rects.sky && rects.sky.visible ? (rects.sky.left >= 0 && rects.sky.right <= vw + 0.5) : null,
        skyOverlap,
        gapFromSoundControls: (rects.sky && rects.sky.visible && rects.soundControls) ? Math.round((rects.sky.left - rects.soundControls.right) * 10) / 10 : null
      };
    })()`);
  }

  await send("Page.enable");
  await send("Runtime.enable");

  // ---------- 1. Geometría 1920, píldora celestial, 6 sonidos + decoración exclusiva ----------
  await setViewport(1920, 1080, false);
  await openFresh(BASE + "?visita=recarga&hora=15:00");
  await pause(150);

  // Captura Día con píldora celestial en esquina derecha
  const geo1920 = await measureHeaderGeometry(1920);
  assert(geo1920.rects.sky.visible, "El arco de luz debe verse en 1920");
  assert(geo1920.rects.sky.height >= 48, "Objetivo táctil >= 48 px");
  assert(geo1920.skyInsideViewport && !geo1920.skyOverlap, "Sin traslape ni desborde en 1920");
  // K-30 G pone el arco junto a los íconos de sonido: la regla del ala derecha (gap >= 180, #142) ya no aplica.
  report.responsiveGeometry.w1920 = geo1920;
  await snap("r4-dia-pill-1920.png");

  // Activar sonido de florería (#sound-toggle) para probar los 6 cues de transición
  const soundPressedInitially = await evaluate("document.getElementById('sound-toggle').getAttribute('aria-pressed')");
  if (soundPressedInitially !== "true") {
    await click("#sound-toggle");
    await pause(80);
  }
  assert.equal(await evaluate("document.getElementById('sound-toggle').getAttribute('aria-pressed')"), "true");

  // 1a) Píldora click 1: Día -> Atardecer (sonido golden-sunset-bloom)
  await tapArc(".site-header");
  await pause(900);
  const d2a = await inspectFX();
  const sD2A = (await evaluate("MacaAtmosphere.getState()")).lastTransitionSound;
  assert.equal(d2a.transition, "dia-to-atardecer");
  assert.equal(sD2A.cue, "golden-sunset-bloom");
  assert.equal(sD2A.played, true);
  report.transitions.diaToAtardecer = d2a;
  await pause(1700);
  assert.equal((await evaluate("MacaAtmosphere.getState()")).skyToggleState, "atardecer");
  assert.equal(await evaluate("document.querySelector('[data-atmosphere-option=\"atardecer\"]').getAttribute('aria-checked')"), "true");

  const decorAtardecer = await inspectDecor();
  assert(decorAtardecer.branchOp > 0.5, "Ramas deben verse en Atardecer");
  assert(decorAtardecer.petalsOp === 0, "Pétalos permanentes ocultos en Atardecer");
  assert(decorAtardecer.starsOp < 0.05, "Estrellas ocultas en Atardecer");
  await snap("r4-atardecer-pill-1920.png");

  // Scroll animation de ramas en Atardecer
  await evaluate("window.scrollTo(0, 620)");
  await pause(380);
  const scrollMid = await evaluate("MacaAtmosphere.getState().scrollState");
  assert(Math.abs(scrollMid.branchY) > 1, "Las ramas deben animarse suavemente con el scroll: " + JSON.stringify(scrollMid));
  await evaluate("window.scrollTo({ top: 0, behavior: 'instant' })");
  await pause(200);
  report.scrollAnimation = scrollMid;

  // Modal de ramo (#ramo-dialog) con reflector cálido y cierre suave
  await click('[data-open-ramo]');
  await waitFor("document.getElementById('ramo-dialog').open && document.body.classList.contains('is-dialog-open')");
  await pause(420);
  assert(await evaluate("!!document.querySelector('#ramo-dialog .dialog-spotlight')"), "Debe existir reflector en modal");
  await snap("r4-modal-atardecer-1920.png");
  await click("#dialog-close");
  await pause(60);
  // K-22 B (tanda 2): con transiciones de vista, el cierre con peso de app.js marca .is-saliendo; .is-closing queda
  // solo para navegadores sin ellas (luz-de-tarde.js).
  const sawClosingClass = await evaluate("(() => { const d = document.getElementById('ramo-dialog'); return d.classList.contains('is-closing') || d.classList.contains('is-saliendo') || !d.open; })()");
  assert(sawClosingClass, "El modal debe aplicar cierre suave (.is-saliendo o .is-closing)");
  await waitFor("!document.getElementById('ramo-dialog').open && !document.body.classList.contains('is-dialog-open') && (document.body.dataset.mood || '') === ''", 1200);
  await pause(320);
  report.modalSpotlight.atardecerClose = "PASS";

  // Contraste hero en Atardecer
  report.sublandingsContrast.atardecerHeroH1 = await measureContrast(".hero h1");
  assert(report.sublandingsContrast.atardecerHeroH1.ratio >= 4.5);

  // 1b) Píldora click 2: Atardecer -> Noche (sonido moonlight-starlight)
  await tapArc(".site-header");
  await pause(850);
  const a2n = await inspectFX();
  const sA2N = (await evaluate("MacaAtmosphere.getState()")).lastTransitionSound;
  assert.equal(a2n.transition, "atardecer-to-noche");
  assert.equal(sA2N.cue, "moonlight-starlight");
  assert.equal(sA2N.played, true);
  assert(a2n.glintColors.every((c) => c === "#FFFFFF" || c === "#DCE8F5"), "Destellos en Noche deben ser blancos/plata");
  report.transitions.atardecerToNoche = a2n;
  await pause(1550);

  const decorNoche = await inspectDecor();
  assert(decorNoche.moonRaysOp > 0.9, "Rayos blancos lunares activos en Noche");
  assert(decorNoche.sunRaysOp < 0.05, "Rayos dorados solares apagados en Noche");
  assert.equal(decorNoche.moonGradStartColor, "#FFFFFF");
  assert(decorNoche.starsOp > 0.85, "Estrellas activas en Noche");
  assert(decorNoche.branchOp < 0.05, "Ramas ocultas fuera de Atardecer");
  assert(decorNoche.petalsOp === 0, "Pétalos base ocultos en Noche");
  report.moonlightAndExclusiveDecor = { atardecer: decorAtardecer, noche: decorNoche };
  report.sublandingsContrast.nocheHeroH1 = await measureContrast(".hero h1");
  assert(report.sublandingsContrast.nocheHeroH1.ratio >= 7.0);
  await snap("r4-noche-luna-blanca-1920.png");

  // Modal de ramo en Noche con cierre por Escape
  await click('[data-open-ramo]');
  await waitFor("document.getElementById('ramo-dialog').open");
  await pause(420);
  await snap("r4-modal-noche-1920.png");
  await key("Escape", "Escape", 27);
  await waitFor("!document.getElementById('ramo-dialog').open && !document.body.classList.contains('is-dialog-open')", 1200);
  await pause(320);
  report.modalSpotlight.nocheEscapeClose = "PASS";

  // Sublanding Reseñas en Noche
  await click('.view-nav-pill[data-switch-view="resenas"]');
  await waitFor("document.body.dataset.activeView === 'resenas' && !document.getElementById('view-curtain').classList.contains('is-running')");
  await pause(650);
  const resenasNoche = await measureContrast('#view-resenas h1, #view-resenas h2');
  const resenasCard = await evaluate("(() => { const b = document.querySelector('#view-resenas .review-proof-btn'); return b ? getComputedStyle(b).backgroundColor : null; })()");
  const resenasBranchOp = await evaluate("Number(getComputedStyle(document.querySelector('.atmo-botanical-left')).opacity)");
  assert.equal(await evaluate("document.body.dataset.chroma"), "blush");
  assert(resenasNoche.ratio >= 7.0, "Contraste Reseñas en Noche >= 7:1, actual=" + resenasNoche.ratio);
  assert(resenasCard !== "rgb(255, 253, 249)", "Tarjetas Reseñas deben adaptarse en Noche");
  assert(resenasBranchOp < 0.05, "Ramas no aparecen en sublandings");
  report.sublandingsContrast.resenasNoche = { ...resenasNoche, reviewCardBg: resenasCard, branchOp: resenasBranchOp };
  await snap("r4-resenas-noche-1920.png");

  // Sublanding Cómo pedir en Atardecer
  await tapArc(".site-header"); // noche -> dia (dawn-petal-rise)
  await pause(900);
  const n2d = await inspectFX();
  const sN2D = (await evaluate("MacaAtmosphere.getState()")).lastTransitionSound;
  assert.equal(n2d.transition, "noche-to-dia");
  assert.equal(sN2D.cue, "dawn-petal-rise");
  assert.equal(sN2D.played, true);
  report.transitions.nocheToDia = n2d;
  await pause(1400);

  await click('.view-nav-pill[data-switch-view="como-pedir"]');
  await waitFor("document.body.dataset.activeView === 'como-pedir' && !document.getElementById('view-curtain').classList.contains('is-running')");
  await pause(300);

  // Abrir engrane para probar las 3 transiciones restantes + sincronía con píldora
  await click("#audio-settings-toggle");
  await pause(120);
  await click('[data-atmosphere-option="noche"]'); // dia -> noche
  await pause(900);
  const d2n = await inspectFX();
  const sD2N = (await evaluate("MacaAtmosphere.getState()")).lastTransitionSound;
  assert.equal(d2n.transition, "dia-to-noche");
  assert.equal(sD2N.cue, "twilight-descent-stars");
  assert.equal(sD2N.played, true);
  report.transitions.diaToNoche = d2n;
  await pause(1400);
  assert.equal((await evaluate("MacaAtmosphere.getState()")).skyToggleState, "noche");

  await click('[data-atmosphere-option="atardecer"]'); // noche -> atardecer
  await pause(900);
  const n2a = await inspectFX();
  const sN2A = (await evaluate("MacaAtmosphere.getState()")).lastTransitionSound;
  assert.equal(n2a.transition, "noche-to-atardecer");
  assert.equal(sN2A.cue, "warm-dusk-return");
  assert.equal(sN2A.played, true);
  report.transitions.nocheToAtardecer = n2a;
  await pause(1400);
  report.sublandingsContrast.comoPedirAtardecerH1 = await measureContrast('#view-como-pedir h1');
  assert(report.sublandingsContrast.comoPedirAtardecerH1.ratio >= 4.5);

  await click('[data-atmosphere-option="dia"]'); // atardecer -> dia
  await pause(900);
  const a2d = await inspectFX();
  const sA2D = (await evaluate("MacaAtmosphere.getState()")).lastTransitionSound;
  assert.equal(a2d.transition, "atardecer-to-dia");
  assert.equal(sA2D.cue, "petal-cascade-day");
  assert.equal(sA2D.played, true);
  report.transitions.atardecerToDia = a2d;
  await pause(1400);

  report.skyToggleSync = { bidirectionalOk: true };

  // Prueba de sonido silenciado (#sound-toggle OFF)
  await click("#sound-toggle");
  await pause(80);
  assert.equal(await evaluate("document.getElementById('sound-toggle').getAttribute('aria-pressed')"), "false");
  await click('[data-atmosphere-option="noche"]');
  await pause(250);
  const mutedSound = (await evaluate("MacaAtmosphere.getState()")).lastTransitionSound;
  assert.equal(mutedSound.played, false);
  assert.equal(mutedSound.reason, "muted");
  await pause(2000);
  await click("#sound-toggle"); // reactivar para probar limpieza rápida con sonido
  await pause(80);

  report.transitionSounds = {
    diaToAtardecer: sD2A,
    atardecerToNoche: sA2N,
    nocheToDia: sN2D,
    diaToNoche: sD2N,
    nocheToAtardecer: sN2A,
    atardecerToDia: sA2D,
    whenMuted: mutedSound
  };

  // ---------- 2. Cambio rápido consecutivo sin huérfanos visuales ni de audio ----------
  await click('[data-atmosphere-option="atardecer"]');
  await pause(320);
  assert.equal((await inspectFX()).fxCount, 1);
  await click('[data-atmosphere-option="noche"]');
  await pause(320);
  assert.equal((await inspectFX()).fxCount, 1);
  await click('[data-atmosphere-option="dia"]');
  await pause(320);
  assert.equal((await inspectFX()).fxCount, 1);
  await pause(2200);
  const afterRapid = await evaluate("MacaAtmosphere.getState()");
  assert.equal(afterRapid.transitionFxCount, 0);
  assert.equal(afterRapid.activeSoundNodeCount, 0, "Sin nodos de audio colgados tras cambios rápidos");
  assert.equal(afterRapid.atmosphere, "dia");
  report.rapidSwitching = { maxConcurrentLayers: 1, finalFxCount: afterRapid.transitionFxCount, finalSoundNodes: afterRapid.activeSoundNodeCount };

  // ---------- 3. Luz de la hora al abrir, Día -> Noche blanco esquinero y anchos 1440 / 1280 / 960 ----------
  // Decisión 27 (Ignacio, 9 dic): sin una luz guardada, la página abre ya en la luz de la hora y la primera música no la
  // cambia. El viaje Día -> Noche con destellos blancos se prueba con el arco, desde Día.
  await openFresh(BASE + "?visita=recarga&hora=21:00");
  const openedAtNight = await inspectFX();
  assert.equal((await evaluate("MacaAtmosphere.getState()")).atmosphere, "noche", "A las 21:00 la página abre en Noche");
  assert.equal(openedAtNight.fxCount, 0, "Abrir en la luz de la hora no hace viaje");
  await click("#music-toggle");
  await waitFor("!document.querySelector('#music-track').paused");
  await pause(950);
  assert.equal((await inspectFX()).fxCount, 0, "La primera música no cambia la luz");
  assert.equal((await evaluate("MacaAtmosphere.getState()")).atmosphere, "noche");
  report.lightOfTheHour = { at2100: "noche", fxOnOpen: openedAtNight.fxCount, fxAfterMusic: 0 };
  await click("#music-toggle");
  await waitFor("document.querySelector('#music-track').paused");

  await openFresh(BASE + "?visita=recarga&hora=15:00");
  await pause(150);
  await click('[data-atmosphere-option="noche"]'); // dia -> noche con el arco
  await pause(900);
  const midNightLocal = await inspectFX();
  assert.equal(midNightLocal.transition, "dia-to-noche");
  assert(midNightLocal.glintColors.every((c) => c === "#FFFFFF" || c === "#DCE8F5"));
  await snap("r4-trans-dia-a-noche-blanca-1920.png");
  // Espera al final del viaje para que los anchos intermedios se capturen en Noche estable.
  await waitFor("MacaAtmosphere.getState().transitionFxCount === 0", 6000);
  await pause(600);

  for (const [w, h, cap] of [[1440, 900, null], [1280, 800, "r4-header-1280.png"], [960, 800, "r4-header-960.png"]]) {
    await setViewport(w, h, false);
    await pause(220);
    const geo = await measureHeaderGeometry(w);
    assert(geo.rects.sky.visible, `El arco de luz debe verse en ${w}`);
    assert(geo.rects.sky.height >= 48, `Height >= 48 en ${w}`);
    assert(geo.skyInsideViewport && !geo.skyOverlap, `Sin traslape ni desborde en ${w}: ${JSON.stringify(geo)}`);
    report.responsiveGeometry["w" + w] = geo;
    if (cap) await snap(cap);
  }

  // ---------- 4. Móvil 360x800 y 320x800 ----------
  await setViewport(360, 800, false);
  await openFresh(BASE + "?visita=recarga&hora=15:00");
  await pause(150);
  const baseline360 = await evaluate(`[".site-header", ".brand-link", "#bouquet-grid"].map(s => document.querySelector(s).getBoundingClientRect().toJSON())`);
  const geo360 = await measureHeaderGeometry(360);
  assert.equal(geo360.rects.sky.visible, false, "El arco de cabecera se oculta en 360px");
  report.responsiveGeometry.w360 = geo360;

  await click("#audio-settings-toggle");
  await pause(140);
  const panel360 = await evaluate(`(() => {
    const p = document.getElementById("audio-settings");
    const skyPanel = document.querySelector("#audio-settings .arco-luz");
    const labelsAndInputs = p.querySelectorAll("h2, label, input[type='range'], input[type='number'], #atmosphere-label, #audio-settings .arco-luz, [data-atmosphere-option]").length;
    const cs = getComputedStyle(skyPanel);
    const r = skyPanel.getBoundingClientRect();
    return {
      panelVisibleCount: labelsAndInputs,
      skyPanelVisible: cs.display !== "none" && r.width > 0,
      // K-30 G: el arco dibuja 40 px; su capa táctil (.arco-tactil) da el objetivo de toque.
      skyPanelHeight: Math.round((skyPanel.querySelector(".arco-tactil") || skyPanel).getBoundingClientRect().height)
    };
  })()`);
  assert(panel360.panelVisibleCount <= 12, "Panel <= 12 elementos: " + panel360.panelVisibleCount);
  assert(panel360.skyPanelVisible && panel360.skyPanelHeight >= 48);
  report.responsiveGeometry.panel360 = panel360;

  await tapArc("#audio-settings"); // dia -> atardecer
  await pause(1900);
  await tapArc("#audio-settings"); // atardecer -> noche
  await pause(1950);
  assert.equal((await evaluate("MacaAtmosphere.getState()")).atmosphere, "noche");
  await snap("r4-panel-noche-360.png");
  await click("#audio-settings-toggle");
  await pause(140);
  await snap("r4-noche-360.png");

  // 320px header untouched
  await setViewport(320, 800, false);
  await pause(140);
  const geo320 = await measureHeaderGeometry(320);
  assert.equal(geo320.rects.sky.visible, false);
  report.responsiveGeometry.w320 = geo320;

  // ---------- 5. Regresiones: pausa a mitad, error de audio, fronteras horarias y reduced motion ----------
  await setViewport(1280, 800, false);
  // #195: la hora de Atardecer depende del sol del día en que corre la QA: media hora antes de la puesta.
  const horaTarde = await evaluate("(() => { const s = MacaAtmosphere.__macaResolveSolar(new Date()).sunset - 30; return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0'); })()");
  // Decisión 27: la página abre ya en Atardecer y la música no viaja. Lo que queda por probar es que pausar la música no
  // deje capas del viaje (antes se pausaba a mitad del viaje de la primera música).
  await openFresh(BASE + "?visita=recarga&hora=" + horaTarde);
  assert.equal((await evaluate("MacaAtmosphere.getState()")).atmosphere, "atardecer", "Media hora antes de la puesta abre en Atardecer");
  await click("#music-toggle");
  await waitFor("!document.querySelector('#music-track').paused");
  await pause(750);
  assert.equal((await inspectFX()).fxCount, 0, "La primera música no viaja");
  await click("#music-toggle");
  await waitFor("document.querySelector('#music-track').paused");
  await pause(260);
  assert.equal((await evaluate("MacaAtmosphere.getState()")).transitionFxCount, 0);
  report.checks.musicPauseNoLayers = "PASS";

  await openFresh(BASE + "?visita=recarga&hora=15:00");
  await evaluate("HTMLMediaElement.prototype.play = () => Promise.reject(new Error('Fallo simulado'))");
  await click("#music-toggle");
  await pause(250);
  const errSt = await evaluate("MacaAtmosphere.getState()");
  assert.equal(errSt.atmosphere, "dia");
  assert.equal(errSt.transitionFxCount, 0);
  report.checks.audioErrorNoTransition = "PASS";

  // Fronteras horarias + reduced motion 21:00
  // #195: la primera música sigue el sol de Zamora (NOAA). El 5 de diciembre sale a las 07:10 y se pone a las 18:10.
  const boundarySamples = ["03:00", "07:30", "12:00", "17:00", "18:45", "23:59"];
  const boundaries = await evaluate(`Object.fromEntries(${JSON.stringify(boundarySamples)}.map((t) => { const [h, m] = t.split(":").map(Number); const r = MacaAtmosphere.__macaResolveSolar(new Date(2026, 11, 5, h, m)); return [t, r.target + (r.phase ? "/" + r.phase : "")]; }))`);
  assert.deepEqual(boundaries, {
    "03:00": "noche/madrugada",
    "07:30": "dia",
    "12:00": "dia",
    "17:00": "atardecer",
    "18:45": "noche",
    "23:59": "noche"
  });

  await openFresh(BASE + "?visita=recarga&hora=21:00");
  await click("#music-toggle");
  await waitFor("!document.querySelector('#music-track').paused");
  await pause(3400);
  assert.equal((await evaluate("MacaAtmosphere.getState()")).atmosphere, "noche");
  await click("#audio-settings-toggle");
  await click('[data-atmosphere-option="atardecer"]');
  await pause(2000);
  await click("#music-toggle");
  await waitFor("document.querySelector('#music-track').paused");
  await click("#music-toggle");
  await waitFor("!document.querySelector('#music-track').paused");
  await pause(220);
  assert.equal((await evaluate("MacaAtmosphere.getState()")).atmosphere, "atardecer");
  report.localTimeNight = { boundaries, manualOverrideAtNight: "atardecer" };

  await setViewport(320, 800, true);
  await openFresh(BASE + "?visita=recarga&hora=21:00");
  await click("#music-toggle");
  await waitFor("!document.querySelector('#music-track').paused");
  await pause(300);
  const redNight = await evaluate("MacaAtmosphere.getState()");
  assert.equal(redNight.atmosphere, "noche");
  assert.equal(redNight.transitionFxCount, 0);
  report.reducedMotion = { musicNightAt2100: { atmosphere: redNight.atmosphere, transitionFxCount: redNight.transitionFxCount } };

  // 5.1 (#195): las 14 interrupciones del prototipo de la ronda 7 (7 casos × 2 caminos), en la landing real.
  // Camino «radio»: el radio del arco (lo que activa el teclado o un lector de pantalla). Camino «toque»: toque real del
  // puntero en el arco; a Madrugada se llega desde Noche con la flecha, como en el arco real (sin Zzz desde el 9 dic).
  // A 390 se repite el camino «radio» con el arco del panel. Al final: la luz y la fase pedidas, una sola luz marcada en
  // cada arco, ningún viaje ni capa de transición colgados y la página donde se pidió.
  {
    const CASOS = [
      ["dia→noche, a los 900 ms → dia", "dia", [[0, "noche"], [900, "dia"]], ["dia", ""]],
      ["noche→atardecer, a los 800 ms → noche", "noche", [[0, "atardecer"], [800, "noche"]], ["noche", ""]],
      ["madrugada→dia, a los 700 ms → madrugada", "madrugada", [[0, "dia"], [700, "madrugada"]], ["noche", "madrugada"]],
      ["madrugada→dia, a los 1500 ms → noche", "madrugada", [[0, "dia"], [1500, "noche"]], ["noche", ""]],
      ["dia→madrugada, a los 1200 ms → atardecer", "dia", [[0, "madrugada"], [1200, "atardecer"]], ["atardecer", ""]],
      ["noche→madrugada→noche→madrugada seguidos", "noche", [[0, "madrugada"], [200, "noche"], [400, "madrugada"]], ["noche", "madrugada"]],
      ["madrugada→atardecer y a los 900 ms ir a Cómo pedir", "madrugada", [[0, "atardecer"], [900, "#como-pedir"]], ["atardecer", ""]],
    ];
    const settled = "(() => { const s = MacaAtmosphere.getState(); return (!window.MacaCielo || MacaCielo.__debug.anims === 0) && document.querySelectorAll('.atmo-transition-fx').length === 0 && !s.activeTransition && !document.getElementById('view-curtain')?.classList.contains('is-running'); })()";
    const pedido = "(() => { const s = MacaAtmosphere.getState(); return s.atmosphere === 'noche' && s.phase === 'madrugada' ? 'madrugada' : s.atmosphere; })()";
    async function abrirLimpio(url) {
      // Page.navigate vuelve antes de cambiar de documento: se marca la página vieja y se espera la nueva.
      await evaluate("try { localStorage.removeItem('maca_landing_atmosphere_v1'); localStorage.removeItem('maca_landing_phase_v1'); } catch (_e) {} window.__qaPaginaVieja = true; true");
      await send("Page.navigate", { url });
      await waitFor("!window.__qaPaginaVieja && document.readyState === 'complete' && !!window.MacaApp && !!window.MacaAtmosphere && !MacaApp.getIntroState().active", 12000);
    }
    async function paso(scope, camino, que) {
      if (que.startsWith("#")) {
        // En el celular la cabecera no lleva pestañas: se cambia de vista desde el dock.
        const vista = que.slice(1);
        const sel = await evaluate(`[".view-nav-pill", ".mobile-view-dock .dock-btn"].map((s) => s + '[data-switch-view="${vista}"]').find((s) => document.querySelector(s)?.getBoundingClientRect().width > 0) || ""`);
        assert(sel, "sin botón visible para " + vista);
        await click(sel);
        return;
      }
      if (camino === "radio") {
        await evaluate(`document.querySelector(${JSON.stringify(scope + ` .arco-hit[data-luz="${que}"]`)}).click(), true`);
        return;
      }
      if (que !== "madrugada") { await tapArc(scope, que); return; }
      if (await evaluate(pedido) !== "noche") { await tapArc(scope, "noche"); await pause(120); }
      await evaluate(`document.querySelector(${JSON.stringify(scope + ' .arco-hit[data-luz="noche"]')}).focus(), true`);
      await key("ArrowRight", "ArrowRight", 39);
    }
    const corridas = [[1280, 800, "radio"], [1280, 800, "toque"], [390, 844, "radio"]];
    report.interrupciones = [];
    for (const [width, height, camino] of corridas) {
      await setViewport(width, height);
      for (const [nombre, desde, pasos, [luz, fase]] of CASOS) {
        await abrirLimpio(BASE + `?visita=recarga&hora=15:00&ambiente=${desde === "madrugada" ? "noche" : desde}`);
        if (desde === "madrugada") await evaluate("MacaAtmosphere.setFase('madrugada'), true");
        await waitFor(settled, 9000);
        await pause(300);
        const scope = await evaluate("document.querySelector('.site-header .arco-luz')?.getBoundingClientRect().width > 0 ? '.site-header' : '#audio-settings'");
        const t0 = Date.now();
        for (const [ms, que] of pasos) {
          const falta = ms - (Date.now() - t0);
          if (falta > 0) await pause(falta);
          await paso(scope, camino, que);
        }
        await waitFor(settled, 9000);
        await pause(400);
        const r = await evaluate(`(() => {
          const s = MacaAtmosphere.getState();
          const arcos = [...document.querySelectorAll('.arco-luz')].map((a) => [...a.querySelectorAll('.arco-hit[aria-checked="true"]')].map((b) => b.dataset.luz).join('+'));
          return { luz: s.atmosphere, fase: s.phase || '', bodyLuz: document.body.dataset.atmosphere, htmlFase: document.documentElement.dataset.fase || '',
            vista: document.body.dataset.activeView, arcos, anims: window.MacaCielo ? MacaCielo.__debug.anims : 0,
            fx: document.querySelectorAll('.atmo-transition-fx').length, toggle: s.skyToggleState };
        })()`);
        const marcada = fase ? "madrugada" : luz;
        const etiqueta = `${width} ${camino} · ${nombre}`;
        assert.equal(r.luz, luz, `${etiqueta}: luz final ${r.luz}`);
        assert.equal(r.fase, fase, `${etiqueta}: fase final ${r.fase}`);
        assert.equal(r.bodyLuz, luz, `${etiqueta}: body en ${r.bodyLuz}`);
        assert.equal(r.htmlFase, fase, `${etiqueta}: html en fase ${r.htmlFase}`);
        assert(r.arcos.length >= 1 && r.arcos.every((a) => a === marcada), `${etiqueta}: arcos marcados ${r.arcos.join(" | ")}, se esperaba solo ${marcada}`);
        assert.equal(r.anims + r.fx, 0, `${etiqueta}: quedan ${r.anims} viajes y ${r.fx} capas`);
        if (pasos.some(([, que]) => que.startsWith("#"))) assert.equal(r.vista, "como-pedir", `${etiqueta}: vista ${r.vista}`);
        report.interrupciones.push(`${etiqueta}: ${r.luz}${r.fase ? "/" + r.fase : ""}, ${r.vista}, arcos ${r.arcos.join("|")}`);
      }
    }
    assert.equal(report.interrupciones.length, 21);
    await setViewport(1280, 800);
  }

  assert.deepEqual(exceptions, []);
  await writeFile(new URL("./qa-luz-de-tarde-report.json", CAPTURES_DIR), JSON.stringify(report, null, 2));
  console.log("QA RONDA 4 PASS:", JSON.stringify(report, null, 2));
} finally {
  if (socket) socket.close();
  if (targetId) {
    try { await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${targetId}`); } catch (_e) {}
  }
  chrome.kill();
  await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
}
