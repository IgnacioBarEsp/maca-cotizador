import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const BASE = process.env.MACA_QA_ORIGIN || "http://127.0.0.1:8090/";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const PORT = 9250;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const userData = mkdtempSync(path.join(os.tmpdir(), "maca-letras-madrugada-"));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--mute-audio", `--remote-debugging-port=${PORT}`, `--user-data-dir=${userData}`, "about:blank"], { stdio: "ignore", windowsHide: true });
const report = { viewports: {}, checks: { jsErrors: 0, http4xx5xx: 0, clipped: 0, touchableOverlap: 0, horizontalOverflow: 0, reducedMotionTransforms: 0,
  linea: { samples: 0, vivo: 0, covered: 0, clipped: 0, multiline: 0, offCenter: 0, underHeader: 0, overflow: 0, reducedTransforms: 0, faults: [] } }, requests: {} };
let socket;
let targetId;

try {
  const until = Date.now() + 10000;
  while (Date.now() < until) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch (_err) {}
    await pause(100);
  }
  const target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" }).then((res) => res.json());
  targetId = target.id;
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
  let id = 0;
  const pending = new Map();
  const exceptions = [];
  const badResponses = [];
  // Una carga que falla sin respuesta (p. ej. net::ERR_NO_BUFFER_SPACE del sistema) no llega a responseReceived: si cae
  // una hoja de estilos, la línea sale sin su CSS y la falla parece de la página. Se registra aparte para nombrar la causa.
  const requestUrls = new Map();
  const failedLoads = [];
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Network.requestWillBeSent") requestUrls.set(message.params.requestId, message.params.request.url);
    if (message.method === "Network.loadingFailed" && !message.params.canceled) failedLoads.push(`${message.params.errorText} ${requestUrls.get(message.params.requestId) || message.params.requestId}`);
    if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails?.text || "Runtime exception");
    if (message.method === "Network.responseReceived" && message.params.response.status >= 400) badResponses.push(message.params.response.url);
    const callback = pending.get(message.id);
    if (!callback) return;
    pending.delete(message.id);
    if (message.error) callback.reject(new Error(message.error.message));
    else callback.resolve(message.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    assert(!result.exceptionDetails, result.exceptionDetails?.text || "CDP evaluation failed");
    return result.result.value;
  };
  const waitFor = async (expression, timeout = 10000) => {
    const stopAt = Date.now() + timeout;
    while (Date.now() < stopAt) {
      if (await evaluate(expression)) return;
      await pause(50);
    }
    throw new Error("Timeout: " + expression);
  };
  const setViewport = async (width, height, reduce) => {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
  };
  // Las capas de la letra llevan pointer-events: none y elementFromPoint las salta. Para saber qué se pinta encima de un
  // control, las frases y palabras se vuelven tocables solo durante la medición.
  const LYRIC_HITS = `const withLyricHits = (fn) => {
      const s = document.createElement("style");
      s.textContent = ".madrugada-phrase, .madrugada-echo, .madrugada-linea-w { pointer-events: auto !important; }";
      document.head.append(s);
      try { return fn(); } finally { s.remove(); }
    };`;
  const inspect = async () => evaluate(`(() => {
    ${LYRIC_HITS}
    const visible =(el) => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0; };
    const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
    // Un control invisible y desactivado no se puede tocar: el botón flotante de WhatsApp queda inert y con opacidad 0
    // mientras se ve otro WhatsApp (decisión 24, Z4 b). La guarda de las letras tampoco lo cuenta (effectivelyVisible).
    const touchable = (el) => visible(el) && Number(getComputedStyle(el).opacity) > 0.05 && !el.closest("[inert]");
    const touchables = [...document.querySelectorAll("button,a,input,iframe,[role=button]")].filter(touchable).filter((el) => !el.closest("#madrugada-lyrics-stage, #madrugada-lyrics-front"));
    const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    // Una frase que se apaga o que apenas entra (opacity ≤ 0.05) no tapa nada: solo cuentan las que se ven.
    const lyrics = [...document.querySelectorAll(".madrugada-phrase,.madrugada-echo")].filter(visible)
      .filter((el) => Number(getComputedStyle(el).opacity) > .05);
    // Letra H (10 dic): las frases ya no se apagan al chocar; el contenido les pasa por encima o van en la capa del frente
    // (z-index 87), debajo de los controles de la casa. Que dos cajas se toquen ya no es tapar: tapa la frase que queda
    // ENCIMA del control. Se mide pintando: las frases se vuelven tocables un instante y se pregunta quién está arriba
    // en el centro del cruce.
    const overlaps = withLyricHits(() => lyrics.flatMap((lyric) => touchables.filter((el) => overlap(rect(lyric), rect(el))).filter((el) => {
      const a = rect(lyric), b = rect(el);
      const x = (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2, y = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2;
      const hit = document.elementFromPoint(x, y);
      return !!hit && !!hit.closest("#madrugada-lyrics-stage, #madrugada-lyrics-front");
    }).map((el) => [lyric.className, el.tagName, el.id || String(el.className).slice(0, 40)])));
    // El margen es el de la guarda (letras-madrugada.js, EDGE): 16 px debajo de 600 px y 24 px arriba.
    const edge = innerWidth < 600 ? 16 : 24;
    const clipped = lyrics.filter((el) => { const r = rect(el); return r.left < edge || r.right > innerWidth - edge; }).length;
    return { lyrics: lyrics.length, overlaps, clipped, overflow: document.documentElement.scrollWidth > innerWidth + 1 || document.body.scrollWidth > innerWidth + 1, transforms: lyrics.map((el) => getComputedStyle(el).transform) };
  })()`);
  // Letras C (decisión 33, 9 dic), variante interna desde la letra H (<html data-letras="linea">): un solo renglón fijo
  // y centrado bajo la cabecera. Se mide que sea un renglón, centrado, dentro de los márgenes, bajo la cabecera y que no
  // tape los controles de la casa (cabecera, Ajustes, dock y WhatsApp quedan encima). Al bajar puede quedar sobre texto.
  const inspectLinea = async () => evaluate(`(() => {
    ${LYRIC_HITS}
    const linea = document.querySelector(".madrugada-linea");
    const row = linea && linea.querySelector(".madrugada-linea-r:not(.is-sale)");
    const out = { exists: !!linea, vivo: !!(linea && row && linea.classList.contains("is-vivo")),
      overflow: document.documentElement.scrollWidth > innerWidth + 1 || document.body.scrollWidth > innerWidth + 1,
      transforms: row ? [...row.children].map((w) => getComputedStyle(w).transform) : [] };
    if (!out.vivo) return out;
    const words = [...row.children].map((w) => w.getBoundingClientRect()).filter((r) => r.width > 0);
    if (!words.length) { out.vivo = false; return out; }
    const first = words[0];
    out.text = row.textContent.trim();
    out.lines = 1 + words.filter((r) => r.top > first.top + first.height * 0.6).length;
    out.left = Math.min(...words.map((r) => r.left));
    out.right = Math.max(...words.map((r) => r.right));
    out.top = Math.min(...words.map((r) => r.top));
    out.bottom = Math.max(...words.map((r) => r.bottom));
    // El escenario es fijo: su ancho es el del viewport sin la barra de scroll (clientWidth), no innerWidth.
    out.vw = document.documentElement.clientWidth;
    out.center = (out.left + out.right) / 2 - out.vw / 2;
    const header = document.querySelector(".site-header")?.getBoundingClientRect();
    out.headerBottom = header ? header.bottom : 0;
    const box = { left: out.left, right: out.right, top: out.top, bottom: out.bottom };
    const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    const usable = (el) => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0.05 && r.width > 0 && !el.closest("[inert]"); };
    const chrome = [...document.querySelectorAll("#wa-fab, .mobile-view-dock :is(a, button), #audio-settings:not([hidden]) :is(a, button, input), .site-header :is(a, button)")].filter(usable);
    out.covered = withLyricHits(() => chrome.filter((el) => {
      const r = el.getBoundingClientRect();
      if (!overlap(box, r)) return false;
      const x = (Math.max(box.left, r.left) + Math.min(box.right, r.right)) / 2, y = (Math.max(box.top, r.top) + Math.min(box.bottom, r.bottom)) / 2;
      const hit = document.elementFromPoint(x, y);
      return !!hit && !!hit.closest("#madrugada-lyrics-stage, #madrugada-lyrics-front");
    }).map((el) => el.id || el.className));
    return out;
  })()`);
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });

  // Primero la variante interna del renglón (#118, <html data-letras="linea">) y luego la letra H, que es la de siempre
  // desde el 10 dic (sin atributo). El atributo se pone antes del egg: el script de las letras se carga con él y lo lee
  // una vez. La H va al final porque las regresiones de ciclo de vida de abajo corren sobre la última página.
  // Ignacio (10 dic, pasada de rendimiento): la voz y las letras de Madrugada son solo de computadora (> 679 px). Se
  // prueban a 768 (el ancho más angosto con huevo) y a 1280; el celular se prueba abajo: no carga nada del huevo.
  for (const mode of ["linea", "h"]) for (const [width, height] of [[768, 1024], [1280, 800]]) {
    const key = `${mode}-${width}x${height}`;
    await setViewport(width, height, false);
    await send("Page.navigate", { url: `${BASE}?hora=03:00&visita=qa` });
    await waitFor("document.readyState === 'complete' && !!window.MacaAtmosphere");
    await pause(300);
    const before = await evaluate(`performance.getEntriesByType("resource").map((e) => e.name).filter((name) => /cormorant-garamond-madrugada\\.woff2|afternoon-bloom-cantada\\.m4a/.test(name))`);
    assert.equal(before.length, 0, `${key}: recursos del egg antes de tiempo`);
    if (mode === "linea") await evaluate("document.documentElement.dataset.letras = 'linea'; true");
    await evaluate("MacaAtmosphere.__macaForceMadrugadaEgg()");
    await waitFor("document.querySelector('#madrugada-lyrics-stage')?.classList.contains('is-active')");
    await pause(300);
    await evaluate("document.querySelector('#audio-settings-toggle').click(); true");
    await pause(120);
    const views = ["home", "como-pedir", "resenas", "redes", "nosotras"];
    const measurements = [];
    for (const view of views) {
      await evaluate(`document.querySelector('[data-switch-view="${view}"]')?.click(); true`);
      await pause(450);
      for (const ratio of [0, .5, 1]) {
        await evaluate(`window.scrollTo(0, Math.max(0, (document.documentElement.scrollHeight - innerHeight) * ${ratio}))`);
        // Tras el scroll se mide ya asentado; la línea vuelve a ponerse bajo la cabecera cada 500 ms.
        await pause(mode === "linea" ? 650 : 350);
        measurements.push({ view, scroll: ratio, result: mode === "linea" ? await inspectLinea() : await inspect() });
      }
    }
    const after = await evaluate(`performance.getEntriesByType("resource").map((e) => e.name).filter((name) => /cormorant-garamond-madrugada\\.woff2|afternoon-bloom-cantada\\.m4a/.test(name))`);
    report.viewports[key] = { before, after, measurements };
    if (mode === "linea") {
      const L = report.checks.linea;
      for (const { view, scroll, result: r } of measurements) {
        L.samples += 1;
        L.overflow += r.overflow ? 1 : 0;
        if (!r.vivo) continue;
        L.vivo += 1;
        const fault = { covered: r.covered.length, multiline: r.lines > 1, clipped: r.left < 15 || r.right > r.vw - 15,
          offCenter: Math.abs(r.center) > 6, underHeader: r.top < r.headerBottom || r.bottom > height };
        L.covered += fault.covered;
        L.multiline += fault.multiline ? 1 : 0;
        L.clipped += fault.clipped ? 1 : 0;
        L.offCenter += fault.offCenter ? 1 : 0;
        L.underHeader += fault.underHeader ? 1 : 0;
        // Se guarda el detalle de cada muestra con falla para que el mensaje diga dónde y con qué renglón.
        if (fault.covered || fault.multiline || fault.clipped || fault.offCenter || fault.underHeader) {
          L.faults.push({ key, view, scroll, text: r.text, lines: r.lines, left: Math.round(r.left), right: Math.round(r.right), vw: r.vw,
            top: Math.round(r.top), headerBottom: Math.round(r.headerBottom), center: Math.round(r.center), covered: r.covered });
        }
      }
    } else for (const row of measurements) {
      report.checks.touchableOverlap += row.result.overlaps.length;
      report.checks.clipped += row.result.clipped;
      report.checks.horizontalOverflow += row.result.overflow ? 1 : 0;
      report.checks.shownSamples = (report.checks.shownSamples || 0) + (row.result.lyrics > 0 ? 1 : 0);
      report.checks.samples = (report.checks.samples || 0) + 1;
    }
    assert.equal(after.filter((url) => url.includes("cantada.m4a")).length, 1, `${key}: cantada debe pedir una vez`);
    assert.equal(after.filter((url) => url.includes("woff2")).length, 1, `${key}: fuente debe pedir una vez`);
  }

  // Letra H, versión m (Ignacio, 10 dic): «que nunca estén juntas en la pantalla al mismo tiempo». La opacidad de cada
  // frase sale de la posición de la voz en cada cuadro, así que se recorre la canción entera cada 0.1 s con la posición
  // fija y dos cuadros por paso, y se cuentan las frases con opacidad > 0.03 (sin las cajas de medida ni los ecos).
  await evaluate("MacaMadrugadaLyrics.stop(); true");
  await pause(1350);
  const together = await evaluate(`(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
    window.__qaLyricPos = 0;
    MacaMadrugadaLyrics.start({ getPosition: () => window.__qaLyricPos, getDuration: () => 174.2 });
    const out = { steps: 0, shownSteps: 0, maxVisible: 0, doubles: [] };
    for (let i = 0; i * 0.1 < 174.2; i += 1) {
      window.__qaLyricPos = i * 0.1;
      await frame();
      await frame();
      const shown = [...document.querySelectorAll('.madrugada-phrase:not(.madrugada-measure)')]
        .filter((el) => Number(getComputedStyle(el).opacity) > 0.03).map((el) => el.textContent.trim());
      out.steps += 1;
      out.shownSteps += shown.length ? 1 : 0;
      out.maxVisible = Math.max(out.maxVisible, shown.length);
      if (shown.length > 1 && out.doubles.length < 8) out.doubles.push({ t: +(i * 0.1).toFixed(1), shown });
    }
    MacaMadrugadaLyrics.stop();
    return out;
  })()`);
  report.checks.together = together;
  assert(together.shownSteps >= 300, `El recorrido debe ver frases en la canción: ${together.shownSteps} de ${together.steps} pasos`);
  assert.equal(together.doubles.length, 0, "Nunca dos frases en pantalla a la vez: " + JSON.stringify(together.doubles));

  // Regresiones deterministas: el silencio no sostiene una frase y el último stop limpia todo.
  await evaluate("MacaMadrugadaLyrics.stop(); true");
  await pause(1350);
  await evaluate("window.__qaLyricPos = 100.10; MacaMadrugadaLyrics.start({ getPosition: () => window.__qaLyricPos, getDuration: () => 174.2 }); true");
  await pause(180);
  // «Ramos hechos a mano…» entra a los 99.78 s y la siguiente frase hasta los 133.54 s. La letra H la deja hasta 8 s
  // (MAX_PHRASE_SECONDS, «lento y dramático»): a los 110 s ya pasó ese tope y su fundido, y faltan 23 s para la siguiente.
  await evaluate("window.__qaLyricPos = 110.00; true");
  await pause(180);
  // En la letra H una frase sin hueco va a la capa del frente: se lee el texto de las dos capas.
  const longSilence = await evaluate(`({ text: [...document.querySelectorAll('#madrugada-lyrics-fg, #madrugada-lyrics-front')].map((el) => el.textContent).join(' '), count: document.querySelectorAll('.madrugada-phrase,.madrugada-echo').length })`);
  assert(!longSilence.text.includes("Ramos hechos a mano con todo el amor"), "Una frase no debe durar 34 s en un silencio");
  await evaluate("window.__qaLyricPos = 46.95; MacaMadrugadaLyrics.start({ getPosition: () => window.__qaLyricPos, getDuration: () => 174.2 }); true");
  await pause(80);
  await evaluate("MacaMadrugadaLyrics.stop(); window.__qaLyricPos = 50.11; MacaMadrugadaLyrics.start({ getPosition: () => window.__qaLyricPos, getDuration: () => 174.2 }); true");
  await pause(80);
  await evaluate("MacaMadrugadaLyrics.stop(); true");
  await pause(1350);
  const cleaned = await evaluate(`({ count: document.querySelectorAll('.madrugada-phrase,.madrugada-echo').length, classes: document.getElementById('madrugada-lyrics-stage').className })`);
  assert.equal(cleaned.count, 0, "El último stop retira todas las letras");
  assert(!cleaned.classes.includes("is-active") && !cleaned.classes.includes("is-leaving"), "El escenario no conserva estados de salida");
  report.lifecycle = { longSilence, cleaned };
  assert(report.checks.shownSamples >= 8, `La letra H debe verse en al menos 8 de ${report.checks.samples} muestras: ${report.checks.shownSamples}`);
  report.failedLoads = failedLoads;
  assert.equal(failedLoads.length, 0, "Cargas fallidas sin respuesta (entorno, no la página): " + failedLoads.slice(0, 4).join(" | "));
  const L = report.checks.linea;
  const faults = () => " " + JSON.stringify(L.faults.slice(0, 6));
  assert(L.vivo >= 8, `La línea debe verse en al menos 8 de ${L.samples} muestras: ${L.vivo}`);
  assert.equal(L.covered, 0, "La línea no tapa los controles de la casa" + faults());
  assert.equal(L.multiline, 0, "La letra es un solo renglón" + faults());
  assert.equal(L.clipped, 0, "La línea queda dentro de los márgenes" + faults());
  assert.equal(L.offCenter, 0, "La línea va centrada" + faults());
  assert.equal(L.underHeader, 0, "La línea va bajo la cabecera y dentro de la pantalla" + faults());
  assert.equal(L.overflow, 0, "La línea no crea overflow horizontal");

  // La línea también reduce el movimiento y se retira al parar.
  await setViewport(768, 1024, true);
  await send("Page.navigate", { url: `${BASE}?hora=03:00&visita=qa-reduce` });
  await waitFor("document.readyState === 'complete' && !!window.MacaAtmosphere");
  await evaluate("document.documentElement.dataset.letras = 'linea'; true");
  await evaluate("MacaAtmosphere.__macaForceMadrugadaEgg()");
  await waitFor("document.querySelector('#madrugada-lyrics-stage')?.classList.contains('is-active')");
  await waitFor("!!document.querySelector('.madrugada-linea.is-vivo .madrugada-linea-r:not(.is-sale)')", 15000);
  await pause(300);
  const reducedLinea = await inspectLinea();
  L.reducedTransforms = reducedLinea.transforms.filter((value) => value !== "none" && value !== "matrix(1, 0, 0, 1, 0, 0)").length;
  assert.equal(L.reducedTransforms, 0, "Con movimiento reducido las palabras de la línea no se mueven");
  await evaluate("MacaMadrugadaLyrics.stop(); true");
  await pause(1350);
  const lineaCleaned = await evaluate(`({ rows: document.querySelectorAll('.madrugada-linea-r').length, classes: document.getElementById('madrugada-lyrics-stage').className })`);
  assert.equal(lineaCleaned.rows, 0, "El stop retira la línea");
  assert(!lineaCleaned.classes.includes("is-active") && !lineaCleaned.classes.includes("is-leaving"), "El escenario de la línea no conserva estados");
  report.lineaLifecycle = { reducedLinea: { lines: reducedLinea.lines, transforms: reducedLinea.transforms.length }, lineaCleaned };

  await send("Page.navigate", { url: `${BASE}?hora=03:00&visita=qa-reduce` });
  await waitFor("document.readyState === 'complete' && !!window.MacaAtmosphere");
  await evaluate("MacaAtmosphere.__macaForceMadrugadaEgg()");
  await waitFor("document.querySelector('#madrugada-lyrics-stage')?.classList.contains('is-active')");
  await pause(300);
  const reduced = await inspect();
  report.reducedMotion = reduced;
  report.checks.reducedMotionTransforms = reduced.transforms.filter((value) => value !== "none" && value !== "matrix(1, 0, 0, 1, 0, 0)").length;

  // Celular (≤ 679 px): ni forzándolo se carga la voz cantada, la fuente de las letras ni una frase.
  await setViewport(390, 844, false);
  await evaluate("window.__qaPaginaVieja = true; true");
  await send("Page.navigate", { url: `${BASE}?hora=03:00&visita=qa-movil` });
  await waitFor("!window.__qaPaginaVieja && document.readyState === 'complete' && !!window.MacaAtmosphere");
  await evaluate("MacaAtmosphere.__macaForceMadrugadaEgg(); true");
  await pause(2500);
  const movil = await evaluate(`({
    requests: performance.getEntriesByType("resource").map((e) => e.name).filter((name) => /cormorant-garamond-madrugada\\.woff2|afternoon-bloom-cantada\\.m4a|letras-madrugada\\.(js|css)/.test(name)),
    stageActive: !!document.querySelector('#madrugada-lyrics-stage.is-active'),
    phrases: document.querySelectorAll('.madrugada-phrase:not(.madrugada-measure), .madrugada-linea-r').length
  })`);
  report.movil = movil;
  assert.deepEqual(movil.requests, [], "En el celular el huevo no carga la voz, la fuente ni las letras");
  assert.equal(movil.stageActive, false, "En el celular el escenario de letras no se activa");
  assert.equal(movil.phrases, 0, "En el celular no aparece ninguna frase");
  assert.equal(exceptions.length, 0, "La consola no debe tener errores");
  assert.equal(badResponses.length, 0, "La sonda no debe ver respuestas >= 400");
  assert.equal(report.checks.touchableOverlap, 0, "Las letras no deben tapar controles");
  assert.equal(report.checks.clipped, 0, "Las letras no deben cortarse");
  assert.equal(report.checks.horizontalOverflow, 0, "No debe haber overflow horizontal");
  assert.equal(report.checks.reducedMotionTransforms, 0, "Reduced motion deja transform none");
  report.checks.jsErrors = exceptions.length;
  report.checks.http4xx5xx = badResponses.length;
  report.requests = { beforeEgg: "0 woff2 / 0 cantada", afterEgg: "1 woff2 / 1 cantada por viewport de computadora", movil: "0 woff2 / 0 cantada / 0 letras" };
  console.log("QA LETRAS MADRUGADA PASS", JSON.stringify(report, null, 2));
} finally {
  socket?.close();
  if (targetId) { try { await fetch(`http://127.0.0.1:${PORT}/json/close/${targetId}`); } catch (_err) {} }
  chrome.kill();
  await rm(userData, { recursive: true, force: true }).catch(() => {});
}
