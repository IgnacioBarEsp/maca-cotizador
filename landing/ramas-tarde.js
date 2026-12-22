// Ramas de Atardecer (tanda 2, #195). Ignacio (10 dic) eligió: gerberas (C), colores del atardecer (B), desde abajo (A) y,
// al salir, las hojas caen (C); en el celular la rama abraza el arco del héroe (C) y, cuando el arco ya no se ve, crecen
// las ramas de las orillas, más grandes que antes.
// Estilos internos (#118): <html data-ramas-flor="rosa" data-ramas-color="tinta" data-ramas-lugar="centro"
// data-ramas-salida="regresa" data-ramas-sombra="no">; con data-ramas="casa" quedan las ramas de antes.
// Rendimiento (21 dic): el mismo dibujo, con las mismas semillas, curvas y tiempos, va en <canvas>. Antes eran unas 2 000
// piezas SVG que el navegador recalculaba una por una mientras crecían (en el S21, el scroll bajaba a 17 cuadros por
// segundo). Ahora cada rama es una sola imagen que solo se redibuja mientras se mueve, y ya no usa GSAP. Este archivo se
// edita a mano: el generador privado de la tanda 2 (portar.mjs) ya no lo produce.
(() => {
  const CFG = {"base":{"col":{"tallo":"#7B5E57","hoja1":"#8C9A76","hoja2":"#A3A98A","hoja3":"#C9B48C","nervio":"rgba(255, 248, 240, .5)","petalo":"#F7E3DA","borde":"rgba(132, 82, 90, .25)","tinte":"#F2C9A8","nucleo":"#C9A227","boton":"#D98E98","rosa1":"#D98E98","rosa2":"#EBB9B9","bordeRosa":"rgba(120, 50, 60, .25)","ligula1":"#F2C9A8","ligula2":"#EBB9B9","ojo":"#7A5A3A"},"flor":"gerbera","gen":{"hijas0":0.16,"xmax":96,"xmaxH":128,"abre":0.35},"salida":"cae","scroll":"viento","dur":2.4,"sombra":{"dx":-14,"dy":18,"blur":2.6,"op":0.3}},"movil":{"opMovil":0.5,"gen":{"flor":1.25},"arco":{"soloMovil":true,"relevo":true,"op":0.92,"flor":0.85,"hoja":1,"izquierda":0.58,"derecha":0.3,"sombra":{"dx":2.5,"dy":4,"blur":1.6,"op":0.22}}},"variantes":{"flor":{"rosa":{"flor":"rosa"}},"color":{"tinta":{"col":{"tallo":"#84525A","hoja1":"#84525A","hoja2":"#9A6A70","hoja3":"#B48A8E","nervio":"rgba(255, 241, 230, .45)","petalo":"#FFF1E6","borde":"rgba(132, 82, 90, .35)","tinte":"#F3D27A","nucleo":"#84525A","boton":"#C98A94","rosa1":"#D98E98","rosa2":"#EBB9B9","bordeRosa":"rgba(120, 50, 60, .25)","ligula1":"#F2C9A8","ligula2":"#EBB9B9","ojo":"#7A5A3A"}}},"lugar":{"centro":{"lados":{"l":{"gen":{"alto":0.5}},"r":{"vbW":440,"gen":{"alto":0.92,"inclina":0.34,"recto":0.05,"xmax":260,"xmaxH":420,"hijas0":0.2,"abre":0.3}}}}},"salida":{"regresa":{"salida":"regresa","scroll":"casa"}},"sombra":{"no":{"sombra":null}}}};
  const raiz = document.documentElement;
  if (raiz.dataset.ramas === "casa" || !document.querySelector(".atmo-botanical")) return;
  const RM = matchMedia("(prefers-reduced-motion: reduce)"), MOVIL = matchMedia("(max-width: 679px)");
  const f = (v) => (+v).toFixed(1);
  const suave = (P) => { let d = ""; for (let i = 0; i < P.length - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    d += " C " + [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]].map(f).join(" "); } return d; };
  const contorno = (P, w0, w1) => { const L = [], R = [], n = P.length;
    for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
      L.push([P[i][0] - (dy / m) * w, P[i][1] + (dx / m) * w]); R.push([P[i][0] + (dy / m) * w, P[i][1] - (dx / m) * w]); }
    const Rr = R.reverse(); return "M " + f(L[0][0]) + " " + f(L[0][1]) + suave(L) + " L " + f(Rr[0][0]) + " " + f(Rr[0][1]) + suave(Rr) + " Z"; };

  // La configuración de hoy: la elegida, más la del celular y las variantes internas que pida <html>.
  const config = () => {
    const d = raiz.dataset, V = CFG.variantes;
    let c = { ...CFG.base, col: { ...CFG.base.col }, gen: { ...CFG.base.gen } };
    const mezcla = (x) => { if (x) c = { ...c, ...x, col: { ...c.col, ...(x.col || {}) }, gen: { ...c.gen, ...(x.gen || {}) } }; };
    mezcla(V.flor[d.ramasFlor]); mezcla(V.color[d.ramasColor]); mezcla(V.lugar[d.ramasLugar]); mezcla(V.salida[d.ramasSalida]); mezcla(V.sombra[d.ramasSombra]);
    // Ronda 2. El escritorio conserva las gerberas y la sombra del arco original.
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

  // Curvas de tiempo (las mismas que daba GSAP: power1, power2, sine y back).
  const PI = Math.PI, corta = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const sale1 = (p) => 1 - (1 - p) * (1 - p), sale2 = (p) => 1 - (1 - p) ** 3, seno = (p) => (1 - Math.cos(PI * p)) / 2;
  const rebote = (o) => (p) => { const q = p - 1; return q * q * ((o + 1) * q + o) + 1; };
  const rebHoja = rebote(1.5), rebRosa = rebote(1.7), rebLigula = rebote(1.8), rebCentro = rebote(2);
  const azar = (a, b) => a + Math.random() * (b - a);

  // Piezas. La hoja nace como botón y se abre: sus puntos de control van de BOTON a HOJA.
  const BOTON = [1.6, -1.6, 4.4, -1.8, 6.5, -0.3, 4.4, 1.4, 1.6, 1.4, 0, 0], HOJA = [6, -7.5, 17, -9, 30, -1, 18, 6.5, 6, 6, 0, 0];
  const LIGULA = [0, -3.2, 1.9, -3.6, 2.3, -12.2, 0, -14.2, -2.3, -12.2, -1.9, -3.6, 0, -3.2];
  const NERVIO = new Path2D("M 1 0 Q 14 -1.2 27 -1"), HOJA_ABIERTA = new Path2D("M 0 0 C 6 -7.5 17 -9 30 -1 C 18 6.5 6 6 0 0 Z");
  const CAPULLO = new Path2D("M 0 0 C -6 -3 -6.5 -12 0 -16.5 C 6.5 -12 6 -3 0 0 Z"), PETALO_ROSA = new Path2D("M 0 -1 C -7.5 -3 -9.5 -11 -3.5 -15.5 C -4.5 -9.5 -2.5 -4.5 0 -1 Z");
  const SEPALO = new Path2D("M 0 0 C 2.2 -2 6 -2.4 8.5 -0.6 C 5.5 1.2 2.2 1.2 0 0 Z");
  const GIROS = Array.from({ length: 16 }, (_, k) => [Math.cos((k * PI) / 8), Math.sin((k * PI) / 8)]);
  const ligula = (c, k, e) => { const [co, se] = GIROS[k], X = (i) => e * (co * LIGULA[i] - se * LIGULA[i + 1]), Y = (i) => e * (se * LIGULA[i] + co * LIGULA[i + 1]);
    c.moveTo(X(0), Y(0)); c.bezierCurveTo(X(2), Y(2), X(4), Y(4), X(6), Y(6)); c.bezierCurveTo(X(8), Y(8), X(10), Y(10), X(12), Y(12)); c.closePath(); };
  const GERBERA = new Path2D(); GIROS.forEach((_, k) => ligula(GERBERA, k, 1));

  // El eje de un tallo en puntos seguidos, con su largo acumulado y su grosor: sirve para dibujarlo a medio crecer.
  const eje = (P, w0, w1) => { const M = [], n = P.length; let largo = 0, ax, ay;
    for (let i = 0; i < n - 1; i++) { const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6, c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      for (let j = i ? 1 : 0; j <= 6; j++) { const u = j / 6, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
        const x = a * p1[0] + b * c1x + c * c2x + d * p2[0], y = a * p1[1] + b * c1y + c * c2y + d * p2[1];
        if (M.length) largo += Math.hypot(x - ax, y - ay); ax = x; ay = y; M.push({ x, y, l: largo, w: (w0 + (w1 - w0) * ((i + u) / (n - 1))) / 2 }); } }
    M.forEach((m, i) => { const a = M[Math.max(0, i - 1)], b = M[Math.min(M.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, h = Math.hypot(dx, dy) || 1; m.nx = (-dy / h) * m.w; m.ny = (dx / h) * m.w; });
    return { M, largo }; };

  // Prepara una rama generada: colores, momento de cada pieza y caja que ocupa (con cualquier giro de sus hojas).
  const preparar = (R, col, flor, D) => {
    const k = D / R.T, caja = [1e9, 1e9, -1e9, -1e9]; let fin = 0;
    const ocupa = (x, y, r) => { caja[0] = Math.min(caja[0], x - r); caja[1] = Math.min(caja[1], y - r); caja[2] = Math.max(caja[2], x + r); caja[3] = Math.max(caja[3], y + r); };
    const ramas = R.ramas.map((b) => { b.P.forEach((p) => ocupa(p[0], p[1], b.w0 + 2)); const t = b.t0 * k, dur = b.dur * k; fin = Math.max(fin, t + dur);
      return { t, dur, nivel: b.nivel, ...eje(b.P, b.w0, b.w1), tapa: (b.w0 + 3) / 2, entero: new Path2D(contorno(b.P, b.w0, b.w1)) }; });
    const hojas = R.hojas.map((h) => { ocupa(h.x, h.y, 33 * h.s); fin = Math.max(fin, h.t * k + 0.85);
      return { x: h.x, y: h.y, rot: h.ang, s: h.s, t: h.t * k, giro: (-h.lado * 55 * PI) / 180, color: h.tono < 0.5 ? col.hoja1 : h.tono < 0.85 ? col.hoja2 : col.hoja3 }; });
    // La gerbera mira al frente con un giro al azar; la rosa mira hacia donde iba su rama (+90°: se dibuja hacia arriba).
    const flores = R.flores.map((x) => { ocupa(x.x, x.y, 18 * x.s); fin = Math.max(fin, x.t * k + (flor === "rosa" ? 1.43 : 0.975));
      return { x: x.x, y: x.y, rot: flor === "gerbera" ? (x.giro * PI) / 180 : x.ang + PI / 2, s: x.s, t: x.t * k, abre: ((x.abierta ? 30 : 12) * PI) / 180,
        color: flor === "rosa" ? (x.tono < 0.5 ? col.rosa1 : col.rosa2) : x.tono < 0.5 ? col.ligula1 : col.ligula2 }; });
    return { ramas, hojas, flores, col, flor, fin, caja };
  };

  // Un cuadro: la rama en el segundo t de su crecimiento; q es el segundo de la caída (o null). Cada pieza va en su lugar
  // fijo > caída > crecer. Primero tallos, luego hojas y al final flores.
  const pintar = (c, B, d, t, q) => {
    const { col } = d;
    c.setTransform(...B); c.globalAlpha = 1; c.fillStyle = col.tallo;
    for (const b of d.ramas) {
      let u = corta((t - b.t) / b.dur); u = b.nivel ? sale1(u) : seno(u);
      if (q !== null) u *= 1 - corta((q - 0.55 + b.nivel * 0.12) / 0.9) ** 3;
      if (u <= 0) continue;
      if (u >= 1) { c.fill(b.entero); continue; }
      const M = b.M, hasta = Math.min(b.largo, u * b.largo + b.tapa); let n = 1; while (n < M.length - 1 && M[n].l < hasta) n++;
      const a = M[n - 1], z = M[n], v = corta((hasta - a.l) / (z.l - a.l || 1)), en = (k) => a[k] + (z[k] - a[k]) * v, x = en("x"), y = en("y"), nx = en("nx"), ny = en("ny");
      c.beginPath(); c.moveTo(M[0].x + M[0].nx, M[0].y + M[0].ny); for (let i = 1; i < n; i++) c.lineTo(M[i].x + M[i].nx, M[i].y + M[i].ny);
      c.lineTo(x + nx, y + ny); c.lineTo(x - nx, y - ny); for (let i = n - 1; i >= 0; i--) c.lineTo(M[i].x - M[i].nx, M[i].y - M[i].ny); c.closePath(); c.fill();
    }
    const lugar = (n) => { c.setTransform(...B); c.translate(n.x, n.y); c.rotate(n.rot); c.scale(n.s, n.s);
      if (q === null) return true; const p = corta((q - n.az) / n.cae) ** 2; if (p >= 1) return false;
      c.globalAlpha = 1 - p; c.translate(n.cx * p, n.cy * p); c.rotate(n.cr * p); return true; };
    c.lineCap = "round";
    for (const h of d.hojas) {
      const s = t - h.t; if (s <= 0 || !lugar(h)) continue;
      const g = rebHoja(corta(s / 0.75)), e = 0.15 + 0.85 * g, m = sale2(corta((s - 0.05) / 0.7)), alfa = c.globalAlpha;
      if (g !== 1) c.rotate(h.giro * (1 - g)); c.scale(e, e); c.fillStyle = h.color;
      if (m >= 1) c.fill(HOJA_ABIERTA); else { const P = BOTON.map((v, i) => v + (HOJA[i] - v) * m); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(P[0], P[1], P[2], P[3], P[4], P[5]); c.bezierCurveTo(P[6], P[7], P[8], P[9], 0, 0); c.closePath(); c.fill(); }
      const o = 0.55 * sale1(corta((s - 0.35) / 0.5)); if (o > 0) { c.globalAlpha = alfa * o; c.strokeStyle = col.nervio; c.lineWidth = 0.8; c.stroke(NERVIO); c.globalAlpha = alfa; }
    }
    for (const x of d.flores) {
      const s = t - x.t; if (s <= 0 || !lugar(x)) continue;
      if (d.flor === "rosa") {
        const e = rebRosa(corta(s / 0.7)); c.scale(e, e); c.lineWidth = 0.6; c.strokeStyle = col.bordeRosa; c.fillStyle = col.hoja1;
        [-1, 1].forEach((sg) => { c.save(); c.rotate(((sg > 0 ? -70 : -110) * PI) / 180); c.scale(1, sg); c.fill(SEPALO); c.restore(); });
        c.fillStyle = col.rosa2; [-1, 1].forEach((sg, i) => { c.save(); c.rotate(sg * x.abre * sale2(corta((s - 0.45 - i * 0.08) / 0.9))); c.scale(sg, 1); c.fill(PETALO_ROSA); c.stroke(PETALO_ROSA); c.restore(); });
        c.fillStyle = x.color; c.fill(CAPULLO); c.stroke(CAPULLO); continue;
      }
      c.fillStyle = x.color;
      if (s >= 0.975) c.fill(GERBERA); else { c.beginPath(); for (let k = 0; k < 16; k++) { const e = rebLigula(corta((s - k * 0.025) / 0.6)); if (e > 0) ligula(c, k, e); } c.fill(); }
      const r1 = 4.4 * rebCentro(corta((s - 0.15) / 0.5)), r2 = 2.4 * rebCentro(corta((s - 0.3) / 0.45));
      if (r1 > 0) { c.fillStyle = col.tinte; c.beginPath(); c.arc(0, 0, r1, 0, 2 * PI); c.fill(); }
      if (r2 > 0) { c.fillStyle = col.ojo || col.nucleo; c.beginPath(); c.arc(0, 0, r2, 0, 2 * PI); c.fill(); }
    }
    c.globalAlpha = 1;
  };

  // Una rama viva: su lienzo, su opacidad (--rama-op en r.svg, que en las orillas es la caja .atmo-botanical) y su reloj:
  // t avanza con ritmo (1 crece, −1.7 regresa, 0 quieta) y q es la caída. r.escala dice cómo pasar del dibujo a píxeles CSS.
  const nueva = (o) => ({ t: 0, ritmo: 0, q: null, finQ: 0, op: 0, opHoy: 0, cambioOp: null, despierta: false, holgura: 0, alRegresar: false, ...o, ctx: o.lienzo.getContext("2d") });
  const ponOp = (r, v) => { if (v === r.opHoy) return; r.opHoy = v; r.svg.style.setProperty("--rama-op", String(+v.toFixed(3))); };
  const llevaOp = (r, a, dur, espera = 0, curva = sale1, fin = null) => { r.cambioOp = { de: null, a, dur, t: -espera, curva, fin }; };
  // El lienzo cubre solo lo que ocupa la rama; al caer las hojas crece por la holgura. Apagada, no guarda ningún píxel.
  const ajustar = (r) => {
    const k = r.escala && r.escala(); if (!k || !r.despierta) return false;
    const [x0, y0, x1, y1] = r.d.caja, { s, ox, oy, espejo } = k, S = r.sombra, m = r.holgura * s + (S ? S.blur * 3 + Math.max(Math.abs(S.dx), Math.abs(S.dy)) : 0) + 2;
    const izq = Math.floor((espejo ? ox - x1 * s : ox + x0 * s) - m), arr = Math.floor(oy + y0 * s - m), ancho = Math.ceil((x1 - x0) * s + 2 * m) + 1, alto = Math.ceil((y1 - y0) * s + 2 * m) + 1;
    const D = Math.min(window.devicePixelRatio || 1, r.maxD), L = r.lienzo, W = Math.round(ancho * D), H = Math.round(alto * D);
    if (L.width !== W) L.width = W; if (L.height !== H) L.height = H;
    if (S) { r.aparte ||= document.createElement("canvas"); r.aparte.width = W; r.aparte.height = H; r.ctxAparte = r.aparte.getContext("2d"); }
    L.style.cssText = "position:absolute;pointer-events:none;left:" + izq + "px;top:" + arr + "px;width:" + ancho + "px;height:" + alto + "px";
    r.D = D; r.B = [(espejo ? -s : s) * D, 0, 0, s * D, (ox - izq) * D, (oy - arr) * D]; r.listo = true; return true;
  };
  const dibujar = (r) => {
    if (!r.despierta || (!r.listo && !ajustar(r))) return;
    const S = r.sombra, c = S ? r.ctxAparte : r.ctx, L = r.lienzo;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, L.width, L.height); pintar(c, r.B, r.d, r.t, r.q);
    if (S) { const v = r.ctx; v.clearRect(0, 0, L.width, L.height); v.shadowColor = "rgba(58, 34, 40, " + S.op + ")"; v.shadowBlur = 2 * S.blur * r.D; v.shadowOffsetX = S.dx * r.D; v.shadowOffsetY = S.dy * r.D; v.drawImage(r.aparte, 0, 0); }
  };
  const dormir = (r, si) => { r.despierta = !si; if (!si) return; r.ritmo = 0; r.cambioOp = null; r.listo = false; r.lienzo.width = r.lienzo.height = 0; if (r.aparte) r.aparte.width = r.aparte.height = 0; };
  const vivas = () => (E ? [...E.ramas, ...(E.arco ? [E.arco] : [])] : []);

  // Un solo reloj para todas: avanza mientras algo se mueve y se detiene solo. A lo más unos 120 cuadros por segundo.
  let raf = 0, antes = 0;
  const mueve = (r) => r.despierta && (r.ritmo || r.q !== null || r.cambioOp);
  const cuadro = (ahora) => {
    raf = 0; const paso = ahora - antes; if (antes && paso < 7) { raf = requestAnimationFrame(cuadro); return; }
    const dt = antes ? Math.min(paso, 100) / 1000 : 1 / 60; antes = ahora;
    for (const r of vivas()) { if (!mueve(r)) continue; let cambia = !r.listo;
      if (r.ritmo) { cambia = true; r.t = Math.max(0, Math.min(r.d.fin, r.t + dt * r.ritmo));
        if (r.ritmo > 0 && r.t >= r.d.fin) r.ritmo = 0; else if (r.ritmo < 0 && r.t <= 0) { r.op = 0; ponOp(r, 0); dormir(r, true); continue; } }
      if (r.q !== null) { cambia = true; r.q += dt; if (r.q >= r.finQ) { r.q = null; r.t = 0; r.holgura = 0; ponOp(r, 0); dormir(r, true); continue; } }
      if (cambia) dibujar(r);
      const o = r.cambioOp; if (o) { o.t += dt; if (o.t >= 0) { o.de ??= r.opHoy; ponOp(r, o.de + (o.a - o.de) * o.curva(corta(o.t / o.dur))); if (o.t >= o.dur) { r.cambioOp = null; o.fin?.(); } } } }
    if (vivas().some(mueve)) raf = requestAnimationFrame(cuadro); else antes = 0;
  };
  const andar = () => { if (!raf) { antes = 0; raf = requestAnimationFrame(cuadro); } };

  // Las ramas de las orillas: una por cada .atmo-botanical de la casa, que sigue moviéndolas con el scroll. El tamaño de la
  // caja lo avisa el navegador (ResizeObserver): nunca se le pide medir a media carga.
  const tamanos = new ResizeObserver((es) => es.forEach((e) => { const r = E && E.ramas.find((x) => x.svg === e.target); if (!r || !e.contentRect.width) return;
    r.w = e.contentRect.width; r.h = e.contentRect.height; r.listo = false; dibujar(r); }));
  const montar = () => {
    const C = config();
    const ramas = [...document.querySelectorAll("div.atmo-botanical")].map((svg) => {
      const lado = svg.classList.contains("atmo-botanical-right") ? "r" : "l";
      const L = (C.lados && C.lados[lado]) || {}, vbW = L.vbW || 220, vbH = L.vbH || 760;
      const lienzo = document.createElement("canvas"); lienzo.width = lienzo.height = 0; svg.replaceChildren(lienzo); svg.style.setProperty("--rama-op", "0");
      const R = generar(L.semilla ?? (lado === "r" ? 20261210 : 7151), vbH, { ...(C.gen || {}), ...(L.gen || {}) });
      const r = nueva({ svg, lienzo, lado, maxD: 2, d: preparar(R, C.col, C.flor, C.dur ?? 2.4) });
      // Como un viewBox pegado abajo y a su orilla; la derecha es la misma rama en espejo.
      r.escala = () => { if (!r.w) return null; const s = Math.min(r.w / vbW, r.h / vbH); return { s, ox: lado === "r" ? r.w : 0, oy: r.h - vbH * s, espejo: lado === "r" }; };
      return r;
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
    // La caja mide lo mismo que el héroe y contiene el lienzo («contain»): lo que sobresale no ensancha la página.
    const svg = document.createElement("div"), lienzo = document.createElement("canvas"); svg.className = "rama-arco"; svg.setAttribute("aria-hidden", "true"); lienzo.width = lienzo.height = 0;
    svg.style.cssText = "position:absolute;left:0;top:0;width:" + W + "px;height:" + H + "px;contain:layout style;pointer-events:none;z-index:0;opacity:var(--rama-op,0)";
    svg.append(lienzo); (stage.querySelector(".hero-floor-shadow") || bd).after(svg);
    const S = A.sombra && { dx: 2.5, dy: 4, blur: 1.6, op: 0.22, ...A.sombra };
    return nueva({ svg, lienzo, lado: "a", W, maxD: 3, sombra: S, d: preparar(R, C.col, C.flor, A.dur ?? 2.8), escala: () => ({ s: 1, ox: 0, oy: 0, espejo: false }) });
  };

  // Salida «cae»: las hojas y flores se sueltan y caen girando; los tallos se recogen hacia su base. Toda la rama queda
  // apagada a los 1.55 s, aunque alguna hoja siga cayendo (en el celular la luz cambia medio segundo después del toque).
  const caer = (r) => {
    r.finQ = 1.55;
    [...r.d.hojas, ...r.d.flores].forEach((n) => { n.az = azar(0, 0.55); n.cy = azar(140, 300); n.cx = azar(-40, 40); n.cr = (azar(-160, 160) * PI) / 180; n.cae = azar(1.1, 1.7); });
    r.q = 0; r.ritmo = 0; r.holgura = 200; r.listo = false; llevaOp(r, 0, 0.4, 1.15, (p) => p * p); andar();
  };

  // «listo»: en el celular se espera a saber si el arco se ve, para que las orillas no empiecen a crecer al abrir arriba.
  let E = null, dentro = null, visibleArco = false, listo = false;
  const opMax = () => { const v = document.body.dataset.activeView || "home", sutil = v === "como-pedir" || v === "nosotras";
    const base = MOVIL.matches ? (E.C.opMovil ?? 0.36) : (E.C.opWeb ?? 0.68); return sutil ? base * 0.8 : base; };
  // Cada rama crece la primera vez que se ve en Atardecer; si ya creció, solo vuelve a encenderse. Si vuelve a Atardecer
  // mientras caía, crece otra vez desde la base (los tallos ya se estaban recogiendo).
  const enciende = (r, op) => {
    if (r.q !== null) { r.q = null; r.t = 0; r.holgura = 0; r.listo = false; ponOp(r, 0); }
    dormir(r, false); r.op = op; r.cambioOp = null;
    if (RM.matches) { r.t = r.d.fin; r.ritmo = 0; } else if (r.t < r.d.fin) r.ritmo = 1;
    if (r.t > 0) llevaOp(r, op, 0.5); else ponOp(r, op);
    dibujar(r); andar(); };
  const atenua = (r) => { r.op = 0; llevaOp(r, 0, 0.5, 0, sale1, () => { if (r.op) return; if (r.ritmo > 0) r.t = r.d.fin; dormir(r, true); }); andar(); };
  const sale = (r) => {
    r.op = 0; if (r.q !== null) return;
    if (RM.matches || r.t === 0 || !r.despierta) { r.t = 0; ponOp(r, 0); dormir(r, true); return; }
    // «regresa» se apaga al mismo tiempo que «cae», aunque le falte un poco por recogerse.
    if (E.C.salida === "regresa") { r.ritmo = -(E.C.velSalida ?? 1.7); llevaOp(r, 0, 0.4, 1.15, (p) => p * p); andar(); } else caer(r);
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
  // Las ramas se arman la primera vez que se llega a Atardecer: ya es un cálculo de pocos milisegundos.
  const construir = () => { if (E) return; E = montar(); E.ramas.forEach((r) => tamanos.observe(r.svg)); ponerArco(); };
  const ver = () => { if (!listo) return; const on = document.body.dataset.atmosphere === "atardecer"; if (on && !E) construir(); if (on || dentro) aplicar(); else dentro = false; };
  const ponerArco = () => { if (E && E.A && !E.arco && visibleArco) { E.arco = hacerArco(E); if (E.arco) E.arco.visible = true; } };
  const desmontar = () => { if (!E) return; tamanos.disconnect(); if (E.arco) E.arco.svg.remove(); E = null; };
  const rehacer = () => { if (!E) return; desmontar(); dentro = null; construir(); listo = true; ver(); };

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
    // Con otro zoom u otra pantalla cambian los píxeles por punto: el lienzo se vuelve a dibujar para no verse borroso.
    if (E) [...E.ramas, E.arco].forEach((r) => { if (r && r.listo && r.D !== Math.min(window.devicePixelRatio || 1, r.maxD)) { r.listo = false; dibujar(r); } });
    if (!E || !E.arco || !stage || stage.clientWidth === E.arco.W || !stage.clientWidth) return;
    E.arco.svg.remove(); E.arco = null; ponerArco(); if (dentro) aplicar(); }, 250); });

  if (!(config().arco && stage)) { listo = true; ver(); }
  // Para las sondas de QA: estado de cada rama (sin tocar nada).
  window.MacaRamas = { estado: () => E && { arco: !!E.arco, arcoVisible: !!(E.arco && E.arco.visible), dentro,
    ramas: vivas().map((r) => ({ lado: r.lado, op: r.op, progreso: +(r.t / r.d.fin).toFixed(3) })) } };
})();
