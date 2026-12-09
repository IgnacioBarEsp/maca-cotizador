(() => {
  "use strict";

  // Tiempos por palabra (Ignacio, 10 dic): [inicio del renglón, texto, inicio de cada palabra], en segundos del bucle.
  const LYRICS = [
    [12.68, "Tu idea florece en mi mente", [12.98, 13.08, 13.48, 14.84, 15.08, 15.24]],
    [18.40, "Bocetos de luz y color", [18.70, 19.50, 19.80, 20.30, 20.86]],
    [24.40, "Manos que cuidan el arte", [24.70, 25.32, 25.56, 26.68, 26.96]],
    [29.72, "Pétalo a pétalo, amor", [30.02, 30.66, 31.02, 31.66]],
    [34.59, "Ramos de vida, momentos", [34.89, 35.56, 35.86, 36.30]],
    [36.62, "que quedan grabados en el corazón", [36.92, 37.24, 37.78, 38.50, 38.84, 39.26]],
    [41.14, "MACA te acompaña en cada rincón", [41.44, 42.02, 42.16, 42.82, 43.02, 43.28]],
    [44.38, "pura emoción", [44.68, 44.98]],
    [46.64, "La belleza florece y brilla en el aire", [46.94, 47.22, 47.94, 48.78, 49.08, 49.44, 49.62, 49.78]],
    [49.80, "con suave esplendor", [50.10, 50.40, 51.12]],
    [53.00, "Ramos hechos a mano con todo el amor", [53.30, 53.86, 54.52, 54.92, 55.24, 55.78, 56.20, 56.52]],
    [59.50, "El viaje del tallo que empieza", [59.80, 60.00, 60.44, 60.84, 61.78, 61.94]],
    [65.16, "Un lazo que une emoción", [65.46, 65.88, 66.34, 66.85, 67.52]],
    [71.28, "Rastros de verde y de vida", [71.58, 72.20, 72.40, 73.12, 73.50, 73.82]],
    [76.38, "hechos de pura pasión", [76.68, 77.40, 77.62, 78.30]],
    [81.40, "Ramos de vida, momentos", [81.70, 82.38, 82.68, 83.06]],
    [83.46, "que quedan grabados en el corazón", [83.76, 84.08, 84.60, 85.36, 85.66, 86.10]],
    [88.00, "MACA te acompaña en cada rincón", [88.30, 88.86, 89.00, 89.64, 89.84, 90.12]],
    [91.18, "pura emoción", [91.48, 91.80]],
    [93.46, "La belleza florece y brilla en el aire", [93.76, 94.06, 94.78, 95.60, 95.90, 96.26, 96.44, 96.64]],
    [96.64, "con suave esplendor", [96.94, 97.26, 97.92]],
    [99.78, "Ramos hechos a mano con todo el amor", [100.08, 100.66, 101.36, 101.72, 102.04, 102.56, 103.04, 103.38]],
    [133.54, "Cada historia, un color", [133.84, 134.40, 135.24, 135.66]],
    [138.28, "Un latido, un olor", [138.58, 138.80, 139.80, 140.08]],
    [149.34, "Tan cerca", [149.64, 150.00]],
    [156.19, "hechos a mano", [156.49, 157.14, 157.46]],
    [159.84, "para ti", [160.14, 160.68]]
  ].map(([time, text, words]) => ({ time, text, words }));

  const KEYWORDS = /\b(MACA|amor|corazón|florece|para ti)\b/i;
  const LOOP_DURATION = 174.2;
  const MAX_PHRASE_SECONDS = 8;
  // Letra H: cada frase empieza a asomar 0.4 s antes de cantarse, para que al cantarse ya se lea.
  const LEAD_SECONDS = 0.4;
  // Letra H (Ignacio, 10 dic): fundidos largos («dales un fade in y fade out más altos […] para que no aparezcan luego
  // luego») y una sola frase en pantalla («cuando haya letras que estén muy juntas […] hacer que nunca estén juntas en la
  // pantalla al mismo tiempo, tal vez hacer que la letra termine antes o que la nueva entre más tarde»). Cada frase asoma
  // 0.4 s antes de cantarse y se va del todo antes de que asome la siguiente. Los fundidos siguen siendo de 1.4 a 2.2 s mientras
  // quepan (cada uno, como mucho, el 45 % de lo que la frase está en pantalla). Donde la cantante encadena dos frases, la anterior se va 0.35 s después de empezar su
  // última palabra, con un fundido que no empieza antes de 0.15 s de esa palabra, y la siguiente entra justo entonces con
  // un fundido corto (0.5 s). Un silencio instrumental no es una frase sostenida: máximo 8 s.
  const LYRIC_WINDOWS = [];
  for (let index = 0; index < LYRICS.length; index += 1) {
    const entry = LYRICS[index];
    const next = LYRICS[index + 1]?.time ?? LOOP_DURATION;
    const early = entry.time - LEAD_SECONDS;
    const start = Math.max(early, index ? LYRIC_WINDOWS[index - 1].exit : -Infinity);
    const lastWord = entry.words?.length ? entry.words[entry.words.length - 1] : entry.time;
    const exit = Math.min(Math.max(next - LEAD_SECONDS, lastWord + 0.35, start + 1), entry.time + MAX_PHRASE_SECONDS);
    const span = Math.max(0.001, exit - start);
    const long = Math.min(2.2, Math.max(1.4, (next - entry.time) * 0.6), span * 0.45);
    const fade = start > early + 0.01 ? Math.min(long, 0.5) : long;
    const fadeOut = Math.min(long, Math.max(0.45, exit - lastWord + 0.15));
    LYRIC_WINDOWS.push({ entry, index, next, exit, span, fade, fadeOut, start });
  }
  const state = {
    active: false, voice: null, raf: 0, layoutRaf: 0, layoutDirty: true, boxes: [], lastSlot: null, skipped: new Set(),
    probe: null, safeTop: 24, safeBottom: 0, leaving: false, leaveTimer: 0, leaveFrom: 0, leaveAt: 0, lastPos: 0, lastAt: 0, layoutAt: 0,
    stageEl: null, fgEl: null, echoEl: null, headerEl: null
  };
  const activeElements = new Map();
  const measureCache = new Map();
  // Al salir, las frases siguen deslizándose mientras el escenario se apaga (como en el prototipo), sin congelarse.
  const LEAVE_MS = 1200;
  let fontPromise = null;
  let fontLoaded = false;
  let activeAC = null;
  const rt = window.__macaRuntime;

  const reducedMotion = () => (rt ? rt.isReduced() : Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  const mod = (value, length) => ((value % length) + length) % length;

  function stage() {
    if (state.stageEl?.isConnected) return state.stageEl;
    let root = document.getElementById("madrugada-lyrics-stage");
    if (!root) {
      root = document.createElement("div");
      root.id = "madrugada-lyrics-stage";
      root.className = "madrugada-lyrics-stage";
      root.setAttribute("aria-hidden", "true");
      root.innerHTML = '<div id="madrugada-lyrics-echo" class="madrugada-lyrics-layer"></div>'
        + '<div id="madrugada-lyrics-fg" class="madrugada-lyrics-layer"></div>';
      document.body.append(root);
    }
    state.stageEl = root;
    state.echoEl = root.querySelector("#madrugada-lyrics-echo");
    state.fgEl = root.querySelector("#madrugada-lyrics-fg");
    return root;
  }

  function loadFont() {
    if (rt?.loadMadrugadaFont) {
      return rt.loadMadrugadaFont().then(() => {
        if (!fontLoaded) {
          fontLoaded = true;
          measureCache.clear();
          refreshMountedBoxes();
        }
      });
    }
    if (fontPromise || typeof FontFace !== "function") return fontPromise || Promise.resolve();
    fontPromise = new FontFace("MACA Madrugada", "url(assets/fuentes/cormorant-garamond-madrugada.woff2)", { weight: "400" })
      .load()
      .then((face) => {
        document.fonts.add(face);
        fontLoaded = true;
        measureCache.clear();
        refreshMountedBoxes();
      })
      .catch(() => {});
    return fontPromise;
  }

  // Busca-huecos: solo bloquean chrome, controles y medios físicos. Un título o una superficie transparente
  // no consume como obstáculo el aire de sus márgenes; la frase nunca pasa sobre un control.
  let EDGE = 24;
  let PAD = 16;
  const CHROME_OBSTACLES = ".site-header, .mobile-view-dock, #wa-fab, #audio-settings:not([hidden]), .site-footer";
  const OBSTACLES = [
    CHROME_OBSTACLES, "img", "video", "canvas", "model-viewer",
    "button", "a", "input", "select", "textarea", "iframe", "[role=button]"
  ].join(",");
  const ALWAYS = ".site-header, .mobile-view-dock, #wa-fab, #audio-settings";

  function effectivelyVisible(el) {
    if (!(el instanceof Element) || el.closest("[hidden]")) return false;
    if (typeof el.checkVisibility === "function") {
      return el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
    }
    for (let node = el; node instanceof Element; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse"
        || Number(style.opacity) <= 0.01) return false;
    }
    return true;
  }

  function visibleRect(el) {
    if (!effectivelyVisible(el)) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
  }

  function refreshMountedBoxes() {
    if (!activeElements.size) return;
    activeElements.forEach((entry) => {
      const motion = entry.el.__macaMotion;
      if (!motion) return;
      const r = entry.el.getBoundingClientRect();
      motion.box = { left: r.left - motion.ox, top: r.top - motion.oy, width: r.width, height: r.height };
      if (motion.echo) {
        const er = motion.echo.getBoundingClientRect();
        motion.echoBox = { left: er.left - motion.eox, top: er.top - motion.eoy, width: er.width, height: er.height };
      }
    });
  }

  function refreshLayoutBoxes() {
    EDGE = innerWidth < 600 ? 16 : 24;
    PAD = innerWidth < 600 ? 8 : 16;
    const width = innerWidth;
    const height = innerHeight;
    const boxes = [];
    const seen = new Set();
    const collect = (rootNode, selector) => {
      if (!rootNode) return;
      const list = rootNode.querySelectorAll(selector);
      for (let i = 0; i < list.length; i += 1) {
        const el = list[i];
        if (seen.has(el)) continue;
        seen.add(el);
        if (el.closest("#madrugada-lyrics-stage")) continue;
        if (el.closest('[aria-hidden="true"]') && !el.matches(ALWAYS)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (rect.bottom < -PAD || rect.top > height + PAD || rect.right < 0 || rect.left > width) continue;
        if (!effectivelyVisible(el)) continue;
        boxes.push({ left: rect.left - PAD, top: rect.top - PAD, right: rect.right + PAD, bottom: rect.bottom + PAD });
      }
    };
    const activeView = document.querySelector(".landing-view.is-active");
    if (activeView) {
      collect(document, CHROME_OBSTACLES);
      collect(activeView, OBSTACLES);
    } else {
      collect(document, OBSTACLES);
    }
    // K-24 A (tanda 2, Ignacio): los títulos y su bajada cuentan como obstáculo con 24 px de aire. Si no queda hueco,
    // la frase se salta (skipped), en vez de apretarse contra el título.
    const AIRE_TITULO = 24;
    const titulos = (activeView || document).querySelectorAll("h1, h2, .hero-lead, .chroma-lead, .section-lead, .catalog-lead");
    for (let i = 0; i < titulos.length; i += 1) {
      const el = titulos[i];
      if (el.closest("#madrugada-lyrics-stage")) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom < -AIRE_TITULO || r.top > height + AIRE_TITULO) continue;
      if (!effectivelyVisible(el)) continue;
      boxes.push({ left: r.left - AIRE_TITULO, top: r.top - AIRE_TITULO, right: r.right + AIRE_TITULO, bottom: r.bottom + AIRE_TITULO });
    }
    boxes.sort((a, b) => a.left - b.left);
    state.boxes = boxes;
    const headerEl = state.headerEl?.isConnected ? state.headerEl : (state.headerEl = document.querySelector(".site-header"));
    const header = visibleRect(headerEl);
    state.safeTop = Math.max(EDGE, header ? header.bottom + PAD : EDGE);
    state.safeBottom = height - EDGE;
    state.layoutDirty = false;
    state.layoutAt = performance.now();
  }

  function collidesOffset(baseBox, ox, oy, boxes) {
    if (!baseBox) return false;
    const l = baseBox.left + ox;
    const t = baseBox.top + oy;
    const r = l + baseBox.width;
    const b = t + baseBox.height;
    for (let i = 0; i < boxes.length; i += 1) {
      const box = boxes[i];
      if (box.left >= r) break;
      if (l < box.right && b > box.top && t < box.bottom) return true;
    }
    return false;
  }

  function requestLayout() {
    state.layoutDirty = true;
    // Reintenta una frase cuando el scroll o un panel libera su hueco; no vuelve a medir en cada frame.
    state.skipped.clear();
    if (state.layoutRaf) return;
    state.layoutRaf = requestAnimationFrame(() => {
      state.layoutRaf = 0;
      if (state.active) render(state.voice?.getPosition?.() || 0);
    });
  }

  function sectionAt(time) {
    if (time >= 146.5) return "puente";
    if ((time >= 34.5 && time < 59) || (time >= 121 && time < 146.5)) return "coro";
    return "estrofa";
  }

  function measure(text, kind, wrapWidth = 0) {
    const cacheKey = `${kind}|${wrapWidth}|${text}`;
    const cached = measureCache.get(cacheKey);
    if (cached) return cached;
    let probe = state.probe;
    if (!probe) {
      probe = document.createElement("span");
      state.probe = probe;
    }
    if (!probe.isConnected) stage().append(probe);
    probe.className = "madrugada-measure " + (kind === "echo" ? "madrugada-echo" : "madrugada-phrase");
    probe.style.width = wrapWidth ? wrapWidth + "px" : "";
    probe.style.whiteSpace = wrapWidth ? "normal" : "";
    probe.textContent = text;
    const rect = probe.getBoundingClientRect();
    const out = { width: rect.width, height: rect.height };
    if (out.width > 0 && out.height > 0) measureCache.set(cacheKey, out);
    return out;
  }

  function freeIntervals(top, bottom, boxes, extraBox = null) {
    const left = EDGE;
    const right = innerWidth - EDGE;
    const out = [];
    let x = left;
    const useExtra = Boolean(extraBox && extraBox.bottom > top && extraBox.top < bottom && extraBox.right > left && extraBox.left < right);
    let extraDone = !useExtra;
    const exA = useExtra ? Math.max(left, extraBox.left) : 0;
    const exZ = useExtra ? Math.min(right, extraBox.right) : 0;
    const consume = (a, z) => {
      if (z <= a) return;
      if (a > x) out.push([x, a]);
      if (z > x) x = z;
    };
    for (let i = 0; i < boxes.length; i += 1) {
      const box = boxes[i];
      if (box.bottom <= top || box.top >= bottom) continue;
      const a = Math.max(left, box.left);
      const z = Math.min(right, box.right);
      if (!extraDone && exA <= a) {
        consume(exA, exZ);
        extraDone = true;
      }
      consume(a, z);
    }
    if (!extraDone) consume(exA, exZ);
    if (x < right) out.push([x, right]);
    return out;
  }

  function findSlots(text, kind, boxes, extraBox = null) {
    const base = measure(text, kind);
    if (!base.width || !base.height) return [];
    const scales = kind === "echo" ? [1, .82] : [1, .88, .76];
    for (const scale of scales) {
      const width = base.width * scale;
      const height = base.height * scale;
      const slots = [];
      for (let top = state.safeTop; top + height <= state.safeBottom; top += 12) {
        const intervals = freeIntervals(top, top + height, boxes, extraBox);
        for (let i = 0; i < intervals.length; i += 1) {
          const a = intervals[i][0];
          const z = intervals[i][1];
          if (z - a >= width) slots.push({ left: a, top, room: z - a, width, height, scale });
        }
      }
      if (slots.length) return slots;
    }
    // Frase larga y huecos angostos: se parte en dos líneas, del ancho de poco más de la mitad de la frase.
    if (kind !== "phrase" || !text.includes(" ")) return [];
    const wrapWidth = Math.ceil(base.width * .58);
    const two = measure(text, kind, wrapWidth);
    const slots = [];
    for (let top = state.safeTop; top + two.height <= state.safeBottom; top += 12) {
      const intervals = freeIntervals(top, top + two.height, boxes, extraBox);
      for (let i = 0; i < intervals.length; i += 1) {
        const a = intervals[i][0];
        const z = intervals[i][1];
        if (z - a >= wrapWidth) slots.push({ left: a, top, room: z - a, width: wrapWidth, height: two.height, scale: 1, wrap: true });
      }
    }
    return slots;
  }

  // Guion por sección: estrofa horizontal alternando lados, coro en 4 direcciones (±7°) y puente subiendo lento.
  function scriptFor(index) {
    const section = sectionAt(LYRICS[index].time);
    if (section === "puente") return { section, dir: index % 2 ? -1 : 1, rise: true, side: "abajo" };
    if (section === "coro") {
      const mode = index % 4;
      return { section, dir: mode % 2 ? -1 : 1, tilt: [0, 0, -1, 1][mode], side: mode % 2 ? "der" : "izq" };
    }
    return { section, dir: index % 2 ? -1 : 1, side: index % 2 ? "der" : "izq" };
  }

  function pickSlot(slots, script, avoid) {
    const mid = innerWidth / 2;
    const midY = (state.safeTop + state.safeBottom) / 2;
    let best = null;
    let bestScore = -Infinity;
    slots.forEach((slot) => {
      const center = slot.left + slot.room / 2;
      let score = Math.min(slot.room - slot.width, 240);
      if (script.side === "izq" && center < mid) score += 160;
      if (script.side === "der" && center >= mid) score += 160;
      if (script.side === "abajo" && slot.top > midY) score += 160;
      if (avoid && Math.abs(slot.top - avoid.top) < slot.height * 1.6) score -= 220;
      if (script.anchor) score -= .7 * Math.hypot(center - script.anchor.x * innerWidth, slot.top + slot.height / 2 - (state.safeTop + script.anchor.y * (state.safeBottom - state.safeTop)));
      if (score > bestScore) { bestScore = score; best = slot; }
    });
    return best;
  }

  // Letra H (Ignacio, 10 dic: «un pelín más lento», y luego «el movimiento aún más lento»): el recorrido baja de 14 % del
  // ancho (180 px) a 7 % (96 px), repartido en una frase que además dura más.
  function travelFor(slot) {
    const slack = Math.max(0, slot.room - slot.width);
    return Math.min(slack, Math.max(24, Math.min(96, innerWidth * .07)));
  }

  // Letra H (Ignacio, 10 dic: «ser más creativo con dónde aparecen»): cada frase busca el hueco más cercano a su punto de
  // una composición que recorre la pantalla (arriba, abajo, a media altura, más o menos cerca del borde), en vez de caer
  // siempre en la misma banda. El lado sigue al de su movimiento: entra por su costado y se va hacia en medio.
  const ANCHOR_Y = [.14, .62, .34, .84, .5, .22, .74];
  const ANCHOR_X = [.24, .36, .2, .4, .3, .16];
  function anchorFor(index, side) {
    const x = ANCHOR_X[index % ANCHOR_X.length];
    return { x: side === "der" ? 1 - x : side === "abajo" ? .5 : x, y: ANCHOR_Y[index % ANCHOR_Y.length] };
  }

  // Letra H: si entre las tarjetas no hay hueco, la frase no se salta; va de su costado en la fila con menos estorbo (entre
  // las libres, la más cercana a su punto de la composición), nunca en la de la frase anterior, y se achica si no cabe.
  // Va detrás del contenido como las demás: nunca queda encima de un botón ni de una tarjeta.
  function bandSlot(text, script, avoid) {
    stage();
    const probe = document.createElement("p");
    probe.className = "madrugada-phrase";
    probe.style.visibility = "hidden";
    probe.textContent = text;
    state.fgEl.append(probe);
    const box = probe.getBoundingClientRect();
    probe.remove();
    const edge = innerWidth < 600 ? 16 : 24;
    const travel = Math.min(96, Math.max(24, innerWidth * .07));
    const scale = Math.min(1, (innerWidth - 2 * edge - travel) / Math.max(1, box.width));
    const width = box.width * scale;
    const height = box.height * scale;
    const left = script.side === "der" ? innerWidth - edge - width - travel : edge;
    const right = left + width + travel;
    const texts = [];
    const view = document.querySelector(".landing-view.is-active") || document;
    view.querySelectorAll("h1, h2, h3, h4, p, figcaption").forEach((el) => {
      if (el.closest(".madrugada-lyrics-stage")) return;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0 || r.bottom < 0 || r.top > innerHeight || r.right < left || r.left > right) return;
      texts.push({ left: r.left - PAD, top: r.top - PAD, right: r.right + PAD, bottom: r.bottom + PAD });
    });
    const boxes = state.boxes.concat(texts).sort((a, b) => a.left - b.left);
    let best = null;
    const ay = state.safeTop + (script.anchor ? script.anchor.y : 0) * Math.max(0, state.safeBottom - state.safeTop - height);
    for (let y = state.safeTop; y + height <= state.safeBottom; y += 8) {
      if (avoid && Math.abs(avoid.top - y) < height * 1.2) continue;
      let cost = 0;
      for (let i = 0; i < boxes.length; i += 1) {
        const box = boxes[i];
        if (box.left >= right) break;
        const w = Math.min(right, box.right) - Math.max(left, box.left);
        const h = Math.min(y + height, box.bottom) - Math.max(y, box.top);
        if (w > 0 && h > 0) cost += w * h;
      }
      if (!best || cost < best.cost || (cost === best.cost && Math.abs(y - ay) < Math.abs(best.y - ay))) best = { y, cost };
    }
    const top = best ? best.y : state.safeTop;
    return { left, top, room: width + travel, width, height, scale, wrap: false, band: true };
  }

  // Letra H: cada palabra se llena cuando empieza a cantarse (de su inicio al de la siguiente, máximo 0.9 s).
  function fillWords(element, entry, pos) {
    const T = entry.words;
    if (!T) return;
    if (!element.__words) {
      [...element.childNodes].forEach((node) => {
        if (node.nodeType === 3) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.append(t); return; }
            const word = document.createElement("span");
            word.className = "madrugada-word";
            word.textContent = t;
            frag.append(word);
          });
          node.replaceWith(frag);
        } else if (node.nodeType === 1) node.classList.add("madrugada-word", "is-clave");
      });
      element.__words = element.querySelectorAll(":scope > .madrugada-word");
    }
    const words = element.__words;
    for (let k = 0; k < words.length; k += 1) {
      const a = T[k] ?? T[T.length - 1];
      const b = Math.min(T[k + 1] ?? a + 0.6, a + 0.9);
      words[k].style.setProperty("--p", Math.max(0, Math.min(1, (pos - a) / Math.max(0.12, b - a))).toFixed(3));
    }
  }

  function placeOnSlot(element, slot, dir) {
    const travel = travelFor(slot);
    const slack = slot.room - slot.width;
    const startLeft = slot.left + (slack - travel) / 2 + (dir < 0 ? travel : 0);
    element.style.left = startLeft.toFixed(1) + "px";
    element.style.top = slot.top.toFixed(1) + "px";
    element.style.fontSize = slot.scale === 1 ? "" : "calc(" + slot.scale + " * var(--madrugada-size))";
    element.style.width = slot.wrap ? slot.width + "px" : "";
    element.style.whiteSpace = slot.wrap ? "normal" : "";
    return travel;
  }

  function keywordPhrase(text) {
    const paragraph = document.createElement("p");
    paragraph.className = "madrugada-phrase";
    const match = KEYWORDS.exec(text);
    if (!match) { paragraph.textContent = text; return { element: paragraph, keyword: null }; }
    paragraph.append(document.createTextNode(text.slice(0, match.index)));
    const wrap = document.createElement("span");
    wrap.className = "madrugada-keyword-wrap";
    const base = document.createElement("span");
    base.className = "madrugada-keyword-base";
    base.textContent = match[0];
    wrap.append(base);
    if (reducedMotion()) {
      const reduced = document.createElement("span");
      reduced.className = "madrugada-keyword-reduced";
      reduced.textContent = match[0];
      base.replaceWith(reduced);
      paragraph.append(wrap, document.createTextNode(text.slice(match.index + match[0].length)));
      return { element: paragraph, keyword: null };
    }
    const bloom = document.createElement("span");
    bloom.className = "madrugada-keyword-bloom";
    bloom.setAttribute("aria-hidden", "true");
    bloom.textContent = match[0];
    const gold = document.createElement("span");
    gold.className = "madrugada-keyword-gold";
    gold.textContent = match[0];
    const star = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    star.classList.add("madrugada-keyword-star");
    star.setAttribute("viewBox", "0 0 40 40");
    star.innerHTML = '<path d="M20 4L23.5 16.5L36 20L23.5 23.5L20 36L16.5 23.5L4 20L16.5 16.5Z" fill="currentColor"/>';
    wrap.append(bloom, gold, star);
    paragraph.append(wrap, document.createTextNode(text.slice(match.index + match[0].length)));
    return { element: paragraph, keyword: { bloom, gold, star } };
  }

  function updateKeyword(keyword, progress) {
    if (!keyword) return;
    const start = .12;
    const end = .78;
    const visible = progress > start && progress < end;
    const amount = visible ? Math.sin(Math.PI * (progress - start) / (end - start)) : 0;
    keyword.bloom.style.opacity = (amount * .9).toFixed(3);
    keyword.gold.style.opacity = (amount * .95).toFixed(3);
    keyword.star.style.opacity = amount.toFixed(3);
    keyword.star.style.transform = `scale(${(.45 + amount * .72).toFixed(3)}) rotate(${(progress * 26).toFixed(1)}deg)`;
  }

  function phraseOffset(motion, progress) {
    if (reducedMotion()) return { x: 0, y: 0 };
    const x = motion.dir * motion.travel * progress;
    // Letra H (Ignacio, 10 dic: «nada más se deberían mover hacia los lados»): sin inclinación ni subida.
    return { x, y: 0 };
  }

  // Letras C (Ignacio, 9 dic: «un renglón bajo la cabecera»): un solo renglón fijo bajo la cabecera que sigue al bajar por
  // la página; cada palabra entra de borrosa a nítida y se enciende al ritmo del renglón (la canción no trae tiempos por
  // palabra: se reparte la duración del renglón).
  // Letra H (Ignacio, 10 dic: «H sin el coro y ya aplícala así»): por omisión vuelven las frases libres de la primera
  // versión, lentas, solo de lado y sin el coro grande. Variantes internas (issue #118): <html data-letras="linea"> devuelve
  // este renglón (Letras C) y <html data-letras="coro"> suma el coro grande del busca-huecos.
  const LINEA = document.documentElement.dataset.letras === "linea";
  const CORO = document.documentElement.dataset.letras === "coro";
  function renderLinea(position) {
    state.lastPos = position;
    state.lastAt = performance.now();
    const root = stage();
    root.classList.add("is-linea");
    if (!state.lineaEl?.isConnected) {
      state.lineaEl = document.createElement("div");
      state.lineaEl.className = "madrugada-linea";
      state.fgEl.append(state.lineaEl);
      state.lineaI = -2;
      state.lineaAt = 0;
    }
    const linea = state.lineaEl;
    if (state.lastAt - (state.lineaAt || 0) > 500) {
      state.lineaAt = state.lastAt;
      const cab = document.querySelector(".site-header")?.getBoundingClientRect();
      linea.style.setProperty("--linea-arriba", `${Math.round((cab ? cab.bottom + window.scrollY : 58) + 12)}px`);
    }
    const pos = mod(position, LOOP_DURATION);
    let w = null;
    for (const x of LYRIC_WINDOWS) if (x.entry.time <= pos) w = x;
    const i = w && pos < w.exit + 0.4 ? w.index : -1;
    if (i !== state.lineaI) {
      state.lineaI = i;
      linea.querySelectorAll(".madrugada-linea-r:not(.is-sale)").forEach((r) => {
        r.classList.add("is-sale");
        window.setTimeout(() => r.remove(), 700);
      });
      if (i >= 0) {
        const r = document.createElement("p");
        r.className = "madrugada-linea-r";
        w.entry.text.split(" ").forEach((t, k) => {
          const s = document.createElement("span");
          s.className = "madrugada-linea-w" + (KEYWORDS.test(t) ? " is-clave" : "");
          s.style.setProperty("--k", String(k));
          s.textContent = t;
          r.append(s, " ");
        });
        linea.append(r);
        requestAnimationFrame(() => requestAnimationFrame(() => r.classList.add("is-dentro")));
      }
    }
    linea.classList.toggle("is-vivo", i >= 0);
    if (i >= 0) {
      const r = linea.querySelector(".madrugada-linea-r:not(.is-sale)");
      const pr = Math.max(0, Math.min(1, (pos - w.entry.time) / Math.max(0.8, w.exit - w.entry.time - 0.3)));
      const ws = r ? r.children : [];
      // Cada palabra se enciende cuando empieza a cantarse (de su inicio al de la siguiente, máximo 0.9 s); sin tiempos, se
      // reparte el renglón como antes.
      const T = w.entry.words;
      for (let k = 0; k < ws.length; k += 1) {
        const v = T && T[k] != null ? (pos - T[k]) / Math.max(0.12, Math.min((T[k + 1] ?? T[k] + 0.6) - T[k], 0.9)) : pr * ws.length - k;
        ws[k].style.setProperty("--p", Math.max(0, Math.min(1, v)).toFixed(3));
      }
    }
  }

  function render(position) {
    if (!state.active && !state.leaving) return;
    if (LINEA) return renderLinea(position);
    state.lastPos = position;
    state.lastAt = performance.now();
    // Además del scroll, el contenido se mueve solo (el mazo de Reseñas, las entradas de cada vista): se vuelve a medir
    // cada 250 ms para que una frase o su eco se apaguen si algo llega a taparlos, sin medir en cada cuadro.
    if (state.layoutDirty || state.lastAt - state.layoutAt > 250) refreshLayoutBoxes();
    stage();
    const foreground = state.fgEl;
    const echoLayer = state.echoEl;
    const pos = mod(position, LOOP_DURATION);

    const active = [];
    const activeIndices = new Set();
    for (let i = 0; i < LYRIC_WINDOWS.length; i += 1) {
      const w = LYRIC_WINDOWS[i];
      if (pos >= w.start && pos < w.exit) {
        active.push(w);
        activeIndices.add(w.index);
      }
    }

    activeElements.forEach((pair, idx) => {
      if (!activeIndices.has(idx)) {
        pair.el.remove();
        pair.echo?.remove();
        activeElements.delete(idx);
      }
    });

    for (let i = 0; i < active.length; i += 1) {
      const { entry, index, exit, span, fade, fadeOut, start } = active[i];
      let pair = activeElements.get(index);
      let element = pair?.el;
      if (!element) {
        if (state.leaving || state.skipped.has(index)) continue;
        const base = scriptFor(index);
        const script = { ...base, anchor: anchorFor(index, base.side) };
        const slot = pickSlot(findSlots(entry.text, "phrase", state.boxes), script, state.lastSlot) || bandSlot(entry.text, script, state.lastSlot);
        if (!slot) { state.skipped.add(index); continue; }
        state.lastSlot = slot;
        const built = keywordPhrase(entry.text);
        element = built.element;
        element.dataset.lyricsIndex = String(index);
        foreground.append(element);
        const travel = placeOnSlot(element, slot, script.dir);
        const r = element.getBoundingClientRect();
        const motion = {
          ...script,
          travel,
          keyword: built.keyword,
          seen: 0,
          box: { left: r.left, top: r.top, width: r.width, height: r.height },
          ox: 0,
          oy: 0,
          echoBox: null,
          eox: 0,
          eoy: 0
        };
        if (CORO && innerWidth >= 600 && !reducedMotion()) {
          const own = {
            left: slot.left - PAD, right: slot.left + slot.room + PAD, top: slot.top - PAD, bottom: slot.top + slot.height + PAD
          };
          const echoSide = { side: script.dir < 0 ? "izq" : "der" };
          const echoSlot = pickSlot(findSlots(entry.text, "echo", state.boxes, own), echoSide, slot);
          if (echoSlot) {
            const echo = document.createElement("p");
            echo.className = "madrugada-echo";
            echo.dataset.lyricsIndex = String(index);
            echo.textContent = entry.text;
            echoLayer.append(echo);
            motion.echo = echo;
            motion.echoTravel = placeOnSlot(echo, echoSlot, -script.dir);
            const er = echo.getBoundingClientRect();
            motion.echoBox = { left: er.left, top: er.top, width: er.width, height: er.height };
            motion.echoSeen = 0;
          }
        }
        element.__macaMotion = motion;
        pair = { el: element, echo: motion.echo || null };
        activeElements.set(index, pair);
      }

      const motion = element.__macaMotion;
      let opacity = 1;
      if (pos < start + fade) opacity = .5 - .5 * Math.cos(Math.PI * (pos - start) / fade);
      else if (pos > exit - fadeOut) opacity = .5 + .5 * Math.cos(Math.PI * (pos - (exit - fadeOut)) / fadeOut);
      const progress = Math.max(0, Math.min(1, (pos - start) / span));
      const offset = phraseOffset(motion, progress);
      motion.ox = offset.x;
      motion.oy = offset.y;
      element.style.transform = reducedMotion() ? "none" : "translate3d(" + offset.x.toFixed(2) + "px, " + offset.y.toFixed(2) + "px, 0)";
      // Letra H: ya no se apaga al bajar por la página; las fotos y las tarjetas le pasan por encima.
      const blocked = false;
      motion.seen += ((blocked ? 0 : 1) - motion.seen) * (blocked ? .32 : .18);
      element.style.opacity = (opacity * motion.seen).toFixed(4);
      updateKeyword(motion.keyword, progress);
      fillWords(element, entry, pos);
      if (motion.echo) {
        const eo = phraseOffset({ dir: -motion.dir, travel: motion.echoTravel, tilt: motion.tilt, rise: motion.rise }, progress);
        motion.eox = eo.x;
        motion.eoy = eo.y;
        motion.echo.style.transform = "translate3d(" + eo.x.toFixed(2) + "px, " + eo.y.toFixed(2) + "px, 0)";
        const echoBlocked = collidesOffset(motion.echoBox, eo.x, eo.y, state.boxes);
        motion.echoSeen += ((echoBlocked ? 0 : 1) - motion.echoSeen) * (echoBlocked ? .32 : .18);
        motion.echo.style.opacity = (opacity * .72 * motion.echoSeen).toFixed(4);
      }
    }
    if (!active.length) state.skipped.clear();
  }

  function livePosition() {
    if (state.active) return state.voice?.getPosition?.() || 0;
    return state.leaveFrom + (performance.now() - state.leaveAt) / 1000;
  }

  function bindActiveListeners() {
    if (activeAC) return;
    activeAC = new AbortController();
    const { signal } = activeAC;
    const handleResize = () => {
      measureCache.clear();
      requestLayout();
    };
    window.addEventListener("scroll", requestLayout, { passive: true, signal });
    window.addEventListener("resize", handleResize, { passive: true, signal });
    document.addEventListener("click", (event) => {
      if (event.target.closest?.("[data-switch-view], [data-filter], #audio-settings-toggle, summary, dialog")) requestLayout();
    }, { capture: true, signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(state.raf);
        state.raf = 0;
      } else if ((state.active || state.leaving) && !state.raf) {
        state.raf = requestAnimationFrame(tick);
      }
    }, { signal });
  }

  function unbindActiveListeners() {
    if (!activeAC) return;
    activeAC.abort();
    activeAC = null;
  }

  function clearLayers() {
    activeElements.clear();
    state.fgEl?.replaceChildren();
    state.echoEl?.replaceChildren();
    // La sonda de medida es invisible, pero no debe quedarse en el escenario cuando ya no hay letras.
    state.probe?.remove();
  }

  function start(voice) {
    window.clearTimeout(state.leaveTimer);
    const resuming = state.leaving;
    state.leaving = false;
    state.voice = voice;
    state.active = true;
    if (!resuming) {
      state.lastSlot = null;
      state.skipped.clear();
    }
    state.layoutDirty = true;
    const root = stage();
    root.classList.remove("is-leaving");
    root.classList.add("is-active");
    bindActiveListeners();
    loadFont().then(() => {
      if (state.active) render(livePosition());
    });
    cancelAnimationFrame(state.raf);
    state.raf = requestAnimationFrame(tick);
  }

  function tick() {
    if (!state.active && !state.leaving) {
      state.raf = 0;
      return;
    }
    if (!document.hidden) render(livePosition());
    state.raf = requestAnimationFrame(tick);
  }

  function stop() {
    if (!state.active) return;
    // Sigue desde la última posición dibujada con el reloj de la página: al pausar o cambiar de pista la voz ya no avanza.
    state.leaveFrom = state.lastPos + (state.lastAt ? (performance.now() - state.lastAt) / 1000 : 0);
    state.leaveAt = performance.now();
    state.active = false;
    state.leaving = true;
    const root = stage();
    root.classList.remove("is-active");
    root.classList.add("is-leaving");
    window.clearTimeout(state.leaveTimer);
    state.leaveTimer = window.setTimeout(() => {
      if (state.active) return;
      state.leaving = false;
      cancelAnimationFrame(state.raf);
      state.raf = 0;
      unbindActiveListeners();
      root.classList.remove("is-leaving");
      clearLayers();
    }, (reducedMotion() ? 150 : LEAVE_MS) + 80);
  }

  function reset() {
    state.lastSlot = null;
    state.skipped.clear();
    state.lastPos = 0;
    state.lastAt = performance.now();
    clearLayers();
    if (state.active) render(0);
  }

  window.MacaMadrugadaLyrics = {
    start,
    stop,
    reset,
    refresh: requestLayout,
    getState: () => ({ active: state.active, leaving: state.leaving, boxes: state.boxes.length, skipped: [...state.skipped] })
  };
})();
