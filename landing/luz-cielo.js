/* #195 · Motor de espectro cromático sincronizado en GPU para MACA (B · Arcoíris en capas)
   - Adaptado a Noche Bóveda lunar A (#09121F → #122236 → #1D344E) y Madrugada Velo índigo B (#161830 → #242142 → #372D4F).
   - Gradiente de cielo en CSS al abrir y en <canvas> 2×256 al viajar; velos, astro en arco B y sombras en WAAPI.
   - Umbrales asimétricos (UP_THR = 0.19, DOWN_THR = 0.35) para proteger el contraste durante los cruces.
*/
(() => {
  "use strict";

  const root = document.documentElement;
  const rt = window.__macaRuntime;
  const params = new URLSearchParams(location.search);
  const isReduced = () => (rt ? rt.isReduced() : Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches));
  const lite = rt ? rt.isLite() : (params.has("ligero")
    ? params.get("ligero") !== "0"
    : (navigator.hardwareConcurrency <= 4 || (navigator.deviceMemory || 8) <= 4 || !!navigator.connection?.saveData));
  if (lite) root.dataset.ligero = "1";

  let faseWant = root.dataset.fase === "madrugada" ? "madrugada" : "";
  let aplicar = null;
  const light = () => document.body.dataset.atmosphere || "dia";
  const whenReady = (fn) => {
    const go = () => (document.querySelector(".maca-atmosphere-back") ? fn() : window.setTimeout(go, 40));
    go();
  };

  /* ==================== 1. Matemática Oklab / OKLCH ==================== */
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * (c ** (1 / 2.4)) - 0.055);
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgbLab = ([r, g, b]) => {
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q,
    ];
  };
  const lab = (h) => rgbLab(hexRgb(h).map(lin));
  const labLinRaw = ([L, a, b]) => {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const q = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q,
    ];
  };
  const inGamut = (L) => labLinRaw(L).every((c) => c > -1e-4 && c < 1 + 1e-4);
  const toGamut = ([L, a, b]) => {
    if (inGamut([L, a, b])) return [L, a, b];
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i += 1) {
      const m = (lo + hi) / 2;
      if (inGamut([L, a * m, b * m])) lo = m;
      else hi = m;
    }
    return [L, a * lo, b * lo];
  };
  const labLin = (L) => labLinRaw(toGamut(L)).map((c) => Math.min(1, Math.max(0, c)));
  const hex = (L) => "#" + labLin(L).map((c) => Math.round(gam(c) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
  const lumOf = (L) => {
    const [r, g, b] = labLin(L);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ok = ([L, C, h]) => {
    const rad = (h * Math.PI) / 180;
    const cosH = Math.cos(rad);
    const sinH = Math.sin(rad);
    const at = (c) => [L, c * cosH, c * sinH];
    if (inGamut(at(C))) return at(C);
    let lo = 0;
    let hi = C;
    for (let i = 0; i < 20; i += 1) {
      const m = (lo + hi) / 2;
      if (inGamut(at(m))) lo = m;
      else hi = m;
    }
    return at(lo);
  };

  /* ==================== 2. Espectro B · Arcoíris en capas ==================== */
  const REPOSOS = {
    base: {
      dia: ["#DCE6EF", "#F2EEE7", "#F8EBDD"],
      atardecer: ["#E7D3D7", "#F1DDD4", "#F3C9A9"],
      noche: ["#09121F", "#122236", "#1D344E"],
      madrugada: ["#161830", "#242142", "#372D4F"],
    },
    blush: {
      dia: ["#E3E4EC", "#F7F0EA", "#F8E9DC"],
      atardecer: ["#E7D3D7", "#F2E2DD", "#F3C9A9"],
      noche: ["#09121F", "#122236", "#1D344E"],
      madrugada: ["#161830", "#242142", "#372D4F"],
    },
  };

  const ATARDECER_VIVO = { ocaso: 1.4, crepusculo: 1.4, horaAzul: 1.25 };
  const NUEVAS = {
    dorada: [[0.93, 0.03, 75], [0.91, 0.05, 72], [0.87, 0.085, 68]],
    ocaso: [[0.78, 0.055, 355], [0.83, 0.075, 32], [0.80, 0.115, 52]],
    crepusculo: [[0.58, 0.075, 312], [0.68, 0.095, 358], [0.72, 0.12, 38]],
    horaAzul: [[0.39, 0.075, 284], [0.49, 0.085, 306], [0.59, 0.09, 345]],
    anochecer: [[0.25, 0.048, 262], [0.33, 0.054, 272], [0.42, 0.058, 292]],
    nocheMorada: [[0.20, 0.048, 276], [0.25, 0.058, 284], [0.325, 0.068, 296]],
    preAlba: [[0.25, 0.055, 292], [0.31, 0.065, 300], [0.42, 0.08, 322]],
    albaMorada: [[0.35, 0.07, 290], [0.46, 0.085, 306], [0.59, 0.09, 342]],
    albaRosa: [[0.57, 0.07, 286], [0.71, 0.07, 332], [0.79, 0.09, 24]],
    perla: [[0.79, 0.045, 272], [0.88, 0.04, 352], [0.89, 0.07, 56]],
  };

  const buildTable = (k) => {
    const R = (name) => REPOSOS[k][name].flatMap(lab);
    const N = (name) => NUEVAS[name].flatMap(([L, C, h]) => ok([L, C * (ATARDECER_VIVO[name] ?? 1), h]));
    return [
      [0, N("albaMorada")],
      [0.08, N("albaRosa")],
      [0.15, N("perla")],
      [0.25, R("dia")],
      [0.40, N("dorada")],
      [0.52, R("atardecer")],
      [0.58, N("ocaso")],
      [0.64, N("crepusculo")],
      [0.70, N("horaAzul")],
      [0.75, N("anochecer")],
      [0.80, R("noche")],
      [0.835, N("nocheMorada")],
      [0.87, R("madrugada")],
      [0.93, N("preAlba")],
      [1, N("albaMorada")],
    ];
  };

  const precomputeTable = (rows) => {
    const n = rows.length;
    const tans = rows.map((_, j) => {
      const out = new Float64Array(9);
      const a = rows[Math.max(0, j - 1)];
      const b = rows[Math.min(n - 1, j + 1)];
      const invSpan = 1 / (b[0] - a[0]);
      for (let d = 0; d < 9; d += 1) {
        let m = (b[1][d] - a[1][d]) * invSpan;
        const sL = j > 0 ? (rows[j][1][d] - rows[j - 1][1][d]) / (rows[j][0] - rows[j - 1][0]) : null;
        const sR = j < n - 1 ? (rows[j + 1][1][d] - rows[j][1][d]) / (rows[j + 1][0] - rows[j][0]) : null;
        if (sL !== null && sR !== null && sL * sR <= 0) m = 0;
        else {
          if (sL !== null) m = Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(sL));
          if (sR !== null) m = Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(sR));
        }
        out[d] = m;
      }
      return out;
    });
    return { rows, tans };
  };

  const TABLES = {
    base: precomputeTable(buildTable("base")),
    blush: precomputeTable(buildTable("blush")),
  };

  const curvaBand = ({ rows, tans }, t, banda, out) => {
    let i = 0;
    while (i < rows.length - 2 && t > rows[i + 1][0]) i += 1;
    const p0 = rows[i];
    const p1 = rows[i + 1];
    const h = p1[0] - p0[0];
    const u = Math.min(1, Math.max(0, (t - p0[0]) / h));
    const u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1;
    const h10 = (u3 - 2 * u2 + u) * h;
    const h01 = -2 * u3 + 3 * u2;
    const h11 = (u3 - u2) * h;
    const t0 = tans[i];
    const t1 = tans[i + 1];
    const base = banda * 3;
    for (let k = 0; k < 3; k += 1) {
      const d = base + k;
      out[d] = h00 * p0[1][d] + h10 * t0[d] + h01 * p1[1][d] + h11 * t1[d];
    }
  };

  const TRAMOS = [
    [0.25, 0.52, [-0.08, 0, 0.08]],
    [0.52, 0.80, [0.08, 0, -0.08]],
    [0.80, 0.87, [0, 0, 0]],
    [0.87, 1.25, [-0.06, 0, 0.06]],
  ];
  const mod = (T) => ((T % 1) + 1) % 1;
  const desfase = (T, banda) => {
    const t = mod(T);
    for (let i = 0; i < TRAMOS.length; i += 1) {
      const [a, b, d] = TRAMOS[i];
      const x = t < a ? t + 1 : t;
      if (x >= a && x <= b) {
        const L = b - a;
        return d[banda] * L * Math.sin((Math.PI * (x - a)) / L);
      }
    }
    return 0;
  };

  const skyAt = (T, k = "base", out = new Array(9)) => {
    const table = TABLES[k] || TABLES.base;
    for (let banda = 0; banda < 3; banda += 1) {
      curvaBand(table, mod(T + desfase(T, banda)), banda, out);
    }
    return out;
  };

  const textBg = (c) => [(c[0] + c[3]) / 2, (c[1] + c[4]) / 2, (c[2] + c[5]) / 2];

  const footerColorAt = (T, k = "base", c = null) => {
    const t = mod(T);
    const tol = 0.004;
    if (Math.abs(t - 0.25) < tol) return "#E6EEF5";
    if (Math.abs(t - 0.52) < tol) return "#EBD4CC";
    if (Math.abs(t - 0.80) < tol) return "#101E30";
    if (Math.abs(t - 0.87) < tol) return "#211B38";
    const s = c || skyAt(t, k);
    return hex([
      s[6] * 0.58 + s[3] * 0.42,
      s[7] * 0.58 + s[4] * 0.42,
      s[8] * 0.58 + s[5] * 0.42,
    ]);
  };

  const dockColorAt = (T, k = "base", c = null) => {
    const t = mod(T);
    const tol = 0.004;
    if (Math.abs(t - 0.25) < tol) return "#EEF2F6";
    if (Math.abs(t - 0.52) < tol) return "#EFE1D9";
    if (Math.abs(t - 0.80) < tol) return "#162739";
    if (Math.abs(t - 0.87) < tol) return "#221E38";
    const s = c || skyAt(t, k);
    return hex([
      s[3] * 0.55 + s[6] * 0.45,
      s[4] * 0.55 + s[7] * 0.45,
      s[5] * 0.55 + s[8] * 0.45,
    ]);
  };

  const UP_THR = 0.19;
  const DOWN_THR = 0.35;
  const CROSS = {};
  ["base", "blush"].forEach((k) => {
    let up = 0.055;
    let down = 0.625;
    for (let t = 0; t <= 0.25; t += 0.002) {
      if (lumOf(textBg(skyAt(t, k))) >= UP_THR) {
        up = t;
        break;
      }
    }
    for (let t = 0.52; t <= 0.80; t += 0.002) {
      if (lumOf(textBg(skyAt(t, k))) < DOWN_THR) {
        down = t;
        break;
      }
    }
    CROSS[k] = { up, down };
  });

  const kind = () => (document.body.dataset.chroma === "blush" ? "blush" : "base");
  const crossings = (k = kind()) => CROSS[k] || CROSS.base;
  const attrAt = (T, k = kind()) => {
    const t = mod(T);
    const { up, down } = crossings(k);
    return t >= up && t < 0.4 ? "dia" : t >= 0.4 && t < down ? "atardecer" : "noche";
  };

  const curvaTiempo = (() => {
    const B = (s, a, b) => 3 * a * s * ((1 - s) ** 2) + 3 * b * (s ** 2) * (1 - s) + (s ** 3);
    return (p) => {
      const targetP = Math.min(1, Math.max(0, p));
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 24; i += 1) {
        const m = (lo + hi) / 2;
        if (B(m, 0.37, 0.63) < targetP) lo = m;
        else hi = m;
      }
      return B((lo + hi) / 2, 0, 1);
    };
  })();

  const tAt = (ks, e) => {
    let i = 0;
    while (i < ks.length - 2 && ks[i + 1].offset < e) i += 1;
    const a = ks[i];
    const b = ks[i + 1];
    const h = b.offset - a.offset;
    return h > 0 ? a.T + (b.T - a.T) * Math.min(1, Math.max(0, (e - a.offset) / h)) : b.T;
  };

  /* ==================== 3. Montaje DOM + compositor WAAPI ==================== */
  whenReady(() => {
    const back = document.querySelector(".maca-atmosphere-back");
    if (!back) return;

    const skyCanvas = document.createElement("canvas");
    skyCanvas.className = "r9-espectro-canvas";
    skyCanvas.width = 2;
    skyCanvas.height = 256;
    skyCanvas.setAttribute("aria-hidden", "true");
    let skyCtx;

    const nocheVeil = document.createElement("div");
    nocheVeil.className = "r9-noche-veil";
    nocheVeil.setAttribute("aria-hidden", "true");

    const madVeil = document.createElement("div");
    madVeil.className = "r9-madrugada-veil";
    madVeil.setAttribute("aria-hidden", "true");

    const astroWrap = document.createElement("div");
    astroWrap.className = "cielo-sky";
    astroWrap.setAttribute("aria-hidden", "true");
    astroWrap.innerHTML = `<div class="cielo-astro">
      <i class="cielo-ch"><i class="cielo-glow cielo-glow-dia"></i><i class="cielo-core cielo-core-dia"></i></i>
      <i class="cielo-ch"><i class="cielo-glow cielo-glow-tarde"></i><i class="cielo-core cielo-core-tarde"></i></i>
      <i class="cielo-ch"><i class="cielo-glow cielo-glow-alba"></i></i>
      <i class="cielo-ch"><i class="cielo-mglow"></i><i class="cielo-halo"></i></i>
      <i class="cielo-ch"><i class="cielo-mcore"></i></i></div>`;

    back.prepend(skyCanvas, nocheVeil, madVeil, astroWrap);

    const astro = astroWrap.firstElementChild;
    const chs = [...astro.children];

    const faseLayer = document.createElement("div");
    faseLayer.className = "motivo-fase";
    faseLayer.setAttribute("aria-hidden", "true");
    faseLayer.innerHTML = `<div class="motivo-fm motivo-madrugada">
      <i class="motivo-dawn"></i>
      <svg class="motivo-ridges" viewBox="0 0 1440 260" preserveAspectRatio="none">
        <path class="motivo-r1" d="M0 150 L120 96 L230 132 L360 60 L470 118 L600 84 L720 140 L840 70 L980 126 L1100 88 L1230 136 L1340 92 L1440 120 V260 H0 Z"/>
        <path class="motivo-r2" d="M0 196 L150 140 L290 178 L430 120 L560 170 L700 132 L850 182 L990 128 L1130 176 L1270 138 L1440 170 V260 H0 Z"/>
        <path class="motivo-r3" d="M0 236 L180 196 L340 226 L520 184 L700 224 L880 190 L1060 228 L1240 196 L1440 222 V260 H0 Z"/>
      </svg>
    </div>`;
    back.append(faseLayer);
    const madLayer = faseLayer.querySelector(".motivo-madrugada");

    const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
    const sm = (x) => {
      const c = Math.min(1, Math.max(0, x));
      return c * c * (3 - 2 * c);
    };
    // K-13 (tanda 2): la viñeta de Atardecer entra y sale a lo largo de todo el tramo, y hacia Noche se cruza con su velo
    // en el mismo tramo (.52-.80): un fundido cruzado, sin hueco entre las dos.
    const tarde = (t) => (t >= 0.25 && t <= 0.52 ? sm(ramp(t, 0.25, 0.52)) : t > 0.52 && t < 0.8 ? 1 - sm(ramp(t, 0.52, 0.8)) : 0);
    const nocheFn = (t) => (t >= 0.52 ? sm(ramp(t, 0.52, 0.8)) : t < 0.25 ? 1 - sm(ramp(t, 0.04, 0.16)) : 0);

    let shades = [];
    {
      const mk = (cls, ref) => {
        const el = document.createElement("div");
        el.className = `cielo-sombra ${cls}`;
        el.setAttribute("aria-hidden", "true");
        ref.after(el);
        return el;
      };
      const vig = document.querySelector(".atmo-dusk-vignette");
      const edge = document.querySelector(".atmo-edge-shade");
      if (vig && edge) {
        const vn = mk("cielo-vn", vig);
        const vt = mk("cielo-vt", vig);
        const en = mk("cielo-en", edge);
        const et = mk("cielo-et", edge);
        shades = [
          [vt, tarde],
          [vn, (t) => 0.36 * nocheFn(t)],
          [et, tarde],
          [en, (t) => 0.40 * nocheFn(t)],
        ];
      }
    }

    const STOP = { dia: 0.25, atardecer: 0.52, noche: 0.80, madrugada: 0.87 };
    const DAY = [0.25, 0.52];
    const RISE = [[0, -0.24, 1.15], [0.18, -0.13, 0.66]];
    const PATH_B = [
      ...RISE.map(([t, x, y]) => [(t * 0.25) / 0.35, x, y]),
      [0.25, -0.10, 0.28],
      [0.52, 0.50, -0.08],
      [0.80, 1.10, 0.28],
      [0.87, 0.95, 0.02, 1],
      [1.00, 1.32, 0.60],
    ];
    const EXIT = [1.32, -0.06];

    const px = (P) => {
      const W = window.innerWidth;
      const m = Math.min(W, window.innerHeight);
      const TOP = W < 680 ? 96 : 150;
      return P.map(([t, x, y, top]) => [t, x * W, y * m + (top ? TOP : 0)]);
    };

    const curve = (P, t) => {
      let i = 0;
      while (i < P.length - 2 && t > P[i + 1][0]) i += 1;
      const tan = (k) => {
        const a = P[Math.max(0, k - 1)];
        const b = P[Math.min(P.length - 1, k + 1)];
        return [(b[1] - a[1]) / (b[0] - a[0]), (b[2] - a[2]) / (b[0] - a[0])];
      };
      const p0 = P[i];
      const p1 = P[i + 1];
      const h = p1[0] - p0[0];
      const u = Math.min(1, Math.max(0, (t - p0[0]) / h));
      const m0 = tan(i);
      const m1 = tan(i + 1);
      const h00 = 2 * (u ** 3) - 3 * (u ** 2) + 1;
      const h10 = (u ** 3) - 2 * (u ** 2) + u;
      const h01 = -2 * (u ** 3) + 3 * (u ** 2);
      const h11 = (u ** 3) - (u ** 2);
      return [
        h00 * p0[1] + h10 * h * m0[0] + h01 * p1[1] + h11 * h * m1[0],
        h00 * p0[2] + h10 * h * m0[1] + h01 * p1[2] + h11 * h * m1[1],
      ];
    };

    let skipExit = false;
    let madActiveForTrip = root.dataset.fase === "madrugada";
    let currentMadMix = root.dataset.fase === "madrugada" ? 1 : 0;
    let cosmosLayerRef = null;
    const themeMetaEl = document.querySelector('meta[name="theme-color"]');
    const footerEl = document.querySelector(".site-footer");
    const dockEl = document.querySelector(".mobile-view-dock");
    let lastSkyKey = "";
    let lastSkyHex = ["#DCE6EF", "#F2EEE7", "#F8EBDD"];
    // Quien copia el cielo (la cortina) lo recibe en el mismo cuadro en que se pinta, sin ir un cuadro atrás.
    const skyListeners = new Set();
    const tripSkyBuf = new Float64Array(9);

    const getCosmosLayer = () => {
      if (cosmosLayerRef && cosmosLayerRef.isConnected) return cosmosLayerRef;
      cosmosLayerRef = document.querySelector(".r9-cosmos-layer");
      return cosmosLayerRef;
    };

    let crossingTimer = 0;
    const pulseCrossing = (ms = 560) => {
      if (isReduced()) return;
      window.clearTimeout(crossingTimer);
      root.dataset.skyCrossing = "1";
      crossingTimer = window.setTimeout(() => {
        delete root.dataset.skyCrossing;
      }, ms);
    };

    const astroAt = (T, cachedPathPx = null) => {
      const t = mod(T);
      const a = ramp(t, 0, 0.09) * ramp(t, 1, 0.94);
      const dawn = ramp(t, 0.23, 0.09);
      const dusk = ramp(t, 0.3, 0.46);
      const skip = skipExit && t >= 0.8;
      const moon = ramp(t, 0.6, 0.76);
      const moonOut = moon * (1 - (skip ? ramp(t, 0.8, 0.95) : ramp(t, 0.87, 0.97)));
      const pathPts = cachedPathPx || px(PATH_B);
      let pos = curve(pathPts, t);
      if (skip) {
        const P = pathPts[4];
        const W = window.innerWidth;
        const m = Math.min(W, window.innerHeight);
        const u = ramp(t, 0.8, 1) ** 2;
        pos = [P[1] + (EXIT[0] * W - P[1]) * u, P[2] + (EXIT[1] * m - P[2]) * u];
      }
      const center = ramp(t, 0.72, 0.79) * ramp(t, 1, 0.93) * (skip ? 1 - ramp(t, 0.8, 0.9) : 1);
      return {
        transform: `translate3d(${pos[0].toFixed(1)}px, ${pos[1].toFixed(1)}px, 0)`,
        o: [a * (1 - dawn) * (1 - dusk) * (1 - moonOut), a * dusk * (1 - moonOut), a * dawn, a * moonOut, center],
      };
    };

    const starsOpAt = (T) => {
      const t = mod(T);
      if (t >= 0.66 && t <= 0.89) return sm(ramp(t, 0.66, 0.79));
      if (t > 0.89 || t <= 0.14) {
        const d = t > 0.89 ? t - 0.89 : t + 0.11;
        return 1 - sm(ramp(d, 0, 0.19));
      }
      return 0;
    };

    const madMixAt = (T, allowMad) => {
      if (!allowMad || skipExit) return 0;
      const t = mod(T);
      if (t >= 0.80 && t <= 0.87) return sm(ramp(t, 0.80, 0.87));
      if (t > 0.87 || t <= 0.12) {
        const d = t > 0.87 ? t - 0.87 : t + 0.13;
        return 1 - sm(ramp(d, 0, 0.14));
      }
      return 0;
    };

    const nocheVeilOpAt = (T, mm) => {
      const t = mod(T);
      if (t >= 0.68 && t <= 0.98) return sm(ramp(t, 0.70, 0.80)) * (1 - mm);
      return 0;
    };

    const paintSky = (c, moving = false) => {
      const c1 = hex([c[0], c[1], c[2]]);
      const c2 = hex([c[3], c[4], c[5]]);
      const c3 = hex([c[6], c[7], c[8]]);
      const key = c1 + c2 + c3;
      const changed = key !== lastSkyKey;
      const startCanvas = moving && skyCtx === undefined;
      if (!changed && !startCanvas) return c1;
      lastSkyHex = [c1, c2, c3];
      lastSkyKey = key;
      if (changed) skyListeners.forEach((fn) => fn(lastSkyHex));
      if (startCanvas) skyCtx = skyCanvas.getContext("2d");
      if (!skyCtx) {
        // El cielo en reposo usa las mismas paradas y evita el primer dibujo del lienzo durante la carga.
        skyCanvas.style.backgroundImage = `linear-gradient(${c1}, ${c2} 55%, ${c3})`;
        return c1;
      }
      const grad = skyCtx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.55, c2);
      grad.addColorStop(1, c3);
      skyCtx.fillStyle = grad;
      skyCtx.fillRect(0, 0, 2, 256);
      return c1;
    };

    const updateThemeMeta = (hexTop) => {
      if (themeMetaEl && hexTop && themeMetaEl.content !== hexTop) themeMetaEl.content = hexTop;
    };

    let lastStarsVisible = false;
    const notifyStarsOpacity = (st) => {
      window.MacaInteracciones?.onSkyStarsOpacity?.(st);
    };

    const applyStaticLayersAt = (T, madFlag = madActiveForTrip, moving = false) => {
      const k = kind();
      const c = skyAt(T, k);
      const topHex = paintSky(c, moving);
      updateThemeMeta(topHex);

      const t = mod(T);
      const mm = madMixAt(T, madFlag);
      currentMadMix = mm;

      const nv = nocheVeilOpAt(T, mm);
      nocheVeil.style.opacity = nv.toFixed(3);
      madVeil.style.opacity = mm.toFixed(3);
      if (madLayer) madLayer.style.opacity = mm.toFixed(3);

      const cl = getCosmosLayer();
      const st = starsOpAt(T);
      lastStarsVisible = st > 0.01;
      if (cl) {
        cl.style.opacity = st.toFixed(3);
        notifyStarsOpacity(st);
      }

      if (footerEl) footerEl.style.backgroundColor = "";
      if (dockEl) dockEl.style.backgroundColor = "";

      if (shades.length) {
        const showShades = ["", "blush"].includes(document.body.dataset.chroma || "");
        for (let i = 0; i < shades.length; i += 1) {
          const [el, fn] = shades[i];
          el.style.opacity = showShades ? fn(t).toFixed(3) : "0";
        }
      }
    };

    let cur = STOP[light()] ?? STOP.dia;
    if (light() === "noche" && faseWant === "madrugada") cur = STOP.madrugada;
    let target = light();
    let shown = light();
    let astroAnims = [];
    let layerAnims = [];
    let tripRaf = 0;
    let tripStartMs = 0;
    let tripDuration = 0;
    let tripToT = cur;
    let tripKs = null;
    let tripKind = "base";
    let prevStepT = cur;
    let crossedMadThreshold = false;
    const tripListeners = [];

    const SYNC_MS = 520;
    const stopOf = (name) => (name === "noche" ? (faseWant === "madrugada" ? STOP.madrugada : STOP.noche) : (STOP[name] ?? STOP.dia));

    const setAttr = (name, ms = SYNC_MS, allowPulse = true) => {
      shown = name;
      if (name !== "noche" && root.dataset.fase === "madrugada" && !faseWant) {
        delete root.dataset.fase;
      }
      if (light() === name) return;
      if (allowPulse) pulseCrossing(SYNC_MS + 100);
      aplicar?.(name, ms);
    };

    const halt = () => {
      astroAnims.forEach((a) => a.cancel());
      astroAnims = [];
      layerAnims.forEach((a) => a.cancel());
      layerAnims = [];
      if (tripRaf) {
        window.cancelAnimationFrame(tripRaf);
        tripRaf = 0;
      }
      tripKs = null;
    };

    const settle = (T, allowPulse = false) => {
      cur = mod(T);
      const allowMad = light() === "noche" ? faseWant === "madrugada" : (faseWant === "madrugada" && shown === "noche");
      const atMadStop = faseWant === "madrugada" && Math.abs(cur - STOP.madrugada) < 1e-3;
      madActiveForTrip = atMadStop || allowMad;
      const s = astroAt(cur);
      astro.style.transform = s.transform;
      chs.forEach((c, i) => { c.style.opacity = s.o[i].toFixed(3); });
      setAttr(attrAt(cur), SYNC_MS, allowPulse);
      if (light() === "noche" && faseWant === "madrugada") root.dataset.fase = "madrugada";
      else delete root.dataset.fase;
      applyStaticLayersAt(cur, root.dataset.fase === "madrugada");
    };

    const nowT = () => {
      if (!tripRaf || !tripDuration || !tripKs) return cur;
      const p = Math.min(1, Math.max(0, (performance.now() - tripStartMs) / tripDuration));
      return tAt(tripKs, curvaTiempo(p));
    };

    const buildKs = (a, b) => {
      const k = kind();
      const n = Math.max(18, Math.ceil(Math.abs(b - a) * (lite ? 28 : 56)));
      const dir = Math.sign(b - a) || 1;
      const ts = [];
      for (let i = 0; i <= n; i += 1) ts.push(a + ((b - a) * i) / n);
      for (let m = Math.ceil(Math.min(a, b) + 1e-9); m < Math.max(a, b) - 1e-9; m += 1) {
        ts.push(m - 1e-6 * dir, m + 1e-6 * dir);
      }
      ts.sort((x, y) => (x - y) * dir);

      const pathPx = px(PATH_B);
      const ks = ts.map((T) => ({
        T,
        offset: 0,
        sky: skyAt(T, k, new Float64Array(9)),
        ...astroAt(T, pathPx)
      }));
      const span = Math.abs(b - a) || 1;
      const dE = ks.map((kf, i) => {
        if (!i) return 0;
        const c = kf.sky;
        const prev = ks[i - 1].sky;
        let s = 0;
        for (let j = 0; j < 9; j += 3) {
          s += Math.hypot(2 * (c[j] - prev[j]), c[j + 1] - prev[j + 1], c[j + 2] - prev[j + 2]);
        }
        return s;
      });
      const tot = dE.reduce((x, y) => x + y, 0) || 1;
      let acc = 0;
      ks.forEach((kf, i) => {
        if (i) acc += (0.35 * Math.abs(kf.T - ks[i - 1].T)) / span + (0.65 * dE[i]) / tot;
        kf.offset = Math.min(1, acc);
      });
      ks[0].offset = 0;
      ks[ks.length - 1].offset = 1;
      return ks;
    };

    const checkCrossings = (prevT, curT) => {
      const dir = curT >= prevT ? 1 : -1;
      const lo = Math.min(prevT, curT);
      const hi = Math.max(prevT, curT);
      const { up, down } = crossings();
      const edges = [up, 0.4, down];
      const hits = [];
      for (let m = Math.floor(lo); m <= Math.ceil(hi); m += 1) {
        for (let idx = 0; idx < edges.length; idx += 1) {
          const edgeT = m + edges[idx];
          if ((dir > 0 && edgeT > prevT && edgeT <= curT) || (dir < 0 && edgeT < prevT && edgeT >= curT)) {
            hits.push(edgeT);
          }
        }
      }
      if (hits.length) {
        hits.sort((a, b) => (a - b) * dir);
        hits.forEach((edgeT) => setAttr(attrAt(edgeT + 1e-4 * dir), SYNC_MS, true));
      }
      if (!crossedMadThreshold && faseWant === "madrugada") {
        for (let m = Math.floor(lo); m <= Math.ceil(hi); m += 1) {
          const thr = m + 0.79;
          if ((dir > 0 && thr > prevT && thr <= curT) || (dir < 0 && thr < prevT && thr >= curT)) {
            crossedMadThreshold = true;
            pulseCrossing(SYNC_MS + 100);
            root.dataset.fase = "madrugada";
          }
        }
      }
    };

    const stepTrip = (nowMs) => {
      tripRaf = 0;
      if (!tripKs) return;
      const p = Math.min(1, Math.max(0, (nowMs - tripStartMs) / tripDuration));
      const e = curvaTiempo(p);
      const curT = tAt(tripKs, e);

      updateThemeMeta(paintSky(skyAt(curT, tripKind, tripSkyBuf), true));
      currentMadMix = madMixAt(curT, madActiveForTrip);

      const starsNow = starsOpAt(curT);
      const starsVis = starsNow > 0.01;
      if (starsVis || lastStarsVisible) {
        lastStarsVisible = starsVis;
        notifyStarsOpacity(starsNow);
      }

      checkCrossings(prevStepT, curT);
      prevStepT = curT;
      cur = mod(curT);

      if (p < 1) {
        tripRaf = window.requestAnimationFrame(stepTrip);
      } else {
        halt();
        settle(tripToT, true);
        if (faseWant === "madrugada" && Math.abs(mod(tripToT) - STOP.madrugada) < 1e-3) {
          window.MacaCielo.alLlegar?.(3, 500);
        }
      }
    };

    const run = (a, b, duration) => {
      const ks = buildKs(a, b);
      tripKs = ks;
      tripToT = b;
      tripKind = kind();
      prevStepT = a;
      tripDuration = duration;
      tripStartMs = performance.now();

      const opt = { duration, easing: "cubic-bezier(.37,0,.63,1)", fill: "both" };
      astroAnims = [
        astro.animate(ks.map((kf) => ({ offset: kf.offset, transform: kf.transform })), opt),
        ...chs.map((c, i) => c.animate(ks.map((kf) => ({ offset: kf.offset, opacity: kf.o[i] })), opt)),
      ];

      const cl = getCosmosLayer();
      const showShades = ["", "blush"].includes(document.body.dataset.chroma || "");
      const nvFrames = [];
      const mvFrames = [];
      const stFrames = [];
      const ftFrames = [];
      const dkFrames = [];
      const shFrames = shades.map(() => []);

      for (let i = 0; i < ks.length; i += 1) {
        const kf = ks[i];
        const t = mod(kf.T);
        const mm = madMixAt(kf.T, madActiveForTrip);
        nvFrames.push({ offset: kf.offset, opacity: nocheVeilOpAt(kf.T, mm) });
        mvFrames.push({ offset: kf.offset, opacity: mm });
        stFrames.push({ offset: kf.offset, opacity: starsOpAt(kf.T) });
        if (footerEl) ftFrames.push({ offset: kf.offset, backgroundColor: footerColorAt(kf.T, tripKind, kf.sky) });
        if (dockEl) dkFrames.push({ offset: kf.offset, backgroundColor: dockColorAt(kf.T, tripKind, kf.sky) });
        if (showShades) {
          for (let j = 0; j < shades.length; j += 1) {
            shFrames[j].push({ offset: kf.offset, opacity: shades[j][1](t) });
          }
        }
      }

      layerAnims = [
        nocheVeil.animate(nvFrames, opt),
        madVeil.animate(mvFrames, opt),
      ];
      if (madLayer) layerAnims.push(madLayer.animate(mvFrames, opt));
      if (cl) layerAnims.push(cl.animate(stFrames, opt));
      if (footerEl && ftFrames.length) layerAnims.push(footerEl.animate(ftFrames, opt));
      if (dockEl && dkFrames.length) layerAnims.push(dockEl.animate(dkFrames, opt));
      if (showShades) {
        shades.forEach(([el], j) => layerAnims.push(el.animate(shFrames[j], opt)));
      } else {
        shades.forEach(([el]) => { el.style.opacity = "0"; });
      }

      updateThemeMeta(paintSky(skyAt(a, tripKind, tripSkyBuf), true));
      currentMadMix = madMixAt(a, madActiveForTrip);
      lastStarsVisible = starsOpAt(a) > 0.01;
      tripRaf = window.requestAnimationFrame(stepTrip);
    };

    const plan = (a, s) => {
      if (s < a && a <= DAY[1] + 1e-4 && s >= DAY[0] - 1e-4) return s;
      // Ignacio (8 dic): de Madrugada a Atardecer el cielo no regresa; da la vuelta por la derecha.
      if (Math.abs(s - STOP.atardecer) < 1e-4 && a >= STOP.madrugada - 0.01) return s + 1;
      if (s < a && s >= STOP.atardecer - 1e-4 && a < 0.97) return s;
      return s > a ? s : s + 1;
    };

    const go = (name) => {
      const s = stopOf(name);
      const a = nowT();
      const prevWasMad = root.dataset.fase === "madrugada" || currentMadMix > 0.05;
      halt();
      cur = mod(a);
      crossedMadThreshold = false;

      if (faseWant === "madrugada" && name === "noche" && cur >= 0.78) {
        pulseCrossing(SYNC_MS + 100);
        root.dataset.fase = "madrugada";
        crossedMadThreshold = true;
      } else if (name === "noche" && !faseWant && prevWasMad) {
        pulseCrossing(SYNC_MS + 100);
        delete root.dataset.fase;
      } else if (name === "noche" && !faseWant) {
        delete root.dataset.fase;
      }

      const wasSkip = skipExit && cur > STOP.noche + 1e-4;
      skipExit = wasSkip || (!faseWant && !prevWasMad && Math.abs(cur - STOP.noche) < 1e-3 && s < cur);
      madActiveForTrip = !skipExit && (faseWant === "madrugada" || prevWasMad);

      if (Math.abs(cur - s) < 1e-4) {
        settle(s, false);
        tripListeners.forEach((fn) => fn({ hacia: name, fase: faseWant, duration: 0 }));
        return;
      }
      if (isReduced() || document.hidden) {
        settle(s, false);
        tripListeners.forEach((fn) => fn({ hacia: name, fase: faseWant, duration: 0 }));
        return;
      }

      const b = plan(cur, s);
      // K-25 C y K-30 G (tanda 2): el orbe del arco viaja con el cielo; los viajes duran de 1.5 a 1.9 s.
      const duration = Math.min(1900, Math.max(1500, Math.abs(b - cur) * 5000));
      run(cur, b, duration);
      tripListeners.forEach((fn) => fn({ hacia: name, fase: faseWant, duration }));
    };

    if (rt) {
      rt.on("body:attr", ({ changed }) => {
        if ((changed.has("data-active-view") || changed.has("data-chroma")) && !tripRaf) {
          applyStaticLayersAt(cur, root.dataset.fase === "madrugada");
        }
      });
    } else {
      new MutationObserver(() => {
        if (!tripRaf) applyStaticLayersAt(cur, root.dataset.fase === "madrugada");
      }).observe(document.body, { attributes: true, attributeFilter: ["data-active-view", "data-chroma"] });
    }

    let resizeRaf = 0;
    window.addEventListener("resize", () => {
      window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        if (!tripRaf) {
          settle(cur, false);
          return;
        }
        const t = nowT();
        const elapsed = performance.now() - tripStartMs;
        const rest = Math.max(220, tripDuration - elapsed);
        const dest = tripToT;
        halt();
        run(t, dest, rest);
      });
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden || !tripRaf) return;
      const b = tripToT;
      halt();
      settle(b, false);
    });

    settle(cur, false);

    const viajar = ({ hacia, fase }, apply) => {
      aplicar = apply;
      faseWant = fase || "";
      target = hacia;
      go(hacia);
      if ((isReduced() || document.hidden) && light() !== hacia) aplicar?.(hacia, 0);
    };

    const iniciar = ({ luz, fase }) => {
      halt();
      faseWant = fase || "";
      target = luz || light();
      shown = target;
      skipExit = false;
      settle(stopOf(target), false);
    };

    const scrubTo = (T, opts = {}) => {
      halt();
      const targetT = mod(T);
      cur = targetT;
      skipExit = Boolean(opts.skipExit);
      const madFlag = opts.madrugada !== undefined ? Boolean(opts.madrugada) : (opts.fase === "madrugada" || targetT >= 0.80);
      madActiveForTrip = madFlag;
      const s = astroAt(targetT);
      astro.style.transform = s.transform;
      chs.forEach((c, i) => { c.style.opacity = s.o[i].toFixed(3); });

      const attr = attrAt(targetT);
      document.body.dataset.atmosphere = attr;
      shown = attr;
      target = attr;
      if (attr === "noche" && (opts.fase === "madrugada" || (madFlag && targetT >= 0.835))) {
        root.dataset.fase = "madrugada";
        faseWant = "madrugada";
      } else {
        delete root.dataset.fase;
        faseWant = "";
      }
      applyStaticLayersAt(targetT, madFlag, true);
      const skyHexRaw = skyAt(targetT, kind());
      return {
        T: targetT,
        attr,
        fase: root.dataset.fase || "",
        madMix: currentMadMix,
        skyHex: [0, 3, 6].map((idx) => hex(skyHexRaw.slice(idx, idx + 3))),
      };
    };

    const syncLayers = () => {
      cosmosLayerRef = null;
      if (!tripRaf) applyStaticLayersAt(cur, root.dataset.fase === "madrugada");
    };

    window.MacaCielo = {
      iniciar,
      viajar,
      skyT: () => nowT(),
      currentSkyHex: () => lastSkyHex.slice(),
      madrugadaMix: () => currentMadMix,
      syncLayers,
      ligero: lite,
      alLlegar: null,
      onTrip(fn) {
        if (typeof fn === "function") tripListeners.push(fn);
      },
      onSky(fn) {
        if (typeof fn !== "function") return () => {};
        skyListeners.add(fn);
        return () => skyListeners.delete(fn);
      },
      __debug: {
        stopOf,
        skyAt,
        attrAt,
        crossings,
        hex,
        lumOf,
        textBg,
        lab,
        scrubTo,
        get anims() { return astroAnims.length + (tripRaf ? 1 : 0); },
        get timers() { return 0; },
        get shown() { return shown; },
        get target() { return target; },
      },
    };
    rt?.emit("cielo:ready", window.MacaCielo);
  });
})();
