/*
 * MACA D'tallitos florales — Fase 4 (JavaScript vanilla, sin frameworks)
 * - Aparición rápida progresiva (rootMargin +220px, <=360ms, sin ocultar si falla JS)
 * - Historia de fondo por sección + parallax 2 capas en hero + pétalos con velocidad de scroll
 * - Filtros con animación FLIP (View Transitions API + respaldo FLIP manual)
 * - Inclinación 3D sutil (máx. 6°) + brillo dorado en puntero fino
 * - Vitrina «Gíralo en 3D» con carga perezosa desde modelos3d.json y vaivén ±40°
 * - Sonidos orgánicos de florería (petalo-1..4, roce, papel, liston, gota, hojas)
 * - Pétalo volador al tocar WhatsApp (Web Animations API)
 */

(() => {
  "use strict";

  // Número real de WhatsApp de MACA D'tallitos florales (351 203 5945)
  const WHATSAPP_NUMBER = "523512035945";
  const SOUND_STORAGE_KEY = "maca_landing_sound_v1";
  const MODEL_VIEWER_CDN = "https://cdn.jsdelivr.net/npm/@google/model-viewer@4.0.0/dist/model-viewer.min.js";
  const DRACO_DECODER_CDN = "https://cdn.jsdelivr.net/npm/three@0.174.0/examples/jsm/libs/draco/gltf/";
  const TRANSPARENT_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

  const SOUND_KIT_BASE = "assets/sonidos/kit/";

  const KIT_MOMENTS = {
    roce: {
      gain: 0.20,
      cooldownMs: 75,
      files: ["roce-sx1.m4a", "roce-sx2.m4a", "roce-sx3.m4a"]
    },
    "roce-amplio": {
      gain: 0.24,
      cooldownMs: 110,
      files: ["roce-sx4.m4a", "roce-sx5.m4a", "roce-sx6.m4a", "roce-sx7.m4a", "roce-sx8.m4a"]
    },
    caja: {
      gain: 0.25,
      cooldownMs: 260,
      duck: true,
      files: ["petalos-sx5.m4a"]
    },
    liston: {
      gain: 0.23,
      cooldownMs: 180,
      duck: true,
      files: ["liston-sx2.m4a"]
    },
    lapiz: {
      gain: 0.16,
      cooldownMs: 95,
      files: ["lapiz-sx2.m4a"]
    },
    brisa: {
      gain: 0.20,
      minGain: 0.15,
      maxGain: 0.25,
      files: ["brisa-sx1.m4a"]
    },
    "viaje-tarjeta": {
      gain: 0.20,
      cooldownMs: 75,
      files: ["viaje-tarjeta.m4a", "viaje-papel-1.m4a", "viaje-papel-2.m4a"]
    },
    "viaje-cierre": {
      gain: 0.23,
      cooldownMs: 180,
      files: ["viaje-cierre.m4a"]
    },
    "entrega-mapa": {
      gain: 0.22,
      cooldownMs: 220,
      files: ["entrega-mapa.m4a"]
    },
    "entrega-turnos": {
      gain: 0.20,
      cooldownMs: 75,
      files: ["entrega-turnos.m4a"]
    },
    "entrega-pago": {
      gain: 0.20,
      cooldownMs: 180,
      files: ["entrega-pago.m4a"]
    },
    "politicas-folio": {
      gain: 0.20,
      cooldownMs: 75,
      files: ["politicas-folio.m4a", "politicas-folio-2.m4a"]
    },
    firma: {
      gain: 0.24,
      cooldownMs: 600,
      files: ["firma-kalimba.m4a", "firma-kalimba-2.m4a", "firma-cajita.m4a", "firma-cajita-2.m4a"]
    },
    // Soft fabric petals chosen by Ignacio in round 3 (#131); no melodic chime anymore.
    petalo: {
      gain: 0.20,
      cooldownMs: 80,
      files: ["petalos-suave1.m4a", "petalos-suave2.m4a", "petalos-suave3.m4a"]
    },
    // Golden 2D -> 3D scan: a soft shimmer chosen in round 4 (#131), trimmed to 0.78 s.
    escaneo: {
      gain: 0.22,
      cooldownMs: 900,
      files: ["escaneo-destello.m4a"]
    },
    // The sublanding curtain keeps its own melodic transitions; the page-turn sound stays for bouquets and review polaroids.
    transicion: {
      gain: 0.18,
      cooldownMs: 400,
      base: "assets/sonidos/",
      files: ["transicion-1.wav", "transicion-2.wav", "transicion-3.wav", "transicion-4.m4a", "transicion-5.m4a"]
    }
  };

  const SOUND_ALIASES = {
    papel: "roce",
    paso: "roce",
    dorado: "roce",
    pluma: "lapiz",
    gota: "roce"
  };

  const MOOD_PETALS = {
    cream: ["#EFE5D8", "#F3D27A", "#7A8B6F"],
    rosa: ["#E8C8C4", "#EFE5D8", "#F3D27A"],
    lila: ["#D7CFE2", "#EFE5D8", "#7998B5"],
    sol: ["#F3D27A", "#EFE5D8", "#C9A227"],
    cielo: ["#C5D7E6", "#EFE5D8", "#7998B5"],
    salvia: ["#C8D5BF", "#EFE5D8", "#7A8B6F"]
  };

  // Descripciones pulidas en tono cálido de florería (sin inventar flores ni precios)
  const POLISHED_COPY = {
    lyla: {
      descripcion: "Ramo redondo en tonos lila y morado con rosas, malibu, leticia y estatis.",
      estilo: "Ramo redondo",
      mood: "lila"
    },
    alexia: {
      descripcion: "Ramo redondo con girasoles luminosos, leticia y estatis en papel de picos sencillos.",
      estilo: "Ramo redondo",
      mood: "sol"
    },
    yudith: {
      descripcion: "Bouquet abierto con rosas hermosas, gerberas rosa pastel, claveles, roxana, perritos, clavelina y encaje.",
      estilo: "Bouquet abierto",
      mood: "rosa"
    },
    favorito: {
      descripcion: "Ramo redondo con rosas hermosas, rosas rojas, leticia en rosa y morado y chabela, envuelto con dobleces rectangulares.",
      estilo: "Ramo redondo",
      mood: "rosa"
    },
    dany: {
      descripcion: "Ramo redondo con rosas blancas, gerberas en rosa pastel o blanco, claveles, malibu y manzanilla.",
      estilo: "Ramo redondo",
      mood: "salvia"
    },
    joyce: {
      descripcion: "Bouquet abierto con rosas hermosas, gerberas rosa pastel, claveles y clavelina.",
      estilo: "Bouquet abierto",
      mood: "rosa"
    },
    carla: {
      descripcion: "Ramo redondo con dobleces rectangulares, gerberas blancas y rosas, chabela, anat, clavelina y claveles.",
      estilo: "Ramo redondo",
      mood: "cream"
    },
    "roses-y-lilys": {
      descripcion: "Ramo redondo con rosas blancas, hermosas y rositas, lilis rosas y follaje dólar.",
      estilo: "Ramo redondo",
      mood: "rosa"
    },
    "docena-de-rosas": {
      descripcion: "Bouquet abierto clásico con una docena de rosas en el color que elijas y follaje dólar.",
      estilo: "Bouquet abierto",
      mood: "salvia"
    },
    scarlett: {
      descripcion: "Bouquet abierto doble con rosas rojas y gerberas naranjas llenas de color.",
      estilo: "Bouquet abierto",
      mood: "sol"
    },
    zugey: {
      descripcion: "Bouquet abierto doble con rosas rojas, claveles rosas y gypsophilia.",
      estilo: "Bouquet abierto",
      mood: "rosa"
    },
    alessandro: {
      descripcion: "Ramo redondo de picos con margaritas en tonos rojo y guinda y gerberas rojas.",
      estilo: "Ramo redondo",
      mood: "rosa"
    },
    evy: {
      descripcion: "Bouquet abierto doble con gerberas pomposas, lisianthus blanco, rosas en tonos suaves, miller, delphinium azul y perrito blanco.",
      estilo: "Bouquet abierto",
      mood: "cielo"
    },
    berenice: {
      descripcion: "Bouquet abierto doble con rosas moradas, rosas blancas y follaje dólar.",
      estilo: "Bouquet abierto",
      mood: "lila"
    },
    aurora: {
      descripcion: "Ramo redondo de picos con rosas hermosas, rosas blancas, alhelí y claveles.",
      estilo: "Ramo redondo",
      mood: "cream"
    },
    maite: {
      descripcion: "Ramo redondo con dobleces rectangulares, rosas hermosas, anat, leticia y estatis.",
      estilo: "Ramo redondo",
      mood: "lila"
    },
    frida: {
      descripcion: "Ramo redondo con dobleces rectangulares, rosas hermosas, gerberas rosa pastel y orquídea.",
      estilo: "Ramo redondo",
      mood: "rosa"
    },
    "gerberas-pastel": {
      descripcion: "Ramo redondo de picos con claveles en rosa pastel y blanco junto a gerberas blancas.",
      estilo: "Ramo redondo",
      mood: "cream"
    },
    "gerberas-redondo": {
      descripcion: "Ramo redondo de picos con gerberas en tonos rosas surtidos, anat, chabela, vikingos y manojos de clavo.",
      estilo: "Ramo redondo",
      mood: "rosa"
    },
    "gerbera-corazn": {
      descripcion: "Ramo armado sobre base con gerberas rosas y blancas en acabado de picos.",
      estilo: "Ramo con base",
      mood: "rosa"
    },
    "noche-estrellada": {
      descripcion: "Ramo redondo estilo bouquet con girasoles, vikingo, margaritas blancas y conchita.",
      estilo: "Ramo redondo",
      mood: "sol"
    },
    mary: {
      descripcion: "Ramo redondo de picos con rosas, chabela y gerberas.",
      estilo: "Ramo redondo",
      mood: "cream"
    }
  };

  // Respaldo embebido por si se abre index.html directamente desde file:// sin servidor local
  const FALLBACK_RAMOS = [
    { id: "lyla", nombre: "Lyla", fotoNormalizada: "assets/ramos-norm/lyla.webp", tecnica: "Ramo redondo", tieneJumbo: true },
    { id: "alexia", nombre: "Alexia", fotoNormalizada: "assets/ramos-norm/alexia.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "yudith", nombre: "Yudith", fotoNormalizada: "assets/ramos-norm/yudith.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "favorito", nombre: "Favorito", fotoNormalizada: "assets/ramos-norm/favorito.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "dany", nombre: "Dany", fotoNormalizada: "assets/ramos-norm/dany.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "joyce", nombre: "Joyce", fotoNormalizada: "assets/ramos-norm/joyce.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "carla", nombre: "Carla", fotoNormalizada: "assets/ramos-norm/carla.webp", tecnica: "Ramo redondo con dobles rectangulo", tieneJumbo: false },
    { id: "roses-y-lilys", nombre: "Roses y Lilys", fotoNormalizada: "assets/ramos-norm/roses-y-lilys.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "docena-de-rosas", nombre: "Docena de rosas", fotoNormalizada: "assets/ramos-norm/docena-de-rosas.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "scarlett", nombre: "Scarlett", fotoNormalizada: "assets/ramos-norm/scarlett.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "zugey", nombre: "Zugey", fotoNormalizada: "assets/ramos-norm/zugey.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "alessandro", nombre: "Alessandro", fotoNormalizada: "assets/ramos-norm/alessandro.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "evy", nombre: "Evy", fotoNormalizada: "assets/ramos-norm/evy.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "berenice", nombre: "Berenice", fotoNormalizada: "assets/ramos-norm/berenice.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "aurora", nombre: "Aurora", fotoNormalizada: "assets/ramos-norm/aurora.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "maite", nombre: "Maite", fotoNormalizada: "assets/ramos-norm/maite.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "frida", nombre: "Frida", fotoNormalizada: "assets/ramos-norm/frida.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "gerberas-pastel", nombre: "Gerberas pastel", fotoNormalizada: "assets/ramos-norm/gerberas-pastel.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "gerberas-redondo", nombre: "Gerberas redondo", fotoNormalizada: "assets/ramos-norm/gerberas-redondo.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "gerbera-corazn", nombre: "Gerbera corazón", fotoNormalizada: "assets/ramos-norm/gerbera-corazn.webp", tecnica: "Ramo con base de cartón o unicel", tieneJumbo: false },
    { id: "noche-estrellada", nombre: "Noche estrellada", fotoNormalizada: "assets/ramos-norm/noche-estrellada.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "mary", nombre: "Mary", fotoNormalizada: "assets/ramos-norm/mary.webp", tecnica: "Ramo redondo", tieneJumbo: false }
  ];

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const prefersReducedMotion = () => reducedMotionQuery.matches;
  const hasFinePointer = () => finePointerQuery.matches;

  const gridEl = document.getElementById("bouquet-grid");
  const statusEl = document.getElementById("catalog-status");
  const filterButtons = Array.from(document.querySelectorAll(".filter-pill"));
  const soundToggleBtn = document.getElementById("sound-toggle");
  const soundStatusEl = document.getElementById("sound-status");

  // Vitrina 3D
  const showcaseSection = document.getElementById("vitrina-3d");
  const showcaseStage = showcaseSection ? showcaseSection.querySelector(".showcase-stage") : null;
  const showcasePhotoWrap = document.getElementById("showcase-photo-wrap");
  const showcaseImg = document.getElementById("showcase-img");
  const showcaseModelWrap = document.getElementById("showcase-model-wrap");
  const showcaseModelSlot = document.getElementById("showcase-model-slot");
  const showcaseScanBeam = document.getElementById("showcase-scan-beam");
  const showcaseDragHint = document.getElementById("showcase-drag-hint");
  const showcaseStatus = document.getElementById("showcase-status");
  const showcaseAnnounceEl = document.getElementById("showcase-announce");
  const showcaseControls = document.getElementById("showcase-3d-controls");
  const showcaseStyle = document.getElementById("showcase-style");
  const showcaseName = document.getElementById("showcase-name");
  const showcaseDesc = document.getElementById("showcase-desc");
  const showcaseJumbo = document.getElementById("showcase-jumbo");
  const showcaseWhatsapp = document.getElementById("showcase-whatsapp");
  const showcaseThumbs = document.getElementById("showcase-thumbs");

  // Diálogo de detalle
  const dialogEl = document.getElementById("ramo-dialog");
  const dialogCloseBtn = document.getElementById("dialog-close");
  const dialogPetalBurst = document.getElementById("dialog-petal-burst");
  const dialogMediaStage = dialogEl ? dialogEl.querySelector(".dialog-media-stage") : null;
  const dialogPhotoWrap = document.getElementById("dialog-photo-wrap");
  const dialogImg = document.getElementById("dialog-img");
  const dialog3dWrap = document.getElementById("dialog-3d-wrap");
  const dialog3dSlot = document.getElementById("dialog-3d-slot");
  const dialogScanBeam = document.getElementById("dialog-scan-beam");
  const dialogDragHint = document.getElementById("dialog-drag-hint");
  const dialog3dStatus = document.getElementById("dialog-3d-status");
  const dialog3dControls = document.getElementById("dialog-3d-controls");
  const dialog3dCaption = document.getElementById("dialog-3d-caption");
  const dialog3dToggle = document.getElementById("dialog-3d-toggle");
  const dialogStyle = document.getElementById("dialog-style");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogDesc = document.getElementById("dialog-desc");
  const dialogJumbo = document.getElementById("dialog-jumbo");
  const dialogWhatsapp = document.getElementById("dialog-whatsapp");

  const UNIFORM_POSE = {
    thetaDeg: 0,
    phiDeg: 75,
    fovDeg: 28,
    radius: 2.58,
    target: [0, 0.49, 0]
  };
  const TOP_POSE = {
    thetaDeg: 0,
    phiDeg: 18,
    fovDeg: 28,
    radius: 2.58,
    target: [0, 0.49, 0]
  };
  const SCAN_ANTICIPATION_MS = 120;
  const SCAN_DOWN_MS = 490;
  const SCAN_UP_MS = 620;
  const SCAN_FADE_MS = 140;
  const POSE_TRANSITION_MS = 650;
  const ROTATE_RAMP_MS = 1200;
  const ROTATE_DEG_PER_SEC = 18;

  let catalog = [];
  let modelos3dMap = {};
  let showcaseList = [];
  let activeShowcaseId = "";
  let showcaseInView = false;
  let showcaseStageVisible = false;
  let showcaseLoadedOnce = false;
  let showcaseLoadSeq = 0;
  let dialogLoadSeq = 0;
  let dragHintDismissed = false;
  let showcasePhase = "idle";
  let showcaseController = null;
  let dialogController = null;
  let showcaseScanCancel = null;
  let dialogScanCancel = null;
  let pendingShowcaseReveal = null;

  const showcaseRotateState = { autoRotate: !prefersReducedMotion() };
  const dialogRotateState = { autoRotate: !prefersReducedMotion() };
  const preloadedGlbUrls = new Set();
  const scannedRamoIds = new Set();

  let activeFilter = "todos";
  let currentRamo = null;
  let lastTriggerEl = null;
  let soundEnabled = false;
  let soundGestureSeen = false;
  let effectsVolume = 1;
  let soundsPreloaded = false;
  let modelViewerPromise = null;

  const lastVariantFile = {};
  const lastMomentPlayAt = {};
  const cardNodesById = new Map();
  const decodedAudioBuffers = new Map();
  const pendingAudioFetches = new Map();
  const scrollCueTimes = new Map();
  const soundEventLog = [];
  let audioCtx = null;
  let masterBus = null;
  let breezeDuckBus = null;
  let lastScrollCue = -Infinity;
  let breezeState = null;
  let breezeIdleTimer = 0;
  let duckRestoreTimer = 0;

  /* ---------------- Motor de sonido Web Audio («el taller suena», assets/sonidos/kit/) ---------------- */
  function readSavedSoundPreference() {
    try {
      return window.localStorage.getItem(SOUND_STORAGE_KEY) !== "false";
    } catch (_err) {
      return true;
    }
  }

  function saveSoundPreference(enabled) {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
    } catch (_err) {
      // Ignorar si localStorage está restringido
    }
  }

  function resolveMomentKey(rawKey) {
    const key = String(rawKey || "").trim();
    if (KIT_MOMENTS[key]) return key;
    if (SOUND_ALIASES[key] && KIT_MOMENTS[SOUND_ALIASES[key]]) return SOUND_ALIASES[key];
    return "";
  }

  function getUniqueMomentFiles(momentKey) {
    const cfg = KIT_MOMENTS[momentKey];
    if (!cfg) return [];
    return Array.from(new Set(cfg.files));
  }

  function pickVariantFile(momentKey) {
    const cfg = KIT_MOMENTS[momentKey];
    if (!cfg || !cfg.files.length) return "";
    const unique = getUniqueMomentFiles(momentKey);
    const prevFile = lastVariantFile[momentKey] || "";
    if (unique.length <= 1) {
      const chosen = cfg.files[0];
      lastVariantFile[momentKey] = chosen;
      return chosen;
    }
    const candidates = cfg.files.filter((f) => f !== prevFile);
    const pool = candidates.length > 0 ? candidates : cfg.files;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    lastVariantFile[momentKey] = chosen;
    return chosen;
  }

  function getAudioUrl(momentKey, filename) {
    const cfg = KIT_MOMENTS[momentKey];
    const base = (cfg && cfg.base) || SOUND_KIT_BASE;
    return `${base}${filename}`;
  }

  function decodeMomentFile(url) {
    if (!audioCtx) return Promise.resolve(null);
    if (decodedAudioBuffers.has(url)) return Promise.resolve(decodedAudioBuffers.get(url));
    if (pendingAudioFetches.has(url)) return pendingAudioFetches.get(url);

    const ctx = audioCtx;
    const p = fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((bytes) => (bytes ? ctx.decodeAudioData(bytes) : null))
      .then((buffer) => {
        pendingAudioFetches.delete(url);
        if (buffer) decodedAudioBuffers.set(url, buffer);
        return buffer;
      })
      .catch(() => {
        pendingAudioFetches.delete(url);
        return null;
      });
    pendingAudioFetches.set(url, p);
    return p;
  }

  function createAudioGraph() {
    if (audioCtx) return true;
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return false;
    audioCtx = new AudioContextCtor();
    masterBus = audioCtx.createGain();
    masterBus.gain.value = soundEnabled ? effectsVolume : 0;
    masterBus.connect(audioCtx.destination);
    breezeDuckBus = audioCtx.createGain();
    breezeDuckBus.connect(masterBus);
    return true;
  }

  function ensureWebAudioDecoded(fromToggle = false) {
    if (!soundEnabled || document.hidden || (!fromToggle && !soundGestureSeen && !navigator.userActivation?.hasBeenActive)) return false;
    if (!createAudioGraph()) return false;

    if (!soundsPreloaded) {
      soundsPreloaded = true;
      Object.keys(KIT_MOMENTS).forEach((momentKey) => {
        getUniqueMomentFiles(momentKey).forEach((file) => {
          decodeMomentFile(getAudioUrl(momentKey, file));
        });
      });
    }

    if (audioCtx.state === "suspended" && (fromToggle || soundGestureSeen || navigator.userActivation?.isActive)) {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx.state === "running";
  }

  function duckBreezeForCue() {
    if (!audioCtx || !breezeDuckBus || !breezeState) return;
    const now = audioCtx.currentTime;
    clearTimeout(duckRestoreTimer);
    breezeDuckBus.gain.cancelScheduledValues(now);
    // -6 dB ≈ factor 0.501 durante 600 ms
    breezeDuckBus.gain.setTargetAtTime(0.5, now, 0.028);
    duckRestoreTimer = window.setTimeout(() => {
      if (!audioCtx || !breezeDuckBus) return;
      const t = audioCtx.currentTime;
      breezeDuckBus.gain.cancelScheduledValues(t);
      breezeDuckBus.gain.setTargetAtTime(1, t, 0.09);
    }, 600);
  }

  function recordSoundEvent(moment, file, rate, gain, tag = "") {
    soundEventLog.push({
      time: new Date().toISOString(),
      perfMs: Math.round(performance.now()),
      moment,
      file,
      rate: Number(rate.toFixed(4)),
      gain: Number(gain.toFixed(4)),
      tag
    });
    if (soundEventLog.length > 250) soundEventLog.shift();
  }

  function triggerMomentBuffer(momentKey, buffer, file, opts = {}) {
    if (!audioCtx || !masterBus || !buffer) return false;
    const cfg = KIT_MOMENTS[momentKey];
    const start = audioCtx.currentTime;
    const voice = audioCtx.createBufferSource();
    const gainNode = audioCtx.createGain();

    const rateJitter = typeof opts.rate === "number"
      ? opts.rate
      : 1 + (Math.random() * 2 - 1) * 0.03; // ±3 % de tono
    const targetGain = typeof opts.gain === "number" ? opts.gain : cfg.gain;

    voice.buffer = buffer;
    voice.playbackRate.setValueAtTime(rateJitter, start);
    voice.connect(gainNode);
    gainNode.connect(masterBus);

    const dur = buffer.duration / rateJitter;
    const attack = Math.min(0.014, dur * 0.2);
    const releaseStart = Math.max(attack + 0.005, dur - Math.min(0.06, dur * 0.35));

    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.linearRampToValueAtTime(targetGain, start + attack);
    gainNode.gain.setValueAtTime(targetGain, start + releaseStart);
    gainNode.gain.linearRampToValueAtTime(0.0001, start + dur);

    if (cfg.duck) {
      duckBreezeForCue();
    }

    window.qaCurrentCue = opts.qaCue || momentKey;
    recordSoundEvent(momentKey, file, rateJitter, targetGain, opts.tag || "");
    voice.onended = () => {
      voice.disconnect();
      gainNode.disconnect();
    };
    voice.start(start);
    return true;
  }

  function playSound(rawKey, opts = {}) {
    if (!soundEnabled) return false;
    const momentKey = resolveMomentKey(rawKey);
    if (!momentKey) return false;
    if (momentKey === "brisa" && prefersReducedMotion()) return false;

    const cfg = KIT_MOMENTS[momentKey];
    const now = performance.now();
    const minCooldown = typeof opts.cooldownMs === "number" ? opts.cooldownMs : (cfg.cooldownMs || 80);
    if (now - (lastMomentPlayAt[momentKey] ?? -Infinity) < minCooldown) {
      return false;
    }

    ensureWebAudioDecoded(Boolean(opts.fromToggle));
    if (!audioCtx) return false;

    lastMomentPlayAt[momentKey] = now;
    const file = pickVariantFile(momentKey);
    const url = getAudioUrl(momentKey, file);
    const cached = decodedAudioBuffers.get(url);

    if (cached) {
      if (audioCtx.state === "suspended") {
        audioCtx.resume().then(() => {
          if (soundEnabled) triggerMomentBuffer(momentKey, cached, file, opts);
        }).catch(() => {});
        return true;
      }
      return triggerMomentBuffer(momentKey, cached, file, opts);
    }

    decodeMomentFile(url).then((buffer) => {
      if (!buffer || !soundEnabled || !audioCtx) return;
      if (audioCtx.state === "suspended") {
        audioCtx.resume().then(() => {
          if (soundEnabled) triggerMomentBuffer(momentKey, buffer, file, opts);
        }).catch(() => {});
      } else {
        triggerMomentBuffer(momentKey, buffer, file, opts);
      }
    });
    return true;
  }

  function prepareScrollAudio(fromToggle = false) {
    return ensureWebAudioDecoded(fromToggle);
  }

  function playScrollCue(rawKey, marker, opts = {}) {
    if (!soundEnabled || !ensureWebAudioDecoded()) return false;
    const momentKey = resolveMomentKey(rawKey);
    if (!momentKey) return false;
    const now = performance.now();
    const globalGap = typeof opts.globalGapMs === "number" ? opts.globalGapMs : 115;
    const markerGap = typeof opts.markerGapMs === "number" ? opts.markerGapMs : 2200;
    if (now - lastScrollCue < globalGap) return false;
    if (marker && now - (scrollCueTimes.get(marker) ?? -Infinity) < markerGap) return false;

    const played = playSound(momentKey, {
      ...opts,
      qaCue: rawKey,
      tag: marker || rawKey
    });
    if (played) {
      lastScrollCue = now;
      if (marker) scrollCueTimes.set(marker, now);
    }
    return played;
  }

  function playPencilGrain(intensity = 0.5) {
    if (!soundEnabled || prefersReducedMotion() || !ensureWebAudioDecoded()) return false;
    const clamped = Math.max(0, Math.min(1, intensity));
    const rate = 0.94 + Math.random() * 0.14 + clamped * 0.03;
    const gain = 0.11 + clamped * 0.06 + (Math.random() * 0.03 - 0.015);
    return playSound("lapiz", {
      cooldownMs: 110,
      rate,
      gain: Math.max(0.09, Math.min(0.19, gain)),
      qaCue: "lapiz",
      tag: "lapiz-granular"
    });
  }

  function stopScrollBreeze() {
    clearTimeout(breezeIdleTimer);
    breezeIdleTimer = 0;
    if (!breezeState || !audioCtx) return;
    const state = breezeState;
    breezeState = null;
    clearTimeout(state.crossfadeTimer);
    const now = audioCtx.currentTime;
    state.envGain.gain.cancelScheduledValues(now);
    state.envGain.gain.setTargetAtTime(0.0001, now, 0.08);
    state.voices.forEach((v) => {
      try {
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setTargetAtTime(0.0001, now, 0.07);
        v.source.stop(now + 0.35);
      } catch (_err) {}
    });
  }

  function spawnBreezeCrossfadeVoice(state, buffer, fadeInSec = 1.1) {
    if (!audioCtx || !breezeDuckBus || state !== breezeState) return;
    const now = audioCtx.currentTime;
    const source = audioCtx.createBufferSource();
    const voiceGain = audioCtx.createGain();
    source.buffer = buffer;
    source.loop = true; // Compatibilidad con inspección de bucle + fundido cruzado propio
    const rate = 0.985 + Math.random() * 0.03;
    source.playbackRate.setValueAtTime(rate, now);

    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.linearRampToValueAtTime(1, now + fadeInSec);

    source.connect(voiceGain);
    voiceGain.connect(state.envGain);

    const entry = { source, gain: voiceGain };
    state.voices.push(entry);
    window.qaCurrentCue = "brisa";
    source.onended = () => {
      source.disconnect();
      voiceGain.disconnect();
      const idx = state.voices.indexOf(entry);
      if (idx !== -1) state.voices.splice(idx, 1);
    };
    source.start(now);

    // Fundido cruzado antes del final del archivo (9 s) para bucle continuo sin costura
    const crossfadeDur = 1.4;
    const cycleMs = Math.max(2200, ((buffer.duration / rate) - crossfadeDur) * 1000);
    clearTimeout(state.crossfadeTimer);
    state.crossfadeTimer = window.setTimeout(() => {
      if (state !== breezeState || !audioCtx) return;
      const t = audioCtx.currentTime;
      voiceGain.gain.cancelScheduledValues(t);
      voiceGain.gain.setValueAtTime(voiceGain.gain.value, t);
      voiceGain.gain.linearRampToValueAtTime(0.0001, t + crossfadeDur);
      try {
        source.stop(t + crossfadeDur + 0.08);
      } catch (_err) {}
      spawnBreezeCrossfadeVoice(state, buffer, crossfadeDur);
    }, cycleMs);
  }

  function updateScrollBreeze(speed) {
    if (prefersReducedMotion() || speed < 24 || !ensureWebAudioDecoded()) return;
    const url = getAudioUrl("brisa", "brisa-sx1.m4a");
    const buffer = decodedAudioBuffers.get(url);
    if (!buffer) {
      decodeMomentFile(url);
      return;
    }
    const now = audioCtx.currentTime;
    if (!breezeState) {
      const envGain = audioCtx.createGain();
      envGain.gain.setValueAtTime(0.0001, now);
      envGain.connect(breezeDuckBus);
      breezeState = {
        envGain,
        voices: [],
        level: 0,
        crossfadeTimer: 0
      };
      recordSoundEvent("brisa", "brisa-sx1.m4a", 1, KIT_MOMENTS.brisa.minGain, "brisa-inicio");
      spawnBreezeCrossfadeVoice(breezeState, buffer, 0.28);
    }

    // Volumen bajo entre 0.15 y 0.25 que sigue la velocidad del scroll suavizada
    const norm = Math.max(0, Math.min(1, (speed - 24) / 950));
    const minG = KIT_MOMENTS.brisa.minGain;
    const maxG = KIT_MOMENTS.brisa.maxGain;
    const level = minG + (maxG - minG) * norm;

    if (Math.abs(level - breezeState.level) > 0.004) {
      breezeState.level = level;
      breezeState.envGain.gain.cancelScheduledValues(now);
      breezeState.envGain.gain.setTargetAtTime(level, now, 0.085);
    }
    clearTimeout(breezeIdleTimer);
    breezeIdleTimer = window.setTimeout(stopScrollBreeze, 180);
  }

  function syncSoundUI(announce = false) {
    if (soundToggleBtn) {
      soundToggleBtn.setAttribute("aria-pressed", String(soundEnabled));
      soundToggleBtn.setAttribute(
        "aria-label",
        soundEnabled ? "Sonido: silenciar sonidos de florería" : "Sonido: activar sonidos suaves de florería"
      );
    }
    if (announce && soundStatusEl) {
      soundStatusEl.textContent = soundEnabled
        ? "Sonido de florería activado."
        : "Sonido de florería silenciado.";
    }
  }

  function enableSoundFromToggle(trusted) {
    soundEnabled = true;
    saveSoundPreference(true);
    syncSoundUI(true);
    ensureWebAudioDecoded(trusted);
    if (masterBus && audioCtx) {
      masterBus.gain.setTargetAtTime(effectsVolume, audioCtx.currentTime, 0.025);
    }
    playSound("roce", { fromToggle: trusted, tag: "activar-sonido" });
  }

  function initSoundControl() {
    // El modo inicial se refleja en el control. El audio espera una interacción real.
    soundEnabled = readSavedSoundPreference();
    syncSoundUI(false);

    function markSoundGesture(event) {
      if (!event.isTrusted) return;
      soundGestureSeen = true;
      document.removeEventListener("click", markSoundGesture, true);
      document.removeEventListener("keydown", markSoundGesture, true);
    }
    document.addEventListener("click", markSoundGesture, true);
    document.addEventListener("keydown", markSoundGesture, true);

    if (soundToggleBtn) {
      soundToggleBtn.addEventListener("click", (event) => {
        if (!soundEnabled) {
          enableSoundFromToggle(event.isTrusted);
        } else {
          soundEnabled = false;
          saveSoundPreference(false);
          syncSoundUI(true);
          stopScrollBreeze();
          if (masterBus && audioCtx) {
            masterBus.gain.setTargetAtTime(0, audioCtx.currentTime, 0.025);
          }
        }
      });
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopScrollBreeze();
    });
    // Microdetalle WhatsApp: pétalo volador hacia arriba + sonido liston
    document.querySelectorAll("[data-whatsapp-cta]").forEach((link) => {
      link.addEventListener("click", (event) => {
        playSound("liston", { tag: "whatsapp-cta" });
        launchWhatsAppPetal(event.currentTarget);
      });
    });
    // Luz de tarde (#142): luz-de-tarde.js toma el control de la música con este puente;
    // initMusicControl() queda definida como respaldo, sin llamarse.
    window.__macaAudioBridge = {
      createAudioGraph,
      getAudioCtx: () => audioCtx,
      getMasterBus: () => masterBus,
      getSoundEnabled: () => soundEnabled,
      setEffectsVolume: (v) => { effectsVolume = v; },
      soundStatusEl,
      bindVolume,
      prefersReducedMotion
    };
  }

  function readVolume(key, fallback) {
    try {
      const stored = window.localStorage.getItem(key);
      const value = stored === null ? fallback : Number(stored);
      if (Number.isFinite(value) && value >= 0 && value <= 100) return value;
    } catch (_err) {
      // El control sigue disponible cuando el navegador restringe el almacenamiento.
    }
    return fallback;
  }

  function bindVolume(rangeId, fallback, apply) {
    const range = document.getElementById(rangeId);
    const number = document.getElementById(rangeId + "-value");
    const key = "maca_landing_" + rangeId;
    range.value = readVolume(key, fallback);
    function sync(save) {
      number.value = range.value;
      range.style.setProperty("--volume-fill", range.value + "%");
      if (save) {
        try { window.localStorage.setItem(key, range.value); } catch (_err) { /* Preferencia de esta visita. */ }
      }
      apply(Number(range.value) / 100);
    }
    range.addEventListener("input", () => sync(true));
    number.addEventListener("change", () => {
      if (number.value !== "") range.value = number.value;
      sync(true);
    });
    sync(false);
    return range;
  }

  function prepareMusicInvite(ring) {
    let timer = 0;
    let glow = null;
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      if (!root.hasAttribute("data-intro")) queueInvite();
    });

    function stop() {
      observer.disconnect();
      window.clearTimeout(timer);
      glow?.cancel();
      ring.hidden = true;
    }

    function queueInvite() {
      observer.disconnect();
      timer = window.setTimeout(() => {
        ring.hidden = false;
        if (!prefersReducedMotion() && typeof ring.animate === "function") {
          glow = ring.animate([
            { opacity: 0, transform: "scale(.96)" },
            { opacity: 1, transform: "scale(1.12)", offset: .42 },
            { opacity: .18, transform: "scale(1.04)" }
          ], { duration: 1050, iterations: 2, easing: "ease-in-out" });
        }
        timer = window.setTimeout(stop, 2150);
      }, 130);
    }

    if (root.hasAttribute("data-intro")) observer.observe(root, { attributeFilter: ["data-intro"] });
    else queueInvite();
    return stop;
  }

  function celebrateFirstMusic() {
    if (prefersReducedMotion() || typeof Element.prototype.animate !== "function") return;
    const original = document.querySelector(".petals-layer .petal");
    if (!original) return;
    const layer = document.createElement("div");
    layer.className = "music-petal-burst";
    layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, { position: "fixed", inset: "0", zIndex: "109", overflow: "hidden", pointerEvents: "none" });
    document.body.appendChild(layer);
    const colors = ["#D88D9C", "#E7A8B2", "#C77E93", "#F3D27A", "#F2D3D3"];
    const count = window.innerWidth >= 680 ? 23 : 15;
    const fall = layer.clientHeight + 60;
    for (let i = 0; i < count; i += 1) {
      const petal = original.cloneNode(true);
      petal.setAttribute("class", "music-petal");
      petal.querySelector("path").setAttribute("fill", colors[i % colors.length]);
      const drift = (i * 47) % 130 - 65;
      Object.assign(petal.style, {
        position: "absolute", top: "-44px", left: ((7 + i * 37) % 98) + "%",
        width: (17 + (i * 7) % 15) + "px", height: "auto", opacity: "0",
      });
      layer.appendChild(petal);
      petal.animate([
        { opacity: 0, transform: "translate3d(0,0,0) rotate(-28deg)" },
        { opacity: .9, offset: .16 },
        { opacity: .76, offset: .78 },
        { opacity: 0, transform: `translate3d(${drift}px,${fall}px,0) rotate(${drift > 0 ? 165 : -145}deg)` }
      ], { duration: 1680, delay: (i * 53) % 325, easing: "cubic-bezier(.26,.44,.55,1)", fill: "both" });
    }
    window.setTimeout(() => layer.remove(), 2050);
  }

  function initMusicControl() {
    const toggle = document.getElementById("music-toggle");
    const settings = document.getElementById("audio-settings-toggle");
    const panel = document.getElementById("audio-settings");
    const track = document.getElementById("music-track");
    const ring = document.getElementById("music-invite-ring");
    if (!toggle || !settings || !panel || !track || !ring) return;
    const offMark = toggle.querySelector(".music-off");
    const stopInvite = prepareMusicInvite(ring);
    document.body.appendChild(panel);

    let musicBus = null;
    let musicVolume = .22;
    let requested = false;
    let announcedFirstPlay = false;
    let requestId = 0;
    let pauseTimer = 0;

    function announce(message) {
      if (soundStatusEl) soundStatusEl.textContent = message;
    }

    function setMusicGain(value, seconds) {
      if (!musicBus) return;
      const now = audioCtx.currentTime;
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

    const musicRange = bindVolume("music-volume", 22, value => {
      musicVolume = value;
      if (requested && !track.paused) setMusicGain(value, .08);
    });
    bindVolume("effects-volume", 100, value => {
      effectsVolume = value;
      if (soundEnabled && masterBus) masterBus.gain.setTargetAtTime(value, audioCtx.currentTime, .025);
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
    document.addEventListener("click", event => {
      if (!panel.hidden && !panel.contains(event.target) && !settings.contains(event.target)) openSettings(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !panel.hidden) {
        openSettings(false);
        settings.focus({ preventScroll: true });
      }
    });

    function syncMusicToggle() {
      toggle.setAttribute("aria-pressed", String(requested));
      if (offMark) offMark.style.display = requested ? "none" : "";
    }

    function failMusic() {
      requested = false;
      syncMusicToggle();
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
    toggle.addEventListener("click", async event => {
      if (!event.isTrusted && !navigator.userActivation?.hasBeenActive) return;
      stopInvite();
      const id = ++requestId;
      clearTimeout(pauseTimer);
      requested = !requested;
      syncMusicToggle();
      if (!requested) {
        setMusicGain(0, .14);
        pauseTimer = window.setTimeout(() => track.pause(), 150);
        announce("Música apagada.");
        return;
      }
      try {
        if (!createAudioGraph()) throw new Error("Audio no disponible");
        if (!musicBus) {
          const source = audioCtx.createMediaElementSource(track);
          musicBus = audioCtx.createGain();
          musicBus.gain.value = 0;
          source.connect(musicBus);
          musicBus.connect(audioCtx.destination);
        }
        if (!track.hasAttribute("src")) track.src = "assets/sonidos/the-quiet-bloom.m4a";
        await Promise.all([audioCtx.resume(), track.play()]);
        if (id !== requestId || !requested) return;
        setMusicGain(musicVolume, announcedFirstPlay ? .35 : 1.8);
        announce("Música activada.");
        if (!announcedFirstPlay) {
          announcedFirstPlay = true;
          celebrateFirstMusic();
        }
      } catch (_err) {
        if (id === requestId && requested) failMusic();
      }
    });
  }

  function launchWhatsAppPetal(anchorEl) {
    if (prefersReducedMotion() || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    const sx = Math.round(rect.left + rect.width / 2 - 8);
    const sy = Math.round(rect.top + 6);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 34");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "22");
    svg.classList.add("wa-flying-petal");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M12 1C19 7 23 16 20 25C18 32 14 33 12 33C10 33 6 32 4 25C1 16 5 7 12 1Z");
    path.setAttribute("fill", "#F3D27A");
    svg.appendChild(path);
    document.body.appendChild(svg);

    if (typeof svg.animate === "function") {
      const anim = svg.animate(
        [
          { opacity: 0.95, transform: `translate3d(${sx}px, ${sy}px, 0) rotate(-10deg) scale(0.9)` },
          { opacity: 0.92, transform: `translate3d(${sx + 10}px, ${sy - 20}px, 0) rotate(8deg) scale(1.04)`, offset: 0.25 },
          { opacity: 0.85, transform: `translate3d(${sx + 16}px, ${sy - 46}px, 0) rotate(20deg) scale(1.08)`, offset: 0.52 },
          { opacity: 0.45, transform: `translate3d(${sx + 4}px, ${sy - 74}px, 0) rotate(-6deg) scale(0.92)`, offset: 0.8 },
          { opacity: 0, transform: `translate3d(${sx - 8}px, ${sy - 96}px, 0) rotate(-22deg) scale(0.75)` }
        ],
        { duration: 680, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
      );
      anim.onfinish = () => svg.remove();
    } else {
      svg.remove();
    }
  }

  /* ---------------- Datos del catálogo y modelos3d.json ---------------- */
  function classifyStyle(tecnica) {
    const normalized = (tecnica || "").toLowerCase();
    if (normalized.includes("bouquet")) return "bouquet";
    if (normalized.includes("redondo")) return "redondo";
    return "especial";
  }

  function enrichRamos(rawList, modelosMap) {
    return rawList.map((item) => {
      const polish = POLISHED_COPY[item.id] || {};
      const estiloKey = classifyStyle(item.tecnica);
      const fotoUniforme = item.fotoNormalizada || item.foto || "";
      const rawEntry = modelosMap ? modelosMap[item.id] : null;
      let rawModel = "";
      let encuadre = null;
      if (typeof rawEntry === "string") {
        rawModel = rawEntry.trim();
      } else if (rawEntry && typeof rawEntry === "object") {
        rawModel = typeof rawEntry.glb === "string" ? rawEntry.glb.trim() : "";
        if (rawEntry.encuadre && typeof rawEntry.encuadre === "object") {
          encuadre = rawEntry.encuadre;
        }
      }
      return {
        id: item.id,
        nombre: item.nombre,
        foto: fotoUniforme,
        tecnica: item.tecnica || "Ramo",
        estiloKey,
        estiloLabel: polish.estilo || item.tecnica || "Ramo",
        descripcion: polish.descripcion || item.descripcion || "",
        tieneJumbo: Boolean(item.tieneJumbo),
        modelo3d: rawModel,
        encuadre,
        mood: polish.mood || "cream"
      };
    });
  }

  async function loadModelos3dMap() {
    let map = {};
    try {
      const response = await fetch("modelos3d.json", { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (data && typeof data === "object" && !Array.isArray(data)) {
        map = data;
      }
    } catch (_err) {
      // Continuar sin bloquear
    }

    // Hook opcional para probar ?v2=lyla sin alterar modelos3d.json
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("v2") === "lyla") {
        const existing = map.lyla;
        map.lyla =
          existing && typeof existing === "object"
            ? { ...existing, glb: "assets/3d-web-v2/lyla.glb" }
            : "assets/3d-web-v2/lyla.glb";
      }
    } catch (_err) {
      // Ignorar
    }
    return map;
  }

  async function loadCatalog() {
    modelos3dMap = await loadModelos3dMap();
    try {
      const response = await fetch("ramos.json");
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (data && Array.isArray(data.ramos) && data.ramos.length > 0) {
        return enrichRamos(data.ramos, modelos3dMap);
      }
    } catch (_err) {
      // Respaldo automático en file://
    }
    return enrichRamos(FALLBACK_RAMOS, modelos3dMap);
  }

  /* ---------------- Aparición al hacer scroll (rápida, progresiva) ---------------- */
  let revealObserver = null;

  function setupRevealObserver(elements) {
    if (!elements || elements.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      return; // Sin ocultar nada si falta IntersectionObserver
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          let batchIdx = 0;
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            if (!prefersReducedMotion()) {
              const delay = Math.min(batchIdx, 5) * 40; // 40ms por tarjeta, tope de 6
              el.style.transitionDelay = `${delay}ms`;
              batchIdx += 1;
            }
            el.classList.add("is-visible");
            revealObserver.unobserve(el);
            window.setTimeout(() => {
              el.style.transitionDelay = "";
            }, 460);
          });
        },
        { rootMargin: "0px 0px 220px 0px", threshold: 0.01 }
      );
    }

    const viewportBottom = window.innerHeight + 180;
    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      // Solo ocultar elementos que están claramente debajo del pliegue actual
      if (rect.top > viewportBottom) {
        el.classList.add("js-reveal");
        revealObserver.observe(el);
      }
    });
  }

  /* ---------------- Historia de color por sección + sonido hojas en zonas ---------------- */
  function setupStorySections() {
    const sections = Array.from(document.querySelectorAll(".story-section"));
    if (sections.length === 0 || !("IntersectionObserver" in window)) return;

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const story = entry.target.getAttribute("data-story");
          if (story && !dialogEl.open) {
            document.body.setAttribute("data-section", story);
          }
        });
      },
      { rootMargin: "-30% 0px -45% 0px", threshold: 0.01 }
    );

    sections.forEach((sec) => sectionObserver.observe(sec));
  }

  /* ---------------- Inclinación 3D sutil en tarjetas (solo puntero fino) ---------------- */
  function attachCardTilt(card) {
    card.addEventListener("pointermove", (event) => {
      if (!hasFinePointer() || prefersReducedMotion() || event.pointerType !== "mouse") return;
      const rect = card.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const tiltY = ((px - 0.5) * 12).toFixed(2); // máx. ±6°
      const tiltX = ((0.5 - py) * 12).toFixed(2); // máx. ±6°
      card.style.setProperty("--tilt-x", `${tiltX}deg`);
      card.style.setProperty("--tilt-y", `${tiltY}deg`);
      card.style.setProperty("--glint-x", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--glint-y", `${(py * 100).toFixed(1)}%`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    });
  }

  /* ---------------- Catálogo + filtros con FLIP (View Transitions + respaldo manual) ---------------- */
  function getFilteredCatalog() {
    if (activeFilter === "todos") return catalog;
    return catalog.filter((r) => r.estiloKey === activeFilter);
  }

  function updateFilterCounts() {
    const counts = {
      todos: catalog.length,
      redondo: catalog.filter((r) => r.estiloKey === "redondo").length,
      bouquet: catalog.filter((r) => r.estiloKey === "bouquet").length
    };
    document.querySelectorAll(".filter-count").forEach((span) => {
      const key = span.getAttribute("data-count");
      if (key && key in counts) {
        span.textContent = `(${counts[key]})`;
      }
    });
  }

  let imageObserver = null;

  function ensureImageObserver() {
    if (!("IntersectionObserver" in window)) return null;
    if (!imageObserver) {
      imageObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const img = entry.target;
            if (img.dataset.src) {
              img.src = img.dataset.src;
              delete img.dataset.src;
            }
            imageObserver.unobserve(img);
          });
        },
        { rootMargin: "450px 0px", threshold: 0.01 }
      );
    }
    return imageObserver;
  }

  function hydrateCardImage(img) {
    if (!img || !img.dataset.src) return;
    img.src = img.dataset.src;
    delete img.dataset.src;
    if (imageObserver) imageObserver.unobserve(img);
  }

  function createBouquetCard(ramo, index) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "bouquet-card";
    card.dataset.ramoId = ramo.id;

    const frame = document.createElement("div");
    frame.className = "bouquet-frame";

    const img = document.createElement("img");
    img.alt = `Ramo ${ramo.nombre}: ${ramo.descripcion}`;
    img.width = 720;
    img.height = 720;
    img.decoding = "async";
    if (index < 4 || !("IntersectionObserver" in window)) {
      img.src = ramo.foto;
      img.loading = index < 2 ? "eager" : "lazy";
    } else {
      img.src = TRANSPARENT_PIXEL;
      img.dataset.src = ramo.foto;
      img.loading = "lazy";
      const obs = ensureImageObserver();
      if (obs) obs.observe(img);
    }
    frame.appendChild(img);

    const body = document.createElement("div");
    body.className = "bouquet-body";

    const title = document.createElement("h3");
    title.className = "bouquet-name";
    title.textContent = ramo.nombre;

    // The card names the style only; the full description, cut off at two lines here, lives in the detail (#142, A).
    const desc = document.createElement("p");
    desc.className = "bouquet-desc";
    desc.textContent = ramo.estiloLabel;

    body.append(title, desc);

    if (ramo.tieneJumbo) {
      const jumbo = document.createElement("span");
      jumbo.className = "bouquet-jumbo";
      jumbo.textContent = "También en versión jumbo";
      body.appendChild(jumbo);
    }

    card.append(frame, body);
    attachCardTilt(card);
    // Opening the bouquet plays only the page-turn sound (roce-amplio in openRamo), like the review polaroids.
    card.addEventListener("pointerdown", () => {
      prefetchRamoModel(ramo);
    });
    card.addEventListener("pointerenter", () => prefetchRamoModel(ramo), { passive: true });
    card.addEventListener("focus", () => prefetchRamoModel(ramo), { passive: true });
    card.addEventListener("click", () => openRamoDetail(ramo, card));
    return card;
  }

  function buildInitialCatalog() {
    gridEl.innerHTML = "";
    cardNodesById.clear();
    const fragment = document.createDocumentFragment();
    const created = [];

    catalog.forEach((ramo, index) => {
      const card = createBouquetCard(ramo, index);
      cardNodesById.set(ramo.id, card);
      fragment.appendChild(card);
      created.push(card);
    });

    gridEl.appendChild(fragment);
    if (statusEl) statusEl.textContent = `Mostrando ${catalog.length} ramos.`;
    setupRevealObserver(created);
  }

  function applyFilterDOM(nextItems) {
    const fragment = document.createDocumentFragment();
    nextItems.forEach((ramo, idx) => {
      const node = cardNodesById.get(ramo.id);
      if (node) {
        node.classList.remove("js-reveal");
        node.classList.add("is-visible");
        const img = node.querySelector("img");
        if (img && img.dataset.src) {
          if (idx < 6) {
            hydrateCardImage(img);
          } else {
            const obs = ensureImageObserver();
            if (obs) obs.observe(img);
          }
        }
        fragment.appendChild(node);
      }
    });
    gridEl.innerHTML = "";
    gridEl.appendChild(fragment);
    if (statusEl) statusEl.textContent = `Mostrando ${nextItems.length} ramos.`;
  }

  function reportViewTransitionError(error) {
    // Otra acción del usuario puede reemplazar la transición en curso.
    if (error.name !== "AbortError") console.error(error);
  }

  function startMacaViewTransition(update, finish) {
    const transition = document.startViewTransition(update);
    transition.ready.catch(reportViewTransitionError);
    transition.updateCallbackDone.catch(reportViewTransitionError);
    transition.finished.finally(finish).catch(reportViewTransitionError);
  }

  function applyFilterWithFLIP(nextFilter) {
    activeFilter = nextFilter;
    filterButtons.forEach((b) => {
      const active = b.dataset.filter === activeFilter;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });

    const nextItems = getFilteredCatalog();

    // Reduced motion: solo opacidad <= 150ms, sin FLIP
    if (prefersReducedMotion()) {
      applyFilterDOM(nextItems);
      if (typeof gridEl.animate === "function") {
        gridEl.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 140, easing: "ease" });
      }
      return;
    }

    // View Transitions API con view-transition-name por tarjeta
    if (typeof document.startViewTransition === "function") {
      const currentCards = Array.from(gridEl.children);
      const prevIds = new Set(currentCards.map((c) => c.dataset.ramoId));
      const allTouched = new Set([...currentCards, ...nextItems.map((r) => cardNodesById.get(r.id)).filter(Boolean)]);

      allTouched.forEach((card) => {
        card.style.viewTransitionName = `card-${card.dataset.ramoId}`;
      });

      startMacaViewTransition(() => {
        applyFilterDOM(nextItems);
      }, () => {
        allTouched.forEach((card) => {
          card.style.viewTransitionName = "";
        });
        // Las tarjetas recién entradas suben 8px suavemente si no estaban antes
        nextItems.forEach((ramo) => {
          if (!prevIds.has(ramo.id)) {
            const node = cardNodesById.get(ramo.id);
            if (node && typeof node.animate === "function") {
              node.animate(
                [
                  { opacity: 0.7, transform: "translate3d(0, 8px, 0)" },
                  { opacity: 1, transform: "translate3d(0, 0, 0)" }
                ],
                { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
              );
            }
          }
        });
      });
      return;
    }

    // Respaldo FLIP manual
    const firstRects = new Map();
    Array.from(gridEl.children).forEach((card) => {
      firstRects.set(card.dataset.ramoId, card.getBoundingClientRect());
    });

    applyFilterDOM(nextItems);

    nextItems.forEach((ramo) => {
      const card = cardNodesById.get(ramo.id);
      if (!card || typeof card.animate !== "function") return;
      const first = firstRects.get(ramo.id);
      if (first) {
        const last = card.getBoundingClientRect();
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          card.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: "translate3d(0, 0, 0)" }
            ],
            { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      } else {
        card.animate(
          [
            { opacity: 0, transform: "translate3d(0, 8px, 0)" },
            { opacity: 1, transform: "translate3d(0, 0, 0)" }
          ],
          { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextFilter = btn.dataset.filter || "todos";
      if (nextFilter === activeFilter) return;
      playSound("roce");
      applyFilterWithFLIP(nextFilter);
    });
  });

  /* ---------------- Visor 3D de estudio (<model-viewer@4.0.0> + Draco jsDelivr) ---------------- */
  function loadModelViewerScript() {
    if (window.customElements && window.customElements.get("model-viewer")) {
      const MV = window.customElements.get("model-viewer");
      if (MV) MV.dracoDecoderLocation = DRACO_DECODER_CDN;
      return Promise.resolve();
    }
    if (modelViewerPromise) return modelViewerPromise;

    window.ModelViewerElement = window.ModelViewerElement || {};
    window.ModelViewerElement.dracoDecoderLocation = DRACO_DECODER_CDN;

    modelViewerPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.type = "module";
      script.src = MODEL_VIEWER_CDN;
      script.onload = () => {
        if (window.customElements && typeof window.customElements.whenDefined === "function") {
          window.customElements.whenDefined("model-viewer").then(() => {
            const MV = window.customElements.get("model-viewer");
            if (MV) MV.dracoDecoderLocation = DRACO_DECODER_CDN;
            resolve();
          });
        } else {
          resolve();
        }
      };
      script.onerror = () => {
        modelViewerPromise = null;
        reject(new Error("No se pudo cargar el visor 3D."));
      };
      document.head.appendChild(script);
    });
    return modelViewerPromise;
  }

  function doubleRaf() {
    return new Promise((resolve) => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(resolve));
    });
  }

  function lerpNum(a, b, t) {
    return a + (b - a) * t;
  }

  function parseEncuadre(encuadre) {
    if (!encuadre || typeof encuadre !== "object") return { ...UNIFORM_POSE, target: [...UNIFORM_POSE.target] };
    const orbitMatch = String(encuadre.orbit || "").match(/(-?[\d.]+)\s*deg\s+(-?[\d.]+)\s*deg\s+([\d.]+)\s*m/i);
    const targetMatch = String(encuadre.target || "").match(/(-?[\d.]+)\s*m\s+(-?[\d.]+)\s*m\s+(-?[\d.]+)\s*m/i);
    const fovMatch = String(encuadre.fov || "").match(/([\d.]+)\s*deg/i);
    return {
      thetaDeg: orbitMatch ? Number(orbitMatch[1]) : UNIFORM_POSE.thetaDeg,
      phiDeg: orbitMatch ? Number(orbitMatch[2]) : UNIFORM_POSE.phiDeg,
      radius: orbitMatch ? Number(orbitMatch[3]) : UNIFORM_POSE.radius,
      fovDeg: fovMatch ? Number(fovMatch[1]) : UNIFORM_POSE.fovDeg,
      target: targetMatch
        ? [Number(targetMatch[1]), Number(targetMatch[2]), Number(targetMatch[3])]
        : [...UNIFORM_POSE.target]
    };
  }

  function createConfiguredModelViewer(ramo, startAtOrigin) {
    const viewer = document.createElement("model-viewer");
    viewer.setAttribute("src", ramo.modelo3d);
    viewer.setAttribute("alt", `Vista 3D ilustrativa del ramo ${ramo.nombre}`);
    viewer.setAttribute("camera-controls", "");
    viewer.setAttribute("touch-action", "pan-y");
    viewer.setAttribute("disable-pan", "");
    viewer.setAttribute("interaction-prompt", "none");
    viewer.setAttribute("environment-image", "neutral");
    viewer.setAttribute("tone-mapping", "neutral");
    viewer.setAttribute("exposure", "0.96");
    viewer.setAttribute("shadow-softness", "0.95");

    if (startAtOrigin && ramo.encuadre && !prefersReducedMotion()) {
      const origin = parseEncuadre(ramo.encuadre);
      viewer.setAttribute("camera-target", `${origin.target[0].toFixed(3)}m ${origin.target[1].toFixed(3)}m ${origin.target[2].toFixed(3)}m`);
      viewer.setAttribute("camera-orbit", `${origin.thetaDeg.toFixed(2)}deg ${origin.phiDeg.toFixed(2)}deg ${origin.radius.toFixed(3)}m`);
      viewer.setAttribute("field-of-view", `${origin.fovDeg.toFixed(2)}deg`);
      viewer.setAttribute("min-camera-orbit", "auto 5deg 1.4m");
      viewer.setAttribute("max-camera-orbit", "auto 175deg 35m");
      viewer.setAttribute("min-field-of-view", "5deg");
      viewer.setAttribute("max-field-of-view", "40deg");
      viewer.setAttribute("interpolation-decay", "0");
      viewer.setAttribute("shadow-intensity", "0");
    } else {
      viewer.setAttribute("camera-target", `${UNIFORM_POSE.target[0]}m ${UNIFORM_POSE.target[1]}m ${UNIFORM_POSE.target[2]}m`);
      viewer.setAttribute("camera-orbit", `${UNIFORM_POSE.thetaDeg}deg ${UNIFORM_POSE.phiDeg}deg ${UNIFORM_POSE.radius}m`);
      viewer.setAttribute("field-of-view", `${UNIFORM_POSE.fovDeg}deg`);
      viewer.setAttribute("min-camera-orbit", "auto 5deg 1.4m");
      viewer.setAttribute("max-camera-orbit", "auto 175deg 4.2m");
      viewer.setAttribute("min-field-of-view", "20deg");
      viewer.setAttribute("max-field-of-view", "40deg");
      viewer.setAttribute("interpolation-decay", "100");
      viewer.setAttribute("shadow-intensity", "0.55");
    }
    return viewer;
  }

  function createViewerMotionController(viewer, stateObj, isVisibleFn) {
    let poseRaf = 0;
    let spinRaf = 0;
    let wheelTimer = 0;
    let isDragging = false;
    let destroyed = false;
    let dragSamples = [];
    let lastMoveTs = 0;

    function wrapAngleDelta(d) {
      return ((((d + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    }

    function recordDragSample(clientX) {
      if (!isDragging || destroyed) return;
      const now = performance.now();
      const orbit = typeof viewer.getCameraOrbit === "function" ? viewer.getCameraOrbit() : null;
      const theta = orbit ? orbit.theta : (UNIFORM_POSE.thetaDeg * Math.PI) / 180;
      const phi = orbit ? orbit.phi : (UNIFORM_POSE.phiDeg * Math.PI) / 180;
      const prev = dragSamples.length > 0 ? dragSamples[dragSamples.length - 1] : null;
      const moved =
        !prev ||
        Math.abs(wrapAngleDelta(theta - prev.theta)) >= 0.004 ||
        Math.abs(phi - prev.phi) >= 0.004 ||
        (typeof clientX === "number" && typeof prev.clientX === "number" && Math.abs(clientX - prev.clientX) >= 2);
      if (moved) {
        lastMoveTs = now;
      }
      dragSamples.push({
        t: now,
        theta,
        phi,
        clientX: typeof clientX === "number" ? clientX : null
      });
      while (dragSamples.length > 4 && (now - dragSamples[0].t > 400 || dragSamples.length > 16)) {
        dragSamples.shift();
      }
    }

    function computeReleaseVelocity() {
      const now = performance.now();
      if (dragSamples.length < 2) return { omegaTheta: 0, omegaPhi: 0 };
      if (lastMoveTs && now - lastMoveTs > 220) return { omegaTheta: 0, omegaPhi: 0 };

      let recent = dragSamples.filter((s) => now - s.t <= 180);
      if (recent.length < 2) {
        const tail = dragSamples.slice(-2);
        if (tail.length < 2 || now - tail[tail.length - 1].t > 260) {
          return { omegaTheta: 0, omegaPhi: 0 };
        }
        recent = tail;
      }
      const newest = recent[recent.length - 1];
      const oldest = recent[0];
      const dt = (newest.t - oldest.t) / 1000;
      if (dt < 0.003) return { omegaTheta: 0, omegaPhi: 0 };

      const omegaThetaOrbit = wrapAngleDelta(newest.theta - oldest.theta) / dt;
      const omegaPhiOrbit = (newest.phi - oldest.phi) / dt;

      let omegaTheta = omegaThetaOrbit;
      const allPtr = dragSamples.filter((s) => typeof s.clientX === "number");
      let ptrSamples = allPtr.filter((s) => now - s.t <= 180);
      if (ptrSamples.length < 2 && allPtr.length >= 2) {
        const ptrTail = allPtr.slice(-2);
        if (now - ptrTail[ptrTail.length - 1].t <= 260) {
          ptrSamples = ptrTail;
        }
      }
      if (ptrSamples.length >= 2) {
        const pNewest = ptrSamples[ptrSamples.length - 1];
        const pOldest = ptrSamples[0];
        const pDt = (pNewest.t - pOldest.t) / 1000;
        if (pDt >= 0.003) {
          const w = Math.max(220, viewer.clientWidth || 320);
          const omegaThetaPtr = -((pNewest.clientX - pOldest.clientX) / w) * (Math.PI * 1.45) / pDt;
          if (Math.abs(omegaThetaOrbit) < 0.08) {
            omegaTheta = omegaThetaPtr;
          } else if (Math.sign(omegaThetaPtr) === Math.sign(omegaThetaOrbit) && Math.abs(omegaThetaPtr) > Math.abs(omegaThetaOrbit)) {
            omegaTheta = omegaThetaPtr * 0.65 + omegaThetaOrbit * 0.35;
          }
        }
      }

      return {
        omegaTheta: Math.max(-4.2, Math.min(4.2, omegaTheta)),
        omegaPhi: Math.max(-1.5, Math.min(1.5, omegaPhiOrbit))
      };
    }

    function applyPose(pose) {
      viewer.cameraTarget = `${pose.target[0].toFixed(4)}m ${pose.target[1].toFixed(4)}m ${pose.target[2].toFixed(4)}m`;
      viewer.fieldOfView = `${pose.fovDeg.toFixed(3)}deg`;
      viewer.cameraOrbit = `${pose.thetaDeg.toFixed(3)}deg ${pose.phiDeg.toFixed(3)}deg ${pose.radius.toFixed(4)}m`;
      if (typeof viewer.jumpCameraToGoal === "function") {
        viewer.jumpCameraToGoal();
      }
    }

    function tightenUserBounds() {
      viewer.setAttribute("min-field-of-view", "20deg");
      viewer.setAttribute("max-camera-orbit", "auto 175deg 4.2m");
      viewer.setAttribute("shadow-intensity", "0.55");
    }

    function stopPoseAnim() {
      if (poseRaf) {
        window.cancelAnimationFrame(poseRaf);
        poseRaf = 0;
      }
    }

    function stopSpin() {
      if (spinRaf) {
        window.cancelAnimationFrame(spinRaf);
        spinRaf = 0;
      }
    }

    function startRotationRamp(seedPose, releaseVel = null) {
      const hasMomentum = Boolean(
        releaseVel &&
          (Math.abs(releaseVel.omegaTheta) > 0.06 || Math.abs(releaseVel.omegaPhi) > 0.06)
      );
      if (
        destroyed ||
        prefersReducedMotion() ||
        !isVisibleFn() ||
        isDragging ||
        (!stateObj.autoRotate && !hasMomentum)
      ) {
        return;
      }
      stopPoseAnim();
      stopSpin();

      const currentOrbit = !seedPose && typeof viewer.getCameraOrbit === "function" ? viewer.getCameraOrbit() : null;
      let thetaRad = seedPose
        ? (seedPose.thetaDeg * Math.PI) / 180
        : currentOrbit
          ? currentOrbit.theta
          : (UNIFORM_POSE.thetaDeg * Math.PI) / 180;
      let phiRad = seedPose
        ? (seedPose.phiDeg * Math.PI) / 180
        : currentOrbit
          ? currentOrbit.phi
          : (UNIFORM_POSE.phiDeg * Math.PI) / 180;
      const radiusM = seedPose
        ? seedPose.radius
        : currentOrbit
          ? currentOrbit.radius
          : UNIFORM_POSE.radius;
      const maxSpeedRad = (ROTATE_DEG_PER_SEC * Math.PI) / 180;

      if (seedPose) {
        applyPose(seedPose);
      }
      viewer.setAttribute("interpolation-decay", "0");

      if (hasMomentum) {
        let omegaTheta = releaseVel.omegaTheta;
        let omegaPhi = releaseVel.omegaPhi;
        const minPhi = (52 * Math.PI) / 180;
        const maxPhi = (96 * Math.PI) / 180;
        viewer.__macaLastRelease = {
          omegaTheta,
          omegaPhi,
          targetOmegaTheta: stateObj.autoRotate ? maxSpeedRad : 0,
          at: performance.now()
        };
        let lastTs = 0;

        function tickMomentum(now) {
          spinRaf = 0;
          if (destroyed || !isVisibleFn() || isDragging || prefersReducedMotion()) {
            return;
          }
          if (!lastTs) {
            lastTs = now;
          }
          const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
          lastTs = now;
          const targetOmegaTheta = stateObj.autoRotate ? maxSpeedRad : 0;
          omegaTheta += (targetOmegaTheta - omegaTheta) * (1 - Math.exp(-3.2 * dt));
          omegaPhi *= Math.exp(-5.5 * dt);

          thetaRad += omegaTheta * dt;
          phiRad += omegaPhi * dt;
          if (phiRad < minPhi) {
            phiRad = minPhi;
            omegaPhi = Math.abs(omegaPhi) * 0.25;
          } else if (phiRad > maxPhi) {
            phiRad = maxPhi;
            omegaPhi = -Math.abs(omegaPhi) * 0.25;
          }

          viewer.cameraOrbit = `${thetaRad.toFixed(5)}rad ${phiRad.toFixed(5)}rad ${radiusM.toFixed(4)}m`;
          if (typeof viewer.jumpCameraToGoal === "function") {
            viewer.jumpCameraToGoal();
          }

          if (!stateObj.autoRotate && Math.abs(omegaTheta) < 0.008 && Math.abs(omegaPhi) < 0.008) {
            return;
          }
          spinRaf = window.requestAnimationFrame(tickMomentum);
        }

        spinRaf = window.requestAnimationFrame(tickMomentum);
        return;
      }

      let startTs = 0;
      let lastTs = 0;

      function tickSpin(now) {
        spinRaf = 0;
        if (destroyed || !stateObj.autoRotate || !isVisibleFn() || isDragging || prefersReducedMotion()) {
          return;
        }
        if (!startTs) {
          startTs = now;
          lastTs = now;
        }
        const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
        lastTs = now;
        const p = Math.min(1, (now - startTs) / ROTATE_RAMP_MS);
        const speedScale = p * p * (3 - 2 * p);
        thetaRad += maxSpeedRad * speedScale * dt;

        viewer.cameraOrbit = `${thetaRad.toFixed(5)}rad ${phiRad.toFixed(5)}rad ${radiusM.toFixed(4)}m`;
        if (typeof viewer.jumpCameraToGoal === "function") {
          viewer.jumpCameraToGoal();
        }
        spinRaf = window.requestAnimationFrame(tickSpin);
      }

      spinRaf = window.requestAnimationFrame(tickSpin);
    }

    function animatePoseTransition(fromPose, toPose, durationMs, options = {}) {
      stopPoseAnim();
      stopSpin();
      if (destroyed) return;

      if (prefersReducedMotion() || durationMs <= 0) {
        applyPose(toPose);
        if (options.tightenOnComplete) tightenUserBounds();
        if (typeof options.onComplete === "function") options.onComplete();
        return;
      }

      const hVisStart = 2 * fromPose.radius * Math.tan((fromPose.fovDeg * Math.PI) / 360);
      const hVisEnd = 2 * toPose.radius * Math.tan((toPose.fovDeg * Math.PI) / 360);
      const shadowStart = options.fadeShadowFromZero ? 0 : 0.55;
      viewer.setAttribute("interpolation-decay", "0");
      let startTs = 0;

      function tickPose(now) {
        poseRaf = 0;
        if (destroyed || isDragging) return;
        if (!startTs) startTs = now;
        const t = Math.min(1, (now - startTs) / durationMs);
        const e = 1 - Math.pow(1 - t, 3);

        const fovDeg = lerpNum(fromPose.fovDeg, toPose.fovDeg, e);
        const hVis = lerpNum(hVisStart, hVisEnd, e);
        const radius = hVis / (2 * Math.tan((fovDeg * Math.PI) / 360));
        const pose = {
          thetaDeg: lerpNum(fromPose.thetaDeg, toPose.thetaDeg, e),
          phiDeg: lerpNum(fromPose.phiDeg, toPose.phiDeg, e),
          radius,
          fovDeg,
          target: [
            lerpNum(fromPose.target[0], toPose.target[0], e),
            lerpNum(fromPose.target[1], toPose.target[1], e),
            lerpNum(fromPose.target[2], toPose.target[2], e)
          ]
        };
        applyPose(pose);

        if (t < 1) {
          poseRaf = window.requestAnimationFrame(tickPose);
        } else {
          applyPose(toPose);
          if (options.tightenOnComplete) tightenUserBounds();
          if (typeof options.onComplete === "function") options.onComplete();
        }
      }

      poseRaf = window.requestAnimationFrame(tickPose);
    }

    function readCurrentPose() {
      const orbit = typeof viewer.getCameraOrbit === "function" ? viewer.getCameraOrbit() : null;
      const target = typeof viewer.getCameraTarget === "function" ? viewer.getCameraTarget() : null;
      const fovDeg = typeof viewer.getFieldOfView === "function" ? viewer.getFieldOfView() : UNIFORM_POSE.fovDeg;
      return {
        thetaDeg: orbit ? (orbit.theta * 180) / Math.PI : UNIFORM_POSE.thetaDeg,
        phiDeg: orbit ? (orbit.phi * 180) / Math.PI : UNIFORM_POSE.phiDeg,
        radius: orbit ? orbit.radius : UNIFORM_POSE.radius,
        fovDeg: fovDeg || UNIFORM_POSE.fovDeg,
        target: target ? [target.x, target.y, target.z] : [...UNIFORM_POSE.target]
      };
    }

    function onInteractStart(event) {
      isDragging = true;
      dragSamples = [];
      lastMoveTs = 0;
      window.clearTimeout(wheelTimer);
      stopPoseAnim();
      stopSpin();
      tightenUserBounds();
      viewer.setAttribute("interpolation-decay", "100");
      const cx =
        event && typeof event.clientX === "number"
          ? event.clientX
          : event && event.touches && event.touches[0]
            ? event.touches[0].clientX
            : null;
      recordDragSample(cx);
    }

    function onDragMove(event) {
      if (!isDragging || destroyed) return;
      const cx =
        event && typeof event.clientX === "number"
          ? event.clientX
          : event && event.touches && event.touches[0]
            ? event.touches[0].clientX
            : null;
      recordDragSample(cx);
    }

    function onCameraChangeSample() {
      if (isDragging) {
        recordDragSample(null);
      }
    }

    function onInteractEnd() {
      if (!isDragging || destroyed) return;
      const releaseVel = computeReleaseVelocity();
      isDragging = false;
      dragSamples = [];
      lastMoveTs = 0;
      const hasMomentum = Math.abs(releaseVel.omegaTheta) > 0.06 || Math.abs(releaseVel.omegaPhi) > 0.06;
      if (isVisibleFn() && !prefersReducedMotion() && (stateObj.autoRotate || hasMomentum)) {
        startRotationRamp(null, releaseVel);
      }
    }

    function onWheel() {
      if (destroyed) return;
      stopPoseAnim();
      stopSpin();
      tightenUserBounds();
      viewer.setAttribute("interpolation-decay", "100");
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        if (!destroyed && !isDragging && stateObj.autoRotate && isVisibleFn() && !prefersReducedMotion()) {
          startRotationRamp();
        }
      }, 420);
    }

    viewer.addEventListener("pointerdown", onInteractStart, { passive: true });
    viewer.addEventListener("touchstart", onInteractStart, { passive: true });
    viewer.addEventListener("keydown", onInteractStart);
    viewer.addEventListener("wheel", onWheel, { passive: true });
    viewer.addEventListener("camera-change", onCameraChangeSample);
    window.addEventListener("pointermove", onDragMove, { passive: true });
    window.addEventListener("touchmove", onDragMove, { passive: true });
    window.addEventListener("pointerup", onInteractEnd, { passive: true });
    window.addEventListener("pointercancel", onInteractEnd, { passive: true });
    window.addEventListener("touchend", onInteractEnd, { passive: true });

    return {
      applyPose,
      tightenUserBounds,
      transitionToUniformPose(fromPose, onComplete) {
        animatePoseTransition(fromPose, UNIFORM_POSE, POSE_TRANSITION_MS, {
          fadeShadowFromZero: true,
          tightenOnComplete: true,
          onComplete
        });
      },
      animateToPreset(targetPose) {
        const fromPose = readCurrentPose();
        animatePoseTransition(fromPose, targetPose, 300, {
          tightenOnComplete: true,
          onComplete: () => {
            if (stateObj.autoRotate && isVisibleFn() && !prefersReducedMotion()) {
              startRotationRamp(targetPose);
            }
          }
        });
      },
      startRotationRamp,
      pause() {
        stopPoseAnim();
        stopSpin();
      },
      resume() {
        if (!isDragging && stateObj.autoRotate && isVisibleFn() && !prefersReducedMotion()) {
          startRotationRamp();
        }
      },
      destroy() {
        destroyed = true;
        stopPoseAnim();
        stopSpin();
        window.clearTimeout(wheelTimer);
        viewer.removeEventListener("pointerdown", onInteractStart);
        viewer.removeEventListener("touchstart", onInteractStart);
        viewer.removeEventListener("keydown", onInteractStart);
        viewer.removeEventListener("wheel", onWheel);
        viewer.removeEventListener("camera-change", onCameraChangeSample);
        window.removeEventListener("pointermove", onDragMove);
        window.removeEventListener("touchmove", onDragMove);
        window.removeEventListener("pointerup", onInteractEnd);
        window.removeEventListener("pointercancel", onInteractEnd);
        window.removeEventListener("touchend", onInteractEnd);
      }
    };
  }

  function resetScanVisuals(photoWrap, modelWrap, beamEl) {
    if (photoWrap) {
      photoWrap.classList.remove("is-scanning");
      photoWrap.style.clipPath = "";
      photoWrap.style.transform = "";
    }
    if (modelWrap) {
      modelWrap.classList.remove("is-scanning");
      modelWrap.style.clipPath = "";
    }
    if (beamEl) {
      beamEl.classList.remove("is-down", "is-up");
      beamEl.style.opacity = "0";
      beamEl.style.transform = "translate3d(0, 0px, 0)";
    }
  }

  function runGoldenScanReveal({ stageEl, photoWrap, modelWrap, beamEl, onPhaseChange, onScanRevealComplete, onAllDone }) {
    let rafId = 0;
    let cancelled = false;
    let revealCommitted = false;

    const stageH = stageEl ? stageEl.clientHeight : 360;
    const travelPx = Math.max(1, stageH - 2);

    photoWrap.classList.add("is-scanning");
    photoWrap.classList.remove("is-faded");
    photoWrap.style.clipPath = "inset(0 0 0 0)";
    photoWrap.style.transform = "scale(1)";

    modelWrap.classList.add("is-scanning");
    modelWrap.classList.remove("is-ready");
    modelWrap.style.clipPath = "inset(100% 0 0 0)";

    if (beamEl) {
      beamEl.classList.remove("is-up");
      beamEl.classList.add("is-down");
      beamEl.style.opacity = "0";
      beamEl.style.transform = "translate3d(0, 0px, 0)";
    }

    const totalDownEnd = SCAN_ANTICIPATION_MS + SCAN_DOWN_MS;
    const totalUpEnd = totalDownEnd + SCAN_UP_MS;
    const totalEnd = totalUpEnd + SCAN_FADE_MS;
    let startTs = 0;
    let lastPhase = "anticipation";
    if (stageEl) {
      stageEl.__scanPhase = "anticipation";
      stageEl.__sawAnticipationScale = false;
    }
    if (typeof onPhaseChange === "function") onPhaseChange("anticipation");

    function step(now) {
      rafId = 0;
      if (cancelled) return;
      if (!startTs) startTs = now;
      const elapsed = now - startTs;

      if (elapsed < SCAN_ANTICIPATION_MS) {
        const t = Math.max(0, Math.min(1, elapsed / SCAN_ANTICIPATION_MS));
        const dip = 1 - 0.018 * (0.45 * (1 - t) + Math.sin(Math.PI * t));
        photoWrap.style.transform = `scale(${dip.toFixed(4)})`;
        if (stageEl && dip < 0.999) {
          stageEl.__sawAnticipationScale = true;
        }
        rafId = window.requestAnimationFrame(step);
        return;
      }

      photoWrap.style.transform = "";

      if (elapsed < totalDownEnd) {
        if (lastPhase !== "scan-down") {
          lastPhase = "scan-down";
          if (stageEl) stageEl.__scanPhase = "scan-down";
          if (typeof onPhaseChange === "function") onPhaseChange("scan-down");
          // One sound covers the whole sweep (down, up and fade); it only plays when a real scan runs.
          playSound("escaneo", { tag: "escaneo-3d" });
        }
        const t = Math.max(0, Math.min(1, (elapsed - SCAN_ANTICIPATION_MS) / SCAN_DOWN_MS));
        const p = 0.5 - 0.5 * Math.cos(Math.PI * t);
        const yPx = p * travelPx;
        if (beamEl) {
          beamEl.style.opacity = Math.min(1, (elapsed - SCAN_ANTICIPATION_MS) / 90).toFixed(3);
          beamEl.style.transform = `translate3d(0, ${yPx.toFixed(2)}px, 0)`;
        }
        rafId = window.requestAnimationFrame(step);
        return;
      }

      if (elapsed < totalUpEnd) {
        if (lastPhase !== "scan-up") {
          lastPhase = "scan-up";
          if (stageEl) stageEl.__scanPhase = "scan-up";
          if (typeof onPhaseChange === "function") onPhaseChange("scan-up");
        }
        const t = Math.max(0, Math.min(1, (elapsed - totalDownEnd) / SCAN_UP_MS));
        const p = 0.5 - 0.5 * Math.cos(Math.PI * t);
        const yPct = (1 - p) * 100;
        const yPx = (yPct / 100) * travelPx;

        modelWrap.style.clipPath = `inset(${yPct.toFixed(3)}% 0 0 0)`;
        photoWrap.style.clipPath = `inset(0 0 ${(100 - yPct).toFixed(3)}% 0)`;
        if (beamEl) {
          if (beamEl.classList.contains("is-down")) {
            beamEl.classList.remove("is-down");
            beamEl.classList.add("is-up");
          }
          beamEl.style.opacity = "1";
          beamEl.style.transform = `translate3d(0, ${yPx.toFixed(2)}px, 0)`;
        }
        rafId = window.requestAnimationFrame(step);
        return;
      }

      if (!revealCommitted) {
        revealCommitted = true;
        photoWrap.classList.remove("is-scanning");
        photoWrap.classList.add("is-faded");
        photoWrap.style.clipPath = "";
        photoWrap.style.transform = "";

        modelWrap.classList.remove("is-scanning");
        modelWrap.classList.add("is-ready");
        modelWrap.style.clipPath = "";

        if (typeof onScanRevealComplete === "function") {
          onScanRevealComplete();
        }
      }

      if (elapsed < totalEnd) {
        const t = Math.max(0, Math.min(1, (elapsed - totalUpEnd) / SCAN_FADE_MS));
        const fade = (1 - t) * (1 - t);
        if (beamEl) {
          beamEl.style.opacity = fade.toFixed(3);
          beamEl.style.transform = "translate3d(0, 0px, 0)";
        }
        rafId = window.requestAnimationFrame(step);
        return;
      }

      if (stageEl) stageEl.__scanPhase = "done";
      if (beamEl) {
        beamEl.classList.remove("is-down", "is-up");
        beamEl.style.opacity = "0";
      }
      if (typeof onAllDone === "function") {
        onAllDone();
      }
    }

    rafId = window.requestAnimationFrame(step);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      resetScanVisuals(photoWrap, modelWrap, beamEl);
    };
  }

  function syncRotateButtonUI(controlsEl, isRotating) {
    if (!controlsEl) return;
    const btn = controlsEl.querySelector('[data-viewer-action="toggle-rotate"]');
    if (!btn) return;
    const active = Boolean(isRotating && !prefersReducedMotion());
    btn.setAttribute("aria-pressed", String(active));
    btn.textContent = active ? "Pausar" : "Girar";
    btn.setAttribute(
      "aria-label",
      active ? "Pausar: detener giro automático en 3D" : "Girar: reanudar giro automático en 3D"
    );
    btn.disabled = prefersReducedMotion();
  }

  function dismissDragHints() {
    if (dragHintDismissed) return;
    dragHintDismissed = true;
    [showcaseDragHint, dialogDragHint].forEach((hintEl) => {
      if (!hintEl) return;
      hintEl.classList.add("is-dismissed");
      window.setTimeout(() => {
        hintEl.hidden = true;
      }, 280);
    });
  }

  function attachFirstDragListener(viewer) {
    if (!viewer) return;
    const onUse = () => dismissDragHints();
    viewer.addEventListener("pointerdown", onUse, { once: true, passive: true });
    viewer.addEventListener("touchstart", onUse, { once: true, passive: true });
    viewer.addEventListener("keydown", onUse, { once: true });
  }

  function bindViewerControls(controlsEl, getControllerFn, stateObj) {
    if (!controlsEl) return;
    syncRotateButtonUI(controlsEl, stateObj.autoRotate);

    controlsEl.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-viewer-action]");
      if (!btn) return;
      const controller = getControllerFn();
      if (!controller) return;

      const action = btn.getAttribute("data-viewer-action");
      playSound("roce");

      if (action === "front") {
        controller.animateToPreset({ ...UNIFORM_POSE, target: [...UNIFORM_POSE.target] });
      } else if (action === "top") {
        controller.animateToPreset({ ...TOP_POSE, target: [...TOP_POSE.target] });
      } else if (action === "toggle-rotate") {
        if (prefersReducedMotion()) return;
        stateObj.autoRotate = !stateObj.autoRotate;
        if (stateObj.autoRotate) {
          controller.startRotationRamp();
        } else {
          controller.pause();
        }
        syncRotateButtonUI(controlsEl, stateObj.autoRotate);
      }
    });
  }

  function prefetchRamoModel(ramo) {
    if (!ramo || !ramo.modelo3d) return false;
    if (navigator.connection && navigator.connection.saveData) return false;
    if (!modelViewerPromise) {
      loadModelViewerScript().catch(() => {});
    }
    if (preloadedGlbUrls.has(ramo.modelo3d)) return true;
    preloadedGlbUrls.add(ramo.modelo3d);
    fetch(ramo.modelo3d, { priority: "low" }).catch(() => {
      preloadedGlbUrls.delete(ramo.modelo3d);
    });
    return true;
  }

  function prefetchCatalogNeighbor(ramoId) {
    if (!catalog || catalog.length < 2) return;
    const idx = catalog.findIndex((r) => r.id === ramoId);
    if (idx === -1) return;
    for (let step = 1; step < catalog.length; step += 1) {
      const candidate = catalog[(idx + step) % catalog.length];
      if (candidate && candidate.modelo3d) {
        prefetchRamoModel(candidate);
        break;
      }
    }
  }

  function preloadNextShowcaseModel(currentId) {
    if (showcaseList.length < 2) return;
    if (navigator.connection && navigator.connection.saveData) return;
    const idx = showcaseList.findIndex((r) => r.id === currentId);
    if (idx === -1) return;
    prefetchRamoModel(showcaseList[(idx + 1) % showcaseList.length]);
  }

  function unmountShowcaseViewer() {
    showcaseLoadSeq += 1;
    pendingShowcaseReveal = null;
    if (showcaseScanCancel) {
      showcaseScanCancel();
      showcaseScanCancel = null;
    }
    if (showcaseController) {
      showcaseController.destroy();
      showcaseController = null;
    }
    showcaseModelSlot.innerHTML = "";
    showcaseModelWrap.classList.remove("is-ready", "is-exiting", "is-scanning");
    showcasePhotoWrap.classList.remove("is-faded", "is-scanning");
    resetScanVisuals(showcasePhotoWrap, showcaseModelWrap, showcaseScanBeam);
    if (showcaseControls) showcaseControls.hidden = true;
    if (showcaseDragHint) showcaseDragHint.hidden = true;
    showcaseStatus.hidden = true;
    showcaseStatus.textContent = "";
    showcasePhase = "idle";
  }

  /* ---------------- Nueva sección: Vitrina «Gíralo en 3D» (carga perezosa) ---------------- */
  function buildWhatsAppHref(nombre) {
    const message = `Hola, me interesa el ramo ${nombre}. ¿Me podrías dar información?`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function updateShowcaseMeta(ramo, announce = false) {
    activeShowcaseId = ramo.id;
    showcaseImg.src = ramo.foto;
    showcaseImg.alt = `Ramo ${ramo.nombre}: ${ramo.descripcion}`;
    showcaseStyle.textContent = ramo.estiloLabel;
    showcaseName.textContent = ramo.nombre;
    showcaseDesc.textContent = ramo.descripcion;
    showcaseJumbo.hidden = !ramo.tieneJumbo;
    showcaseWhatsapp.href = buildWhatsAppHref(ramo.nombre);

    showcaseThumbs.querySelectorAll(".showcase-thumb").forEach((btn) => {
      const active = btn.dataset.showcaseId === ramo.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (announce && showcaseAnnounceEl) {
      showcaseAnnounceEl.textContent = `Mostrando ramo ${ramo.nombre} en la vitrina 3D.`;
    }
  }

  async function mountShowcase3D(ramo) {
    if (!ramo || !ramo.modelo3d || dialogEl.open) return;

    const seq = ++showcaseLoadSeq;
    pendingShowcaseReveal = null;
    if (showcaseScanCancel) {
      showcaseScanCancel();
      showcaseScanCancel = null;
    }
    if (showcaseController) {
      showcaseController.destroy();
      showcaseController = null;
    }

    const hadVisibleModel = showcaseModelWrap.classList.contains("is-ready");
    showcasePhase = "loading";

    if (hadVisibleModel && !prefersReducedMotion()) {
      showcaseModelWrap.classList.remove("is-ready");
      showcaseModelWrap.classList.add("is-exiting");
      showcasePhotoWrap.classList.remove("is-faded");
      await new Promise((resolve) => window.setTimeout(resolve, 180));
      if (seq !== showcaseLoadSeq || dialogEl.open) return;
    }

    showcaseModelWrap.classList.remove("is-ready", "is-exiting", "is-scanning");
    showcasePhotoWrap.classList.remove("is-faded", "is-scanning");
    resetScanVisuals(showcasePhotoWrap, showcaseModelWrap, showcaseScanBeam);
    showcaseStatus.hidden = false;
    showcaseStatus.textContent = "Cargando vista 3D…";
    if (showcaseControls) showcaseControls.hidden = true;
    if (showcaseDragHint) showcaseDragHint.hidden = true;
    showcaseModelSlot.innerHTML = "";

    try {
      await loadModelViewerScript();
      if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;

      const shouldScan = !scannedRamoIds.has(ramo.id) && Boolean(ramo.encuadre) && !prefersReducedMotion();
      const viewer = createConfiguredModelViewer(ramo, shouldScan);
      const controller = createViewerMotionController(
        viewer,
        showcaseRotateState,
        () => showcaseInView && !dialogEl.open
      );
      showcaseController = controller;
      attachFirstDragListener(viewer);

      viewer.addEventListener("load", async () => {
        if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;

        const originPose = parseEncuadre(ramo.encuadre);
        if (shouldScan) {
          controller.applyPose(originPose);
        }
        await doubleRaf();
        if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;

        showcaseStatus.hidden = true;
        showcaseStatus.textContent = "";
        preloadedGlbUrls.add(ramo.modelo3d);
        preloadNextShowcaseModel(ramo.id);

        const finishRevealUI = () => {
          if (showcaseControls) {
            showcaseControls.hidden = false;
            syncRotateButtonUI(showcaseControls, showcaseRotateState.autoRotate);
          }
          if (showcaseDragHint && !dragHintDismissed) {
            showcaseDragHint.classList.remove("is-dismissed");
            showcaseDragHint.hidden = false;
          }
        };

        if (shouldScan) {
          const runRevealNow = () => {
            if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;
            pendingShowcaseReveal = null;
            scannedRamoIds.add(ramo.id);
            controller.applyPose(originPose);

            showcaseScanCancel = runGoldenScanReveal({
              stageEl: showcaseStage,
              photoWrap: showcasePhotoWrap,
              modelWrap: showcaseModelWrap,
              beamEl: showcaseScanBeam,
              onPhaseChange(phaseName) {
                if (seq === showcaseLoadSeq) showcasePhase = phaseName;
              },
              onScanRevealComplete() {
                if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;
                showcasePhase = "uniform-transition";
                finishRevealUI();
                controller.transitionToUniformPose(originPose, () => {
                  if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;
                  if (showcaseRotateState.autoRotate && showcaseInView && !prefersReducedMotion()) {
                    showcasePhase = "rotating";
                    controller.startRotationRamp(UNIFORM_POSE);
                  } else {
                    showcasePhase = "ready";
                  }
                });
              },
              onAllDone() {
                showcaseScanCancel = null;
              }
            });
          };

          if (showcaseStageVisible) {
            runRevealNow();
          } else {
            showcasePhase = "waiting-visible";
            pendingShowcaseReveal = runRevealNow;
          }
        } else {
          showcaseModelWrap.classList.add("is-ready");
          showcasePhotoWrap.classList.add("is-faded");
          finishRevealUI();
          if (showcaseRotateState.autoRotate && showcaseInView && !prefersReducedMotion()) {
            showcasePhase = "rotating";
            controller.startRotationRamp();
          } else {
            showcasePhase = "ready";
          }
        }
      });

      viewer.addEventListener("error", () => {
        if (seq !== showcaseLoadSeq) return;
        showcasePhase = "error";
        showcaseStatus.hidden = false;
        showcaseStatus.textContent = "Mostrando foto real (3D no disponible ahora).";
      });

      showcaseModelSlot.appendChild(viewer);
    } catch (_err) {
      if (seq !== showcaseLoadSeq) return;
      showcasePhase = "error";
      showcaseStatus.hidden = false;
      showcaseStatus.textContent = "Mostrando foto real (requiere conexión para 3D).";
    }
  }

  function initShowcase3D() {
    showcaseList = catalog.filter((r) => Boolean(r.modelo3d));
    if (showcaseList.length === 0 || !showcaseSection) return;

    bindViewerControls(
      showcaseControls,
      () => showcaseController,
      showcaseRotateState
    );

    showcaseSection.hidden = false;
    showcaseThumbs.innerHTML = "";

    const fragment = document.createDocumentFragment();
    showcaseList.forEach((ramo) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "showcase-thumb";
      btn.dataset.showcaseId = ramo.id;
      btn.setAttribute("aria-pressed", "false");

      const thumbImg = document.createElement("img");
      if ("IntersectionObserver" in window) {
        thumbImg.src = TRANSPARENT_PIXEL;
        thumbImg.dataset.src = ramo.foto;
      } else {
        thumbImg.src = ramo.foto;
      }
      thumbImg.alt = "";
      thumbImg.width = 76;
      thumbImg.height = 76;
      thumbImg.loading = "lazy";
      thumbImg.decoding = "async";

      const label = document.createElement("span");
      label.textContent = ramo.nombre;

      btn.append(thumbImg, label);
      btn.addEventListener("pointerenter", () => prefetchRamoModel(ramo), { passive: true });
      btn.addEventListener("click", () => {
        if (activeShowcaseId === ramo.id) return;
        playSound("roce");
        updateShowcaseMeta(ramo, true);
        if (showcaseLoadedOnce) {
          mountShowcase3D(ramo);
        }
      });
      fragment.appendChild(btn);
    });
    showcaseThumbs.appendChild(fragment);

    updateShowcaseMeta(showcaseList[0]);

    // Carga perezosa y pausa de render cuando sale de pantalla
    if ("IntersectionObserver" in window) {
      const showcaseObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            showcaseInView = entry.isIntersecting;
            const existingViewer = showcaseModelSlot.querySelector("model-viewer");

            if (entry.isIntersecting && !showcaseLoadedOnce) {
              showcaseLoadedOnce = true;
              showcaseThumbs.querySelectorAll("img[data-src]").forEach(hydrateCardImage);
              if (!dialogEl.open) {
                const current = showcaseList.find((r) => r.id === activeShowcaseId) || showcaseList[0];
                mountShowcase3D(current);
              }
            } else if (!entry.isIntersecting) {
              if (showcaseController) {
                showcaseController.pause();
              }
            } else if (entry.isIntersecting && showcaseLoadedOnce && !dialogEl.open) {
              if (!existingViewer) {
                const current = showcaseList.find((r) => r.id === activeShowcaseId) || showcaseList[0];
                mountShowcase3D(current);
              } else if (showcaseController && showcaseRotateState.autoRotate && !prefersReducedMotion() && !pendingShowcaseReveal && !showcaseScanCancel) {
                showcasePhase = "rotating";
                showcaseController.resume();
              }
            }
          });
        },
        { rootMargin: "140px 0px 140px 0px", threshold: 0.01 }
      );
      showcaseObserver.observe(showcaseSection);

      if (showcaseStage) {
        const stageObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              showcaseStageVisible = entry.isIntersecting;
              if (entry.isIntersecting && typeof pendingShowcaseReveal === "function" && !dialogEl.open) {
                const revealFn = pendingShowcaseReveal;
                pendingShowcaseReveal = null;
                revealFn();
              }
            });
          },
          { rootMargin: "0px", threshold: 0.25 }
        );
        stageObserver.observe(showcaseStage);
      }
    } else {
      showcaseStageVisible = true;
    }
  }

  /* ---------------- Detalle de ramo + visor 3D bajo demanda ---------------- */
  bindViewerControls(
    dialog3dControls,
    () => dialogController,
    dialogRotateState
  );

  function resetDialog3DView() {
    dialogLoadSeq += 1;
    if (dialogScanCancel) {
      dialogScanCancel();
      dialogScanCancel = null;
    }
    if (dialogController) {
      dialogController.destroy();
      dialogController = null;
    }
    dialog3dSlot.innerHTML = "";
    dialog3dWrap.classList.remove("is-ready", "is-scanning");
    dialog3dWrap.hidden = true;
    dialogPhotoWrap.classList.remove("is-faded", "is-scanning");
    dialogPhotoWrap.hidden = false;
    resetScanVisuals(dialogPhotoWrap, dialog3dWrap, dialogScanBeam);
    dialog3dStatus.hidden = true;
    dialog3dStatus.textContent = "";
    if (dialog3dControls) dialog3dControls.hidden = true;
    if (dialogDragHint) dialogDragHint.hidden = true;
    if (dialog3dCaption) dialog3dCaption.hidden = true;
    dialog3dToggle.setAttribute("aria-pressed", "false");
    dialog3dToggle.textContent = "Ver en 3D";
  }

  async function showDialog3DView(ramo) {
    if (!ramo || !ramo.modelo3d) return;

    const seq = ++dialogLoadSeq;
    // Un solo model-viewer activo a la vez: desmontar el de la vitrina si existía
    unmountShowcaseViewer();
    if (dialogScanCancel) {
      dialogScanCancel();
      dialogScanCancel = null;
    }
    if (dialogController) {
      dialogController.destroy();
      dialogController = null;
    }

    dialogPhotoWrap.hidden = false;
    dialogPhotoWrap.classList.remove("is-faded", "is-scanning");
    dialog3dWrap.classList.remove("is-ready", "is-scanning");
    resetScanVisuals(dialogPhotoWrap, dialog3dWrap, dialogScanBeam);
    dialog3dWrap.hidden = false;
    if (dialog3dCaption) dialog3dCaption.hidden = false;
    if (dialog3dControls) dialog3dControls.hidden = true;
    if (dialogDragHint) dialogDragHint.hidden = true;
    dialog3dToggle.setAttribute("aria-pressed", "true");
    dialog3dToggle.textContent = "Ver foto";
    dialog3dStatus.hidden = false;
    dialog3dStatus.textContent = "Cargando vista 3D…";
    dialog3dSlot.innerHTML = "";

    try {
      await loadModelViewerScript();
      if (seq !== dialogLoadSeq || !dialogEl.open || !currentRamo || currentRamo.id !== ramo.id || dialog3dWrap.hidden) {
        return;
      }

      const shouldScan = !scannedRamoIds.has(ramo.id) && Boolean(ramo.encuadre) && !prefersReducedMotion();
      const viewer = createConfiguredModelViewer(ramo, shouldScan);
      const controller = createViewerMotionController(
        viewer,
        dialogRotateState,
        () => dialogEl.open && !dialog3dWrap.hidden
      );
      dialogController = controller;
      attachFirstDragListener(viewer);

      viewer.addEventListener("load", async () => {
        if (seq !== dialogLoadSeq || !dialogEl.open || dialog3dWrap.hidden) return;
        const originPose = parseEncuadre(ramo.encuadre);
        if (shouldScan) {
          controller.applyPose(originPose);
        }
        await doubleRaf();
        if (seq !== dialogLoadSeq || !dialogEl.open || dialog3dWrap.hidden) return;

        dialog3dStatus.hidden = true;
        dialog3dStatus.textContent = "";

        const finishDialogUI = () => {
          if (dialog3dControls) {
            dialog3dControls.hidden = false;
            syncRotateButtonUI(dialog3dControls, dialogRotateState.autoRotate);
          }
          if (dialogDragHint && !dragHintDismissed) {
            dialogDragHint.classList.remove("is-dismissed");
            dialogDragHint.hidden = false;
          }
        };

        if (shouldScan) {
          scannedRamoIds.add(ramo.id);
          controller.applyPose(originPose);
          dialogScanCancel = runGoldenScanReveal({
            stageEl: dialogMediaStage,
            photoWrap: dialogPhotoWrap,
            modelWrap: dialog3dWrap,
            beamEl: dialogScanBeam,
            onScanRevealComplete() {
              if (seq !== dialogLoadSeq || !dialogEl.open || dialog3dWrap.hidden) return;
              finishDialogUI();
              controller.transitionToUniformPose(originPose, () => {
                if (seq !== dialogLoadSeq || !dialogEl.open || dialog3dWrap.hidden) return;
                if (dialogRotateState.autoRotate && !prefersReducedMotion()) {
                  controller.startRotationRamp(UNIFORM_POSE);
                }
              });
            },
            onAllDone() {
              dialogScanCancel = null;
            }
          });
        } else {
          dialog3dWrap.classList.add("is-ready");
          dialogPhotoWrap.classList.add("is-faded");
          finishDialogUI();
          if (dialogRotateState.autoRotate && !prefersReducedMotion()) {
            controller.startRotationRamp();
          }
        }
      });

      viewer.addEventListener("error", () => {
        if (seq !== dialogLoadSeq) return;
        dialog3dStatus.hidden = false;
        dialog3dStatus.textContent = "No se pudo cargar el modelo 3D en este momento.";
      });

      dialog3dSlot.appendChild(viewer);
    } catch (_err) {
      if (seq !== dialogLoadSeq) return;
      dialog3dStatus.hidden = false;
      dialog3dStatus.textContent = "No se pudo cargar el visor 3D (requiere conexión).";
    }
  }

  dialog3dToggle.addEventListener("click", () => {
    if (!currentRamo || !currentRamo.modelo3d) return;
    const is3DActive = dialog3dToggle.getAttribute("aria-pressed") === "true";
    // No button sound: the scan sweep plays its own sound when the bouquet is scanned for the first time.
    if (is3DActive) {
      resetDialog3DView();
    } else {
      showDialog3DView(currentRamo);
    }
  });

  function triggerDialogPetals(mood) {
    if (prefersReducedMotion() || !dialogPetalBurst) return;
    dialogPetalBurst.innerHTML = "";

    const palette = MOOD_PETALS[mood] || MOOD_PETALS.cream;
    const count = 8;

    const stageW = dialogPetalBurst.clientWidth || 360;

    for (let i = 0; i < count; i += 1) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 34");
      svg.setAttribute("width", String(12 + (i % 3) * 4));
      svg.setAttribute("height", String(18 + (i % 3) * 5));
      svg.classList.add("burst-petal");

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M12 1C19 7 23 16 20 25C18 32 14 33 12 33C10 33 6 32 4 25C1 16 5 7 12 1Z");
      path.setAttribute("fill", palette[i % palette.length]);
      svg.appendChild(path);
      dialogPetalBurst.appendChild(svg);

      const sx = Math.round(((8 + i * 11.5) / 100) * stageW);
      const driftX = (i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 8);
      const spin = (i % 2 === 0 ? 1 : -1) * (50 + i * 16);
      const duration = 1200 + (i % 4) * 240;
      const delay = i * 60;

      if (typeof svg.animate === "function") {
        const anim = svg.animate(
          [
            { opacity: 0, transform: `translate3d(${sx}px, 0px, 0) rotate(0deg) scale(0.9)` },
            { opacity: 0.62, transform: `translate3d(${sx + driftX * 0.55}px, 68px, 0) rotate(${spin * 0.25}deg) scale(1.03)`, offset: 0.25 },
            { opacity: 0.52, transform: `translate3d(${sx + driftX * 0.25}px, 148px, 0) rotate(${spin * 0.65}deg) scale(1)`, offset: 0.58 },
            { opacity: 0.26, transform: `translate3d(${sx + driftX * 1.15}px, 224px, 0) rotate(${spin * 0.9}deg) scale(0.92)`, offset: 0.85 },
            { opacity: 0, transform: `translate3d(${sx + driftX}px, 276px, 0) rotate(${spin}deg) scale(0.84)` }
          ],
          { duration, delay, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
        anim.onfinish = () => svg.remove();
      } else {
        svg.remove();
      }
    }
  }

  function populateDialog(ramo) {
    currentRamo = ramo;
    resetDialog3DView();
    dialogImg.src = ramo.foto;
    dialogImg.alt = `Ramo ${ramo.nombre}: ${ramo.descripcion}`;
    dialogStyle.textContent = ramo.estiloLabel;
    dialogTitle.textContent = ramo.nombre;
    dialogDesc.textContent = ramo.descripcion;
    dialogJumbo.hidden = !ramo.tieneJumbo;
    dialog3dToggle.hidden = !ramo.modelo3d;
    dialogWhatsapp.href = buildWhatsAppHref(ramo.nombre);
    document.body.setAttribute("data-mood", ramo.mood);
  }

  function openRamoDetail(ramo, triggerEl) {
    lastTriggerEl = triggerEl || document.activeElement;
    prefetchRamoModel(ramo);
    prefetchCatalogNeighbor(ramo.id);
    const sourceImg = triggerEl ? triggerEl.querySelector("img") : null;

    if (showcaseController) {
      showcaseController.pause();
    }
    playSound("roce-amplio", { tag: "detalle-ramo" });

    const canUseViewTransition =
      typeof document.startViewTransition === "function" &&
      !prefersReducedMotion() &&
      sourceImg;

    if (canUseViewTransition) {
      sourceImg.style.viewTransitionName = "ramo-photo";
      startMacaViewTransition(() => {
        sourceImg.style.viewTransitionName = "";
        populateDialog(ramo);
        dialogImg.style.viewTransitionName = "ramo-photo";
        if (!dialogEl.open) dialogEl.showModal();
        document.body.classList.add("is-dialog-open");
      }, () => {
        dialogImg.style.viewTransitionName = "";
        triggerDialogPetals(ramo.mood);
        if (dialogCloseBtn) dialogCloseBtn.focus({ preventScroll: true });
      });
    } else {
      populateDialog(ramo);
      if (!dialogEl.open) dialogEl.showModal();
      document.body.classList.add("is-dialog-open");
      triggerDialogPetals(ramo.mood);
      if (dialogCloseBtn) dialogCloseBtn.focus({ preventScroll: true });
    }
  }

  function restoreShowcaseAfterDialog() {
    if (document.body.getAttribute("data-active-view") !== "home") return;
    if (!showcaseInView || !showcaseLoadedOnce) return;
    const existing = showcaseModelSlot.querySelector("model-viewer");
    if (!existing) {
      const current = showcaseList.find((r) => r.id === activeShowcaseId) || showcaseList[0];
      if (current) mountShowcase3D(current);
    } else if (showcaseController && showcaseRotateState.autoRotate && !prefersReducedMotion() && !pendingShowcaseReveal && !showcaseScanCancel) {
      showcasePhase = "rotating";
      showcaseController.resume();
    }
  }

  function closeRamoDetail() {
    if (!dialogEl.open) return;

    resetDialog3DView();
    if (dialogPetalBurst) dialogPetalBurst.innerHTML = "";
    document.body.classList.remove("is-dialog-open");

    const targetImg =
      lastTriggerEl && document.contains(lastTriggerEl)
        ? lastTriggerEl.querySelector("img")
        : null;

    const canUseViewTransition =
      typeof document.startViewTransition === "function" &&
      !prefersReducedMotion() &&
      targetImg;

    if (canUseViewTransition) {
      dialogImg.style.viewTransitionName = "ramo-photo";
      startMacaViewTransition(() => {
        dialogImg.style.viewTransitionName = "";
        dialogEl.close();
        currentRamo = null;
        document.body.setAttribute("data-mood", "");
        targetImg.style.viewTransitionName = "ramo-photo";
      }, () => {
        targetImg.style.viewTransitionName = "";
        restoreShowcaseAfterDialog();
        if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
          lastTriggerEl.focus();
        }
      });
    } else {
      dialogEl.close();
      currentRamo = null;
      document.body.setAttribute("data-mood", "");
      restoreShowcaseAfterDialog();
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
        lastTriggerEl.focus();
      }
    }
  }

  dialogCloseBtn.addEventListener("click", closeRamoDetail);
  dialogEl.addEventListener("click", (event) => {
    if (event.target === dialogEl) closeRamoDetail();
  });
  dialogEl.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeRamoDetail();
  });

  /* ---------------- Clic en los 3 ramos recortados del hero ---------------- */
  document.querySelectorAll("[data-open-ramo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-open-ramo");
      const found = catalog.find((r) => r.id === id);
      if (found) openRamoDetail(found, btn);
    });
  });

  /* ---------------- Parallax 2 capas en hero + pétalos con velocidad de scroll ---------------- */
  function setupScrollMotion() {
    if (prefersReducedMotion()) return;

    const petals = Array.from(document.querySelectorAll(".petal"));
    const heroLayerLeft = document.querySelector(".hero-layer-left");
    const heroLayerCenter = document.querySelector(".hero-layer-center");
    const heroLayerRight = document.querySelector(".hero-layer-right");
    const baseRotations = [24, -36, 42, -18, 15];

    let lastY = window.scrollY;
    let lagY = lastY;
    let smoothedVelocity = 0;
    let rafId = 0;

    function updateFrame() {
      rafId = 0;
      if (prefersReducedMotion()) return;

      const y = window.scrollY;
      if (document.body.dataset.activeView === "como-pedir") {
        lastY = lagY = y;
        smoothedVelocity = 0;
        return;
      }
      const rawVel = Math.max(-45, Math.min(45, y - lastY));
      lastY = y;
      smoothedVelocity = smoothedVelocity * 0.8 + rawVel * 0.2;
      lagY += (y - lagY) * 0.16;
      const settleGap = y - lagY;

      // Parallax de 2 capas en el trío del hero (se separa un poco y escala levemente)
      const heroProgress = Math.max(0, Math.min(1, y / 520));
      if (heroLayerLeft) {
        const tx = -(heroProgress * 18);
        const ty = -(heroProgress * 10);
        heroLayerLeft.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
      if (heroLayerRight) {
        const tx = heroProgress * 18;
        const ty = -(heroProgress * 10);
        heroLayerRight.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      }
      if (heroLayerCenter) {
        const ty = -(heroProgress * 16);
        const scale = 1 + heroProgress * 0.04;
        heroLayerCenter.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
      }

      // Pétalos con continuación (follow-through) y ligera trayectoria curva
      const boost = document.body.dataset.afternoonMotion === "on" ? 1.55 : 1;
      petals.forEach((petal, idx) => {
        const speed = parseFloat(petal.dataset.speed || "0.05");
        const lagOffset = Math.max(-22, Math.min(22, settleGap * (0.04 + speed * 0.85))) * boost;
        const offsetY = lagY * speed * boost + lagOffset;
        const arcPhase = lagY * 0.012 + idx * 1.1;
        const driftX = smoothedVelocity * (idx % 2 === 0 ? 0.55 : -0.55) * boost + Math.sin(arcPhase) * (boost > 1 ? 6.5 : 3.5);
        const rot = baseRotations[idx % baseRotations.length] + lagY * speed * 0.08 * boost + smoothedVelocity * 0.35 * boost + lagOffset * 0.3;
        petal.style.transform = `translate3d(${driftX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      });

      if (Math.abs(smoothedVelocity) > 0.25 || Math.abs(settleGap) > 0.6) {
        rafId = window.requestAnimationFrame(updateFrame);
      } else {
        smoothedVelocity = 0;
        lagY = y;
      }
    }

    window.addEventListener(
      "scroll",
      () => {
        if (document.body.dataset.activeView === "como-pedir") return;
        if (!rafId) {
          rafId = window.requestAnimationFrame(updateFrame);
        }
      },
      { passive: true }
    );
  }

  /* ---------------- Animación de apertura y recarga (no bloqueante, cero sonido) ---------------- */
  const introState = {
    mode: "skip",
    active: false,
    skipped: false
  };

  function initEntryIntro() {
    if (window.__macaIntroFailsafe) {
      window.clearTimeout(window.__macaIntroFailsafe);
      window.__macaIntroFailsafe = 0;
    }

    const rootEl = document.documentElement;
    const mode = rootEl.dataset.intro || "";
    introState.mode = mode || "skip";
    introState.active = Boolean(mode);
    introState.skipped = false;

    let endTimer = 0;
    let skipTimer = 0;

    function cleanupVars() {
      rootEl.style.removeProperty("--intro-logo-x");
      rootEl.style.removeProperty("--intro-logo-y");
      rootEl.style.removeProperty("--intro-logo-scale");
      rootEl.style.removeProperty("--intro-logo-w");
    }

    function detachSkipListeners() {
      window.removeEventListener("pointerdown", onInteract, true);
      window.removeEventListener("touchstart", onInteract, true);
      window.removeEventListener("wheel", onInteract, true);
      window.removeEventListener("keydown", onInteract, true);
      window.removeEventListener("scroll", onScrollSkip, true);
    }

    function clearIntroNow() {
      window.clearTimeout(endTimer);
      window.clearTimeout(skipTimer);
      detachSkipListeners();
      delete rootEl.dataset.intro;
      delete rootEl.dataset.introSkip;
      cleanupVars();
      introState.active = false;
    }

    function fastForwardIntro() {
      if (!introState.active || introState.skipped) return;
      introState.skipped = true;
      window.clearTimeout(endTimer);
      detachSkipListeners();
      rootEl.dataset.introSkip = "true";
      skipTimer = window.setTimeout(clearIntroNow, 120);
    }

    function onInteract() {
      fastForwardIntro();
    }

    function onScrollSkip() {
      if (window.scrollY > 4) {
        fastForwardIntro();
      }
    }

    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        clearIntroNow();
      }
    });

    if (!mode) return;

    const targetEndMs = mode === "full" ? 1240 : mode === "short" ? 530 : 230;
    const remainingMs = Math.max(60, Math.round(targetEndMs - (window.performance && performance.now ? performance.now() : 0)));
    endTimer = window.setTimeout(clearIntroNow, remainingMs);

    window.addEventListener("pointerdown", onInteract, { capture: true, passive: true });
    window.addEventListener("touchstart", onInteract, { capture: true, passive: true });
    window.addEventListener("wheel", onInteract, { capture: true, passive: true });
    window.addEventListener("keydown", onInteract, { capture: true });
    window.addEventListener("scroll", onScrollSkip, { capture: true, passive: true });
  }

  /* ---------------- Arranque ---------------- */
  async function init() {
    initEntryIntro();
    initSoundControl();
    catalog = await loadCatalog();
    updateFilterCounts();
    buildInitialCatalog();
    initShowcase3D();
    setupStorySections();
    setupScrollMotion();

    // Aparición progresiva también en pasos y zonas
    setupRevealObserver(Array.from(document.querySelectorAll(".steps-list .step-card, .zones-panel")));
  }

  window.MacaApp = {
    WHATSAPP_NUMBER,
    playSound,
    scrollSoundsEnabled: () => soundEnabled,
    playScrollCue,
    playPencilGrain,
    updateScrollBreeze,
    stopScrollBreeze,
    getSoundEventLog: () => soundEventLog.slice(),
    clearSoundEventLog: () => { soundEventLog.length = 0; },
    getSoundDuckGain: () => (breezeDuckBus ? breezeDuckBus.gain.value : 1),
    launchWhatsAppPetal,
    prefersReducedMotion,
    hasFinePointer,
    attachCardTilt,
    setupRevealObserver,
    unmountShowcaseViewer,
    restoreShowcaseAfterDialog,
    selectShowcaseRamo(id) {
      const target = showcaseList.find((r) => r.id === id);
      if (!target) return false;
      updateShowcaseMeta(target, true);
      if (showcaseLoadedOnce) {
        mountShowcase3D(target);
      }
      return true;
    },
    getShowcaseState() {
      return {
        activeId: activeShowcaseId,
        phase: showcasePhase,
        scannedIds: Array.from(scannedRamoIds),
        inView: showcaseInView,
        stageVisible: showcaseStageVisible
      };
    },
    getIntroState() {
      return { ...introState };
    },
    getPrefetchedModels() {
      return Array.from(preloadedGlbUrls);
    },
    prefetchRamoModel,
    getScrollCallbacks: null
  };

  init();
})();
