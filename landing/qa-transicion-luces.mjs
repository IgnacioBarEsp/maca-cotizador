import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const BASE = process.env.MACA_QA_ORIGIN || "http://127.0.0.1:8090/";
const CHROME_PATH = process.env.CHROME_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const CDP_PORT = Number(process.env.MACA_QA_CDP_PORT || 9251);
const MAX_POSITIONS = Number(process.env.MACA_QA_MAX_POSITIONS || 5);
const OUT_DIR = new URL("./capturas/transicion-luces/", import.meta.url);
const LABEL = process.env.MACA_QA_LABEL || process.argv[2] || "run";
const LIGHTS = [
  { id: "dia-atardecer", from: "dia", to: "atardecer", trigger: ".atmo-sky-toggle" },
  { id: "atardecer-noche", from: "atardecer", to: "noche", trigger: ".atmo-sky-toggle" },
  { id: "noche-madrugada", from: "noche", to: "noche", toPhase: "madrugada", trigger: ".arco-luz-g .arco-hit[data-luz=\"madrugada\"]" },
  { id: "madrugada-dia", from: "noche", fromPhase: "madrugada", to: "dia", trigger: ".atmo-sky-toggle" },
  { id: "noche-dia", from: "noche", to: "dia", trigger: ".atmo-sky-toggle" },
];
const VIEWS = ["home", "como-pedir", "resenas", "redes", "nosotras"];
const SELECTED_VIEWS = (process.env.MACA_QA_VIEWS || VIEWS.join(",")).split(",").filter(Boolean);
const SELECTED_LIGHTS = (process.env.MACA_QA_LIGHTS || "").split(",").filter(Boolean);
const PROPERTIES = [
  "color", "backgroundColor", "borderTopColor", "borderRightColor", "borderBottomColor",
  "borderLeftColor", "fill", "stroke", "outlineColor", "textDecorationColor", "boxShadow",
  "opacity", "filter", "backgroundImage", "maskImage", "webkitMaskImage",
];
const CUSTOM_PROPERTIES = ["--sky-orb-c1", "--sky-orb-c2", "--sky-orb-c3", "--cielo-band-c", "--cielo-band-z"];

await mkdir(OUT_DIR, { recursive: true });
const userDataDir = mkdtempSync(path.join(os.tmpdir(), "maca-transicion-luces-"));
const chrome = spawn(CHROME_PATH, [
  "--headless=new", "--disable-gpu", "--mute-audio", `--remote-debugging-port=${CDP_PORT}`,
  `--user-data-dir=${userDataDir}`, "about:blank",
], { stdio: "ignore", windowsHide: true });

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function waitForDevtools() {
  const until = Date.now() + 10000;
  while (Date.now() < until) {
    try {
      const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
      if (response.ok) return;
    } catch (_error) {}
    await pause(100);
  }
  throw new Error(`Chrome CDP ${CDP_PORT} no respondió`);
}

