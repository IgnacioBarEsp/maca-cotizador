(() => {
  "use strict";

  const WELCOME_STORAGE_KEY = "maca_landing_music_welcome_v1";
  const FIRST_FADE_SECONDS = 3.2;
  const MANUAL_ATMO_MS = 1800;
  const MANUAL_FX_MS = 2100;
  const RESUME_FADE_SECONDS = 0.35;
  const WELCOME_DURATION_MS = 1500;
  const ATMOSPHERES = ["dia", "atardecer", "noche"];
  const ATMOSPHERE_STORAGE_KEY = "maca_landing_atmosphere_v1";
  const PHASE_STORAGE_KEY = "maca_landing_phase_v1";
  const NIGHT_START_MINUTES = 19 * 60 + 30;
  const NIGHT_END_MINUTES = 6 * 60;

  const params = new URLSearchParams(window.location.search);
  const visitOverride = params.get("visita");
  const envOverride = params.get("ambiente") || params.get("modo");
  const hourOverride = params.get("hora");
  let documentWelcomeShown = false;

  function resolveTargetForTime(rawTime, nowDate = new Date()) {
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
    } catch (_err) {}
  }

  function readWelcomeSeen() {
    if (visitOverride === "nueva") return false;
    if (visitOverride === "recarga") return true;
    try {
      return window.localStorage.getItem(WELCOME_STORAGE_KEY) === "1";
    } catch (_err) {
      return documentWelcomeShown;
    }
  }

  function markWelcomeSeen() {
    documentWelcomeShown = true;
    if (visitOverride === "nueva") return;
    try {
      window.localStorage.setItem(WELCOME_STORAGE_KEY, "1");
    } catch (_err) {
      // Degrada a una vez por documento.
    }
  }

  function createBotanicalBranch(side) {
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
    const heading = document.getElementById("audio-settings-title");
    const track = document.getElementById("music-track");
    const ring = document.getElementById("music-invite-ring");
    if (!bridge || !toggle || !settings || !panel || !heading || !track || !ring) return;

    const { createAudioGraph, getAudioCtx, getMasterBus, getSoundEnabled, soundStatusEl, bindVolume, prefersReducedMotion } = bridge;

    const backLayer = createAtmosphereLayers();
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

    const radioButtons = Array.from(atmoRow.querySelectorAll("[data-atmosphere-option]"));
    const skyToggles = [headerSkyToggle, panelSkyToggle].filter(Boolean);

    let musicBus = null;
    let musicVolume = 0.22;
    let requested = false;
    let hasActivatedMusicThisVisit = false;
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
    let welcomeSeenThisSession = readWelcomeSeen();
    let activeWelcome = null;
    let durationResetTimer = 0;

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
      dialogEl.addEventListener("click", (event) => {
        if (event.target === dialogEl) requestSmoothDialogClose(event);
      }, true);
      dialogEl.addEventListener("cancel", requestSmoothDialogClose, true);
    }

    /* ---------- Animación suave al hacer scroll para ramas y cielo estrellado ---------- */
    function stepScrollMotion() {
      scrollRaf = 0;
      if (prefersReducedMotion()) return;
      curBranchY += (targetBranchY - curBranchY) * 0.14;
      curSway += (targetSway - curSway) * 0.14;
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
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      targetBranchY = shownAtmosphere === "atardecer" ? (progress - 0.5) * 52 : 0;
      targetSway = shownAtmosphere === "atardecer" ? Math.sin(progress * Math.PI * 2.5) * 2.4 : 0;
      targetStarsY = shownAtmosphere === "noche" ? (progress - 0.5) * 40 : 0;
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(stepScrollMotion);
      }
    }

    window.addEventListener("scroll", updateScrollTargets, { passive: true });
    window.addEventListener("resize", updateScrollTargets, { passive: true });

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
      const currentName = atmosphereDisplayName(currentAtmosphere);
      const nextName = atmosphereDisplayName(nextAtmosphere(currentAtmosphere, 1));
      const label = `Luz actual: ${currentName}. Cambiar a ${nextName}`;
      skyToggles.forEach((skyBtn) => {
        skyBtn.dataset.state = currentAtmosphere;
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

    function createNoiseBuffer(ctx, durationSec) {
      const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        prev = prev * 0.68 + white * 0.32;
        data[i] = prev;
      }
      return buffer;
    }

    function scheduleNoiseBreeze(ctx, dest, startTime, dur, startFreq, endFreq, peakGain, q = 1.1) {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, dur + 0.05);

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
      src.start(startTime);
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
    const THEME_COLORS = { dia: "#7998B5", atardecer: "#7998B5", noche: "#13212E" };
    function syncThemeColor() {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", THEME_COLORS[shownAtmosphere] || THEME_COLORS.dia);
    }

    function applyAtmosphereAttr(next, durationMs, phase = "") {
      window.clearTimeout(durationResetTimer);
      const previous = currentAtmosphere;
      const previousPhase = currentPhase;
      currentAtmosphere = ATMOSPHERES.includes(next) ? next : "dia";
      currentPhase = phase === "madrugada" && currentAtmosphere === "noche" ? "madrugada" : "";
      const effectiveMs = prefersReducedMotion() ? 160 : durationMs;
      // La elección se ve de inmediato en los radios y la píldora; la luz de la página la pone aplicar().
      syncRadios();
      const aplicar = (luz = currentAtmosphere, ms = effectiveMs) => {
        window.clearTimeout(durationResetTimer);
        shownAtmosphere = ATMOSPHERES.includes(luz) ? luz : "dia";
        document.body.style.setProperty("--atmo-ms", ms + "ms");
        document.body.dataset.atmosphere = shownAtmosphere;
        syncThemeColor();
        syncMotionAttr();
        updateScrollTargets();
        if (ms > 600) {
          durationResetTimer = window.setTimeout(() => {
            document.body.style.setProperty("--atmo-ms", "420ms");
          }, ms + 80);
        }
      };
      const cielo = window.MacaCielo;
      const changed = previous !== currentAtmosphere || previousPhase !== currentPhase;
      if (changed) lastTrip = `${previous}${previousPhase ? "-" + previousPhase : ""}-to-${currentAtmosphere}${currentPhase ? "-" + currentPhase : ""}`;
      if (changed && effectiveMs > 600 && cielo && typeof cielo.viajar === "function" && !prefersReducedMotion()) {
        // #195: el cielo viaja y aplica la luz en cada límite; también pone y quita html[data-fase].
        cielo.viajar({ hacia: currentAtmosphere, fase: currentPhase }, aplicar);
        return;
      }
      aplicar(currentAtmosphere, effectiveMs);
      if (currentPhase) document.documentElement.dataset.fase = currentPhase;
      else delete document.documentElement.dataset.fase;
      if (cielo && typeof cielo.iniciar === "function") cielo.iniciar({ luz: currentAtmosphere, fase: currentPhase });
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
    const initialEnv = ATMOSPHERES.includes(envOverride) ? envOverride : (ATMOSPHERES.includes(storedEnv) ? storedEnv : "dia");
    const storedPhase = (() => { try { return window.localStorage.getItem(PHASE_STORAGE_KEY) || ""; } catch (_err) { return ""; } })();
    applyAtmosphereAttr(initialEnv, 0, initialEnv === "noche" ? storedPhase : "");
    if (ATMOSPHERES.includes(envOverride) || ATMOSPHERES.includes(storedEnv)) manualAtmosphere = initialEnv;

    function selectAtmosphereManually(chosen) {
      if (!ATMOSPHERES.includes(chosen) || chosen === currentAtmosphere) return;
      const prev = currentAtmosphere;
      manualAtmosphere = chosen;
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
      saveAtmospherePreference(currentAtmosphere, phase);
      applyAtmosphereAttr(currentAtmosphere, MANUAL_ATMO_MS, phase);
    }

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
      const now = ctx.currentTime;
      const gain = musicBus.gain;
      if (typeof gain.cancelAndHoldAtTime === "function") {
        gain.cancelAndHoldAtTime(now);
      } else {
        const level = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(level, now);
      }
      gain.linearRampToValueAtTime(value, now + seconds);
    }

    const musicRange = bindVolume("music-volume", 22, (value) => {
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

    function openSettings(open) {
      panel.hidden = !open;
      settings.setAttribute("aria-expanded", String(open));
      if (open) {
        positionSettings();
        musicRange.focus({ preventScroll: true });
      }
    }

    settings.addEventListener("click", () => openSettings(panel.hidden));
    window.addEventListener("resize", positionSettings);
    window.addEventListener("scroll", positionSettings, { passive: true });
    document.addEventListener("click", (event) => {
      if (!panel.hidden && !panel.contains(event.target) && !settings.contains(event.target)) openSettings(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) {
        openSettings(false);
        settings.focus({ preventScroll: true });
      }
    });

    /* ---------- Invitación tras entrada ---------- */
    let ringTimer = 0;
    let ringAnim = null;

    function stopRing() {
      window.clearTimeout(ringTimer);
      ringAnim?.cancel();
      ringAnim = null;
      ring.hidden = true;
    }

    function triggerInviteRing(durationMs = 2150) {
      stopRing();
      ring.hidden = false;
      if (!prefersReducedMotion() && typeof ring.animate === "function") {
        ringAnim = ring.animate([
          { opacity: 0, transform: "scale(.96)" },
          { opacity: 1, transform: "scale(1.12)", offset: 0.42 },
          { opacity: 0.18, transform: "scale(1.04)" }
        ], { duration: 1050, iterations: 2, easing: "ease-in-out" });
      }
      ringTimer = window.setTimeout(stopRing, durationMs);
    }

    function showFirstVisitInvite() {
      markWelcomeSeen();
      welcomeSeenThisSession = true;

      const veil = document.createElement("div");
      veil.id = "music-welcome-veil";
      veil.className = "music-welcome-veil";
      veil.setAttribute("aria-hidden", "true");

      const phrase = document.createElement("p");
      phrase.className = "music-welcome-phrase";
      phrase.textContent = "Una visita con música";
      veil.appendChild(phrase);

      const guide = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      guide.id = "music-welcome-guide";
      guide.classList.add("music-welcome-guide");
      guide.setAttribute("aria-hidden", "true");

      const stem = document.createElementNS("http://www.w3.org/2000/svg", "path");
      stem.classList.add("guide-stem");
      const head = document.createElementNS("http://www.w3.org/2000/svg", "path");
      head.classList.add("guide-head");
      guide.append(stem, head);

      document.body.append(veil, guide);

      function layoutGuide() {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        guide.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
        const noteRect = toggle.getBoundingClientRect();
        const phraseRect = phrase.getBoundingClientRect();
        const noteCx = noteRect.left + noteRect.width / 2;
        const noteCy = noteRect.top + noteRect.height / 2;
        veil.style.setProperty("--note-x", noteCx.toFixed(1) + "px");
        veil.style.setProperty("--note-y", noteCy.toFixed(1) + "px");

        const startX = Math.min(vw - 24, phraseRect.right - Math.min(28, phraseRect.width * 0.14));
        const startY = phraseRect.top - 12;
        const endX = noteCx - 16;
        const endY = noteRect.bottom + 4;
        const cp1X = startX + (endX - startX) * 0.28;
        const cp1Y = Math.max(noteRect.bottom + 40, startY - (startY - endY) * 0.62);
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
          stem.style.strokeDashoffset = `${len.toFixed(1)}`;
        }
      }

      layoutGuide();
      window.requestAnimationFrame(() => {
        veil.classList.add("is-visible");
        guide.classList.add("is-visible");
        if (!prefersReducedMotion()) stem.style.strokeDashoffset = "0";
      });

      let closed = false;
      let autoCloseTimer = 0;
      let ringDelayTimer = 0;

      ringDelayTimer = window.setTimeout(() => {
        if (!closed) triggerInviteRing(1800);
      }, prefersReducedMotion() ? 60 : 400);

      function dismiss(fast = false) {
        if (closed) return;
        closed = true;
        window.clearTimeout(autoCloseTimer);
        window.clearTimeout(ringDelayTimer);
        window.removeEventListener("pointerdown", onInterrupt, true);
        window.removeEventListener("touchstart", onInterrupt, true);
        window.removeEventListener("wheel", onInterrupt, true);
        window.removeEventListener("keydown", onKeyInterrupt, true);
        window.removeEventListener("scroll", onScrollInterrupt, true);
        window.removeEventListener("resize", layoutGuide);

        const fadeMs = prefersReducedMotion() ? 150 : (fast ? 160 : 360);
        veil.style.setProperty("--welcome-out-ms", fadeMs + "ms");
        guide.style.setProperty("--welcome-out-ms", fadeMs + "ms");
        veil.classList.remove("is-visible");
        guide.classList.remove("is-visible");
        veil.classList.add("is-leaving");
        guide.classList.add("is-leaving");
        if (fast) stopRing();
        window.setTimeout(() => {
          veil.remove();
          guide.remove();
          if (activeWelcome?.veil === veil) activeWelcome = null;
        }, fadeMs + 30);
      }

      function onInterrupt() { dismiss(true); }
      function onKeyInterrupt() { dismiss(true); }
      function onScrollInterrupt() { if (window.scrollY > 4) dismiss(true); }

      window.addEventListener("pointerdown", onInterrupt, { capture: true, passive: true });
      window.addEventListener("touchstart", onInterrupt, { capture: true, passive: true });
      window.addEventListener("wheel", onInterrupt, { capture: true, passive: true });
      window.addEventListener("keydown", onKeyInterrupt, { capture: true });
      window.addEventListener("scroll", onScrollInterrupt, { capture: true, passive: true });
      window.addEventListener("resize", layoutGuide);

      autoCloseTimer = window.setTimeout(() => dismiss(false), WELCOME_DURATION_MS);
      activeWelcome = { veil, guide, dismiss };
    }

    function prepareInvite() {
      const root = document.documentElement;
      const observer = new MutationObserver(() => {
        if (!root.hasAttribute("data-intro")) startInvite();
      });
      let delayTimer = 0;

      function startInvite() {
        observer.disconnect();
        delayTimer = window.setTimeout(() => {
          if (requested) return;
          if (!welcomeSeenThisSession) showFirstVisitInvite();
          else triggerInviteRing(2150);
        }, 130);
      }

      if (root.hasAttribute("data-intro")) observer.observe(root, { attributeFilter: ["data-intro"] });
      else startInvite();

      return () => {
        observer.disconnect();
        window.clearTimeout(delayTimer);
        stopRing();
        if (activeWelcome) activeWelcome.dismiss(true);
      };
    }

    const stopInvite = prepareInvite();

    function syncMusicToggle() {
      toggle.setAttribute("aria-pressed", String(requested));
      if (offMark) offMark.style.display = requested ? "none" : "";
    }

    function failMusic() {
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

    toggle.addEventListener("click", async (event) => {
      if (!event.isTrusted && !navigator.userActivation?.hasBeenActive) return;
      stopInvite();
      const id = ++requestId;
      window.clearTimeout(pauseTimer);
      releaseEmbedDuck(false);
      requested = !requested;
      syncMusicToggle();

      if (!requested) {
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
          musicBus = ctx.createGain();
          musicBus.gain.value = 0;
          source.connect(musicBus);
          musicBus.connect(ctx.destination);
        }
        if (!track.hasAttribute("src")) track.src = "assets/sonidos/the-quiet-bloom.m4a";
        await Promise.all([ctx.resume(), track.play()]);
        if (id !== requestId || !requested) return;

        const isFirst = !hasActivatedMusicThisVisit;
        hasActivatedMusicThisVisit = true;

        setMusicGain(musicVolume, isFirst ? FIRST_FADE_SECONDS : RESUME_FADE_SECONDS);
        announce("Música activada.");

        if (isFirst && manualAtmosphere === null) {
          const resolved = resolveTargetForTime(hourOverride);
          const targetAtmo = resolved.target;
          if (currentAtmosphere !== targetAtmo || currentPhase !== resolved.phase) {
            const prev = currentAtmosphere;
            setAtmosphere(targetAtmo, FIRST_FADE_SECONDS * 1000, resolved.phase);
            if (prev !== targetAtmo) {
              if (!window.MacaCielo) runAtmosphereTransition(prev, targetAtmo, FIRST_FADE_SECONDS * 1000);
              playAtmosphereTransitionSound(prev, targetAtmo);
            }
          }
        }
        syncMotionAttr();
      } catch (_err) {
        if (id === requestId && requested) failMusic();
      }
    });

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

    new MutationObserver(() => {
      if (embedDucked && document.body.dataset.activeView !== "redes") releaseEmbedDuck(true);
    }).observe(document.body, { attributes: true, attributeFilter: ["data-active-view"] });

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
          hasActivatedMusicThisVisit,
          afternoonMotion: document.body.dataset.afternoonMotion || "off",
          welcomeVisible: Boolean(document.getElementById("music-welcome-veil")),
          activeTransition,
          transitionFxCount: document.querySelectorAll(".atmo-transition-fx").length,
          lastTransitionSound,
          activeSoundNodeCount: activeSoundNodes.length,
          ringVisible: !ring.hidden,
          musicGain: musicBus ? musicBus.gain.value : null
        };
      }
    };
  }

  initLuzDeTarde();
})();
