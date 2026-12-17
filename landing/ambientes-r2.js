
(() => {
  "use strict";
  const stage = document.querySelector("#hero-stage");
  const backdrop = stage?.querySelector(".hero-backdrop");
  const gsap = window.gsap;
  if (!backdrop || !gsap) return;
  const root = document.documentElement;
  const body = document.body;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ns = "http://www.w3.org/2000/svg";
  const petals = ["#bf827f", "#e3ad91", "#e4bd72", "#f2c8a8", "#acaa8d", "#d39c9f"];
  let active;
  let frame = 0;
  let entries = 0;
  let nextGradient = 0;
  const doc = (tag, attrs, parent) => {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
  };

  function petalsOrStars(svg, theme, points, region) {
    const defs = doc("defs", {}, svg);
    const id = svg.dataset.motivo + "-" + (++nextGradient);
    const night = theme === "noche" || theme === "madrugada";
    const gradient = doc("radialGradient", { id }, defs);
    const stops = night ? [["0%", "#e4efff", ".86"], ["25%", "#9bb9e4", ".33"], ["100%", "#869ecb", "0"]]
      : [["0%", "#fff3cb", ".72"], ["45%", "#f9da9b", ".28"], ["100%", "#e4b785", "0"]];
    for (const [offset, color, opacity] of stops) doc("stop", { offset, "stop-color": color, "stop-opacity": opacity }, gradient);
    const marks = points.map(({ x, y, offset, size }, i) => {
      const pin = doc("g", { transform:`translate(${x.toFixed(1)} ${y.toFixed(1)})` }, svg);
      const mark = doc("g", {}, pin);
      const glow = doc("circle", { r:size * (night ? 3.8 : 2.8), fill:`url(#${id})`, opacity:night ? .74 : .51 }, mark);
      if (night) {
        const sky = theme === "madrugada" ? "#eee1fa" : "#dbe9fa";
        if (i % 4 === 2) {
          doc("path", { d:"M0 -6 Q1 -1 4 0 Q1 1 0 6 Q-1 1 -4 0 Q-1 -1 0 -6Z", fill:sky,
            transform:`scale(${size / 4})` }, mark);
        } else doc("circle", { r:Math.max(1.05,size * .31), fill:sky }, mark);
      } else {
        const color = petals[(i * 5 + (region === "arco" ? 0 : 2)) % petals.length];
        const petal = doc("g", { transform:`rotate(${offset}) scale(${size / 5})` }, mark);
        doc("path", { d:"M-1 5.5C-3.9 3.2-6.1.8-5.4-2.3C-4.8-5-2.2-6.6 1-6.3C5.6-6 7.1-2.7 4.2.2C2.2 2.6.5 4.3-1 5.5Z", fill:color, opacity:.9 }, petal);
        doc("path", { d:"M-1.1 4.6C-2.6 1.9-2.9-.6-.6-4.4", fill:"none", stroke:"#fff6d9", "stroke-opacity":.55, "stroke-width":.7 }, petal);
      }
      return { mark, glow };
    });

    return marks;
  }

  function arcPoints(svg) {
    const x = backdrop.offsetLeft;
    const right = x + backdrop.offsetWidth;
    const top = backdrop.offsetTop;
    const bottom = top + backdrop.offsetHeight;
    const rad = Math.min(parseFloat(getComputedStyle(backdrop).borderTopLeftRadius) || 120, (right - x) / 2);
    const pad = 7;
    const guide = doc("path", { d:`M ${x-pad} ${bottom-13} V ${top+rad}
      A ${rad+pad} ${rad+pad} 0 0 1 ${x+rad} ${top-pad} H ${right-rad}
      A ${rad+pad} ${rad+pad} 0 0 1 ${right+pad} ${top+rad} V ${bottom-13}`,
      fill:"none", stroke:"none" }, svg);
    const length = guide.getTotalLength();
    const count = stage.clientWidth < 380 ? 15 : 21;
    const points = Array.from({length:count},(_, i) => {
      const at = i / (count - 1);
      const point = guide.getPointAtLength(length * (.07 + at * .87));
      const outside = 4 + (i * 13 % 10);
      const above = i > count * .29 && i < count * .72;
      return { x:point.x + (at < .5 ? -1 : 1) * (above ? 3 : outside),
        y:point.y - (above ? outside : 0), size:2.6 + (i * 13 % 17) / 7, offset:19 + (i * 37 % 118) };
    });
    guide.remove();
    return points;
  }

  function draw(theme, region) {
    const night = theme !== "dia";
    const mobile = innerWidth < 680;
    const groups = [];
    if (region === "arco") {
      const width = stage.clientWidth, height = stage.clientHeight;
      if (!width || !height) return;
      const svg = doc("svg", {
        class:"r2-motivo r2-motivo-arco", width, height, viewBox:`0 0 ${width} ${height}`, "aria-hidden":"true",
        "data-motivo":`r2-${theme}-arco`, "data-luz":theme
      });
      (stage.querySelector(".hero-floor-shadow") || backdrop).after(svg);
      groups.push({ svg, points:arcPoints(svg) });
    } else {
      const width = mobile ? 45 : Math.max(66, Math.min(118, (innerWidth - 1064) / 2 + 22));
      const height = 570;
      for (const side of ["izquierda", "derecha"]) {
        const svg = doc("svg", {
          class:`r2-motivo r2-motivo-lateral r2-motivo-${side}`,
          width, viewBox:`0 0 ${width} ${height}`, "aria-hidden":"true",
          "data-motivo":`r2-${theme}-${side}`, "data-luz":theme
        },body);
        const points = Array.from({length:mobile ? 9 : 13},(_, i) => {
          const t = i / (mobile ? 8 : 12);
          const shift = side === "izquierda" ? 0 : 5;
          const x = (.15 + Math.sin(t * 2.8 + shift * .095) * .27 + ((i + shift) * 19 % 29) / 113) * width;
          return { x:side === "izquierda" ? x : width - x, y:height * (.89 - t * .78) + ((i + shift) * 11 % 35),
            size:2.6 + (i * 11 % 13) / 5, offset:i * 32 - 45 };
        });
        groups.push({svg,points});
      }
    }
    const marks = groups.flatMap(({svg,points}) => petalsOrStars(svg,theme,points,region));
    const startDelay = region === "arco" ? .06 : .15;
    const timeline = gsap.timeline();
    marks.forEach(({mark,glow},i) => {
      // The spiral begins at the bases. The second half of the arch runs in the other direction.
      const distance = region === "arco" ? Math.min(i, marks.length - 1 - i) : i % groups[0].points.length;
      const place = startDelay + distance * (night ? .12 : .105) + (i % 3) * .038;
      const dx = night ? 0 : (i % 2 ? 1 : -1) * (region === "arco" ? 9 : 17);
      gsap.set(mark, { opacity:0 });
      timeline.fromTo(mark, { opacity:0, x:-dx, y:night ? 2 : -9 },
        { opacity:night ? .92 : .82, x:0, y:0, duration:night ? .55 : .71, ease:"sine.out" }, place);
      timeline.to(glow, { opacity:night ? .95 : .28, duration:.36, yoyo:true, repeat:1, ease:"sine.inOut" }, place+.55);
      timeline.to(mark, { opacity:0, x:dx, y:night ? -3 : 13, duration:night ? 1.02 : 1.30, ease:"sine.in" }, place+(night ? 1.22 : 1.05));
    });
    return { timeline, groups, phase:"entrada" };
  }

  const release = () => {
    active?.timeline?.kill();
    active?.groups?.forEach(({svg}) => {
      const lift = reduced.matches ? 0 : -19;
      gsap.to(svg,{opacity:0,y:lift,duration:reduced.matches ? 0 : .43,ease:"power2.out",onComplete:() => svg.remove()});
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
      fx.timeline.eventCallback("onComplete", () => {
        fx.groups.forEach(({svg}) => svg.remove());
        if (active === effect) effect.phase = "terminada";
      });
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
    estado:() => ({ tema:active?.theme, region:active?.region, fase:active?.phase, entradas:entries, vuelta:active?.timeline?.iteration() || 0 })
  };
})();