await waitForDevtools();
const target = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" }).then((r) => r.json());
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => socket.addEventListener("open", resolve, { once: true }));
let messageId = 0;
const pending = new Map();
const eventWaiters = new Map();
socket.addEventListener("message", ({ data }) => {
  const message = JSON.parse(data);
  if (message.method) {
    const waiters = eventWaiters.get(message.method) || [];
    waiters.splice(0).forEach((resolve) => resolve(message));
  }
  const callback = pending.get(message.id);
  if (!callback) return;
  pending.delete(message.id);
  if (message.error) callback.reject(new Error(message.error.message));
  else callback.resolve(message.result);
});
function waitForEvent(method, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout del evento ${method}`)), timeoutMs);
    const list = eventWaiters.get(method) || [];
    list.push((message) => { clearTimeout(timer); resolve(message); });
    eventWaiters.set(method, list);
  });
}
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++messageId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  assert(!result.exceptionDetails, result.exceptionDetails?.exception?.description || "Eval fallida");
  return result.result.value;
}
async function waitFor(expression, timeoutMs = 10000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (await evaluate(expression)) return;
    await pause(35);
  }
  throw new Error(`Timeout esperando ${expression}`);
}
async function navigate(url) {
  await send("Page.navigate", { url });
  await waitFor("document.readyState === 'complete' && !!window.MacaAtmosphere");
  await pause(350);
}
async function fresh(light) {
  await navigate(BASE);
  await evaluate("localStorage.removeItem('maca_landing_atmosphere_v1'); localStorage.removeItem('maca_landing_phase_v1'); true");
  const initialLight = light.fromPhase === "madrugada" ? "hora=03:25" : `ambiente=${light.from}`;
  await navigate(`${BASE}?${initialLight}&visita=recarga&ligero=0`);
  await waitFor(`document.body.dataset.atmosphere === ${JSON.stringify(light.from)}`);
  if (light.fromPhase) {
    await waitFor(`document.documentElement.dataset.fase === ${JSON.stringify(light.fromPhase)}`);
  }
  await pause(500);
}
async function setMotion(reduced) {
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: reduced ? "reduce" : "no-preference" }],
  });
}
async function setViewport(width, height) {
  await send("Emulation.setDeviceMetricsOverride", {
    width, height, deviceScaleFactor: 1, mobile: width < 600,
  });
}
async function switchView(view) {
  if (view !== "home") {
    await evaluate(`document.querySelector('.view-nav [data-switch-view="${view}"]')?.click(); true`);
    await waitFor(`document.body.dataset.activeView === ${JSON.stringify(view)}`);
    await pause(420);
  } else {
    await evaluate("document.querySelector('.view-nav [data-switch-view=home]')?.click(); true");
    await waitFor("document.body.dataset.activeView === 'home'");
  }
}
async function positions() {
  return evaluate(`(() => {
    const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    const step = Math.max(1, innerHeight * .86);
    const values = [];
    for (let y = 0; y <= max; y += step) values.push(Math.round(y));
    if (!values.length || values.at(-1) !== Math.round(max)) values.push(Math.round(max));
    return [...new Set(values)].slice(0, ${MAX_POSITIONS});
  })()`);
}
async function scrollTo(y) {
  await evaluate(`scrollTo({ top: ${y}, behavior: "instant" }); true`);
  await pause(260);
}
async function visibleElements() {
  return evaluate(`(() => {
    const props = ${JSON.stringify(PROPERTIES)};
    const customProps = ${JSON.stringify(CUSTOM_PROPERTIES)};
    const hidden = (el) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0
        || rect.width < .5 || rect.height < .5 || rect.bottom <= 0 || rect.right <= 0
        || rect.top >= innerHeight || rect.left >= innerWidth || el.closest("[hidden], dialog:not([open])");
    };
    const selector = (el) => {
      if (el.id) return "#" + CSS.escape(el.id);
      const names = [...el.classList].filter(Boolean).slice(0, 3)
        .map((name) => "." + CSS.escape(name)).join("");
      return names || el.tagName.toLowerCase();
    };
    const key = (el) => {
      const parts = [];
      let current = el;
      while (current && current !== document.body) {
        let part = current.tagName.toLowerCase();
        if (current.id) part += "#" + current.id;
        else {
          let sibling = current;
          let nth = 1;
          while ((sibling = sibling.previousElementSibling)) {
            if (sibling.tagName === current.tagName) nth++;
          }
          part += ":nth-of-type(" + nth + ")";
        }
        parts.unshift(part);
        current = current.parentElement;
      }
      return parts.join(">");
    };
    return [...document.querySelectorAll("*")].filter((el) => !hidden(el)).map((el, index) => {
      const style = getComputedStyle(el);
      return {
        index, key: key(el), selector: selector(el), tag: el.tagName.toLowerCase(),
        active: {
          border: style.borderTopStyle !== "none" || style.borderRightStyle !== "none"
            || style.borderBottomStyle !== "none" || style.borderLeftStyle !== "none",
          outline: style.outlineStyle !== "none",
          fill: style.fill !== "none", stroke: style.stroke !== "none",
          textDecoration: style.textDecorationLine !== "none", boxShadow: style.boxShadow !== "none",
          filter: style.filter !== "none", backgroundImage: style.backgroundImage !== "none",
          maskImage: style.maskImage !== "none" || style.webkitMaskImage !== "none",
        },
        custom: Object.fromEntries(customProps.map((prop) => [prop, style.getPropertyValue(prop)])),
        values: Object.fromEntries(props.map((prop) => [prop, style[prop]])),
      };
    });
  })()`);
}
async function sampleTransition(light) {
  const initial = await visibleElements();
  await evaluate(`document.querySelector(${JSON.stringify(light.trigger)})?.click(); true`);
  await waitFor(`document.body.dataset.atmosphere === ${JSON.stringify(light.to)}
    && (document.documentElement.dataset.fase || "") === ${JSON.stringify(light.toPhase || "")}`);
  const samples = { 0: initial, 120: null, 400: null, 900: null };
  await pause(120);
  samples[120] = await visibleElements();
  await pause(280);
  samples[400] = await visibleElements();
  await pause(500);
  samples[900] = await visibleElements();
  return { initial, samples };
}
function jumps(run) {
  const bySelector = new Map();
  let count = 0;
  const finalByKey = new Map(run.samples[900].map((item) => [item.key, item]));
  for (const item of run.initial) {
    const at120 = run.samples[120].find((candidate) => candidate.key === item.key);
    const final = finalByKey.get(item.key);
    if (!at120 || !final) continue;
    const properties = PROPERTIES.filter((prop) => {
      const active = item.active;
      const visual = prop.startsWith("border") ? active.border
        : prop === "outlineColor" ? active.outline
        : prop === "fill" ? active.fill
        : prop === "stroke" ? active.stroke
        : prop === "textDecorationColor" ? active.textDecoration
        : prop === "boxShadow" ? active.boxShadow
        : prop === "filter" ? active.filter
        : prop === "backgroundImage" ? active.backgroundImage
        : prop === "maskImage" || prop === "webkitMaskImage" ? active.maskImage : true;
      const gradientSmooth = prop === "backgroundImage" && CUSTOM_PROPERTIES.some((name) =>
        item.custom[name] !== final.custom[name] && at120.custom[name] !== final.custom[name]);
      return visual && !gradientSmooth && item.values[prop] !== final.values[prop]
        && at120.values[prop] === final.values[prop];
    });
    if (!properties.length) continue;
    count += properties.length;
    const entry = bySelector.get(item.selector) || { selector: item.selector, count: 0, properties: {} };
    entry.count += properties.length;
    properties.forEach((prop) => { entry.properties[prop] = (entry.properties[prop] || 0) + 1; });
    bySelector.set(item.selector, entry);
  }
  return { count, selectors: [...bySelector.values()].sort((a, b) => b.count - a.count) };
}
async function runAudit(width, height) {
  await setViewport(width, height);
  const result = { width, height, sections: {}, errors: [] };
  const views = VIEWS.filter((view) => SELECTED_VIEWS.includes(view));
  const lights = LIGHTS.filter((light) => !SELECTED_LIGHTS.length || SELECTED_LIGHTS.includes(light.id));
  for (const view of views) {
    result.sections[view] = {};
    for (const light of lights) {
      await fresh(light);
      await switchView(view);
      result.sections[view][light.id] = [];
      for (const [index, y] of (await positions()).entries()) {
        try {
          if (index > 0) {
            await fresh(light);
            await switchView(view);
          }
          await scrollTo(y);
          const run = await sampleTransition(light);
          result.sections[view][light.id].push({ scrollY: y, jumps: jumps(run) });
        } catch (error) {
          result.errors.push(`${view}/${light.id}/${y}: ${error.message}`);
        }
      }
    }
  }
  return result;
}
async function performanceRun() {
  await setViewport(390, 844);
  await fresh(LIGHTS[0]);
  await switchView("home");
  await send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const traceDone = waitForEvent("Tracing.tracingComplete", 15000);
  await send("Tracing.start", {
    categories: "devtools.timeline,disabled-by-default-devtools.timeline.frame",
    transferMode: "ReturnAsStream",
  });
  const before = await send("Performance.getMetrics");
  await evaluate(`(() => {
    window.__qaFrameIntervals = [];
    let last = performance.now();
    const until = last + 1200;
    const tick = (now) => {
      window.__qaFrameIntervals.push(now - last);
      last = now;
      if (now < until) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return true;
  })()`);
  await evaluate("document.querySelector('.atmo-sky-toggle')?.click(); true");
  await pause(1100);
  const after = await send("Performance.getMetrics");
  const frameIntervals = await evaluate("window.__qaFrameIntervals || []");
  await send("Tracing.end");
  const complete = await traceDone;
  const stream = complete.params.stream;
  let traceText = "";
  let eof = false;
  while (!eof) {
    const chunk = await send("IO.read", { handle: stream });
    traceText += chunk.data || "";
    eof = Boolean(chunk.eof);
  }
  await send("IO.close", { handle: stream });
  const trace = JSON.parse(traceText).traceEvents || [];
  const frameDurations = trace.filter((event) => ["DrawFrame", "BeginMainThreadFrame", "FrameView::updateAllLifecyclePhases"]
    .includes(event.name) && Number(event.dur) > 0).map((event) => Number(event.dur) / 1000);
  const styleDurations = trace.filter((event) => ["RecalculateStyles", "UpdateLayoutTree"].includes(event.name)
    && Number(event.dur) > 0).map((event) => Number(event.dur) / 1000);
  const percentile = (values, p) => {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    return Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)].toFixed(2));
  };
  await send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const metric = (response, name) => response.metrics.find((item) => item.name === name)?.value ?? null;
  return {
    viewport: "390x844", cpuThrottle: 4, durationMs: 1100,
    before: { layout: metric(before, "LayoutCount"), recalc: metric(before, "RecalcStyleCount") },
    after: { layout: metric(after, "LayoutCount"), recalc: metric(after, "RecalcStyleCount") },
    recalcCount: metric(after, "RecalcStyleCount") - metric(before, "RecalcStyleCount"),
    frames: frameIntervals.length,
    frameP95Ms: percentile(frameIntervals, .95),
    framesOver20Ms: frameIntervals.filter((duration) => duration > 20).length,
    styleRecalcEvents: styleDurations.length,
    styleRecalcTotalMs: Number(styleDurations.reduce((sum, value) => sum + value, 0).toFixed(2)),
    styleRecalcP95Ms: percentile(styleDurations, .95),
  };
}

try {
  await Promise.all(["Page", "Runtime", "Performance"].map((domain) => send(`${domain}.enable`)));
  await setMotion(false);
  const audit = { label: LABEL, generatedAt: new Date().toISOString(), runs: [] };
  if (process.env.MACA_QA_SKIP_AUDIT !== "1") {
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      audit.runs.push(await runAudit(width, height));
    }
  }
  audit.performance = await performanceRun();
  const output = new URL(`transicion-luces-${LABEL}.json`, OUT_DIR);
  await writeFile(output, JSON.stringify(audit, null, 2) + "\n");
  const summary = audit.runs.flatMap((run) => Object.entries(run.sections).flatMap(([view, lights]) =>
    Object.entries(lights).map(([light, samples]) => ({
      view, light, jumps: samples.reduce((sum, sample) => sum + sample.jumps.count, 0),
    }))));
  console.table(summary);
  console.log(`Informe de sonda: ${output.pathname}`);
  const errors = audit.runs.flatMap((run) => run.errors);
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  }
} finally {
  socket.close();
  chrome.kill();
}
