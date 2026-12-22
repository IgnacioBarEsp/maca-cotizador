/* #195 · Interacciones, Cosmos, Ramas Ascendentes, Viento E1, Toques y Píldoras para landing MACA
   - Sin dependencias externas, compatible con reduced-motion y modo ligero (?ligero=1).
   - Incluye:
     1) Filtro SVG #maca-moon-goo acotado a la gota lunar.
     2) Motor Cosmos Aventurina + Cometas + Ráfaga Madrugada (<canvas> Retina, 0 rAF fuera de Noche/Madrugada).
     3) Ramas de Atardecer Alt A (clip-path ascendente + dirty-check + scroll parallax preservado).
     4) Viento Escena 1 (#como-pedir): dirección opuesta, pétalos/hojas/estrellas4p/lunas+capullos.
     5) Toques pasivos en huecos Alt A (<= 6 motivos, 280 ms cooldown, auto-limpieza DOM).
     6) Cápsula deslizante Actual animado (.glass-lens) en .view-nav, .mobile-view-dock y .filter-bar.
     7) Píldora de luz con hold 340 ms, bolita lunar separada, drag-back antes y después de soltar, Zzz y salto directo.
     8) Icono orbital sutil en avisos 3D (#showcase-drag-hint / #dialog-drag-hint).
*/
(() => {
  "use strict";

  const root = document.documentElement;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const LIGHTS = ["dia", "atardecer", "noche"];

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const clamp01 = (v) => clamp(v, 0, 1);
  const lerp = (a, b, t) => a + (b - a) * clamp01(t);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const easeInOutSine = (t) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
  const rt = window.__macaRuntime;
  const isReduced = () => (rt ? rt.isReduced() : Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));

  function currentLightMode() {
    const luz = document.body.dataset.atmosphere || "dia";
    const fase = root.dataset.fase || "";
    if (luz === "noche" && fase === "madrugada") return "madrugada";
    if (luz === "noche") return "noche";
    if (luz === "atardecer") return "atardecer";
    return "dia";
  }

  function fourPointStarPath(x, y, r) {
    const inner = r * 0.21;
    return `M ${x.toFixed(1)} ${(y - r).toFixed(1)} Q ${(x + inner).toFixed(1)} ${(y - inner).toFixed(1)} ${(x + r).toFixed(1)} ${y.toFixed(1)} Q ${(x + inner).toFixed(1)} ${(y + inner).toFixed(1)} ${x.toFixed(1)} ${(y + r).toFixed(1)} Q ${(x - inner).toFixed(1)} ${(y + inner).toFixed(1)} ${(x - r).toFixed(1)} ${y.toFixed(1)} Q ${(x - inner).toFixed(1)} ${(y - inner).toFixed(1)} ${x.toFixed(1)} ${(y - r).toFixed(1)} Z`;
  }

  function ensureGooFilter() {
    if (document.getElementById("maca-moon-goo")) return;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    svg.innerHTML = `<defs>
      <filter id="maca-moon-goo" x="-25%" y="-40%" width="150%" height="180%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="4.2" result="blur"/>
        <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" result="goo"/>
        <feComposite in="SourceGraphic" in2="goo" operator="atop"/>
      </filter>
    </defs>`;
    document.body.appendChild(svg);
  }

  /* ========================================================================
     1. MOTOR COSMOS: AVENTURINA + COMETAS + RÁFAGA MADRUGADA
     ======================================================================== */
  let cosmosLayer = null;
  let cosmosCanvas = null;
  let starsOpacityNow = document.body.dataset.atmosphere === "noche" ? 1 : 0;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeGlowSprite(rgbStr) {
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 24;
    const cx = c.getContext("2d");
    const g = cx.createRadialGradient(12, 12, 0.4, 12, 12, 12);
    g.addColorStop(0, `rgba(${rgbStr}, 0.95)`);
    g.addColorStop(0.26, `rgba(${rgbStr}, 0.42)`);
    g.addColorStop(0.65, `rgba(${rgbStr}, 0.08)`);
    g.addColorStop(1, `rgba(${rgbStr}, 0)`);
    cx.fillStyle = g;
    cx.fillRect(0, 0, 24, 24);
    return c;
  }

  const NIGHT_RGB_MAP = {
    white: [255, 255, 255],
    ice: [220, 236, 255],
    blue: [198, 220, 250],
  };

  const SPRITE_RGB = {
    white: "255, 255, 255",
    ice: "204, 226, 255",
    blue: "176, 206, 248",
    gold: "246, 217, 139",
    amber: "255, 232, 179",
    peach: "246, 184, 152",
    lilac: "222, 198, 244",
  };
  const MADRUGADA_PALETTE = [
    [255, 246, 236],
    [246, 217, 139],
    [246, 184, 152],
    [222, 198, 244],
  ];

  let sprites = null;
  let cosmosStars = [];
  const comets = [];
  const sparks = [];
  let cosmosCtx = null;
  let cosmosRaf = 0;
  let cosmosTimer = 0;
  let cosmosRunning = false;
  let nextCometDue = 0;
  let cometCount = 0;
  let cosmosW = 0;
  let cosmosH = 0;
  let cosmosDpr = 1;
  const TWO_PI = Math.PI * 2;
  const NIGHT_HEX_MAP = { white: "#FFFFFF", ice: "#DCEEFF", blue: "#C6DCFA" };

  function ensureSprites() {
    if (sprites) return sprites;
    sprites = {};
    Object.entries(SPRITE_RGB).forEach(([k, rgb]) => {
      sprites[k] = makeGlowSprite(rgb);
    });
    return sprites;
  }

  function generateCosmosStars() {
    const W = Math.max(320, window.innerWidth || 390);
    const isMobile = W < 640;
    const count = isMobile ? 58 : 84;
    const rng = mulberry32(202612);
    const out = [];
    const now = performance.now();

    for (let i = 0; i < count; i += 1) {
      const zoneRoll = rng();
      let u;
      let v;
      if (zoneRoll < 0.54) {
        u = 0.03 + rng() * 0.94;
        v = 0.05 + rng() * 0.25;
      } else if (zoneRoll < 0.88) {
        u = rng() < 0.5 ? (0.02 + rng() * 0.13) : (0.85 + rng() * 0.13);
        v = 0.24 + rng() * 0.62;
      } else {
        u = 0.06 + rng() * 0.88;
        v = 0.28 + rng() * 0.50;
      }

      const tierRoll = rng();
      let r;
      let baseAlpha;
      let canFlare = false;
      if (tierRoll < 0.72) {
        r = 0.45 + rng() * 0.45;
        baseAlpha = 0.28 + rng() * 0.36;
      } else if (tierRoll < 0.92) {
        r = 0.85 + rng() * 0.38;
        baseAlpha = 0.46 + rng() * 0.30;
        canFlare = rng() < 0.45;
      } else {
        r = 1.15 + rng() * 0.35;
        baseAlpha = 0.62 + rng() * 0.28;
        canFlare = true;
      }
      if (zoneRoll >= 0.88) {
        r = Math.min(r, 0.72);
        baseAlpha *= 0.62;
        canFlare = false;
      }

      const spriteNight = rng() < 0.45 ? "white" : (rng() < 0.72 ? "ice" : "blue");
      out.push({
        u,
        v,
        r,
        baseAlpha,
        twinkleFreq: 0.45 + rng() * 1.15,
        twinklePhase: rng() * Math.PI * 2,
        colorPhase: rng() * Math.PI * 2,
        colorSpeed: 0.18 + rng() * 0.26,
        goldBias: rng() < 0.52,
        spriteNight,
        canFlare,
        flareAt: canFlare ? now + 1200 + rng() * 6500 : Infinity,
        flareDur: 1350 + rng() * 850,
      });
    }
    cosmosStars = out;
  }

  function spawnCosmosEvent(forcedMadrugada = null) {
    const mode = currentLightMode();
    if (mode !== "noche" && mode !== "madrugada" && forcedMadrugada === null) return false;
    const isMad = forcedMadrugada !== null ? forcedMadrugada : (mode === "madrugada");
    const W = Math.max(320, window.innerWidth || 390);
    const H = Math.max(480, window.innerHeight || 844);
    const now = performance.now();

    if (isMad) {
      const baseX = W * (0.66 + Math.random() * 0.24);
      const baseY = H * (0.07 + Math.random() * 0.11);
      const colors = ["246, 217, 139", "246, 184, 152", "222, 198, 244"];
      for (let i = 0; i < 3; i += 1) {
        const ang = Math.PI - (0.36 + i * 0.08);
        const speed = 260 + i * 38;
        comets.push({
          x: baseX + i * 24,
          y: baseY + i * 16,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          len: 52 + Math.random() * 28,
          rgb: colors[i % colors.length],
          start: now + i * 85,
          dur: 980 + i * 90,
          width: 1.35,
        });
      }
      for (let j = 0; j < 6; j += 1) {
        sparks.push({
          x: baseX - 24 - Math.random() * (W * 0.22),
          y: baseY + 10 + Math.random() * (H * 0.12),
          r: 0.9 + Math.random() * 0.7,
          sprite: j % 3 === 0 ? "gold" : (j % 3 === 1 ? "peach" : "lilac"),
          start: now + 120 + j * 70,
          dur: 950 + Math.random() * 450,
        });
      }
    } else {
      const fromRight = Math.random() < 0.72;
      const sx = fromRight ? W * (0.64 + Math.random() * 0.28) : W * (0.10 + Math.random() * 0.22);
      const sy = H * (0.06 + Math.random() * 0.14);
      const ang = fromRight ? (Math.PI - (0.34 + Math.random() * 0.16)) : (0.34 + Math.random() * 0.16);
      const speed = 310;
      comets.push({
        x: sx,
        y: sy,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        len: 78 + Math.random() * 44,
        rgb: "220, 236, 255",
        start: now,
        dur: 1040,
        width: 1.5,
      });
    }
    cometCount += 1;
    return true;
  }

  // Producción (10 dic): el tamaño de la ventana se lee solo al cambiar; leer innerWidth en cada cuadro obligaba a
  // recalcular el estilo de toda la página mientras cambiaba la luz.
  let vistaW = 0;
  let vistaH = 0;
  const medirVista = () => { vistaW = window.innerWidth || 390; vistaH = window.innerHeight || 844; };
  window.addEventListener("resize", medirVista, { passive: true });

  function resizeCosmosCanvas() {
    if (!cosmosCanvas) return;
    if (!vistaW) medirVista();
    const W = Math.max(320, vistaW);
    const H = Math.max(480, vistaH);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cosmosW === W && cosmosH === H && cosmosDpr === dpr) return;
    cosmosW = W;
    cosmosH = H;
    cosmosDpr = dpr;
    cosmosCanvas.width = Math.round(W * dpr);
    cosmosCanvas.height = Math.round(H * dpr);
    generateCosmosStars();
  }

  function drawCosmosFrame(now) {
    if (!cosmosCanvas) return;
    resizeCosmosCanvas();
    const ctx = cosmosCtx || (cosmosCtx = cosmosCanvas.getContext("2d"));
    if (!ctx) return;
    const sp = ensureSprites();
    const W = cosmosW;
    const H = cosmosH;
    const dpr = cosmosDpr;
    const tSec = now * 0.001;
    const madMix = typeof window.MacaCielo?.madrugadaMix === "function"
      ? clamp(window.MacaCielo.madrugadaMix(), 0, 1)
      : (root.dataset.fase === "madrugada" ? 1 : 0);
    const pureNight = madMix < 0.01;
    const inMad = madMix >= 0.5;
    const reduced = isReduced();
    const palLen = MADRUGADA_PALETTE.length;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    for (let i = 0; i < cosmosStars.length; i += 1) {
      const s = cosmosStars[i];
      const x = s.u * W;
      const y = s.v * H;

      let flare = 0;
      if (!reduced && s.canFlare && now >= s.flareAt) {
        const u = (now - s.flareAt) / s.flareDur;
        if (u >= 1) {
          s.flareAt = now + 2800 + Math.random() * 7200;
        } else {
          flare = Math.sin(u * Math.PI);
        }
      }

      const wave = reduced ? 0.85 : (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tSec * s.twinkleFreq + s.twinklePhase)));
      const alpha = clamp(s.baseAlpha * wave + flare * 0.42, 0.08, 1);

      if (pureNight) {
        if (s.r >= 0.72 || flare > 0.1) {
          const gSize = s.r * (5.2 + flare * 5.8);
          ctx.globalAlpha = clamp(alpha * (0.48 + flare * 0.45), 0, 1);
          ctx.drawImage(sp[s.spriteNight], x - gSize, y - gSize, gSize * 2, gSize * 2);
        }
        const hex = NIGHT_HEX_MAP[s.spriteNight] || NIGHT_HEX_MAP.white;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, y, s.r + flare * 0.35, 0, TWO_PI);
        ctx.fillStyle = hex;
        ctx.fill();

        if (flare > 0.28) {
          const arm = (4.2 + s.r * 2.2) * flare;
          ctx.strokeStyle = hex;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(x - arm, y);
          ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm);
          ctx.lineTo(x, y + arm);
          ctx.stroke();
        }
        continue;
      }

      const nRgb = NIGHT_RGB_MAP[s.spriteNight] || NIGHT_RGB_MAP.white;
      let mr;
      let mg;
      let mb;
      let madSprite;
      if (s.goldBias) {
        madSprite = flare > 0.35 ? sp.amber : sp.gold;
        mr = 255;
        mg = 232;
        mb = 179;
      } else {
        const cPos = ((tSec * s.colorSpeed + s.colorPhase) % palLen + palLen) % palLen;
        const idx0 = Math.floor(cPos);
        const idx1 = (idx0 + 1) % palLen;
        const frac = cPos - idx0;
        const c0 = MADRUGADA_PALETTE[idx0];
        const c1 = MADRUGADA_PALETTE[idx1];
        mr = c0[0] + (c1[0] - c0[0]) * frac;
        mg = c0[1] + (c1[1] - c0[1]) * frac;
        mb = c0[2] + (c1[2] - c0[2]) * frac;
        madSprite = idx0 === 1 ? sp.gold : (idx0 === 2 ? sp.peach : (idx0 === 3 ? sp.lilac : sp.amber));
      }

      const rr = Math.round(nRgb[0] + (mr - nRgb[0]) * madMix);
      const gg = Math.round(nRgb[1] + (mg - nRgb[1]) * madMix);
      const bb = Math.round(nRgb[2] + (mb - nRgb[2]) * madMix);
      const coreColor = `rgba(${rr}, ${gg}, ${bb}, ${alpha.toFixed(3)})`;

      if (s.r >= 0.72 || flare > 0.1) {
        const gSize = s.r * (5.2 + flare * 5.8);
        const baseGlow = clamp(alpha * (0.48 + flare * 0.45), 0, 1);
        if (madMix <= 0.98) {
          ctx.globalAlpha = baseGlow * (1 - madMix);
          ctx.drawImage(sp[s.spriteNight], x - gSize, y - gSize, gSize * 2, gSize * 2);
        }
        if (madMix >= 0.02) {
          ctx.globalAlpha = baseGlow * madMix;
          ctx.drawImage(madSprite, x - gSize, y - gSize, gSize * 2, gSize * 2);
        }
      }

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(x, y, s.r + flare * 0.35, 0, TWO_PI);
      ctx.fillStyle = coreColor;
      ctx.fill();

      if (flare > 0.28) {
        const arm = (4.2 + s.r * 2.2) * flare;
        ctx.strokeStyle = coreColor;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x - arm, y);
        ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    if (!reduced) {
      if (now >= nextCometDue && (document.body.dataset.atmosphere === "noche" || starsOpacityNow > 0.65)) {
        spawnCosmosEvent(inMad);
        nextCometDue = now + (inMad ? 8500 + Math.random() * 6000 : 7500 + Math.random() * 5500);
      }

      for (let i = comets.length - 1; i >= 0; i -= 1) {
        const c = comets[i];
        if (now < c.start) continue;
        const p = (now - c.start) / c.dur;
        if (p >= 1) {
          comets.splice(i, 1);
          continue;
        }
        const sec = (now - c.start) / 1000;
        const hx = c.x + c.vx * sec;
        const hy = c.y + c.vy * sec;
        const env = Math.sin(p * Math.PI);
        const speedMag = Math.hypot(c.vx, c.vy) || 1;
        const tx = hx - (c.vx / speedMag) * c.len * (0.55 + 0.45 * env);
        const ty = hy - (c.vy / speedMag) * c.len * (0.55 + 0.45 * env);

        const grad = ctx.createLinearGradient(hx, hy, tx, ty);
        grad.addColorStop(0, `rgba(${c.rgb}, ${(0.92 * env).toFixed(3)})`);
        grad.addColorStop(0.28, `rgba(${c.rgb}, ${(0.42 * env).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${c.rgb}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = c.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.globalAlpha = clamp(env * 0.9, 0, 1);
        ctx.drawImage(inMad ? sp.gold : sp.white, hx - 7, hy - 7, 14, 14);
        ctx.globalAlpha = 1;
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const sk = sparks[i];
        if (now < sk.start) continue;
        const p = (now - sk.start) / sk.dur;
        if (p >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        const env = Math.sin(p * Math.PI);
        const gSize = sk.r * 5.8 * (0.6 + 0.5 * env);
        ctx.globalAlpha = env * 0.85;
        ctx.drawImage(sp[sk.sprite] || sp.gold, sk.x - gSize, sk.y - gSize, gSize * 2, gSize * 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  const shouldCosmosRun = () => {
    const isNight = document.body.dataset.atmosphere === "noche";
    const visible = starsOpacityNow > 0.01;
    return (isNight || visible) && !document.hidden && !isReduced();
  };

  function stepCosmos(now) {
    cosmosRaf = 0;
    if (!shouldCosmosRun()) {
      cosmosRunning = false;
      return;
    }
    cosmosRunning = true;
    drawCosmosFrame(now);
    // Rendimiento (21 dic): las estrellas titilan despacio (de 4 a 14 s); en calma bastan unos 24 cuadros por segundo. Con
    // una estrella fugaz, chispas o la luz cambiando se dibuja en cada cuadro.
    const mezcla = typeof window.MacaCielo?.madrugadaMix === "function" ? window.MacaCielo.madrugadaMix() : 0;
    const calma = !comets.length && !sparks.length && (mezcla < 0.01 || mezcla > 0.99) && root.dataset.skyCrossing !== "1";
    if (calma) {
      cosmosTimer = window.setTimeout(() => {
        cosmosTimer = 0;
        cosmosRaf = window.requestAnimationFrame(stepCosmos);
      }, 30);
    } else cosmosRaf = window.requestAnimationFrame(stepCosmos);
  }

  function syncCosmosLoop() {
    if (!shouldCosmosRun()) {
      window.clearTimeout(cosmosTimer);
      cosmosTimer = 0;
      if (cosmosRaf) {
        window.cancelAnimationFrame(cosmosRaf);
        cosmosRaf = 0;
      }
      cosmosRunning = false;
      if (isReduced() && document.body.dataset.atmosphere === "noche") {
        resizeCosmosCanvas();
        drawCosmosFrame(performance.now());
      }
      return;
    }
    if (cosmosRunning && (cosmosRaf || cosmosTimer)) return;
    resizeCosmosCanvas();
    if (!nextCometDue || nextCometDue < performance.now()) {
      nextCometDue = performance.now() + 4200 + Math.random() * 3500;
    }
    cosmosRunning = true;
    cosmosRaf = window.requestAnimationFrame(stepCosmos);
  }

  function mountCosmosCanvas() {
    const back = document.querySelector(".maca-atmosphere-back");
    if (!back || back.querySelector(".r9-cosmos-layer")) return;

    cosmosLayer = document.createElement("div");
    cosmosLayer.className = "r9-cosmos-layer";
    cosmosLayer.setAttribute("aria-hidden", "true");
    cosmosCanvas = document.createElement("canvas");
    cosmosCanvas.className = "r9-cosmos-canvas";
    cosmosLayer.append(cosmosCanvas);

    const madVeil = back.querySelector(".r9-madrugada-veil") || back.querySelector(".cielo-sky") || back.firstChild;
    if (madVeil && madVeil.nextSibling) madVeil.after(cosmosLayer);
    else back.append(cosmosLayer);

    window.MacaCielo?.syncLayers?.();
    starsOpacityNow = Number.parseFloat(cosmosLayer.style.opacity || (document.body.dataset.atmosphere === "noche" ? "1" : "0")) || 0;
    syncCosmosLoop();

    let rTimer = 0;
    window.addEventListener("resize", () => {
      window.clearTimeout(rTimer);
      rTimer = window.setTimeout(() => {
        if (cosmosRunning || (isReduced() && document.body.dataset.atmosphere === "noche")) {
          drawCosmosFrame(performance.now());
        }
      }, 150);
    }, { passive: true });
    document.addEventListener("visibilitychange", syncCosmosLoop);
  }

  /* ========================================================================
     2. RAMAS DE ATARDECER (Alt A: trazo ascendente + brotes en orden con dirty-check)
     ======================================================================== */
  const TWIG_WINDOWS = [[0.22, 0.44], [0.44, 0.66], [0.66, 0.88]];
  const LEAF_WINDOWS = [
    [0.10, 0.28], [0.24, 0.44], [0.32, 0.50], [0.46, 0.64],
    [0.58, 0.76], [0.70, 0.88], [0.80, 0.96]
  ];
  const BLOOM_WINDOWS = [[0.38, 0.58], [0.60, 0.80], [0.80, 0.99]];

  let branchCache = null;
  let branchCurP = document.body.dataset.atmosphere === "atardecer" ? 1 : 0;
  let branchFromP = branchCurP;
  let branchTargetP = branchCurP;
  let branchStartTime = 0;
  let branchDur = 0;
  let branchRaf = 0;
  const branchMaxOp = () => {
    const view = document.body.dataset.activeView || "home";
    const subtle = view === "como-pedir" || view === "nosotras";
    if (window.innerWidth <= 679) return subtle ? 0.30 : 0.36;
    return subtle ? 0.54 : 0.68;
  };

  function collectBranches() {
    const svgs = [...document.querySelectorAll(".atmo-botanical")];
    if (!svgs.length) return null;
    branchCache = svgs.map((svg) => ({
      svg,
      side: svg.classList.contains("atmo-botanical-right") ? "right" : "left",
      hiddenZero: null,
      stemS: -1,
      stem: svg.querySelector(".atmo-stem"),
      twigs: [...svg.querySelectorAll(".atmo-twig")].map((el) => ({ el, lastS: -1 })),
      leaves: [...svg.querySelectorAll(".atmo-leaf")].map((el) => ({ el, lastS: -1 })),
      blossoms: [...svg.querySelectorAll(".atmo-blossom")].map((el) => ({ el, lastS: -1 })),
    }));
    return branchCache;
  }

  function applyBranchPose(p) {
    const list = branchCache && branchCache.length ? branchCache : collectBranches();
    if (!list) return;
    const clamped = clamp01(p);
    const maxOp = branchMaxOp();

    for (let b = 0; b < list.length; b += 1) {
      const item = list[b];
      const { svg, side, stem, twigs, leaves, blossoms } = item;

      if (clamped <= 0.0005) {
        if (item.hiddenZero !== true) {
          item.hiddenZero = true;
          item.stemS = -1;
          svg.style.opacity = "0";
          svg.style.clipPath = "inset(100% 0 0 0)";
          svg.style.transform = "translate3d(0, 14px, 0)";
          twigs.forEach((n) => { n.lastS = -1; });
          leaves.forEach((n) => { n.lastS = -1; });
          blossoms.forEach((n) => { n.lastS = -1; });
        }
        continue;
      }
      item.hiddenZero = false;

      if (item.svg.style.clipPath !== "none") svg.style.clipPath = "none";
      svg.style.opacity = (Math.min(1, clamped * 1.38) * maxOp).toFixed(3);
      if (clamped >= 0.999) {
        const swayVar = side === "right" ? "--branch-sway-r" : "--branch-sway-l";
        svg.style.transform = `translate3d(0, var(--branch-y, 0px), 0) rotate(var(${swayVar}, 0deg))`;
      } else {
        // K-14 (tanda 2): crecen ya con el desplazamiento y el balanceo del scroll; el último cuadro es la pose final.
        const swayVarG = side === "right" ? "--branch-sway-r" : "--branch-sway-l";
        svg.style.transform = `translate3d(0, calc(var(--branch-y, 0px) + ${((1 - clamped) * 8).toFixed(2)}px), 0) rotate(var(${swayVarG}, 0deg))`;
      }

      const stemS = Math.round(smoothstep(0, 0.86, clamped) * 200) / 200;
      if (stem && stemS !== item.stemS) {
        item.stemS = stemS;
        stem.style.clipPath = `inset(${((1 - stemS) * 100).toFixed(2)}% 0 0 0)`;
      }

      for (let i = 0; i < twigs.length; i += 1) {
        const node = twigs[i];
        const [w0, w1] = TWIG_WINDOWS[i] || [0, 1];
        const s = Math.round(smoothstep(w0, w1, clamped) * 200) / 200;
        if (s !== node.lastS) {
          node.lastS = s;
          node.el.style.clipPath = `inset(${((1 - s) * 100).toFixed(2)}% 0 0 0)`;
          node.el.style.opacity = (s > 0 ? 0.2 + 0.8 * s : 0).toFixed(3);
          node.el.style.transform = "none";
        }
      }
      for (let i = 0; i < leaves.length; i += 1) {
        const node = leaves[i];
        const [w0, w1] = LEAF_WINDOWS[i] || [0, 1];
        const s = Math.round(smoothstep(w0, w1, clamped) * 200) / 200;
        if (s !== node.lastS) {
          node.lastS = s;
          node.el.style.opacity = (s * 0.92).toFixed(3);
          node.el.style.transform = `scale(${(0.2 + 0.8 * s).toFixed(3)})`;
        }
      }
      for (let i = 0; i < blossoms.length; i += 1) {
        const node = blossoms[i];
        const [w0, w1] = BLOOM_WINDOWS[i] || [0, 1];
        const s = Math.round(smoothstep(w0, w1, clamped) * 200) / 200;
        if (s !== node.lastS) {
          node.lastS = s;
          node.el.style.opacity = (s * 0.98).toFixed(3);
          node.el.style.transform = `scale(${(0.16 + 0.84 * s).toFixed(3)}) rotate(${((-14) * (1 - s)).toFixed(1)}deg)`;
        }
      }
    }
  }

  function stopBranchAnim() {
    if (branchRaf) {
      window.cancelAnimationFrame(branchRaf);
      branchRaf = 0;
    }
  }

  function stepBranchAnim(now) {
    branchRaf = 0;
    const raw = branchDur > 0 ? clamp01((now - branchStartTime) / branchDur) : 1;
    const eased = easeInOutSine(raw);
    branchCurP = branchFromP + (branchTargetP - branchFromP) * eased;
    applyBranchPose(branchCurP);
    if (raw < 1) {
      branchRaf = window.requestAnimationFrame(stepBranchAnim);
    } else {
      branchCurP = branchTargetP;
      applyBranchPose(branchCurP);
    }
  }

  function animateBranchesTo(nextTarget, skyDuration) {
    const clampedTarget = clamp01(nextTarget);
    if (isReduced()) {
      stopBranchAnim();
      branchTargetP = clampedTarget;
      branchCurP = clampedTarget;
      if (clampedTarget > 0) applyBranchPose(1);
      else (branchCache || collectBranches() || []).forEach(({ svg }) => { svg.style.opacity = "0"; });
      return;
    }

    const delta = Math.abs(clampedTarget - branchCurP);
    if (delta < 0.001) {
      stopBranchAnim();
      branchCurP = clampedTarget;
      branchTargetP = clampedTarget;
      applyBranchPose(branchCurP);
      return;
    }

    stopBranchAnim();
    branchFromP = branchCurP;
    branchTargetP = clampedTarget;
    branchDur = Math.max(280, Math.round((skyDuration || 2200) * delta));
    branchStartTime = performance.now();
    branchRaf = window.requestAnimationFrame(stepBranchAnim);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && branchRaf) {
      stopBranchAnim();
      branchCurP = branchTargetP;
      applyBranchPose(branchCurP);
    }
  });

  /* ========================================================================
     3. VIENTO ESCENA 1 (#como-pedir): opuesta, sin líneas, Noche 4p+motas,
        Madrugada lunas crecientes + capullos
     ======================================================================== */
  const PETAL_COLORS = ["#FFFDF9", "#F3D27A", "#E6B9BE", "#D8E1D3"];
  const LEAF_COLORS = ["#6E8262", "#8CA07E", "#C99A5B", "#A66A6E"];
  const NOCHE_MOTIF_COLORS = ["#FFFFFF", "#DCE8F8", "#FFFDF9", "#EBF1F6"];
  const MADRUGADA_MOTIF_COLORS = ["#FFF6EC", "#E8A084", "#F7D9C4", "#D8B2C2"];
  let lastWindKey = "";

  function paintWindMotifs() {
    const nodes = document.querySelectorAll(".cp-s1-wind .cp-wind-p");
    if (!nodes.length) return;
    const mode = currentLightMode();
    const key = `${mode}:${nodes.length}`;
    if (key === lastWindKey) return;
    lastWindKey = key;

    nodes.forEach((svg, idx) => {
      if (mode === "dia") {
        svg.setAttribute("viewBox", "0 0 24 34");
        svg.innerHTML = `<path d="M12 1C18.5 7 22.5 16 20 25C17.8 31.5 14 33 12 33C10 33 6.2 31.5 4 25C1.5 16 5.5 7 12 1Z" fill="${PETAL_COLORS[idx % PETAL_COLORS.length]}" opacity="0.92"/>`;
        return;
      }
      if (mode === "atardecer") {
        svg.setAttribute("viewBox", "-2 -12 36 22");
        const c = LEAF_COLORS[idx % LEAF_COLORS.length];
        svg.innerHTML = `<path d="M 0 0 C 8 -10 22 -11 32 -2 C 21 8 8 8 0 0 Z" fill="${c}" opacity="0.9"/><path d="M 2 -1 L 25 -2" stroke="rgba(46,74,99,0.28)" stroke-width="0.9" fill="none"/>`;
        return;
      }
      if (mode === "noche") {
        svg.setAttribute("viewBox", "0 0 28 28");
        const c = NOCHE_MOTIF_COLORS[idx % NOCHE_MOTIF_COLORS.length];
        if (idx % 3 === 2) {
          svg.innerHTML = `<circle cx="14" cy="14" r="6" fill="${c}" opacity="0.30"/><circle cx="14" cy="14" r="3.4" fill="${c}" opacity="0.95"/>`;
        } else {
          svg.innerHTML = `<circle cx="14" cy="14" r="10.5" fill="${c}" opacity="0.14"/><path d="${fourPointStarPath(14, 14, 11.5)}" fill="${c}" opacity="0.96"/>`;
        }
        return;
      }
      const c = MADRUGADA_MOTIF_COLORS[idx % MADRUGADA_MOTIF_COLORS.length];
      if (idx % 2 === 0) {
        svg.setAttribute("viewBox", "0 0 28 28");
        svg.innerHTML = `<path d="M 18 4 A 10 10 0 1 0 24 21 A 8.2 8.2 0 1 1 18 4 Z" fill="${c}" opacity="0.95"/>`;
      } else {
        svg.setAttribute("viewBox", "-2 -9 24 18");
        svg.innerHTML = `<path d="M 0 0 C 5 -6 14 -6 19 -1 C 14 5 5 5 0 0 Z" fill="${c}" opacity="0.94"/>`;
      }
    });
  }

  /* ========================================================================
     4. TOQUES PASIVOS EN HUECOS (Alt A · Ráfaga)
     ======================================================================== */
  // El punto manda: texto y contenedores transparentes no bloquean el aire de sus márgenes.
  // Solo se excluyen controles, medios físicos y superficies de chrome, conservando su acción propia.
  const IGNORED_SELECTOR = [
    "a", "button", "input", "select", "textarea", "label", "summary",
    "img", "picture", "video", "canvas", "model-viewer", "iframe",
    "[role='button']", "[role='tab']", "[role='link']", "[contenteditable]",
    ".site-header", ".view-nav", ".mobile-view-dock", ".site-footer",
    ".audio-settings", ".atmo-sky-toggle", ".atmo-sky-toggle-panel", ".sky-moon-nest", ".wa-fab",
    "dialog"
  ].join(", ");

  let tapLayer = null;
  let lastBurstTs = -1000;
  const TAP_COOLDOWN_MS = 280;
  let totalBursts = 0;

  function buildTapMotifNode(mode, idx, x, y) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.classList.add("r9-tap-motif");
    svg.setAttribute("aria-hidden", "true");
    svg.style.left = `${x.toFixed(1)}px`;
    svg.style.top = `${y.toFixed(1)}px`;

    if (mode === "dia") {
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "22");
      svg.setAttribute("viewBox", "0 0 24 34");
      svg.innerHTML = `<path d="M12 1C18.5 7 22.5 16 20 25C17.8 31.5 14 33 12 33C10 33 6.2 31.5 4 25C1.5 16 5.5 7 12 1Z" fill="${PETAL_COLORS[idx % PETAL_COLORS.length]}"/>`;
    } else if (mode === "atardecer") {
      svg.setAttribute("width", "20");
      svg.setAttribute("height", "13");
      svg.setAttribute("viewBox", "-2 -12 36 22");
      svg.innerHTML = `<path d="M 0 0 C 8 -10 22 -11 32 -2 C 21 8 8 8 0 0 Z" fill="${LEAF_COLORS[idx % LEAF_COLORS.length]}"/>`;
    } else if (mode === "noche") {
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      svg.setAttribute("viewBox", "0 0 28 28");
      const c = NOCHE_MOTIF_COLORS[idx % NOCHE_MOTIF_COLORS.length];
      svg.innerHTML = idx % 3 === 2
        ? `<circle cx="14" cy="14" r="4.2" fill="${c}"/>`
        : `<path d="${fourPointStarPath(14, 14, 11)}" fill="${c}"/>`;
    } else {
      svg.setAttribute("width", "16");
      svg.setAttribute("height", "16");
      const c = MADRUGADA_MOTIF_COLORS[idx % MADRUGADA_MOTIF_COLORS.length];
      if (idx % 2 === 0) {
        svg.setAttribute("viewBox", "0 0 28 28");
        svg.innerHTML = `<path d="M 18 4 A 10 10 0 1 0 24 21 A 8.2 8.2 0 1 1 18 4 Z" fill="${c}"/>`;
      } else {
        svg.setAttribute("viewBox", "-2 -9 24 18");
        svg.innerHTML = `<path d="M 0 0 C 5 -6 14 -6 19 -1 C 14 5 5 5 0 0 Z" fill="${c}"/>`;
      }
    }
    return svg;
  }

  function spawnTapBurst(x, y) {
    if (!tapLayer) {
      tapLayer = document.createElement("div");
      tapLayer.className = "r9-tap-layer";
      tapLayer.setAttribute("aria-hidden", "true");
      document.body.appendChild(tapLayer);
    }

    const mode = currentLightMode();
    const reduced = isReduced();
    const count = reduced ? 2 : 6;
    const frag = document.createDocumentFragment();
    const animQueue = [];

    for (let i = 0; i < count; i += 1) {
      const node = buildTapMotifNode(mode, i, x - 8, y - 8);
      frag.appendChild(node);

      if (reduced) {
        const dx = i === 0 ? -12 : 12;
        animQueue.push({
          node,
          frames: [
            { opacity: 0, transform: `translate3d(${dx}px, 0, 0)` },
            { opacity: 0.85, transform: `translate3d(${dx}px, 0, 0)`, offset: 0.25 },
            { opacity: 0, transform: `translate3d(${dx}px, 0, 0)` }
          ],
          opts: { duration: 300, easing: "ease-out", fill: "forwards" }
        });
        continue;
      }

      const angle = (-Math.PI / 2) + ((i - (count - 1) / 2) * 0.56);
      const dist = 34 + (i % 3) * 14;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist - 8;
      const rot = (i % 2 === 0 ? 1 : -1) * (35 + i * 16);
      animQueue.push({
        node,
        frames: [
          { opacity: 0, transform: "translate3d(0, 0, 0) scale(0.45) rotate(0deg)" },
          { opacity: 0.95, transform: `translate3d(${(tx * 0.45).toFixed(1)}px, ${(ty * 0.45).toFixed(1)}px, 0) scale(1.05) rotate(${(rot * 0.45).toFixed(0)}deg)`, offset: 0.28 },
          { opacity: 0, transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(0.75) rotate(${rot}deg)` }
        ],
        opts: { duration: 760 + (i % 2) * 90, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
      });
    }

    tapLayer.appendChild(frag);
    for (let i = 0; i < animQueue.length; i += 1) {
      const item = animQueue[i];
      const anim = item.node.animate(item.frames, item.opts);
      const removeNode = () => item.node.remove();
      anim.onfinish = removeNode;
      anim.oncancel = removeNode;
    }
    totalBursts += 1;
  }

  const FAST_IGNORED_TAGS = new Set([
    "A", "BUTTON", "INPUT", "SELECT", "TEXTAREA", "LABEL", "SUMMARY",
    "IMG", "PICTURE", "VIDEO", "CANVAS", "IFRAME", "DIALOG"
  ]);

  document.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || !e.isPrimary || isReduced()) return;
    if (!(e.target instanceof Element)) return;
    const stack = typeof document.elementsFromPoint === "function"
      ? document.elementsFromPoint(e.clientX, e.clientY)
      : [e.target];
    if (stack.some((el) => FAST_IGNORED_TAGS.has(el.tagName) || el.closest(IGNORED_SELECTOR))) return;
    const now = performance.now();
    if (now - lastBurstTs < TAP_COOLDOWN_MS) return;
    lastBurstTs = now;
    spawnTapBurst(e.clientX, e.clientY);
  }, { passive: true });

  /* ========================================================================
     5. CÁPSULA DESLIZANTE (.glass-lens en .view-nav, .mobile-view-dock, .filter-bar)
     ======================================================================== */
  const EDGE_GUARD_PX = 20;
  const AXIS_LOCK_PX = 9;

  function computePointerVelocity(samples) {
    const now = performance.now();
    let oldest = null;
    let newest = null;
    for (let i = samples.length - 1; i >= 0; i -= 1) {
      const s = samples[i];
      if (now - s.t > 140) break;
      if (!newest) newest = s;
      oldest = s;
    }
    if (!newest || !oldest || newest === oldest || now - newest.t > 135) return 0;
    const dt = (newest.t - oldest.t) / 1000;
    return dt < 0.003 ? 0 : clamp((newest.x - oldest.x) / dt, -2600, 2600);
  }

  function setupGlassLensPill({ navSelector, btnSelector, getActiveIndex, isSameSelection, paddingInsetY = 4 }) {
    const nav = document.querySelector(navSelector);
    if (!nav || nav.dataset.r9GlassPill === "1") return null;
    nav.dataset.r9GlassPill = "1";
    nav.classList.add("has-lens");

    const buttons = [...nav.querySelectorAll(btnSelector)];
    if (!buttons.length) return null;

    let lens = nav.querySelector(".glass-lens");
    if (!lens) {
      lens = document.createElement("span");
      lens.className = "glass-lens";
      lens.setAttribute("aria-hidden", "true");
      nav.prepend(lens);
    }

    const measureBoxes = () => {
      const nr = nav.getBoundingClientRect();
      return buttons.map((b) => {
        const r = b.getBoundingClientRect();
        return {
          // K-19 (tanda 2): la lente se mide dentro del borde de 1 px.
          center: (r.left - nr.left - nav.clientLeft) + r.width / 2,
          top: r.top - nr.top - nav.clientTop,
          width: r.width,
          height: r.height,
        };
      });
    };

    let boxes = [];
    let curCenter = 0;
    let curWidth = 72;
    let curTop = paddingInsetY;
    let curHeight = 40;
    let rubberX = 0;
    let rubberV = 0;
    let posV = 0;
    let posTarget = null;
    let rafId = 0;
    let lastTs = 0;
    let isDown = false;
    let pointerId = null;
    let axisLock = null;
    let startX = 0;
    let startY = 0;
    let startCenter = 0;
    let samples = [];
    let suppressClick = false;
    let isProgrammatic = false;
    let dragging = false;

    const markLensOver = (nearestIdx) => {
      buttons.forEach((b, idx) => b.classList.toggle("is-lens-over", idx === nearestIdx));
    };

    const paintLens = (center, width, top, height, rubber, vxNorm = 0) => {
      const scaleX = dragging ? (1 + Math.min(0.08, Math.abs(vxNorm) * 0.055)) : 1;
      const scaleY = dragging ? (1 + (0.045 - Math.min(0.05, Math.abs(vxNorm) * 0.03))) : 1;
      const x = center - width / 2;

      lens.style.top = `${top.toFixed(1)}px`;
      lens.style.height = `${Math.max(36, height).toFixed(1)}px`;
      lens.style.width = `${Math.max(44, width).toFixed(1)}px`;
      lens.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
      nav.style.transform = rubber !== 0 ? `translate3d(${rubber.toFixed(2)}px, 0, 0)` : "";
    };

    const stopSpring = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTs = 0;
      nav.classList.remove("is-settling");
    };

    const snapImmediate = () => {
      if (dragging || isDown || rafId) return;
      boxes = measureBoxes();
      const idx = clamp(getActiveIndex(), 0, Math.max(0, boxes.length - 1));
      const box = boxes[idx];
      if (!box || box.width <= 0) return;
      curCenter = box.center;
      curWidth = box.width;
      curTop = box.top;
      curHeight = box.height;
      rubberX = 0;
      paintLens(curCenter, curWidth, curTop, curHeight, 0, 0);
      lens.classList.add("is-ready");
      markLensOver(idx);
    };

    const interpolateAtCenter = (c) => {
      if (!boxes.length) return { width: curWidth, top: curTop, height: curHeight, nearest: 0 };
      let nearest = 0;
      let best = Infinity;
      for (let i = 0; i < boxes.length; i += 1) {
        const d = Math.abs(boxes[i].center - c);
        if (d < best) { best = d; nearest = i; }
      }
      for (let i = 0; i < boxes.length - 1; i += 1) {
        const a = boxes[i];
        const b = boxes[i + 1];
        const sameRow = Math.abs(a.top - b.top) < 12;
        if (sameRow && ((c >= a.center && c <= b.center) || (c <= a.center && c >= b.center))) {
          const span = b.center - a.center;
          const u = Math.abs(span) > 0.5 ? (c - a.center) / span : 0;
          return {
            width: lerp(a.width, b.width, u),
            top: lerp(a.top, b.top, u),
            height: lerp(a.height, b.height, u),
            nearest,
          };
        }
      }
      return { width: boxes[nearest].width, top: boxes[nearest].top, height: boxes[nearest].height, nearest };
    };

    const tickSpring = (now) => {
      rafId = 0;
      if (isReduced()) {
        stopSpring();
        snapImmediate();
        return;
      }
      if (!lastTs) lastTs = now;
      const totalDt = Math.min(0.12, Math.max(0.001, (now - lastTs) / 1000));
      const subSteps = Math.max(1, Math.ceil(totalDt / 0.016));
      const dt = totalDt / subSteps;
      lastTs = now;

      for (let s = 0; s < subSteps; s += 1) {
        if (Math.abs(rubberX) > 0.01 || Math.abs(rubberV) > 0.1) {
          const accelR = -260 * rubberX - 28 * rubberV;
          rubberV += accelR * dt;
          rubberX = clamp(rubberX + rubberV * dt, -22, 22);
        } else {
          rubberX = 0;
          rubberV = 0;
        }
        if (posTarget !== null) {
          const accelP = 135 * (posTarget - curCenter) - 15.1 * posV; // K-19 C (tanda 2): rebote corto
          posV += accelP * dt;
          curCenter += posV * dt;
        }
      }

      const info = interpolateAtCenter(curCenter);
      curWidth = info.width;
      curTop = info.top;
      curHeight = info.height;
      markLensOver(info.nearest);
      paintLens(curCenter, curWidth, curTop, curHeight, rubberX, posV / 1800);

      const settled =
        Math.abs(rubberX) < 0.25 &&
        Math.abs(rubberV) < 4 &&
        (posTarget === null || (Math.abs(curCenter - posTarget) < 0.45 && Math.abs(posV) < 6));

      if (!settled) {
        rafId = window.requestAnimationFrame(tickSpring);
      } else {
        rubberX = 0;
        rubberV = 0;
        posV = 0;
        if (posTarget !== null) curCenter = posTarget;
        posTarget = null;
        stopSpring();
        snapImmediate();
      }
    };

    const glideToActive = () => {
      boxes = measureBoxes();
      const idx = clamp(getActiveIndex(), 0, Math.max(0, boxes.length - 1));
      const targetBox = boxes[idx];
      if (!targetBox || targetBox.width <= 0) return;
      if (isReduced() || !lens.classList.contains("is-ready")) {
        snapImmediate();
        return;
      }
      if (Math.abs(curTop - targetBox.top) > 12) {
        // K-19 C (tanda 2): entre filas del filtro la lente se apaga en una y se enciende en la otra.
        if (!isReduced() && typeof lens.animate === "function") {
          stopSpring();
          const fuera = lens.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: "ease-in", fill: "forwards" });
          fuera.finished.then(() => {
            snapImmediate();
            lens.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, easing: "ease-out" });
            fuera.cancel();
          }, () => snapImmediate());
          return;
        }
        snapImmediate();
        return;
      }
      if (Math.abs(curCenter - targetBox.center) < 0.8 && Math.abs(curWidth - targetBox.width) < 0.8) {
        snapImmediate();
        return;
      }
      stopSpring();
      posTarget = targetBox.center;
      posV = 0;
      nav.classList.add("is-settling");
      rafId = window.requestAnimationFrame(tickSpring);
    };

    const selectIdx = (idx) => {
      const btn = buttons[idx];
      if (btn && !isSameSelection(btn)) btn.click();
    };

    let minCenter = 0;
    let maxCenter = 0;
    let dragAC = null;
    const syncCenterBounds = () => {
      minCenter = Infinity;
      maxCenter = -Infinity;
      for (let i = 0; i < boxes.length; i += 1) {
        const c = boxes[i].center;
        if (c < minCenter) minCenter = c;
        if (c > maxCenter) maxCenter = c;
      }
      if (!boxes.length) { minCenter = 0; maxCenter = 0; }
    };

    const release = (cancelled = false) => {
      if (dragAC) {
        dragAC.abort();
        dragAC = null;
      }
      if (!isDown) return;
      isDown = false;
      const wasX = axisLock === "x";
      axisLock = null;
      dragging = false;
      nav.classList.remove("is-dragging");

      if (pointerId !== null) {
        try { if (nav.hasPointerCapture?.(pointerId)) nav.releasePointerCapture(pointerId); } catch (_err) {}
      }
      pointerId = null;

      if (!wasX) {
        samples = [];
        return;
      }

      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 120);

      boxes = measureBoxes();
      syncCenterBounds();
      const curIdx = clamp(getActiveIndex(), 0, boxes.length - 1);

      if (cancelled) {
        samples = [];
        posTarget = boxes[curIdx].center;
        posV = 0;
        if (isReduced()) snapImmediate();
        else {
          nav.classList.add("is-settling");
          rafId = window.requestAnimationFrame(tickSpring);
        }
        return;
      }

      const vx = computePointerVelocity(samples);
      samples = [];
      const esCabeceraD = document.documentElement.dataset.macaCabecera === "d" &&
        nav.matches(".view-nav,.mobile-view-dock");
      const projected = esCabeceraD ? curCenter : curCenter + clamp(vx / 18, -32, 32);
      let targetIdx = curIdx;
      let bestDist = Infinity;
      for (let i = 0; i < boxes.length; i += 1) {
        const d = Math.abs(boxes[i].center - projected);
        if (d < bestDist) { bestDist = d; targetIdx = i; }
      }
      if (!esCabeceraD && targetIdx === curIdx && Math.abs(vx) > 165) {
        targetIdx = clamp(curIdx + (vx > 0 ? 1 : -1), 0, boxes.length - 1);
      }

      posTarget = clamp(boxes[targetIdx].center, minCenter, maxCenter);
      posV = vx;
      if (Math.abs(rubberX) > 0.5) rubberV = clamp(vx * 0.22, -480, 480);

      isProgrammatic = true;
      selectIdx(targetIdx);
      isProgrammatic = false;

      if (isReduced()) {
        snapImmediate();
        return;
      }
      nav.classList.add("is-settling");
      rafId = window.requestAnimationFrame(tickSpring);
    };

    nav.addEventListener("click", (e) => {
      if (suppressClick && !isProgrammatic) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);

    nav.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      if (e.clientX < EDGE_GUARD_PX || e.clientX > window.innerWidth - EDGE_GUARD_PX) return;
      boxes = measureBoxes();
      if (!boxes.length || boxes[0].width <= 0) return;
      syncCenterBounds();

      stopSpring();
      isDown = true;
      pointerId = e.pointerId;
      axisLock = null;
      startX = e.clientX;
      startY = e.clientY;
      const curIdx = clamp(getActiveIndex(), 0, boxes.length - 1);
      startCenter = boxes[curIdx].center;
      curCenter = startCenter;
      curWidth = boxes[curIdx].width;
      curTop = boxes[curIdx].top;
      curHeight = boxes[curIdx].height;
      rubberX = 0;
      rubberV = 0;
      posV = 0;
      posTarget = null;
      suppressClick = false;
      samples = [{ t: performance.now(), x: e.clientX }];

      if (dragAC) dragAC.abort();
      dragAC = new AbortController();
      const sig = dragAC.signal;
      window.addEventListener("pointerup", (ev) => {
        if (isDown && ev.pointerId === pointerId) release(false);
      }, { passive: true, signal: sig });
      window.addEventListener("pointercancel", (ev) => {
        if (isDown && ev.pointerId === pointerId) release(true);
      }, { passive: true, signal: sig });
    }, { passive: true });

    nav.addEventListener("pointermove", (e) => {
      if (!isDown || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!axisLock) {
        if (Math.hypot(dx, dy) < AXIS_LOCK_PX) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          axisLock = "x";
          dragging = true;
          nav.classList.add("is-dragging");
          try { nav.setPointerCapture(e.pointerId); } catch (_err) {}
        } else {
          axisLock = "y";
          isDown = false;
          pointerId = null;
          samples = [];
          if (dragAC) { dragAC.abort(); dragAC = null; }
          return;
        }
      }
      if (axisLock !== "x") return;

      const raw = startCenter + dx;

      if (raw < minCenter) {
        curCenter = minCenter;
        rubberX = -18 * (1 - Math.exp((raw - minCenter) / 48));
      } else if (raw > maxCenter) {
        curCenter = maxCenter;
        rubberX = 18 * (1 - Math.exp((maxCenter - raw) / 48));
      } else {
        curCenter = raw;
        rubberX = 0;
      }

      samples.push({ t: performance.now(), x: e.clientX });
      if (samples.length > 8) samples.shift();

      const vx = computePointerVelocity(samples);
      const info = interpolateAtCenter(curCenter);
      curWidth = info.width;
      curTop = info.top;
      curHeight = info.height;
      markLensOver(info.nearest);
      paintLens(curCenter, curWidth, curTop, curHeight, rubberX, vx / 1800);
    }, { passive: true });

    nav.addEventListener("pointercancel", (e) => {
      if (!isDown || e.pointerId !== pointerId) return;
      release(true);
    }, { passive: true });

    nav.addEventListener("keydown", (e) => {
      const idx = getActiveIndex();
      let nextIdx = null;
      if (e.key === "ArrowRight") nextIdx = Math.min(buttons.length - 1, idx + 1);
      else if (e.key === "ArrowLeft") nextIdx = Math.max(0, idx - 1);
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = buttons.length - 1;
      if (nextIdx === null || nextIdx === idx) return;
      e.preventDefault();
      isProgrammatic = true;
      selectIdx(nextIdx);
      isProgrammatic = false;
      window.requestAnimationFrame(glideToActive);
    });

    if (navSelector === ".filter-bar" || navSelector === ".underline-tabs") {
      buttons.forEach((b) => {
        new MutationObserver(() => {
          if (!dragging && !isDown) glideToActive();
        }).observe(b, { attributes: true, attributeFilter: ["aria-pressed"] });
      });
    } else if (rt) {
      rt.on("body:attr", ({ changed }) => {
        if (changed.has("data-active-view") && !dragging && !isDown) glideToActive();
      });
    } else {
      new MutationObserver(() => {
        if (!dragging && !isDown) glideToActive();
      }).observe(document.body, { attributes: true, attributeFilter: ["data-active-view"] });
    }

    if (typeof ResizeObserver === "function") {
      // Un solo aviso de geometría para la navegación y sus botones antes de pintar.
      const lensRO = new ResizeObserver(snapImmediate);
      lensRO.observe(nav);
      buttons.forEach((b) => lensRO.observe(b));
    } else {
      window.addEventListener("resize", snapImmediate, { passive: true });
      window.requestAnimationFrame(snapImmediate);
      document.fonts?.ready?.then(snapImmediate);
    }
    markLensOver(getActiveIndex());
    return { sync: glideToActive, snap: snapImmediate };
  }

  /* ========================================================================
     6. PÍLDORA DE LUZ + HOLD 340 ms + BOLITA LUNAR + ARRASTRE PRE/POST SOLTAR
     ======================================================================== */
  const pillRegistry = [];
  let lastPopAnim = "none";
  let targetSkyHint = document.body.dataset.atmosphere || "dia";
  let targetFaseHint = root.dataset.fase || "";
  let prevCommittedLight = document.body.dataset.atmosphere || "dia";
  let prevCommittedFase = root.dataset.fase || "";
  let suppressNextPhaseAnim = false;

  const ORB_PALETTES = {
    dia: [[255, 255, 255], [255, 251, 230], [247, 231, 168]],
    atardecer: [[255, 249, 223], [246, 204, 99], [226, 162, 59]],
    noche: [[255, 255, 255], [244, 247, 251], [223, 231, 240]],
  };

  function mixRgbCss(a, b, u) {
    const t = clamp(u, 0, 1);
    const r = Math.round(lerp(a[0], b[0], t));
    const g = Math.round(lerp(a[1], b[1], t));
    const bl = Math.round(lerp(a[2], b[2], t));
    return `rgb(${r}, ${g}, ${bl})`;
  }

  function enhanceSkyPill(selector, config) {
    const toggle = document.querySelector(selector);
    if (!toggle || toggle.dataset.r9SkyUpgraded === "1") return null;
    const oldTrack = toggle.querySelector(".sky-pill-track");
    const orb = toggle.querySelector(".sky-orb");
    if (!oldTrack || !orb) return null;
    toggle.dataset.r9SkyUpgraded = "1";

    const stage = document.createElement("span");
    stage.className = "sky-pill-stage";
    stage.setAttribute("aria-hidden", "true");

    const bgNoche = oldTrack.querySelector(".sky-bg-noche");
    if (bgNoche && !oldTrack.querySelector(".sky-bg-madrugada")) {
      const bgMad = document.createElement("span");
      bgMad.className = "sky-bg sky-bg-madrugada";
      bgNoche.after(bgMad);
    }

    if (!oldTrack.querySelector(".sky-detents")) {
      const det = document.createElement("span");
      det.className = "sky-detents";
      det.innerHTML = `<i class="sky-detent sky-detent-1"></i><i class="sky-detent sky-detent-2"></i><i class="sky-detent sky-detent-3"></i>`;
      oldTrack.appendChild(det);
    }

    const moonNest = document.createElement("span");
    moonNest.className = "sky-moon-nest";
    moonNest.innerHTML = `<svg class="sky-moon-nest-stars" viewBox="0 0 36 36" focusable="false">
      <circle cx="8" cy="9" r="0.9" fill="#F6D98B" opacity="0.88"/>
      <circle cx="29" cy="11" r="0.8" fill="#FFF6EC" opacity="0.84"/>
      <circle cx="27" cy="27" r="0.95" fill="#F6B898" opacity="0.78"/>
    </svg>`;

    const gooLayer = document.createElement("span");
    gooLayer.className = "sky-goo-layer";
    gooLayer.innerHTML = `<span class="sky-goo-anchor"></span><span class="sky-goo-orb"></span>`;
    const gooAnchor = gooLayer.querySelector(".sky-goo-anchor");
    const gooOrb = gooLayer.querySelector(".sky-goo-orb");

    const holdRing = document.createElement("span");
    holdRing.className = "sky-hold-ring";
    holdRing.innerHTML = `<svg class="sky-hold-progress" viewBox="0 0 36 36" focusable="false">
      <circle class="sky-hold-track" cx="18" cy="18" r="15.5"/>
      <circle class="sky-hold-arc" cx="18" cy="18" r="15.5" pathLength="100"/>
    </svg>`;
    const holdArc = holdRing.querySelector(".sky-hold-arc");

    oldTrack.replaceWith(stage);
    stage.append(oldTrack, moonNest, gooLayer, holdRing, orb);

    const skyBgDia = oldTrack.querySelector(".sky-bg-dia");
    const skyBgTarde = oldTrack.querySelector(".sky-bg-atardecer");
    const skyBgNoche = oldTrack.querySelector(".sky-bg-noche");
    const skyBgMad = oldTrack.querySelector(".sky-bg-madrugada");
    const skyClouds = oldTrack.querySelector(".sky-clouds");
    const skyStars = oldTrack.querySelector(".sky-stars");
    const moonCraters = orb.querySelector(".sky-moon-craters");

    const { stops, popX, isPanel } = config;
    const ANCHOR_BASE_X = isPanel ? 54 : 64;
    const GOO_ORB_OFFSET = 4;
    const HOLD_DURATION_MS = 340;
    const PULL_RIM_PX = 10;

    let isDown = false;
    let pointerId = null;
    let axisLock = null;
    let stationaryHold = false;
    let pressType = "";
    let startX = 0;
    let startY = 0;
    let lastClientX = 0;
    let holdNocheX = 0;
    let holdAnchorX = 0;
    let hadPopThisDrag = false;
    let startPos = stops[0];
    let curPos = stops[0];
    let rubberX = 0;
    let rubberV = 0;
    let posV = 0;
    let posTarget = null;
    let springRaf = 0;
    let springTs = 0;
    let holdRaf = 0;
    let holdStartTs = 0;
    let holdProgress = 0;
    let popTriggeredDuringHold = false;
    let popQuickAnim = null;
    let popAnimRaf = 0;
    let suppressClick = false;
    let isProgrammatic = false;
    let samples = [];

    function clearScrubOverrides() {
      toggle.classList.remove("sky-is-scrubbing");
      [skyBgDia, skyBgTarde, skyBgNoche, skyBgMad, skyClouds, skyStars, moonCraters].forEach((n) => {
        if (n) n.style.opacity = "";
      });
      if (skyClouds) skyClouds.style.transform = "";
      if (skyStars) skyStars.style.transform = "";
      moonNest.style.opacity = "";
      moonNest.style.transform = "";
      orb.style.removeProperty("--sky-orb-c1");
      orb.style.removeProperty("--sky-orb-c2");
      orb.style.removeProperty("--sky-orb-c3");
    }

    function applyContinuousSky(posPx, vx = 0, squish = false) {
      const span = stops[2] - stops[0];
      const t = clamp((posPx - stops[0]) / Math.max(1, span), 0, 1);

      toggle.classList.add("sky-is-scrubbing");
      const diaOp = clamp(1 - smoothstep(0.18, 0.56, t), 0, 1);
      const tardeOp = smoothstep(0.14, 0.48, t) * (1 - smoothstep(0.54, 0.86, t));
      const nocheOp = smoothstep(0.50, 0.90, t);
      const madOp = targetFaseHint === "madrugada" ? smoothstep(0.85, 1.0, t) : 0;

      if (skyBgDia) skyBgDia.style.opacity = diaOp.toFixed(3);
      if (skyBgTarde) skyBgTarde.style.opacity = tardeOp.toFixed(3);
      if (skyBgNoche) skyBgNoche.style.opacity = nocheOp.toFixed(3);
      if (skyBgMad) skyBgMad.style.opacity = madOp.toFixed(3);

      if (skyClouds) {
        const clOp = lerp(0.96, 0, smoothstep(0.38, 0.92, t));
        const clY = lerp(0, 12, smoothstep(0.25, 0.95, t));
        skyClouds.style.opacity = clOp.toFixed(3);
        skyClouds.style.transform = `translate3d(${(-8 * t).toFixed(1)}px, ${clY.toFixed(1)}px, 0)`;
      }
      if (skyStars) {
        const stOp = lerp(0, 0.96, smoothstep(0.35, 0.95, t));
        const stSc = lerp(0.92, 1.0, smoothstep(0.35, 0.95, t));
        skyStars.style.opacity = stOp.toFixed(3);
        skyStars.style.transform = `scale(${stSc.toFixed(3)})`;
      }
      if (moonCraters) {
        moonCraters.style.opacity = smoothstep(0.62, 0.96, t).toFixed(3);
      }

      if (t <= 0.5) {
        const u = t * 2;
        orb.style.setProperty("--sky-orb-c1", mixRgbCss(ORB_PALETTES.dia[0], ORB_PALETTES.atardecer[0], u));
        orb.style.setProperty("--sky-orb-c2", mixRgbCss(ORB_PALETTES.dia[1], ORB_PALETTES.atardecer[1], u));
        orb.style.setProperty("--sky-orb-c3", mixRgbCss(ORB_PALETTES.dia[2], ORB_PALETTES.atardecer[2], u));
      } else {
        const u = (t - 0.5) * 2;
        orb.style.setProperty("--sky-orb-c1", mixRgbCss(ORB_PALETTES.atardecer[0], ORB_PALETTES.noche[0], u));
        orb.style.setProperty("--sky-orb-c2", mixRgbCss(ORB_PALETTES.atardecer[1], ORB_PALETTES.noche[1], u));
        orb.style.setProperty("--sky-orb-c3", mixRgbCss(ORB_PALETTES.atardecer[2], ORB_PALETTES.noche[2], u));
      }

      const stretch = squish ? clamp(Math.abs(vx) / 2200, 0, 0.08) : 0;
      const sx = 1 + stretch;
      const sy = 1 - stretch * 0.65;
      orb.style.transform = `translate3d(${posPx.toFixed(1)}px, 0, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    }

    function setRubber(r) {
      stage.style.setProperty("--pill-rubber", `${r.toFixed(2)}px`);
    }

    function stopHoldTimer() {
      if (holdRaf) {
        window.cancelAnimationFrame(holdRaf);
        holdRaf = 0;
      }
      holdStartTs = 0;
      holdProgress = 0;
      toggle.classList.remove("is-holding-madrugada");
      holdRing.style.opacity = "0";
      holdRing.style.transform = "scale(0.88)";
      if (holdArc) holdArc.style.strokeDashoffset = "100";
    }

    function stopSpring() {
      if (springRaf) {
        window.cancelAnimationFrame(springRaf);
        springRaf = 0;
      }
      springTs = 0;
      toggle.classList.remove("is-settling");
    }

    function stopPopAnim() {
      if (popAnimRaf) {
        window.cancelAnimationFrame(popAnimRaf);
        popAnimRaf = 0;
      }
      toggle.classList.remove("is-droplet-anim");
      gooLayer.style.opacity = "0";
      moonNest.style.opacity = "";
      moonNest.style.transform = "";
    }

    function cancelDropletAnim(immediateReset = false) {
      stopHoldTimer();
      stopSpring();
      stopPopAnim();
      popQuickAnim?.cancel();
      popQuickAnim = null;
      setRubber(0);
      if (immediateReset) {
        toggle.dataset.madrugadaPop = "none";
        clearScrubOverrides();
        orb.style.transform = "";
      }
    }

    function syncStaticPopState() {
      const luz = targetSkyHint || toggle.dataset.state || document.body.dataset.atmosphere || "dia";
      const fase = targetFaseHint || root.dataset.fase || "";
      if (luz === "noche" && fase === "madrugada") {
        toggle.dataset.madrugadaPop = "out";
      } else {
        toggle.dataset.madrugadaPop = "none";
      }
      if (!isDown && !springRaf && !popAnimRaf) {
        clearScrubOverrides();
        orb.style.transform = "";
        setRubber(0);
      }
    }

    function runDropletAnim(direction, fromPos = null) {
      cancelDropletAnim(false);
      clearScrubOverrides();

      if (isReduced()) {
        toggle.dataset.madrugadaPop = direction === "out" ? "out" : "none";
        orb.style.transform = "";
        lastPopAnim = direction;
        return;
      }

      lastPopAnim = direction;
      toggle.classList.add("is-droplet-anim");
      const dur = 540;
      const start = performance.now();
      const startOutX = fromPos !== null ? fromPos : (stops[2] + 10);
      const startInX = fromPos !== null ? fromPos : popX;

      const step = (now) => {
        popAnimRaf = 0;
        const p = clamp((now - start) / dur, 0, 1);

        if (direction === "out") {
          if (p < 0.36) {
            const u = smoothstep(0, 0.36, p);
            const ox = lerp(stops[2], startOutX, u);
            const neckAnchor = ANCHOR_BASE_X + u * 5;
            gooLayer.style.opacity = smoothstep(0.02, 0.22, p).toFixed(3);
            gooAnchor.style.transform = `translate3d(${neckAnchor.toFixed(1)}px, 0, 0) scale(${(0.92 - u * 0.14).toFixed(3)})`;
            gooOrb.style.transform = `translate3d(${(ox + GOO_ORB_OFFSET).toFixed(1)}px, 0, 0) scale(1.02)`;
            moonNest.style.opacity = "0";
            orb.style.transform = `translate3d(${ox.toFixed(1)}px, 0, 0) scale(${(1 + 0.08 * u).toFixed(3)}, ${(1 - 0.05 * u).toFixed(3)})`;
          } else {
            const u = (p - 0.36) / 0.64;
            const easeOutBack = 1 + 2.0 * ((u - 1) ** 3) + 1.0 * ((u - 1) ** 2);
            const ox = startOutX + (popX - startOutX) * easeOutBack;
            const gooFade = 1 - smoothstep(0.36, 0.72, p);
            gooLayer.style.opacity = gooFade.toFixed(3);
            gooAnchor.style.transform = `translate3d(${(ANCHOR_BASE_X + (1 - u) * 5).toFixed(1)}px, 0, 0) scale(${(0.76 - u * 0.22).toFixed(3)})`;
            gooOrb.style.transform = `translate3d(${(ox + GOO_ORB_OFFSET).toFixed(1)}px, 0, 0) scale(${(1 - u * 0.12).toFixed(3)})`;

            const nestProg = smoothstep(0.42, 0.84, p);
            moonNest.style.opacity = nestProg.toFixed(3);
            moonNest.style.transform = `scale(${lerp(0.45, 1, nestProg).toFixed(3)})`;

            const popScale = 1 + 0.09 * Math.sin(u * Math.PI);
            orb.style.transform = `translate3d(${ox.toFixed(1)}px, 0, 0) scale(${popScale.toFixed(3)})`;
          }
        } else {
          if (p < 0.60) {
            const u = smoothstep(0, 0.60, p);
            const meetX = stops[2] + 10;
            const ox = lerp(startInX, Math.min(startInX, meetX), u);
            const nestProg = 1 - smoothstep(0.06, 0.48, p);
            moonNest.style.opacity = nestProg.toFixed(3);
            moonNest.style.transform = `scale(${lerp(0.45, 1, nestProg).toFixed(3)})`;

            gooLayer.style.opacity = smoothstep(0.12, 0.44, p).toFixed(3);
            gooAnchor.style.transform = `translate3d(${(ANCHOR_BASE_X + 4 * Math.sin(u * Math.PI)).toFixed(1)}px, 0, 0) scale(${(0.70 + 0.22 * u).toFixed(3)})`;
            gooOrb.style.transform = `translate3d(${(ox + GOO_ORB_OFFSET).toFixed(1)}px, 0, 0) scale(1)`;
            orb.style.transform = `translate3d(${ox.toFixed(1)}px, 0, 0) scale(${(1 + 0.05 * Math.sin(u * Math.PI)).toFixed(3)})`;
          } else {
            const u = (p - 0.60) / 0.40;
            moonNest.style.opacity = "0";
            const meetX = stops[2] + 10;
            const fromX = Math.min(startInX, meetX);
            const cushion = Math.sin(u * Math.PI) * 3.0;
            const ox = lerp(fromX, stops[2], smoothstep(0, 1, u)) - cushion;
            gooLayer.style.opacity = (1 - smoothstep(0.64, 0.94, p)).toFixed(3);
            gooAnchor.style.transform = `translate3d(${ANCHOR_BASE_X.toFixed(1)}px, 0, 0) scale(${(0.92 - 0.14 * u).toFixed(3)})`;
            gooOrb.style.transform = `translate3d(${(ox + GOO_ORB_OFFSET).toFixed(1)}px, 0, 0) scale(${(1 - 0.1 * u).toFixed(3)})`;
            orb.style.transform = `translate3d(${ox.toFixed(1)}px, 0, 0)`;
          }
        }

        if (p < 1) {
          popAnimRaf = window.requestAnimationFrame(step);
        } else {
          toggle.classList.remove("is-droplet-anim");
          gooLayer.style.opacity = "0";
          moonNest.style.opacity = "";
          moonNest.style.transform = "";
          toggle.dataset.madrugadaPop = direction === "out" ? "out" : "none";
          orb.style.transform = "";
        }
      };

      popAnimRaf = window.requestAnimationFrame(step);
    }

    function startHoldTimer() {
      if (holdRaf || popTriggeredDuringHold) return;
      toggle.classList.add("is-holding-madrugada");
      holdStartTs = performance.now();

      const tickHold = (now) => {
        holdRaf = 0;
        if (!isDown || (!stationaryHold && axisLock !== "x") || popTriggeredDuringHold) {
          stopHoldTimer();
          return;
        }
        const elapsed = now - holdStartTs;
        holdProgress = clamp(elapsed / HOLD_DURATION_MS, 0, 1);

        const pullExtra = holdProgress * 12;
        const ox = stops[2] + pullExtra;
        gooLayer.style.opacity = smoothstep(0.15, 0.55, holdProgress).toFixed(3);
        gooAnchor.style.transform = `translate3d(${(ANCHOR_BASE_X + holdProgress * 4).toFixed(1)}px, 0, 0) scale(${(0.9 - holdProgress * 0.12).toFixed(3)})`;
        gooOrb.style.transform = `translate3d(${(ox + GOO_ORB_OFFSET).toFixed(1)}px, 0, 0) scale(1.02)`;
        holdRing.style.opacity = (0.38 + holdProgress * 0.62).toFixed(3);
        holdRing.style.transform = `scale(${(0.92 + holdProgress * 0.22).toFixed(3)})`;
        if (holdArc) holdArc.style.strokeDashoffset = (100 * (1 - holdProgress)).toFixed(2);
        applyContinuousSky(stops[2], 0, false);
        orb.style.transform = `translate3d(${ox.toFixed(1)}px, 0, 0) scale(${(1 + 0.08 * holdProgress).toFixed(3)}, ${(1 - 0.05 * holdProgress).toFixed(3)})`;

        if (holdProgress >= 1) {
          const still = stationaryHold;
          stationaryHold = false;
          axisLock = "x";
          popTriggeredDuringHold = true;
          hadPopThisDrag = true;
          stopHoldTimer();
          toggle.dataset.state = "noche";
          toggle.dataset.madrugadaPop = "out";
          lastPopAnim = "out";
          holdNocheX = startX + (stops[2] - startPos);
          holdAnchorX = still ? lastClientX : Math.max(holdNocheX + 12, lastClientX);
          if (still) holdNocheX = lastClientX - 12;
          curPos = popX;
          rubberX = 0;
          setRubber(0);
          gooLayer.style.opacity = "0";
          moonNest.style.opacity = "1";
          moonNest.style.transform = "scale(1)";
          orb.style.transform = `translate3d(${popX.toFixed(1)}px, 0, 0)`;
          if (!isReduced() && typeof orb.animate === "function") {
            popQuickAnim?.cancel();
            popQuickAnim = orb.animate(
              [
                { transform: `translate3d(${(stops[2] + 12).toFixed(1)}px, 0, 0) scale(1.08, 0.94)` },
                { transform: `translate3d(${(popX + 4).toFixed(1)}px, 0, 0) scale(1.06)`, offset: 0.58 },
                { transform: `translate3d(${popX.toFixed(1)}px, 0, 0) scale(1)` }
              ],
              { duration: 170, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
            );
            const animRef = popQuickAnim;
            animRef.onfinish = () => { if (popQuickAnim === animRef) popQuickAnim = null; };
            animRef.oncancel = () => { if (popQuickAnim === animRef) popQuickAnim = null; };
          }
          if (pressType === "touch") navigator.vibrate?.(12);
          return;
        }
        holdRaf = window.requestAnimationFrame(tickHold);
      };

      holdRaf = window.requestAnimationFrame(tickHold);
    }

    const tickSpring = (now) => {
      springRaf = 0;
      if (isReduced()) {
        stopSpring();
        clearScrubOverrides();
        syncStaticPopState();
        return;
      }
      if (!springTs) springTs = now;
      const totalDt = Math.min(0.12, Math.max(0.001, (now - springTs) / 1000));
      const subSteps = Math.max(1, Math.ceil(totalDt / 0.016));
      const dt = totalDt / subSteps;
      springTs = now;

      for (let s = 0; s < subSteps; s += 1) {
        if (Math.abs(rubberX) > 0.01 || Math.abs(rubberV) > 0.1) {
          const accelR = -260 * rubberX - 28 * rubberV;
          rubberV += accelR * dt;
          rubberX = clamp(rubberX + rubberV * dt, -22, 22);
        } else {
          rubberX = 0;
          rubberV = 0;
        }
        if (posTarget !== null) {
          const accelP = 135 * (posTarget - curPos) - 23.2 * posV;
          posV += accelP * dt;
          curPos += posV * dt;
        }
      }

      setRubber(rubberX);
      if (curPos > stops[2]) {
        const outFrac = clamp((curPos - stops[2]) / Math.max(1, popX - stops[2]), 0, 1);
        applyContinuousSky(stops[2], 0, false);
        orb.style.transform = `translate3d(${curPos.toFixed(1)}px, 0, 0)`;
        moonNest.style.opacity = outFrac.toFixed(3);
        moonNest.style.transform = `scale(${lerp(0.50, 1, outFrac).toFixed(3)})`;
      } else {
        moonNest.style.opacity = "";
        moonNest.style.transform = "";
        applyContinuousSky(curPos, posV, false);
      }

      const settled =
        Math.abs(rubberX) < 0.25 &&
        Math.abs(rubberV) < 4 &&
        (posTarget === null || (Math.abs(curPos - posTarget) < 0.45 && Math.abs(posV) < 6));

      if (!settled) {
        springRaf = window.requestAnimationFrame(tickSpring);
      } else {
        rubberX = 0;
        rubberV = 0;
        posV = 0;
        if (posTarget !== null) curPos = posTarget;
        posTarget = null;
        stopSpring();
        setRubber(0);
        clearScrubOverrides();
        syncStaticPopState();
      }
    };

    const getActiveIdx = () => {
      const s = targetSkyHint || toggle.dataset.state || document.body.dataset.atmosphere || "dia";
      const idx = LIGHTS.indexOf(s);
      return idx >= 0 ? idx : 0;
    };

    let dragAC = null;

    const commitMadrugada = () => {
      const curAtmo = targetSkyHint || document.body.dataset.atmosphere || "dia";
      suppressNextPhaseAnim = true;
      targetSkyHint = "noche";
      targetFaseHint = "madrugada";
      if (curAtmo !== "noche") {
        document.querySelector('[data-atmosphere-option="noche"]')?.click();
        window.setTimeout(() => {
          window.MacaAtmosphere?.setFase?.("madrugada");
          syncAllPillsStatic();
          window.setTimeout(() => { suppressNextPhaseAnim = false; }, 120);
        }, 45);
      } else {
        window.MacaAtmosphere?.setFase?.("madrugada");
        syncAllPillsStatic();
        window.setTimeout(() => { suppressNextPhaseAnim = false; }, 120);
      }
    };

    const commitLightIdx = (targetIdx, skipMadrugadaReverse = false, fromDragPos = null) => {
      const luz = LIGHTS[targetIdx];
      const curAtmo = targetSkyHint || document.body.dataset.atmosphere || "dia";
      const curFase = targetFaseHint || root.dataset.fase || "";

      if (luz !== "noche") {
        if (curAtmo === "noche" || curFase === "madrugada") {
          lastPopAnim = "skipped";
        }
        targetSkyHint = luz;
        targetFaseHint = "";
        cancelDropletAll(true);
        if (luz !== curAtmo || curFase === "madrugada") {
          document.querySelector(`[data-atmosphere-option="${luz}"]`)?.click();
        }
        return;
      }

      if (curAtmo === "noche" && curFase === "madrugada" && !skipMadrugadaReverse) {
        suppressNextPhaseAnim = true;
        targetSkyHint = "noche";
        targetFaseHint = "";
        window.MacaAtmosphere?.setFase?.("");
        playDropletAll("in", fromDragPos);
        window.setTimeout(() => { suppressNextPhaseAnim = false; }, 120);
        return;
      }
      targetSkyHint = "noche";
      targetFaseHint = "";
      if (curAtmo !== "noche") document.querySelector(`[data-atmosphere-option="noche"]`)?.click();
    };

    const release = (cancelled = false) => {
      if (!isDown) return;
      isDown = false;
      const wasX = axisLock === "x";
      if (stationaryHold) {
        stationaryHold = false;
        clearScrubOverrides();
        orb.style.transform = "";
      }
      axisLock = null;
      toggle.classList.remove("is-dragging");
      stopHoldTimer();
      popQuickAnim?.cancel();
      popQuickAnim = null;
      gooLayer.style.opacity = "0";
      if (dragAC) {
        dragAC.abort();
        dragAC = null;
      }

      if (pointerId !== null) {
        try { if (toggle.hasPointerCapture?.(pointerId)) toggle.releasePointerCapture(pointerId); } catch (_err) {}
      }
      pointerId = null;

      if (!wasX) {
        samples = [];
        setRubber(0);
        return;
      }

      suppressClick = true;
      window.setTimeout(() => { suppressClick = false; }, 130);

      const heldPopOut = popTriggeredDuringHold;
      const returnedFromPop = hadPopThisDrag;
      popTriggeredDuringHold = false;
      hadPopThisDrag = false;
      const wasMadrugada = (targetFaseHint === "madrugada" || root.dataset.fase === "madrugada")
        && (targetSkyHint === "noche" || document.body.dataset.atmosphere === "noche");

      if (cancelled) {
        samples = [];
        clearScrubOverrides();
        if (heldPopOut) toggle.dataset.madrugadaPop = "none";
        posTarget = wasMadrugada && !heldPopOut ? popX : stops[getActiveIdx()];
        posV = 0;
        if (isReduced()) {
          setRubber(0);
          syncStaticPopState();
        } else {
          toggle.classList.add("is-settling");
          springRaf = window.requestAnimationFrame(tickSpring);
        }
        return;
      }

      const vx = computePointerVelocity(samples);
      samples = [];
      const curIdx = getActiveIdx();

      if (heldPopOut) {
        const midReturn = (stops[2] + popX) / 2;
        if (curPos > midReturn && vx > -140) {
          rubberX = 0;
          rubberV = 0;
          setRubber(0);
          clearScrubOverrides();
          toggle.dataset.madrugadaPop = "out";
          orb.style.transform = "";
          commitMadrugada();
          return;
        }
        toggle.dataset.madrugadaPop = "none";
        let targetIdx = 2;
        if (curPos < (stops[1] + stops[2]) / 2) {
          targetIdx = curPos < (stops[0] + stops[1]) / 2 ? 0 : 1;
        }
        isProgrammatic = true;
        commitLightIdx(targetIdx, true);
        isProgrammatic = false;
        if (targetIdx === 2 && curPos > stops[2]) {
          runDropletAnim("in", curPos);
          return;
        }
        posTarget = stops[targetIdx];
        posV = vx;
        if (isReduced()) {
          clearScrubOverrides();
          setRubber(0);
          syncStaticPopState();
        } else {
          toggle.classList.add("is-settling");
          springRaf = window.requestAnimationFrame(tickSpring);
        }
        return;
      }

      if (wasMadrugada) {
        const midReturn = (stops[2] + popX) / 2;
        if (curPos > midReturn && vx > -140) {
          moonNest.style.opacity = "";
          moonNest.style.transform = "";
          posTarget = popX;
          posV = vx;
          if (isReduced()) {
            clearScrubOverrides();
            setRubber(0);
            syncStaticPopState();
          } else {
            toggle.classList.add("is-settling");
            springRaf = window.requestAnimationFrame(tickSpring);
          }
          return;
        }

        let targetIdx = 2;
        if (curPos < (stops[1] + stops[2]) / 2) {
          targetIdx = curPos < (stops[0] + stops[1]) / 2 ? 0 : 1;
        }
        isProgrammatic = true;
        commitLightIdx(targetIdx, false, curPos > stops[2] ? curPos : null);
        isProgrammatic = false;

        if (targetIdx === 2) return;

        posTarget = stops[targetIdx];
        posV = vx;
        if (isReduced()) {
          clearScrubOverrides();
          setRubber(0);
          syncStaticPopState();
        } else {
          toggle.classList.add("is-settling");
          springRaf = window.requestAnimationFrame(tickSpring);
        }
        return;
      }

      let targetIdx = curIdx;
      if (returnedFromPop) {
        targetIdx = 2;
        if (curPos < (stops[1] + stops[2]) / 2) {
          targetIdx = curPos < (stops[0] + stops[1]) / 2 ? 0 : 1;
        }
      } else {
        const projected = clamp(curPos + clamp(vx / 18, -32, 32), stops[0], stops[2]);
        let bestDist = Infinity;
        for (let i = 0; i < stops.length; i += 1) {
          const d = Math.abs(stops[i] - projected);
          if (d < bestDist) { bestDist = d; targetIdx = i; }
        }
        if (targetIdx === curIdx && Math.abs(vx) > 165) {
          targetIdx = clamp(curIdx + (vx > 0 ? 1 : -1), 0, stops.length - 1);
        }
      }

      isProgrammatic = true;
      commitLightIdx(targetIdx);
      isProgrammatic = false;

      posTarget = stops[targetIdx];
      posV = vx;
      if (Math.abs(rubberX) > 0.5) rubberV = clamp(vx * 0.22, -480, 480);

      if (isReduced()) {
        clearScrubOverrides();
        setRubber(0);
        syncStaticPopState();
        return;
      }
      toggle.classList.add("is-settling");
      springRaf = window.requestAnimationFrame(tickSpring);
    };

    toggle.addEventListener("click", (e) => {
      if (suppressClick && !isProgrammatic) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);

    toggle.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      if (e.clientX < EDGE_GUARD_PX || e.clientX > window.innerWidth - EDGE_GUARD_PX) return;

      cancelDropletAnim(false);
      isDown = true;
      pointerId = e.pointerId;
      axisLock = null;
      startX = e.clientX;
      lastClientX = e.clientX;
      startY = e.clientY;
      const inMad = (targetFaseHint === "madrugada" || root.dataset.fase === "madrugada")
        && (targetSkyHint === "noche" || document.body.dataset.atmosphere === "noche");
      const moonRect = orb.getBoundingClientRect();
      stationaryHold = !inMad && getActiveIdx() === 2 &&
        e.clientX >= moonRect.left && e.clientX <= moonRect.right &&
        e.clientY >= moonRect.top && e.clientY <= moonRect.bottom;
      pressType = e.pointerType;
      startPos = inMad ? popX : stops[getActiveIdx()];
      curPos = startPos;
      rubberX = 0;
      rubberV = 0;
      posV = 0;
      posTarget = null;
      popTriggeredDuringHold = false;
      hadPopThisDrag = false;
      suppressClick = false;
      samples = [{ t: performance.now(), x: e.clientX }];
      if (stationaryHold) startHoldTimer();

      if (dragAC) dragAC.abort();
      dragAC = new AbortController();
      const sig = dragAC.signal;
      window.addEventListener("pointerup", (ev) => {
        if (isDown && ev.pointerId === pointerId) release(false);
      }, { passive: true, signal: sig });
      window.addEventListener("pointercancel", (ev) => {
        if (isDown && ev.pointerId === pointerId) release(true);
      }, { passive: true, signal: sig });
      toggle.addEventListener("lostpointercapture", (ev) => {
        if (isDown && ev.pointerId === pointerId) release(true);
      }, { passive: true, signal: sig });
      window.addEventListener("blur", () => { if (isDown) release(true); }, { passive: true, signal: sig });
      document.addEventListener("visibilitychange", () => { if (document.hidden && isDown) release(true); }, { passive: true, signal: sig });
    }, { passive: true });

    toggle.addEventListener("contextmenu", event => {
      if (isDown && (stationaryHold || popTriggeredDuringHold)) event.preventDefault();
    });

    toggle.addEventListener("pointermove", (e) => {
      if (!isDown || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (!axisLock) {
        if (Math.hypot(dx, dy) < AXIS_LOCK_PX) return;
        if (stationaryHold) {
          stationaryHold = false;
          stopHoldTimer();
          clearScrubOverrides();
          orb.style.transform = "";
        }
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          axisLock = "x";
          toggle.classList.add("is-dragging");
          try { toggle.setPointerCapture(e.pointerId); } catch (_err) {}
        } else {
          axisLock = "y";
          isDown = false;
          pointerId = null;
          samples = [];
          if (dragAC) { dragAC.abort(); dragAC = null; }
          return;
        }
      }
      if (axisLock !== "x") return;

      lastClientX = e.clientX;
      const raw = startPos + dx;
      const minS = stops[0];
      const maxS = stops[2];
      const alreadyMad = (targetFaseHint === "madrugada" || root.dataset.fase === "madrugada")
        && (targetSkyHint === "noche" || document.body.dataset.atmosphere === "noche");

      if (alreadyMad || popTriggeredDuringHold) {
        stopHoldTimer();
        let effRaw = raw;
        if (popTriggeredDuringHold && !alreadyMad) {
          if (e.clientX >= holdAnchorX) {
            effRaw = popX + (e.clientX - holdAnchorX);
          } else if (e.clientX > holdNocheX) {
            const backFrac = (e.clientX - holdNocheX) / Math.max(12, holdAnchorX - holdNocheX);
            effRaw = maxS + backFrac * (popX - maxS);
          } else {
            effRaw = maxS + (e.clientX - holdNocheX);
          }
        }
        if (effRaw < popX - 1 && popQuickAnim) {
          popQuickAnim.cancel();
          popQuickAnim = null;
        }
        if (effRaw < minS) {
          curPos = minS;
          rubberX = -14 * (1 - Math.exp((effRaw - minS) / 42));
        } else if (effRaw > popX) {
          curPos = popX;
          rubberX = 8 * (1 - Math.exp((popX - effRaw) / 42));
        } else {
          curPos = effRaw;
          rubberX = 0;
        }

        samples.push({ t: performance.now(), x: e.clientX });
        if (samples.length > 8) samples.shift();
        setRubber(rubberX);

        if (curPos > maxS) {
          const outFrac = clamp((curPos - maxS) / Math.max(1, popX - maxS), 0, 1);
          applyContinuousSky(maxS, 0, false);
          orb.style.transform = `translate3d(${curPos.toFixed(1)}px, 0, 0)`;
          moonNest.style.opacity = outFrac.toFixed(3);
          moonNest.style.transform = `scale(${lerp(0.50, 1, outFrac).toFixed(3)})`;
          if (outFrac > 0.15 && outFrac < 0.55) {
            const p = (outFrac - 0.15) / 0.40;
            gooLayer.style.opacity = (0.65 * Math.sin(p * Math.PI)).toFixed(3);
            gooAnchor.style.transform = `translate3d(${(ANCHOR_BASE_X + 2).toFixed(1)}px, 0, 0) scale(0.68)`;
            gooOrb.style.transform = `translate3d(${(curPos + GOO_ORB_OFFSET).toFixed(1)}px, 0, 0) scale(0.92)`;
          } else {
            gooLayer.style.opacity = "0";
          }
        } else {
          if (popTriggeredDuringHold) {
            popTriggeredDuringHold = false;
            toggle.dataset.madrugadaPop = "none";
          }
          gooLayer.style.opacity = "0";
          moonNest.style.opacity = "0";
          moonNest.style.transform = "scale(0.45)";
          applyContinuousSky(curPos, computePointerVelocity(samples), true);
        }
        return;
      }

      if (raw < minS) {
        stopHoldTimer();
        curPos = minS;
        rubberX = -14 * (1 - Math.exp((raw - minS) / 42));
      } else if (raw > maxS + PULL_RIM_PX) {
        curPos = maxS;
        if (!popTriggeredDuringHold) {
          rubberX = 6 * (1 - Math.exp((maxS + PULL_RIM_PX - raw) / 42));
          startHoldTimer();
        } else {
          curPos = popX;
          rubberX = 6 * (1 - Math.exp((popX - raw) / 42));
        }
      } else {
        stopHoldTimer();
        curPos = clamp(raw, minS, maxS);
        rubberX = 0;
      }

      samples.push({ t: performance.now(), x: e.clientX });
      if (samples.length > 8) samples.shift();

      if (!holdRaf && !popTriggeredDuringHold) {
        setRubber(rubberX);
        applyContinuousSky(curPos, computePointerVelocity(samples), true);
      } else if (!holdRaf) {
        setRubber(rubberX);
      }
    }, { passive: true });

    toggle.addEventListener("pointercancel", (e) => {
      if (!isDown || e.pointerId !== pointerId) return;
      release(true);
    }, { passive: true });

    toggle.addEventListener("keydown", (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        const curAtmo = targetSkyHint || document.body.dataset.atmosphere || "dia";
        const idx = LIGHTS.indexOf(curAtmo);
        const dir = (e.key === "ArrowRight" || e.key === "ArrowDown") ? 1 : -1;
        const nextLuz = LIGHTS[(idx + dir + LIGHTS.length) % LIGHTS.length];
        if (nextLuz !== "noche") {
          lastPopAnim = curAtmo === "noche" ? "skipped" : "none";
          targetFaseHint = "";
          cancelDropletAll(true);
        }
        targetSkyHint = nextLuz;
      }
    }, true);

    syncStaticPopState();
    const api = {
      toggle,
      moonNest,
      orb,
      stops,
      popX,
      runDropletAnim,
      cancelDropletAnim,
      syncStaticPopState,
      activateMadrugada: commitMadrugada,
    };
    pillRegistry.push(api);
    return api;
  }

  function playDropletAll(dir, fromPos = null) {
    pillRegistry.forEach((p) => p.runDropletAnim(dir, fromPos));
  }
  function cancelDropletAll(reset = true) {
    pillRegistry.forEach((p) => p.cancelDropletAnim(reset));
  }
  function syncAllPillsStatic() {
    pillRegistry.forEach((p) => p.syncStaticPopState());
  }

  function bindPhaseAndTripHooks() {
    let lastTripLight = document.body.dataset.atmosphere || "dia";
    let lastTripFase = root.dataset.fase || "";

    if (window.MacaCielo?.onTrip) {
      window.MacaCielo.onTrip(({ hacia, fase, duration }) => {
        animateBranchesTo(hacia === "atardecer" ? 1 : 0, duration);

        const nextF = fase || "";
        targetSkyHint = hacia;
        targetFaseHint = nextF;
        if (hacia !== "noche") {
          if (lastTripLight === "noche" || lastTripFase === "madrugada") {
            lastPopAnim = "skipped";
          }
          cancelDropletAll(true);
        } else if (!suppressNextPhaseAnim && lastTripLight === "noche" && nextF !== lastTripFase) {
          if (nextF === "madrugada") {
            playDropletAll("out");
          } else if (lastTripFase === "madrugada" && nextF === "") {
            playDropletAll("in");
          }
        }
        lastTripLight = hacia;
        lastTripFase = nextF;
        prevCommittedLight = hacia;
        prevCommittedFase = nextF;
      });
    }

    const handleFaseChange = () => {
      const nextFase = root.dataset.fase || "";
      const curAtmo = targetSkyHint || document.body.dataset.atmosphere || "dia";
      if (nextFase === prevCommittedFase) return;

      targetFaseHint = nextFase;
      if (curAtmo === "noche" && prevCommittedLight === "noche" && !suppressNextPhaseAnim) {
        if (nextFase === "madrugada") {
          playDropletAll("out");
        } else if (prevCommittedFase === "madrugada" && nextFase === "") {
          playDropletAll("in");
        }
      } else {
        syncAllPillsStatic();
      }
      prevCommittedFase = nextFase;
      lastTripFase = nextFase;
    };

    const handleAtmoChange = () => {
      const nextAtmo = document.body.dataset.atmosphere || "dia";
      targetSkyHint = nextAtmo;
      prevCommittedLight = nextAtmo;
      if (nextAtmo !== "noche") {
        targetFaseHint = "";
        cancelDropletAll(true);
      } else {
        syncAllPillsStatic();
      }
      if (isReduced()) {
        animateBranchesTo(nextAtmo === "atardecer" ? 1 : 0, 0);
      }
      paintWindMotifs();
      syncCosmosLoop();
    };

    if (rt) {
      rt.on("root:attr", ({ changed }) => {
        if (changed.has("data-fase")) handleFaseChange();
      });
      rt.on("body:attr", ({ changed }) => {
        if (changed.has("data-atmosphere")) handleAtmoChange();
      });
    } else {
      new MutationObserver(handleFaseChange).observe(root, { attributes: true, attributeFilter: ["data-fase"] });
      new MutationObserver(handleAtmoChange).observe(document.body, { attributes: true, attributeFilter: ["data-atmosphere"] });
    }

    const skyToggleEl = document.querySelector(".atmo-sky-toggle");
    new MutationObserver(() => {
      const st = skyToggleEl?.dataset.state || "";
      if (st && st !== "noche") {
        pillRegistry.forEach((p) => { p.toggle.dataset.madrugadaPop = "none"; });
      }
    }).observe(skyToggleEl || document.body, { attributes: true, attributeFilter: ["data-state"] });

    syncAllPillsStatic();
  }

  /* ========================================================================
     7. AVISO DEL VISOR 3D SIN PÍLDORA (ÓRBITA SUTIL) + ARRANQUE
     ======================================================================== */
  function enhanceDragHints() {
    ["showcase-drag-hint", "dialog-drag-hint"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.querySelector(".hint-orbit-icon")) return;
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.classList.add("hint-orbit-icon");
      svg.setAttribute("viewBox", "0 0 24 16");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = `<path d="M 3 8 C 7 12.5, 17 12.5, 21 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M 18 5.8 L 21.2 8 L 18.2 10.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M 6 5.8 L 2.8 8 L 5.8 10.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      el.prepend(svg);
    });
  }

  function whenReady(fn) {
    let done = false;
    const isOk = () =>
      document.querySelector(".maca-atmosphere-back") &&
      window.MacaCielo &&
      document.querySelector(".atmo-sky-toggle");
    const tryStart = () => {
      if (done || !isOk()) return false;
      done = true;
      fn();
      return true;
    };
    if (tryStart()) return;
    let retries = 0;
    const scheduleFallback = () => {
      if (done || retries >= 30) return;
      retries += 1;
      window.setTimeout(() => {
        if (!tryStart()) scheduleFallback();
      }, 60);
    };
    if (rt) rt.on("cielo:ready", tryStart);
    scheduleFallback();
  }

  function boot() {
    ensureGooFilter();
    mountCosmosCanvas();
    collectBranches();
    branchCurP = document.body.dataset.atmosphere === "atardecer" ? 1 : 0;
    branchTargetP = branchCurP;
    applyBranchPose(branchCurP);
    paintWindMotifs();
    enhanceDragHints();

    if (rt) {
      rt.on("body:attr", ({ changed }) => {
        if (changed.has("data-atmosphere") || changed.has("data-active-view")) {
          paintWindMotifs();
          applyBranchPose(branchCurP);
        }
      });
      rt.on("root:attr", ({ changed }) => {
        if (changed.has("data-fase")) paintWindMotifs();
      });
    } else {
      new MutationObserver(() => {
        paintWindMotifs();
        applyBranchPose(branchCurP);
      }).observe(document.body, {
        attributes: true,
        attributeFilter: ["data-atmosphere", "data-active-view"],
      });
      new MutationObserver(paintWindMotifs).observe(root, {
        attributes: true,
        attributeFilter: ["data-fase"],
      });
    }

    const navBtns = [...document.querySelectorAll(".view-nav .view-nav-pill")];
    setupGlassLensPill({
      navSelector: ".view-nav",
      btnSelector: ".view-nav-pill",
      getActiveIndex: () => {
        const v = document.body.dataset.activeView || "home";
        const i = navBtns.findIndex((b) => b.dataset.switchView === v);
        return i >= 0 ? i : 0;
      },
      isSameSelection: (btn) => btn.dataset.switchView === document.body.dataset.activeView,
    });

    const dockBtns = [...document.querySelectorAll(".mobile-view-dock .dock-btn")];
    setupGlassLensPill({
      navSelector: ".mobile-view-dock",
      btnSelector: ".dock-btn",
      getActiveIndex: () => {
        const v = document.body.dataset.activeView || "home";
        const i = dockBtns.findIndex((b) => b.dataset.switchView === v);
        return i >= 0 ? i : 0;
      },
      isSameSelection: (btn) => btn.dataset.switchView === document.body.dataset.activeView,
    });

    const filterBtns = [...document.querySelectorAll(".filter-bar .filter-pill")];
    setupGlassLensPill({
      navSelector: ".filter-bar",
      btnSelector: ".filter-pill",
      paddingInsetY: 0,
      getActiveIndex: () => {
        const i = filterBtns.findIndex((b) => b.classList.contains("is-active") || b.getAttribute("aria-pressed") === "true");
        return i >= 0 ? i : 0;
      },
      isSameSelection: (btn) => btn.classList.contains("is-active"),
    });

    // Errores de la tanda 2 (Ignacio, 8 dic): los filtros de Redes usan la misma lente que el catálogo: se arrastra y
    // su subrayado toma el color de cada luz. Redes se arma al abrirla, así que la lente se monta cuando aparece.
    const montarLenteRedes = () => {
      const tabs = document.querySelector(".underline-tabs");
      if (!tabs || tabs.dataset.r9GlassPill === "1") return;
      const feedBtns = [...tabs.querySelectorAll(".tab-underline")];
      setupGlassLensPill({
        navSelector: ".underline-tabs",
        btnSelector: ".tab-underline",
        paddingInsetY: 0,
        getActiveIndex: () => {
          const i = feedBtns.findIndex((b) => b.classList.contains("is-active") || b.getAttribute("aria-pressed") === "true");
          return i >= 0 ? i : 0;
        },
        isSameSelection: (btn) => btn.classList.contains("is-active"),
      });
    };
    montarLenteRedes();
    new MutationObserver(montarLenteRedes).observe(document.getElementById("view-redes") || document.body, { childList: true, subtree: true });

    enhanceSkyPill(".atmo-sky-toggle", { stops: [4, 32, 60], popX: 108, isPanel: false });
    enhanceSkyPill(".atmo-sky-toggle-panel", { stops: [4, 27, 50], popX: 89, isPanel: true });
    bindPhaseAndTripHooks();
  }

  window.MacaInteracciones = {
    onSkyStarsOpacity(op) {
      starsOpacityNow = op;
      if ((op > 0.01 && !cosmosRunning) || (op <= 0.01 && cosmosRunning)) syncCosmosLoop();
    },
    spawnCometDemo(forceMadrugada = null) {
      const ok = spawnCosmosEvent(forceMadrugada);
      if (cosmosCanvas) drawCosmosFrame(performance.now() + 260);
      return ok;
    },
    triggerTestBurst(x, y) {
      spawnTapBurst(x, y);
    },
    getState: () => ({
      cosmosRunning,
      starCount: cosmosStars.length,
      cometCount,
      madrugadaPop: document.querySelector(".atmo-sky-toggle")?.dataset.madrugadaPop || "none",
      lastPopAnim,
      totalBursts,
      activeMotifs: document.querySelectorAll(".r9-tap-motif").length,
      pillsUpgraded: pillRegistry.length,
      branchP: branchCurP,
    }),
  };

  const start = () => {
    const intro = root.dataset.intro;
    if (intro === "full" || intro === "short") {
      // El velo cubre el cielo y la navegación. Deja pintar el logotipo primero.
      requestAnimationFrame(() => requestAnimationFrame(() => whenReady(boot)));
    } else {
      whenReady(boot);
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
