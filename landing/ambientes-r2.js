
(() => {
  "use strict";
  const stage = document.querySelector("#hero-stage");
  const backdrop = stage?.querySelector(".hero-backdrop");
  if (!backdrop || typeof stage.animate !== "function") return;
  const root = document.documentElement;
  const body = document.body;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ns = "http://www.w3.org/2000/svg";
  const petals = ["#bf827f", "#e3ad91", "#e4bd72", "#f2c8a8", "#acaa8d", "#d39c9f"];
  let active;
  let frame = 0;
  let entries = 0;
  const doc = (tag, attrs, parent) => {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
  };

  // Rendimiento (21 dic): cada pétalo o estrella es una cajita que el navegador mueve en la GPU (Web Animations). Antes eran
  // grupos SVG que GSAP reescribía uno por uno en cada cuadro, justo mientras pasaba la cortina.
  const SENO_SALE = "cubic-bezier(.61, 1, .88, 1)", SENO_ENTRA = "cubic-bezier(.12, 0, .39, 0)", SENO = "cubic-bezier(.37, 0, .63, 1)";
  const caja = (parent, css, cls = "") => { const node = document.createElement("i"); node.className = cls; node.style.cssText = css; parent.append(node); return node; };

  function petalsOrStars(box, theme, points, region, scale = 1, left = 0, top = 0) {
    const night = theme === "noche" || theme === "madrugada";
    const gradient = night ? "rgba(228,239,255,.86), rgba(155,185,228,.33) 25%, rgba(134,158,203,0)"
      : "rgba(255,243,203,.72), rgba(249,218,155,.28) 45%, rgba(228,183,133,0)";
    return points.map(({ x, y, offset, size }, i) => {
      const r = size * (night ? 3.8 : 2.8) * scale;
      const mark = caja(box, `position:absolute;left:${(left + x * scale - r).toFixed(1)}px;top:${(top + y * scale - r).toFixed(1)}px;width:${(2 * r).toFixed(1)}px;height:${(2 * r).toFixed(1)}px;opacity:0`);
      const glow = caja(mark, `position:absolute;inset:0;border-radius:50%;background:radial-gradient(closest-side, ${gradient});opacity:${night ? .74 : .51}`);
      const R = 10 * (night ? 3.8 : 2.8) / 2;
      const svg = doc("svg", { viewBox:`${-R} ${-R} ${2 * R} ${2 * R}`, style:"position:absolute;inset:0;width:100%;height:100%;overflow:visible" }, mark);
      const k = 5 / size;
      if (night) {
        const sky = theme === "madrugada" ? "#eee1fa" : "#dbe9fa";
        if (i % 4 === 2) {
          doc("path", { d:"M0 -6 Q1 -1 4 0 Q1 1 0 6 Q-1 1 -4 0 Q-1 -1 0 -6Z", fill:sky, transform:"scale(1.25)" }, svg);
        } else doc("circle", { r:Math.max(1.05, size * .31) * k, fill:sky }, svg);
      } else {
        const color = petals[(i * 5 + (region === "arco" ? 0 : 2)) % petals.length];
        const petal = doc("g", { transform:`rotate(${offset})` }, svg);
        doc("path", { d:"M-1 5.5C-3.9 3.2-6.1.8-5.4-2.3C-4.8-5-2.2-6.6 1-6.3C5.6-6 7.1-2.7 4.2.2C2.2 2.6.5 4.3-1 5.5Z", fill:color, opacity:.9 }, petal);
        doc("path", { d:"M-1.1 4.6C-2.6 1.9-2.9-.6-.6-4.4", fill:"none", stroke:"#fff6d9", "stroke-opacity":.55, "stroke-width":.7 }, petal);
      }
      return { mark, glow };
    });
  }

  // Los puntos del contorno del arco: sube por la izquierda, dobla, cruza arriba, dobla y baja por la derecha.
  function arcPoints() {
    const x = backdrop.offsetLeft;
    const right = x + backdrop.offsetWidth;
    const top = backdrop.offsetTop;
    const bottom = top + backdrop.offsetHeight;
    const rad = Math.min(parseFloat(getComputedStyle(backdrop).borderTopLeftRadius) || 120, (right - x) / 2);
    const pad = 7, r = rad + pad, side = Math.max(0, bottom - 13 - top - rad), bend = r * Math.PI / 2, flat = Math.max(0, right - x - 2 * rad);
    const at = (d) => {
      if (d < side) return [x - pad, bottom - 13 - d];
      d -= side;
      if (d < bend) return [x + rad - r * Math.cos(d / r), top + rad - r * Math.sin(d / r)];
      d -= bend;
      if (d < flat) return [x + rad + d, top - pad];
      d -= flat;
      if (d < bend) return [right - rad + r * Math.sin(d / r), top + rad - r * Math.cos(d / r)];
      return [right + pad, top + rad + d - bend];
    };
    const length = 2 * side + 2 * bend + flat;
    const count = stage.clientWidth < 380 ? 15 : 21;
    return Array.from({length:count},(_, i) => {
      const part = i / (count - 1);
      const [px, py] = at(length * (.07 + part * .87));
      const outside = 4 + (i * 13 % 10);
      const above = i > count * .29 && i < count * .72;
      return { x:px + (part < .5 ? -1 : 1) * (above ? 3 : outside),
        y:py - (above ? outside : 0), size:2.6 + (i * 13 % 17) / 7, offset:19 + (i * 37 % 118) };
    });
  }

  function draw(theme, region) {
    const night = theme !== "dia";
    const mobile = innerWidth < 680;
    const groups = [];
    let marks = [];
    const scene = (name) => { const box = document.createElement("div");
      box.className = `r2-motivo r2-motivo-${name}`; box.setAttribute("aria-hidden", "true"); box.dataset.motivo = `r2-${theme}-${name.replace("lateral r2-motivo-", "")}`; box.dataset.luz = theme; return box; };
    if (region === "arco") {
      if (!stage.clientWidth || !stage.clientHeight) return;
      const points = arcPoints();
      const box = scene("arco");
      (stage.querySelector(".hero-floor-shadow") || backdrop).after(box);
      groups.push({ box, points });
      marks = petalsOrStars(box, theme, points, region);
    } else {
      const width = mobile ? 45 : Math.max(66, Math.min(118, (innerWidth - 1064) / 2 + 22));
      const height = 570;
      const sides = ["izquierda", "derecha"].map((side) => {
        const box = scene(`lateral r2-motivo-${side}`);
        box.style.width = `${width}px`;
        body.append(box);
        const points = Array.from({length:mobile ? 9 : 13},(_, i) => {
          const t = i / (mobile ? 8 : 12);
          const shift = side === "izquierda" ? 0 : 5;
          const x = (.15 + Math.sin(t * 2.8 + shift * .095) * .27 + ((i + shift) * 19 % 29) / 113) * width;
          return { x:side === "izquierda" ? x : width - x, y:height * (.89 - t * .78) + ((i + shift) * 11 % 35),
            size:2.6 + (i * 11 % 13) / 5, offset:i * 32 - 45 };
        });
        return { box, points };
      });
      groups.push(...sides);
      // La escena mide 570 de alto y cabe entera y centrada en la caja, como un viewBox.
      const tall = sides[0].box.clientHeight, scale = Math.min(1, tall / height);
      marks = sides.flatMap(({ box, points }) => petalsOrStars(box, theme, points, region, scale, width * (1 - scale) / 2, (tall - height * scale) / 2));
    }
    const startDelay = region === "arco" ? .06 : .15;
    const anims = [];
    let last;
    const total = night ? 2.24 : 2.35, enters = night ? .55 : .71, leaves = night ? 1.22 : 1.05;
    marks.forEach(({mark,glow},i) => {
      // The spiral begins at the bases. The second half of the arch runs in the other direction.
      const distance = region === "arco" ? Math.min(i, marks.length - 1 - i) : i % groups[0].points.length;
      const place = startDelay + distance * (night ? .12 : .105) + (i % 3) * .038;
      const dx = night ? 0 : (i % 2 ? 1 : -1) * (region === "arco" ? 9 : 17);
      const full = night ? .92 : .82;
      const anim = mark.animate([
        { opacity:0, transform:`translate3d(${-dx}px, ${night ? 2 : -9}px, 0)`, easing:SENO_SALE },
        { opacity:full, transform:"translate3d(0, 0, 0)", offset:enters / total },
        { opacity:full, transform:"translate3d(0, 0, 0)", offset:leaves / total, easing:SENO_ENTRA },
        { opacity:0, transform:`translate3d(${dx}px, ${night ? -3 : 13}px, 0)` }
      ], { duration:total * 1000, delay:place * 1000, fill:"both" });
      const rest = night ? .74 : .51;
      anims.push(anim, glow.animate([{ opacity:rest, easing:SENO }, { opacity:night ? .95 : .28, easing:SENO }, { opacity:rest }],
        { duration:720, delay:(place + .55) * 1000 }));
      if (!last || place > last.place) last = { place, anim };
    });
    return { anims, last:last.anim, groups, phase:"entrada" };
  }

  const release = () => {
    active?.anims?.forEach((anim) => { if (anim.playState === "running") anim.pause(); });
    active?.groups?.forEach(({box}) => {
      if (reduced.matches || !box.isConnected) { box.remove(); return; }
      const opacity = getComputedStyle(box).opacity;
      box.animate([{ opacity, transform:"translate3d(0, 0, 0)" }, { opacity:0, transform:"translate3d(0, -19px, 0)" }],
        { duration:430, easing:"cubic-bezier(.22, 1, .36, 1)", fill:"forwards" }).onfinish = () => box.remove();
    });
  };

  function sync() {
    frame = 0;
    if (root.hasAttribute("data-intro")) return;
    const shown = body.dataset.atmosphere || "dia";
    const target = window.MacaAtmosphere?.getState().atmosphere || shown;
    const phase = root.dataset.fase === "madrugada" ? "madrugada" : shown;
    const view = body.dataset.activeView || "home";
    const bounds = stage.getBoundingClientRect();
    const visibleHeight = Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top);
    const arcVisible = view === "home" && bounds.height > 0 && visibleHeight >= bounds.height * .35;
    const passedArc = view === "home" && bounds.height > 0 && bounds.bottom <= bounds.height * .35;
    const region = arcVisible ? "arco" : "laterales";
    const eligible = !reduced.matches && shown === target && shown !== "atardecer";
    const key = eligible ? `${phase}:${view}` : "";
    if (root.hasAttribute("data-luz-vt") && eligible) return;
    const sameEntry = active?.key === key;
    // En una misma entrada el arco da paso a los costados una sola vez, al bajar.
    if (sameEntry && !(active.region === "arco" && passedArc)) return;
    release();
    if (!eligible) {
      active = { key:"", region, phase:"omitida", theme:phase };
      return;
    }
    if (view === "home" && !arcVisible && !passedArc) {
      active = null;
      return;
    }
    const fx = draw(phase,region);
    active = { key, region, theme:phase, ...(fx || {phase:"omitida"}) };
    if (fx) {
      entries += 1;
      const effect = active;
      fx.last.onfinish = () => {
        fx.groups.forEach(({box}) => box.remove());
        if (active === effect) effect.phase = "terminada";
      };
    }
  }

  const defer = () => { if (!frame) frame = requestAnimationFrame(sync); };
  new MutationObserver(defer).observe(body,{attributes:true,attributeFilter:["data-atmosphere","data-active-view"]});
  new MutationObserver(defer).observe(root,{attributes:true,attributeFilter:["data-fase","data-intro"]});
  new IntersectionObserver(defer, { threshold: .35 }).observe(stage);
  reduced.addEventListener("change",defer);
  document.addEventListener("maca:r2-luz-visible",defer);
  defer();
  window.MacaMomentosR2 = {
    estado:() => ({ tema:active?.theme, region:active?.region, fase:active?.phase, entradas:entries, vuelta:active?.anims ? 1 : 0 })
  };
})();
