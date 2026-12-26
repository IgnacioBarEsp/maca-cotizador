(() => {
  "use strict";

  const macaRuntime = window.__macaRuntime || (window.__macaRuntime = (() => {
    const q = new URLSearchParams(window.location.search);
    const lite = q.has("ligero")
      ? q.get("ligero") !== "0"
      : (navigator.hardwareConcurrency <= 4 || (navigator.deviceMemory || 8) <= 4 || !!navigator.connection?.saveData);
    if (lite) document.documentElement.dataset.ligero = "1";

    const mql = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let reduced = Boolean(mql?.matches);
    const reducedListeners = new Set();
    mql?.addEventListener?.("change", (e) => {
      reduced = e.matches;
      for (const fn of reducedListeners) fn(reduced);
    });

    const bus = new EventTarget();
    const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
    const on = (type, fn, signal) => bus.addEventListener(type, (e) => fn(e.detail), { signal });

    const observeAttrs = (target, attrs, type) => new MutationObserver((records) => {
      const changed = new Set();
      for (const r of records) changed.add(r.attributeName);
      emit(type, { changed, target });
    }).observe(target, { attributes: true, attributeFilter: attrs });

    observeAttrs(document.body, ["data-atmosphere", "data-active-view", "data-chroma", "data-section"], "body:attr");
    observeAttrs(document.documentElement, ["data-fase"], "root:attr");

    let madrugadaFontPromise = null;
    const loadMadrugadaFont = () => {
      if (madrugadaFontPromise || typeof FontFace !== "function") return madrugadaFontPromise || Promise.resolve();
      const loaded = [...document.fonts].some((f) => f.family.replace(/["']/g, "") === "MACA Madrugada" && f.status === "loaded");
      if (loaded) return (madrugadaFontPromise = Promise.resolve());
      madrugadaFontPromise = new FontFace("MACA Madrugada", "url(assets/fuentes/cormorant-garamond-madrugada.woff2)", { weight: "400" })
        .load()
        .then((face) => { document.fonts.add(face); return face; })
        .catch(() => { madrugadaFontPromise = null; });
      return madrugadaFontPromise;
    };

    return {
      isReduced: () => reduced,
      onReducedChange: (fn) => { reducedListeners.add(fn); return () => reducedListeners.delete(fn); },
      isLite: () => lite,
      on,
      emit,
      loadMadrugadaFont
    };
  })());

  // Carátulas «C · Sello» (#195, Ignacio las eligió el 6 dic): una silueta botánica calada por canción, en la tinta de
  // cada luz y sin dorado. Solo gira la capa de la carátula; el anillo de progreso queda quieto.
  const coverPaths = (angles, d, cls = "", width = "") => angles.map((angle) => '<path'
    + (cls ? ' class="' + cls + '"' : "") + (width ? ' stroke-width="' + width + '"' : "")
    + ' transform="rotate(' + angle + ' 22 22)" d="' + d + '"/>').join("");
  const SEAL_LEAF = "M22 8.6 C24.6 10.0 24.6 13.6 22 15.2 C19.4 13.6 19.4 10.0 22 8.6 Z";
  const SEAL_COVERS = {
    "the-quiet-bloom": () => '<g class="cv-fill">'
      + coverPaths([0, 120, 240], "M22 7.4 C25.6 11.0 25.4 16.0 22 19.0 C18.6 16.0 18.4 11.0 22 7.4 Z") + "</g>"
      + '<g class="cv-cut" stroke-width="1.15">' + coverPaths([0, 120, 240], "M22 11.6 V17.2") + "</g>"
      + '<g class="cv-soft" stroke-width="1.25">' + coverPaths([60, 180, 300], "M18.6 10.6 Q22 8.2 25.4 10.6") + "</g>"
      + '<circle class="cv-cut-fill" cx="22" cy="22" r="3.0"/>',
    "the-florists-quiet-hour": () => '<circle class="cv-fill" cx="22" cy="6.8" r="1.2"/>'
      + coverPaths([30, 150, 270], SEAL_LEAF, "cv-fill") + coverPaths([90, 210, 330], SEAL_LEAF, "cv-ink", "1.3")
      + '<path class="cv-ink" stroke-width="1.35" d="M22 22 L17.8 18.8 M22 22 L27.6 17.8"/>'
      + '<circle class="cv-cut-fill" cx="22" cy="22" r="2.6"/><circle class="cv-fill" cx="22" cy="22" r="1.0"/>',
    "afternoon-bloom": () => '<g class="cv-fill">'
      + coverPaths([0, 72, 144, 216, 288], "M22 6.6 C25.4 10.8 25.4 15.8 22 18.8 C18.6 15.8 18.6 10.8 22 6.6 Z") + "</g>"
      + '<g class="cv-cut" stroke-width="1.15">' + coverPaths([0, 72, 144, 216, 288], "M22 11.2 V17.2") + "</g>"
      + '<circle class="cv-cut-fill" cx="22" cy="22" r="3.3"/><circle class="cv-fill" cx="22" cy="22" r="1.2"/>',
    "sunlight-on-petals": () => '<g class="cv-fill">'
      + coverPaths([0, 90, 180, 270], "M22 6.6 C24.6 9.8 24.6 14.0 22 16.8 C19.4 14.0 19.4 9.8 22 6.6 Z") + "</g>"
      + '<g class="cv-soft" stroke-width="1.25">'
      + coverPaths([45, 135, 225, 315], "M22 7.8 C23.7 10.6 23.7 13.8 22 16.0 C20.3 13.8 20.3 10.6 22 7.8 Z") + "</g>"
      + '<circle class="cv-cut-fill" cx="22" cy="22" r="4.0"/><circle class="cv-fill" cx="22" cy="22" r="1.5"/>',
    "petals-on-glass": () => '<circle class="cv-soft" cx="22" cy="22" r="14.8" stroke-width="1.2"/><g class="cv-fill">'
      + coverPaths([15, 135, 255], "M22 8.8 C24.9 11.6 24.9 15.2 22 17.4 C19.1 15.2 19.1 11.6 22 8.8 Z") + "</g>"
      + '<g class="cv-cut" stroke-width="1.05">' + coverPaths([15, 135, 255], "M22 11.8 Q22.8 13.8 22 15.8") + "</g>"
      + '<circle class="cv-soft" cx="22" cy="22" r="2.7" stroke-width="1.1"/>',
  };
  const sealCover = (id) => '<svg class="flower-petals" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">'
    + '<g class="flower-cover-layer">' + SEAL_COVERS[id]() + "</g></svg>";

  // Pistas de música (#195, Ignacio, 6 dic): cinco para elegir en el panel; la elección se guarda en el navegador.
  const MUSIC_TRACKS = [
    { id: "the-quiet-bloom", name: "The Quiet Bloom", cover: () => sealCover("the-quiet-bloom") },
    { id: "the-florists-quiet-hour", name: "The Florist’s Quiet Hour", cover: () => sealCover("the-florists-quiet-hour") },
    { id: "afternoon-bloom", name: "Afternoon Bloom", cover: () => sealCover("afternoon-bloom") },
    { id: "sunlight-on-petals", name: "Sunlight on Petals", cover: () => sealCover("sunlight-on-petals") },
    { id: "petals-on-glass", name: "Petals on Glass", cover: () => sealCover("petals-on-glass") },
  ];
  const TRACK_STORAGE_KEY = "maca_landing_music_track_v1";
  // Producción (10 dic): en el celular las canciones vienen de assets/sonidos/movil/ (AAC 64 kbps, un tercio menos).
  // Ignacio (10 dic): la versión cantada de Madrugada y sus letras son solo de computadora; el celular nunca las
  // carga y en Madrugada suena la instrumental de Afternoon Bloom.
  const SONIDO_MOVIL = window.matchMedia("(max-width: 679px)").matches ? "movil/" : "";
  const HUEVO_CANTADO = !SONIDO_MOVIL;
  const trackSrc = (id) => `assets/sonidos/${SONIDO_MOVIL}${id}.m4a?v=20261207`;
  const FIRST_FADE_SECONDS = 3.2;
  const MANUAL_ATMO_MS = 1800;
  const MANUAL_FX_MS = 2100;
  const RESUME_FADE_SECONDS = 0.35;
  const ATMOSPHERES = ["dia", "atardecer", "noche"];
  const ATMOSPHERE_STORAGE_KEY = "maca_landing_atmosphere_v1";
  const PHASE_STORAGE_KEY = "maca_landing_phase_v1";
  // #693: con la luz elegida se guarda en qué parte del día se eligió; index.html la olvida cuando ya es otra.
  const SLOT_STORAGE_KEY = "maca_landing_light_slot_v1";
  const parteDelDia = () => window.MacaParteDelDia?.(new URLSearchParams(window.location.search).get("hora")) || "";

  const params = new URLSearchParams(window.location.search);
  const envOverride = params.get("ambiente") || params.get("modo");
  const hourOverride = params.get("hora");

  // RT-C04 (10 dic): la luz de la hora es la de Zamora (America/Mexico_City), no la de la zona del aparato. Devuelve
  // un Date local con la fecha y la hora de reloj de Zamora; la cuenta solar ya trabaja en minutos de Zamora (UTC-6).
  function horaDeZamora(fecha) {
    try {
      const partes = new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(fecha);
      const v = (tipo) => Number(partes.find((p) => p.type === tipo).value);
      return new Date(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"));
    } catch (_err) {
      return new Date(fecha);
    }
  }

  function resolveTargetForTime(rawTime, cuando = new Date()) {
    const nowDate = horaDeZamora(cuando);
    let hours = nowDate.getHours();
    let minutes = nowDate.getMinutes();
    let source = "local";

    if (typeof rawTime === "string") {
      const m = rawTime.trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
      if (m) {
        const parsedHours = Number(m[1]);
        const parsedMinutes = m[2] ? Number(m[2]) : 0;
        if (parsedHours >= 0 && parsedHours <= 23 && parsedMinutes >= 0 && parsedMinutes <= 59) {
          hours = parsedHours;
          minutes = parsedMinutes;
          source = "query";
        }
      }
    }

    const sample = new Date(nowDate);
    sample.setHours(hours, minutes, 0, 0);
    const solar = sunTimes(sample);
    const totalMinutes = hours * 60 + minutes;
    const sunrise = solar.sunrise.getHours() * 60 + solar.sunrise.getMinutes();
    const sunset = solar.sunset.getHours() * 60 + solar.sunset.getMinutes();
    let target = "dia";
    let phase = "";
    if (totalMinutes < sunrise) { target = "noche"; phase = "madrugada"; }
    else if (totalMinutes >= sunset + 30 || totalMinutes < sunrise) target = "noche";
    else if (totalMinutes >= sunset - 90) target = "atardecer";
    return { target, phase, hours, minutes, source, sunrise, sunset };
  }

  // NOAA, Zamora (19.98 N, 102.28 W), UTC-6. Pure except for Date's timezone display.
  function sunTimes(date) {
    const n = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 864e5);
    const g = (2 * Math.PI / 365) * (n - 1);
    const eqt = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g);
    const lat = 19.98 * Math.PI / 180;
    const ha = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(lat) * Math.cos(decl)) - Math.tan(lat) * Math.tan(decl)) * 180 / Math.PI;
    const noon = 720 + 4 * 102.28 - eqt - 360;
    const atLocal = (mins) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, mins, 0, 0);
    return { sunrise: atLocal(noon - 4 * ha), sunset: atLocal(noon + 4 * ha) };
  }

  function readAtmospherePreference() {
    try { return window.localStorage.getItem(ATMOSPHERE_STORAGE_KEY); } catch (_err) { return null; }
  }

  function saveAtmospherePreference(atmosphere, phase) {
    try {
      window.localStorage.setItem(ATMOSPHERE_STORAGE_KEY, atmosphere);
      window.localStorage.setItem(PHASE_STORAGE_KEY, phase || "");
      window.localStorage.setItem(SLOT_STORAGE_KEY, parteDelDia());
    } catch (_err) {}
  }


  function createBotanicalBranch(side) {
    // Rendimiento (21 dic): ramas-tarde.js dibuja en un lienzo; aquí basta la caja. Las piezas SVG son de las ramas de antes.
    if (document.documentElement.dataset.ramas !== "casa") {
      const box = document.createElement("div");
      box.setAttribute("aria-hidden", "true");
      box.className = `atmo-botanical atmo-botanical-${side}`;
      return box;
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 220 760");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("atmo-botanical", `atmo-botanical-${side}`);

    const flipGroup = side === "right" ? `<g transform="translate(220 0) scale(-1 1)">` : `<g>`;
    const leafPath = `M 0 0 C 8 -10 22 -11 32 -2 C 21 8 8 8 0 0 Z`;
    const budPath = `M 0 0 C 5 -6 14 -6 19 -1 C 14 5 5 5 0 0 Z`;

    svg.innerHTML = `${flipGroup}
      <path class="atmo-stem" d="M -4 744 C 34 620, 68 510, 44 378 C 24 268, 72 162, 52 38"/>
      <path class="atmo-twig" d="M 46 530 C 82 496, 114 472, 146 436"/>
      <path class="atmo-twig" d="M 44 378 C 86 352, 120 318, 152 276"/>
      <path class="atmo-twig" d="M 52 212 C 88 182, 120 148, 134 106"/>

      <g transform="translate(52 608) rotate(-32)"><path class="atmo-leaf" style="--leaf-delay:850ms" d="${leafPath}"/></g>
      <g transform="translate(92 490) rotate(-24)"><path class="atmo-leaf" style="--leaf-delay:1020ms" d="${leafPath}"/></g>
      <g transform="translate(42 442) rotate(148)"><path class="atmo-leaf" style="--leaf-delay:1160ms" d="${leafPath}"/></g>
      <g transform="translate(88 346) rotate(-26)"><path class="atmo-leaf" style="--leaf-delay:1290ms" d="${leafPath}"/></g>
      <g transform="translate(106 244) rotate(18)"><path class="atmo-leaf" style="--leaf-delay:1410ms" d="${leafPath}"/></g>
      <g transform="translate(76 154) rotate(-30)"><path class="atmo-leaf" style="--leaf-delay:1550ms" d="${leafPath}"/></g>
      <g transform="translate(56 76) rotate(-52)"><path class="atmo-leaf" style="--leaf-delay:1620ms" d="${budPath}"/></g>

      <g transform="translate(148 432)">
        <g class="atmo-blossom" style="--bloom-delay:1450ms">
          <circle class="atmo-petal-fill" cx="0" cy="-12" r="8"/>
          <circle class="atmo-petal-fill" cx="11" cy="-4" r="8"/>
          <circle class="atmo-petal-fill" cx="7" cy="9" r="8"/>
          <circle class="atmo-petal-fill" cx="-7" cy="9" r="8"/>
          <circle class="atmo-petal-fill" cx="-11" cy="-4" r="8"/>
          <circle class="atmo-petal-tint" cx="0" cy="0" r="6"/>
          <circle class="atmo-blossom-core" cx="0" cy="0" r="3"/>
        </g>
      </g>

      <g transform="translate(154 274)">
        <g class="atmo-blossom" style="--bloom-delay:1780ms">
          <circle class="atmo-petal-fill" cx="0" cy="-14" r="9.5"/>
          <circle class="atmo-petal-fill" cx="13" cy="-4" r="9.5"/>
          <circle class="atmo-petal-fill" cx="8" cy="11" r="9.5"/>
          <circle class="atmo-petal-fill" cx="-8" cy="11" r="9.5"/>
          <circle class="atmo-petal-fill" cx="-13" cy="-4" r="9.5"/>
          <circle class="atmo-petal-tint" cx="0" cy="0" r="7"/>
          <circle class="atmo-blossom-core" cx="0" cy="0" r="3.5"/>
        </g>
      </g>

      <g transform="translate(134 104)">
        <g class="atmo-blossom" style="--bloom-delay:2120ms">
          <circle class="atmo-petal-fill" cx="0" cy="-11" r="7.5"/>
          <circle class="atmo-petal-fill" cx="10" cy="-3" r="7.5"/>
          <circle class="atmo-petal-fill" cx="6" cy="8" r="7.5"/>
          <circle class="atmo-petal-fill" cx="-6" cy="8" r="7.5"/>
          <circle class="atmo-petal-fill" cx="-10" cy="-3" r="7.5"/>
          <circle class="atmo-petal-tint" cx="0" cy="0" r="5.5"/>
          <circle class="atmo-blossom-core" cx="0" cy="0" r="2.8"/>
        </g>
      </g>
    </g>`;

    svg.querySelectorAll(".atmo-stem, .atmo-twig").forEach((path) => {
      if (typeof path.getTotalLength === "function") {
        const len = path.getTotalLength();
        path.style.strokeDasharray = `${len.toFixed(1)}`;
        path.style.strokeDashoffset = `${len.toFixed(1)}`;
      }
    });
    return svg;
  }

  function createNightStarsSVG() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 1440 900");
    svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("atmo-night-stars");

    const pinStars = [
      [74, 148, 1.5], [136, 260, 1.1], [58, 390, 1.7], [118, 520, 1.2], [86, 670, 1.4],
      [164, 780, 1.1], [248, 128, 1.2], [1170, 118, 1.3], [1238, 186, 1.8], [1312, 128, 2.0],
      [1376, 174, 1.4], [1284, 272, 1.2], [1360, 344, 1.6], [1252, 422, 1.1], [1394, 496, 1.5],
      [1318, 594, 1.2], [1372, 704, 1.6], [1274, 792, 1.2], [1082, 142, 1.1], [944, 114, 1.0],
      [412, 118, 1.1], [566, 112, 1.0]
    ];
    const sparkles = [
      [98, 206, 8], [134, 456, 7], [78, 592, 9],
      [1296, 218, 10], [1388, 286, 8], [1338, 412, 9], [1270, 648, 8], [1382, 622, 7],
      [1156, 172, 7], [208, 166, 7]
    ];

    const parts = [
      `<defs><filter id="macaStarGlow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
    ];

    pinStars.forEach(([cx, cy, r], i) => {
      const enter = 240 + ((i * 37) % 720);
      const out = (i * 23) % 220;
      const dur = (3.8 + (i % 5) * 0.65).toFixed(2);
      const tDelay = (0.4 + (i * 0.37) % 3.2).toFixed(2);
      parts.push(`<circle class="night-star" cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" style="--star-in:${enter}ms;--star-out:${out}ms;--twinkle-d:${dur}s;--twinkle-delay:${tDelay}s"/>`);
    });

    sparkles.forEach(([x, y, s], i) => {
      const enter = 320 + ((i * 67) % 660);
      const out = (i * 19) % 180;
      const dur = (4.2 + (i % 4) * 0.65).toFixed(2);
      const tDelay = (0.6 + (i * 0.43) % 2.8).toFixed(2);
      const d = `M ${x} ${y - s} C ${x + s * 0.12} ${y - s * 0.18}, ${x + s * 0.18} ${y - s * 0.12}, ${x + s} ${y} C ${x + s * 0.18} ${y + s * 0.12}, ${x + s * 0.12} ${y + s * 0.18}, ${x} ${y + s} C ${x - s * 0.12} ${y + s * 0.18}, ${x - s * 0.18} ${y + s * 0.12}, ${x - s} ${y} C ${x - s * 0.18} ${y - s * 0.12}, ${x - s * 0.12} ${y - s * 0.18}, ${x} ${y - s} Z`;
      parts.push(`<path class="night-star night-star-spark" d="${d}" fill="#FFFFFF" filter="url(#macaStarGlow)" style="--star-in:${enter}ms;--star-out:${out}ms;--twinkle-d:${dur}s;--twinkle-delay:${tDelay}s"/>`);
    });

    svg.innerHTML = parts.join("");
    return svg;
  }

  function createAtmosphereLayers() {
    const back = document.createElement("div");
    back.id = "maca-atmosphere-back";
    back.className = "maca-atmosphere-back";
    back.setAttribute("aria-hidden", "true");

    const sunPool = document.createElement("div");
    sunPool.className = "atmo-sun-pool";

    const vignette = document.createElement("div");
    vignette.className = "atmo-dusk-vignette";

    const sheen = document.createElement("div");
    sheen.className = "atmo-top-sheen";

    const sunPolygons = `
        <polygon points="140,0 245,0 35,620 -70,620"/>
        <polygon points="390,0 505,0 350,700 225,700"/>
        <polygon points="650,0 790,0 790,720 650,720"/>
        <polygon points="935,0 1050,0 1215,700 1090,700"/>
        <polygon points="1195,0 1300,0 1510,620 1405,620"/>`;

    const moonCornerPolygons = `
        <polygon points="1450,0 1310,0 820,660 990,660"/>
        <polygon points="1340,0 1210,0 420,760 600,760"/>
        <polygon points="1220,0 1125,0 160,640 315,640"/>
        <polygon points="1465,65 1400,0 1050,740 1190,740"/>`;

    const rays = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    rays.setAttribute("viewBox", "0 0 1440 900");
    rays.setAttribute("preserveAspectRatio", "xMidYMin slice");
    rays.classList.add("atmo-sun-rays");
    rays.innerHTML = `
      <defs>
        <linearGradient id="macaSunRayGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F7D274" stop-opacity="0.34"/>
          <stop offset="48%" stop-color="#F3D27A" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#F3D27A" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="macaMoonRayGrad" x1="0.95" y1="0" x2="0.22" y2="0.88">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.38"/>
          <stop offset="46%" stop-color="#F2F7FC" stop-opacity="0.15"/>
          <stop offset="100%" stop-color="#F2F7FC" stop-opacity="0"/>
        </linearGradient>
        <filter id="macaSunBlur" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="22"/>
        </filter>
      </defs>
      <g class="atmo-rays-sun" filter="url(#macaSunBlur)" fill="url(#macaSunRayGrad)">${sunPolygons}</g>
      <g class="atmo-rays-moon" filter="url(#macaSunBlur)" fill="url(#macaMoonRayGrad)">${moonCornerPolygons}</g>`;

    const nightStars = createNightStarsSVG();
    const branchLeft = createBotanicalBranch("left");
    const branchRight = createBotanicalBranch("right");
    back.append(sunPool, vignette, sheen, rays, nightStars, branchLeft, branchRight);

    const front = document.createElement("div");
    front.id = "maca-atmosphere-front";
    front.className = "maca-atmosphere-front";
    front.setAttribute("aria-hidden", "true");

    const edgeShade = document.createElement("div");
    edgeShade.className = "atmo-edge-shade";
    front.append(edgeShade);

    const petalsLayer = document.querySelector(".petals-layer");
    if (petalsLayer) {
      petalsLayer.before(back);
      petalsLayer.after(front);
    } else {
      document.body.prepend(back, front);
    }
    return back;
  }

  const motivoSvgNS = "http://www.w3.org/2000/svg";
  const MOTIVO_PETAL = "M20 2C30 10 36 22 34 36C32 48 24 54 20 54C16 54 8 48 6 36C4 22 10 10 20 2Z";
  const MOTIVO_LEAF = "M20 1C33 14 35 34 20 55C5 34 7 14 20 1ZM20 6V50";
  const motivoSvg = (path, fill) => {
    const el = document.createElementNS(motivoSvgNS, "svg");
    el.setAttribute("viewBox", "0 0 40 56");
    el.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(motivoSvgNS, "path");
    p.setAttribute("d", path);
    p.setAttribute("fill", fill);
    el.appendChild(p);
    return el;
  };

  function createSkyToggle(className, id) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = id;
    btn.className = className;
    btn.dataset.state = "dia";
    btn.setAttribute("aria-label", "Luz actual: Día. Cambiar ambiente");
    btn.innerHTML = `
      <span class="sky-pill-track" aria-hidden="true">
        <span class="sky-bg sky-bg-dia"></span>
        <span class="sky-bg sky-bg-atardecer"></span>
        <span class="sky-bg sky-bg-noche"></span>
        <svg class="sky-scene" viewBox="0 0 86 36" focusable="false">
          <g class="sky-clouds" fill="#FFFFFF">
            <path d="M40 24c0-2.6 2.1-4.6 4.7-4.6 1 0 1.9.3 2.7.9.9-2 2.9-3.3 5.2-3.3 3.2 0 5.8 2.5 5.9 5.6 1.9.4 3.3 2 3.3 4 0 2.3-1.9 4.2-4.2 4.2H43.9c-2.2 0-3.9-1.7-3.9-3.8z"/>
            <path d="M56 14.2c0-1.6 1.3-2.9 2.9-2.9.6 0 1.2.2 1.7.5.6-1.2 1.8-2 3.2-2 2 0 3.6 1.6 3.7 3.5 1.2.2 2.1 1.3 2.1 2.5 0 1.4-1.2 2.6-2.6 2.6h-8.5c-1.4 0-2.5-1.1-2.5-2.2z" opacity="0.88"/>
          </g>
          <g class="sky-stars" fill="#FFFFFF">
            <circle cx="14" cy="11" r="1.1"/>
            <circle cx="23" cy="24" r="0.85"/>
            <circle cx="32" cy="15" r="1.2"/>
            <circle cx="43" cy="10" r="0.95"/>
            <circle cx="48" cy="26" r="1.05"/>
            <circle cx="37" cy="27" r="0.8"/>
            <path d="M18 16l.7 2.2 2.2.7-2.2.7-.7 2.2-.7-2.2-2.2-.7 2.2-.7z" opacity="0.92"/>
            <path d="M39 18.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z" opacity="0.85"/>
          </g>
        </svg>
        <span class="sky-orb">
          <svg class="sky-moon-craters" viewBox="0 0 28 28" focusable="false">
            <circle cx="10.5" cy="10.5" r="2.6" fill="#D2DCE6" opacity="0.72"/>
            <circle cx="17.8" cy="13.8" r="3.4" fill="#C7D3DF" opacity="0.62"/>
            <circle cx="11.2" cy="18.6" r="1.9" fill="#D2DCE6" opacity="0.66"/>
            <circle cx="16.4" cy="7.4" r="1.3" fill="#D2DCE6" opacity="0.58"/>
          </svg>
        </span>
      </span>`;
    return btn;
  }

  function initLuzDeTarde() {
    const bridge = window.__macaAudioBridge;
    const toggle = document.getElementById("music-toggle");
    const settings = document.getElementById("audio-settings-toggle");
    const panel = document.getElementById("audio-settings");
    const inviteRing = settings?.querySelector("#music-invite-ring");
    // Producción (10 dic): <html data-ajustes> marca el panel abierto para tanda-2.css (antes body:has(), muy caro).
    if (panel) {
      const marcarAjustes = () => document.documentElement.toggleAttribute("data-ajustes", !panel.hidden);
      new MutationObserver(marcarAjustes).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
      marcarAjustes();
    }
    const heading = document.getElementById("audio-settings-title");
    const track = document.getElementById("music-track");
    if (!bridge || !toggle || !settings || !panel || !heading || !track) return;

    const { createAudioGraph, getAudioCtx, getMasterBus, getSoundEnabled, soundStatusEl, bindVolume, prefersReducedMotion } = bridge;

    const backLayer = createAtmosphereLayers();
    if (!macaRuntime.isLite()) {
      const motivoBreeze = document.createElement("div");
      motivoBreeze.className = "motivo-breeze";
      motivoBreeze.setAttribute("aria-hidden", "true");
      document.body.appendChild(motivoBreeze);
      const motivoColors = ["#EBB9B9", "#D98E98", "#F7EDE0", "#F2C9A8", "#CDBBDD", "#F4D9A6"];
      const motivoFalls = [];
      const count = innerWidth < 680 ? 5 : 8;
      for (let i = 0; i < count; i += 1) {
        const fall = document.createElement("div");
        fall.className = "motivo-fall";
        const leaf = i % 5 === 4;
        const vars = {
          "--x": `${Math.random() * 100}vw`,
          "--w": `${14 + Math.random() * 16}px`,
          "--dx": `${-10 + Math.random() * 22}vw`,
          "--dur": `${16 + Math.random() * 14}s`,
          "--delay": `${-Math.random() * 28}s`,
          "--spin": `${3 + Math.random() * 4}s`,
          "--op": (0.5 + Math.random() * 0.35).toFixed(2),
        };
        for (const [key, value] of Object.entries(vars)) fall.style.setProperty(key, value);
        // Rendimiento (21 dic): el giro va en una caja y no en el <svg>, que Chrome no sabe mover en la GPU.
        const giro = document.createElement("i");
        giro.className = "motivo-giro";
        giro.appendChild(motivoSvg(leaf ? MOTIVO_LEAF : MOTIVO_PETAL, leaf ? "#A9BB9A" : motivoColors[i % motivoColors.length]));
        fall.appendChild(giro);
        if (leaf) fall.querySelector("path").setAttribute("stroke", "#8FA382");
        motivoBreeze.appendChild(fall);
        motivoFalls.push(fall);
      }

      let breezeTimer = 0;
      let breezeRunning = false;
      let breezeAnims = [];
      const cancelBreezeGust = () => {
        breezeAnims.forEach((anim) => { try { anim.cancel(); } catch (_err) {} });
        breezeAnims = [];
      };
      const startBreezeGust = () => {
        if (!breezeRunning) return;
        // El vaivén vuelve solo a su sitio; sus referencias se cancelan al salir de Día.
        motivoFalls.forEach((el, i) => {
          const anim = el.animate([
            { translate: "0 0" },
            { translate: `${3 + (i % 4)}vw -.6vh`, offset: .5 },
            { translate: "0 0" },
          ], {
            duration: 7600 + (i % 5) * 500,
            delay: (i % 4) * 260,
            easing: "cubic-bezier(.37, 0, .63, 1)",
          });
          breezeAnims.push(anim);
          anim.onfinish = () => { breezeAnims = breezeAnims.filter((item) => item !== anim); };
          anim.oncancel = () => { breezeAnims = breezeAnims.filter((item) => item !== anim); };
        });
      };
      const syncBreeze = (force = false) => {
        const shouldRun = !prefersReducedMotion() && !document.hidden
          && document.body.dataset.atmosphere === "dia" && document.body.dataset.activeView !== "nosotras";
        if (!force && shouldRun === breezeRunning) return;
        breezeRunning = shouldRun;
        motivoFalls.forEach((el) => {
          el.style.animationPlayState = shouldRun ? "running" : "paused";
          if (el.firstElementChild) el.firstElementChild.style.animationPlayState = shouldRun ? "running" : "paused";
        });
        window.clearInterval(breezeTimer);
        breezeTimer = 0;
        cancelBreezeGust();
        if (!shouldRun) return;
        startBreezeGust();
        breezeTimer = window.setInterval(startBreezeGust, 20000);
      };
      macaRuntime.on("body:attr", ({ changed }) => {
        if (changed.has("data-atmosphere") || changed.has("data-active-view")) syncBreeze();
      });
      document.addEventListener("visibilitychange", () => syncBreeze(true));
      window.addEventListener("pageshow", () => syncBreeze(true));
      window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => syncBreeze(true));
      syncBreeze(true);
    }
    // Rendimiento (21 dic): el brillo de los botones dorados solo corre en los que se ven. Fuera de pantalla no va en la GPU
    // y obligaba a recalcular la página 60 veces por segundo aunque nada se moviera.
    if ("IntersectionObserver" in window) {
      const brillos = new IntersectionObserver((entries) => entries.forEach((entry) => {
        entry.target.toggleAttribute("data-sin-brillo", !entry.isIntersecting);
      }), { rootMargin: "40px" });
      const observarBrillos = () => document.querySelectorAll(".btn-primary:not([data-brillo-visto])").forEach((btn) => {
        btn.setAttribute("data-brillo-visto", "");
        btn.setAttribute("data-sin-brillo", "");
        brillos.observe(btn);
      });
      observarBrillos();
      macaRuntime.on("body:attr", ({ changed }) => { if (changed.has("data-active-view")) observarBrillos(); });
    }
    const offMark = toggle.querySelector(".music-off");
    document.body.appendChild(panel);
    document.body.dataset.afternoonMotion = "off";

    heading.textContent = "Sonido y ambiente";
    settings.setAttribute("aria-label", "Configurar sonido y ambiente");

    const headerInner = document.querySelector(".header-inner");
    const soundWrap = headerInner ? headerInner.querySelector(".sound-control-wrap") : null;
    const headerSkyToggle = headerInner ? createSkyToggle("atmo-sky-toggle", "atmosphere-sky-toggle") : null;
    if (headerInner && headerSkyToggle) {
      if (soundWrap) soundWrap.after(headerSkyToggle);
      else headerInner.appendChild(headerSkyToggle);
    }

    const panelSkyToggle = createSkyToggle("atmo-sky-toggle-panel", "atmosphere-sky-toggle-panel");
    const atmoRow = document.createElement("div");
    atmoRow.className = "atmosphere-row";
    atmoRow.innerHTML = `
      <div class="atmosphere-row-head">
        <span id="atmosphere-label" class="atmosphere-label">Luz</span>
      </div>
      <div class="atmosphere-options" role="radiogroup" aria-labelledby="atmosphere-label">
        <button type="button" class="atmosphere-option" role="radio" aria-checked="true" data-atmosphere-option="dia">
          <span class="atmosphere-dot" aria-hidden="true"></span>
          <span class="atmosphere-text">Día</span>
        </button>
        <button type="button" class="atmosphere-option" role="radio" aria-checked="false" data-atmosphere-option="atardecer">
          <span class="atmosphere-dot" aria-hidden="true"></span>
          <span class="atmosphere-text">Atardecer</span>
        </button>
        <button type="button" class="atmosphere-option" role="radio" aria-checked="false" data-atmosphere-option="noche">
          <span class="atmosphere-dot" aria-hidden="true"></span>
          <span class="atmosphere-text">Noche</span>
        </button>
      </div>`;
    atmoRow.querySelector(".atmosphere-row-head").appendChild(panelSkyToggle);
    panel.appendChild(atmoRow);

    let trackId = (() => {
      let previous;
      try { previous = localStorage.getItem(TRACK_STORAGE_KEY); } catch (_err) {}
      const candidates = MUSIC_TRACKS.filter(item => item.id !== previous);
      const track = candidates[Math.floor(Math.random() * candidates.length)];
      try { localStorage.setItem(TRACK_STORAGE_KEY,track.id); } catch (_err) {}
      return track.id;
    })();
    let trackSwap = 0;
    const trackRow = panel.querySelector("#track-row");
    const playerAltC = trackRow?.querySelector(".player-alt-c");
    const trackNameEl = trackRow?.querySelector("#track-name-c");
    const flowerCoverSlot = trackRow?.querySelector("#flower-cover-slot");
    const flowerArc = trackRow?.querySelector("#flower-ring-arc");
    const playerToggle = trackRow?.querySelector('[data-action="toggle"]');
    const playerPrevious = trackRow?.querySelector('[data-action="previous"]');
    const playerNext = trackRow?.querySelector('[data-action="next"]');

    const radioButtons = Array.from(atmoRow.querySelectorAll("[data-atmosphere-option]"));
    const skyToggles = [headerSkyToggle, panelSkyToggle].filter(Boolean);

    let musicBus = null;
    let instrumentBus = null;
    let madrugadaVoiceGain = null;
    let madrugadaVoiceSource = null;
    let madrugadaVoiceBuffer = null;
    let madrugadaVoiceLoad = null;
    let madrugadaLyricsLoad = null;
    let madrugadaEggTimer = 0;
    let madrugadaEggGeneration = 0;
    let madrugadaEggActive = false;
    let madrugadaEggForced = false;
    // La primera vez de la visita el egg se descubre: espera 6 s y la voz cruza en 8 s. Después (#195, Ignacio, 6 dic)
    // vuelve al instante, como en el prototipo, y cruza en 2,5 s, lo mismo que tarda en irse.
    let madrugadaEggFound = false;
    let madrugadaVoiceLeaving = null;
    let madrugadaVoiceStartedAt = 0;
    let madrugadaVoiceStartedOffset = 0;
    let madrugadaVirtualStartedAt = 0;
    let madrugadaVoiceLoopDuration = 174.2;
    let madrugadaVoiceSyncMs = null;
    let madrugadaVoiceSyncTimer = 0;
    const defaultMusicVolume = 35;
    let musicVolume = defaultMusicVolume / 100;
    let musicMuted = false;
    let requested = false;
    let hasActivatedMusicThisVisit = false;
    let musicWelcome = null;
    let inviteRingTimer = 0;
    let hasOpenedSettingsThisVisit = false;
    const musicWelcomeKey = "maca_landing_music_welcome_gear_v2";
    let currentAtmosphere = "dia";
    // #195: la luz que se ve. Con el cielo (luz-cielo.js) cambia en cada límite del viaje, no al tocar.
    let shownAtmosphere = "dia";
    let currentPhase = "";
    let lastTrip = null;
    let manualAtmosphere = null;
    let requestId = 0;
    let pauseTimer = 0;
    let embedDucked = null; // iframe de Redes que bajó la música
    let embedWatch = null;
    let fxLayer = null;
    let fxAnimations = [];
    let fxCleanupTimer = 0;
    let fxFadeTimer = 0;
    let activeTransition = null;
    let durationResetTimer = 0;
    let inkShiftTimer = 0;

    let activeSoundSubBus = null;
    let activeSoundNodes = [];
    let soundCleanupTimer = 0;
    let lastTransitionSound = null;

    let scrollRaf = 0;
    let scrollState = { branchY: 0, starsY: 0 };
    let targetBranchY = 0;
    let targetSway = 0;
    let targetStarsY = 0;
    let curBranchY = 0;
    let curSway = 0;
    let curStarsY = 0;

    /* ---------- Reflector del modal de ramo + cierre con fade suave ---------- */
    const dialogEl = document.getElementById("ramo-dialog");
    const dialogCloseBtn = document.getElementById("dialog-close");
    if (dialogEl && !dialogEl.querySelector(".dialog-spotlight")) {
      const spotlight = document.createElement("div");
      spotlight.className = "dialog-spotlight";
      spotlight.setAttribute("aria-hidden", "true");
      dialogEl.prepend(spotlight);
    }

    let isClosingDialog = false;
    let bypassDialogClose = false;
    let dialogCloseTimer = 0;

    function requestSmoothDialogClose(event) {
      if (!dialogEl || !dialogEl.open || bypassDialogClose || prefersReducedMotion()) return;
      // Errores de la tanda 2 (Ignacio, 8 dic): con transiciones de vista, el cierre con peso de K-22 B (app.js) ya hace
      // la salida. Este fundido corría antes; al quitar is-closing la entrada del modal volvía a empezar y el ramo
      // «regresaba» dos veces. Queda solo para navegadores sin transiciones de vista.
      if (typeof document.startViewTransition === "function") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (isClosingDialog) return;
      isClosingDialog = true;
      window.clearTimeout(dialogCloseTimer);
      dialogEl.classList.add("is-closing");
      dialogCloseTimer = window.setTimeout(() => {
        dialogEl.classList.remove("is-closing");
        isClosingDialog = false;
        bypassDialogClose = true;
        if (dialogCloseBtn) dialogCloseBtn.click();
        else dialogEl.close();
        bypassDialogClose = false;
      }, 260);
    }

    if (dialogCloseBtn) {
      dialogCloseBtn.addEventListener("click", requestSmoothDialogClose, true);
    }
    if (dialogEl) {
      // Las mismas reglas de app.js: el velo cierra si ahí empezó y terminó el toque, y desde el 3D se vuelve primero a la foto.
      let enVelo = false;
      dialogEl.addEventListener("pointerdown", (event) => { enVelo = event.target === dialogEl; }, { passive: true });
      dialogEl.addEventListener("pointerup", (event) => { enVelo &&= event.target === dialogEl; }, { passive: true });
      dialogEl.addEventListener("click", (event) => {
        if (event.target === dialogEl && enVelo) requestSmoothDialogClose(event);
      }, true);
      dialogEl.addEventListener("cancel", (event) => {
        if (!dialogEl.classList.contains("is-3d-amplio")) requestSmoothDialogClose(event);
      }, true);
    }

    /* ---------- Animación suave al hacer scroll para ramas y cielo estrellado ---------- */
    function stepScrollMotion() {
      scrollRaf = 0;
      if (prefersReducedMotion()) return;
      curBranchY += (targetBranchY - curBranchY) * 0.18;
      curSway += (targetSway - curSway) * 0.18;
      curStarsY += (targetStarsY - curStarsY) * 0.14;

      if (Math.abs(targetBranchY - curBranchY) < 0.05) curBranchY = targetBranchY;
      if (Math.abs(targetSway - curSway) < 0.02) curSway = targetSway;
      if (Math.abs(targetStarsY - curStarsY) < 0.05) curStarsY = targetStarsY;

      scrollState = { branchY: Number(curBranchY.toFixed(2)), starsY: Number(curStarsY.toFixed(2)) };
      backLayer.style.setProperty("--branch-y", `${curBranchY.toFixed(2)}px`);
      backLayer.style.setProperty("--branch-sway-l", `${curSway.toFixed(2)}deg`);
      backLayer.style.setProperty("--branch-sway-r", `${(-curSway).toFixed(2)}deg`);
      backLayer.style.setProperty("--stars-y", `${curStarsY.toFixed(2)}px`);

      const settled =
        curBranchY === targetBranchY &&
        curSway === targetSway &&
        curStarsY === targetStarsY;
      if (!settled) {
        scrollRaf = window.requestAnimationFrame(stepScrollMotion);
      }
    }

    const ramasQuietasMql = window.matchMedia("(max-width: 679px)");
    function updateScrollTargets() {
      if (prefersReducedMotion()) {
        targetBranchY = 0;
        targetSway = 0;
        targetStarsY = 0;
        curBranchY = 0;
        curSway = 0;
        curStarsY = 0;
        scrollState = { branchY: 0, starsY: 0 };
        backLayer.style.setProperty("--branch-y", "0px");
        backLayer.style.setProperty("--branch-sway-l", "0deg");
        backLayer.style.setProperty("--branch-sway-r", "0deg");
        backLayer.style.setProperty("--stars-y", "0px");
        return;
      }

      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const activeView = document.body.dataset.activeView || "home";
      const isStickyEditorial = activeView === "como-pedir" || activeView === "nosotras" || maxScroll > 4200;
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      // Producción (Ignacio, 10 dic): en el celular las ramas de Atardecer no se mueven con el scroll.
      if (shownAtmosphere === "atardecer" && !ramasQuietasMql.matches) {
        if (isStickyEditorial) {
          const vh = Math.max(520, window.innerHeight || 800);
          // Ignacio, 7 dic: en Cómo pedir y Nosotras el movimiento de las ramas distraía; ahora es apenas perceptible.
          const wave = window.scrollY / (vh * 3.2);
          targetBranchY = Math.sin(wave * Math.PI) * 4;
          targetSway = Math.cos(wave * Math.PI * 0.9) * 0.45;
        } else {
          targetBranchY = (progress - 0.5) * 52;
          targetSway = Math.sin(progress * Math.PI * 2.5) * 2.4;
        }
      } else {
        targetBranchY = 0;
        targetSway = 0;
      }
      targetStarsY = shownAtmosphere === "noche" ? (progress - 0.5) * 40 : 0;
      if (curBranchY === targetBranchY && curSway === targetSway && curStarsY === targetStarsY) return;
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(stepScrollMotion);
      }
    }

    window.addEventListener("scroll", updateScrollTargets, { passive: true });
    window.addEventListener("resize", updateScrollTargets, { passive: true });
    macaRuntime.on("body:attr", ({ changed }) => {
      if (changed.has("data-active-view")) updateScrollTargets();
    });

    function announce(message) {
      if (soundStatusEl) soundStatusEl.textContent = message;
    }

    function atmosphereDisplayName(atmo) {
      if (atmo === "atardecer") return "Atardecer";
      if (atmo === "noche") return "Noche";
      return "Día";
    }

    function nextAtmosphere(from = currentAtmosphere, step = 1) {
      const idx = ATMOSPHERES.indexOf(from);
      const base = idx === -1 ? 0 : idx;
      return ATMOSPHERES[(base + step + ATMOSPHERES.length) % ATMOSPHERES.length];
    }

    function syncRadios() {
      radioButtons.forEach((btn) => {
        btn.setAttribute("aria-checked", String(btn.dataset.atmosphereOption === currentAtmosphere));
      });
      // K-17 (tanda 2): en Madrugada el control se nombra «Madrugada».
    const currentName = currentPhase === "madrugada" ? "Madrugada" : atmosphereDisplayName(currentAtmosphere);
      const nextName = atmosphereDisplayName(nextAtmosphere(currentAtmosphere, 1));
      const label = `Luz actual: ${currentName}. Cambiar a ${nextName}`;
      skyToggles.forEach((skyBtn) => {
        // K-17/18 B (tanda 2): los colores de la píldora esperan a la página; el orbe va al instante.
        if (!skyBtn.dataset.state) skyBtn.dataset.state = currentAtmosphere;
        skyBtn.dataset.orbLuz = currentAtmosphere;
        skyBtn.setAttribute("aria-label", label);
        skyBtn.setAttribute("title", `Luz: ${currentName} (clic para cambiar a ${nextName})`);
      });
    }

    function syncMotionAttr() {
      const shouldBoost = Boolean(requested && !track.paused && shownAtmosphere !== "dia" && !prefersReducedMotion());
      document.body.dataset.afternoonMotion = shouldBoost ? "on" : "off";
    }

    /* ---------- 6 sonidos orgánicos de transición entre escenas (Web Audio + masterBus) ---------- */
    const TRANSITION_CUE_IDS = {
      "atardecer-to-dia": "petal-cascade-day",
      "noche-to-dia": "dawn-petal-rise",
      "dia-to-atardecer": "golden-sunset-bloom",
      "noche-to-atardecer": "warm-dusk-return",
      "atardecer-to-noche": "moonlight-starlight",
      "dia-to-noche": "twilight-descent-stars"
    };

    function disconnectAudioNodes(nodes) {
      nodes.forEach((node) => {
        try { if (typeof node.stop === "function") node.stop(); } catch (_e) {}
        try { if (typeof node.disconnect === "function") node.disconnect(); } catch (_e) {}
      });
    }

    function stopTransitionSound(immediate = false) {
      window.clearTimeout(soundCleanupTimer);
      soundCleanupTimer = 0;
      if (!activeSoundSubBus && activeSoundNodes.length === 0) return;

      const sub = activeSoundSubBus;
      const nodes = activeSoundNodes;
      activeSoundSubBus = null;
      activeSoundNodes = [];

      const ctx = getAudioCtx();
      const fadeSec = immediate ? 0.015 : 0.09;
      if (sub && ctx) {
        try {
          const now = ctx.currentTime;
          if (typeof sub.gain.cancelAndHoldAtTime === "function") {
            sub.gain.cancelAndHoldAtTime(now);
          } else {
            const val = sub.gain.value;
            sub.gain.cancelScheduledValues(now);
            sub.gain.setValueAtTime(val, now);
          }
          sub.gain.linearRampToValueAtTime(0, now + fadeSec);
        } catch (_e) {}
      }

      window.setTimeout(() => {
        disconnectAudioNodes(nodes);
        if (sub) {
          try { sub.disconnect(); } catch (_e) {}
        }
      }, immediate ? 25 : 105);
    }

    const noiseBufferCache = new WeakMap();
    function getSharedNoiseBuffer(ctx) {
      let buffer = noiseBufferCache.get(ctx);
      if (buffer) return buffer;
      const length = Math.max(1, Math.floor(ctx.sampleRate * 2.2));
      buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        prev = prev * 0.68 + white * 0.32;
        data[i] = prev;
      }
      noiseBufferCache.set(ctx, buffer);
      return buffer;
    }

    function scheduleNoiseBreeze(ctx, dest, startTime, dur, startFreq, endFreq, peakGain, q = 1.1) {
      const buf = getSharedNoiseBuffer(ctx);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const offset = Math.random() * Math.max(0.01, buf.duration - dur - 0.05);

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(startFreq, startTime);
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), startTime + dur);
      filter.Q.setValueAtTime(q, startTime);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.18, dur * 0.28));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      src.connect(filter);
      filter.connect(env);
      env.connect(dest);
      src.start(startTime, offset);
      src.stop(startTime + dur + 0.02);
      return [src, filter, env];
    }

    function scheduleAcousticTone(ctx, dest, freq, startTime, dur, peakGain, wave = "triangle", lpfFreq = 2600, harmonicGain = 0.24) {
      const lpf = ctx.createBiquadFilter();
      lpf.type = "lowpass";
      lpf.frequency.setValueAtTime(lpfFreq, startTime);
      lpf.Q.setValueAtTime(0.6, startTime);

      const env = ctx.createGain();
      const attack = Math.min(0.04, Math.max(0.015, dur * 0.08));
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain, startTime + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      const osc1 = ctx.createOscillator();
      osc1.type = wave;
      osc1.frequency.setValueAtTime(freq, startTime);

      const osc2 = ctx.createOscillator();
      const overtone = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);
      overtone.gain.setValueAtTime(harmonicGain, startTime);

      osc1.connect(lpf);
      osc2.connect(overtone);
      overtone.connect(lpf);
      lpf.connect(env);
      env.connect(dest);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + dur + 0.03);
      osc2.stop(startTime + dur + 0.03);
      return [osc1, osc2, overtone, lpf, env];
    }

    function playAtmosphereTransitionSound(fromAtmo, toAtmo) {
      if (!fromAtmo || !toAtmo || fromAtmo === toAtmo) return null;
      const transition = `${fromAtmo}-to-${toAtmo}`;
      const cue = TRANSITION_CUE_IDS[transition] || transition;

      if (!getSoundEnabled()) {
        lastTransitionSound = { transition, cue, played: false, reason: "muted" };
        return lastTransitionSound;
      }

      if (!createAudioGraph()) {
        lastTransitionSound = { transition, cue, played: false, reason: "no-audio" };
        return lastTransitionSound;
      }

      const ctx = getAudioCtx();
      const masterBus = getMasterBus();
      if (!ctx || !masterBus) {
        lastTransitionSound = { transition, cue, played: false, reason: "no-audio" };
        return lastTransitionSound;
      }

      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      stopTransitionSound(true);

      const subBus = ctx.createGain();
      const now = ctx.currentTime;
      subBus.gain.setValueAtTime(1, now);
      subBus.connect(masterBus);

      const created = [];
      let totalDurSec = 1.7;

      try {
        if (transition === "atardecer-to-dia") {
          // Cascada ligera de pétalos cayendo con brisa matinal
          created.push(...scheduleNoiseBreeze(ctx, subBus, now, 1.15, 1400, 620, 0.055, 1.0));
          [783.99, 659.25, 587.33, 523.25, 783.99].forEach((freq, idx) => {
            const t = now + idx * 0.095;
            created.push(...scheduleAcousticTone(ctx, subBus, freq, t, 0.72, 0.082, "triangle", 2900, 0.25));
          });
          totalDurSec = 1.45;
        } else if (transition === "noche-to-dia") {
          // Soplo ascendente de alba + arpegio luminoso
          created.push(...scheduleNoiseBreeze(ctx, subBus, now, 1.45, 380, 1550, 0.06, 0.9));
          [261.63, 392.0, 493.88, 587.33, 659.25, 783.99].forEach((freq, idx) => {
            const t = now + idx * 0.145;
            created.push(...scheduleAcousticTone(ctx, subBus, freq, t, 0.92, 0.075, "triangle", 3200, 0.22));
          });
          totalDurSec = 1.9;
        } else if (transition === "dia-to-atardecer") {
          // Roce tibio de hojas y polen + acorde cálido de marimba/kalimba
          created.push(...scheduleNoiseBreeze(ctx, subBus, now, 1.35, 540, 260, 0.055, 0.95));
          [440.0, 369.99, 329.63, 293.66].forEach((freq, idx) => {
            const t = now + idx * 0.16;
            created.push(...scheduleAcousticTone(ctx, subBus, freq, t, 1.05, 0.088, "triangle", 1700, 0.18));
          });
          totalDurSec = 1.75;
        } else if (transition === "noche-to-atardecer") {
          // Brisa cálida ascendente + tríada dorada de tarde
          created.push(...scheduleNoiseBreeze(ctx, subBus, now, 1.25, 320, 780, 0.052, 0.95));
          [293.66, 369.99, 440.0, 554.37].forEach((freq, idx) => {
            const t = now + idx * 0.14;
            created.push(...scheduleAcousticTone(ctx, subBus, freq, t, 0.98, 0.082, "triangle", 1950, 0.20));
          });
          totalDurSec = 1.65;
        } else if (transition === "atardecer-to-noche") {
          // Aire nocturno suave + campanillas cristalinas de luna blanca
          created.push(...scheduleNoiseBreeze(ctx, subBus, now, 1.4, 700, 220, 0.05, 1.15));
          [659.25, 987.77, 1479.98, 987.77].forEach((freq, idx) => {
            const t = now + 0.08 + idx * 0.21;
            created.push(...scheduleAcousticTone(ctx, subBus, freq, t, 1.15, 0.068, "sine", 4200, 0.28));
          });
          totalDurSec = 2.0;
        } else if (transition === "dia-to-noche") {
          // Descenso crepuscular del aire y paso a destellos estelares agudos
          created.push(...scheduleNoiseBreeze(ctx, subBus, now, 1.5, 980, 240, 0.055, 1.05));
          [
            [783.99, 0.04, 0.85, 0.062, "triangle", 2200],
            [587.33, 0.22, 0.92, 0.064, "triangle", 2000],
            [880.0, 0.52, 1.05, 0.065, "sine", 4200],
            [1318.51, 0.78, 1.12, 0.06, "sine", 4400],
            [1975.53, 1.04, 1.15, 0.048, "sine", 4800]
          ].forEach(([freq, delaySec, dur, gain, wave, lpf]) => {
            created.push(...scheduleAcousticTone(ctx, subBus, freq, now + delaySec, dur, gain, wave, lpf, 0.22));
          });
          totalDurSec = 2.25;
        }
      } catch (_err) {
        disconnectAudioNodes(created);
        try { subBus.disconnect(); } catch (_e) {}
        lastTransitionSound = { transition, cue, played: false, reason: "no-audio" };
        return lastTransitionSound;
      }

      activeSoundSubBus = subBus;
      activeSoundNodes = created;
      lastTransitionSound = { transition, cue, played: true, reason: "ok" };

      const cleanupDelayMs = Math.round(totalDurSec * 1000) + 80;
      soundCleanupTimer = window.setTimeout(() => {
        if (activeSoundSubBus === subBus) {
          disconnectAudioNodes(activeSoundNodes);
          try { subBus.disconnect(); } catch (_e) {}
          activeSoundSubBus = null;
          activeSoundNodes = [];
          soundCleanupTimer = 0;
        }
      }, cleanupDelayMs);

      return lastTransitionSound;
    }

    /* ---------- Motor unificado de las 6 transiciones distintivas ---------- */
    function cleanupTransitionFX(immediate = false) {
      window.clearTimeout(fxCleanupTimer);
      window.clearTimeout(fxFadeTimer);
      fxCleanupTimer = 0;
      fxFadeTimer = 0;
      if (!fxLayer) {
        activeTransition = null;
        return;
      }
      const layer = fxLayer;
      const anims = fxAnimations;
      fxLayer = null;
      fxAnimations = [];
      activeTransition = null;

      if (immediate) {
        anims.forEach((a) => { try { a.cancel(); } catch (_e) {} });
        layer.remove();
        return;
      }
      layer.style.transition = "opacity 180ms ease-out";
      layer.style.opacity = "0";
      fxFadeTimer = window.setTimeout(() => {
        anims.forEach((a) => { try { a.cancel(); } catch (_e) {} });
        layer.remove();
      }, 190);
    }

    function runToDiaFX(layer, anims, fromAtmo, totalMs) {
      const original = document.querySelector(".petals-layer .petal");
      if (!original) return;
      const isDawn = fromAtmo === "noche";
      const colors = isDawn
        ? ["#FFF5DD", "#F3D27A", "#E7A8B2", "#F2D3D3", "#D88D9C"]
        : ["#D88D9C", "#E7A8B2", "#C77E93", "#F3D27A", "#F2D3D3"];
      const wide = window.innerWidth >= 680;
      const count = isDawn ? (wide ? 26 : 16) : (wide ? 24 : 15);
      const vh = layer.clientHeight || window.innerHeight;
      const vw = layer.clientWidth || window.innerWidth;

      if (isDawn) {
        const glow = document.createElement("div");
        glow.className = "fx-dawn-glow";
        layer.appendChild(glow);
        anims.push(glow.animate([
          { opacity: 0, transform: "scale(0.82)" },
          { opacity: 0.9, transform: "scale(1.04)", offset: 0.35 },
          { opacity: 0, transform: "scale(1.16)" }
        ], { duration: Math.round(totalMs * 0.82), easing: "ease-out", fill: "both" }));
      }

      for (let i = 0; i < count; i += 1) {
        const petal = original.cloneNode(true);
        petal.setAttribute("class", "fx-petal");
        petal.querySelector("path").setAttribute("fill", colors[i % colors.length]);
        const delay = i < count * 0.6 ? (i * 42) % 520 : 480 + ((i * 59) % 420);
        const duration = Math.max(1050, totalMs - delay);

        if (isDawn) {
          const startLeft = (-6 + ((i * 19) % 58)) + "%";
          const startTop = (54 + ((i * 17) % 48)) + "%";
          const sweepX = Math.round(vw * (0.45 + (i % 4) * 0.14));
          const sweepY = -Math.round(vh * (0.58 + (i % 3) * 0.16));
          Object.assign(petal.style, {
            top: startTop,
            left: startLeft,
            width: (17 + ((i * 7) % 14)) + "px",
            opacity: "0"
          });
          layer.appendChild(petal);
          anims.push(petal.animate([
            { opacity: 0, transform: "translate3d(0,0,0) rotate(-35deg) scale(0.86)" },
            { opacity: 0.9, offset: 0.18 },
            { opacity: 0.74, offset: 0.78 },
            { opacity: 0, transform: `translate3d(${sweepX}px, ${sweepY}px, 0) rotate(${110 + (i % 5) * 22}deg) scale(1.02)` }
          ], { duration, delay, easing: "cubic-bezier(.22,.56,.36,1)", fill: "both" }));
        } else {
          const drift = ((i * 47) % 136) - 68;
          const fall = vh + 64;
          Object.assign(petal.style, {
            top: "-46px",
            left: ((5 + i * 31) % 94) + "%",
            width: (17 + ((i * 7) % 15)) + "px",
            opacity: "0"
          });
          layer.appendChild(petal);
          anims.push(petal.animate([
            { opacity: 0, transform: "translate3d(0,0,0) rotate(-28deg)" },
            { opacity: 0.88, offset: 0.16 },
            { opacity: 0.74, offset: 0.78 },
            { opacity: 0, transform: `translate3d(${drift}px, ${fall}px, 0) rotate(${drift > 0 ? 165 : -145}deg)` }
          ], { duration, delay, easing: "cubic-bezier(.26,.44,.55,1)", fill: "both" }));
        }
      }
    }

    function runToAtardecerFX(layer, anims, fromAtmo, totalMs) {
      const wide = window.innerWidth >= 680;
      const vh = layer.clientHeight || window.innerHeight;
      const vw = layer.clientWidth || window.innerWidth;

      const wave = document.createElement("div");
      wave.className = "fx-sunset-wave" + (fromAtmo === "noche" ? " from-night" : "");
      layer.appendChild(wave);
      anims.push(wave.animate([
        { opacity: 0, transform: "translate3d(0, -44vh, 0)" },
        { opacity: 0.92, transform: "translate3d(0, 12vh, 0)", offset: 0.34 },
        { opacity: 0.58, transform: "translate3d(0, 62vh, 0)", offset: 0.72 },
        { opacity: 0, transform: "translate3d(0, 102vh, 0)" }
      ], { duration: totalMs, easing: "cubic-bezier(0.42, 0, 0.25, 1)", fill: "both" }));

      const pollenCount = wide ? 26 : 16;
      for (let i = 0; i < pollenCount; i += 1) {
        const mote = document.createElement("span");
        mote.className = "fx-pollen";
        const size = 6 + (i % 6);
        const delay = (i * 55) % Math.round(totalMs * 0.42);
        const duration = Math.max(1200, totalMs - delay);
        const dx = Math.round(vw * (0.06 + (i % 4) * 0.04));
        const dy = Math.round(vh * (0.28 + (i % 4) * 0.08));
        Object.assign(mote.style, {
          width: size + "px",
          height: size + "px",
          left: ((4 + i * 29) % 88) + "%",
          top: ((6 + i * 19) % 58) + "%",
          opacity: "0"
        });
        layer.appendChild(mote);
        anims.push(mote.animate([
          { opacity: 0, transform: "translate3d(0, 0, 0) scale(0.7)" },
          { opacity: 0.92, transform: `translate3d(${Math.round(dx * 0.42)}px, ${Math.round(dy * 0.38)}px, 0) scale(1.12)`, offset: 0.34 },
          { opacity: 0.52, transform: `translate3d(${Math.round(dx * 0.72)}px, ${Math.round(dy * 0.7)}px, 0) scale(0.92)`, offset: 0.68 },
          { opacity: 0, transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.65)` }
        ], { duration, delay, easing: "ease-in-out", fill: "both" }));
      }

      const leafCount = wide ? 8 : 5;
      const leafColors = ["#7A8B6F", "#9CAF8E", "#E5C66F"];
      for (let i = 0; i < leafCount; i += 1) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 32 18");
        svg.setAttribute("width", String(20 + (i % 3) * 4));
        svg.classList.add("fx-leaf");
        svg.innerHTML = `<path d="M 1 9 C 9 1 22 1 31 8 C 22 16 9 16 1 9 Z" fill="${leafColors[i % leafColors.length]}"/>`;
        const delay = 140 + ((i * 110) % 620);
        const duration = Math.max(1250, totalMs - delay);
        const dx = Math.round(vw * (0.14 + (i % 3) * 0.06));
        const dy = Math.round(vh * (0.42 + (i % 3) * 0.1));
        Object.assign(svg.style, {
          left: ((8 + i * 23) % 74) + "%",
          top: ((4 + i * 11) % 34) + "%",
          opacity: "0"
        });
        layer.appendChild(svg);
        anims.push(svg.animate([
          { opacity: 0, transform: "translate3d(0, 0, 0) rotate(-18deg) scale(0.82)" },
          { opacity: 0.78, transform: `translate3d(${Math.round(dx * 0.45)}px, ${Math.round(dy * 0.45)}px, 0) rotate(14deg) scale(1)`, offset: 0.38 },
          { opacity: 0, transform: `translate3d(${dx}px, ${dy}px, 0) rotate(36deg) scale(0.86)` }
        ], { duration, delay, easing: "cubic-bezier(.26,.46,.45,.94)", fill: "both" }));
      }
    }

    function runToNocheFX(layer, anims, fromAtmo, totalMs) {
      const wide = window.innerWidth >= 680;
      const vh = layer.clientHeight || window.innerHeight;
      const vw = layer.clientWidth || window.innerWidth;

      const wave = document.createElement("div");
      wave.className = "fx-twilight-wave";
      layer.appendChild(wave);
      anims.push(wave.animate([
        { opacity: 0, transform: fromAtmo === "dia" ? "translate3d(6vw, -50vh, 0)" : "translate3d(0, -50vh, 0)" },
        { opacity: 0.94, transform: "translate3d(0, 14vh, 0)", offset: 0.36 },
        { opacity: 0, transform: "translate3d(0, 88vh, 0)" }
      ], { duration: totalMs, easing: "cubic-bezier(0.42, 0, 0.25, 1)", fill: "both" }));

      const fireflyCount = wide ? 20 : 13;
      for (let i = 0; i < fireflyCount; i += 1) {
        const spark = document.createElement("span");
        spark.className = "fx-firefly";
        const size = 4 + (i % 4);
        const delay = (i * 68) % Math.round(totalMs * 0.40);
        const duration = Math.max(1200, totalMs - delay);
        const swayX = ((i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 12));
        const riseY = -Math.round(vh * (0.48 + (i % 4) * 0.09));
        Object.assign(spark.style, {
          width: size + "px",
          height: size + "px",
          left: ((7 + i * 31) % 88) + "%",
          top: ((52 + i * 13) % 92) + "%",
          opacity: "0"
        });
        layer.appendChild(spark);
        anims.push(spark.animate([
          { opacity: 0, transform: "translate3d(0, 0, 0) scale(0.65)" },
          { opacity: 0.94, transform: `translate3d(${Math.round(swayX * 0.5)}px, ${Math.round(riseY * 0.28)}px, 0) scale(1.15)`, offset: 0.26 },
          { opacity: 0.42, transform: `translate3d(${-Math.round(swayX * 0.35)}px, ${Math.round(riseY * 0.62)}px, 0) scale(0.9)`, offset: 0.58 },
          { opacity: 0.88, transform: `translate3d(${Math.round(swayX * 0.6)}px, ${Math.round(riseY * 0.82)}px, 0) scale(1.06)`, offset: 0.8 },
          { opacity: 0, transform: `translate3d(${swayX}px, ${riseY}px, 0) scale(0.6)` }
        ], { duration, delay, easing: "ease-in-out", fill: "both" }));
      }

      const glintCount = wide ? 8 : 5;
      for (let i = 0; i < glintCount; i += 1) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", String(12 + (i % 3) * 3));
        svg.classList.add("fx-glint");
        const color = i % 2 === 0 ? "#FFFFFF" : "#DCE8F5";
        svg.innerHTML = `<path d="M12 1 C12.8 8.4 15.6 11.2 23 12 C15.6 12.8 12.8 15.6 12 23 C11.2 15.6 8.4 12.8 1 12 C8.4 11.2 11.2 8.4 12 1 Z" fill="${color}"/>`;
        const delay = 140 + ((i * 95) % 520);
        const duration = Math.max(1200, totalMs - delay);
        const riseY = -Math.round(vh * (0.36 + (i % 3) * 0.1));
        const swayX = ((i % 2 === 0 ? 1 : -1) * Math.round(vw * 0.03));
        Object.assign(svg.style, {
          left: ((10 + i * 29) % 82) + "%",
          top: ((48 + i * 17) % 84) + "%",
          opacity: "0"
        });
        layer.appendChild(svg);
        anims.push(svg.animate([
          { opacity: 0, transform: "translate3d(0, 0, 0) rotate(-18deg) scale(0.5)" },
          { opacity: 0.9, transform: `translate3d(${Math.round(swayX * 0.5)}px, ${Math.round(riseY * 0.45)}px, 0) rotate(6deg) scale(1.05)`, offset: 0.4 },
          { opacity: 0, transform: `translate3d(${swayX}px, ${riseY}px, 0) rotate(28deg) scale(0.55)` }
        ], { duration, delay, easing: "ease-in-out", fill: "both" }));
      }
    }

    function runAtmosphereTransition(fromAtmo, toAtmo, totalMs = MANUAL_FX_MS) {
      if (prefersReducedMotion() || typeof Element.prototype.animate !== "function") return;
      if (fromAtmo === toAtmo) return;
      if (document.body.classList.contains("is-dialog-open")) return;

      cleanupTransitionFX(true);
      const layer = document.createElement("div");
      layer.className = "atmo-transition-fx";
      layer.dataset.transition = `${fromAtmo}-to-${toAtmo}`;
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);

      fxLayer = layer;
      const anims = [];
      fxAnimations = anims;
      activeTransition = { from: fromAtmo, to: toAtmo };

      if (toAtmo === "dia") runToDiaFX(layer, anims, fromAtmo, totalMs);
      else if (toAtmo === "atardecer") runToAtardecerFX(layer, anims, fromAtmo, totalMs);
      else if (toAtmo === "noche") runToNocheFX(layer, anims, fromAtmo, totalMs);

      fxCleanupTimer = window.setTimeout(() => {
        if (fxLayer === layer) cleanupTransitionFX(true);
      }, totalMs + 40);
    }

    // Auditoría (#142): la barra del navegador sigue el color del encabezado en cada luz.
    const THEME_COLORS = { dia: "#F5F1EA", atardecer: "#F2E2DD", noche: "#13212E" };
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    let lastThemeColor = "";
    function syncThemeColor() {
      // Con el viaje activo, MacaCielo es el único dueño de theme-color; dos escritores causaban un flash claro.
      if (!themeMeta || window.MacaCielo) return;
      const style = getComputedStyle(document.body);
      const chroma = document.body.dataset.chroma;
      const value = (chroma ? style.getPropertyValue("--chroma-bg") : style.getPropertyValue("--surface-bg")).trim()
        || THEME_COLORS[shownAtmosphere] || THEME_COLORS.dia;
      if (value !== lastThemeColor) {
        lastThemeColor = value;
        themeMeta.setAttribute("content", value);
      }
    }

    // Producción (idea de Ignacio, 10 dic): en el celular el cambio de luz es una sola transición para toda la página.
    // Antes cada botón, texto, borde y fondo llevaba su propia transición de color (118 a la vez) y el teléfono recalculaba
    // la página en cada cuadro. Ahora el navegador fotografía la luz anterior, cambia todo de golpe por debajo y funde las dos
    // imágenes en la GPU durante el mismo tiempo (--sync-ms). En tableta y computadora sigue como estaba.
    let transicionActiva;
    let luzVtSeq = 0;
    function voltearLuz(cambiar) {
      const root = document.documentElement;
      const seq = ++luzVtSeq;
      const avisar = () => {
        if (seq !== luzVtSeq) return;
        root.removeAttribute("data-luz-corte");
        root.removeAttribute("data-luz-vt");
        document.dispatchEvent(new Event("maca:r2-luz-visible"));
      };
      transicionActiva?.skipTransition();
      if (typeof document.startViewTransition !== "function" || prefersReducedMotion() ||
          document.body.dataset.atmosphere === shownAtmosphere || document.querySelector("dialog[open]")) {
        cambiar();
        avisar();
        return;
      }
      root.dataset.r2LuzDesde = document.body.dataset.atmosphere || "dia";
      root.dataset.r2LuzHacia = shownAtmosphere;
      const vt = document.startViewTransition(() => {
        if (seq !== luzVtSeq) return;
        root.setAttribute("data-luz-vt", "");
        root.setAttribute("data-luz-corte", "");
        cambiar();
      });
      transicionActiva = vt;
      vt.updateCallbackDone.then(() => requestAnimationFrame(() => {
        if (seq === luzVtSeq) root.removeAttribute("data-luz-corte");
      }), avisar);
      vt.finished.catch(() => {}).finally(() => {
        if (transicionActiva === vt) transicionActiva = null;
        avisar();
      });
      vt.ready.catch(() => {});
    }

    let ramasLoad;
    let ramasIntentos = 0; // Si un archivo no llega, se reintenta al volver a Atardecer, hasta tres veces.
    function loadSunsetBranches() {
      if (ramasLoad || ramasIntentos >= 3 || document.documentElement.dataset.ramas === "casa") return;
      ramasIntentos += 1;
      const sources = [
        ["ramas-tarde.js?v=20261221rend1", "MacaRamas"],
      ];
      ramasLoad = Promise.all(sources.map(([src, global]) => {
        if (window[global]) return true;
        return new Promise((resolve) => {
          const script = document.createElement("script");
          script.async = false; // Descarga en paralelo, ejecución en el orden de las dependencias.
          script.src = src;
          const finish = () => {
            const loaded = Boolean(window[global]);
            if (!loaded) script.remove();
            resolve(loaded);
          };
          script.onload = finish;
          script.onerror = finish;
          document.head.append(script);
        });
      })).then((loaded) => {
        if (!loaded.every(Boolean)) ramasLoad = null;
      });
    }

    // Producción (10 dic): las ramas se descargan y se arman en un rato libre, unos segundos después de cargar, para que el
    // primer paso a Atardecer no se trabe armándolas; no se hace con «Ahorro de datos».
    if (!(navigator.connection && navigator.connection.saveData)) {
      const precargar = () => window.setTimeout(() => (window.requestIdleCallback || ((fn) => window.setTimeout(fn, 0)))(loadSunsetBranches, { timeout: 4000 }), 6000);
      if (document.readyState === "complete") precargar(); else window.addEventListener("load", precargar, { once: true });
    }

    function applyAtmosphereAttr(next, durationMs, phase = "") {
      window.clearTimeout(durationResetTimer);
      const previous = currentAtmosphere;
      const previousPhase = currentPhase;
      currentAtmosphere = ATMOSPHERES.includes(next) ? next : "dia";
      if (currentAtmosphere === "atardecer") loadSunsetBranches();
      currentPhase = phase === "madrugada" && currentAtmosphere === "noche" ? "madrugada" : "";
      const effectiveMs = prefersReducedMotion() ? 160 : durationMs;
      const changed = previous !== currentAtmosphere || previousPhase !== currentPhase;
      const lightMs = prefersReducedMotion() ? 0 : 160; // K-25 A (tanda 2): la tinta cruza en 160 ms y no se lava
      // La elección se ve de inmediato en los radios y la píldora; la luz de la página la pone aplicar().
      syncRadios();
      const aplicar = (luz = currentAtmosphere, ms = effectiveMs) => {
        window.clearTimeout(durationResetTimer);
        shownAtmosphere = ATMOSPHERES.includes(luz) ? luz : "dia";
        const windowMs = changed ? lightMs : ms;
        document.body.style.setProperty("--atmo-ms", windowMs + "ms");
        document.body.style.setProperty("--ink-ms", lightMs + "ms");
        if (changed && !prefersReducedMotion() && !window.MacaCielo) {
          window.clearTimeout(inkShiftTimer);
          document.documentElement.setAttribute("data-ink-shift", "1");
          inkShiftTimer = window.setTimeout(() => document.documentElement.removeAttribute("data-ink-shift"), lightMs + 80);
        }
        voltearLuz(() => {
          document.body.dataset.atmosphere = shownAtmosphere;
          skyToggles.forEach((b) => { b.dataset.state = shownAtmosphere; }); // K-17/18 B (tanda 2)
          syncThemeColor();
          syncMotionAttr();
          updateScrollTargets();
        });
        if (ms > 600) {
          durationResetTimer = window.setTimeout(() => {
            document.body.style.setProperty("--atmo-ms", "420ms");
          }, ms + 80);
        }
        scheduleMadrugadaEgg();
      };
      const cielo = window.MacaCielo;
      if (changed) lastTrip = `${previous}${previousPhase ? "-" + previousPhase : ""}-to-${currentAtmosphere}${currentPhase ? "-" + currentPhase : ""}`;
      // El cielo solo llama a aplicar() cuando cambia la luz; con la luna (Noche <-> Madrugada) cambia solo la fase, así que la
      // voz y las letras se apagan o se vuelven a armar aquí, al decidirlo, y no al llegar.
      scheduleMadrugadaEgg();
      if (changed && effectiveMs > 600 && cielo && typeof cielo.viajar === "function" && !prefersReducedMotion()) {
        // #195: el cielo viaja y aplica la luz en cada límite; también pone y quita html[data-fase].
        cielo.viajar({ hacia: currentAtmosphere, fase: currentPhase }, aplicar);
        return;
      }
      aplicar(currentAtmosphere, effectiveMs);
      if (currentPhase) document.documentElement.dataset.fase = currentPhase;
      else delete document.documentElement.dataset.fase;
      if (cielo && typeof cielo.iniciar === "function") cielo.iniciar({ luz: currentAtmosphere, fase: currentPhase });
      scheduleMadrugadaEgg();
    }

    function setAtmosphere(next, durationMs = MANUAL_ATMO_MS, phase = "") {
      if (!prefersReducedMotion() && durationMs >= 1000) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => applyAtmosphereAttr(next, durationMs, phase));
        });
      } else {
        applyAtmosphereAttr(next, durationMs, phase);
      }
    }

    const storedEnv = readAtmospherePreference();
    // Ignacio (9 dic): sin una luz elegida antes, la página abre ya en la luz de la hora (Zamora); antes esperaba al
    // primer toque de música para viajar a ella. El script del <body> de index.html hace la misma cuenta para no parpadear.
    const horaInicial = resolveTargetForTime(hourOverride);
    const luzElegidaAntes = ATMOSPHERES.includes(envOverride) || ATMOSPHERES.includes(storedEnv);
    const initialEnv = ATMOSPHERES.includes(envOverride) ? envOverride : (ATMOSPHERES.includes(storedEnv) ? storedEnv : horaInicial.target);
    const storedPhase = (() => { try { return window.localStorage.getItem(PHASE_STORAGE_KEY) || ""; } catch (_err) { return ""; } })();
    // RT-C05 (10 dic): con ?ambiente= manda el enlace; la Madrugada guardada solo vuelve sin enlace.
    const faseGuardada = initialEnv === "noche" && !ATMOSPHERES.includes(envOverride) ? storedPhase : "";
    applyAtmosphereAttr(initialEnv, 0, luzElegidaAntes ? faseGuardada : horaInicial.phase);
    let lastTardeMix = "";
    let tardeRaf = 0;
    const flushTardeMix = () => {
      tardeRaf = 0;
      if (shownAtmosphere !== "atardecer") {
        if (lastTardeMix !== "0.00") {
          lastTardeMix = "0.00";
          document.documentElement.style.setProperty("--tarde-mix", "0.00");
        }
        return;
      }
      const max = document.documentElement.scrollHeight - innerHeight;
      const mix = max > 0 ? Math.min(1, scrollY / max) * .55 : 0;
      const formatted = (Math.round(mix * 20) / 20).toFixed(2);
      if (formatted !== lastTardeMix) {
        lastTardeMix = formatted;
        document.documentElement.style.setProperty("--tarde-mix", formatted);
        window.requestAnimationFrame(syncThemeColor);
      }
    };
    const scheduleTardeMix = () => {
      if (!tardeRaf) tardeRaf = window.requestAnimationFrame(flushTardeMix);
    };
    addEventListener("scroll", scheduleTardeMix, { passive: true });
    macaRuntime.on("body:attr", ({ changed }) => {
      if (changed.has("data-atmosphere") && document.body.dataset.atmosphere === "atardecer") {
        loadSunsetBranches();
      }
      if (changed.has("data-active-view") || changed.has("data-section") || changed.has("data-chroma")) {
        flushTardeMix();
        syncThemeColor();
      }
    });
    flushTardeMix();
    if (ATMOSPHERES.includes(envOverride) || ATMOSPHERES.includes(storedEnv)) manualAtmosphere = initialEnv;

    // #693: quien vuelve a una pestaña que dejó abierta también llega a la luz de la hora, si ya es otra parte del día.
    let parteVista = parteDelDia();
    const alVolver = () => {
      const parte = parteDelDia();
      if (document.hidden || ATMOSPHERES.includes(envOverride) || !parte || parte === parteVista) return;
      parteVista = parte;
      manualAtmosphere = null;
      let { target, phase } = resolveTargetForTime(hourOverride);
      try {
        const claves = [ATMOSPHERE_STORAGE_KEY, PHASE_STORAGE_KEY, SLOT_STORAGE_KEY];
        const [elegida, suFase, suParte] = claves.map((c) => window.localStorage.getItem(c));
        // Otra pestaña ya eligió luz en esta misma parte del día: vale también aquí.
        if (suParte === parte && ATMOSPHERES.includes(elegida)) {
          manualAtmosphere = target = elegida;
          phase = elegida === "noche" && suFase === "madrugada" ? suFase : "";
        } else claves.forEach((c) => window.localStorage.removeItem(c));
      } catch (_err) {}
      if (target !== currentAtmosphere || phase !== currentPhase) setAtmosphere(target, MANUAL_ATMO_MS, phase);
    };
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("pageshow", alVolver);

    function selectAtmosphereManually(chosen) {
      if (!ATMOSPHERES.includes(chosen) || chosen === currentAtmosphere) return;
      const prev = currentAtmosphere;
      manualAtmosphere = chosen;
      parteVista = parteDelDia();
      saveAtmospherePreference(chosen, "");
      setAtmosphere(chosen, MANUAL_ATMO_MS);
      if (!window.MacaCielo) runAtmosphereTransition(prev, chosen, MANUAL_FX_MS);
      playAtmosphereTransitionSound(prev, chosen);
      const label = chosen === "dia" ? "Luz de día original." : chosen === "atardecer" ? "Luz de tarde activada." : "Luz de noche activada.";
      announce(label);
    }

    function setFase(next) {
      const phase = next === "madrugada" && currentAtmosphere === "noche" ? "madrugada" : "";
      if (phase === currentPhase) return;
      manualAtmosphere = currentAtmosphere;
      parteVista = parteDelDia();
      saveAtmospherePreference(currentAtmosphere, phase);
      applyAtmosphereAttr(currentAtmosphere, MANUAL_ATMO_MS, phase); // sin Zzz (9 dic)
    }

    // Sin Zzz (Ignacio, 9 dic): casi no se usaba, quitaba lugar y repetía lo que ya hace la luna del control de Luz,
    // que es la puerta a Madrugada (jalarla a la derecha, elegirla o con las flechas).
    let motivoEgg = null;
    let motivoEggVisto = false; // una vez por carga (10 dic)
    let motivoEggHideTimer = 0;
    let motivoEggRemoveTimer = 0;
    let motivoEggAC = null;
    const hideMotivoEgg = () => {
      window.clearTimeout(motivoEggHideTimer);
      motivoEggHideTimer = 0;
      motivoEggAC?.abort();
      motivoEggAC = null;
      if (!motivoEgg) return;
      window.clearTimeout(motivoEggRemoveTimer);
      const leaving = motivoEgg;
      motivoEgg = null;
      leaving.classList.remove("is-on");
      leaving.classList.add("is-leaving");
      // Shhh sin cortes (Ignacio, 10 dic: «desaparece de golpe»): se quita cuando la frase ya terminó de irse (antes se
      // cortaba a la mitad); las pestañas del dock vuelven cuando el texto ya casi no se ve.
      const reducido = prefersReducedMotion();
      window.setTimeout(() => { if (!motivoEgg) document.querySelectorAll(".mobile-view-dock.con-susurro").forEach((d) => d.classList.remove("con-susurro")); }, reducido ? 0 : 420); // Shhh B en el dock
      motivoEggRemoveTimer = window.setTimeout(() => leaving.remove(), reducido ? 240 : 1000);
    };
    const layoutMotivoEgg = (el) => {
      if (matchMedia("(min-width:960px)").matches) {
        const view = document.body.dataset.activeView || "home";
        const hero = view === "home" ? document.querySelector(".hero-actions")?.getBoundingClientRect() : null;
        const catalog = document.querySelector("#catalogo h2")?.getBoundingClientRect();
        const rail = document.querySelector(".site-header .header-inner")?.getBoundingClientRect();
        const railStyle = document.querySelector(".site-header .header-inner");
        const padding = railStyle ? parseFloat(getComputedStyle(railStyle).paddingLeft) || 0 : 0;
        const height = el.getBoundingClientRect().height;
        const left = Math.max(21,(rail?.left || 0)+padding);
        const y = hero ? hero.bottom+20 : 0;
        const fits = hero && hero.bottom>125 && y+77<Math.min(catalog?.top || innerHeight,innerHeight-72);
        el.dataset.sitio = fits ? "portada" : "margen";
        delete el.dataset.donde;
        el.style.setProperty("--egg-left", `${left}px`);
        el.style.setProperty("--egg-top", `${fits?y:Math.max(90,innerHeight-height-58)}px`);
        return;
      }
      // Sin Zzz (9 dic): el susurro se ancla al control de Luz que se ve (en la cabecera o en Ajustes).
      const anchor = ([...document.querySelectorAll(".arco-luz-g")].find((a) => a.getBoundingClientRect().width > 0)
        || document.querySelector("#audio-settings-toggle") || document.body).getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const width = rect.width;
      const left = Math.max(16, Math.min(innerWidth - width - 16, anchor.right - width));
      const title = document.querySelector(".landing-view.is-active h1, #view-home h1");
      const titleRect = title?.getBoundingClientRect();
      let top = anchor.bottom + 10;
      el.style.setProperty("--egg-left", `${left.toFixed(1)}px`);
      el.style.setProperty("--egg-top", `${top.toFixed(1)}px`);
      const placed = el.getBoundingClientRect();
      const hitsTitle = titleRect && titleRect.bottom > 0 && titleRect.top < innerHeight
        && placed.left < titleRect.right && placed.right > titleRect.left
        && placed.top < titleRect.bottom && placed.bottom > titleRect.top;
      if (hitsTitle) {
        // Si el título empieza justo debajo del encabezado, el susurro se pega al borde superior del control de Luz.
        top = Math.max(8, anchor.top - rect.height - 10);
        el.style.setProperty("--egg-top", `${top.toFixed(1)}px`);
      }
      // K-16 C (tanda 2, Ignacio): donde hay dock, el susurro sale centrado sobre él; deja libres el logo y el título.
      const dock = [...document.querySelectorAll(".mobile-view-dock")].find((d) => d.getBoundingClientRect().height > 0);
      if (dock) {
        const d = dock.getBoundingClientRect();
        el.style.setProperty("--egg-left", `${((innerWidth - width) / 2).toFixed(1)}px`);
        el.style.setProperty("--egg-top", `${(d.top - rect.height - 14).toFixed(1)}px`);
      }
      // Shhh B (Ignacio, 9 dic: «junto a la luna»): en la web, bajo la luna de la cabecera y alineado a la derecha, como si
      // la luna respondiera. En el celular la luna está en Ajustes (se cierra al elegir Madrugada): queda sobre el dock.
      const luna = [...document.querySelectorAll(".site-header .arco-luz-g .arco-orbe")].find((o) => o.getBoundingClientRect().width > 0);
      if (luna && !dock) {
        const r = luna.getBoundingClientRect();
        el.dataset.donde = "luna";
        el.style.setProperty("--egg-luna-top", `${(r.bottom + 22).toFixed(1)}px`);
        el.style.setProperty("--egg-luna-right", `${Math.max(12, innerWidth - r.right - 8).toFixed(1)}px`);
      } else delete el.dataset.donde;
      // Shhh B en el dock (Ignacio, 10 dic: «B Shh dentro del dock»): en el celular el susurro ocupa el dock por 3 s en
      // lugar de las pestañas; no tapa la portada ni sus botones.
      if (dock && !el.dataset.donde) {
        const q = dock.getBoundingClientRect();
        el.dataset.sitio = "dock";
        el.style.setProperty("--egg-dock-left", `${q.left.toFixed(1)}px`);
        el.style.setProperty("--egg-dock-top", `${q.top.toFixed(1)}px`);
        el.style.setProperty("--egg-dock-bottom", `${(innerHeight - q.bottom).toFixed(1)}px`); // S21 (10 dic): baja con el dock
        el.style.setProperty("--egg-dock-w", `${q.width.toFixed(1)}px`);
        el.style.setProperty("--egg-dock-h", `${q.height.toFixed(1)}px`);
        if (motivoEgg === el || !motivoEgg) dock.classList.add("con-susurro");
      } else delete el.dataset.sitio;
    };
    // Shhh B: cada palabra en su span para que entre de borrosa a nítida, una tras otra (--i es su orden).
    const partirSusurro = (el) => {
      let i = 0;
      const recorrer = (nodo) => [...nodo.childNodes].forEach((c) => {
        if (c.nodeType !== 3) { if (!c.matches?.("svg")) recorrer(c); return; }
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const s = document.createElement("span"); s.className = "egg-w"; s.style.setProperty("--i", String(i++)); s.textContent = w; frag.append(s);
        });
        c.replaceWith(frag);
      });
      el.querySelectorAll(".motivo-egg-kicker > span, .motivo-egg-line").forEach(recorrer);
    };
    const showMotivoEgg = async () => {
      // Una vez en cada carga de la página (Ignacio, 10 dic: «que se active cada vez que reinicies la página»).
      if (motivoEggVisto) return;
      // Sus estilos llegan con la hoja completa (#663); la página en reposo no los trae.
      if (!await window.MacaCarga.completos() || motivoEggVisto || document.documentElement.dataset.fase !== "madrugada") return;
      macaRuntime.loadMadrugadaFont();
      window.clearTimeout(motivoEggHideTimer);
      window.clearTimeout(motivoEggRemoveTimer);
      motivoEggAC?.abort();
      document.querySelectorAll(".motivo-egg").forEach((node) => node.remove());
      const el = document.createElement("div");
      el.className = "motivo-egg";
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = `<span class="motivo-egg-kicker"><svg class="motivo-egg-star" viewBox="0 0 28 28" aria-hidden="true"><path d="M 14.0 2.0 Q 16.5 11.5 26.0 14.0 Q 16.5 16.5 14.0 26.0 Q 11.5 16.5 2.0 14.0 Q 11.5 11.5 14.0 2.0 Z" fill="currentColor"/></svg><span>Shhh…</span></span><span class="motivo-egg-line">las flores duermen hasta las 10:30. Elige con calma.</span>`;
      partirSusurro(el); // Shhh B (9 dic)
      motivoEgg = el;
      document.body.append(el);
      layoutMotivoEgg(el);
      motivoEggAC = new AbortController();
      const { signal } = motivoEggAC;
      // K-16 (tanda 2): al cargar la letra de la Madrugada el susurro crece; se vuelve a acomodar sobre el dock.
      try {
        const eggRO = new ResizeObserver(() => { if (motivoEgg === el) layoutMotivoEgg(el); });
        eggRO.observe(el);
        signal.addEventListener("abort", () => eggRO.disconnect());
      } catch (_err) { /* sin ResizeObserver */ }
      // Ya no se quita con un toque, la rueda o una tecla (Ignacio, 10 dic: «que tenga su animación predilecta y ya»).
      window.addEventListener("resize", () => { if (motivoEgg) layoutMotivoEgg(motivoEgg); }, { passive: true, signal });
      let eggScrollFrame = 0;
      window.addEventListener("scroll", () => {
        if (innerWidth<960 || eggScrollFrame) return;
        eggScrollFrame = requestAnimationFrame(() => {
          eggScrollFrame=0;
          if (motivoEgg===el) layoutMotivoEgg(el);
        });
      }, {passive:true,signal});
      window.requestAnimationFrame(() => { if (motivoEgg === el) el.classList.add("is-on"); });
      motivoEggVisto = true;
      motivoEggHideTimer = window.setTimeout(hideMotivoEgg, prefersReducedMotion() ? 2600 : 3200);
    };
    // S21 (9 dic): en el celular, si Madrugada se eligió con la luna de Ajustes, el panel sigue abierto y tapaba el
    // «Shhh…» (solo asomaba la frase, sobre «Ver ramos»). Entonces sale al cerrar el panel, si sigue la Madrugada.
    let esperaSusurro = null;
    const panelTapaSusurro = () => {
      const p = document.getElementById("audio-settings");
      return Boolean(p && !p.hidden && [...document.querySelectorAll(".mobile-view-dock")].some((d) => d.getBoundingClientRect().height > 0));
    };
    const susurrarCuandoSePueda = () => {
      if (!panelTapaSusurro()) { showMotivoEgg(); return; }
      if (esperaSusurro) return;
      esperaSusurro = new MutationObserver(() => {
        if (panelTapaSusurro()) return;
        esperaSusurro.disconnect(); esperaSusurro = null;
        if (document.documentElement.dataset.fase === "madrugada") window.setTimeout(showMotivoEgg, 380);
      });
      esperaSusurro.observe(document.getElementById("audio-settings"), { attributes: true, attributeFilter: ["hidden"] });
    };
    // Entrada por tema (13 dic, Ignacio: «madrugada ya lo tiene que es el Shh solo que está cuando descubres el Easter egg
    // pero no cuando entras por primera vez de madrugada o cuando recargas la página»): entrada-por-tema.js lo pide al
    // abrir la página en Madrugada. Sigue saliendo una vez por carga.
    window.MacaSusurro = { susurrar: () => { if (document.documentElement.dataset.fase === "madrugada") susurrarCuandoSePueda(); }, visto: () => motivoEggVisto };
    const attachEggHook = (cielo) => {
      if (cielo) cielo.alLlegar = (line) => { if (line === 3) susurrarCuandoSePueda(); };
    };
    if (window.MacaCielo) attachEggHook(window.MacaCielo);
    else macaRuntime.on("cielo:ready", attachEggHook);
    macaRuntime.on("root:attr", ({ changed }) => {
      if (changed.has("data-fase") && document.documentElement.dataset.fase !== "madrugada") hideMotivoEgg();
    });

    radioButtons.forEach((btn, index) => {
      btn.addEventListener("click", () => selectAtmosphereManually(btn.dataset.atmosphereOption));
      btn.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          const nextBtn = radioButtons[(index + 1) % radioButtons.length];
          nextBtn.focus();
          selectAtmosphereManually(nextBtn.dataset.atmosphereOption);
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          const prevBtn = radioButtons[(index - 1 + radioButtons.length) % radioButtons.length];
          prevBtn.focus();
          selectAtmosphereManually(prevBtn.dataset.atmosphereOption);
        }
      });
    });

    skyToggles.forEach((skyBtn) => {
      skyBtn.addEventListener("click", () => selectAtmosphereManually(nextAtmosphere(currentAtmosphere, 1)));
      skyBtn.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") {
          event.preventDefault();
          selectAtmosphereManually(nextAtmosphere(currentAtmosphere, 1));
        } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
          event.preventDefault();
          selectAtmosphereManually(nextAtmosphere(currentAtmosphere, -1));
        }
      });
    });

    function setMusicGain(value, seconds) {
      const ctx = getAudioCtx();
      if (!musicBus || !ctx) return;
      rampFromNow(musicBus.gain, musicMuted ? 0 : value, seconds, ctx.currentTime);
    }

    // Rampa desde el valor de este instante. cancelAndHoldAtTime no deja un punto en «ahora» si la rampa anterior ya
    // terminó; la nueva rampa salía de ese punto viejo y el volumen caía de golpe (1 -> 0,52 en 60 ms, Edge, 6 dic).
    function rampFromNow(param, value, seconds, now) {
      const level = param.value;
      param.cancelScheduledValues(now);
      param.setValueAtTime(level, now);
      param.linearRampToValueAtTime(value, now + seconds);
    }

    function currentTrack() {
      return MUSIC_TRACKS.find((item) => item.id === trackId) || MUSIC_TRACKS[0];
    }

    // La carátula solo se redibuja al cambiar de pista: redibujarla al pausar reiniciaba el giro a 0° (salto).
    let coverTrackId = "";
    function syncTrackCover(animate = false) {
      if (!flowerCoverSlot) return;
      if (coverTrackId === trackId && flowerCoverSlot.firstElementChild) return;
      coverTrackId = trackId;
      const index = MUSIC_TRACKS.findIndex((item) => item.id === trackId);
      const render = () => {
        flowerCoverSlot.innerHTML = currentTrack().cover(index);
        flowerCoverSlot.classList.remove("is-fading");
      };
      if (!animate) { render(); return; }
      flowerCoverSlot.classList.add("is-fading");
      window.setTimeout(render, 120);
    }

    function syncTrackUi(animateCover = false) {
      const item = currentTrack();
      if (trackNameEl) trackNameEl.textContent = item.name;
      if (playerToggle) {
        playerToggle.setAttribute("aria-pressed", String(requested && !track.paused));
        playerToggle.setAttribute("aria-label", requested && !track.paused ? `Pausar ${item.name}` : `Reproducir ${item.name}`);
      }
      if (playerNext) playerNext.setAttribute("aria-label", `Siguiente pista después de ${item.name}`);
      playerAltC?.classList.toggle("is-playing", requested && !track.paused);
      syncTrackCover(animateCover);
      syncTrackProgress();
    }

    function syncTrackProgress() {
      if (!flowerArc) return;
      const duration = Number.isFinite(track.duration) && track.duration > 0 ? track.duration : 174.2;
      const position = Math.max(0, Math.min(duration, Number(track.currentTime) || 0));
      flowerArc.style.strokeDashoffset = String((100 - (position / duration) * 100).toFixed(2));
    }

    function scheduleVoiceParam(param, value, seconds) {
      if (!param) return;
      const ctx = getAudioCtx();
      if (!ctx) return;
      rampFromNow(param, value, seconds, ctx.currentTime);
    }

    function getMadrugadaVoicePosition() {
      if (madrugadaEggForced && !madrugadaVoiceSource && madrugadaVirtualStartedAt) {
        return ((performance.now() - madrugadaVirtualStartedAt) / 1000) % madrugadaVoiceLoopDuration;
      }
      if (!madrugadaVoiceSource || !getAudioCtx()) return Number(track.currentTime) || 0;
      // Se descuenta el retraso de la salida de audio (Ignacio, 10 dic): sin él, la letra iba adelantada a lo que se oye.
      const elapsed = Math.max(0, getAudioCtx().currentTime - madrugadaVoiceStartedAt - (Number(getAudioCtx().outputLatency) || 0));
      return (madrugadaVoiceStartedOffset + elapsed) % madrugadaVoiceLoopDuration;
    }

    async function ensureMadrugadaLyricsLoaded() {
      if (window.MacaMadrugadaLyrics) return true;
      if (madrugadaLyricsLoad) return madrugadaLyricsLoad;
      madrugadaLyricsLoad = Promise.all([
        new Promise((resolve) => {
          if (document.querySelector('link[href^="letras-madrugada.css"]')) { resolve(true); return; }
          const css = document.createElement("link");
          css.rel = "stylesheet";
          css.href = "letras-madrugada.css?v=20261210k";
          css.onload = () => resolve(true);
          css.onerror = () => { css.remove(); resolve(false); };
          document.head.appendChild(css);
        }),
        new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "letras-madrugada.js?v=20261210m";
          script.onload = () => resolve(Boolean(window.MacaMadrugadaLyrics));
          script.onerror = reject;
          document.head.appendChild(script);
        })
      ]).then(([cssOk, scriptOk]) => cssOk && scriptOk).catch(() => {
        madrugadaLyricsLoad = null;
        return false;
      });
      return madrugadaLyricsLoad;
    }

    async function loadMadrugadaVoice() {
      if (madrugadaVoiceBuffer) return madrugadaVoiceBuffer;
      if (madrugadaVoiceLoad) return madrugadaVoiceLoad;
      const ctx = getAudioCtx();
      madrugadaVoiceLoad = fetch("assets/sonidos/afternoon-bloom-cantada.m4a?v=20261207")
        .then((response) => (response.ok ? response.arrayBuffer() : null))
        .then((data) => (data && ctx ? ctx.decodeAudioData(data) : null))
        .then((buffer) => {
          if (!buffer) {
            madrugadaVoiceLoad = null;
            return null;
          }
          madrugadaVoiceBuffer = buffer;
          madrugadaVoiceLoopDuration = buffer.duration || madrugadaVoiceLoopDuration;
          return buffer;
        })
        .catch(() => {
          madrugadaVoiceLoad = null;
          return null;
        });
      return madrugadaVoiceLoad;
    }

    function madrugadaEggEligible() {
      if (!HUEVO_CANTADO) return false;
      return madrugadaEggForced || (requested && !track.paused && trackId === "afternoon-bloom"
        && currentAtmosphere === "noche" && currentPhase === "madrugada");
    }

    async function beginMadrugadaEgg() {
      if (madrugadaEggActive || !madrugadaEggEligible()) return;
      const generation = ++madrugadaEggGeneration;
      madrugadaEggActive = true;
      const [buffer, lyricsReady] = await Promise.all([loadMadrugadaVoice(), ensureMadrugadaLyricsLoaded()]);
      if (generation !== madrugadaEggGeneration || !madrugadaEggEligible()) {
        if (generation === madrugadaEggGeneration) madrugadaEggActive = false;
        return;
      }
      const ctx = getAudioCtx();
      if (madrugadaEggForced && !buffer && lyricsReady) {
        madrugadaVirtualStartedAt = performance.now() - 42000;
        window.MacaMadrugadaVoice = { getPosition: getMadrugadaVoicePosition, getDuration: () => madrugadaVoiceLoopDuration };
        window.MacaMadrugadaLyrics.start(window.MacaMadrugadaVoice);
        return;
      }
      if (!buffer || !ctx || !musicBus || !instrumentBus || !lyricsReady) {
        madrugadaEggActive = false;
        return;
      }
      if (madrugadaVoiceSource) {
        try { madrugadaVoiceSource.stop(); } catch (_err) {}
        madrugadaVoiceSource.disconnect();
      }
      if (!madrugadaVoiceGain) {
        madrugadaVoiceGain = ctx.createGain();
        madrugadaVoiceGain.gain.value = 0;
        madrugadaVoiceGain.connect(musicBus);
      }
      const lead = Math.max(0.05, Number(ctx.baseLatency) || 0.05);
      const startAt = ctx.currentTime + lead;
      // Si vuelves mientras la voz aún se iba, la nueva la releva en el mismo instante y la ganancia sigue desde donde iba.
      if (madrugadaVoiceLeaving) { try { madrugadaVoiceLeaving.stop(startAt); } catch (_err) {} }
      madrugadaVoiceLeaving = null;
      const crossSeconds = madrugadaEggFound ? 2.5 : 8;
      madrugadaEggFound = true;
      const offset = ((Number(track.currentTime) || 0) + lead) % (buffer.duration || madrugadaVoiceLoopDuration);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopEnd = buffer.duration;
      source.connect(madrugadaVoiceGain);
      source.start(startAt, offset);
      madrugadaVoiceSource = source;
      madrugadaVoiceStartedAt = startAt;
      madrugadaVoiceStartedOffset = offset;
      madrugadaVoiceLoopDuration = buffer.duration || madrugadaVoiceLoopDuration;
      scheduleVoiceParam(instrumentBus.gain, 0, crossSeconds);
      scheduleVoiceParam(madrugadaVoiceGain.gain, 1, crossSeconds);
      window.clearTimeout(madrugadaVoiceSyncTimer);
      madrugadaVoiceSyncTimer = window.setTimeout(() => {
        const voicePos = getMadrugadaVoicePosition();
        const trackPos = Number(track.currentTime) || 0;
        const raw = ((trackPos - voicePos + madrugadaVoiceLoopDuration / 2) % madrugadaVoiceLoopDuration)
          - madrugadaVoiceLoopDuration / 2;
        madrugadaVoiceSyncMs = Math.round(Math.abs(raw) * 1000 * 10) / 10;
      }, crossSeconds * 1000 + 200);
      window.MacaMadrugadaVoice = { getPosition: getMadrugadaVoicePosition, getDuration: () => madrugadaVoiceLoopDuration };
      window.MacaMadrugadaLyrics.start(window.MacaMadrugadaVoice);
    }

    function stopMadrugadaEgg(reason = "exit") {
      madrugadaEggGeneration += 1;
      window.clearTimeout(madrugadaEggTimer);
      madrugadaEggTimer = 0;
      window.clearTimeout(madrugadaVoiceSyncTimer);
      if (!madrugadaEggActive) {
        if (reason !== "force") madrugadaEggForced = false;
        window.MacaMadrugadaLyrics?.stop();
        return;
      }
      const voicePos = getMadrugadaVoicePosition();
      if (reason !== "track-change" && Number.isFinite(voicePos) && trackId === "afternoon-bloom") {
        try { track.currentTime = voicePos; } catch (_err) {}
      }
      const source = madrugadaVoiceSource;
      madrugadaVoiceSource = null;
      madrugadaVoiceLeaving = source;
      scheduleVoiceParam(instrumentBus?.gain, 1, 2.5);
      scheduleVoiceParam(madrugadaVoiceGain?.gain, 0, 2.5);
      window.setTimeout(() => {
        if (madrugadaVoiceLeaving === source) madrugadaVoiceLeaving = null;
        try { source?.stop(); } catch (_err) {}
        try { source?.disconnect(); } catch (_err) {}
      }, 2550);
      madrugadaEggActive = false;
      madrugadaEggForced = false;
      madrugadaVirtualStartedAt = 0;
      window.MacaMadrugadaLyrics?.stop();
      window.MacaMadrugadaVoice = null;
    }

    function scheduleMadrugadaEgg() {
      if (!madrugadaEggEligible()) {
        stopMadrugadaEgg();
        return;
      }
      if (madrugadaEggActive || madrugadaEggTimer) return;
      if (madrugadaEggFound) { beginMadrugadaEgg(); return; }
      madrugadaEggTimer = window.setTimeout(() => {
        madrugadaEggTimer = 0;
        beginMadrugadaEgg();
      }, 6000);
    }

    function forceMadrugadaEgg() {
      madrugadaEggForced = true;
      window.clearTimeout(madrugadaEggTimer);
      madrugadaEggTimer = 0;
      beginMadrugadaEgg();
    }

    function selectTrack(id) {
      if (id === trackId || !MUSIC_TRACKS.some((t) => t.id === id)) return;
      stopMadrugadaEgg("track-change");
      trackId = id;
      try { window.localStorage.setItem(TRACK_STORAGE_KEY, id); } catch (_err) { /* sin almacenamiento */ }
      const name = currentTrack().name;
      syncTrackUi(true);
      if (!requested || track.paused) {
        announce(`Pista elegida: ${name}.`);
        return;
      }
      const swap = ++trackSwap;
      setMusicGain(0, 0.35);
      window.setTimeout(async () => {
        if (swap !== trackSwap || !requested) return;
        track.src = trackSrc(id);
        try {
          await track.play();
          if (swap !== trackSwap) return;
          if (!requested) { track.pause(); return; }
          if (!embedDucked) setMusicGain(musicVolume, RESUME_FADE_SECONDS * 2);
          syncTrackUi();
          scheduleMadrugadaEgg();
          announce(`Pista: ${name}.`);
        } catch (_err) {
          if (swap === trackSwap && requested) failMusic();
        }
      }, 380);
    }

    const stepTrack = (step) => {
      const index = MUSIC_TRACKS.findIndex((item) => item.id === trackId);
      const next = MUSIC_TRACKS[(index + step + MUSIC_TRACKS.length) % MUSIC_TRACKS.length];
      selectTrack(next.id);
    };
    playerToggle?.addEventListener("click", () => toggleMusic());
    playerPrevious?.addEventListener("click", () => stepTrack(-1));
    playerNext?.addEventListener("click", () => stepTrack(1));

    const musicRange = bindVolume("music-volume", defaultMusicVolume, (value) => {
      musicVolume = value;
      if (requested && !track.paused && !embedDucked) setMusicGain(value, 0.08);
    });
    bindVolume("effects-volume", 100, (value) => {
      bridge.setEffectsVolume(value);
      const ctx = getAudioCtx();
      const masterBus = getMasterBus();
      if (getSoundEnabled() && masterBus && ctx) {
        masterBus.gain.setTargetAtTime(value, ctx.currentTime, 0.025);
      }
    });

    function positionSettings() {
      if (panel.hidden) return;
      const gear = settings.getBoundingClientRect();
      const viewport = document.documentElement;
      const margin = 12;
      panel.style.maxWidth = viewport.clientWidth - 2 * margin + "px";
      panel.style.maxHeight = viewport.clientHeight - 2 * margin + "px";
      const onRight = gear.right + margin + panel.offsetWidth + margin <= viewport.clientWidth;
      const left = onRight ? gear.right + margin : gear.right - panel.offsetWidth;
      const top = onRight ? gear.top : gear.bottom + 8;
      panel.style.left = Math.max(margin, Math.min(left, viewport.clientWidth - panel.offsetWidth - margin)) + "px";
      panel.style.top = Math.max(margin, Math.min(top, viewport.clientHeight - panel.offsetHeight - margin)) + "px";
    }

    // Auditoría de craft (CR-03): el panel nace del engrane (escala .97 + opacidad, 180 ms con la curva de la casa) y
    // se va más rápido (120 ms). Con movimiento reducido solo cambia la opacidad. El estado vive en settingsOpen porque
    // el panel sigue visible durante la salida.
    let settingsOpen = !panel.hidden;
    let panelAnim = null;

    function animatePanel(open) {
      if (typeof panel.animate !== "function") return null;
      const gear = settings.getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      panel.style.transformOrigin = `${(gear.left + gear.width / 2 - box.left).toFixed(1)}px ${(gear.top + gear.height / 2 - box.top).toFixed(1)}px`;
      const reduce = prefersReducedMotion();
      const shut = reduce ? { opacity: 0 } : { opacity: 0, transform: "scale(.97)" };
      const shown = reduce ? { opacity: 1 } : { opacity: 1, transform: "none" };
      // Revisión adversarial C-05: si se invierte a media animación, se parte de lo que se ve, sin salto.
      let from = open ? shut : shown;
      if (panelAnim) {
        const now = getComputedStyle(panel);
        from = reduce ? { opacity: now.opacity } : { opacity: now.opacity, transform: now.transform };
      }
      panelAnim?.cancel();
      panelAnim = panel.animate([from, open ? shown : shut], {
        duration: open && !reduce ? 180 : 120,
        easing: open ? "cubic-bezier(.22, 1, .36, 1)" : "ease-out",
        fill: "both"
      });
      return panelAnim;
    }

    function openSettings(open) {
      settingsOpen = open;
      settings.setAttribute("aria-expanded", String(open));
      if (open) {
        panel.hidden = false;
        positionSettings();
        const anim = animatePanel(true);
        anim?.finished.then(() => { if (panelAnim === anim) { anim.cancel(); panelAnim = null; } }, () => {});
        panel.querySelector(".maca-preview-close")?.focus({ preventScroll: true });
        window.MacaMadrugadaLyrics?.refresh();
        return;
      }
      const anim = animatePanel(false);
      const hide = () => {
        if (settingsOpen) return;
        panel.hidden = true;
        // El panel deja de ser obstáculo para las letras también al cerrarse.
        window.MacaMadrugadaLyrics?.refresh();
      };
      if (!anim) { hide(); return; }
      anim.finished.then(() => { if (panelAnim !== anim) return; hide(); anim.cancel(); panelAnim = null; }, () => {});
    }

    function showMusicWelcome() {
      if (requested || musicWelcome) return;
      try {
        if (localStorage.getItem(musicWelcomeKey)) return;
        localStorage.setItem(musicWelcomeKey, "1");
      } catch (_error) {}

      const veil = document.createElement("div");
      veil.id = "music-welcome-veil";
      veil.className = "music-welcome-veil";

      const phrase = document.createElement("button");
      phrase.type = "button";
      phrase.className = "music-welcome-phrase";
      phrase.textContent = "Una visita con música";
      phrase.setAttribute("aria-label", "Una visita con música. Activar música");
      veil.appendChild(phrase);

      const guide = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      guide.id = "music-welcome-guide";
      guide.classList.add("music-welcome-guide");
      guide.setAttribute("aria-hidden", "true");

      const stem = document.createElementNS(guide.namespaceURI, "path");
      stem.classList.add("guide-stem");
      const head = document.createElementNS(guide.namespaceURI, "path");
      head.classList.add("guide-head");
      guide.append(stem, head);
      document.body.append(veil, guide);

      function layoutGuide(draw = false) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        guide.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
        const gearRect = settings.getBoundingClientRect();
        const phraseRect = phrase.getBoundingClientRect();
        const gearCx = gearRect.left + gearRect.width / 2;
        const gearCy = gearRect.top + gearRect.height / 2;
        veil.style.setProperty("--gear-x", gearCx.toFixed(1) + "px");
        veil.style.setProperty("--gear-y", gearCy.toFixed(1) + "px");

        const startX = Math.min(vw - 24, phraseRect.right - Math.min(28, phraseRect.width * 0.14));
        const startY = phraseRect.top - 12;
        const endX = gearCx;
        const endY = gearRect.bottom + 4;
        const cp1X = startX + (endX - startX) * 0.28;
        const cp1Y = Math.max(gearRect.bottom + 40, startY - (startY - endY) * 0.62);
        const cp2X = endX - Math.min(54, Math.max(18, (endX - startX) * 0.18));
        const cp2Y = endY + 46;

        stem.setAttribute("d", `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${cp1X.toFixed(1)} ${cp1Y.toFixed(1)}, ${cp2X.toFixed(1)} ${cp2Y.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`);
        const angle = Math.atan2(endY - cp2Y, endX - cp2X);
        const arm = 7.5;
        const spread = 0.48;
        head.setAttribute("d", `M ${(endX - arm * Math.cos(angle - spread)).toFixed(1)} ${(endY - arm * Math.sin(angle - spread)).toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)} L ${(endX - arm * Math.cos(angle + spread)).toFixed(1)} ${(endY - arm * Math.sin(angle + spread)).toFixed(1)}`);

        if (!prefersReducedMotion() && typeof stem.getTotalLength === "function") {
          const len = stem.getTotalLength();
          stem.style.strokeDasharray = `${len.toFixed(1)}`;
          if (draw) stem.style.strokeDashoffset = `${len.toFixed(1)}`;
        }
      }

      const listeners = new AbortController();
      const { signal } = listeners;
      const startY = window.scrollY;
      // El engrane se centra de nuevo si la cabecera cambia de alto al cargar la fuente.
      const layoutObserver = new ResizeObserver(() => layoutGuide());
      const header = document.querySelector(".site-header");
      if (header) layoutObserver.observe(header);
      layoutObserver.observe(phrase);
      let timer = 0;

      function dismiss(restoreFocus = false) {
        if (!musicWelcome) return;
        musicWelcome = null;
        listeners.abort();
        layoutObserver.disconnect();
        window.clearTimeout(timer);
        phrase.tabIndex = -1;
        for (const node of [veil, guide]) {
          node.classList.remove("is-visible");
          node.classList.add("is-leaving");
        }
        if (restoreFocus === true) settings.focus({ preventScroll: true });
        window.setTimeout(() => { veil.remove(); guide.remove(); }, 390);
      }

      musicWelcome = { dismiss };
      layoutGuide(true);
      window.requestAnimationFrame(() => {
        if (!musicWelcome) return;
        veil.classList.add("is-visible");
        guide.classList.add("is-visible");
        if (!prefersReducedMotion()) stem.style.strokeDashoffset = "0";
        timer = window.setTimeout(() => dismiss(document.activeElement === phrase), 1600);
      });

      phrase.addEventListener("click", (event) => {
        if (!event.isTrusted) return;
        dismiss(true);
        if (!requested) toggleMusic(event);
      }, { signal });
      window.addEventListener("pointerdown", (event) => {
        if (!settings.contains(event.target) && !phrase.contains(event.target)) dismiss();
      }, { capture: true, passive: true, signal });
      window.addEventListener("scroll", () => {
        if (Math.abs(window.scrollY - startY) > 4) dismiss();
      }, { passive: true, signal });
      window.addEventListener("keydown", (event) => {
        if (event.key === "Escape") dismiss(document.activeElement === phrase);
      }, { signal });
      window.addEventListener("resize", () => layoutGuide(), { passive: true, signal });
    }

    function stopMusicInviteRing() {
      window.clearTimeout(inviteRingTimer);
      if (inviteRing) inviteRing.hidden = true;
    }

    function offerMusicAfterIntro() {
      if (requested || hasOpenedSettingsThisVisit || hasActivatedMusicThisVisit) return;
      showMusicWelcome();
      if (inviteRing) {
        inviteRing.hidden = false;
        inviteRingTimer = window.setTimeout(stopMusicInviteRing, 2800);
      }
    }

    window.MacaListo.then(() => {
      const root = document.documentElement;
      if (!root.hasAttribute("data-intro")) {
        offerMusicAfterIntro();
        return;
      }
      const observer = new MutationObserver(() => {
        if (root.hasAttribute("data-intro")) return;
        observer.disconnect();
        offerMusicAfterIntro();
      });
      observer.observe(root, { attributeFilter: ["data-intro"] });
    });
    settings.setAttribute("aria-description", "Al abrir por primera vez empieza la música.");
    settings.addEventListener("click", (event) => {
      // Un toque guardado mientras llegaban los estilos se repite por código: cuenta si la persona ya tocó la página.
      if ((event.isTrusted || navigator.userActivation?.hasBeenActive) && !hasOpenedSettingsThisVisit) {
        hasOpenedSettingsThisVisit = true;
        settings.removeAttribute("aria-description");
        if (!requested) toggleMusic(event);
      }
      openSettings(!settingsOpen);
    });
    window.addEventListener("resize", positionSettings);
    window.addEventListener("scroll", positionSettings, { passive: true });
    document.addEventListener("click", (event) => {
      if (settingsOpen && !panel.contains(event.target) && !settings.contains(event.target)) openSettings(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && settingsOpen) {
        openSettings(false);
        settings.focus({ preventScroll: true });
      }
    });

    function syncMusicToggle() {
      toggle.setAttribute("aria-pressed", String(!musicMuted));
      toggle.setAttribute("aria-label", musicMuted ? "Activar sonido de la música" : "Silenciar música");
      if (offMark) offMark.style.display = musicMuted ? "" : "none";
    }

    function failMusic() {
      stopMadrugadaEgg("pause");
      requested = false;
      syncMusicToggle();
      cleanupTransitionFX(true);
      stopTransitionSound(true);
      syncMotionAttr();
      track.pause();
      if (track.hasAttribute("src")) {
        track.removeAttribute("src");
        track.load();
      }
      announce("La música no pudo iniciarse. Puedes volver a intentarlo.");
    }

    track.addEventListener("error", () => {
      if (requested) failMusic();
    });
    track.addEventListener("play", () => { syncTrackUi(); scheduleMadrugadaEgg(); });
    track.addEventListener("pause", () => { syncTrackUi(); stopMadrugadaEgg("pause"); });
    track.addEventListener("timeupdate", syncTrackProgress);
    track.addEventListener("loadedmetadata", syncTrackProgress);

    async function toggleMusic(event = null) {
      if (event && !event.isTrusted && !navigator.userActivation?.hasBeenActive) return;
      const id = ++requestId;
      window.clearTimeout(pauseTimer);
      releaseEmbedDuck(false);
      trackSwap++;
      requested = !requested;
      if (requested) {
        musicWelcome?.dismiss();
        stopMusicInviteRing();
      }
      syncMusicToggle();

      if (!requested) {
        stopMadrugadaEgg("pause");
        setMusicGain(0, 0.14);
        cleanupTransitionFX(false);
        stopTransitionSound(false);
        syncMotionAttr();
        pauseTimer = window.setTimeout(() => track.pause(), 150);
        announce("Música apagada.");
        return;
      }

      try {
        if (!createAudioGraph()) throw new Error("Audio no disponible");
        const ctx = getAudioCtx();
        if (!musicBus) {
          const source = ctx.createMediaElementSource(track);
          instrumentBus = ctx.createGain();
          instrumentBus.gain.value = 1;
          musicBus = ctx.createGain();
          musicBus.gain.value = 0;
          source.connect(instrumentBus);
          instrumentBus.connect(musicBus);
          musicBus.connect(ctx.destination);
        }
        if (track.getAttribute("src") !== trackSrc(trackId)) track.src = trackSrc(trackId);
        await Promise.all([ctx.resume(), track.play()]);
        if (id !== requestId || !requested) return;

        const isFirst = !hasActivatedMusicThisVisit;
        hasActivatedMusicThisVisit = true;

        setMusicGain(musicVolume, isFirst ? FIRST_FADE_SECONDS : RESUME_FADE_SECONDS);
        announce("Música activada.");

        // Ignacio (9 dic): la primera música ya no cambia la luz; la página abrió en la luz de la hora.
        syncTrackUi();
        scheduleMadrugadaEgg();
        syncMotionAttr();
      } catch (_err) {
        if (id === requestId && requested) failMusic();
      }
    }

    toggle.addEventListener("click", () => {
      musicMuted = !musicMuted;
      setMusicGain(requested && !embedDucked ? musicVolume : 0, .08);
      syncMusicToggle();
    });
    syncTrackUi();

    /* Redes (#142): al entrar a un Reel o a una publicación incrustada, la música baja a cero para no
       encimarse con el audio del video. El iframe es de otro origen y no avisa cuando reproduce; al tocarlo,
       la ventana pierde el foco y el iframe queda como elemento activo, y esa es la señal. La música vuelve
       cuando la tarjeta sale de la pantalla o la persona cambia de página, no al volver a tocar la página,
       porque el video puede seguir sonando. */
    function embedFrameInFocus() {
      const el = document.activeElement;
      return el && el.tagName === "IFRAME" && el.closest(".ig-embed-card") ? el : null;
    }

    function releaseEmbedDuck(restore) {
      if (!embedDucked) return;
      embedDucked = null;
      if (embedWatch) { embedWatch.disconnect(); embedWatch = null; }
      if (restore && requested && !track.paused) setMusicGain(musicVolume, RESUME_FADE_SECONDS);
    }

    function duckForEmbed(frame) {
      if (!requested || track.paused || embedDucked === frame) return;
      const wasDucked = Boolean(embedDucked);
      if (embedWatch) embedWatch.disconnect();
      embedDucked = frame;
      if (!wasDucked) {
        setMusicGain(0, 0.4);
        announce("Música en pausa mientras ves la publicación.");
      }
      if (!("IntersectionObserver" in window)) return;
      embedWatch = new IntersectionObserver((entries) => {
        if (entries.every((entry) => entry.isIntersecting)) return;
        const other = embedFrameInFocus();
        if (other && other !== embedDucked) duckForEmbed(other);
        else releaseEmbedDuck(true);
      });
      embedWatch.observe(frame.closest(".ig-embed-card"));
    }

    window.addEventListener("blur", () => {
      window.setTimeout(() => {
        const frame = embedFrameInFocus();
        if (frame) duckForEmbed(frame);
      }, 0);
    });

    macaRuntime.on("body:attr", ({ changed }) => {
      if (changed.has("data-active-view") && embedDucked && document.body.dataset.activeView !== "redes") {
        releaseEmbedDuck(true);
      }
    });

    window.MacaAtmosphere = {
      __macaResolveSolar(date) {
        return resolveTargetForTime(null, date);
      },
      resolveTargetForTime(rawTime) {
        return resolveTargetForTime(rawTime);
      },
      setFase,
      getState() {
        const resolved = resolveTargetForTime(hourOverride);
        return {
          atmosphere: currentAtmosphere,
          phase: currentPhase,
          shown: shownAtmosphere,
          lastTrip,
          manualAtmosphere,
          skyToggleState: headerSkyToggle ? headerSkyToggle.dataset.state : null,
          scrollState,
          autoMusicTarget: resolved.target,
          localTime: resolved,
          requested,
          paused: track.paused,
          hasSrc: track.hasAttribute("src"),
          trackId,
          hasActivatedMusicThisVisit,
          afternoonMotion: document.body.dataset.afternoonMotion || "off",
          welcomeVisible: Boolean(musicWelcome),
          activeTransition,
          transitionFxCount: document.querySelectorAll(".atmo-transition-fx").length,
          lastTransitionSound,
          activeSoundNodeCount: activeSoundNodes.length,
          ringVisible: Boolean(inviteRing && !inviteRing.hidden),
          musicGain: musicBus ? musicBus.gain.value : null,
          madrugadaEggActive,
          madrugadaVoiceSyncMs,
          madrugadaVoiceGain: madrugadaVoiceGain ? madrugadaVoiceGain.gain.value : null,
          instrumentGain: instrumentBus ? instrumentBus.gain.value : null,
          madrugadaVoiceLoaded: Boolean(madrugadaVoiceBuffer)
        };
      },
      __macaForceMadrugadaEgg: forceMadrugadaEgg
    };
  }

  initLuzDeTarde();
})();
