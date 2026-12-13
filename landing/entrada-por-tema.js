// Entrada por tema (L-06, 13 dic 2026). Ignacio: «me gusta como en la vista móvil lo primero que ves al entrar a la
// landing en la tarde es el efecto de ramas que crecen sobre el arco, hacer variación especial en todos los modos para
// que los clientes tengan un momento especial la primera vez que entren dependiendo del modo».
// - Atardecer: ya lo tiene (ramas-tarde.js, la rama abraza el arco). No se toca.
// - Madrugada: el «Shhh…» de luz-de-tarde.js sale también al abrir o recargar en Madrugada (una vez por carga).
// - Día y Noche: un momento sobre el arco de la portada, sin librerías (Web Animations sobre un SVG que se quita al
//   terminar). Día: «destello», un rayo de sol recorre el borde del arco y deja chispas arriba. Noche: «constelación»,
//   estrellas que se encienden una tras otra por el borde, unidas por un trazo fino, y una estrella fugaz al final.
// Cuándo se repite: Día y Noche, la primera vez que la visitante abre la página en esa luz en ese aparato
// (localStorage «maca_landing_entrada_v1»). Madrugada y Atardecer, en cada carga, como antes.
// Estilos internos para MACA (<html>): data-entrada="casa" lo apaga todo; data-entrada-repite="siempre" repite Día y
// Noche en cada carga; data-entrada-dia="amanecer" y data-entrada-noche="fugaz" son las variantes C de la galería.
// Para revisar: ?entrada=otra-vez lo repite aunque ya se haya visto.
(() => {
  "use strict";
  const raiz = document.documentElement, body = document.body;
  const q = new URLSearchParams(location.search);
  if (raiz.dataset.entrada === "casa" || q.get("entrada") === "no") return;
  const CLAVE = "maca_landing_entrada_v1";
  const NS = "http://www.w3.org/2000/svg";
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const lite = () => Boolean(window.__macaRuntime?.isLite?.());
  const stage = document.getElementById("hero-stage");
  const estado = { tema: "", variante: "", fase: "esperando", motivo: "" };

  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (_e) { return {}; } };
  const marcar = (tema) => { try { const v = leer(); v[tema] = new Date().toISOString().slice(0, 10); localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (_e) { /* sin almacenamiento */ } };
  const temaDeHoy = () => (body.dataset.atmosphere === "noche" && raiz.dataset.fase === "madrugada" ? "madrugada" : body.dataset.atmosphere || "dia");
  const repite = () => raiz.dataset.entradaRepite === "siempre" || q.get("entrada") === "otra-vez";

  // Espera a que se vayan la intro del logo y la invitación «Una visita con música»; nunca más de 7 s.
  const cuandoSeVeaLaPagina = (fn) => {
    const t0 = performance.now();
    const libre = () => !raiz.hasAttribute("data-intro") && !document.getElementById("music-welcome-veil");
    const revisar = () => {
      if (performance.now() - t0 > 7000) return fn();
      // La invitación entra 130 ms después de la intro: se deja un margen antes de dar la página por libre.
      if (libre()) { setTimeout(() => (libre() ? fn() : setTimeout(revisar, 120)), 260); return; }
      setTimeout(revisar, 120);
    };
    revisar();
  };

  // El contorno del arco crema (.hero-backdrop), de la base izquierda a la base derecha, en píxeles del héroe.
  const contorno = () => {
    const bd = stage?.querySelector(".hero-backdrop");
    if (!bd || !stage.clientWidth || !bd.offsetWidth) return null;
    const W = stage.clientWidth, H = stage.clientHeight, cs = getComputedStyle(bd);
    const lx = bd.offsetLeft, rx = lx + bd.offsetWidth, top = bd.offsetTop, abajo = top + bd.offsetHeight - 26;
    const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 140, (rx - lx) / 2), off = 0.5;
    const f = (v) => v.toFixed(1);
    const d = `M ${f(lx - off)} ${f(abajo)} L ${f(lx - off)} ${f(top + rad)} A ${f(rad + off)} ${f(rad + off)} 0 0 1 ${f(lx + rad)} ${f(top - off)}`
      + ` L ${f(rx - rad)} ${f(top - off)} A ${f(rad + off)} ${f(rad + off)} 0 0 1 ${f(rx + off)} ${f(top + rad)} L ${f(rx + off)} ${f(abajo)}`;
    return { W, H, lx, rx, top, rad, abajo, d };
  };

  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const ESTRELLA = "M 0 -12 Q 2.2 -2.2 12 0 Q 2.2 2.2 0 12 Q -2.2 2.2 -12 0 Q -2.2 -2.2 0 -12 Z";

  const lienzo = (A) => {
    const svg = el("svg", { class: "entrada-tema", viewBox: `0 0 ${A.W} ${A.H}`, width: A.W, height: A.H, "aria-hidden": "true", focusable: "false" });
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:0";
    (stage.querySelector(".hero-floor-shadow") || stage.querySelector(".hero-backdrop")).after(svg);
    return svg;
  };
  const guia = (svg, A) => { const p = el("path", { d: A.d, fill: "none", stroke: "none" }, svg); return { p, L: p.getTotalLength() }; };
  const en = (g, s) => { const a = g.p.getPointAtLength(Math.max(0, Math.min(g.L, s))); return [a.x, a.y]; };
  // Anima y devuelve la promesa de su fin; con movimiento reducido solo cambia la opacidad.
  const anima = (nodo, cuadros, op) => nodo.animate(cuadros, { fill: "both", easing: "ease-out", ...op });
  const chispa = (svg, x, y, s, color) => {
    const g = el("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, svg);
    const n = el("path", { d: ESTRELLA, fill: color }, g);
    n.style.transformBox = "fill-box"; n.style.transformOrigin = "center"; n.style.opacity = "0";
    return { g, n, s };
  };

  // Día · B «destello»: un rayo de sol recorre el borde del arco (de la base izquierda a la derecha), el marco dorado
  // brilla un instante y quedan cinco chispas arriba que se apagan. 2.6 s.
  const destello = (A) => {
    const svg = lienzo(A), g = guia(svg, A), largo = Math.min(150, g.L * 0.2), dur = 1700;
    const defs = el("defs", {}, svg);
    const grad = el("radialGradient", { id: "entrada-sol" }, defs);
    el("stop", { offset: "0", "stop-color": "#FFF7E0", "stop-opacity": "1" }, grad);
    el("stop", { offset: ".35", "stop-color": "#F0C55E", "stop-opacity": ".7" }, grad);
    el("stop", { offset: "1", "stop-color": "#F3D27A", "stop-opacity": "0" }, grad);
    // El marco: el mismo borde del arco, dorado, que asoma detrás del rayo.
    const marco = el("path", { d: A.d, fill: "none", stroke: "#C9A227", "stroke-width": "2", "stroke-linecap": "round", opacity: "0" }, svg);
    // El rayo: oro con el centro casi blanco, para que se vea sobre el arco crema.
    const rayo = el("g", {}, svg);
    el("path", { d: A.d, fill: "none", stroke: "#E2AE3C", "stroke-width": "4.5", "stroke-linecap": "round", "stroke-dasharray": `${largo} ${g.L + largo}` }, rayo);
    el("path", { d: A.d, fill: "none", stroke: "#FFF7E0", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-dasharray": `${largo * 0.8} ${g.L + largo * 1.2}` }, rayo);
    const halo = el("circle", { r: "30", fill: "url(#entrada-sol)", opacity: "0" }, svg);
    const anims = [];
    if (RM.matches) {
      anims.push(anima(marco, [{ opacity: 0 }, { opacity: 0.55 }, { opacity: 0 }], { duration: 1800 }));
      rayo.remove(); halo.remove();
    } else {
      [...rayo.children].forEach((t) => anims.push(anima(t, [{ strokeDashoffset: largo }, { strokeDashoffset: -g.L }], { duration: dur, easing: "cubic-bezier(.45,.05,.35,1)" })));
      anims.push(anima(rayo, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: dur }));
      anims.push(anima(marco, [{ opacity: 0, strokeDasharray: `0 ${g.L}` }, { opacity: 0.95, strokeDasharray: `${g.L} 0`, offset: 0.62 }, { opacity: 0, strokeDasharray: `${g.L} 0` }],
        { duration: dur + 900, easing: "cubic-bezier(.45,.05,.35,1)" }));
      // El halo sigue la punta del rayo, cuadro por cuadro, solo mientras corre.
      let raf = 0; const t0 = performance.now();
      const seguir = () => { const u = Math.min(1, (performance.now() - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const [x, y] = en(g, e * (g.L + largo)); halo.setAttribute("cx", x.toFixed(1)); halo.setAttribute("cy", y.toFixed(1));
        halo.setAttribute("opacity", String(u < 0.08 ? u / 0.08 : u > 0.88 ? (1 - u) / 0.12 : 1));
        if (u < 1) raf = requestAnimationFrame(seguir); };
      if (!lite()) raf = requestAnimationFrame(seguir); else halo.remove();
      anims.push({ finished: new Promise((r) => setTimeout(r, dur)), cancel: () => cancelAnimationFrame(raf) });
    }
    // Chispas arriba del arco, cuando el rayo pasa por la parte alta.
    const arriba = [0.4, 0.45, 0.5, 0.55, 0.6]; // pegadas a la punta, lejos del subtítulo (crítica externa, 13 dic)
    arriba.forEach((u, i) => { const [x, y] = en(g, g.L * u), c = chispa(svg, x + (i % 2 ? 6 : -4), y - 7 - (i % 3) * 4, 0.55 + (i % 3) * 0.18, i % 2 ? "#E2AE3C" : "#C9A227");
      const espera = RM.matches ? 300 : dur * u * 0.95;
      anims.push(anima(c.n, RM.matches ? [{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0 }]
        : [{ opacity: 0, transform: "scale(0) rotate(0deg)" }, { opacity: 1, transform: `scale(${c.s}) rotate(45deg)`, offset: 0.35 }, { opacity: 0, transform: `scale(${c.s * 0.4}) rotate(90deg)` }],
      { duration: RM.matches ? 1400 : 1100, delay: espera })); });
    return { svg, anims };
  };

  // Día · C «amanecer»: un sol tibio asoma detrás de la punta del arco y se desvanece. 2.4 s.
  const amanecer = (A) => {
    const svg = lienzo(A), cx = (A.lx + A.rx) / 2, r = Math.min(90, (A.rx - A.lx) * 0.32);
    const defs = el("defs", {}, svg), grad = el("radialGradient", { id: "entrada-amanecer" }, defs);
    el("stop", { offset: "0", "stop-color": "#FFF1C9", "stop-opacity": ".9" }, grad);
    el("stop", { offset: ".55", "stop-color": "#F3D27A", "stop-opacity": ".35" }, grad);
    el("stop", { offset: "1", "stop-color": "#F3D27A", "stop-opacity": "0" }, grad);
    const sol = el("circle", { cx: cx.toFixed(1), cy: (A.top + r * 0.4).toFixed(1), r: r.toFixed(1), fill: "url(#entrada-amanecer)" }, svg);
    sol.style.transformBox = "fill-box"; sol.style.transformOrigin = "center";
    const anims = [anima(sol, RM.matches ? [{ opacity: 0 }, { opacity: 0.8 }, { opacity: 0 }]
      : [{ opacity: 0, transform: `translateY(${(r * 0.9).toFixed(0)}px) scale(.6)` }, { opacity: 1, transform: "translateY(0) scale(1)", offset: 0.55 }, { opacity: 0, transform: `translateY(${(-r * 0.2).toFixed(0)}px) scale(1.15)` }],
    { duration: 2400, easing: "cubic-bezier(.3,.1,.3,1)" })];
    return { svg, anims };
  };

  // Noche · B «constelación»: once estrellas se encienden una tras otra por el borde del arco, un trazo fino las une
  // y, al final, una estrella fugaz cruza arriba. Todo se apaga. 3.6 s.
  const constelacion = (A) => {
    const svg = lienzo(A), g = guia(svg, A), n = lite() ? 7 : 11, anims = [], paso = RM.matches ? 0 : 150;
    const pts = Array.from({ length: n }, (_, i) => { const u = 0.05 + (0.9 * i) / (n - 1), [x, y] = en(g, g.L * u); return [x, y, u]; });
    // Un poco de juego: las estrellas no van exactas sobre la línea, como una constelación.
    const juego = [-6, 4, -3, 7, -5, 2, -7, 5, -2, 6, -4];
    // Siempre hacia fuera del arco, para no caer sobre los ramos (crítica externa, 13 dic).
    const P = pts.map(([x, y, u], i) => { const sale = u > 0.2 && u < 0.8 ? [0, -1] : [u < 0.5 ? -1 : 1, 0], d = 3 + Math.abs(juego[i % 11]); return [x + sale[0] * d, y + sale[1] * d]; });
    // Trazo curvo (Catmull-Rom) que sigue la redondez del arco, no un polígono.
    const curva = P.map(([x, y], i) => { if (!i) return `M${x.toFixed(1)},${y.toFixed(1)}`; const a = P[i - 2] || P[i - 1], b = P[i - 1], d = P[i + 1] || P[i];
      const c1 = [b[0] + (x - a[0]) / 6, b[1] + (y - a[1]) / 6], c2 = [x - (d[0] - b[0]) / 6, y - (d[1] - b[1]) / 6];
      return `C${c1.map((v) => v.toFixed(1)).join(",")} ${c2.map((v) => v.toFixed(1)).join(",")} ${x.toFixed(1)},${y.toFixed(1)}`; }).join(" ");
    const traza = el("path", { d: curva, fill: "none", stroke: "#E5CA8E", "stroke-width": "0.9", "stroke-linejoin": "round", opacity: "0" }, svg);
    const largo = traza.getTotalLength ? traza.getTotalLength() : 1000;
    traza.setAttribute("stroke-dasharray", `${largo} ${largo}`);
    anims.push(anima(traza, RM.matches ? [{ opacity: 0 }, { opacity: 0.35 }, { opacity: 0 }]
      : [{ opacity: 0.45, strokeDashoffset: largo }, { opacity: 0.45, strokeDashoffset: 0, offset: 0.55 }, { opacity: 0, strokeDashoffset: 0 }],
    { duration: RM.matches ? 2000 : paso * n + 1900, delay: RM.matches ? 0 : 120, easing: "linear" }));
    P.forEach(([x, y], i) => { const grande = i === Math.floor(n / 2) || i === 2 || i === n - 3, c = chispa(svg, x, y, grande ? 0.62 : 0.4, i % 3 ? "#F5F0E6" : "#E5CA8E");
      anims.push(anima(c.n, RM.matches ? [{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0 }]
        : [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: `scale(${c.s * 1.25})`, offset: 0.12 }, { opacity: 0.85, transform: `scale(${c.s})`, offset: 0.3 },
          { opacity: 0.85, transform: `scale(${c.s})`, offset: 0.78 }, { opacity: 0, transform: `scale(${c.s * 0.5})` }],
      { duration: RM.matches ? 2000 : 3000 - i * paso * 0.5, delay: i * paso })); });
    if (!RM.matches) {
      // La fugaz: de arriba a la izquierda hacia abajo a la derecha, por encima de la punta del arco.
      const defs = el("defs", {}, svg), gr = el("linearGradient", { id: "entrada-fugaz", x1: "0", y1: "0", x2: "1", y2: "0" }, defs);
      el("stop", { offset: "0", "stop-color": "#F5F0E6", "stop-opacity": "0" }, gr);
      el("stop", { offset: "1", "stop-color": "#FFFFFF", "stop-opacity": ".95" }, gr);
      const cx = (A.lx + A.rx) / 2, ancho = (A.rx - A.lx), y0 = A.top - 46;
      const fug = el("g", {}, svg), cola = el("rect", { x: "-70", y: "-0.9", width: "70", height: "1.8", rx: "0.9", fill: "url(#entrada-fugaz)" }, fug);
      el("circle", { cx: "0", cy: "0", r: "1.6", fill: "#FFFFFF" }, fug);
      void cola;
      const ang = 14, dx = ancho * 0.75, dy = Math.tan((ang * Math.PI) / 180) * dx;
      anims.push(anima(fug, [{ opacity: 0, transform: `translate(${(cx - ancho * 0.5).toFixed(0)}px, ${y0.toFixed(0)}px) rotate(${ang}deg)` },
        { opacity: 1, offset: 0.2 }, { opacity: 0, transform: `translate(${(cx - ancho * 0.5 + dx).toFixed(0)}px, ${(y0 + dy).toFixed(0)}px) rotate(${ang}deg)` }],
      { duration: 800, delay: paso * n + 900, easing: "cubic-bezier(.4,0,.6,1)" }));
    }
    return { svg, anims };
  };

  // Noche · C «fugaz»: solo la estrella fugaz, más larga, cruza la punta del arco y deja una chispa en el borde. 1.6 s.
  const fugaz = (A) => {
    const svg = lienzo(A), g = guia(svg, A), anims = [];
    const defs = el("defs", {}, svg), gr = el("linearGradient", { id: "entrada-fugaz-c", x1: "0", y1: "0", x2: "1", y2: "0" }, defs);
    el("stop", { offset: "0", "stop-color": "#E5CA8E", "stop-opacity": "0" }, gr);
    el("stop", { offset: "1", "stop-color": "#FFFFFF", "stop-opacity": ".95" }, gr);
    const ancho = A.rx - A.lx, x0 = A.lx - 30, y0 = A.top - 30, ang = 22, dx = ancho * 0.62, dy = Math.tan((ang * Math.PI) / 180) * dx;
    const fug = el("g", {}, svg); el("rect", { x: "-110", y: "-1.1", width: "110", height: "2.2", rx: "1.1", fill: "url(#entrada-fugaz-c)" }, fug); el("circle", { r: "2", fill: "#FFFFFF" }, fug);
    if (!RM.matches) anims.push(anima(fug, [{ opacity: 0, transform: `translate(${x0}px, ${y0}px) rotate(${ang}deg)` }, { opacity: 1, offset: 0.25 },
      { opacity: 0, transform: `translate(${(x0 + dx).toFixed(0)}px, ${(y0 + dy).toFixed(0)}px) rotate(${ang}deg)` }], { duration: 900, easing: "cubic-bezier(.4,0,.6,1)" }));
    else fug.remove();
    const [x, y] = en(g, g.L * 0.62), c = chispa(svg, x, y, 0.7, "#F5F0E6");
    anims.push(anima(c.n, RM.matches ? [{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0 }]
      : [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(.9) rotate(45deg)", offset: 0.3 }, { opacity: 0, transform: "scale(.3) rotate(90deg)" }],
    { duration: 1100, delay: RM.matches ? 0 : 620 }));
    return { svg, anims };
  };

  const EFECTOS = { dia: { destello, amanecer }, noche: { constelacion, fugaz } };
  const POR_DEFECTO = { dia: "destello", noche: "constelacion" };
  let activo = null;
  const quitar = (rapido) => {
    if (!activo) return; const a = activo; activo = null;
    if (rapido && !RM.matches) { a.svg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).finished.then(() => a.svg.remove(), () => a.svg.remove()); a.anims.forEach((x) => x.cancel?.()); }
    else { a.anims.forEach((x) => x.cancel?.()); a.svg.remove(); }
  };

  const tocar = (tema) => {
    const nombre = raiz.dataset[tema === "dia" ? "entradaDia" : "entradaNoche"], efecto = EFECTOS[tema][nombre] || EFECTOS[tema][POR_DEFECTO[tema]];
    const A = contorno(); if (!A) { estado.fase = "omitida"; estado.motivo = "sin arco"; return; }
    estado.variante = EFECTOS[tema][nombre] ? nombre : POR_DEFECTO[tema];
    activo = efecto(A); estado.fase = "en curso"; estado.inicio = Math.round(performance.now()); marcar(tema);
    const yo = activo;
    Promise.all(activo.anims.map((x) => x.finished)).then(() => { if (activo === yo) { activo = null; yo.svg.remove(); } estado.fase = "terminada"; }, () => {});
  };

  const empezar = () => {
    const tema = temaDeHoy(); estado.tema = tema;
    if (tema === "atardecer") { estado.fase = "omitida"; estado.motivo = "Atardecer ya tiene sus ramas"; return; }
    if (tema === "madrugada") {
      cuandoSeVeaLaPagina(() => {
        if (temaDeHoy() !== "madrugada") { estado.fase = "omitida"; estado.motivo = "cambió la luz"; return; }
        // luz-de-tarde.js puede tardar un poco más en armarse que esta página.
        let intentos = 0; const pedir = () => { if (window.MacaSusurro) { window.MacaSusurro.susurrar(); estado.fase = "susurro"; } else if (intentos++ < 20) setTimeout(pedir, 150); };
        pedir();
      });
      return;
    }
    if (!EFECTOS[tema]) return;
    if (leer()[tema] && !repite()) { estado.fase = "omitida"; estado.motivo = "ya se vio"; return; }
    if (!stage) { estado.fase = "omitida"; estado.motivo = "sin portada"; return; }
    cuandoSeVeaLaPagina(() => {
      // Solo en la portada, con el arco a la vista y si la luz no cambió mientras tanto; si no, queda para otra visita.
      if (temaDeHoy() !== tema || (body.dataset.activeView || "home") !== "home") { estado.fase = "omitida"; estado.motivo = "cambió la luz o la vista"; return; }
      const io = new IntersectionObserver(([e]) => {
        io.disconnect();
        if (!e.isIntersecting || e.intersectionRatio < 0.35) { estado.fase = "omitida"; estado.motivo = "el arco no se ve"; return; }
        tocar(tema);
      }, { threshold: [0, 0.35] });
      io.observe(stage);
    });
  };

  // Si la luz o la vista cambian a medio momento, se va en un cuarto de segundo.
  new MutationObserver(() => { if (activo && (temaDeHoy() !== estado.tema || (body.dataset.activeView || "home") !== "home")) quitar(true); })
    .observe(body, { attributes: true, attributeFilter: ["data-atmosphere", "data-active-view"] });
  new MutationObserver(() => { if (activo && temaDeHoy() !== estado.tema) quitar(true); }).observe(raiz, { attributes: true, attributeFilter: ["data-fase"] });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", empezar, { once: true }); else empezar();
  // Para las sondas de QA: qué pasó en esta carga (sin tocar nada).
  window.MacaEntrada = { estado: () => ({ ...estado, vistas: leer() }) };
})();
