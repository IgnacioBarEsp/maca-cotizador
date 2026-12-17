// K-30 G (tanda 2, aprobada por Ignacio el 8 dic) · El arco del cielo como control de luz (cabecera y Ajustes).
// Se genera desde el demo en vivo de la tanda 2 (portar.mjs); no se edita a mano. Los estilos están en tanda-2.css.
// Ignacio (9 dic, «Luz C tanto en web como celular»): el camino es una línea recta (Día, Atardecer y Noche de
// izquierda a derecha y el nido de Madrugada al final), con las mismas funciones; al pasar a Madrugada la luna hace
// el «Pop!» de la píldora vieja: sale del final de la línea con un cuello que se estira, se aprieta y se suelta.
// - Tocar el sol o la luna: pasa a la luz siguiente. Tocar cualquier punto del arco: va a la luz más cercana.
//   El orbe viaja junto con el cielo del fondo (mismo tiempo y mismo camino): si el cielo da la vuelta por la derecha,
//   la luna se oculta bajo el horizonte del arco y el sol sale por la izquierda.
// - Arrastrar: el orbe sigue al dedo, cambia de color y rueda sobre sí mismo; al soltar cae en la luz más cercana
//   con la inercia del gesto. Regresar al punto de partida no cambia nada. Liga en los extremos, gota con la velocidad.
// - Madrugada (huevo): en Noche, jalar la luna hacia la derecha, más allá del final del arco, carga el aro (Ignacio,
//   9 dic: en el celular la luna es muy chica para sostenerla quieta). Sostenerla quieta 1.5 s también sirve. Si se
//   suelta antes, el aro se desenrolla y se queda en Noche. Al completarse: aro lleno, se agacha, «pop» con onda y
//   chispas, y rebota en el horizonte hacia su nido con el mismo ángulo con que el arco baja, más un rebotito al caer.
//   De regreso (Ignacio, 9 dic): en Madrugada, jalar la luna a la derecha desde su nido la estira como liga y carga el
//   aro igual; al llenarse rebota de vuelta al final del arco (Noche). Jalarla a la izquierda la saca al arco.
(() => {
  const NOMBRE = { dia: "Día", atardecer: "Atardecer", noche: "Noche", madrugada: "Madrugada" };
  const SIGUIENTE = { dia: "atardecer", atardecer: "noche", noche: "dia", madrugada: "dia" };
  const ORDEN = ["dia", "atardecer", "noche"];
  const PARADAS = ["dia", "atardecer", "noche", "madrugada"];
  const ANCHO = 148;
  // Variante interna (Ignacio, 9 dic; issue #118): <html data-luz-control="arco"> devuelve el arco de K-30 G en la web.
  // En el celular (menos de 560 px al cargar) siempre es la línea recta.
  const ARCO = document.documentElement.dataset.luzControl === "arco" && window.matchMedia("(min-width: 560px)").matches;
  const P0 = ARCO ? [12, 32] : [12, 24];
  const C = ARCO ? [58, -6] : [58, 24]; // línea recta (9 dic): el control de la curva queda sobre la línea
  const P2 = ARCO ? [104, 32] : [104, 24];
  const NIDO = ARCO ? [136, 30] : [136, 24];
  // El brinco al nido rebota en el horizonte: sale con el ángulo con que el arco llega a P2 (reflejado) y cae en el nido.
  // Con x lineal en el tiempo es una parábola, como una pelota; sube unos 7 px, menos que el arco, como un rebote.
  const X_PARADA = [12, 58, 104, 136]; // x de cada parada en el camino combinado: arco (12, 58, 104) y nido (136)
  const paradaCercana = (X) => X_PARADA.reduce((m, v, i) => (Math.abs(X - v) < Math.abs(X - X_PARADA[m]) ? i : m), 0);
  const REBOTE = ARCO ? [(P2[0] + NIDO[0]) / 2, P2[1] - ((NIDO[0] - P2[0]) / 2) * ((P2[1] - C[1]) / (P2[0] - C[0]))]
    : [(P2[0] + NIDO[0]) / 2, P2[1] - 1]; // recta: el brinco va casi a ras; el «Pop!» lo dibuja el cuello
  const CARGA_MS = 900; // jalar la luna más allá del final del arco llena el aro en este tiempo
  const SPAN = P2[0] - P0[0];
  const RADIO = 12;
  const HOLD_MS = 560;
  const TOQUE_MS = 220; // más que esto sobre la luna en Noche ya es «sostener», no un toque
  const AVISO_MS = 110; // el aro y el agacharse empiezan después de esto, para que un toque rápido no se vea
  const MOVER_PX = 6;
  const STOP = { dia: 0.25, atardecer: 0.52, noche: 0.8, madrugada: 0.87 };
  const PALETA = {
    dia: ["#FFFDF0", "#FFF6C8", "#F7E7A8"],
    atardecer: ["#FFE9C4", "#F7B66E", "#E0794D"],
    noche: ["#FFFFFF", "#E6ECF3", "#C5D1DE"],
    madrugada: ["#FFF6EC", "#F3CDBB", "#E8A084"],
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const suave = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const reducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const punto = (t) => {
    const u = 1 - t;
    return [u * u * P0[0] + 2 * u * t * C[0] + t * t * P2[0], u * u * P0[1] + 2 * u * t * C[1] + t * t * P2[1]];
  };
  const angulo = (t) => Math.atan2(2 * (1 - t) * (C[1] - P0[1]) + 2 * t * (P2[1] - C[1]), 2 * (1 - t) * (C[0] - P0[0]) + 2 * t * (P2[0] - C[0]));
  const brinco = (u) => {
    const v = 1 - u;
    return [v * v * P2[0] + 2 * v * u * REBOTE[0] + u * u * NIDO[0], v * v * P2[1] + 2 * v * u * REBOTE[1] + u * u * NIDO[1]];
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mezcla = (a, b, k) => { const x = hex(a); const y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(", ")})`; };
  const mezclaPaleta = (a, b, k) => PALETA[a].map((c, i) => mezcla(c, PALETA[b][i], clamp(k, 0, 1)));
  const coloresArco = (t) => {
    const tt = clamp(t, 0, 1);
    return tt <= 0.5 ? mezclaPaleta("dia", "atardecer", tt * 2) : mezclaPaleta("atardecer", "noche", (tt - 0.5) * 2);
  };
  const superficieArco = (t) => ({ crat: suave(0.62, 0.96, t), manchas: 1 - suave(0.25, 0.6, t) });
  const liga = (o) => (8 / SPAN) * (1 - Math.exp(-(o * SPAN) / 42));
  const conLiga = (t) => (t < 0 ? -liga(-t) : t > 1 ? 1 + liga(t - 1) : t);
  const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

  const estado = () => {
    const l = document.body.dataset.atmosphere || "dia";
    return l === "noche" && document.documentElement.dataset.fase === "madrugada" ? "madrugada" : l;
  };
  const radio = (l) => document.querySelector(`[data-atmosphere-option="${l}"]`)?.click();
  // La luz pedida, no la que se ve (9 dic): mientras el cielo viaja, la página todavía muestra la luz anterior. Con gestos
  // seguidos (Madrugada → Atardecer → Noche en menos de un segundo) «Noche» solo quitaba la fase de Madrugada y el
  // cielo terminaba en Atardecer. La elección de luz-de-tarde.js ya está en getState() antes de que llegue la luz.
  const pedido = () => {
    const s = window.MacaAtmosphere?.getState?.();
    if (!s?.atmosphere) return estado();
    return s.atmosphere === "noche" && s.phase === "madrugada" ? "madrugada" : s.atmosphere;
  };
  const ir = (luz) => {
    const A = window.MacaAtmosphere;
    const ahora = pedido();
    if (luz === ahora) return;
    if (luz === "madrugada") {
      if (ahora !== "noche") { radio("noche"); window.setTimeout(() => A?.setFase?.("madrugada"), 45); } else A?.setFase?.("madrugada");
      return;
    }
    if (luz === "noche" && ahora === "madrugada") { A?.setFase?.(""); return; }
    radio(luz);
  };

  const controles = [];
  let destino = null;
  const objetivo = () => destino || estado();
  const tDe = (luz) => (luz === "madrugada" ? 1 : ORDEN.indexOf(luz) * 0.5);

  function elegir(luz) {
    if (luz !== objetivo()) { destino = luz; ir(luz); }
    pintarTodos();
  }

  // «Pop!» de la píldora vieja (9 dic): al soltarse hacia el nido, un cuello une la luna con el final de la línea, se
  // estira y adelgaza; cuando la luna se aleja ~20 unidades se suelta y regresa de golpe al final de la línea (140 ms).
  const popCuello = (c) => {
    const e = c.el.querySelector(".arco-cuello"); if (!e) return;
    const t0 = performance.now(); let suelto = 0; let finSuelto = 0;
    const f = (ahora) => {
      const [x, y] = c.ultimo || P2;
      const d = x - P2[0];
      if (!suelto && d > 20) { suelto = ahora; finSuelto = Math.max(P2[0], x - RADIO + 1); }
      if (!suelto) {
        const fin = Math.max(P2[0], x - RADIO + 1);
        e.setAttribute("d", `M ${P2[0] - 2} ${P2[1]} L ${fin.toFixed(2)} ${y.toFixed(2)}`);
        e.style.strokeWidth = (9 - Math.min(1, Math.max(0, d) / 20) * 6).toFixed(2);
      } else {
        const r = Math.min(1, (ahora - suelto) / 140); const q = 1 - (1 - r) ** 3;
        e.setAttribute("d", `M ${P2[0] - 2} ${P2[1]} L ${(finSuelto + (P2[0] - 2 - finSuelto) * q).toFixed(2)} ${P2[1]}`);
        e.style.strokeWidth = (3 * (1 - r) + 2).toFixed(2);
        if (r >= 1) { e.setAttribute("d", ""); return; }
      }
      if (ahora - t0 < 1400) window.requestAnimationFrame(f); else e.setAttribute("d", "");
    };
    window.requestAnimationFrame(f);
  };
  const apreton = (c, u) => { if (u >= 0.5 && u < 0.64) { c.sx = 0.82; c.sy = 1.2; } };

  // ---------- Un control ----------
  function crear(enPanel) {
    const el = document.createElement("div");
    el.className = "arco-luz arco-luz-g" + (ARCO ? " arco-es-arco" : "");
    el.setAttribute("role", "radiogroup");
    el.setAttribute("aria-label", "Luz");
    el.innerHTML = `
      <span class="arco-arco">
        <svg viewBox="0 0 ${ANCHO} 40" aria-hidden="true">
          <path class="arco-camino" d="M ${P0} Q ${C} ${P2}"/>
          <path class="arco-brinco" d="M ${P2} Q ${REBOTE} ${NIDO}"/>
          <path class="arco-cuello" d=""/>
          <circle class="arco-nido" cx="${NIDO[0]}" cy="${NIDO[1]}" r="5"/>
          <circle class="arco-marca" cx="${P0[0]}" cy="${P0[1]}" r="1.6"/><circle class="arco-marca" cx="${punto(0.5)[0]}" cy="${punto(0.5)[1]}" r="1.6"/><circle class="arco-marca" cx="${P2[0]}" cy="${P2[1]}" r="1.6"/>
          <g class="arco-estrellas"><circle cx="32" cy="8" r=".9"/><circle cx="82" cy="5" r="1.1"/><circle cx="118" cy="4" r=".8"/><circle cx="145" cy="14" r=".9"/></g>
        </svg>
        ${PARADAS.map((l) => `<button type="button" class="arco-hit" role="radio" data-luz="${l}" aria-label="${NOMBRE[l]}"></button>`).join("")}
        <span class="arco-orbe" aria-hidden="true">
          <svg class="arco-superficie" viewBox="0 0 28 28" aria-hidden="true">
            <g class="arco-manchas"><ellipse cx="17" cy="17.5" rx="3.6" ry="1.9" transform="rotate(-28 17 17.5)"/><circle cx="9" cy="10.5" r=".9"/></g>
            <g class="arco-crateres"><circle cx="10.5" cy="10.5" r="2.6" fill="#D2DCE6" opacity=".72"/><circle cx="17.8" cy="13.8" r="3.4" fill="#C7D3DF" opacity=".62"/><circle cx="11.2" cy="18.6" r="1.9" fill="#D2DCE6" opacity=".66"/><circle cx="16.4" cy="7.4" r="1.3" fill="#D2DCE6" opacity=".58"/></g>
          </svg>
          <span class="arco-aro"></span><span class="arco-onda"></span>
        </span>
        <span class="arco-chispas" aria-hidden="true"></span>
        <span class="arco-tactil" aria-hidden="true"></span>
      </span>
      <span class="arco-nombre" aria-hidden="true"></span>`;
    // RT-C06 (10 dic): el nombre sigue al cielo y pasaba por la luz intermedia; el lector oye el radio marcado.
    const c = {
      el, enPanel,
      arco: el.querySelector(".arco-arco"),
      orbe: el.querySelector(".arco-orbe"),
      sup: el.querySelector(".arco-superficie"),
      manchas: el.querySelector(".arco-manchas"),
      crateres: el.querySelector(".arco-crateres"),
      aro: el.querySelector(".arco-aro"),
      onda: el.querySelector(".arco-onda"),
      chispas: el.querySelector(".arco-chispas"),
      nombre: el.querySelector(".arco-nombre"),
      tactil: el.querySelector(".arco-tactil"),
      t: tDe(estado()), v: 0, nido: estado() === "madrugada",
      sx: 1, sy: 1, giro: 0, dy: 0, alfa: 1, rot: 0, ultimo: null,
      raf: 0, gesto: false, guiado: false, nombreTxt: "",
    };

    // Dibuja el orbe. «pos» puede ser cualquier punto; si no, el arco (t) o el nido. Rueda según lo recorrido.
    c.dibujar = (pos) => {
      const [x, y] = pos || (c.nido ? NIDO : punto(c.t));
      if (c.ultimo) {
        const d = Math.hypot(x - c.ultimo[0], y - c.ultimo[1]);
        if (d > 0.01 && d < 24) c.rot += (x >= c.ultimo[0] ? 1 : -1) * (d / RADIO);
      }
      c.ultimo = [x, y];
      const a = c.giro;
      c.orbe.style.transform = `translate3d(${(x - 12).toFixed(2)}px, ${(y - 12 + c.dy).toFixed(2)}px, 0) rotate(${a.toFixed(3)}rad) scale(${c.sx.toFixed(3)}, ${c.sy.toFixed(3)}) rotate(${(-a).toFixed(3)}rad)`;
      c.orbe.style.opacity = c.alfa < 0.999 ? c.alfa.toFixed(3) : "";
      c.sup.style.transform = `rotate(${c.rot.toFixed(3)}rad)`;
      c.chispas.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    // Colores y superficie guiados por JS (arrastre y viaje); «null» devuelve el control al CSS por luz.
    c.tenir = (pal, sup) => {
      if (!pal) {
        ["--o1", "--o2", "--o3"].forEach((p) => c.orbe.style.removeProperty(p));
        c.manchas.style.opacity = ""; c.crateres.style.opacity = "";
        c.el.classList.remove("is-guiado");
        return;
      }
      c.el.classList.add("is-guiado");
      c.orbe.style.setProperty("--o1", pal[0]); c.orbe.style.setProperty("--o2", pal[1]); c.orbe.style.setProperty("--o3", pal[2]);
      c.manchas.style.opacity = sup.manchas.toFixed(3); c.crateres.style.opacity = sup.crat.toFixed(3);
    };
    // Si un gesto corta un brinco a medio vuelo, la luna queda donde iba (nido o final del arco), no a medias (bug 1, 9 dic).
    c.parar = () => { window.cancelAnimationFrame(c.raf); c.raf = 0; const f = c.alCortar; c.alCortar = null; f?.(); };

    // Resorte por el arco hacia una parada (rebote de la casa: k 180, c 19)
    c.resorte = (tMeta, v0 = 0, alTerminar) => {
      c.parar();
      c.nido = false;
      if (reducido()) { c.t = tMeta; c.v = 0; c.sx = c.sy = 1; c.dibujar(); alTerminar?.(); return; }
      c.v = v0;
      let prev = performance.now();
      const paso = (ahora) => {
        const dt = Math.min(0.032, (ahora - prev) / 1000);
        prev = ahora;
        c.v += (-180 * (c.t - tMeta) - 19 * c.v) * dt;
        c.t += c.v * dt;
        const estira = clamp(Math.abs(c.v * SPAN) / 2200, 0, 0.08);
        c.giro = angulo(clamp(c.t, 0, 1)); c.sx = 1 + estira; c.sy = 1 - estira * 0.65;
        c.dibujar();
        if (Math.abs(c.t - tMeta) < 0.0006 && Math.abs(c.v) < 0.01) {
          c.t = tMeta; c.v = 0; c.sx = c.sy = 1; c.dibujar(); c.raf = 0; alTerminar?.(); return;
        }
        c.raf = window.requestAnimationFrame(paso);
      };
      c.raf = window.requestAnimationFrame(paso);
    };

    // El brinco del huevo: parábola hacia adelante (o de regreso), estirado al salir y aplastado al caer.
    c.brincar = (haciaNido, conPop, alTerminar, rapido = false) => {
      c.parar();
      if (conPop) { pop(c, rapido); if (haciaNido && !rapido && !ARCO && !reducido()) popCuello(c); }
      const fin = () => { c.alCortar = null; c.nido = haciaNido; c.t = 1; c.sx = c.sy = 1; c.dy = 0; c.giro = 0; c.dibujar(); c.raf = 0; alTerminar?.(); };
      if (reducido()) { fin(); return; }
      const DUR = rapido ? 235 : 440;
      const t0 = performance.now();
      const desde = c.desde || [0, 0]; // si se jaló la luna (más allá del arco o desde el nido), sale de donde quedó
      c.desde = null;
      c.nido = false;
      c.alCortar = () => { c.nido = haciaNido; c.t = 1; c.sx = c.sy = 1; c.dy = 0; c.giro = 0; };
      const vuelo = (ahora) => {
        const k = clamp((ahora - t0) / DUR, 0, 1);
        const u = haciaNido ? k : 1 - k;
        const [x1, y1] = brinco(clamp(u - 0.01, 0, 1));
        const [x2, y2] = brinco(clamp(u + 0.01, 0, 1));
        c.giro = Math.atan2(y2 - y1, x2 - x1);
        const estira = 0.14 * (1 - Math.sin(Math.PI * k)) * (k < 0.92 ? 1 : 0);
        c.sx = 1 + estira; c.sy = 1 - estira * 0.7; c.dy = 0;
        const [bx, by] = brinco(u); const w = haciaNido ? (1 - u) * (1 - u) : u * u;
        if (haciaNido && !ARCO) apreton(c, u);
        c.dibujar([bx + desde[0] * w, by + desde[1] * w]);
        if (k < 1) { c.raf = window.requestAnimationFrame(vuelo); return; }
        if (rapido) { fin(); return; }
        c.nido = haciaNido; c.giro = 0;
        let s = -0.16; let sv = 0; let prev = performance.now();
        const asentar = () => c.raf = window.requestAnimationFrame(cae);
        // Al llegar (al nido o al final del arco): un rebotito de 2 px antes de asentarse
        const rebotito = (ahora3) => {
          const kk = clamp((ahora3 - t1) / 170, 0, 1);
          c.sx = c.sy = 1; c.dy = -2.2 * Math.sin(Math.PI * kk);
          c.dibujar();
          if (kk < 1) { c.raf = window.requestAnimationFrame(rebotito); return; }
          prev = performance.now(); asentar();
        };
        const t1 = performance.now();
        const cae = (ahora2) => {
          const dt = Math.min(0.032, (ahora2 - prev) / 1000); prev = ahora2;
          sv += (-620 * s - 15 * sv) * dt; s += sv * dt;
          c.sx = 1 - s * 0.9; c.sy = 1 + s; c.dy = -s * 6;
          c.dibujar();
          if (Math.abs(s) < 0.002 && Math.abs(sv) < 0.05) { fin(); return; }
          c.raf = window.requestAnimationFrame(cae);
        };
        c.raf = window.requestAnimationFrame(rebotito);
      };
      c.raf = window.requestAnimationFrame(vuelo);
    };

    escuchar(c);
    return c;
  }

  // Nombre con fundido: el que sale se desvanece y el que entra aparece, sin golpe.
  function ponerNombre(c, txt, rapido) {
    if (c.nombreTxt === txt) return;
    c.nombreTxt = txt;
    const dur = rapido ? 150 : 280;
    c.nombre.querySelectorAll(".arco-nombre-t:not(.sale)").forEach((v) => {
      v.classList.add("sale");
      if (reducido() || typeof v.animate !== "function") { v.remove(); return; }
      const a = v.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-2px)" }], { duration: dur, easing: "ease", fill: "forwards" });
      a.onfinish = () => v.remove();
    });
    const n = document.createElement("span");
    n.className = "arco-nombre-t";
    n.textContent = txt;
    c.nombre.appendChild(n);
    if (!reducido() && typeof n.animate === "function" && c.nombre.dataset.listo) {
      n.animate([{ opacity: 0, transform: "translateY(2px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: dur, easing: "ease" });
    }
    c.nombre.dataset.listo = "1";
  }

  // «Pop»: una onda que se abre y ocho chispas que salen de donde estaba la luna.
  function pop(c, rapido = false) {
    if (reducido() || typeof c.onda.animate !== "function") return;
    c.onda.animate([{ transform: "scale(1)", opacity: 0.85 }, { transform: "scale(2.3)", opacity: 0 }], { duration: rapido ? 260 : 460, easing: "cubic-bezier(.2,.8,.3,1)" });
    const [x, y] = c.nido ? NIDO : punto(1);
    c.chispas.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    for (let i = 0; i < 8; i += 1) {
      const s = document.createElement("span");
      s.className = "arco-chispa";
      c.chispas.appendChild(s);
      const ang = -Math.PI / 2 + (i - 3.5) * 0.5 + (Math.random() - 0.5) * 0.25;
      const dist = 14 + Math.random() * 9;
      const anim = s.animate([
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${(Math.cos(ang) * dist).toFixed(1)}px, ${(Math.sin(ang) * dist).toFixed(1)}px) scale(.35)`, opacity: 0 },
      ], { duration: rapido ? 260 : 420 + Math.random() * 140, easing: "cubic-bezier(.15,.7,.3,1)" });
      anim.onfinish = () => s.remove();
    }
  }

  // ---------- Gestos ----------
  function escuchar(c) {
    let abajo = false; let id = null; let x0 = 0; let y0 = 0; let modo = null; let agarre = 0;
    let sost = 0; let t0Press = 0; let puedeSostener = false; let popHecho = false; let muestras = []; let mezclaNido = 0; let tipoPuntero = "";
    let carga = 0; let cargaRaf = 0; let crudoAhora = 0; let tCarga = 0; let puedeCargar = false; let puedeVolver = false; let tiron = 0;
    let sX = 0; let xAgarre = 0; // salida del nido: la luna sigue al dedo por la línea del brinco y luego por el arco
    const local = (e) => { const r = c.arco.getBoundingClientRect(); return [(e.clientX - r.left) * (ANCHO / r.width), (e.clientY - r.top) * (40 / r.height)]; };
    const centro = () => (c.nido ? NIDO : punto(clamp(c.t, 0, 1)));
    const quitarAro = (animado) => {
      window.cancelAnimationFrame(sost); sost = 0;
      const p = parseFloat(c.aro.style.getPropertyValue("--aro")) || 0;
      if (animado && p > 0 && !reducido()) {
        // El aro se desenrolla y la luna se endereza con un resorte corto
        const ini = performance.now(); const sx0 = c.sx; const sy0 = c.sy; const dy0 = c.dy;
        const rew = (ahora) => {
          const k = clamp((ahora - ini) / 240, 0, 1);
          const e = 1 - Math.pow(1 - k, 3);
          c.aro.style.setProperty("--aro", `${(p * (1 - e)).toFixed(1)}%`);
          c.aro.style.setProperty("--aro-op", ((0.35 + (p / 100) * 0.6) * (1 - e)).toFixed(2));
          const reb = Math.sin(k * Math.PI) * 0.03 * (1 - k);
          c.sx = sx0 + (1 - sx0) * e - reb; c.sy = sy0 + (1 - sy0) * e + reb; c.dy = dy0 * (1 - e);
          c.dibujar();
          if (k < 1) sost = window.requestAnimationFrame(rew); else { sost = 0; c.gesto = false; }
        };
        sost = window.requestAnimationFrame(rew);
        return true;
      }
      c.aro.style.setProperty("--aro", "0%"); c.aro.style.setProperty("--aro-op", "0");
      return false;
    };
    const sostener = () => {
      const tick = (ahora) => {
        const trans = ahora - t0Press;
        const p = clamp((trans - AVISO_MS) / (HOLD_MS - AVISO_MS), 0, 1);
        if (trans >= AVISO_MS) {
          c.aro.style.setProperty("--aro", `${(p * 100).toFixed(1)}%`);
          c.aro.style.setProperty("--aro-op", (0.35 + p * 0.6).toFixed(2));
          c.giro = 0; c.sx = 1 + 0.07 * p; c.sy = 1 - 0.1 * p; c.dy = 1.6 * p;
          c.dibujar();
        }
        if (p >= 1) {
          popHecho = true; sost = 0;
          c.aro.style.setProperty("--aro", "0%"); c.aro.style.setProperty("--aro-op", "0");
          const aNido = !c.nido;
          destino = aNido ? "madrugada" : "noche";
          if (tipoPuntero === "touch") navigator.vibrate?.(12);
          c.brincar(aNido, true, () => { c.gesto = false; pintarTodos(); }, true);
          ir(destino);
          pintarTodos();
          return;
        }
        sost = window.requestAnimationFrame(tick);
      };
      sost = window.requestAnimationFrame(tick);
    };

    // Madrugada al jalar (Ignacio, 9 dic): en Noche, mientras la luna se jala más allá del final del arco, el aro se
    // carga; si se deja de jalar, se desenrolla. Al llenarse: «pop» y brinco al nido desde donde quedó la luna.
    const cargar = () => {
      if (cargaRaf) return;
      tCarga = performance.now();
      const tick = (ahora) => {
        const dt = ahora - tCarga; tCarga = ahora;
        const jalando = abajo && ((modo === "arrastre" && crudoAhora > 1.01) || (modo === "nido" && tiron > 0.7));
        carga = clamp(carga + (jalando ? dt / CARGA_MS : -dt / 240), 0, 1);
        c.aro.style.setProperty("--aro", `${(carga * 100).toFixed(1)}%`);
        c.aro.style.setProperty("--aro-op", carga > 0 ? (0.35 + carga * 0.6).toFixed(2) : "0");
        if (abajo) { c.sx = 1 + 0.07 * carga; c.sy = 1 - 0.1 * carga; c.dy = 1.6 * carga; c.dibujar(modo === "nido" ? [NIDO[0] + tiron, NIDO[1]] : undefined); }
        if (carga >= 1) {
          const alNido = modo === "arrastre";
          cargaRaf = 0; carga = 0; popHecho = true; modo = null;
          c.aro.style.setProperty("--aro", "0%"); c.aro.style.setProperty("--aro-op", "0");
          c.el.classList.remove("is-arrastrando");
          if (!alNido) { // de regreso: rebota del nido al final del arco
            c.desde = [tiron, 0]; tiron = 0; c.t = 1;
            destino = "noche";
            c.brincar(false, true, () => { c.gesto = false; pintarTodos(); });
            ir("noche");
            pintarTodos();
            return;
          }
          const [px, py] = punto(c.t);
          c.desde = [px - P2[0], py - P2[1]];
          c.t = 1; c.tenir(null);
          destino = "madrugada";
          c.brincar(true, true, () => { c.gesto = false; pintarTodos(); });
          ir("madrugada");
          pintarTodos();
          return;
        }
        if (carga <= 0 && !jalando) { cargaRaf = 0; return; }
        cargaRaf = window.requestAnimationFrame(tick);
      };
      cargaRaf = window.requestAnimationFrame(tick);
    };

    c.tactil.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      c.parar();
      c.guiado = false;
      tipoPuntero = e.pointerType;
      abajo = true; id = e.pointerId; modo = null; popHecho = false; muestras = [];
      t0Press = performance.now();
      [x0, y0] = local(e);
      const [cx, cy] = centro();
      c.enOrbe = Math.hypot(x0 - cx, y0 - cy) <= 17;
      agarre = c.enOrbe && !c.nido ? clamp(c.t, 0, 1) - (x0 - P0[0]) / SPAN : 0;
      const e0 = objetivo();
      puedeSostener = c.enOrbe && (e0 === "noche" || e0 === "madrugada");
      puedeCargar = e0 === "noche"; crudoAhora = 0;
      puedeVolver = e0 === "madrugada" && c.nido; tiron = 0;
      c.gesto = true;
      if (puedeSostener) sostener();
      const fuera = new AbortController();
      const soltar = (ev, cancelado) => {
        if (!abajo || ev.pointerId !== id) return;
        abajo = false; fuera.abort();
        terminar(cancelado);
      };
      window.addEventListener("pointerup", (ev) => soltar(ev, false), { signal: fuera.signal });
      window.addEventListener("pointercancel", (ev) => soltar(ev, true), { signal: fuera.signal });
      window.addEventListener("blur", () => { if (abajo) { abajo = false; fuera.abort(); terminar(true); } }, { signal: fuera.signal });
    });

    c.tactil.addEventListener("pointermove", (e) => {
      if (!abajo || e.pointerId !== id || popHecho) return;
      const [x, y] = local(e);
      if (!modo) {
        if (Math.hypot(x - x0, y - y0) < MOVER_PX) return;
        if (Math.abs(x - x0) > Math.abs(y - y0) * 1.15 && puedeVolver && x > x0) {
          modo = "nido"; // Madrugada: la luna se queda en su nido y se estira como liga hacia la derecha
          quitarAro(false);
          c.el.classList.add("is-arrastrando");
          try { c.tactil.setPointerCapture(e.pointerId); } catch (_e) { /* */ }
        } else if (Math.abs(x - x0) > Math.abs(y - y0) * 1.15 && c.nido) {
          // Madrugada hacia la izquierda (Ignacio, 9 dic): antes la luna saltaba al final del arco, 32 px delante del dedo,
          // y ya no podía volver al nido sin cambiar de luz. Ahora recorre la línea del brinco de regreso y luego el arco,
          // debajo del dedo, y puede volver al nido mientras no se suelte.
          modo = "salida";
          quitarAro(false);
          c.sx = c.sy = 1; c.dy = 0;
          xAgarre = c.enOrbe ? NIDO[0] - x0 : 0; sX = NIDO[0];
          c.el.classList.add("is-arrastrando");
          try { c.tactil.setPointerCapture(e.pointerId); } catch (_e) { /* */ }
        } else if (Math.abs(x - x0) > Math.abs(y - y0) * 1.15) {
          modo = "arrastre";
          quitarAro(false);
          c.sx = c.sy = 1; c.dy = 0;
          mezclaNido = c.nido ? 0 : 1;
          if (c.nido) { c.nido = false; c.t = 1; }
          c.el.classList.add("is-arrastrando");
          try { c.tactil.setPointerCapture(e.pointerId); } catch (_e) { /* */ }
        } else { abajo = false; quitarAro(false); c.gesto = false; return; } // gesto vertical: deja hacer scroll
      }
      if (modo === "salida") {
        let meta = x + xAgarre;
        if (meta > NIDO[0]) meta = NIDO[0] + liga((meta - NIDO[0]) / SPAN) * SPAN;
        if (meta < P0[0]) meta = P0[0] - liga((P0[0] - meta) / SPAN) * SPAN;
        sX += (meta - sX) * 0.55;
        const ahora = performance.now();
        muestras.push({ ahora, t: sX / SPAN });
        muestras = muestras.filter((m) => ahora - m.ahora < 90);
        dibujarSalida(sX);
        if (!c.enPanel) ponerNombre(c, NOMBRE[PARADAS[paradaCercana(sX)]], true);
        return;
      }
      if (modo === "nido") {
        tiron = 8 * (1 - Math.exp(-Math.max(0, x - x0) / 42)); // la misma liga de los extremos del arco
        if (tiron > 0.7) cargar();
        c.giro = 0;
        if (carga <= 0) { c.sx = 1 + tiron * 0.006; c.sy = 1 - tiron * 0.004; c.dy = 0; }
        c.dibujar([NIDO[0] + tiron, NIDO[1]]);
        return;
      }
      const crudo = (x - P0[0]) / SPAN + agarre;
      crudoAhora = crudo;
      if (puedeCargar && crudo > 1.01) cargar();
      c.t += (conLiga(crudo) - c.t) * 0.55;
      const ahora = performance.now();
      muestras.push({ ahora, t: c.t });
      muestras = muestras.filter((m) => ahora - m.ahora < 90);
      const vt = muestras.length > 1 ? (c.t - muestras[0].t) / Math.max(0.016, (ahora - muestras[0].ahora) / 1000) : 0;
      const estira = clamp(Math.abs(vt * SPAN) / 2200, 0, 0.08);
      c.giro = angulo(clamp(c.t, 0, 1)); c.sx = 1 + estira; c.sy = 1 - estira * 0.65; c.dy = 0;
      if (carga > 0) { c.sx = 1 + 0.07 * carga; c.sy = 1 - 0.1 * carga; c.dy = 1.6 * carga; }
      c.tenir(coloresArco(c.t), superficieArco(c.t));
      if (mezclaNido < 1) {
        mezclaNido = Math.min(1, mezclaNido + 0.2);
        c.dibujar(lerp2(NIDO, punto(clamp(c.t, 0, 1)), mezclaNido));
      } else c.dibujar();
      if (!c.enPanel) ponerNombre(c, NOMBRE[ORDEN[Math.round(clamp(c.t, 0, 1) * 2)]], true);
    });

    // Camino combinado para salir del nido: x de 12 a 104 es el arco; de 104 a 136, la línea del brinco (su x es lineal).
    function dibujarSalida(X) {
      if (X >= P2[0]) {
        const u = clamp((X - P2[0]) / (NIDO[0] - P2[0]), 0, 1.2);
        const [x1, y1] = brinco(clamp(u - 0.01, 0, 1)); const [x2, y2] = brinco(clamp(u + 0.01, 0, 1));
        c.nido = false; c.t = 1; c.giro = Math.atan2(y2 - y1, x2 - x1);
        c.tenir(mezclaPaleta("noche", "madrugada", clamp(u, 0, 1)), { crat: 1, manchas: 0 });
        c.dibujar(u <= 1 ? brinco(u) : [NIDO[0] + (X - NIDO[0]), NIDO[1]]);
        return;
      }
      c.nido = false; c.t = (X - P0[0]) / SPAN; c.giro = angulo(clamp(c.t, 0, 1));
      c.tenir(coloresArco(c.t), superficieArco(c.t));
      c.dibujar();
    }
    // Resorte de la casa (k 180, c 19) sobre el camino combinado
    function deslizarSalida(Xmeta, v0, alTerminar) {
      c.parar();
      const fin = () => {
        c.raf = 0; c.sx = c.sy = 1; c.dy = 0; c.giro = 0;
        if (Xmeta >= NIDO[0]) { c.nido = true; c.t = 1; } else { c.nido = false; c.t = (Xmeta - P0[0]) / SPAN; }
        c.dibujar(); alTerminar?.();
      };
      if (reducido()) { fin(); return; }
      let s = sX / SPAN; let v = v0; const sm = Xmeta / SPAN; let prev = performance.now();
      const paso = (ahora) => {
        const dt = Math.min(0.032, (ahora - prev) / 1000); prev = ahora;
        v += (-180 * (s - sm) - 19 * v) * dt; s += v * dt;
        sX = s * SPAN; dibujarSalida(sX);
        if (Math.abs(s - sm) < 0.0006 && Math.abs(v) < 0.01) { fin(); return; }
        c.raf = window.requestAnimationFrame(paso);
      };
      c.raf = window.requestAnimationFrame(paso);
    }

    function terminar(cancelado) {
      c.el.classList.remove("is-arrastrando");
      if (popHecho) { popHecho = false; return; } // el brinco suelta el gesto al terminar
      if (modo === "salida") {
        modo = null;
        const ahora = performance.now();
        const vX = muestras.length > 1 ? ((sX / SPAN - muestras[0].t) * SPAN) / Math.max(0.016, (ahora - muestras[0].ahora) / 1000) : 0;
        // Como el arco: se proyecta con la inercia y cae en la parada más cercana (Madrugada es la del nido).
        let idx = cancelado ? 3 : paradaCercana(clamp(sX + clamp(vX / 18, -50, 50), P0[0], NIDO[0]));
        if (!cancelado && idx === 3 && vX < -260) idx = 2;
        const luz = PARADAS[idx];
        deslizarSalida(X_PARADA[idx], vX / SPAN, () => { c.tenir(null); c.gesto = false; pintarTodos(); });
        elegir(luz);
        return;
      }
      if (modo === "nido") { // se soltó antes de llenar el aro: la liga regresa la luna a su nido
        modo = null;
        const ini = performance.now(); const de = tiron;
        const volver = (ahora) => {
          const k = clamp((ahora - ini) / 220, 0, 1); const ee = 1 - Math.pow(1 - k, 3);
          tiron = de * (1 - ee); c.sx = c.sy = 1; c.dy = 0;
          c.dibujar([NIDO[0] + tiron, NIDO[1]]);
          if (k < 1) { c.raf = window.requestAnimationFrame(volver); return; }
          tiron = 0; c.raf = 0; c.gesto = false; c.dibujar();
        };
        c.raf = window.requestAnimationFrame(volver);
        return;
      }
      if (modo === "arrastre") {
        modo = null;
        const ahora = performance.now();
        const vt = muestras.length > 1 ? (c.t - muestras[0].t) / Math.max(0.016, (ahora - muestras[0].ahora) / 1000) : 0;
        const soltarGesto = () => { c.tenir(null); c.gesto = false; pintarTodos(); };
        c.sx = c.sy = 1; c.dy = 0; // si el aro iba cargando, se desenrolla solo (cargar) y la luna se endereza
        if (cancelado) { c.resorte(tDe(objetivo()) , 0, soltarGesto); return; }
        // Como la píldora: se proyecta con la inercia y cae en la parada más cercana; un tirón rápido avanza una.
        const actual = objetivo() === "madrugada" ? 2 : ORDEN.indexOf(objetivo());
        const proyectado = clamp(c.t + clamp((vt * SPAN) / 18, -50, 50) / SPAN, 0, 1);
        let idx = Math.round(proyectado * 2);
        if (idx === actual && Math.abs(vt * SPAN) > 260) idx = clamp(actual + (vt > 0 ? 1 : -1), 0, 2);
        c.tenir(PALETA[ORDEN[idx]], superficieArco(idx * 0.5));
        c.resorte(idx * 0.5, vt, soltarGesto);
        elegir(ORDEN[idx]);
        return;
      }
      modo = null;
      const duro = performance.now() - t0Press;
      // Sostener a medias sobre la luna: no es un toque; se queda en la luz en que está.
      if (puedeSostener && duro >= TOQUE_MS) { if (!quitarAro(true)) c.gesto = false; return; }
      quitarAro(false);
      c.sx = c.sy = 1; c.dy = 0; c.dibujar();
      c.gesto = false;
      if (cancelado) return;
      if (c.enOrbe) { elegir(SIGUIENTE[objetivo()]); return; }
      const idx = clamp(Math.round(clamp((x0 - P0[0]) / SPAN, 0, 1) * 2), 0, 2);
      elegir(ORDEN[idx]);
    }

    c.el.querySelectorAll(".arco-hit").forEach((b, i, todos) => {
      b.addEventListener("click", () => elegir(b.dataset.luz));
      b.addEventListener("keydown", (e) => {
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const sig = todos[clamp(i + d, 0, todos.length - 1)];
        sig.focus();
        elegir(sig.dataset.luz);
      });
    });
  }

  // ---------- El orbe acompaña al cielo del fondo ----------
  // Del tiempo del cielo (T) a una pose del orbe. Mismo camino: el arco de Día a Noche, el brinco al nido en
  // Madrugada, y al dar la vuelta por la derecha la luna se oculta bajo el horizonte y el sol sale por la izquierda.
  function pose(T, viaje) {
    const f = ((T % 1) + 1) % 1;
    if (f >= STOP.dia && f <= STOP.atardecer) { const t = ((f - STOP.dia) / (STOP.atardecer - STOP.dia)) * 0.5; return { arco: t }; }
    if (f > STOP.atardecer && f <= STOP.noche) { const t = 0.5 + ((f - STOP.atardecer) / (STOP.noche - STOP.atardecer)) * 0.5; return { arco: t }; }
    if (viaje.mad && f > STOP.noche && f <= STOP.madrugada) { return { brinco: (f - STOP.noche) / (STOP.madrugada - STOP.noche) }; }
    const ini = viaje.mad ? STOP.madrugada : STOP.noche;
    const w = clamp(((f < STOP.dia ? f + 1 : f) - ini) / (1 + STOP.dia - ini), 0, 1);
    return { vuelta: w, desdeNido: viaje.mad };
  }
  function aplicarPose(c, p) {
    c.sx = c.sy = 1; c.dy = 0; c.giro = 0;
    c.el.classList.toggle("is-horizonte", !!p.vuelta && p.vuelta > 0 && p.vuelta < 1);
    if (p.arco !== undefined) {
      c.nido = false; c.t = p.arco; c.alfa = 1;
      c.tenir(coloresArco(c.t), superficieArco(c.t));
      c.dibujar();
      return;
    }
    if (p.brinco !== undefined) {
      c.nido = p.brinco >= 0.999; c.t = 1; c.alfa = 1;
      c.tenir(mezclaPaleta("noche", "madrugada", p.brinco), { crat: 1, manchas: 0 });
      c.dibujar(brinco(p.brinco));
      return;
    }
    const w = p.vuelta;
    const origen = p.desdeNido ? NIDO : P2;
    if (w < 0.5) { // la luna sigue de largo y baja tras el horizonte
      const k = w / 0.5;
      const pos = [origen[0] + 10 * k, origen[1] + 26 * k * k];
      c.alfa = 1 - suave(0.55, 1, k);
      c.tenir(PALETA[p.desdeNido ? "madrugada" : "noche"], { crat: 1, manchas: 0 });
      c.dibujar(pos);
    } else { // el sol sale por la izquierda con color de alba y llega a Día
      const k = (w - 0.5) / 0.5;
      const e = 1 - (1 - k) * (1 - k);
      const pos = [P0[0] - 10 * (1 - e), P0[1] + 26 * (1 - e) * (1 - e)];
      if (c.ultimo && c.ultimo[0] > P0[0] + 20) c.ultimo = null; // salto de un lado a otro: no rueda
      c.alfa = suave(0, 0.45, k);
      c.tenir(mezclaPaleta("atardecer", "dia", suave(0.2, 1, k)), { crat: 0, manchas: 1 });
      c.dibujar(pos);
      c.t = 0;
    }
  }

  let viajeRaf = 0;
  function alViajar({ duration, fase }) {
    const cielo = window.MacaCielo;
    if (!cielo?.skyT) return;
    const guiables = controles.filter((c) => !c.gesto && c.el.getBoundingClientRect().width > 0);
    if (!duration || reducido()) { pintarTodos(); return; }
    const desdeNido = controles.some((c) => c.nido);
    const viaje = { mad: desdeNido || fase === "madrugada" };
    guiables.forEach((c) => { c.parar(); c.guiado = true; });
    window.cancelAnimationFrame(viajeRaf);
    const t0 = performance.now();
    const paso = () => {
      const T = cielo.skyT();
      const p = pose(T, viaje);
      guiables.forEach((c) => { if (c.guiado && !c.gesto) aplicarPose(c, p); });
      if (performance.now() - t0 < duration + 60) { viajeRaf = window.requestAnimationFrame(paso); return; }
      // Al llegar, el orbe queda exactamente en su lugar (en el nido si es Madrugada), así nadie lo vuelve a mover:
      // antes, el Zzz hacía el brinco con el cielo y luego otra vez al acomodarse.
      const m = objetivo();
      guiables.forEach((c) => {
        if (!c.guiado) return;
        c.guiado = false; c.alfa = 1; c.el.classList.remove("is-horizonte");
        c.nido = m === "madrugada"; c.t = tDe(m); c.sx = c.sy = 1; c.dy = 0; c.giro = 0;
        c.dibujar();
        c.tenir(null);
      });
      pintarTodos();
    };
    viajeRaf = window.requestAnimationFrame(paso);
  }

  // Estado en reposo: cada control en la luz pedida (o la real); si algo quedó fuera de lugar, llega con resorte o
  // brinco. Los que viajan con el cielo o están en un gesto no se mueven aquí.
  let pendiente = 0;
  function pintarTodos() {
    const real = estado();
    if (destino === real) destino = null;
    const meta = objetivo();
    controles.forEach((c) => {
      c.orbe.dataset.luz = meta;
      c.el.querySelectorAll(".arco-hit").forEach((b) => {
        // Sin Zzz (9 dic): Madrugada es el cuarto radio, sobre el nido; con las flechas se llega a ella desde Noche.
        const si = b.dataset.luz === meta;
        b.setAttribute("aria-checked", String(si));
        b.tabIndex = si ? 0 : -1;
      });
      if (!c.el.classList.contains("is-arrastrando")) ponerNombre(c, NOMBRE[real], false);
    });
    // Espera un instante: si arranca un viaje del cielo, el orbe lo acompaña en vez de adelantarse.
    window.clearTimeout(pendiente);
    pendiente = window.setTimeout(() => controles.forEach((c) => acomodar(c, objetivo())), 90);
  }
  function acomodar(c, meta) {
    if (c.gesto || c.guiado || c.raf) return;
    const quiereNido = meta === "madrugada";
    const visible = c.el.getBoundingClientRect().width > 0;
    c.alfa = 1; c.el.classList.remove("is-horizonte");
    if (!visible) { c.nido = quiereNido; c.t = tDe(meta); c.ultimo = null; c.dibujar(); return; }
    if (quiereNido !== c.nido) {
      if (quiereNido) { if (Math.abs(c.t - 1) > 0.01) c.resorte(1, 0, () => c.brincar(true, false)); else c.brincar(true, false); }
      else c.brincar(false, false, () => { if (Math.abs(tDe(meta) - 1) > 0.001) c.resorte(tDe(meta), -1.2); });
      return;
    }
    if (!quiereNido && Math.abs(c.t - tDe(meta)) > 0.001) { c.resorte(tDe(meta)); return; }
    c.dibujar();
  }

  function montar() {
    const cab = document.querySelector(".atmo-sky-toggle");
    const pan = document.querySelector(".atmo-sky-toggle-panel");
    if (!cab && !pan) return false;
    [[cab, false], [pan, true]].forEach(([ancla, enPanel]) => {
      if (!ancla) return;
      const c = crear(enPanel);
      ancla.after(c.el);
      controles.push(c);
      c.dibujar();
    });
    pintarTodos();
    const obs = () => pintarTodos();
    new MutationObserver(obs).observe(document.body, { attributes: true, attributeFilter: ["data-atmosphere"] });
    new MutationObserver(obs).observe(document.documentElement, { attributes: true, attributeFilter: ["data-fase"] });
    const enganchar = () => { if (window.MacaCielo?.onTrip) window.MacaCielo.onTrip(alViajar); else window.setTimeout(enganchar, 200); };
    enganchar();
    window.MacaArco = { controles, estado, objetivo };
    return true;
  }
  const intentar = () => { if (!montar()) window.setTimeout(intentar, 150); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", intentar); else intentar();
})();

