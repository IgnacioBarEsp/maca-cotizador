/*
 * MACA D'tallitos florales — Fase 4 (JavaScript vanilla, sin frameworks)
 * - Aparición rápida progresiva (rootMargin +220px, <=360ms, sin ocultar si falla JS)
 * - Historia de fondo por sección + parallax 2 capas en hero + pétalos con velocidad de scroll
 * - Filtros con animación FLIP (View Transitions API + respaldo FLIP manual)
 * - Inclinación 3D sutil (máx. 6°) + brillo dorado en puntero fino
 * - Vitrina «Gíralo en 3D» con carga perezosa desde modelos3d.json y giro completo 360°
 * - Sonidos orgánicos de florería (kit Web Audio en assets/sonidos/kit/)
 * - Pétalo volador al tocar WhatsApp (Web Animations API)
 */

(() => {
  "use strict";

  // Número real de WhatsApp de MACA D'tallitos florales (351 203 5945)
  const WHATSAPP_NUMBER = "523512035945";
  const SOUND_STORAGE_KEY = "maca_landing_sound_v1";
  // Alojados en vendor/ con la versión en la ruta (X-02, #247): sin scripts de un CDN de terceros.
  const MODEL_VIEWER_SRC = "vendor/model-viewer-4.0.0/model-viewer.min.js";
  const FOTO_A_3D_SRC = "foto-a-3d.js?v=20261222una";
  const DRACO_DECODER_SRC = new URL("vendor/three-0.174.0/draco/gltf/", document.baseURI).href;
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
    { id: "lyla", nombre: "Lyla", fotoNormalizada: "assets/ramos-norm/lyla-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "alexia", nombre: "Alexia", fotoNormalizada: "assets/ramos-norm/alexia-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "yudith", nombre: "Yudith", fotoNormalizada: "assets/ramos-norm/yudith-v2.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "favorito", nombre: "Favorito", fotoNormalizada: "assets/ramos-norm/favorito-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "dany", nombre: "Dany", fotoNormalizada: "assets/ramos-norm/dany-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "joyce", nombre: "Joyce", fotoNormalizada: "assets/ramos-norm/joyce-v2.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "carla", nombre: "Carla", fotoNormalizada: "assets/ramos-norm/carla-v2.webp", tecnica: "Ramo redondo con dobles rectangulo", tieneJumbo: false },
    { id: "roses-y-lilys", nombre: "Roses y Lilys", fotoNormalizada: "assets/ramos-norm/roses-y-lilys-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "docena-de-rosas", nombre: "Docena de rosas", fotoNormalizada: "assets/ramos-norm/docena-de-rosas-v2.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "scarlett", nombre: "Scarlett", fotoNormalizada: "assets/ramos-norm/scarlett-v2.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "zugey", nombre: "Zugey", fotoNormalizada: "assets/ramos-norm/zugey-v2.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "alessandro", nombre: "Alessandro", fotoNormalizada: "assets/ramos-norm/alessandro-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "evy", nombre: "Evy", fotoNormalizada: "assets/ramos-norm/evy.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "berenice", nombre: "Berenice", fotoNormalizada: "assets/ramos-norm/berenice-v3.webp", tecnica: "Bouquet abierto", tieneJumbo: false },
    { id: "aurora", nombre: "Aurora", fotoNormalizada: "assets/ramos-norm/aurora-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "maite", nombre: "Maite", fotoNormalizada: "assets/ramos-norm/maite-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "frida", nombre: "Frida", fotoNormalizada: "assets/ramos-norm/frida-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "gerberas-pastel", nombre: "Gerberas pastel", fotoNormalizada: "assets/ramos-norm/gerberas-pastel-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "gerberas-redondo", nombre: "Gerberas redondo", fotoNormalizada: "assets/ramos-norm/gerberas-redondo.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "gerbera-corazn", nombre: "Gerbera corazón", fotoNormalizada: "assets/ramos-norm/gerbera-corazn.webp", tecnica: "Ramo con base de cartón o unicel", tieneJumbo: false },
    { id: "noche-estrellada", nombre: "Noche estrellada", fotoNormalizada: "assets/ramos-norm/noche-estrellada-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false },
    { id: "mary", nombre: "Mary", fotoNormalizada: "assets/ramos-norm/mary-v2.webp", tecnica: "Ramo redondo", tieneJumbo: false }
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
  const showcaseSello = document.getElementById("showcase-sello");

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
  // Tanda 2 (10 dic): el letrero de carga, fuera del ramo.
  if (dialog3dStatus) document.querySelector("#ramo-dialog .dialog-3d-fila")?.prepend(dialog3dStatus);
  if (showcaseStatus) document.querySelector("#vitrina-3d .showcase-stage-col > .dialog-3d-caption")?.before(showcaseStatus);
  // Tanda 2 (10 dic): «Cargando vista 3D…» solo para el lector de pantalla; los errores sí se ven.
  [showcaseStatus, dialog3dStatus].forEach((el) => {
    if (!el) return;
    const marcar = () => el.classList.toggle("is-cargando", /^Cargando/.test(el.textContent.trim()));
    new MutationObserver(marcar).observe(el, { childList: true, characterData: true, subtree: true });
    marcar();
  });
  const dialog3dToggle = document.getElementById("dialog-3d-toggle");
  const dialogStyle = document.getElementById("dialog-style");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogDesc = document.getElementById("dialog-desc");
  const dialogJumbo = document.getElementById("dialog-jumbo");
  const dialogPrices = document.getElementById("dialog-prices");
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
  const SCAN_POSE_OVERLAP_MS = 475;
  const SCAN_POSE_DURATION_MS = 1480;
  const SCAN_MAX_FRAME_MS = 105;
  // De la foto al 3D (#675): la foto se releva y se ladea como tarjeta, la luz se abre desde el centro y levanta las flores, y
  // el giro sigue de largo.
  // En ms: cuánto dura el relevo de la foto, cuándo salen la luz y su sonido (la luz se alcanza a ver unos 0.1 s después), cuándo
  // empieza el ladeo (con la foto ya retirada) y cuánto dura la cámara.
  const REVELA_TIEMPOS = { relevo: 140, luzDesde: 240, sonido: 340, ladeo: 220, camara: 2180 };
  // Con un clic no hay viaje que acompañar (#685): la luz entra ya empezada, para asomar en cuanto el 3D tapa la foto.
  const REVELA_AL_CLIC = { relevo: 60, luzDesde: -90, sonido: 60, ladeo: 180, camara: 1850 };
  const REVELA_LUZ_MS = 1140;
  const REVELA_ASIENTO_MS = 520;
  const REVELA_LADEO_DEG = 13;
  const ROTATE_RAMP_MS = 1200;
  const ROTATE_DEG_PER_SEC = 18;
  const GIRO_EN_MARCHA = { omegaTheta: (ROTATE_DEG_PER_SEC * Math.PI) / 180, omegaPhi: 0 };

  let catalog = [];
  let modelos3dMap = {};
  let showcaseList = [];
  // L-05 (nube, 13 dic): modos de «Gíralo en 3D» que MACA elige en ramos.json → "vitrina3d" (ver vitrina-modos.js).
  let vitrina3dConfig = null;
  let showcaseModo = { destacado: "fijo", navegacion: "solo", destacadoId: "", sello: "", origen: "exhibicion" };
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
    return KIT_MOMENTS[key] ? key : "";
  }

  function getUniqueMomentFiles(momentKey) {
    return KIT_MOMENTS[momentKey]?.files || [];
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
    if (!soundEnabled || document.hidden || (!fromToggle && !soundGestureSeen)) return false;
    if (!createAudioGraph()) return false;

    if (!soundsPreloaded) {
      soundsPreloaded = true;
      const urls = [];
      Object.keys(KIT_MOMENTS).forEach((momentKey) => {
        getUniqueMomentFiles(momentKey).forEach((file) => {
          urls.push(getAudioUrl(momentKey, file));
        });
      });
      const pump = () => {
        if (!soundEnabled || !audioCtx || !urls.length) return;
        const batch = urls.splice(0, 8);
        batch.forEach((u) => decodeMomentFile(u));
        if (urls.length) window.setTimeout(pump, 60);
      };
      if (typeof window.requestIdleCallback === "function") {
        window.requestIdleCallback(pump, { timeout: 300 });
      } else {
        window.setTimeout(pump, 40);
      }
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
    // L-04: los granos del lápiz se guardan para cortarlos cuando la flecha deja de dibujarse (stopPencilGrains).
    const pencilVoice = opts.tag === "lapiz-granular" ? { voice, gainNode } : null;
    if (pencilVoice) pencilVoices.add(pencilVoice);
    voice.onended = () => {
      if (pencilVoice) pencilVoices.delete(pencilVoice);
      voice.disconnect();
      gainNode.disconnect();
    };
    voice.start(start);
    return true;
  }

  const pencilVoices = new Set();

  // L-04 (13 dic): la flecha se detuvo o llegó a la punta; el grano que seguía (dura 232 ms) se apaga en 40 ms
  // para que el sonido termine con el trazo y no después.
  function stopPencilGrains() {
    if (!audioCtx || !pencilVoices.size) return;
    const now = audioCtx.currentTime;
    pencilVoices.forEach(({ voice, gainNode }) => {
      try {
        gainNode.gain.cancelScheduledValues(now);
        gainNode.gain.setValueAtTime(Math.max(0.0001, gainNode.gain.value), now);
        gainNode.gain.linearRampToValueAtTime(0.0001, now + 0.04);
        voice.stop(now + 0.05);
      } catch (_err) {}
    });
    pencilVoices.clear();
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
    window.setTimeout(() => {
      try { state.envGain.disconnect(); } catch (_err) {}
    }, 420);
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
      if (document.hidden) {
        stopScrollBreeze();
        showcaseController?.pause();
        dialogController?.pause();
      } else if (dialogEl?.open && !dialog3dWrap.hidden) {
        dialogController?.resume();
      } else if (showcaseInView && !dialogEl?.open && !pendingShowcaseReveal && !showcaseScanCancel) {
        showcaseController?.resume();
      }
    });
    // Microdetalle WhatsApp: pétalo volador hacia arriba + sonido liston
    document.querySelectorAll("[data-whatsapp-cta]").forEach((link) => {
      link.addEventListener("click", (event) => {
        playSound("liston", { tag: "whatsapp-cta" });
        launchWhatsAppPetal(event.currentTarget);
      });
    });
    // Luz de tarde (#142): luz-de-tarde.js toma el control de la música con este puente.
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

  // Producción (10 dic): en el celular el ramo 3D usa la copia con texturas más ligeras (3d-fuente/versiones_movil.py);
  // a 330 px se ve igual y pesa casi la mitad. Tableta y computadora siguen con la original.
  const MODELO_MOVIL = window.matchMedia("(max-width: 679px)").matches;
  function modeloParaPantalla(url) {
    return MODELO_MOVIL && url ? url.replace(/(^|\/)3d-web-v2\/(?!movil\/)/, "$13d-web-v2/movil/") : url;
  }

  // El modelo 3D de un ramo sale de modelos3d.json, que llega aparte: el catálogo se pinta sin esperarlo (#269).
  function modeloDeRamo(modelosMap, id) {
    const rawEntry = modelosMap ? modelosMap[id] : null;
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
    return { modelo3d: modeloParaPantalla(rawModel), encuadre };
  }

  function enrichRamos(rawList, modelosMap) {
    return rawList.map((item) => {
      const polish = POLISHED_COPY[item.id] || {};
      const estiloKey = classifyStyle(item.tecnica);
      const fotoUniforme = item.fotoNormalizada || item.foto || "";
      const { modelo3d, encuadre } = modeloDeRamo(modelosMap, item.id);
      const descripcion = item.publicado
        ? (item.descripcion || "")
        : (polish.descripcion || item.descripcion || "");
      return {
        id: item.id,
        nombre: item.nombre,
        foto: fotoUniforme,
        tecnica: item.tecnica || "Ramo",
        estiloKey,
        estiloLabel: item.publicado ? (item.tecnica || "Ramo") : (polish.estilo || item.tecnica || "Ramo"),
        descripcion,
        tieneJumbo: Boolean(item.tieneJumbo),
        modelo3d,
        encuadre,
        vitrina: item.vitrina === true, // RT-C07 (10 dic): la vitrina abre en este ramo aunque no sea el primero.
        mood: polish.mood || "cream",
        precios: item.precios || null,
        fotoRespaldo: item.fotoRespaldo || ""
      };
    });
  }

  // Las tarjetas guardan el mismo objeto de cada ramo, así que basta completarlo cuando llega modelos3d.json.
  function aplicarModelos(lista, modelosMap) {
    for (const ramo of lista) Object.assign(ramo, modeloDeRamo(modelosMap, ramo.id));
  }

  const catalogById = new Map();
  const showcaseById = new Map();

  // Tope de cada espera (#269): si un archivo no responde, el catálogo sigue con lo que hay en vez de cargar sin fin.
  const CATALOGO_ESPERA_MS = 8000;

  async function fetchConTope(url, ms) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), ms) : 0;
    try {
      const response = await fetch(url, controller ? { signal: controller.signal } : undefined);
      if (!response.ok) return null;
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  function paginaDatos117() {
    return window.MacaPaginaDatos || null;
  }

  function ponerTextoPagina117(elemento, valor) {
    const api = paginaDatos117();
    if (api && typeof api.ponerTexto === "function") return api.ponerTexto(elemento, valor);
    elemento.textContent = valor === undefined || valor === null ? "" : String(valor);
    return elemento;
  }

  function formatoPrecioPagina117(cents) {
    const api = paginaDatos117();
    if (api && typeof api.formatoPrecio === "function") return api.formatoPrecio(cents);
    const pesos = cents / 100;
    return "$" + pesos.toLocaleString("es-MX", { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  }

  function rutaImagenPagina117(llave) {
    const api = paginaDatos117();
    if (api && typeof api.rutaImagen === "function") return api.rutaImagen(llave);
    return "/datos/img/" + llave;
  }

  async function cargarPaginaPublicada117() {
    const api = paginaDatos117();
    if (!api || typeof api.cargarPagina !== "function") return null;
    try {
      return await api.cargarPagina();
    } catch (_err) {
      return null;
    }
  }

  // Con la respuesta pública válida: ordena y completa ramos por slug, oculta los no publicados y arma tarjetas nuevas
  // (pagina-datos.js, combinarRamos). Un grupo Ramos guardado y vacío también oculta el paquete; sin señal lo conserva.
  function aplicarPaginaPublicada117(rawRamos, pagina) {
    const api = paginaDatos117();
    if (!pagina || !api || typeof api.combinarRamos !== "function") return { raw: rawRamos, modelosExtra: {}, vitrinaId: null };
    return api.combinarRamos(rawRamos, pagina);
  }

  // Una foto de /datos/img que no carga vuelve a la del paquete (pagina-datos.js, respaldoDeImagen).
  function marcarRespaldo117(img, ramo) {
    if (ramo && ramo.fotoRespaldo) img.dataset.respaldo117 = ramo.fotoRespaldo;
    else delete img.dataset.respaldo117;
  }

  function aplicarNosotrasEnInicio117(pagina) {
    const key = pagina && pagina.nosotras ? pagina.nosotras["las-dos"] : null;
    if (!key) return;
    const img = document.querySelector("#home-nosotras img.maca-team-photo");
    if (!img) return;
    const local = img.getAttribute("data-src") || img.getAttribute("src") || "";
    for (const attr of ["data-src", "data-srcset", "data-sizes", "srcset", "sizes"]) img.removeAttribute(attr);
    if (local && !local.startsWith("data:") && !local.includes("/datos/img/")) img.dataset.respaldo117 = local;
    if (pagina.alts && pagina.alts[key]) img.alt = pagina.alts[key];
    img.src = rutaImagenPagina117(key);
  }

  async function loadModelos3dMap() {
    try {
      const data = await fetchConTope("modelos3d.json?v=20261222una", CATALOGO_ESPERA_MS);
      return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch (_err) {
      return {};
    }
  }

  async function loadRawRamos() {
    try {
      const data = await fetchConTope("ramos.json?v=20261222foto", CATALOGO_ESPERA_MS);
      vitrina3dConfig = data && data.vitrina3d && typeof data.vitrina3d === "object" ? data.vitrina3d : null;
      // Un ramo con "habilitado": false no sale en el catálogo ni en «Gíralo en 3D» (Ignacio, 10 dic).
      const visibles = data && Array.isArray(data.ramos) ? data.ramos.filter((r) => r && r.habilitado !== false) : [];
      return visibles.length > 0 ? visibles : FALLBACK_RAMOS;
    } catch (_err) {
      return FALLBACK_RAMOS;
    }
  }

  // Lo único que llena catalogById, del que leen los ramos del hero ([data-open-ramo]) y la ficha: toda lista nueva del
  // catálogo pasa por aquí (B1 de #565).
  function ponerCatalogo(enriched) {
    catalog = enriched;
    catalogById.clear();
    for (const ramo of enriched) catalogById.set(ramo.id, ramo);
    return enriched;
  }

  // Llena catalogById con el paquete en cuanto llega ramos.json, sin esperar a Mi página (B1), pero no pinta: la
  // cuadrícula sigue con su esqueleto (N1). Devuelve la lista cruda para aplicar Mi página antes de pintar.
  async function loadCatalog() {
    const rawRamos = await loadRawRamos();
    ponerCatalogo(enrichRamos(rawRamos, modelos3dMap));
    return rawRamos;
  }

  // Con respuesta autoritativa de ramos, el hero fijo solo conserva los ramos que siguen publicados en la lista final:
  // oculta botón, foto, nombre y aria «Ver detalle» de Evy, Frida o Scarlett si no están. Sin señal, respuesta vieja
  // vacía o backend caído no toca el hero estático. No agrega imágenes ni texto: la navegación sigue en «Ver ramos».
  function aplicarHeroPublicado117(pagina, ramosFinales) {
    if (!pagina || pagina.portada) return; // Con «Tu portada» elegida, sus tres lugares los llena pintarPortada117.
    const api = paginaDatos117();
    const autoritativo = api && typeof api.grupoPublicado === "function" && api.grupoPublicado(pagina, "ramos");
    const entradas = Array.isArray(pagina.ramos) ? pagina.ramos : [];
    if (!autoritativo && entradas.length === 0) return;
    const visibles = new Set((Array.isArray(ramosFinales) ? ramosFinales : [])
      .map((ramo) => ramo && ramo.id)
      .filter(Boolean));
    document.querySelectorAll("[data-open-ramo]").forEach((btn) => {
      const id = typeof btn.getAttribute === "function" ? btn.getAttribute("data-open-ramo") : null;
      const oculto = !visibles.has(id);
      btn.hidden = oculto;
      if (typeof btn.setAttribute === "function") {
        if (oculto) btn.setAttribute("hidden", "");
        else if (typeof btn.removeAttribute === "function") btn.removeAttribute("hidden");
      }
      if (!oculto) return;
      if (typeof btn.removeAttribute === "function") btn.removeAttribute("aria-label");
      const imagenes = typeof btn.querySelectorAll === "function"
        ? Array.from(btn.querySelectorAll("img"))
        : Array.isArray(btn.children)
          ? btn.children.filter((hijo) => String(hijo.tagName || "").toUpperCase() === "IMG")
          : [];
      for (const img of imagenes) {
        if (typeof img.removeAttribute === "function") {
          img.removeAttribute("alt");
          img.removeAttribute("src");
          img.removeAttribute("srcset");
          img.removeAttribute("sizes");
        }
      }
    });
  }

  // Los ramos de la portada son recortes sin fondo. Una foto con fondo se saldría del arco: se nota en sus dos esquinas de
  // arriba, que en un recorte son transparentes, y va dentro de un arco como el de la portada.
  function esFotoConFondo117(img) {
    try {
      const lienzo = document.createElement("canvas");
      lienzo.width = lienzo.height = 8;
      const trazo = lienzo.getContext("2d");
      trazo.drawImage(img, 0, 0, 8, 8);
      const puntos = trazo.getImageData(0, 0, 8, 1).data;
      return puntos[3] > 250 && puntos[31] > 250;
    } catch (_err) {
      return false;
    }
  }

  // «Tu portada»: los tres ramos que eligió el taller (izquierda, centro y derecha), con el nombre, la foto y el respaldo que
  // ya tiene el catálogo. Cada lugar cambia completo cuando su foto está lista, así no se ve un hueco ni una foto con otro
  // nombre. El que ya está puesto no se toca y un lugar sin ramo publicado se oculta.
  function pintarPortada117(portada) {
    const lugares = Array.from(document.querySelectorAll("#hero-stage [data-open-ramo]"));
    lugares.forEach((btn, i) => {
      const ramo = catalogById.get(portada[i]);
      const img = btn.querySelector("img");
      btn.hidden = !ramo;
      if (!ramo || !img) return;
      if (btn.getAttribute("data-open-ramo") === ramo.id && img.getAttribute("src") === ramo.foto) return;
      const srcset = bouquetSrcset(ramo.foto);
      const previa = new Image();
      if (srcset) {
        previa.sizes = img.sizes;
        previa.srcset = srcset;
      }
      previa.src = ramo.foto;
      const poner = () => {
        btn.setAttribute("data-open-ramo", ramo.id);
        btn.setAttribute("aria-label", `Ver detalle del ramo ${ramo.nombre}`);
        marcarRespaldo117(img, ramo);
        if (srcset) img.srcset = srcset;
        else img.removeAttribute("srcset");
        img.src = ramo.foto;
        img.alt = `Ramo ${ramo.nombre}: ${ramo.descripcion}`;
        btn.classList.toggle("es-foto", esFotoConFondo117(previa));
        btn.classList.toggle("sin-foto", ramo.foto === paginaDatos117()?.respaldoRamo);
        if (!prefersReducedMotion() && typeof img.animate === "function") {
          img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
        }
      };
      previa.decode().then(poner, poner);
    });
  }

  // Mi página sobre la lista del paquete, antes de pintar (N1 de #565): Nosotras del inicio y el catálogo y la vitrina.
  // No pinta nada; devuelve los modelos 3D publicados, que se suman a modelos3dMap cuando llega modelos3d.json. Sin
  // respuesta, o con un grupo Ramos sin configurar, el catálogo del paquete se queda como está.
  function aplicarPaginaAlCatalogo117(rawRamos, pagina) {
    if (!pagina) return {};
    aplicarNosotrasEnInicio117(pagina);
    const ajuste = aplicarPaginaPublicada117(rawRamos, pagina);
    aplicarHeroPublicado117(pagina, ajuste.raw);
    if (ajuste.raw === rawRamos) {
      if (ajuste.portada) pintarPortada117(ajuste.portada);
      return {};
    }
    const lista = enrichRamos(ajuste.raw, modelos3dMap);
    if (ajuste.vitrinaId) {
      for (const ramo of lista) ramo.vitrina = ramo.id === ajuste.vitrinaId;
      vitrina3dConfig = { ...(vitrina3dConfig || {}), ramo: ajuste.vitrinaId };
    }
    ponerCatalogo(lista);
    if (ajuste.portada) pintarPortada117(ajuste.portada);
    return ajuste.modelosExtra;
  }

  function sumarModelosPagina117(modelosExtra) {
    for (const [id, extra] of Object.entries(modelosExtra || {})) {
      // El encuadre calca la foto del modelo del paquete; uno que subió el taller entra de frente, sin ese calco.
      const previo = extra.glb.startsWith("/datos/glb/") ? null : modelos3dMap[id];
      // Si es el mismo modelo del paquete, se queda su dirección con «?v=»: sin ella, la caché de un año podría enseñar uno viejo.
      if (previo && String(previo.glb || previo).split("?")[0] === extra.glb) continue;
      modelos3dMap[id] = previo && typeof previo === "object" ? { ...previo, glb: extra.glb } : { glb: extra.glb };
    }
  }

  /* ---------------- Aparición al hacer scroll (rápida, progresiva) ---------------- */
  let revealObserver = null;
  let revealPendingCount = 0;

  function setupRevealObserver(elements) {
    if (!elements || elements.length === 0 || !("IntersectionObserver" in window)) return;

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          let batchIdx = 0;
          const reduce = prefersReducedMotion();
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target;
            const delay = reduce ? 0 : Math.min(batchIdx++, 5) * 40;
            if (delay > 0) {
              el.style.transitionDelay = `${delay}ms`;
              window.setTimeout(() => { el.style.transitionDelay = ""; }, 460);
            }
            el.classList.add("is-visible");
            revealObserver.unobserve(el);
            revealPendingCount = Math.max(0, revealPendingCount - 1);
          }
          if (revealPendingCount === 0 && revealObserver) {
            revealObserver.disconnect();
            revealObserver = null;
          }
        },
        { rootMargin: "0px 0px 220px 0px", threshold: 0.01 }
      );
    }

    const viewportBottom = window.innerHeight + 180;
    const belowFold = [];
    for (const el of elements) {
      if (el.getBoundingClientRect().top > viewportBottom) belowFold.push(el);
    }
    for (const el of belowFold) {
      el.classList.add("js-reveal");
      revealObserver.observe(el);
      revealPendingCount += 1;
    }
  }

  /* ---------------- Historia de color por sección ---------------- */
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
    let rect = null;
    let rectScrollY = 0;
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const flushTilt = () => {
      rafId = 0;
      if (!rect || rectScrollY !== window.scrollY) {
        rect = card.getBoundingClientRect();
        rectScrollY = window.scrollY;
      }
      if (rect.width <= 0 || rect.height <= 0) return;
      const px = (lastX - rect.left) / rect.width;
      const py = (lastY - rect.top) / rect.height;
      card.style.setProperty("--tilt-x", `${((0.5 - py) * 12).toFixed(2)}deg`);
      card.style.setProperty("--tilt-y", `${((px - 0.5) * 12).toFixed(2)}deg`);
      card.style.setProperty("--glint-x", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--glint-y", `${(py * 100).toFixed(1)}%`);
    };

    card.addEventListener("pointerenter", (event) => {
      if (!hasFinePointer() || prefersReducedMotion() || event.pointerType !== "mouse") return;
      rect = card.getBoundingClientRect();
      rectScrollY = window.scrollY;
    }, { passive: true });

    card.addEventListener("pointermove", (event) => {
      if (!hasFinePointer() || prefersReducedMotion() || event.pointerType !== "mouse") return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (!rafId) rafId = window.requestAnimationFrame(flushTilt);
    }, { passive: true });

    card.addEventListener("pointerleave", () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      rect = null;
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
    }, { passive: true });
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
    document.querySelectorAll("[data-total-ramos]").forEach((el) => { el.textContent = String(catalog.length); });
  }

  let imageObserver = null;
  let pendingLazyImages = 0;

  function ensureImageObserver() {
    if (!("IntersectionObserver" in window)) return null;
    if (!imageObserver) {
      imageObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) hydrateCardImage(entry.target);
          }
        },
        { rootMargin: "450px 0px", threshold: 0.01 }
      );
    }
    return imageObserver;
  }

  function observeLazyImage(img) {
    const obs = ensureImageObserver();
    if (!obs) {
      hydrateCardImage(img);
      return;
    }
    if (!img.dataset.lazyObserved) {
      img.dataset.lazyObserved = "1";
      pendingLazyImages += 1;
      obs.observe(img);
    }
  }

  function bouquetThumbUrl(fotoUrl) {
    return typeof fotoUrl === "string" ? fotoUrl.replace(/^(assets\/ramos-norm\/)([^/]+\.webp)$/i, "$1360/$2") : fotoUrl;
  }

  function bouquetSrcset(fotoUrl) {
    const small = bouquetThumbUrl(fotoUrl);
    if (!small || small === fotoUrl) return "";
    const ancho = (px) => `${small.replace("/360/", `/${px}/`)} ${px}w`;
    return `${ancho(240)}, ${ancho(360)}, ${ancho(600)}, ${fotoUrl} 720w`;
  }

  function hydrateCardImage(img) {
    if (!img || !img.dataset.src) return;
    if (img.dataset.srcset) {
      img.srcset = img.dataset.srcset;
      delete img.dataset.srcset;
    }
    if (img.dataset.sizes) {
      img.sizes = img.dataset.sizes;
      delete img.dataset.sizes;
    }
    img.src = img.dataset.src;
    delete img.dataset.src;
    if (img.dataset.lazyObserved) {
      delete img.dataset.lazyObserved;
      imageObserver?.unobserve(img);
      pendingLazyImages = Math.max(0, pendingLazyImages - 1);
      if (pendingLazyImages === 0 && imageObserver) {
        imageObserver.disconnect();
        imageObserver = null;
      }
    }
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
    img.addEventListener("error", () => {
      if (img.hasAttribute("srcset")) img.removeAttribute("srcset");
    });
    marcarRespaldo117(img, ramo);
    const srcset = bouquetSrcset(ramo.foto);
    const sizes = "(max-width: 640px) 46vw, (max-width: 959px) calc(33.3vw - 54px), 232px";
    const eager = index < 2 && document.body.dataset.activeView === "home";
    if (eager || !("IntersectionObserver" in window)) {
      if (srcset) {
        img.srcset = srcset;
        img.sizes = sizes;
      }
      img.src = ramo.foto;
      img.loading = eager ? "eager" : "lazy";
    } else {
      img.src = TRANSPARENT_PIXEL;
      img.dataset.src = ramo.foto;
      if (srcset) {
        img.dataset.srcset = srcset;
        img.dataset.sizes = sizes;
      }
      img.loading = "lazy";
      observeLazyImage(img);
    }
    frame.appendChild(img);

    const body = document.createElement("div");
    body.className = "bouquet-body";

    const title = document.createElement("h3");
    title.className = "bouquet-name";
    ponerTextoPagina117(title, ramo.nombre);

    // The card names the style only; the full description, cut off at two lines here, lives in the detail (#142, A).
    const desc = document.createElement("p");
    desc.className = "bouquet-desc";
    ponerTextoPagina117(desc, ramo.estiloLabel);

    body.append(title, desc);
    if (ramo.precios) {
      const price = document.createElement("p");
      price.className = "bouquet-price";
      ponerTextoPagina117(price, `Desde ${formatoPrecioPagina117(ramo.precios.desde)}`);
      body.append(price);
    }

    // #195 (Ignacio, 6 dic): sin el aviso de versión jumbo en la tarjeta; todas miden lo mismo.
    // La ficha del ramo lo sigue diciendo (showcase-jumbo y dialog-jumbo).

    card.append(frame, body);
    attachCardTilt(card);
    // Opening the bouquet plays only the page-turn sound (roce-amplio in openRamo), like the review polaroids.
    let hoverPrefetchTimer = 0;
    // Rendimiento (21 dic): con el dedo, tocar una tarjeta casi siempre es deslizar la página; ahí se descargaban el visor y
    // un modelo de ~800 KB que nadie pidió. En pantallas táctiles el 3D se adelanta al abrir la ficha (openRamoDetail).
    card.addEventListener("pointerdown", (event) => {
      window.clearTimeout(hoverPrefetchTimer);
      if (event.pointerType !== "touch") prefetchRamoModel(ramo);
    });
    card.addEventListener("pointerenter", (event) => {
      window.clearTimeout(hoverPrefetchTimer);
      if (event.pointerType === "touch") return;
      hoverPrefetchTimer = window.setTimeout(() => prefetchRamoModel(ramo), 140);
    }, { passive: true });
    card.addEventListener("pointerleave", () => {
      window.clearTimeout(hoverPrefetchTimer);
    }, { passive: true });
    card.addEventListener("focus", () => { if (card.matches(":focus-visible")) prefetchRamoModel(ramo); }, { passive: true });
    card.addEventListener("click", () => openRamoDetail(ramo, card));
    return card;
  }

  // La única pintura del catálogo (N1 de #565): corre una vez en init, con Mi página o con el paquete. Si la visitante
  // eligió un filtro mientras se veía el esqueleto, la cuadrícula sale ya filtrada.
  function buildInitialCatalog() {
    cardNodesById.clear();
    const fragment = document.createDocumentFragment();
    const created = [];
    const visibles = new Set(getFilteredCatalog().map((ramo) => ramo.id));

    catalog.forEach((ramo, index) => {
      const card = createBouquetCard(ramo, index);
      cardNodesById.set(ramo.id, card);
      if (!visibles.has(ramo.id)) return;
      fragment.appendChild(card);
      created.push(card);
    });

    gridEl.replaceChildren(fragment);
    gridEl.setAttribute("aria-busy", "false");
    document.querySelectorAll("#home-nosotras img[data-src]").forEach(observeLazyImage);
    if (statusEl) statusEl.textContent = `Mostrando ${created.length} ramos.`;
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
            observeLazyImage(img);
          }
        }
        fragment.appendChild(node);
      }
    });
    gridEl.replaceChildren(fragment);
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

  let filterTransitionSeq = 0;

  function applyFilterWithFLIP(nextFilter) {
    activeFilter = nextFilter;
    filterButtons.forEach((b) => {
      const active = b.dataset.filter === activeFilter;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    // Mientras el esqueleto espera a Mi página la cuadrícula no se toca: buildInitialCatalog pinta ya con este filtro.
    if (gridEl.getAttribute("aria-busy") === "true") return;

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
      const seq = ++filterTransitionSeq;
      const currentCards = Array.from(gridEl.children);
      const prevIds = new Set(currentCards.map((c) => c.dataset.ramoId));
      const allTouched = new Set([...currentCards, ...nextItems.map((r) => cardNodesById.get(r.id)).filter(Boolean)]);

      allTouched.forEach((card) => {
        card.style.viewTransitionName = `card-${card.dataset.ramoId}`;
      });

      startMacaViewTransition(() => {
        applyFilterDOM(nextItems);
      }, () => {
        if (seq !== filterTransitionSeq) return;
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

    // Respaldo FLIP manual (lectura agrupada antes de animar)
    const firstRects = new Map();
    Array.from(gridEl.children).forEach((card) => {
      firstRects.set(card.dataset.ramoId, card.getBoundingClientRect());
    });

    applyFilterDOM(nextItems);

    const moves = nextItems.map((ramo) => {
      const card = cardNodesById.get(ramo.id);
      if (!card || typeof card.animate !== "function") return null;
      const first = firstRects.get(ramo.id);
      return { card, first, last: first ? card.getBoundingClientRect() : null };
    });

    for (const move of moves) {
      if (!move) continue;
      if (move.first && move.last) {
        const dx = move.first.left - move.last.left;
        const dy = move.first.top - move.last.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          move.card.animate(
            [
              { transform: `translate3d(${dx}px, ${dy}px, 0)` },
              { transform: "translate3d(0, 0, 0)" }
            ],
            { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      } else {
        move.card.animate(
          [
            { opacity: 0, transform: "translate3d(0, 8px, 0)" },
            { opacity: 1, transform: "translate3d(0, 0, 0)" }
          ],
          { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
        );
      }
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextFilter = btn.dataset.filter || "todos";
      if (nextFilter === activeFilter) return;
      playSound("roce");
      applyFilterWithFLIP(nextFilter);
    });
  });

  // Sombras de Noche en el 3D (Ignacio, 9 dic: «B»): en Noche y Madrugada la sombra del visor se hace más honda, como el
  // piso de los ramos del catálogo (0.55 → 0.95), y cambia en 900 ms con la luz. Un visor que arranca sin sombra (0) no se toca.
  const SOMBRA_VISOR = { dia: 0.55, noche: 0.95 };
  const sombraVisor = () => String(document.body.dataset.atmosphere === "noche" ? SOMBRA_VISOR.noche : SOMBRA_VISOR.dia);
  new MutationObserver(() => {
    const meta = +sombraVisor();
    document.querySelectorAll("#showcase-model-slot model-viewer, #dialog-3d-slot model-viewer").forEach((v) => {
      window.cancelAnimationFrame(v.__sombraRaf || 0);
      const desde = +(v.getAttribute("shadow-intensity") || 0);
      if (desde <= 0 || desde === meta) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { v.setAttribute("shadow-intensity", String(meta)); return; }
      const t0 = performance.now();
      const paso = (ahora) => {
        const k = Math.min(1, (ahora - t0) / 900);
        const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2;
        v.setAttribute("shadow-intensity", (desde + (meta - desde) * e).toFixed(3));
        if (k < 1) v.__sombraRaf = window.requestAnimationFrame(paso);
      };
      v.__sombraRaf = window.requestAnimationFrame(paso);
    });
  }).observe(document.body, { attributes: true, attributeFilter: ["data-atmosphere"] });

  /* ---------------- Visor 3D de estudio (<model-viewer@4.0.0> + Draco, ambos en vendor/) ---------------- */
  function loadModelViewerScript() {
    if (modelViewerPromise) return modelViewerPromise; // primero: así también se espera a foto-a-3d.js
    if (window.customElements && window.customElements.get("model-viewer")) {
      const MV = window.customElements.get("model-viewer");
      if (MV) MV.dracoDecoderLocation = DRACO_DECODER_SRC;
      return Promise.resolve();
    }

    window.ModelViewerElement = window.ModelViewerElement || {};
    window.ModelViewerElement.dracoDecoderLocation = DRACO_DECODER_SRC;

    // Si falla o tarda, el ramo entra con el barrido anterior.
    const mezcla = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = FOTO_A_3D_SRC;
      script.onload = resolve;
      script.onerror = resolve;
      document.head.appendChild(script);
    });

    modelViewerPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.type = "module";
      script.src = MODEL_VIEWER_SRC;
      script.onload = () => {
        if (window.customElements && typeof window.customElements.whenDefined === "function") {
          window.customElements.whenDefined("model-viewer").then(() => {
            const MV = window.customElements.get("model-viewer");
            if (MV) MV.dracoDecoderLocation = DRACO_DECODER_SRC;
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
    }).then(() => Promise.race([mezcla, new Promise((resolve) => window.setTimeout(resolve, 3000))]));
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

  function smoothStep(t) {
    return t * t * t * (10 + t * (-15 + 6 * t));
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

  function frontPoseFor(origin) {
    // Al abrir el giro, conserva el ángulo y deja espacio para el ramo completo.
    const radiusAtViewerFov = origin.radius * Math.tan(origin.fovDeg * Math.PI / 360)
      / Math.tan(UNIFORM_POSE.fovDeg * Math.PI / 360);
    return { ...origin, radius: Math.max(UNIFORM_POSE.radius, radiusAtViewerFov), fovDeg: UNIFORM_POSE.fovDeg };
  }

  /* ---------------- 3D amplio (#663, galería L-13) ----------------
     Al entrar al 3D el ramo abierto le deja toda la tarjeta en el celular y la columna grande en escritorio. Un dedo gira
     en los dos sentidos, dos dedos acercan y doble toque acerca o regresa al frente. El visor ya no es cuadrado:
     model-viewer abre el campo de visión para que el ramo quepa a lo ancho, y estas cuentas lo compensan. */
  const LIMITES_VISOR = { min: "auto 5deg 1.4m", max: "auto 175deg 4.2m" };
  const mediaTan = (grados) => Math.tan((grados * Math.PI) / 360);
  const gradosDe = (tangente) => (Math.atan(tangente) * 360) / Math.PI;

  // `origen` calca la foto para el barrido; `frente` es la vista de reposo. Se corrigen con el visor ya cargado, porque
  // solo entonces se sabe cuánto abrió el campo (`factor`).
  function encuadrarAmplio(viewer, origen, frente, controller) {
    const ancho = viewer.clientWidth;
    const alto = viewer.clientHeight;
    const factor = Math.max(1, mediaTan(viewer.getFieldOfView()) / mediaTan(controller.campoAplicado()));
    const foto = dialogImg.clientWidth || Math.min(ancho, alto);
    const vertical = alto > ancho;
    // En reposo el ramo llena el ancho del celular sin cortarse en ninguna vuelta (medido con los 22 modelos: hasta 98 %);
    // en escritorio deja libre el renglón de «Ver foto».
    const reposo = vertical
      ? ancho * Math.min(1.2, Math.max(1.02, (0.9 * alto) / (factor * ancho)))
      : Math.min(ancho, Math.max(alto - 160, alto * 0.7)) * 1.12;
    const subir = vertical ? 6 : 28;
    const metrosPorPx = (2 * frente.radius * mediaTan(UNIFORM_POSE.fovDeg)) / reposo;
    Object.assign(origen, { fovDeg: gradosDe((mediaTan(origen.fovDeg) * alto) / (foto * factor)) });
    Object.assign(frente, {
      fovDeg: gradosDe((mediaTan(UNIFORM_POSE.fovDeg) * alto) / (reposo * factor)),
      target: [frente.target[0], frente.target[1] - subir * metrosPorPx, frente.target[2]]
    });
    controller.usarAmplio(factor);
  }

  // model-viewer también guarda en su memoria la descarga que falló: con la misma dirección, el ramo se quedaría sin 3D hasta
  // recargar la página. Tras una falla, el fragmento cambia la dirección para él y no para la red.
  const fallasModelo = new Map();
  function createConfiguredModelViewer(ramo, pose, scanning) {
    const viewer = document.createElement("model-viewer");
    const fallas = fallasModelo.get(ramo.modelo3d) || 0;
    viewer.setAttribute("src", fallas ? `${ramo.modelo3d}#${fallas}` : ramo.modelo3d);
    viewer.addEventListener("error", () => {
      if (!viewer.loaded) fallasModelo.set(ramo.modelo3d, fallas + 1);
    });
    viewer.setAttribute("alt", `Vista 3D ilustrativa del ramo ${ramo.nombre}`);
    viewer.setAttribute("camera-controls", "");
    viewer.setAttribute("touch-action", "pan-y");
    viewer.setAttribute("disable-pan", "");
    viewer.setAttribute("interaction-prompt", "none");
    viewer.setAttribute("environment-image", "neutral");
    viewer.setAttribute("tone-mapping", "neutral");
    viewer.setAttribute("exposure", "0.96");
    viewer.setAttribute("shadow-softness", "0.95");
    viewer.setAttribute("camera-target", pose.target.map((value) => `${value.toFixed(3)}m`).join(" "));
    viewer.setAttribute("camera-orbit", `${pose.thetaDeg}deg ${pose.phiDeg}deg ${pose.radius}m`);
    viewer.setAttribute("field-of-view", `${pose.fovDeg}deg`);

    if (scanning) {
      viewer.setAttribute("min-camera-orbit", "auto 5deg 1.4m");
      viewer.setAttribute("max-camera-orbit", "auto 175deg 35m");
      viewer.setAttribute("min-field-of-view", "5deg");
      viewer.setAttribute("max-field-of-view", "40deg");
      viewer.setAttribute("interpolation-decay", "0");
      viewer.setAttribute("shadow-intensity", "0");
    } else {
      viewer.setAttribute("min-camera-orbit", "auto 5deg 1.4m");
      viewer.setAttribute("max-camera-orbit", "auto 175deg 4.2m");
      viewer.setAttribute("min-field-of-view", "20deg");
      viewer.setAttribute("max-field-of-view", "40deg");
      viewer.setAttribute("interpolation-decay", "100");
      viewer.setAttribute("shadow-intensity", sombraVisor()); // Sombras de Noche (9 dic)
    }
    return viewer;
  }

  function createViewerMotionController(viewer, stateObj, isVisibleFn, frontPose) {
    let poseRaf = 0;
    let spinRaf = 0;
    let wheelTimer = 0;
    let isDragging = false;
    let destroyed = false;
    let dragSamples = [];
    let lastMoveTs = 0;
    let factorCampo = 1; // cuánto abre model-viewer el campo cuando el visor es más alto que ancho
    let campoPedido = frontPose.fovDeg;
    let limites = LIMITES_VISOR;
    const dedos = new Set();
    let huboPinza = false;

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
      campoPedido = pose.fovDeg;
      viewer.cameraTarget = `${pose.target[0].toFixed(4)}m ${pose.target[1].toFixed(4)}m ${pose.target[2].toFixed(4)}m`;
      viewer.fieldOfView = `${pose.fovDeg.toFixed(3)}deg`;
      viewer.cameraOrbit = `${pose.thetaDeg.toFixed(3)}deg ${pose.phiDeg.toFixed(3)}deg ${pose.radius.toFixed(4)}m`;
      if (typeof viewer.jumpCameraToGoal === "function") {
        viewer.jumpCameraToGoal();
      }
    }

    function tightenUserBounds() {
      viewer.setAttribute("min-field-of-view", "20deg");
      viewer.setAttribute("min-camera-orbit", limites.min);
      viewer.setAttribute("max-camera-orbit", limites.max);
      viewer.setAttribute("shadow-intensity", sombraVisor()); // Sombras de Noche (9 dic), al terminar la entrada
    }

    function stopPoseAnim() {
      if (poseRaf) {
        window.cancelAnimationFrame(poseRaf);
        poseRaf = 0;
      }
    }

    // Si tocan el ramo mientras la cámara llega, los límites de reposo la acercarían de golpe. Antes se cambia distancia por
    // campo, hasta caber en ellos, y el ramo se queda del tamaño que tenía.
    function soltarCamara() {
      if (poseRaf) {
        const pose = readCurrentPose();
        const radius = Math.min(pose.radius, frontPose.radius);
        const fovDeg = Math.min(gradosDe((pose.radius * mediaTan(pose.fovDeg)) / radius), frontPose.fovDeg * 1.06);
        applyPose({ ...pose, fovDeg, radius: Math.min(frontPose.radius * 1.08, (pose.radius * mediaTan(pose.fovDeg)) / mediaTan(fovDeg)) });
      }
      stopPoseAnim();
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
        // Incluye el ángulo en que se soltó: si no, el ramo visto desde arriba brincaba de golpe a 52° (#663).
        const minPhi = Math.min((Math.min(52, frontPose.phiDeg) * Math.PI) / 180, phiRad);
        const maxPhi = Math.max((Math.max(96, frontPose.phiDeg) * Math.PI) / 180, phiRad);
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
      viewer.setAttribute("interpolation-decay", "0");
      let previous;
      let elapsed = 0;

      function tickPose(now) {
        poseRaf = 0;
        if (destroyed || isDragging) return;
        previous ??= now;
        const maxStep = options.smoothScan ? SCAN_MAX_FRAME_MS : Infinity;
        elapsed += Math.min(now - previous, maxStep);
        previous = now;
        const t = Math.min(1, elapsed / durationMs);
        const e = options.smoothScan ? smoothStep(t) : 1 - Math.pow(1 - t, 3);

        const fovDeg = lerpNum(fromPose.fovDeg, toPose.fovDeg, e);
        const hVis = lerpNum(hVisStart, hVisEnd, e);
        const radius = hVis / (2 * Math.tan((fovDeg * Math.PI) / 360));
        const pose = {
          thetaDeg: lerpNum(fromPose.thetaDeg, toPose.thetaDeg, e) + (options.ladeo ? options.ladeo(t) : 0),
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
        const sombraDesde = options.ladeo ? 0.42 : 0.74;
        if (options.smoothScan && t > sombraDesde) {
          const shadow = smoothStep(Math.min(1, (t - sombraDesde) / (1 - sombraDesde))) * sombraVisor();
          viewer.setAttribute("shadow-intensity", shadow.toFixed(3));
        }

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
        fovDeg: fovDeg ? gradosDe(mediaTan(fovDeg) / factorCampo) : UNIFORM_POSE.fovDeg,
        target: target ? [target.x, target.y, target.z] : [...UNIFORM_POSE.target]
      };
    }

    const lifecycleAC = new AbortController();
    let dragAC = null;

    function detachDragWindowListeners() {
      dragAC?.abort();
      dragAC = null;
    }

    function onInteractStart(event) {
      if (event && event.pointerId !== undefined) {
        if (!dedos.size) huboPinza = false;
        dedos.add(event.pointerId);
        if (dedos.size > 1) huboPinza = true;
      }
      isDragging = true;
      dragSamples = [];
      lastMoveTs = 0;
      window.clearTimeout(wheelTimer);
      soltarCamara();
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

      detachDragWindowListeners();
      dragAC = new AbortController();
      const opts = { passive: true, signal: dragAC.signal };
      window.addEventListener("pointermove", onDragMove, opts);
      window.addEventListener("touchmove", onDragMove, opts);
      window.addEventListener("pointerup", onInteractEnd, opts);
      window.addEventListener("pointercancel", onInteractEnd, opts);
      window.addEventListener("touchend", onInteractEnd, opts);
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

    function onInteractEnd(event) {
      if (event && event.pointerId !== undefined) dedos.delete(event.pointerId);
      else dedos.clear();
      // Con un dedo todavía sobre el ramo el gesto sigue; si no, girar solo pelearía con él.
      if (dedos.size || (event && event.touches && event.touches.length)) return;
      detachDragWindowListeners();
      if (!isDragging || destroyed) return;
      // Al soltar una pinza no hay impulso: los dos dedos alternados parecían un tirón y el ramo salía disparado.
      const releaseVel = huboPinza ? { omegaTheta: 0, omegaPhi: 0 } : computeReleaseVelocity();
      isDragging = false;
      dragSamples = [];
      lastMoveTs = 0;
      const hasMomentum = Math.abs(releaseVel.omegaTheta) > 0.06 || Math.abs(releaseVel.omegaPhi) > 0.06;
      if (isVisibleFn() && !document.hidden && !prefersReducedMotion() && (stateObj.autoRotate || hasMomentum)) {
        startRotationRamp(null, releaseVel);
      }
    }

    function onWheelOrKey() {
      if (destroyed) return;
      soltarCamara();
      stopSpin();
      tightenUserBounds();
      viewer.setAttribute("interpolation-decay", "100");
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => {
        if (!destroyed && !isDragging && stateObj.autoRotate && isVisibleFn() && !document.hidden && !prefersReducedMotion()) {
          startRotationRamp();
        }
      }, 420);
    }

    // Doble toque o doble clic en el 3D amplio: acerca al doble y, si ya estaba cerca, regresa al frente.
    function onDobleToque() {
      if (destroyed || limites === LIMITES_VISOR) return;
      const ahora = readCurrentPose();
      const visible = (p) => p.radius * mediaTan(p.fovDeg);
      const giro = (wrapAngleDelta(((frontPose.thetaDeg - ahora.thetaDeg) * Math.PI) / 180) * 180) / Math.PI;
      const destino = visible(ahora) < visible(frontPose) * 0.85
        ? { ...frontPose, thetaDeg: ahora.thetaDeg + giro }
        : { ...ahora, target: [...frontPose.target], fovDeg: frontPose.fovDeg, radius: Math.max(1.45, frontPose.radius / 1.8) };
      animatePoseTransition(ahora, destino, 420, {
        tightenOnComplete: true,
        onComplete: () => startRotationRamp(destino)
      });
    }

    const { signal } = lifecycleAC;
    // Con el dedo, el visor se queda los toques y el navegador no manda dblclick: se cuentan dos toques cortos y cercanos.
    let bajada = null;
    let toquePrevio = null;
    let dobleTactil = 0;
    viewer.addEventListener("pointerdown", (event) => {
      bajada = event.pointerType === "touch" && event.isPrimary && dedos.size <= 1 ? event : null;
    }, { passive: true, signal });
    window.addEventListener("pointerup", (event) => {
      const inicio = bajada;
      bajada = null;
      if (!inicio || inicio.pointerId !== event.pointerId || huboPinza) return;
      const cerca = (otro, radio) => Math.hypot(event.clientX - otro.clientX, event.clientY - otro.clientY) < radio;
      if (event.timeStamp - inicio.timeStamp > 250 || !cerca(inicio, 10)) { toquePrevio = null; return; }
      if (toquePrevio && event.timeStamp - toquePrevio.timeStamp < 350 && cerca(toquePrevio, 40)) {
        toquePrevio = null;
        dobleTactil = event.timeStamp;
        window.requestAnimationFrame(onDobleToque); // después de que el arrastre dé por soltado el dedo
      } else toquePrevio = event;
    }, { passive: true, signal });
    viewer.addEventListener("dblclick", (event) => { if (event.timeStamp - dobleTactil > 600) onDobleToque(); }, { signal });
    viewer.addEventListener("pointerdown", onInteractStart, { passive: true, signal });
    viewer.addEventListener("touchstart", onInteractStart, { passive: true, signal });
    // En captura: primero se suelta la cámara y luego model-viewer atiende esa misma tecla o rueda.
    viewer.addEventListener("keydown", onWheelOrKey, { capture: true, signal });
    viewer.addEventListener("wheel", onWheelOrKey, { capture: true, passive: true, signal });
    viewer.addEventListener("camera-change", onCameraChangeSample, { signal });

    return {
      applyPose,
      campoAplicado: () => campoPedido,
      usarAmplio(factor) {
        factorCampo = factor;
        // Ni por debajo del papel ni más lejos que la vista de reposo.
        limites = { min: "auto 15deg 1.4m", max: `auto 100deg ${(frontPose.radius * 1.08).toFixed(2)}m` };
        viewer.setAttribute("max-field-of-view", `${(frontPose.fovDeg * 1.06).toFixed(2)}deg`);
        viewer.setAttribute("orbit-sensitivity", "1.2"); // de lado a lado del celular, poco más de media vuelta
      },
      frontPose,
      // Cuántas veces más grande que en reposo se ve el ramo.
      acercado() {
        return (frontPose.radius * mediaTan(frontPose.fovDeg) * factorCampo) / (viewer.getCameraOrbit().radius * mediaTan(viewer.getFieldOfView()));
      },
      tightenUserBounds,
      transitionToFrontPose(fromPose, onComplete, tiempos = null) {
        const enMarcha = Boolean(tiempos) && stateObj.autoRotate;
        animatePoseTransition(fromPose, frontPose, tiempos ? tiempos.camara : SCAN_POSE_DURATION_MS, {
          smoothScan: true,
          tightenOnComplete: true,
          ladeo: tiempos ? ladeoDeTarjeta(enMarcha, tiempos) : null,
          onComplete: () => onComplete(enMarcha ? GIRO_EN_MARCHA : null) // si lo pausan antes de llegar, frena suave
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
      // Solo detiene el giro: si la cámara va a media entrada, llega a su lugar. Cortarla dejaba el ramo lejos, sin sombra y con
      // los límites del barrido (#675). Al terminar, quien la pidió decide si gira.
      pause() {
        stopSpin();
      },
      resume() {
        if (poseRaf) return;
        if (!isDragging && stateObj.autoRotate && isVisibleFn() && !document.hidden && !prefersReducedMotion()) {
          startRotationRamp();
        }
      },
      destroy() {
        destroyed = true;
        stopPoseAnim();
        stopSpin();
        window.clearTimeout(wheelTimer);
        detachDragWindowListeners();
        lifecycleAC.abort();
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

  function runGoldenScanReveal({ stageEl, photoWrap, modelWrap, beamEl, onPhaseChange, onPerspectiveStart, onScanRevealComplete, onAllDone }) {
    let rafId = 0;
    let cancelled = false;
    let revealCommitted = false;
    let perspectiveStarted = false;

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
    const perspectiveStart = totalUpEnd - SCAN_POSE_OVERLAP_MS;
    let previous;
    let elapsed = 0;
    let lastPhase = "anticipation";
    if (stageEl) {
      stageEl.__scanPhase = "anticipation";
      stageEl.__sawAnticipationScale = false;
    }
    if (typeof onPhaseChange === "function") onPhaseChange("anticipation");

    function step(now) {
      rafId = 0;
      if (cancelled) return;
      previous ??= now;
      elapsed += Math.min(now - previous, SCAN_MAX_FRAME_MS);
      previous = now;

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

      if (!perspectiveStarted && elapsed >= perspectiveStart) {
        perspectiveStarted = true;
        onPerspectiveStart?.();
      }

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

  // La foto se ladea como una tarjeta, para que se note que es plana, y vuelve al frente mientras la luz la levanta. Llega con
  // la velocidad del giro automático, así que el ramo sigue de largo sin detenerse.
  function ladeoDeTarjeta(sigueGirando, { ladeo, camara }) {
    const quieta = ladeo / camara;
    const vuelta = 0.32;
    const llegada = sigueGirando ? (ROTATE_DEG_PER_SEC * camara * (1 - vuelta)) / 1000 : 0;
    return (t) => {
      if (t <= quieta) return 0;
      if (t < vuelta) return -REVELA_LADEO_DEG * smoothStep((t - quieta) / (vuelta - quieta));
      const u = (t - vuelta) / (1 - vuelta);
      return -REVELA_LADEO_DEG * (1 + u * u * (2 * u - 3)) + llegada * u * u * (u - 1);
    };
  }

  // La foto misma toma volumen (foto-a-3d.js). En el primer cuadro el ramo está aplastado sobre el plano de la foto y se ve
  // igual a ella, así que el relevo no se nota.
  function runPhotoReveal({ mezcla, tiempos = REVELA_TIEMPOS, stageEl, photoWrap, modelWrap, onPhaseChange, onPerspectiveStart, onScanRevealComplete, onAllDone }) {
    let rafId = 0;
    let previous;
    let elapsed = 0;
    let faseActual = "";
    let listo = false;
    let sono = false;
    const { relevo, luzDesde, sonido } = tiempos;
    const luzHasta = luzDesde + REVELA_LUZ_MS;
    const fase = (nombre) => {
      if (faseActual === nombre) return;
      faseActual = nombre;
      if (stageEl) stageEl.__scanPhase = nombre;
      if (typeof onPhaseChange === "function") onPhaseChange(nombre);
    };

    photoWrap.classList.add("is-scanning");
    photoWrap.classList.remove("is-faded");
    modelWrap.classList.add("is-scanning");
    modelWrap.classList.remove("is-ready");
    modelWrap.style.opacity = "0";
    mezcla.revelar();
    fase("anticipation");

    function step(now) {
      rafId = 0;
      if (previous === undefined) onPerspectiveStart?.();
      previous ??= now;
      elapsed += Math.min(now - previous, SCAN_MAX_FRAME_MS);
      previous = now;

      if (!listo) modelWrap.style.opacity = Math.min(1, elapsed / relevo).toFixed(3);
      if (elapsed >= relevo && !photoWrap.classList.contains("is-faded")) {
        photoWrap.classList.remove("is-scanning");
        photoWrap.style.transition = "opacity 80ms linear"; // se va antes de que el ramo se ladee: si no, se vería doble orilla
        photoWrap.classList.add("is-faded");
      }
      if (elapsed >= luzDesde && faseActual === "anticipation") fase("scan-up");
      if (elapsed >= sonido && !sono) {
        sono = true;
        playSound("escaneo", { tag: "escaneo-3d" });
      }

      const tramo = (desde, dura) => Math.max(0, Math.min(1, (elapsed - desde) / dura));
      if (elapsed < luzHasta + REVELA_ASIENTO_MS) {
        const luz = Math.max(0, elapsed - luzDesde) / REVELA_LUZ_MS;
        mezcla.revelar({
          luz: luz * (0.5 + 0.5 * luz),
          brillo: 1 - smoothStep(tramo(luzHasta - 80, 420)),
          hora: elapsed / 1000
        });
        rafId = window.requestAnimationFrame(step);
      }

      if (elapsed >= luzHasta && !listo) {
        listo = true;
        modelWrap.classList.remove("is-scanning");
        modelWrap.classList.add("is-ready");
        modelWrap.style.opacity = "";
        photoWrap.style.transition = "";
        onScanRevealComplete?.();
      }
      if (!rafId) {
        mezcla.revelar({ luz: null });
        fase("done");
        onAllDone?.();
      }
    }

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      mezcla.revelar({ luz: null });
      modelWrap.style.opacity = "";
      photoWrap.style.transition = "";
      resetScanVisuals(photoWrap, modelWrap, null);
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
    if (!viewer || dragHintDismissed) return;
    const ac = new AbortController();
    const onUse = () => {
      ac.abort();
      dismissDragHints();
    };
    viewer.addEventListener("pointerdown", onUse, { passive: true, signal: ac.signal });
    viewer.addEventListener("touchstart", onUse, { passive: true, signal: ac.signal });
    viewer.addEventListener("keydown", onUse, { signal: ac.signal });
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
        controller.animateToPreset(controller.frontPose);
      } else if (action === "top") {
        controller.animateToPreset({ ...TOP_POSE, target: [...TOP_POSE.target] });
      } else if (action === "toggle-rotate") {
        if (prefersReducedMotion()) return;
        stateObj.autoRotate = !stateObj.autoRotate;
        if (stateObj.autoRotate) {
          controller.resume();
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
    fetch(ramo.modelo3d, { priority: "low" })
      .then((res) => (res.ok ? res.blob() : null))
      .catch(() => {
        preloadedGlbUrls.delete(ramo.modelo3d);
      });
    return true;
  }

  // Rendimiento (21 dic): lo pesado espera a que la página deje de moverse; si solo iba de paso, no se descarga nada.
  function cuandoPareElScroll(fn, quietoMs = 160) {
    let timer = 0;
    const listo = () => {
      window.removeEventListener("scroll", otra);
      (window.requestIdleCallback || ((cb) => window.setTimeout(cb, 0)))(fn, { timeout: 500 });
    };
    const otra = () => { window.clearTimeout(timer); timer = window.setTimeout(listo, quietoMs); };
    window.addEventListener("scroll", otra, { passive: true });
    otra();
  }

  function prefetchCatalogNeighbor(ramoId) {
    // El ramo vecino solo se adelanta donde hay mouse: en el celular son ~800 KB más por cada ficha abierta.
    if (window.matchMedia("(hover: none)").matches) return;
    if (!catalog || catalog.length < 2) return;
    const target = catalogById.get(ramoId);
    const idx = target ? catalog.indexOf(target) : -1;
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
    // L-05: con un solo ramo a la vista («solo») nadie llega al siguiente desde la vitrina; no se gastan datos del celular.
    if (showcaseModo.navegacion === "solo") return;
    const target = showcaseById.get(currentId);
    const idx = target ? showcaseList.indexOf(target) : -1;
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
    showcaseModelSlot.replaceChildren();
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
  // Auditoría de craft (CR-10, corregido en la revisión adversarial D-04): la técnica ya va arriba del nombre. Si la
  // descripción empieza repitiéndola, se muestra desde la palabra siguiente con mayúscula («Con …», «Doble con …»,
  // «De picos con …», «En tonos …»). El texto alternativo de la foto conserva la descripción completa.
  function descripcionVisible(ramo) {
    const desc = ramo.descripcion || "";
    const label = (ramo.estiloLabel || "").trim();
    if (!label) return desc;
    if (desc.trim().toLowerCase() === label.toLowerCase()) return "";
    const prefijo = `${label} `;
    if (!desc.toLowerCase().startsWith(prefijo.toLowerCase())) return desc;
    const resto = desc.slice(prefijo.length).trim();
    // C-07: si tras la técnica no queda contenido (o solo «con»), no se deja una palabra huérfana.
    if (!resto || /^con$/i.test(resto)) return "";
    return resto.charAt(0).toLocaleUpperCase("es-MX") + resto.slice(1);
  }

  function buildWhatsAppHref(nombre) {
    const message = `Hola, me interesa el ramo ${nombre}. ¿Me podrías dar información?`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function updateShowcaseMeta(ramo, announce = false) {
    activeShowcaseId = ramo.id;
    marcarRespaldo117(showcaseImg, ramo);
    const srcset = bouquetSrcset(ramo.foto);
    if (srcset) {
      showcaseImg.sizes = "(max-width: 440px) calc(100vw - 81px), 360px";
      showcaseImg.srcset = srcset;
    } else {
      showcaseImg.removeAttribute("srcset");
    }
    showcaseImg.src = ramo.foto;
    showcaseImg.alt = `Ramo ${ramo.nombre}: ${ramo.descripcion}`;
    ponerTextoPagina117(showcaseStyle, ramo.estiloLabel);
    ponerTextoPagina117(showcaseName, ramo.nombre);
    ponerTextoPagina117(showcaseDesc, descripcionVisible(ramo));
    showcaseJumbo.hidden = !ramo.tieneJumbo;
    showcaseWhatsapp.href = buildWhatsAppHref(ramo.nombre);

    showcaseThumbs.querySelectorAll(".showcase-thumb").forEach((btn) => {
      const active = btn.dataset.showcaseId === ramo.id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    // L-05: el sello solo acompaña al ramo destacado; al pasar a otro con las flechas o la repisa, se quita.
    const sello = ramo.id === showcaseModo.destacadoId ? showcaseModo.sello : "";
    if (showcaseSello) {
      showcaseSello.textContent = sello;
      showcaseSello.hidden = !sello;
    }
    actualizarFlechasVitrina();

    if (announce && showcaseAnnounceEl) {
      showcaseAnnounceEl.textContent = sello
        ? `Mostrando ramo ${ramo.nombre}, ${sello.toLocaleLowerCase("es-MX")}, en la vitrina 3D.`
        : `Mostrando ramo ${ramo.nombre} en la vitrina 3D.`;
    }
  }

  function vecinoDeVitrina(d) {
    if (showcaseList.length === 0) return null;
    const i = showcaseList.findIndex((r) => r.id === activeShowcaseId);
    return showcaseList[(Math.max(0, i) + d + showcaseList.length) % showcaseList.length];
  }

  // Las flechas dicen a qué ramo llevan («Ramo siguiente: Alexia»), para el lector de pantalla y el teclado.
  function actualizarFlechasVitrina() {
    if (!showcaseStage) return;
    showcaseStage.querySelectorAll(".vitrina-flecha").forEach((btn) => {
      const d = btn.classList.contains("vitrina-flecha-prev") ? -1 : 1;
      const destino = vecinoDeVitrina(d);
      const base = d < 0 ? "Ramo anterior" : "Ramo siguiente";
      btn.setAttribute("aria-label", destino && destino.id !== activeShowcaseId ? `${base}: ${destino.nombre}` : base);
    });
  }

  // L-05 (prueba en navegador, 13 dic): en «lista» el ramo destacado puede no ser el primero (rotación o "ramo"); en el
  // celular la repisa corre de lado y su nombre va solo en ella, así que se recorre la repisa hasta dejarlo a la vista.
  function mostrarRamoActivoEnRepisa() {
    if (!showcaseThumbs || showcaseModo.navegacion !== "lista") return;
    const activo = showcaseThumbs.querySelector(".showcase-thumb.is-active");
    if (!activo || showcaseThumbs.scrollWidth <= showcaseThumbs.clientWidth) return;
    const caja = showcaseThumbs.getBoundingClientRect();
    const r = activo.getBoundingClientRect();
    if (r.left >= caja.left && r.right <= caja.right) return;
    showcaseThumbs.scrollLeft += r.left - caja.left - (caja.width - r.width) / 2;
  }

  function resolverModoVitrina() {
    const modos = window.MacaVitrinaModos;
    if (!modos) return { destacado: "fijo", navegacion: "solo", destacadoId: (showcaseList.find((r) => r.vitrina === true) || showcaseList[0] || {}).id || "", sello: "", origen: "exhibicion" };
    return modos.resolver(vitrina3dConfig, showcaseList, new Date(), modos.leerVistaPrevia(window.location.search));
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
    showcaseModelSlot.replaceChildren();

    try {
      await loadModelViewerScript();
      if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;

      const shouldScan = !scannedRamoIds.has(ramo.id) && Boolean(ramo.encuadre) && !prefersReducedMotion();
      const originPose = parseEncuadre(ramo.encuadre);
      const frontPose = frontPoseFor(originPose);
      const viewer = createConfiguredModelViewer(ramo, shouldScan ? originPose : frontPose, shouldScan);
      const controller = createViewerMotionController(
        viewer,
        showcaseRotateState,
        () => showcaseInView && !dialogEl.open && !document.hidden,
        frontPose
      );
      showcaseController = controller;
      attachFirstDragListener(viewer);

      viewer.addEventListener("load", async () => {
        if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id || dialogEl.open) return;

        const mezcla = window.MacaFotoA3D?.preparar(viewer, originPose) || null;
        if (shouldScan) {
          controller.applyPose(originPose);
          mezcla?.revelar();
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

            showcaseScanCancel = (mezcla ? runPhotoReveal : runGoldenScanReveal)({
              mezcla,
              stageEl: showcaseStage,
              photoWrap: showcasePhotoWrap,
              modelWrap: showcaseModelWrap,
              beamEl: showcaseScanBeam,
              onPhaseChange(phaseName) {
                if (seq === showcaseLoadSeq) showcasePhase = phaseName;
              },
              // Con un ramo abierto encima, la vitrina termina igual su entrada: al cerrarlo está completa y con sus botones.
              onPerspectiveStart() {
                if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id) return;
                controller.transitionToFrontPose(originPose, (inercia) => {
                  if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id) return;
                  const gira = showcaseRotateState.autoRotate && showcaseInView && !dialogEl.open && !prefersReducedMotion();
                  showcasePhase = gira ? "rotating" : "ready";
                  controller.startRotationRamp(frontPose, inercia);
                }, mezcla ? REVELA_TIEMPOS : null);
              },
              onScanRevealComplete() {
                if (seq !== showcaseLoadSeq || activeShowcaseId !== ramo.id) return;
                showcasePhase = "uniform-transition";
                finishRevealUI();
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
    showcaseById.clear();
    for (const r of showcaseList) showcaseById.set(r.id, r);
    if (showcaseList.length === 0 || !showcaseSection) return;

    bindViewerControls(
      showcaseControls,
      () => showcaseController,
      showcaseRotateState
    );

    showcaseSection.hidden = false;
    showcaseThumbs.replaceChildren();

    const fragment = document.createDocumentFragment();
    showcaseList.forEach((ramo) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "showcase-thumb";
      btn.dataset.showcaseId = ramo.id;
      btn.setAttribute("aria-pressed", "false");

      const thumbImg = document.createElement("img");
      const thumbSrc = bouquetThumbUrl(ramo.foto);
      marcarRespaldo117(thumbImg, ramo);
      if ("IntersectionObserver" in window) {
        thumbImg.src = TRANSPARENT_PIXEL;
        thumbImg.dataset.src = thumbSrc;
      } else {
        thumbImg.src = thumbSrc;
      }
      thumbImg.alt = "";
      thumbImg.width = 76;
      thumbImg.height = 76;
      thumbImg.loading = "lazy";
      thumbImg.decoding = "async";

      const label = document.createElement("span");
      label.textContent = ramo.nombre;

      btn.append(thumbImg, label);
      btn.addEventListener("pointerenter", (event) => { if (event.pointerType !== "touch") prefetchRamoModel(ramo); }, { passive: true });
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

    // L-05: modo elegido por MACA. data-vitrina="flechas|lista" en <html> (alternativas internas de K-38) sigue valiendo.
    showcaseModo = resolverModoVitrina();
    const navHtml = document.documentElement.dataset.vitrina;
    if (showcaseModo.navegacion === "solo" && (navHtml === "flechas" || navHtml === "lista")) showcaseModo.navegacion = navHtml;
    document.documentElement.dataset.vitrinaNav = showcaseModo.navegacion;
    showcaseSection.dataset.destacado = showcaseModo.destacado;

    // K-38 D (10 dic): el ramo de exhibición; el giro se detiene al arrastrar; flechas para data-vitrina="flechas".
    updateShowcaseMeta(showcaseById.get(showcaseModo.destacadoId) || showcaseList.find((r) => r.vitrina === true) || showcaseList[0]);
    if (showcaseStage && !showcaseStage.dataset.k38) {
      showcaseStage.dataset.k38 = "1";
      // K-38 D · sigue girando (Ignacio, 10 dic): al soltarlo, el ramo vuelve a girar como siempre.
      const flechaSvg = (d) => `<svg class="flecha flecha-${d < 0 ? "izquierda" : "derecha"}" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d < 0 ? '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 6 5 12 11 18"/>' : '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/>'}</svg>`;
      const vecino = vecinoDeVitrina;
      [-1, 1].forEach((d) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `vitrina-flecha vitrina-flecha-${d < 0 ? "prev" : "next"}`;
        btn.setAttribute("aria-label", d < 0 ? "Ramo anterior" : "Ramo siguiente");
        btn.innerHTML = flechaSvg(d);
        btn.addEventListener("pointerenter", () => prefetchRamoModel(vecino(d)), { passive: true });
        btn.addEventListener("click", () => {
          const ramo = vecino(d);
          if (!ramo || ramo.id === activeShowcaseId) return;
          playSound("roce");
          updateShowcaseMeta(ramo, true);
          if (showcaseLoadedOnce) mountShowcase3D(ramo);
        });
        showcaseStage.append(btn);
      });
      actualizarFlechasVitrina();
    }

    // Carga perezosa y pausa de render cuando sale de pantalla
    let vitrinaEnEspera = false;
    const montarVitrinaEnCalma = () => {
      if (vitrinaEnEspera) return;
      vitrinaEnEspera = true;
      cuandoPareElScroll(() => {
        vitrinaEnEspera = false;
        if (!showcaseInView || dialogEl.open || showcaseModelSlot.querySelector("model-viewer")) return;
        mountShowcase3D(showcaseById.get(activeShowcaseId) || showcaseList[0]);
      });
    };
    if ("IntersectionObserver" in window) {
      const showcaseObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            showcaseInView = entry.isIntersecting;
            const existingViewer = showcaseModelSlot.querySelector("model-viewer");

            if (entry.isIntersecting && !showcaseLoadedOnce) {
              showcaseLoadedOnce = true;
              showcaseThumbs.querySelectorAll("img[data-src]").forEach(hydrateCardImage);
              mostrarRamoActivoEnRepisa();
              montarVitrinaEnCalma();
            } else if (!entry.isIntersecting) {
              if (showcaseController) {
                showcaseController.pause();
              }
            } else if (entry.isIntersecting && showcaseLoadedOnce && !dialogEl.open) {
              if (!existingViewer) {
                montarVitrinaEnCalma();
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
    descartarPrevio();
    if (dialogScanCancel) {
      dialogScanCancel();
      dialogScanCancel = null;
    }
    if (dialogController) {
      dialogController.destroy();
      dialogController = null;
    }
    dialog3dSlot.replaceChildren();
    dialog3dWrap.classList.remove("is-ready", "is-scanning");
    dialogEl.classList.remove("is-entrando", "is-cerca");
    dialog3dWrap.hidden = true;
    dialogPhotoWrap.classList.remove("is-faded", "is-scanning");
    dialogPhotoWrap.hidden = false;
    resetScanVisuals(dialogPhotoWrap, dialog3dWrap, dialogScanBeam);
    dialog3dStatus.hidden = true;
    dialog3dStatus.textContent = "";
    if (dialog3dControls) dialog3dControls.hidden = true;
    if (dialogDragHint) dialogDragHint.hidden = true;
    if (dialog3dCaption) dialog3dCaption.hidden = true;
    ponerBoton3D(false);
  }

  /* Jalar para ver en 3D (L-14, idea de Ignacio). La foto y el 3D comparten tarjeta y un valor los une: --p va de 0 (foto) a
     1 (3D). Con él la foto crece hasta el centro, el botón baja hasta el pie, el texto se va con el dedo y «Pedir este ramo
     por WhatsApp» se recoge en «Pedir» (tanda-2.css). En escritorio el texto tiene su columna y el botón solo se pulsa. */
  const dialogNombre = document.getElementById("dialog-nombre");
  function ponerBoton3D(en3D) {
    [".jale-foto", ".jale-3d"].forEach((sel, i) => dialog3dToggle.querySelector(sel).setAttribute("aria-hidden", String(en3D === (i === 0))));
  }
  const AMPLIO = "is-3d-amplio";
  const dialogFila = dialog3dToggle.parentElement;
  const dialogBody = dialogEl.querySelector(".dialog-body");
  const conDedo = window.matchMedia("(max-width: 639px)");
  let jaleP = 0;
  let jaleViaje = 1;
  let jaleVelocidad = 0;
  let jaleCuadro = 0;
  let jaleFin = null;
  let jale = null;
  let jaleSoltado = -1000;

  function ponerJale(p) {
    jaleP = p;
    dialogEl.style.setProperty("--p", p.toFixed(4));
    dialogEl.classList.toggle("is-jalando", p > 0 && p < 1);
  }
  function pararJale() {
    window.cancelAnimationFrame(jaleCuadro);
    if (jaleFin) jaleFin();
    jaleFin = null;
  }
  // Resorte sin rebote: sale con la velocidad del dedo y termina en unos 400 ms.
  function llevarJale(meta) {
    pararJale();
    let v = jaleVelocidad;
    jaleVelocidad = 0;
    if (!conDedo.matches || prefersReducedMotion() || jaleP === meta) {
      ponerJale(meta);
      return Promise.resolve();
    }
    return new Promise((listo) => {
      jaleFin = listo;
      let antes = performance.now();
      const paso = (ahora) => {
        const dt = Math.min(0.032, Math.max(0, ahora - antes) / 1000) / 4;
        antes = ahora;
        let p = jaleP;
        for (let i = 0; i < 4; i += 1) {
          v += (210 * (meta - p) - 29 * v) * dt;
          p += v * dt;
        }
        if (Math.abs(meta - p) < 0.002 && Math.abs(v) < 0.05) {
          ponerJale(meta);
          jaleFin = null;
          listo();
          return;
        }
        ponerJale(Math.min(1.03, Math.max(-0.03, p)));
        jaleCuadro = window.requestAnimationFrame(paso);
      };
      jaleCuadro = window.requestAnimationFrame(paso);
    });
  }

  // La foto usa el hueco que deja el texto; se mide al abrir y cuando cambia el tamaño de la tarjeta o del texto.
  function medirJale() {
    if (!dialogEl.open) return;
    const poner = (nombre, valor) => dialogEl.style.setProperty(nombre, valor);
    dialogEl.classList.remove("is-desborda");
    if (!conDedo.matches) return;
    const alto = dialogEl.clientHeight;
    const ancho = dialogEl.clientWidth;
    const boton = dialog3dToggle.hidden ? 0 : 60;
    const anchoDe = (dentro, sel) => dentro.querySelector(sel).offsetWidth;
    // Con letra muy grande no caben los renglones o los dos botones: la tarjeta se desplaza y el botón solo se pulsa.
    const noCabe = alto - dialogBody.offsetHeight - boton < 190
      || anchoDe(dialogWhatsapp, ".pedir-largo") + 24 > dialogWhatsapp.offsetParent.offsetWidth
      || anchoDe(dialog3dToggle, ".jale-3d") + anchoDe(dialogWhatsapp, ".pedir-corto") + 110 > ancho;
    dialogEl.classList.toggle("is-desborda", noCabe);
    const bajo = dialogBody.offsetHeight;
    const hueco = Math.max(190, alto - bajo - boton) - 12;
    const altoReal = Math.max(alto, bajo + boton + 190);
    const lado = Math.min(ancho, alto);
    const escala = Math.min(1, hueco / lado);
    poner("--foto-s0", escala.toFixed(4));
    poner("--foto-y0", `${(12 + hueco / 2 - altoReal / 2).toFixed(1)}px`);
    poner("--piso-y0", `${(12 + hueco / 2 + (lado * escala) / 2 - 16).toFixed(1)}px`);
    poner("--bajo", `${bajo}px`);
    const [deFoto, de3D] = [".jale-foto", ".jale-3d"].map((sel) => anchoDe(dialog3dToggle, sel));
    const pie = parseFloat(getComputedStyle(dialogBody).paddingBottom);
    const orilla = ancho < 330 ? 12 : 16;
    const fijo = ancho < 330 ? 18 + 6 + 20 : 18 + 8 + 32;
    poner("--jale-w0", `${deFoto + fijo}px`);
    poner("--jale-w1", `${de3D + fijo}px`);
    poner("--jale-x1", `${orilla - (ancho - de3D - fijo) / 2}px`);
    poner("--pedir-w1", `${anchoDe(dialogWhatsapp, ".pedir-corto") + 34}px`);
    jaleViaje = Math.max(80, bajo + 4 - pie);
    poner("--viaje", `${jaleViaje}px`);
  }
  if (typeof ResizeObserver === "function") {
    const mirar = new ResizeObserver(() => {
      medirJale();
      if (!previo || previo.medida !== medidaEscenario()) {
        descartarPrevio();
        programarPrevio();
      }
    });
    mirar.observe(dialogEl);
    mirar.observe(dialogBody);
  }

  function quitarAmplio() {
    pararJale();
    jale = null;
    dialogEl.classList.remove(AMPLIO, "is-volviendo");
    ponerJale(0);
  }
  async function entrarAmplio() {
    jale = null; // un dedo que siga abajo ya no manda
    dialogEl.scrollTop = 0;
    dialogEl.classList.add(AMPLIO);
    await llevarJale(1);
  }
  function salirAmplio() {
    jale = null;
    dialogEl.classList.remove(AMPLIO, "is-volviendo");
    return volverALaFoto();
  }
  function volverALaFoto() {
    return llevarJale(0).then(() => programarPrevio());
  }

  /* El dedo manda: la foto, el botón y el texto se jalan hacia abajo para entrar al 3D; el botón, hacia arriba, para volver. */
  dialogEl.addEventListener("pointerdown", (event) => {
    if (!conDedo.matches || jale || ramoCerrando || !event.isPrimary || event.button || !currentRamo || !currentRamo.modelo3d) return;
    const enBoton = dialog3dToggle.contains(event.target);
    const en3D = dialogEl.classList.contains(AMPLIO);
    const enTarjeta = !en3D && event.target !== dialogEl && !dialogWhatsapp.contains(event.target) && !dialogCloseBtn.contains(event.target);
    if (dialogEl.classList.contains("is-desborda") || !(enBoton || enTarjeta)) return;
    jale = { id: event.pointerId, inicio: event.clientY, y: event.clientY, t: event.timeStamp, p0: jaleP, en3D, meta: en3D ? 0.66 : 0.34, movido: false, v: 0 };
  }, { passive: true });
  window.addEventListener("pointermove", (event) => {
    if (!jale || event.pointerId !== jale.id) return;
    const dy = event.clientY - jale.inicio;
    if (!jale.movido) {
      if (Math.abs(dy) < 6) return;
      jale.movido = true;
      jale.inicio += Math.sign(dy) * 6;
      pararJale();
      jale.p0 = jaleP;
      if (jale.en3D) {
        // Con el modelo a la vista, la foto regresa encima de él; a media carga o a medio barrido se suelta y ya.
        if (dialog3dWrap.classList.contains("is-ready") && !dialogScanCancel) dialogEl.classList.add("is-volviendo");
        else {
          resetDialog3DView();
          dialogEl.classList.remove(AMPLIO);
          jale.en3D = false;
        }
      }
    }
    const pasado = Math.max(1, event.timeStamp - jale.t);
    jale.v += ((event.clientY - jale.y) / jaleViaje / (pasado / 1000) - jale.v) * Math.min(1, pasado / 40);
    jale.y = event.clientY;
    jale.t = event.timeStamp;
    const p = jale.p0 + (event.clientY - jale.inicio) / jaleViaje;
    ponerJale(p < 0 ? Math.max(-0.03, p * 0.12) : p > 1 ? Math.min(1.03, 1 + (p - 1) * 0.12) : p);
  }, { passive: true });
  function soltarJale(event) {
    if (!jale || event.pointerId !== jale.id) return;
    const { movido, en3D, meta } = jale;
    const v = event.timeStamp - jale.t > 90 ? 0 : jale.v;
    jale = null;
    if (!movido) return;
    jaleSoltado = event.timeStamp;
    jaleVelocidad = Math.min(9, Math.max(-9, v));
    // Basta con recorrer un tercio en cualquier sentido, o un tirón corto.
    const a3D = event.type === "pointercancel" ? en3D : jaleP + v * 0.16 > meta;
    if (a3D && en3D) llevarJale(1).then(() => { if (!jale) dialogEl.classList.remove("is-volviendo"); });
    else if (a3D) showDialog3DView(currentRamo);
    else if (en3D) {
      resetDialog3DView();
      salirAmplio();
    } else volverALaFoto();
  }
  window.addEventListener("pointerup", soltarJale, { passive: true });
  window.addEventListener("pointercancel", soltarJale, { passive: true });

  // Al voltear el celular o cambiar el ancho de la ventana, el ramo se vuelve a encuadrar (ya sin barrido).
  let amplioAncho = innerWidth;
  let amplioTimer = 0;
  window.addEventListener("resize", () => {
    if (Math.abs(innerWidth - amplioAncho) < 60) return; // la barra del navegador solo cambia el alto
    amplioAncho = innerWidth;
    window.clearTimeout(amplioTimer);
    const reencuadrar = () => {
      if (dialogScanCancel) amplioTimer = window.setTimeout(reencuadrar, 400); // primero termina el barrido
      else if (dialogEl.open && !ramoCerrando && dialogController && dialogEl.classList.contains(AMPLIO)) showDialog3DView(currentRamo);
    };
    amplioTimer = window.setTimeout(reencuadrar, 250);
  }, { passive: true });

  // Mientras un dedo gira el ramo, los botones no reciben toques; vuelven 300 ms después de soltarlo.
  let giroTimer = 0;
  dialog3dSlot.addEventListener("pointerdown", () => {
    window.clearTimeout(giroTimer);
    dialogEl.classList.add("is-girando");
    const soltar = () => {
      window.clearTimeout(giroTimer);
      giroTimer = window.setTimeout(() => dialogEl.classList.remove("is-girando"), 300);
    };
    window.addEventListener("pointerup", soltar, { once: true, passive: true });
    window.addEventListener("pointercancel", soltar, { once: true, passive: true });
  }, { passive: true });

  function avisarFalla3D(texto) {
    dialog3dStatus.hidden = false;
    dialog3dStatus.textContent = texto;
  }

  // Arma el visor del ramo en su lugar. `listo` llega con el modelo leído, su pintura puesta y encuadrado sobre la foto.
  function montarVisor(ramo) {
    const shouldScan = !scannedRamoIds.has(ramo.id) && Boolean(ramo.encuadre) && !prefersReducedMotion();
    const originPose = parseEncuadre(ramo.encuadre);
    const frontPose = frontPoseFor(originPose);
    const viewer = createConfiguredModelViewer(ramo, shouldScan ? originPose : frontPose, shouldScan);
    const controller = createViewerMotionController(
      viewer,
      dialogRotateState,
      () => dialogEl.open && !dialog3dWrap.hidden && !document.hidden,
      frontPose
    );
    viewer.setAttribute("touch-action", "none");
    attachFirstDragListener(viewer);
    const pieza = { ramo, viewer, controller, shouldScan, originPose, frontPose, mezcla: null, lista: false, medida: medidaEscenario() };
    pieza.listo = new Promise((listo, fallo) => {
      viewer.addEventListener("load", async () => {
        if (!viewer.isConnected) return;
        pieza.mezcla = window.MacaFotoA3D?.preparar(viewer, originPose) || null;
        controller.applyPose(shouldScan ? originPose : frontPose);
        if (shouldScan) pieza.mezcla?.revelar();
        await doubleRaf();
        if (!viewer.isConnected) return;
        encuadrarAmplio(viewer, originPose, frontPose, controller);
        if (!shouldScan) controller.tightenUserBounds();
        controller.applyPose(shouldScan ? originPose : frontPose);
        pieza.lista = true;
        listo();
      });
      viewer.addEventListener("error", () => {
        if (!pieza.lista) fallo(new Error("modelo"));
        else if (previo === pieza) descartarPrevio(); // se perdió ya armado: al jalar se arma otro
        else if (dialogController === controller) avisarFalla3D("No se pudo cargar el modelo 3D en este momento.");
      });
    });
    pieza.listo.catch(() => {});
    // El botón no lleva relleno; al acercar el ramo queda detrás de su texto y entonces toma uno.
    viewer.addEventListener("camera-change", () => {
      if (dialog3dWrap.classList.contains("is-ready")) dialogEl.classList.toggle("is-cerca", controller.acercado() > 1.2);
    });
    dialog3dSlot.replaceChildren(viewer);
    return pieza;
  }

  /* El ramo previo (#682, en computadora desde #685). Armar el visor, leer el modelo y subir su pintura tarda de 0.2 a 1.5 s, y
     esa espera quedaba entre soltar el dedo, o dar clic, y ver la luz. Con la ficha abierta se arma debajo de la foto, sin verse
     ni recibir toques, y al pedirlo ya está. Con ahorro de datos, o si lo piden antes, se arma al llegar. */
  const PREVIO_ESPERA_MS = 450; // cuando la tarjeta ya terminó de abrir
  let previo = null;
  let previoTimer = 0;
  const medidaEscenario = () => [dialogMediaStage.clientWidth, dialogMediaStage.clientHeight, dialogImg.clientWidth].join();
  function descartarPrevio() {
    window.clearTimeout(previoTimer);
    if (!previo) return;
    previo.controller.destroy();
    previo = null;
    dialog3dSlot.replaceChildren();
    taparPrevio(false);
  }
  function taparPrevio(tapado) {
    dialog3dWrap.classList.toggle("is-previo", tapado);
    dialog3dWrap.inert = tapado;
  }
  function programarPrevio(espera = PREVIO_ESPERA_MS) {
    window.clearTimeout(previoTimer);
    previoTimer = window.setTimeout(async () => {
      const ramo = currentRamo;
      const seq = dialogLoadSeq;
      const cabe = () => !previo && seq === dialogLoadSeq && ramo && ramo.modelo3d && ramo === currentRamo && dialogEl.open && !ramoCerrando
        && dialog3dWrap.hidden && !document.hidden && !(jale && jale.movido) && !navigator.connection?.saveData;
      if (!cabe()) return;
      try {
        await loadModelViewerScript();
        if (!cabe()) return;
        taparPrevio(true);
        const pieza = montarVisor(ramo);
        previo = pieza;
        pieza.listo.catch(() => { if (previo === pieza) descartarPrevio(); }); // al jalar se intenta otra vez y ahí se avisa
      } catch (_err) { /* sin visor: al jalar se avisa */ }
    }, espera);
  }
  // Si el mouse o el teclado llegan al botón antes, el ramo se arma en ese momento. Con el dedo no: trabaría el gesto.
  ["pointerenter", "focus"].forEach((tipo) => dialog3dToggle.addEventListener(tipo, () => { if (!conDedo.matches) programarPrevio(0); }));
  function tomarPrevio(ramo) {
    window.clearTimeout(previoTimer);
    if (previo && (previo.ramo !== ramo || previo.medida !== medidaEscenario())) descartarPrevio();
    const pieza = previo;
    previo = null;
    taparPrevio(false);
    return pieza;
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
    let pieza = tomarPrevio(ramo);
    if (pieza) dialogController = pieza.controller;
    else dialog3dSlot.replaceChildren();

    dialogPhotoWrap.hidden = false;
    dialogPhotoWrap.classList.remove("is-faded", "is-scanning");
    dialog3dWrap.classList.remove("is-ready", "is-scanning");
    dialogEl.classList.remove("is-entrando", "is-cerca");
    resetScanVisuals(dialogPhotoWrap, dialog3dWrap, dialogScanBeam);
    dialog3dWrap.hidden = false;
    if (dialog3dCaption) dialog3dCaption.hidden = false;
    if (dialog3dControls) dialog3dControls.hidden = true;
    if (dialogDragHint) dialogDragHint.hidden = true;
    ponerBoton3D(true);
    dialog3dStatus.hidden = Boolean(pieza?.lista);
    dialog3dStatus.textContent = pieza?.lista ? "" : "Cargando vista 3D…";

    const vigente = () => seq === dialogLoadSeq && dialogEl.open && Boolean(currentRamo) && currentRamo.id === ramo.id && !dialog3dWrap.hidden;
    try {
      const llegada = entrarAmplio();
      if (!pieza) {
        await llegada; // el visor se monta al llegar, para no trabar el gesto
        await loadModelViewerScript();
        if (!vigente()) return;
        pieza = montarVisor(ramo);
        dialogController = pieza.controller;
      }
      await pieza.listo;
      if (!vigente()) return;
      const { controller, mezcla, shouldScan, originPose, frontPose } = pieza;
      if (shouldScan && !mezcla) {
        await llegada; // el barrido anterior no viaja con la foto
        if (!vigente()) return;
      } else if (jaleP < 1 && conDedo.matches) {
        // La foto sigue en camino: el 3D viaja con ella y la luz no espera a que llegue.
        dialogEl.classList.add("is-entrando");
        llegada.then(() => { if (seq === dialogLoadSeq) dialogEl.classList.remove("is-entrando"); });
      }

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
        const tiempos = conDedo.matches ? REVELA_TIEMPOS : REVELA_AL_CLIC;
        scannedRamoIds.add(ramo.id);
        dialogScanCancel = (mezcla ? runPhotoReveal : runGoldenScanReveal)({
          mezcla,
          tiempos,
          stageEl: dialogMediaStage,
          photoWrap: dialogPhotoWrap,
          modelWrap: dialog3dWrap,
          beamEl: dialogScanBeam,
          onPerspectiveStart() {
            if (!vigente()) return;
            controller.transitionToFrontPose(originPose, (inercia) => {
              if (vigente()) controller.startRotationRamp(frontPose, inercia);
            }, mezcla ? tiempos : null);
          },
          onScanRevealComplete() {
            if (vigente()) finishDialogUI();
          },
          onAllDone() {
            dialogScanCancel = null;
          }
        });
      } else {
        dialog3dWrap.classList.add("is-ready");
        dialogPhotoWrap.classList.add("is-faded");
        finishDialogUI();
        if (dialogRotateState.autoRotate && !prefersReducedMotion()) controller.startRotationRamp();
      }
    } catch (error) {
      if (seq !== dialogLoadSeq) return;
      avisarFalla3D(error?.message === "modelo"
        ? "No se pudo cargar el modelo 3D en este momento."
        : "No se pudo cargar el visor 3D (requiere conexión).");
    }
  }

  let clicAtendido = -1000;
  dialog3dToggle.addEventListener("click", (event) => {
    if (event.detail && event.timeStamp - jaleSoltado < 400) return; // el dedo venía jalando
    if (!currentRamo || !currentRamo.modelo3d) return;
    if (event.detail > 1 && event.timeStamp - clicAtendido < 350) return; // un doble clic cuenta como uno: si no, entra y sale
    clicAtendido = event.timeStamp;
    const is3DActive = !dialog3dWrap.hidden;
    // No button sound: the scan sweep plays its own sound when the bouquet is scanned for the first time.
    if (is3DActive) {
      resetDialog3DView();
      salirAmplio();
    } else {
      showDialog3DView(currentRamo);
    }
  });

  function triggerDialogPetals(mood) {
    if (prefersReducedMotion() || !dialogPetalBurst) return;
    dialogPetalBurst.replaceChildren();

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
    quitarAmplio();
    marcarRespaldo117(dialogImg, ramo);
    dialogImg.src = ramo.foto;
    dialogImg.alt = `Ramo ${ramo.nombre}: ${ramo.descripcion}`;
    ponerTextoPagina117(dialogStyle, ramo.estiloLabel);
    ponerTextoPagina117(dialogTitle, ramo.nombre);
    if (dialogNombre) dialogNombre.textContent = ramo.nombre;
    ponerTextoPagina117(dialogDesc, descripcionVisible(ramo));
    dialogJumbo.hidden = !ramo.tieneJumbo;
    if (dialogPrices) {
      dialogPrices.replaceChildren();
      const tamanos = ramo.precios && Array.isArray(ramo.precios.tamanos) ? ramo.precios.tamanos : [];
      dialogPrices.hidden = tamanos.length === 0;
      for (const tamano of tamanos) {
        const linea = document.createElement("span");
        linea.className = "dialog-price-line";
        // «Desde $850», igual que en su tarjeta; con varios tamaños, «Grande: $1,200».
        ponerTextoPagina117(linea, `${tamano.etiqueta}${tamano.etiqueta === "Desde" ? "" : ":"} ${formatoPrecioPagina117(tamano.centavos)}`);
        dialogPrices.appendChild(linea);
      }
    }
    dialog3dToggle.hidden = !ramo.modelo3d;
    dialogWhatsapp.href = buildWhatsAppHref(ramo.nombre);
    document.body.setAttribute("data-mood", ramo.mood);
    programarPrevio();
  }

  function openRamoDetail(ramo, triggerEl, { en3D = false } = {}) {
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
        medirJale();
        document.body.classList.add("is-dialog-open");
      }, () => {
        dialogImg.style.viewTransitionName = "";
        triggerDialogPetals(ramo.mood);
        if (dialogCloseBtn) dialogCloseBtn.focus({ preventScroll: true });
      });
    } else {
      populateDialog(ramo);
      if (!dialogEl.open) dialogEl.showModal();
      medirJale();
      document.body.classList.add("is-dialog-open");
      triggerDialogPetals(ramo.mood);
      if (dialogCloseBtn) dialogCloseBtn.focus({ preventScroll: true });
      if (en3D) showDialog3DView(ramo);
    }
  }

  // Un toque en el ramo de la vitrina lo abre en el 3D amplio (#663); arrastrarlo lo sigue girando ahí mismo.
  showcaseModelSlot.tabIndex = -1; // a donde regresa el foco al cerrar
  let vitrinaToque = null;
  showcaseModelSlot.addEventListener("pointerdown", (event) => {
    vitrinaToque = vitrinaToque && !event.isPrimary ? null : { x: event.clientX, y: event.clientY, t: event.timeStamp };
  }, { passive: true });
  showcaseModelSlot.addEventListener("click", (event) => {
    const toque = vitrinaToque;
    vitrinaToque = null;
    const ramo = catalogById.get(activeShowcaseId);
    if (!toque || !ramo || !ramo.modelo3d || showcaseScanCancel) return;
    if (event.timeStamp - toque.t > 350 || Math.hypot(event.clientX - toque.x, event.clientY - toque.y) > 8) return;
    const abrir = () => openRamoDetail(ramo, showcaseModelSlot, { en3D: true });
    if (window.MacaCarga) window.MacaCarga.completos().then(abrir); // con red lenta, la tarjeta espera su hoja de estilos
    else abrir();
  });

  function restoreShowcaseAfterDialog() {
    if (document.body.getAttribute("data-active-view") !== "home") return;
    if (!showcaseInView || !showcaseLoadedOnce) return;
    const existing = showcaseModelSlot.querySelector("model-viewer");
    if (!existing) {
      const current = showcaseById.get(activeShowcaseId) || showcaseList[0];
      if (current) mountShowcase3D(current);
    } else if (showcaseController && showcaseRotateState.autoRotate && !prefersReducedMotion() && !pendingShowcaseReveal && !showcaseScanCancel) {
      // K-22 (tanda 2): la vitrina espera quieta 2 s antes de volver a girar; si giraba en el mismo cuadro en que
      // terminaba la transición, el ramo «llegaba» dos veces.
      window.clearTimeout(showcaseResumeTimer);
      showcaseResumeTimer = window.setTimeout(() => {
        if (dialogEl.open || document.body.getAttribute("data-active-view") !== "home") return;
        if (!showcaseController || !showcaseRotateState.autoRotate || pendingShowcaseReveal || showcaseScanCancel) return;
        showcasePhase = "rotating";
        showcaseController.resume();
      }, 2000);
    }
  }
  let showcaseResumeTimer = 0;

  // K-22 B (tanda 2): cerrar con peso. La tarjeta y el texto se van primero (120 ms, bajan 8 px); luego la foto vuela
  // a su lugar (320 ms) y se asienta 14 px, como los ramos del inicio (settleCenter). El dock vuelve con la foto.
  const RAMO_SALIDA = [".dialog-body", "#dialog-close", "#dialog-3d-controls", "#dialog-3d-toggle", "#dialog-3d-caption", "#dialog-drag-hint", "#dialog-nombre", ".dialog-spotlight"];
  let ramoCerrando = false;

  function closeRamoDetail() {
    if (!dialogEl.open || ramoCerrando) return;

    resetDialog3DView();
    if (dialogPetalBurst) dialogPetalBurst.replaceChildren();

    const targetImg =
      lastTriggerEl && document.contains(lastTriggerEl)
        ? lastTriggerEl.querySelector("img")
        : null;

    const canUseViewTransition =
      typeof document.startViewTransition === "function" &&
      !prefersReducedMotion() &&
      targetImg;

    if (canUseViewTransition) {
      ramoCerrando = true;
      // Errores de la tanda 2 (8 dic): con el texto se van también el fondo de la tarjeta, su sombra y el velo; solo
      // queda la foto para volar (styles.css, .is-saliendo).
      dialogEl.classList.add("is-saliendo");
      const salida = RAMO_SALIDA
        .map((sel) => dialogEl.querySelector(sel))
        .filter((el) => el && !el.hidden && el.getClientRects().length && typeof el.animate === "function")
        .map((el) => el.animate(
          [{ opacity: 1, transform: "translate3d(0, 0, 0)" }, { opacity: 0, transform: "translate3d(0, 8px, 0)" }],
          { duration: 120, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
        ));
      const volar = () => {
        document.documentElement.classList.add("is-ramo-regresando");
        dialogImg.style.viewTransitionName = "ramo-photo";
        startMacaViewTransition(() => {
          salida.forEach((a) => a.cancel());
          dialogImg.style.viewTransitionName = "";
          dialogEl.close();
          dialogEl.classList.remove("is-saliendo", "is-de-vuelta");
          quitarAmplio();
          document.body.classList.remove("is-dialog-open");
          currentRamo = null;
          document.body.setAttribute("data-mood", "");
          targetImg.style.viewTransitionName = "ramo-photo";
          targetImg.style.translate = "0 14px";
        }, () => {
          ramoCerrando = false;
          document.documentElement.classList.remove("is-ramo-regresando");
          targetImg.style.viewTransitionName = "";
          targetImg.style.translate = "";
          if (typeof targetImg.animate === "function") {
            targetImg.animate([{ translate: "0 14px" }, { translate: "0 0" }], { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
          }
          restoreShowcaseAfterDialog();
          if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
            lastTriggerEl.focus({ preventScroll: true });
          }
        });
      };
      if (salida.length) Promise.all(salida.map((a) => a.finished)).then(volar, volar);
      else volar();
    } else {
      dialogEl.close();
      limpiarCierre();
    }
  }
  function limpiarCierre() {
    dialogEl.classList.remove("is-de-vuelta");
    document.body.classList.remove("is-dialog-open");
    quitarAmplio();
    currentRamo = null;
    document.body.setAttribute("data-mood", "");
    restoreShowcaseAfterDialog();
    if (lastTriggerEl && typeof lastTriggerEl.focus === "function") lastTriggerEl.focus();
  }
  // Dos Escape o dos «atrás» muy seguidos cierran sin pasar por closeRamoDetail.
  dialogEl.addEventListener("close", () => {
    if (dialogEl.open || ramoCerrando || !document.body.classList.contains("is-dialog-open")) return;
    const en3D = dialogEl.classList.contains(AMPLIO);
    resetDialog3DView();
    if (en3D) {
      // Jalar no le cuenta a Chrome como toque, así que «atrás» desde el 3D puede cerrar sin preguntar: vuelve en la foto.
      dialogEl.classList.add("is-de-vuelta");
      dialogEl.showModal();
      dialog3dToggle.focus({ preventScroll: true });
      salirAmplio();
      return;
    }
    limpiarCierre();
  });

  dialogCloseBtn.addEventListener("click", closeRamoDetail);
  // El velo cierra si ahí empezó y terminó el toque; un arrastre que entra o sale de la tarjeta no cuenta.
  let enVelo = false;
  dialogEl.addEventListener("pointerdown", (event) => { enVelo = event.target === dialogEl; }, { passive: true });
  dialogEl.addEventListener("pointerup", (event) => { enVelo &&= event.target === dialogEl; }, { passive: true });
  dialogEl.addEventListener("click", (event) => {
    if (event.target === dialogEl && enVelo) closeRamoDetail();
  });
  // La rueda sobre el ramo no mueve la página de atrás; con Ctrl acerca la página y no se toca.
  dialogEl.addEventListener("wheel", (event) => {
    if (event.ctrlKey) return;
    const corre = [dialogEl, dialogBody].some((el) => el.contains(event.target) && el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflowY === "auto");
    if (!corre) event.preventDefault();
  }, { passive: false });
  dialogEl.addEventListener("cancel", (event) => {
    if (!event.cancelable) return; // el navegador ya decidió cerrar; limpia el evento close
    event.preventDefault();
    // «Atrás» del celular y Escape salen primero del 3D amplio a la foto; otro más cierra el ramo.
    if (dialogEl.classList.contains(AMPLIO) && !ramoCerrando) {
      resetDialog3DView();
      salirAmplio();
      dialog3dToggle.focus({ preventScroll: true });
      return;
    }
    closeRamoDetail();
  });

  /* ---------------- Clic en los 3 ramos recortados del hero ---------------- */
  document.querySelectorAll("[data-open-ramo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-open-ramo");
      const found = catalogById.get(id);
      if (found) openRamoDetail(found, btn);
      else {
        const catalogo = document.getElementById("catalogo");
        if (catalogo && typeof catalogo.scrollIntoView === "function") {
          catalogo.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
        } else {
          window.location.hash = "#catalogo";
        }
      }
    });
  });

  /* ---------------- Parallax 2 capas en hero + pétalos con velocidad de scroll ---------------- */
  function setupScrollMotion() {
    if (prefersReducedMotion()) return;

    const baseRotations = [24, -36, 42, -18, 15];
    const petalItems = Array.from(document.querySelectorAll(".petal"), (el, idx) => ({
      el,
      speed: Number.parseFloat(el.dataset.speed || "0.05") || 0.05,
      baseRot: baseRotations[idx % baseRotations.length],
      dir: idx % 2 === 0 ? 0.55 : -0.55,
      phaseOffset: idx * 1.1
    }));
    const heroLayerLeft = document.querySelector(".hero-layer-left");
    const heroLayerCenter = document.querySelector(".hero-layer-center");
    const heroLayerRight = document.querySelector(".hero-layer-right");

    // Sin leer scrollY al cargar: esa lectura obligaba a acomodar toda la página antes de tiempo (#650).
    let lastY = -1;
    let lagY = 0;
    let smoothedVelocity = 0;
    let lastHeroProgress = -1;
    let rafId = 0;

    const isViewMuted = () => {
      const v = document.body.dataset.activeView;
      return v === "como-pedir" || v === "nosotras";
    };

    function updateFrame() {
      rafId = 0;
      if (document.hidden || prefersReducedMotion()) return;

      const y = window.scrollY;
      if (lastY < 0) lastY = lagY = y;
      if (isViewMuted()) {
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
      if (document.body.dataset.activeView === "home") {
        const heroProgress = Math.max(0, Math.min(1, y / 520));
        if (heroProgress !== lastHeroProgress) {
          lastHeroProgress = heroProgress;
          if (heroLayerLeft) {
            heroLayerLeft.style.transform = `translate3d(${(-(heroProgress * 18)).toFixed(1)}px, ${(-(heroProgress * 10)).toFixed(1)}px, 0)`;
          }
          if (heroLayerRight) {
            heroLayerRight.style.transform = `translate3d(${(heroProgress * 18).toFixed(1)}px, ${(-(heroProgress * 10)).toFixed(1)}px, 0)`;
          }
          if (heroLayerCenter) {
            heroLayerCenter.style.transform = `translate3d(0, ${(-(heroProgress * 16)).toFixed(1)}px, 0) scale(${(1 + heroProgress * 0.04).toFixed(3)})`;
          }
        }
      }

      // Pétalos con continuación (follow-through) y ligera trayectoria curva
      const boost = document.body.dataset.afternoonMotion === "on" ? 1.55 : 1;
      const arcAmp = boost > 1 ? 6.5 : 3.5;
      for (const p of petalItems) {
        const lagOffset = Math.max(-22, Math.min(22, settleGap * (0.04 + p.speed * 0.85))) * boost;
        const offsetY = lagY * p.speed * boost + lagOffset;
        const driftX = smoothedVelocity * p.dir * boost + Math.sin(lagY * 0.012 + p.phaseOffset) * arcAmp;
        const rot = p.baseRot + lagY * p.speed * 0.08 * boost + smoothedVelocity * 0.35 * boost + lagOffset * 0.3;
        p.el.style.transform = `translate3d(${driftX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
      }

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
        if (document.hidden || prefersReducedMotion() || isViewMuted()) return;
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
  // Auditoría de craft (CR-04, decidido por Claude con la delegación de Ignacio del 8 dic): un solo WhatsApp por
  // cuadro. Mientras un botón de WhatsApp de la página se ve al 60 %, el botón verde flotante se aparta con el mismo
  // gesto que usa con un diálogo abierto, y vuelve en cuanto ese botón sale de la vista.
  function initWhatsAppFabDedup() {
    const fab = document.getElementById("wa-fab");
    if (!fab || typeof IntersectionObserver !== "function") return;
    const visibles = new Set();
    // Revisión adversarial C-01: oculto también sale del orden de tabulación y del árbol de accesibilidad; si tiene el
    // foco del teclado se queda visible hasta que lo pierde.
    // Un botón cuya zona quedó inerte (la escena de Cómo pedir apaga el inicio al bajar) ya no cuenta como visible.
    const apply = () => {
      const ctaVisible = [...visibles].some((el) => el.isConnected && !el.closest("[inert]"));
      const hide = ctaVisible && document.activeElement !== fab;
      document.body.classList.toggle("has-wa-cta-visible", hide);
      fab.toggleAttribute("inert", hide);
      if (hide) fab.setAttribute("aria-hidden", "true");
      else fab.removeAttribute("aria-hidden");
    };
    fab.addEventListener("blur", apply);
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) visibles.add(entry.target);
        else visibles.delete(entry.target);
      }
      apply();
    }, { threshold: [0, 0.6, 1] });
    const watch = () => {
      // `data-wa-fab-quiet`: una zona que pide el cuadro sin el botón verde (inicio de Cómo pedir, decisión 24).
      document.querySelectorAll(".btn-primary[data-whatsapp-cta], .btn-secondary[data-whatsapp-cta], [data-wa-fab-quiet]").forEach((el) => {
        if (el !== fab && !el.closest("dialog")) io.observe(el);
      });
    };
    watch();
    // Las vistas de landings.js se pintan después: se vuelve a buscar una vez por cuadro cuando cambia el contenido.
    const main = document.getElementById("contenido") || document.body;
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(() => { queued = false; watch(); apply(); });
    }).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["inert"] });
  }

  async function init() {
    initEntryIntro();
    initSoundControl();
    initWhatsAppFabDedup();
    setupStorySections();
    setupScrollMotion();
    setupRevealObserver(Array.from(document.querySelectorAll(".steps-list .step-card, .zones-panel")));

    // Los archivos se piden juntos. Los ramos del paquete llenan catalogById en cuanto llega ramos.json, sin esperar a
    // Mi página (B1 de #565), y la cuadrícula sigue con su esqueleto (index.html, L-03 B) hasta saber si hay Mi página:
    // con ella se pinta una vez ya ordenada y sin los ramos ocultos; si no llega en su tope de 3 s o falla, una vez con
    // el paquete (N1 de #565). Nunca se pinta dos veces.
    const modelosPromise = loadModelos3dMap();
    const paginaPromise = cargarPaginaPublicada117();
    // El hero fijo se ajusta en cuanto llega la respuesta autoritativa, sin esperar a ramos.json ni pintar el catálogo.
    paginaPromise.then((pagina) => {
      if (typeof aplicarHeroPublicado117 !== "function") return;
      const ramosHero = pagina && Array.isArray(pagina.ramos)
        ? pagina.ramos.map((ramo) => ({ id: ramo && (ramo.slug || ramo.id) }))
        : [];
      aplicarHeroPublicado117(pagina, ramosHero);
    }).catch(() => {});
    const rawRamos = await loadCatalog();
    const modelosPagina = aplicarPaginaAlCatalogo117(rawRamos, await paginaPromise);
    updateFilterCounts();
    buildInitialCatalog();
    modelos3dMap = await modelosPromise;
    sumarModelosPagina117(modelosPagina);
    aplicarModelos(catalog, modelos3dMap);
    refrescarDialogo3D();
    initShowcase3D();
  }

  // Si alguien abrió un ramo antes de que llegara modelos3d.json, su botón de 3D aparece al llegar (#269).
  function refrescarDialogo3D() {
    if (!currentRamo || !dialogEl.open) return;
    dialog3dToggle.hidden = !currentRamo.modelo3d;
    if (currentRamo.modelo3d) prefetchRamoModel(currentRamo);
    programarPrevio();
  }

  window.MacaApp = {
    WHATSAPP_NUMBER,
    totalRamos: () => catalog.length,
    playSound,
    scrollSoundsEnabled: () => soundEnabled,
    playScrollCue,
    playPencilGrain,
    stopPencilGrains,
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
      const target = showcaseById.get(id);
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
        stageVisible: showcaseStageVisible,
        modo: { ...showcaseModo }
      };
    },
    getIntroState() {
      return { ...introState };
    },
    getPrefetchedModels() {
      return Array.from(preloadedGlbUrls);
    },
    prefetchRamoModel
  };

  init();
})();

// Auditoría a11y (#230): el visor 3D recibe el foco dentro de su sombra y no coincide con :focus-visible, así que su
// contorno se pinta con :focus solo cuando la última entrada fue el teclado; con el dedo o el ratón no aparece.
(function marcarTeclado() {
  const raiz = document.documentElement;
  addEventListener("keydown", (e) => { if (e.key === "Tab") raiz.setAttribute("data-teclado", ""); }, true);
  addEventListener("pointerdown", () => raiz.removeAttribute("data-teclado"), true);
})();
