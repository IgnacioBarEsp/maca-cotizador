// Ramas de Atardecer (tanda 2, #195). Lo genera prototipos/portar/portar.mjs desde portar/ramas.js: no se edita a mano.
// Ignacio (10 dic) eligió: gerberas (C), colores del atardecer (B), desde abajo (A), al salir las hojas caen y con el
// scroll se mecen con el viento (C), con su sombra (B); en el celular la rama abraza el arco del héroe (C) y, cuando el
// arco ya no se ve, crecen las ramas de las orillas, más grandes que antes.
// Estilos internos (#118): <html data-ramas-flor="rosa" data-ramas-color="tinta" data-ramas-lugar="centro"
// data-ramas-salida="regresa" data-ramas-sombra="no">; con data-ramas="casa" quedan las ramas de antes.
// Usa GSAP 3.15.1 (DrawSVG y MorphSVG) de vendor/gsap/, con licencia estándar «no charge» (vendor/gsap/LICENCIA.md).
(() => {
  const CFG = {"base":{"col":{"tallo":"#7B5E57","hoja1":"#8C9A76","hoja2":"#A3A98A","hoja3":"#C9B48C","nervio":"rgba(255, 248, 240, .5)","petalo":"#F7E3DA","borde":"rgba(132, 82, 90, .25)","tinte":"#F2C9A8","nucleo":"#C9A227","boton":"#D98E98","rosa1":"#D98E98","rosa2":"#EBB9B9","bordeRosa":"rgba(120, 50, 60, .25)","ligula1":"#F2C9A8","ligula2":"#EBB9B9","ojo":"#7A5A3A"},"flor":"gerbera","gen":{"hijas0":0.16,"xmax":96,"xmaxH":128,"abre":0.35},"salida":"cae","scroll":"viento","dur":2.4,"sombra":{"dx":-14,"dy":18,"blur":2.6,"op":0.3}},"movil":{"opMovil":0.5,"gen":{"flor":1.25},"arco":{"soloMovil":true,"relevo":true,"op":0.92,"flor":0.85,"hoja":1,"izquierda":0.58,"derecha":0.3,"sombra":{"dx":2.5,"dy":4,"blur":1.6,"op":0.22}}},"variantes":{"flor":{"rosa":{"flor":"rosa"}},"color":{"tinta":{"col":{"tallo":"#84525A","hoja1":"#84525A","hoja2":"#9A6A70","hoja3":"#B48A8E","nervio":"rgba(255, 241, 230, .45)","petalo":"#FFF1E6","borde":"rgba(132, 82, 90, .35)","tinte":"#F3D27A","nucleo":"#84525A","boton":"#C98A94","rosa1":"#D98E98","rosa2":"#EBB9B9","bordeRosa":"rgba(120, 50, 60, .25)","ligula1":"#F2C9A8","ligula2":"#EBB9B9","ojo":"#7A5A3A"}}},"lugar":{"centro":{"lados":{"l":{"gen":{"alto":0.5}},"r":{"vbW":440,"gen":{"alto":0.92,"inclina":0.34,"recto":0.05,"xmax":260,"xmaxH":420,"hijas0":0.2,"abre":0.3}}}}},"salida":{"regresa":{"salida":"regresa","scroll":"casa"}},"sombra":{"no":{"sombra":null}}}};
  const raiz = document.documentElement;
  if (raiz.dataset.ramas === "casa" || !window.gsap || !window.DrawSVGPlugin || !window.MorphSVGPlugin) return;
  if (!document.querySelector(".atmo-botanical")) return;
  gsap.registerPlugin(DrawSVGPlugin, MorphSVGPlugin);
  const NS = "http://www.w3.org/2000/svg";
  const RM = matchMedia("(prefers-reduced-motion: reduce)"), MOVIL = matchMedia("(max-width: 679px)");
  const f = (v) => (+v).toFixed(1);
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const suave = (P) => { let d = ""; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    d += " C " + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(f).join(" "); } return d; };
  const contorno = (P, w0, w1) => { const L = [], R = [], n = P.length;
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
      L.push([P[i][0] - (dy / m) * w, P[i][1] + (dx / m) * w]); R.push([P[i][0] + (dy / m) * w, P[i][1] - (dx / m) * w]); }
    const Rr = R.reverse(); return "M " + f(L[0][0]) + " " + f(L[0][1]) + suave(L) + " L " + f(Rr[0][0]) + " " + f(Rr[0][1]) + suave(Rr) + " Z"; };
  const linea = (P) => "M " + f(P[0][0]) + " " + f(P[0][1]) + suave(P);

  // La configuración de hoy: la elegida, más la del celular y las variantes internas que pida <html>.
  const config = () => {
    const d = raiz.dataset, V = CFG.variantes;
    let c = { ...CFG.base, col: { ...CFG.base.col }, gen: { ...CFG.base.gen } };
    const mezcla = (x) => { if (x) c = { ...c, ...x, col: { ...c.col, ...(x.col || {}) }, gen: { ...c.gen, ...(x.gen || {}) } }; };
    mezcla(V.flor[d.ramasFlor]); mezcla(V.color[d.ramasColor]); mezcla(V.lugar[d.ramasLugar]); mezcla(V.salida[d.ramasSalida]); mezcla(V.sombra[d.ramasSombra]);
    // Ronda 2. El escritorio conserva las gerberas, máscaras y sombra del arco original.
    c.arco = { ...CFG.movil.arco, soloMovil:false, izquierda:0.56, derecha:0.34,
      op:0.87, hoja:1.13, flor:1.03, tallito:18, sombra:{ dx:3, dy:5, blur:2, op:0.24 } };
    if (!c.sombra) c.arco.sombra = null;
    if (MOVIL.matches) { c.opMovil = CFG.movil.opMovil; c.gen = { ...c.gen, ...CFG.movil.gen }; c.arco = { ...CFG.movil.arco }; if (!c.sombra) c.arco.sombra = null;
      // Producción (Ignacio, 10 dic): en el celular las ramas de las orillas son chicas y van a los lados; sin sombra y
      // sin viento con el scroll nadie nota la diferencia y el teléfono deja de animar cada hoja. El arco del héroe
      // conserva su sombra.
    }
    // Ronda 3: las ramas laterales solo crecen y se deshacen. El arco conserva su propia sombra.
    c.sombra = null;
    c.scroll = "quieto";
    return c;
  };

  // Crecimiento como SpeedTree: cada rama hija nace cuando su madre llega a su base; hojas alternas; flor o botón en la punta.
  const generar = (semilla, H, op = {}) => {
    let s = semilla; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const ramas = [], hojas = [], flores = [];
    const rama = (x, y, ang, largo, w0, nivel, t0) => {
      const n = Math.max(3, Math.round(largo / 24)), P = [[x, y]]; let a = ang; const giro = (r() - 0.5) * 0.12;
      for (let i = 1; i <= n; i++) { a += giro + (r() - 0.5) * 0.2; a += (-Math.PI / 2 - a) * (nivel ? 0.03 : (op.recto ?? 0.07));
        x = Math.max(4, Math.min(nivel ? (op.xmaxH || 210) : (op.xmax || 120), x + (Math.cos(a) * largo) / n)); y = Math.max(6, y + (Math.sin(a) * largo) / n); P.push([x, y]); }
      const dur = largo; ramas.push({ P, w0, w1: Math.max(0.7, w0 * 0.22), nivel, t0, dur });
      let lado = r() < 0.5 ? 1 : -1;
      for (let k = 1; k <= n; k++) {
        const p = P[k], q = P[k - 1], dir = Math.atan2(p[1] - q[1], p[0] - q[0]), t = t0 + (k / n) * dur;
        const pHija = nivel === 0 ? (op.hijas0 ?? 0.16) : nivel === 1 ? (op.hijas1 ?? 0.16) : 0;
        if (k > 1 && k < n - 1 && r() < pHija) rama(p[0], p[1], dir + (nivel === 0 ? 1 : lado) * ((op.abre ?? 0.35) + r() * 0.4), largo * (nivel === 0 ? 0.34 + r() * 0.2 : 0.45), w0 * (1 - (k / n) * 0.7) * 0.7, nivel + 1, t);
        else if (r() < (op.hojas ?? 0.62)) hojas.push({ x: p[0], y: p[1], ang: dir + lado * (0.75 + r() * 0.45), s: (nivel ? 0.72 : 0.95) * (0.75 + r() * 0.5), t, lado, tono: r() });
        lado = -lado;
      }
      const fin = P[n];
      if (nivel >= 1 && r() < (op.flores ?? 0.62)) flores.push({ x: fin[0], y: fin[1], s: (op.flor ?? 1) * (0.95 + r() * 0.45), t: t0 + dur, abierta: r() < 0.65, giro: r() * 72, ang: a, tono: r() });
      else hojas.push({ x: fin[0], y: fin[1], ang: a, s: 0.6, t: t0 + dur, lado: 1, tono: r() });
    };
    rama(op.x0 ?? 16, H - 8, -Math.PI / 2 + (op.inclina ?? 0.22), H * (op.alto ?? 0.8), op.w0 ?? 5.4, 0, 0);
    const T = Math.max(...ramas.map((b) => b.t0 + b.dur), ...hojas.map((h) => h.t), ...flores.map((x) => x.t));
    return { ramas, hojas, flores, T };
  };

  const HOJA = "M 0 0 C 6 -7.5 17 -9 30 -1 C 18 6.5 6 6 0 0 Z", BOTON = "M 0 0 C 1.6 -1.6 4.4 -1.8 6.5 -0.3 C 4.4 1.4 1.6 1.4 0 0 Z";
  const CAPULLO = "M 0 0 C -6 -3 -6.5 -12 0 -16.5 C 6.5 -12 6 -3 0 0 Z", PETALO_ROSA = "M 0 -1 C -7.5 -3 -9.5 -11 -3.5 -15.5 C -4.5 -9.5 -2.5 -4.5 0 -1 Z";
  const SEPALO = "M 0 0 C 2.2 -2 6 -2.4 8.5 -0.6 C 5.5 1.2 2.2 1.2 0 0 Z", LIGULA = "M 0 -3.2 C 1.9 -3.6 2.3 -12.2 0 -14.2 C -2.3 -12.2 -1.9 -3.6 0 -3.2 Z";
  const sombraDe = (t) => ({ tallo: t, hoja1: t, hoja2: t, hoja3: t, rosa1: t, rosa2: t, bordeRosa: "none", ligula1: t, ligula2: t, tinte: t, nucleo: t, ojo: t });

  // Pinta una rama generada; cada hoja y flor va en pos (lugar fijo) > caida (salida) > viento (scroll) > v (crecer).
  const pintar = (g, id, R, col, flor) => {
    const defs = el("defs", {}, g), out = { ramas: [], hojas: [], flores: [] };
    R.ramas.forEach((b, i) => { const m = el("mask", { id: id + "-m" + i, maskUnits: "userSpaceOnUse", x: -200, y: -200, width: 800, height: 1200 }, defs);
      const guia = el("path", { d: linea(b.P), fill: "none", stroke: "#fff", "stroke-width": (b.w0 + 3).toFixed(1), "stroke-linecap": "round" }, m);
      el("path", { d: contorno(b.P, b.w0, b.w1), fill: col.tallo, mask: "url(#" + id + "-m" + i + ")" }, g); out.ramas.push({ guia, b }); });
    const capas = (x, y, rot, s) => { const pos = el("g", { transform: "translate(" + f(x) + " " + f(y) + ") rotate(" + f(rot) + ") scale(" + s.toFixed(2) + ")" }, g);
      const caida = el("g", {}, pos), viento = el("g", {}, caida), v = el("g", {}, viento); return { caida, viento, v }; };
    R.hojas.forEach((h) => { const c = capas(h.x, h.y, (h.ang * 180) / Math.PI, h.s);
      const hoja = el("path", { d: BOTON, fill: h.tono < 0.5 ? col.hoja1 : h.tono < 0.85 ? col.hoja2 : col.hoja3 }, c.v);
      const nervio = col.nervio ? el("path", { d: "M 1 0 Q 14 -1.2 27 -1", fill: "none", stroke: col.nervio, "stroke-width": 0.8, "stroke-linecap": "round", opacity: 0 }, c.v) : null;
      out.hojas.push({ h, ...c, hoja, nervio }); });
    R.flores.forEach((x) => {
      // La gerbera mira al frente con un giro al azar; la rosa mira hacia donde iba su rama (+90°: se dibuja hacia arriba).
      const c = capas(x.x, x.y, flor === "gerbera" ? x.giro : (x.ang * 180) / Math.PI + 90, x.s);
      const fl = { x, ...c, tipo: flor };
      if (flor === "rosa") {
        fl.sepalos = [-1, 1].map((sg) => el("path", { d: SEPALO, fill: col.hoja1, transform: "rotate(" + (sg > 0 ? -70 : -110) + ") scale(" + (sg > 0 ? "1 1" : "1 -1") + ")" }, c.v));
        const pr = x.tono < 0.5 ? col.rosa1 : col.rosa2;
        fl.externos = [-1, 1].map((sg) => el("path", { d: PETALO_ROSA, fill: col.rosa2 || pr, stroke: col.bordeRosa, "stroke-width": 0.6, transform: "scale(" + sg + " 1)" }, c.v));
        fl.capullo = el("path", { d: CAPULLO, fill: pr, stroke: col.bordeRosa, "stroke-width": 0.6 }, c.v);
        fl.abierta = x.abierta;
      } else {
        const pc = x.tono < 0.5 ? col.ligula1 : col.ligula2;
        fl.petalos = Array.from({ length: 16 }, (_, k) => el("path", { d: LIGULA, fill: pc, transform: "rotate(" + (k * 22.5) + ")" }, c.v));
        fl.centro = [el("circle", { r: 0, fill: col.tinte }, c.v), el("circle", { r: 0, fill: col.ojo || col.nucleo }, c.v)];
      }
      out.flores.push(fl); });
    return out;
  };

  // Crecer: cada rama se dibuja a lo largo (DrawSVG sobre su máscara), cada hoja se abre de botón a hoja (MorphSVG)
  // desdoblándose desde el tallo, cada flor abre a su manera.
  const crecer = (tl, out, R, D) => {
    const k = D / R.T;
    out.ramas.forEach(({ guia, b }) => tl.fromTo(guia, { drawSVG: "0%" }, { drawSVG: "100%", duration: b.dur * k, ease: b.nivel ? "power1.out" : "sine.inOut" }, b.t0 * k));
    out.hojas.forEach(({ h, v, hoja, nervio }) => {
      tl.fromTo(v, { scale: 0.15, rotation: -h.lado * 55, svgOrigin: "0 0" }, { scale: 1, rotation: 0, svgOrigin: "0 0", duration: 0.75, ease: "back.out(1.5)" }, h.t * k);
      tl.fromTo(hoja, { morphSVG: BOTON }, { morphSVG: HOJA, duration: 0.7, ease: "power2.out" }, h.t * k + 0.05);
      if (nervio) tl.fromTo(nervio, { attr: { opacity: 0 } }, { attr: { opacity: 0.55 }, duration: 0.5 }, h.t * k + 0.35); });
    out.flores.forEach((fl) => { const t = fl.x.t * k;
      if (fl.tipo === "rosa") {
        tl.fromTo(fl.v, { scale: 0, svgOrigin: "0 0" }, { scale: 1, svgOrigin: "0 0", duration: 0.7, ease: "back.out(1.7)" }, t);
        fl.externos.forEach((p, i) => tl.fromTo(p, { rotation: 0, svgOrigin: "0 0" }, { rotation: (i ? 1 : -1) * (fl.abierta ? 30 : 12), svgOrigin: "0 0", duration: 0.9, ease: "power2.out" }, t + 0.45 + i * 0.08));
      } else {
        fl.petalos.forEach((p, i) => tl.fromTo(p, { scale: 0, svgOrigin: "0 0" }, { scale: 1, svgOrigin: "0 0", duration: 0.6, ease: "back.out(1.8)" }, t + i * 0.025));
        tl.fromTo(fl.centro[0], { attr: { r: 0 } }, { attr: { r: 4.4 }, duration: 0.5, ease: "back.out(2)" }, t + 0.15); tl.fromTo(fl.centro[1], { attr: { r: 0 } }, { attr: { r: 2.4 }, duration: 0.45, ease: "back.out(2)" }, t + 0.3);
      } });
  };

  // Al terminar de regresar (variante «regresa»), la rama queda apagada.
  const apagadaAlRegresar = (r) => r.tl.eventCallback("onReverseComplete", () => { r.svg.style.setProperty("--rama-op", "0"); r.op = 0; dormir(r, true); });

  // Las ramas de las orillas: una por cada .atmo-botanical de la casa, que sigue moviéndolas con el scroll.
  const montar = () => {
    const C = config();
    const ramas = [...document.querySelectorAll(".atmo-botanical")].map((svg) => {
      const lado = svg.classList.contains("atmo-botanical-right") ? "r" : "l";
      const L = (C.lados && C.lados[lado]) || {};
      const vbW = L.vbW || 220, vbH = L.vbH || 760;
      svg.innerHTML = ""; svg.setAttribute("viewBox", "0 0 " + vbW + " " + vbH);
      svg.setAttribute("preserveAspectRatio", (lado === "r" ? "xMax" : "xMin") + "YMax meet");
      svg.style.setProperty("--rama-op", "0");
      const tr = lado === "r" ? "translate(" + vbW + " 0) scale(-1 1)" : "";
      const R = generar(L.semilla ?? (lado === "r" ? 20261210 : 7151), vbH, { ...(C.gen || {}), ...(L.gen || {}) });
      const tl = gsap.timeline({ paused: true }), outs = [];
      if (C.sombra) {
        const S = C.sombra, filtro = el("filter", { id: "rs-" + lado, x: "-40%", y: "-20%", width: "180%", height: "140%" }, el("defs", {}, svg));
        el("feGaussianBlur", { stdDeviation: S.blur ?? 2.6 }, filtro);
        const g0 = el("g", { transform: tr, filter: "url(#rs-" + lado + ")", opacity: S.op ?? 0.32 }, svg);
        const g1 = el("g", { transform: "translate(" + (lado === "r" ? -1 : 1) * (S.dx ?? -14) + " " + (S.dy ?? 18) + ")" }, g0);
        const o = pintar(g1, "rs" + lado, R, sombraDe(S.color || "#3A2228"), C.flor); crecer(tl, o, R, C.dur ?? 2.4); outs.push(o);
      }
      const o = pintar(el("g", { transform: tr }, svg), "rp" + lado, R, C.col, C.flor); crecer(tl, o, R, C.dur ?? 2.4); outs.push(o);
      const r = { svg, tl, outs, lado, salida: null, op: 0 }; apagadaAlRegresar(r); dormir(r, true); return r;
    });
    return { C, A: C.arco || null, ramas, arco: null };
  };

  // La rama que abraza el arco (Ignacio, 10 dic: «que abracen el arco color crema»): dos guías que suben por el borde del
  // arco desde abajo, asimétricas (la izquierda pasa por arriba; la derecha llega a media curva), con hojas alternas y
  // gerberas en ramitas cortas que salen hacia las esquinas vacías. Vive dentro del héroe y sube con él.
  const stage = document.querySelector("#hero-stage");
  const hacerArco = (E) => {
    const A = E.A, C = E.C, bd = stage && stage.querySelector(".hero-backdrop");
    if (!bd || !stage.clientWidth) return null;
    const W = stage.clientWidth, H = stage.clientHeight, cs = getComputedStyle(bd);
    const lx = bd.offsetLeft, rx = lx + bd.offsetWidth, top = bd.offsetTop, rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 140, (rx - lx) / 2);
    const off = A.off ?? 1, abajo = H - (A.base ?? 20);
    const pts = []; const pon = (x, y) => pts.push([x, y]);
    for (let y = abajo; y > top + rad; y -= 6) pon(lx - off, y);
    for (let a = Math.PI; a <= 1.5 * Math.PI + 1e-6; a += 0.04) pon(lx + rad + (rad + off) * Math.cos(a), top + rad + (rad + off) * Math.sin(a));
    for (let x = lx + rad + 6; x < rx - rad; x += 6) pon(x, top - off);
    for (let a = 1.5 * Math.PI; a <= 2 * Math.PI + 1e-6; a += 0.04) pon(rx - rad + (rad + off) * Math.cos(a), top + rad + (rad + off) * Math.sin(a));
    for (let y = top + rad; y <= abajo; y += 6) pon(rx + off, y);
    const lar = [0]; for (let i = 1; i < pts.length; i++) lar.push(lar[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const LT = lar[lar.length - 1];
    const en = (s) => { let i = lar.findIndex((v) => v >= s); if (i <= 0) i = 1; const u = (s - lar[i - 1]) / ((lar[i] - lar[i - 1]) || 1);
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u, Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; };
    let sd = A.semilla ?? 1210; const r = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
    const R = { ramas: [], hojas: [], flores: [] };
    // Una guía: de s0 a s1 sobre el contorno (s1 < s0 = sube por la derecha). «afuera» es el lado de las esquinas vacías.
    const guia = (s0, s1, t0, flores, afuera) => {
      const paso = 7, n = Math.max(4, Math.round(Math.abs(s1 - s0) / paso)), P = [];
      for (let i = 0; i <= n; i++) { const [x, y, d] = en(s0 + ((s1 - s0) * i) / n), nx = Math.cos(d + afuera), ny = Math.sin(d + afuera), w = Math.sin(i * 0.9) * 1.1; P.push([x + nx * w, y + ny * w]); }
      const dur = Math.abs(s1 - s0); R.ramas.push({ P, w0: A.w0 ?? 3.2, w1: 1.1, nivel: 0, t0, dur });
      let lado = 1;
      for (let i = 2; i < n; i += 2) { const p = P[i], q = P[i - 1], dir = Math.atan2(p[1] - q[1], p[0] - q[0]), t = t0 + (i / n) * dur, fuera = lado > 0;
        R.hojas.push({ x: p[0], y: p[1], ang: dir + (fuera ? afuera : -afuera) * (0.55 + r() * 0.35), s: (fuera ? 0.62 : 0.44) * (0.85 + r() * 0.3) * (A.hoja ?? 1), t, lado: fuera ? 1 : -1, tono: r() });
        lado = r() < 0.62 ? 1 : -1; }
      flores.forEach((u) => { const i = Math.min(n, Math.round(u * n)), p = P[i], [, , d] = en(s0 + (s1 - s0) * u), dir = (s1 < s0 ? d + Math.PI : d) + afuera * 0.75, l = (A.tallito ?? 15) * (0.8 + r() * 0.4);
        const Q = [p, [p[0] + Math.cos(dir) * l * 0.5, p[1] + Math.sin(dir) * l * 0.5], [p[0] + Math.cos(dir) * l, p[1] + Math.sin(dir) * l]], t = t0 + u * dur;
        R.ramas.push({ P: Q, w0: 1.6, w1: 0.8, nivel: 1, t0: t, dur: l * 2 });
        R.flores.push({ x: Q[2][0], y: Q[2][1], s: (A.flor ?? 0.8) * (0.9 + r() * 0.25), t: t + l * 2, abierta: true, giro: r() * 72, ang: dir, tono: r() }); });
    };
    guia(0, LT * (A.izquierda ?? 0.58), 0, A.floresL ?? [0.42, 0.7, 1], -Math.PI / 2);
    guia(LT, LT * (1 - (A.derecha ?? 0.3)), 46, A.floresR ?? [0.6, 1], Math.PI / 2);
    R.T = Math.max(...R.ramas.map((b) => b.t0 + b.dur), ...R.flores.map((x) => x.t));
    const svg = el("svg", { class: "rama-arco", viewBox: "0 0 " + W + " " + H, width: W, height: H, "aria-hidden": "true", focusable: "false" });
    svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:0;opacity:var(--rama-op,0)";
    (stage.querySelector(".hero-floor-shadow") || bd).after(svg);
    const tl = gsap.timeline({ paused: true }), outs = [];
    if (A.sombra) { const S = A.sombra, filtro = el("filter", { id: "rs-arco", x: "-20%", y: "-20%", width: "140%", height: "140%" }, el("defs", {}, svg));
      el("feGaussianBlur", { stdDeviation: S.blur ?? 1.6 }, filtro);
      const g1 = el("g", { transform: "translate(" + (S.dx ?? 2.5) + " " + (S.dy ?? 4) + ")", filter: "url(#rs-arco)", opacity: S.op ?? 0.22 }, svg);
      const o = pintar(g1, "rsa", R, sombraDe(S.color || "#3A2228"), C.flor); crecer(tl, o, R, A.dur ?? 2.8); outs.push(o); }
    const o = pintar(el("g", {}, svg), "rpa", R, C.col, C.flor); crecer(tl, o, R, A.dur ?? 2.8); outs.push(o);
    const arco = { svg, tl, outs, lado: "a", salida: null, op: 0, W }; apagadaAlRegresar(arco); dormir(arco, true); return arco;
  };

  const todas = (r, k) => r.outs.flatMap((o) => o[k]);
  // Producción (10 dic): una rama apagada se duerme (display: none) para que los cambios de luz y el scroll no
  // recalculen sus cientos de hojas; despierta antes de volver a encenderse.
  const dormir = (r, si) => r.svg.classList.toggle("rama-dormida", si);
  const limpiarCaida = (r) => { const cs = [...todas(r, "hojas"), ...todas(r, "flores")].map((n) => n.caida); gsap.killTweensOf(cs); gsap.set(cs, { x: 0, y: 0, rotation: 0, opacity: 1 }); };
  // Salida «cae»: las hojas y flores se sueltan y caen girando; los tallos se recogen hacia su base. Toda la rama queda
  // apagada a los 1.55 s, aunque alguna hoja siga cayendo (en el celular la luz cambia medio segundo después del toque).
  const caer = (r, alTerminar) => {
    const tl = gsap.timeline({ onComplete: alTerminar });
    [...todas(r, "hojas"), ...todas(r, "flores")].forEach((n) => { const az = gsap.utils.random(0, 0.55);
      tl.to(n.caida, { y: gsap.utils.random(140, 300), x: gsap.utils.random(-40, 40), rotation: gsap.utils.random(-160, 160), opacity: 0, duration: gsap.utils.random(1.1, 1.7), ease: "power1.in", svgOrigin: "0 0" }, az); });
    todas(r, "ramas").forEach(({ guia, b }) => tl.to(guia, { drawSVG: "0%", duration: 0.9, ease: "power2.in" }, 0.55 - b.nivel * 0.12));
    tl.to(r.svg, { "--rama-op": 0, duration: 0.4, ease: "power1.in" }, 1.15);
    return tl;
  };

  // «listo»: en el celular se espera a saber si el arco se ve, para que las orillas no empiecen a crecer al abrir arriba.
  let E = null, dentro = null, visibleArco = false, listo = false;
  const opMax = () => { const v = document.body.dataset.activeView || "home", sutil = v === "como-pedir" || v === "nosotras";
    const base = MOVIL.matches ? (E.C.opMovil ?? 0.36) : (E.C.opWeb ?? 0.68); return sutil ? base * 0.8 : base; };
  // Cada rama crece la primera vez que se ve en Atardecer; si ya creció, solo vuelve a encenderse. Si vuelve a Atardecer
  // mientras caía, crece otra vez desde la base (los tallos ya se estaban recogiendo).
  const enciende = (r, op) => { dormir(r, false); const caia = !!r.salida; r.salida?.kill(); r.salida = null; limpiarCaida(r); gsap.killTweensOf(r.svg); r.op = op;
    if (caia) { r.tl.pause().progress(0, true); r.svg.style.setProperty("--rama-op", "0"); }
    gsap.to(r.svg, { "--rama-op": op, duration: r.tl.progress() > 0 ? 0.5 : 0.01 });
    if (RM.matches) { r.tl.pause().progress(1); return; } if (r.tl.progress() < 1 || r.tl.reversed()) r.tl.timeScale(1).play(); };
  const atenua = (r) => { gsap.killTweensOf(r.svg); r.op = 0; gsap.to(r.svg, { "--rama-op": 0, duration: 0.5, onComplete: () => { if (!r.op) dormir(r, true); } }); };
  const sale = (r) => {
    r.salida?.kill(); r.salida = null; gsap.killTweensOf(r.svg); r.op = 0;
    if (RM.matches || r.tl.progress() === 0) { r.svg.style.setProperty("--rama-op", "0"); r.tl.pause().progress(0); dormir(r, true); return; }
    // «regresa» se apaga al mismo tiempo que «cae», aunque le falte un poco por recogerse.
    if (E.C.salida === "regresa") { r.tl.timeScale(E.C.velSalida ?? 1.7).reverse(); gsap.to(r.svg, { "--rama-op": 0, duration: 0.4, delay: 1.15, ease: "power1.in" }); }
    else { r.tl.pause(); r.salida = caer(r, () => { r.tl.pause().progress(0); limpiarCaida(r); r.svg.style.setProperty("--rama-op", "0"); dormir(r, true); }); }
  };
  // Relevo en el celular: mientras el arco se ve, la rama vive en el arco y las orillas se apagan; fuera del arco, crecen
  // las orillas.
  const aplicar = () => {
    if (!E) return;
    const on = document.body.dataset.atmosphere === "atardecer";
    const expected = window.MacaAtmosphere?.getState().atmosphere || "atardecer";
    const enArco = Boolean(E.arco && visibleArco && (document.body.dataset.activeView || "home") === "home");
    if (!on || expected !== "atardecer") { if (dentro) { E.ramas.forEach(sale); if (E.arco) sale(E.arco); } dentro = false; return; }
    dentro = true;
    if (E.arco && enArco) {
      if (!E.arco.op) enciende(E.arco, E.A.op ?? 0.92);
    } else if (E.arco?.op) atenua(E.arco);
    E.ramas.forEach((r) => {
      if (enArco) {
        if (r.op) atenua(r);
      } else if (r.op !== opMax()) enciende(r, opMax());
    });
  };
  const ver = () => { if (!listo) return; const on = document.body.dataset.atmosphere === "atardecer"; if (on && !E) construir(); if (on || dentro) aplicar(); else dentro = false; };
  const ponerArco = () => { if (E && E.A && !E.arco && visibleArco) { E.arco = hacerArco(E); if (E.arco) E.arco.visible = true; } };
  const quitar = (r) => { r.salida?.kill(); r.tl.kill(); gsap.killTweensOf(r.svg); r.outs.forEach((o) => [...o.hojas, ...o.flores].forEach((n) => gsap.killTweensOf([n.caida, n.viento]))); };
  const desmontar = () => { if (!E) return; E.ramas.forEach(quitar); if (E.arco) { quitar(E.arco); E.arco.svg.remove(); } E = null; };
  const rehacer = () => { if (!E) return; desmontar(); E = montar(); dentro = null; ponerArco(); listo = true; ver(); };
  // Producción (10 dic): las ramas se construyen al abrir en Atardecer, al llegar a Atardecer o en un rato libre después
  // de cargar; antes se armaban siempre al cargar (más de medio segundo de trabajo en un teléfono de gama media).
  const construir = () => { if (E) return; E = montar(); ponerArco(); };

  if (document.body.dataset.atmosphere === "atardecer") construir();
  else (window.requestIdleCallback || ((fn) => setTimeout(fn, 3000)))(() => { construir(); if (listo && dentro === null) ver(); }, { timeout: 8000 });
  if (stage) new IntersectionObserver(([e]) => {
    visibleArco = e.isIntersecting && e.intersectionRatio >= (E && E.A ? E.A.umbral ?? 0.35 : 0.35);
    if (E) { ponerArco(); if (E.arco) E.arco.visible = visibleArco; }
    if (!listo) { listo = true; ver(); } else if (dentro) aplicar();
  }, { threshold: [0, 0.2, 0.35, 0.5, 0.7] }).observe(stage);
  new MutationObserver(ver).observe(document.body, { attributes: true, attributeFilter: ["data-atmosphere", "data-active-view"] });
  document.addEventListener("maca:r2-luz-visible", ver);
  // Al pasar entre celular y web cambian el tamaño de las ramas y el arco: se vuelven a hacer. Si cambia el ancho del
  // héroe en el celular (al girar la pantalla), se rehace solo el arco.
  MOVIL.addEventListener("change", rehacer);
  let tAncho = 0;
  addEventListener("resize", () => { clearTimeout(tAncho); tAncho = setTimeout(() => {
    if (!E || !E.arco || !stage || stage.clientWidth === E.arco.W || !stage.clientWidth) return;
    quitar(E.arco); E.arco.svg.remove(); E.arco = null; ponerArco(); if (dentro) aplicar(); }, 250); });

  // Viento con el scroll: las hojas se inclinan según la velocidad y vuelven con un rebote suave (una vez por cuadro).
  let y0 = scrollY, t0 = performance.now(), pendiente = false;
  addEventListener("scroll", () => {
    if (pendiente || !dentro || !E || E.C.scroll !== "viento" || RM.matches) return;
    pendiente = true;
    requestAnimationFrame(() => { pendiente = false; const t = performance.now(), vel = (scrollY - y0) / Math.max(16, t - t0); y0 = scrollY; t0 = t;
      const amp = gsap.utils.clamp(-16, 16, vel * 9);
      [...E.ramas, ...(E.arco ? [E.arco] : [])].forEach((r) => { if (!r.op) return; [...todas(r, "hojas"), ...todas(r, "flores")].forEach((n, i) => {
        gsap.to(n.viento, { rotation: amp * (0.5 + (i % 4) * 0.2), svgOrigin: "0 0", duration: 0.3, overwrite: true,
          onComplete: () => gsap.to(n.viento, { rotation: 0, svgOrigin: "0 0", duration: 1.6, ease: "elastic.out(1, .35)" }) }); }); }); });
  }, { passive: true });

  if (!((E ? E.A : config().arco) && stage)) { listo = true; ver(); }
  // Para las sondas de QA: estado de cada rama (sin tocar nada).
  window.MacaRamas = { estado: () => E && { arco: !!E.arco, arcoVisible: !!(E.arco && E.arco.visible), dentro,
    ramas: [...E.ramas, ...(E.arco ? [E.arco] : [])].map((r) => ({ lado: r.lado, op: r.op, progreso: +r.tl.progress().toFixed(3) })) } };
})();
