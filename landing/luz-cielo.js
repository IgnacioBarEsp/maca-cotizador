(() => {
  "use strict";
  const root=document.documentElement, params=new URLSearchParams(location.search);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lite=params.has("ligero") ? params.get("ligero") !== "0" : (navigator.hardwareConcurrency<=4 || (navigator.deviceMemory||8)<=4 || !!navigator.connection?.saveData);
  if(lite) root.dataset.ligero="1";
  let faseWant = root.dataset.fase === "madrugada" ? "madrugada" : "", aplicar = null;
  const light=()=>document.body.dataset.atmosphere||"dia";
  const whenReady=(fn)=>{const go=()=>document.querySelector(".maca-atmosphere-back")?fn():setTimeout(go,120);go();};
  whenReady(()=>{ const back=document.querySelector(".maca-atmosphere-back");
    // ---------- ronda 5 (?r5=a|b): un solo astro que da la vuelta; el sol siempre sale por la izquierda ----------
    // a: Día a la izquierda, Atardecer a la derecha a punto de esconderse; el sol se pone y la luna sube hasta el centro.
    // b: Día a la izquierda, Atardecer al centro; el sol se vuelve luna y se queda arriba a la derecha.
    // En las dos, de Noche a Día la luna se va por la derecha y el sol sale por la izquierda: da la vuelta, no regresa.

      const sky = document.createElement("div");
      sky.className = "cielo-sky";
      sky.setAttribute("aria-hidden", "true");
      sky.innerHTML = `<div class="cielo-astro">
          <i class="cielo-ch"><i class="cielo-glow cielo-glow-dia"></i><i class="cielo-core cielo-core-dia"></i></i>
          <i class="cielo-ch"><i class="cielo-glow cielo-glow-tarde"></i><i class="cielo-core cielo-core-tarde"></i></i>
          <i class="cielo-ch"><i class="cielo-glow cielo-glow-alba"></i></i>
          <i class="cielo-ch"><i class="cielo-mglow"></i><i class="cielo-halo"></i></i>
          <i class="cielo-ch"><i class="cielo-mcore"></i></i></div>`;
      back.append(sky);
      const astro = sky.firstElementChild;
      const chs = [...astro.children];
      const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
      // Curva suave que pasa por cada estación [T, x, y] ya en píxeles.
      const curve = (P, t) => {
        let i = 0;
        while (i < P.length - 2 && t > P[i + 1][0]) i++;
        const tan = (k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; return [(b[1] - a[1]) / (b[0] - a[0]), (b[2] - a[2]) / (b[0] - a[0])]; };
        const p0 = P[i], p1 = P[i + 1], h = p1[0] - p0[0], u = Math.min(1, Math.max(0, (t - p0[0]) / h));
        const m0 = tan(i), m1 = tan(i + 1);
        const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
        return [h00 * p0[1] + h10 * h * m0[0] + h01 * p1[1] + h11 * h * m1[0], h00 * p0[2] + h10 * h * m0[1] + h01 * p1[2] + h11 * h * m1[1]];
      };
      // Estaciones: [T, x en anchos de pantalla, y en el lado corto, y extra en px]. La luna se detiene justo debajo
      // del encabezado (TOP), para no quedar detrás del logo, la píldora ni los botones.
      const px = (P) => {
        const W = innerWidth, m = Math.min(W, innerHeight), TOP = W < 680 ? 96 : 150;
        return P.map(([t, x, y, top]) => [t, x * W, y * m + (top ? TOP : 0)]);
      };
      // El sol sale desde abajo a la izquierda y sube hasta su lugar de Día, con luz de amanecer.
      const RISE = [[0, -0.24, 1.15], [0.18, -0.13, 0.66]];
      const SUN_A = [...RISE, [0.35, -0.10, 0.28], [0.62, 0.46, -0.12], [0.86, 0.93, 0.34], [1, 1.32, 1.05]];
      const MOON_A = [[0, -0.30, 0.42], [0.5, 0.5, 0, 1], [0.64, 0.68, 0.03, 1], [1, 1.30, 0.5]];
      const PATH_B = [...RISE.map(([t, x, y]) => [t * 0.25 / 0.35, x, y]), [0.25, -0.10, 0.28], [0.52, 0.5, -0.08], [0.8, 0.86, 0, 1], [0.87, 0.95, 0.02, 1], [1, 1.32, 0.6]];
      // Canales: [luz de día, luz de tarde, amanecer, resplandor de la luna, centro de la luna].
      // El centro de la luna solo se enciende cerca de su lugar: en el viaje pasa solo el resplandor, sin tapar textos.
      const V = {
        L: 1, speed: 6000, day: [0.25, 0.52],
        stop: { dia: 0.25, atardecer: 0.52, noche: 0.8, madrugada: 0.87 },
        at(T) {
          const a = ramp(T, 0, 0.09) * ramp(T, 1, 0.94), dawn = ramp(T, 0.23, 0.09), dusk = ramp(T, 0.3, 0.46), moon = ramp(T, 0.6, 0.76);
          return [curve(px(PATH_B), T), [a * (1 - dawn) * (1 - dusk) * (1 - moon), a * dusk * (1 - moon), a * dawn, a * moon, ramp(T, 0.72, 0.79) * ramp(T, 1, 0.93)]];
        },
      };
      const mod = (T) => ((T % V.L) + V.L) % V.L;
      const state = (T) => {
        const [[x, y], o] = V.at(mod(T));
        return { transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, o };
      };
      const stopOf = (name) => name === "noche" ? (faseWant === "madrugada" ? V.stop.madrugada : V.stop.noche) : (V.stop[name] ?? V.stop.dia);
      // ---------- ronda 6 (?r6=a|b): el cielo pasa por todo el espectro al cambiar de luz ----------
      // Un cielo de tres colores (arriba, en medio, abajo) viaja con el astro por las horas del día: alba, amanecer,
      // día, hora dorada, atardecer, crepúsculo, hora azul, noche y madrugada, como el cielo de Sky (Matthew Blode).
      // La luz de la página (texto y adornos) cambia cuando el cielo cruza cada límite, no al tocar el botón.
      // a: en reposo, los fondos de siempre; el espectro se ve solo en el viaje. b: en reposo, un degradado suave.
      const R6 = true;
      let cielo = null;
      cielo = document.createElement("div");
        cielo.className = "cielo-cielo";
        cielo.setAttribute("aria-hidden", "true");
        back.prepend(cielo);
      const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
      const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
      const rgbLab = ([r, g, b]) => {
        const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
        const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
        const q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
        return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q];
      };
      const lab = (h) => rgbLab(hexRgb(h).map(lin));
      const labLin = ([L, a, b]) => {
        const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, q = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
        return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q].map((c) => Math.min(1, Math.max(0, c)));
      };
      const hex = (L) => "#" + labLin(L).map((c) => Math.round(gam(c) * 255).toString(16).padStart(2, "0")).join("");
      const lumOf = (L) => { const [r, g, b] = labLin(L); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      // El navegador puede dar el fondo en rgb() o en oklab() (Atardecer se mezcla con color-mix).
      const parse = (str) => {
        const n = (String(str).match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
        if (str.startsWith("oklab")) return n.slice(0, 3);
        if (str.startsWith("rgb") && (n.length < 4 || n[3] > 0)) return rgbLab(n.slice(0, 3).map((c) => lin(c / 255)));
        return null;
      };
      // Colores de paso [arriba, en medio, abajo]: los de un cielo real a esa hora, en la paleta de la casa.
      const PASO = {
        pre: ["#171D33", "#20223C", "#352C49"],
        alba: ["#1F2A44", "#3A3A5C", "#7A5A6E"],
        amanecer: ["#9FB0CC", "#E8C9C4", "#F4C69A"],
        dorada: ["#F3E6D6", "#F4DFC4", "#F1CFA0"],
        crepusculo: ["#8E7E9A", "#C9A3A6", "#D99A82"],
        azul: ["#2A3552", "#4A4F72", "#8A6F86"],
      };
      // En reposo: a, el fondo de cada página tal cual; b, un degradado suave con ese mismo color en medio.
      const DEGRADADO = {
        base: { dia: ["#DCE6EF", "#F2EEE7", "#F8EBDD"], atardecer: ["#E7D3D7", "#F1DDD4", "#F3C9A9"], noche: ["#111C29", "#182735", "#26394B"], madrugada: ["#19162E", "#221E38", "#3B2F4F"] },
        blush: { dia: ["#E3E4EC", "#F7F0EA", "#F8E9DC"], atardecer: ["#E7D3D7", "#F2E2DD", "#F3C9A9"], noche: ["#161B26", "#1E2432", "#2B3243"], madrugada: ["#161B26", "#1E2432", "#33304A"] },
      };
      const kind = () => (document.body.dataset.chroma === "blush" ? "blush" : "base");
      // Solo en las páginas de fondo claro de la casa; Cómo pedir y Redes ya tienen su propio cielo.
      const applies = () => ["home", "resenas", "nosotras"].includes(document.body.dataset.activeView || "home");
      const travel6 = () => R6 && !reduced && applies();
      const STN = {};
      const stations = (k) => STN[k] || (STN[k] = [[0, PASO.pre], [0.08, PASO.alba], [0.14, PASO.amanecer],
        [0.25, DEGRADADO[k].dia], [0.40, PASO.dorada],
        [0.52, DEGRADADO[k].atardecer], [0.62, PASO.crepusculo], [0.70, PASO.azul],
        [0.80, DEGRADADO[k].noche],
        [0.87, DEGRADADO[k].madrugada], [1, PASO.pre]]
        .map(([t, cs]) => [t, cs.flatMap(lab)]));
      // Curva suave por las estaciones, en Oklab: el color recorre el espectro sin pasar por grises.
      const skyAt = (T, k = kind()) => {
        const P = stations(k), t = mod(T);
        let i = 0;
        while (i < P.length - 2 && t > P[i + 1][0]) i++;
        const p0 = P[i], p1 = P[i + 1], h = p1[0] - p0[0], u = Math.min(1, Math.max(0, (t - p0[0]) / h));
        const tan = (j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)]; return a[1].map((v, d) => (b[1][d] - v) / (b[0] - a[0])); };
        const m0 = tan(i), m1 = tan(i + 1);
        const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
        return p0[1].map((v, d) => h00 * v + h10 * h * m0[d] + h01 * p1[1][d] + h11 * h * m1[d]);
      };
      // El texto lee sobre la mitad de arriba: se mide el color entre el de arriba y el de en medio.
      const textBg = (c) => c.slice(0, 3).map((v, i) => (v + c[3 + i]) / 2);
      // Luminancia donde el texto oscuro (#2E4A63) y el claro (#F8F3E8) tienen el mismo contraste, cerca de 2.9:1.
      const THR = 0.279;
      const CROSS = {};
      const crossings = (k = kind()) => CROSS[k] || (CROSS[k] = (() => {
        let up = 0.11, down = 0.66;
        for (let t = 0; t <= 0.25; t += 0.001) if (lumOf(textBg(skyAt(t, k))) >= THR) { up = t; break; }
        for (let t = 0.52; t <= 0.8; t += 0.001) if (lumOf(textBg(skyAt(t, k))) < THR) { down = t; break; }
        return { up, down };
      })());
      // Qué luz muestra la página en cada punto del cielo: Día desde que aclara hasta la hora dorada,
      // Atardecer hasta que oscurece y Noche mientras está oscuro.
      const attrAt = (T) => { const t = mod(T), { up, down } = crossings(); return t >= up && t < 0.4 ? "dia" : t >= 0.4 && t < down ? "atardecer" : "noche"; };
      // El momento de cada límite sale de la misma curva de velocidad del astro (se invierte la curva).
      const bez = (x1, y1, x2, y2) => {
        const B = (s, a, b) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
        return (p) => { let lo = 0, hi = 1; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (B(m, y1, y2) < p) lo = m; else hi = m; } return B((lo + hi) / 2, x1, x2); };
      };
      const INV = { "cubic-bezier(.45,0,.25,1)": bez(0.45, 0, 0.25, 1), "cubic-bezier(.37,0,.63,1)": bez(0.37, 0, 0.63, 1), "ease-out": bez(0, 0, 0.58, 1) };
      // Ronda 7: viajes más largos y parejos. La curva es simétrica (sin pico de velocidad a la mitad) y el tiempo se
      // reparte según cuánto cambia el cielo: donde el color cambia mucho (de oscuro a claro), el viaje va más despacio.
      const R7 = true;
      const EASE = "cubic-bezier(.37,0,.63,1)";
      const INK_MS = 300, SOFT_MS = 1600;
      // Ronda 7: las sombras de Atardecer y de Noche (viñeta y bordes) crecen y se van al paso del cielo, no de golpe.
      // Son copias de las de la casa; las de la casa se ocultan con r7.
      const sm = (x) => x * x * (3 - 2 * x);
      const tarde = (t) => (t >= 0.25 && t <= 0.52 ? sm(ramp(t, 0.27, 0.5)) : t > 0.52 && t < 0.8 ? 1 - sm(ramp(t, 0.6, 0.74)) : 0);
      const noche = (t) => (t >= 0.56 ? sm(ramp(t, 0.58, 0.76)) : t < 0.25 ? 1 - sm(ramp(t, 0.04, 0.16)) : 0);
      const shadeOn = () => applies() && ["", "blush"].includes(document.body.dataset.chroma || "");
      let shades = [], shadeAnims = [];
      {
        const mk = (cls, ref) => {
          const el = document.createElement("div");
          el.className = `cielo-sombra ${cls}`;
          el.setAttribute("aria-hidden", "true");
          ref.after(el);
          return el;
        };
        const vig = document.querySelector(".atmo-dusk-vignette"), edge = document.querySelector(".atmo-edge-shade");
        if (vig && edge) {
          // [capa, opacidad en el punto t del cielo]
          const vn = mk("cielo-vn", vig), vt = mk("cielo-vt", vig), en = mk("cielo-en", edge), et = mk("cielo-et", edge);
          shades = [[vt, tarde], [vn, noche], [et, tarde], [en, (t) => 0.9 * noche(t)]];
        }
      }
      // El arco de la portada (detrás de los ramos) sigue al cielo con las mismas ventanas que las sombras, en Oklab:
      // de Día a Atardecer mientras crece la sombra de la tarde y a Noche mientras crece la de la noche. Así no se
      // queda claro u oscuro de más cuando la página ya cambió. Colores medidos en reposo, arriba de la página.
      const arch = R7 ? document.querySelector(".hero-backdrop") : null;
      const ARCH = { dia: lab("#EFE5D8"), atardecer: [0.875524, 0.0229606, 0.0172027], noche: lab("#24384A"), madrugada: lab("#2D2848") };
      let archMad = R7 && faseWant === "madrugada", archAnim = null;
      const mixLab = (a, b, w) => a.map((v, i) => v + (b[i] - v) * w);
      const archAt = (T) => {
        const t = mod(T), n = noche(t);
        const night = !archMad ? ARCH.noche : t >= 0.8 ? mixLab(ARCH.noche, ARCH.madrugada, sm(ramp(t, 0.8, 0.87))) : t < 0.25 ? ARCH.madrugada : ARCH.noche;
        const c = mixLab(mixLab(ARCH.dia, ARCH.atardecer, tarde(t)), night, n);
        return { backgroundColor: hex(c), borderColor: `rgba(${Math.round(46 + 209 * n)}, ${Math.round(74 + 181 * n)}, ${Math.round(99 + 156 * n)}, ${(0.14 + 0.08 * n).toFixed(3)})` };
      };
      const shadeAt = (T) => shades.map(([, f]) => (shadeOn() ? f(mod(T)) : 0));
      const paintShade = (T) => { shadeAnims.forEach((x) => x.cancel()); shadeAnims = []; const o = shadeAt(T); shades.forEach(([el], i) => { el.style.opacity = o[i].toFixed(3); }); };
      let skyAnim = null, fade = null, timers = [], shown = light(), target = light(), startDiff = null, resetT = 0;
      const setAttr = (name, ms) => {
        shown = name;
        // Ronda 7: la madrugada se va cuando el cielo deja la noche, no al tocar el botón.
        if (name !== "noche" && faseWant !== "madrugada") delete root.dataset.fase; // El guiño es del grupo 4; aquí solo se limpia la fase.
        if (light() === name) return;
        aplicar?.(name, ms);
      };
      const paintSky = (c) => {
        cielo.style.setProperty("--cielo-c1", hex(c.slice(0, 3)));
        cielo.style.setProperty("--cielo-c2", hex(c.slice(3, 6)));
        cielo.style.setProperty("--cielo-c3", hex(c.slice(6, 9)));
      };
      // En reposo: a, el cielo se desvanece y queda el fondo de la página; b, se queda el degradado.
      const rest6 = (T, instant) => {
        if (!cielo) return;
        paintSky(skyAt(T));
        const want = true && applies() ? 1 : 0, was = Number(getComputedStyle(cielo).opacity);
        fade?.cancel(); fade = null;
        cielo.style.opacity = String(want);
        if (!instant && Math.abs(was - want) > 0.01) {
          fade = cielo.animate([{ opacity: was }, { opacity: want }], { duration: 450, easing: "ease" });
          fade.onfinish = () => { fade = null; };
        }
      };
      let cur = stopOf(light()), anims = [], from = cur, to = cur, last = light(), ksNow = null, goal = cur;
      const settle = (T) => {
        cur = mod(T);
        const s = state(cur);
        astro.style.transform = s.transform;
        chs.forEach((c, i) => { c.style.opacity = s.o[i].toFixed(3); });
        { if (travel6()) setAttr(attrAt(cur), INK_MS); rest6(cur); }
        {
          paintShade(cur);
          if (light() !== "noche" || faseWant !== "madrugada") delete root.dataset.fase;
          archMad = faseWant === "madrugada" && light() === "noche";
        }
      };
      const halt = () => {
        anims.forEach((x) => x.cancel()); anims = []; ksNow = null;
        skyAnim?.cancel(); skyAnim = null; timers.forEach(clearTimeout); timers = [];
        shadeAnims.forEach((x) => x.cancel()); shadeAnims = [];
        archAnim?.cancel(); archAnim = null;
      };
      // Ronda 7: el punto del cielo sale de la tabla de cuadros (el tiempo no es parejo en T).
      const tAt = (ks, p) => {
        let i = 0;
        while (i < ks.length - 2 && ks[i + 1].offset < p) i++;
        const a = ks[i], b = ks[i + 1], h = b.offset - a.offset;
        return h > 0 ? a.T + (b.T - a.T) * Math.min(1, Math.max(0, (p - a.offset) / h)) : b.T;
      };
      const offAt = (ks, T) => {
        const dir = Math.sign(ks[ks.length - 1].T - ks[0].T) || 1;
        let i = 0;
        while (i < ks.length - 2 && (ks[i + 1].T - T) * dir < 0) i++;
        const a = ks[i], b = ks[i + 1], h = b.T - a.T;
        return h ? a.offset + (b.offset - a.offset) * Math.min(1, Math.max(0, (T - a.T) / h)) : b.offset;
      };
      const now = () => {
        if (!anims.length) return cur;
        const p = anims[0].effect.getComputedTiming().progress ?? 0;
        return ksNow ? tAt(ksNow, p) : from + (to - from) * p;
      };
      // Muestras sobre el tramo; donde el astro cruza por fuera de la pantalla (sol ↔ luna) se agrega un par para que no se arrastre.
      const build = (a, b) => {
        const per = R7 ? (lite ? 20 : 60) : (lite ? 14 : 30), min = R7 ? 16 : (lite ? 6 : 10);
        const n = Math.max(min, Math.ceil(Math.abs(b - a) * per)), dir = Math.sign(b - a), ts = [];
        for (let i = 0; i <= n; i++) ts.push(a + (b - a) * i / n);
        for (let k = Math.ceil(Math.min(a, b) + 1e-9); k < Math.max(a, b) - 1e-9; k++) ts.push(k - 1e-6 * dir, k + 1e-6 * dir);
        ts.sort((x, y) => (x - y) * dir);
        const ks = ts.map((T) => ({ T, offset: Math.min(1, Math.max(0, (T - a) / (b - a))), ...state(T) }));
        if (travel6()) {
          // Cada tramo cuesta un poco por la distancia que recorre el astro y más por cuánto cambia el color del cielo
          // (la claridad pesa doble). Así el paso de oscuro a claro se reparte en más tiempo.
          const k = kind(), cs = ks.map((kf) => skyAt(kf.T, k)), span = Math.abs(b - a) || 1;
          const dE = cs.map((c, i) => {
            if (!i) return 0;
            let s = 0;
            for (let j = 0; j < 9; j += 3) s += Math.hypot(2 * (c[j] - cs[i - 1][j]), c[j + 1] - cs[i - 1][j + 1], c[j + 2] - cs[i - 1][j + 2]);
            return s;
          });
          const tot = dE.reduce((x, y) => x + y, 0) || 1;
          let acc = 0;
          ks.forEach((kf, i) => {
            if (i) acc += 0.35 * Math.abs(kf.T - ks[i - 1].T) / span + 0.65 * dE[i] / tot;
            kf.offset = Math.min(1, acc);
          });
          ks[ks.length - 1].offset = 1;
        }
        return ks;
      };
      const run = (a, b, duration, easing) => {
        from = a; to = b;
        const ks = build(a, b), opt = { duration, easing, fill: "both" };
        ksNow = R7 ? ks : null;
        anims = [astro.animate(ks.map((k) => ({ offset: k.offset, transform: k.transform })), opt),
          ...chs.map((c, i) => c.animate(ks.map((k) => ({ offset: k.offset, opacity: k.o[i] })), opt))];
        anims[0].onfinish = () => {
          halt(); settle(b);
          if (faseWant === "madrugada" && Math.abs(mod(b) - V.stop.madrugada) < 1e-3) window.MacaCielo.alLlegar?.(3, 500);
        };
        if (arch) {
          if (root.dataset.fase === "madrugada" || faseWant === "madrugada") archMad = true;
          archAnim = arch.animate(ks.map((kf) => ({ offset: kf.offset, ...archAt(kf.T) })), opt);
        }
        if (shades.length && shadeOn()) {
          const o = ks.map((kf) => shadeAt(kf.T));
          shadeAnims = shades.map(([el], i) => el.animate(ks.map((kf, j) => ({ offset: kf.offset, opacity: o[j][i] })), opt));
        }
        if (!travel6()) return;
        // El cielo viaja con el astro, cuadro por cuadro. Al salir del reposo arranca del fondo real de la página
        // (que en Atardecer se tiñe con el scroll) y en el primer tercio se funde con la curva.
        const k = kind(), d = startDiff, smooth = (x) => x * x * (3 - 2 * x);
        startDiff = null;
        skyAnim = cielo.animate(ks.map((kf) => {
          let c = skyAt(kf.T, k);
          if (d) { const w = 1 - smooth(Math.min(1, kf.offset / 0.35)); c = c.map((v, i) => v + d[i % 3] * w); }
          return lite ? { offset: kf.offset, "--cielo-c2": hex(c.slice(3, 6)) }
            : { offset: kf.offset, "--cielo-c1": hex(c.slice(0, 3)), "--cielo-c2": hex(c.slice(3, 6)), "--cielo-c3": hex(c.slice(6, 9)) };
        }), opt);
        // La luz de la página cambia cuando el cielo cruza cada límite: el texto, rápido; Día ↔ Atardecer, despacio.
        const inv = INV[easing] || ((p) => p), { up, down } = crossings(k), lo = Math.min(a, b), hi = Math.max(a, b);
        for (let n = Math.floor(lo); n <= Math.ceil(hi); n++) {
          for (const [edge, ms] of [[up, INK_MS], [0.4, SOFT_MS], [down, INK_MS]]) {
            const T = n + edge;
            if (T <= lo || T >= hi) continue;
            const after = attrAt(T + 1e-4 * Math.sign(b - a));
            timers.push(setTimeout(() => setAttr(after, ms), inv(R7 ? offAt(ks, T) : (T - a) / (b - a)) * duration));
          }
        }
      };
      // Dentro del día el sol puede volver atrás (de Atardecer a Día). Desde la noche siempre va hacia adelante: da la vuelta.
      // Ronda 7: de la noche (o la madrugada) al atardecer también regresa: la luna se vuelve sol y va a la izquierda.
      const plan = (a, s) => {
        if (s < a && a <= V.day[1] + 1e-4 && s >= V.day[0] - 1e-4) return s;
        if (s < a && s >= V.stop.atardecer - 1e-4 && a <= V.stop.madrugada + 1e-4) return s;
        return s > a ? s : s + V.L;
      };
      settle(cur);
      if (R6) rest6(cur, true);
      const go = (name) => {
        const s = stopOf(name), a = now();
        halt(); cur = mod(a); goal = s;
        {
          // La madrugada se pone al salir hacia ella (se ve cuando el cielo ya es de noche) y se quita al volver a Noche.
          if (faseWant === "madrugada" && name === "noche") root.dataset.fase = "madrugada";
          else if (name === "noche" || !travel6()) delete root.dataset.fase; // El guiño es del grupo 4.
        }
        if (Math.abs(cur - s) < 1e-4) { settle(s); return; }
        if (reduced || document.hidden) {
          settle(s);
          if (reduced) astro.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease" });
          return;
        }
        const b = plan(cur, s);
        const duration = R7 ? Math.min(5000, Math.max(2200, Math.abs(b - cur) * 7000)) : Math.min(4800, Math.max(900, Math.abs(b - cur) * V.speed));
        run(cur, b, duration, EASE);
        // El cielo cambia de color al paso del astro, no antes. Al salir de la noche no se alarga: el texto ya cambió
        // a sus colores de día y el cielo oscuro no debe durar más que en la casa.
        if (duration > 1800 && name === "noche" && !travel6()) document.body.style.setProperty("--atmo-ms", `${Math.round(duration * 0.9)}ms`);
      };
      // Ronda 6: la casa pone la luz nueva al tocar el botón; aquí la página vuelve a la luz que se ve
      // y el cielo la cambia al cruzar cada límite. La luz elegida se lee del botón del cielo, que ya cambió.
      // Ronda 7: se lee de la píldora (la fila de Luz puede marcar Madrugada en lugar de Noche).
      {
        // Al cambiar de página: en Cómo pedir y Redes manda la casa; en las demás, el cielo de esa página.
        new MutationObserver(() => {
          if (!travel6()) { timers.forEach(clearTimeout); timers = []; skyAnim?.cancel(); skyAnim = null; shown = target; if (light() !== target) aplicar?.(target, 160); }
          rest6(now(), true);
          paintShade(anims.length ? to : now());
        }).observe(document.body, { attributes: true, attributeFilter: ["data-active-view", "data-chroma"] });
      }

      // Al girar el teléfono: si el astro iba viajando, sigue desde su punto con el arco nuevo.
      let rraf = 0;
      addEventListener("resize", () => {
        cancelAnimationFrame(rraf);
        rraf = requestAnimationFrame(() => {
          if (!anims.length) { settle(cur); return; }
          const t = now(), b = to, tm = anims[0].effect.getComputedTiming();
          const rest = Math.max(200, (tm.endTime ?? 0) - (tm.localTime ?? 0));
          halt(); run(t, b, rest, "ease-out");
        });
      });
      // En una pestaña oculta no se anima nada: el astro llega a su lugar.
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden || !anims.length) return;
        const b = to; halt(); settle(b);
      });
      // Contrato con la casa (#195): la casa decide la luz y la fase; el cielo viaja y la aplica en cada límite.
      const viajar = ({ hacia, fase }, apply) => {
        aplicar = apply; faseWant = fase || ""; target = hacia;
        if (!travel6()) aplicar?.(hacia, 1800);
        go(hacia);
        if ((reduced || document.hidden) && light() !== hacia) aplicar?.(hacia, 160);
      };
      const iniciar = ({ luz, fase }) => { halt(); faseWant = fase || ""; target = luz || light(); shown = target; settle(stopOf(target)); };
      window.MacaCielo = {
        iniciar, viajar, ahora: () => now(), ligero: lite, alLlegar: null,
        // Para las sondas de QA (contraste, interrupciones); no cambia nada.
        __debug: { skyAt, attrAt, crossings, hex, lumOf, textBg, lab, stopOf, get anims() { return anims.length; }, get timers() { return timers.length; }, get shown() { return shown; }, get target() { return target; } },
      };
  });
})();