// Ignacio (9 dic): en el celular, sostener la luna abría el menú de la foto de atrás (Chrome en Android busca una
// imagen cerca del dedo aunque esté tapada). Mientras el dedo siga en un arco, o con el panel de ambiente abierto
// (fuera del panel), ese menú no sale.
(() => {
  let enArco = false;
  document.addEventListener("pointerdown", (e) => { enArco = Boolean(e.target?.closest?.(".arco-tactil")); }, true);
  document.addEventListener("pointerup", () => { enArco = false; }, true);
  document.addEventListener("contextmenu", (e) => {
    const panel = document.getElementById("audio-settings");
    if (enArco || (panel && !panel.hidden && !panel.contains(e.target))) e.preventDefault();
  }, true);
})();

// Barra superior C (Ignacio, 10 dic): etiqueta con la acción y el estado de cada ícono de la cabecera; cambia al tocar.
(() => {
  const texto = (b) => b.id === "sound-toggle" ? (b.getAttribute("aria-pressed") === "true" ? "Sonidos: encendidos" : "Sonidos: apagados")
    : b.id === "music-toggle" ? (b.getAttribute("aria-pressed") === "true" ? "Música: encendida" : "Música: apagada") : "Ajustes de sonido y luz";
  document.querySelectorAll(".site-header .sound-toggle, .site-header #audio-settings-toggle").forEach((b) => {
    b.classList.add("sound-toggle");
    const t = document.createElement("span"); t.className = "barra-tip"; t.setAttribute("aria-hidden", "true"); t.textContent = texto(b); b.append(t);
    new MutationObserver(() => { t.textContent = texto(b); }).observe(b, { attributes: true, attributeFilter: ["aria-pressed"] });
  });
})();
