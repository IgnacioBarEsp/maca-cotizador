/*
 * MACA D'tallitos florales — 4 sub-landings Awwwards diferenciadas
 * + Motor cromático y de scroll-scrubbing bidireccional (--p)
 * Conserva el Home (#inicio) original intacto y 100% de las políticas y 15 reseñas reales.
 */

(() => {
  "use strict";

  // T2-01 y K-10 (tanda 2): las flechas son el SVG de la casa (mismo trazo que la X de cerrar), no glifos de texto que
  // en Android caen a otra fuente y salen de tamaños distintos.
  const FLECHA_TRAZOS = {
    derecha: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/>',
    izquierda: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 6 5 12 11 18"/>',
    abajo: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="6 13 12 19 18 13"/>',
    fuera: '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="8 7 17 7 17 16"/>',
  };
  const flecha = (dir, boton = false) =>
    `<svg class="flecha flecha-${dir}" viewBox="0 0 24 24"${boton ? ' width="22" height="22"' : ""} fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${FLECHA_TRAZOS[dir]}</svg>`;

  // El contenido de los apartados (#663) está en landings-vistas.js y llega al abrir el primero.
  let CP_ROUTE_POINTS, REVIEWS_DATA, REVIEWS_INDEX_BY_ID, REDES_MACA, renderComoPedirView, renderResenasView,
    renderNosotrasView, renderRedesView, entradaAPostPublicada, FEED_FALLBACK, initFeedLoading,
    ensureInstagramEmbeds, hydrateFeedFromJson, renderResenasPublicadas, feedBrowsers, sortRedesPosts,
    REDES_PAGE_SIZE, ajustarFiltrosRedes, paintRedesPosts, paintFounderInk, instagramPedido, bindSubViewInteractions,
    paintCpGift, paintCpSteps, paintCpDelivery;

  const LINKS = {
    whatsappBase: "https://wa.me/523512035945",
    instagram: "https://www.instagram.com/maca_dtallitos/",
    facebook: "https://www.facebook.com/profile.php?id=61556287291037",
    tiktok: "https://www.tiktok.com/@maca.dtallitosflorales",
    maps: "https://maps.app.goo.gl/C8BBvnu9SMW4dmGR6"
  };

  const VIEW_META = {
    home: {
      hash: "#inicio",
      eyebrow: "MACA D'tallitos florales",
      title: "Nuestros ramos",
      story: "hero",
      chroma: "",
      pageTitle: "MACA D'tallitos florales — Ramos hechos a mano en Zamora y Jacona"
    },
    "como-pedir": {
      hash: "#como-pedir",
      eyebrow: "Guía, pagos y políticas",
      title: "Cómo pedir y políticas",
      story: "pasos",
      chroma: "navy",
      pageTitle: "Cómo pedir y políticas — MACA D'tallitos florales"
    },
    resenas: {
      hash: "#resenas",
      eyebrow: "Clientes felices",
      title: "Reseñas reales (15)",
      story: "catalogo",
      chroma: "blush",
      pageTitle: "Reseñas de clientes — MACA D'tallitos florales"
    },
    redes: {
      hash: "#redes",
      eyebrow: "Instagram y Facebook",
      title: "Nuestro día a día",
      story: "hero",
      chroma: "midnight",
      pageTitle: "Redes y publicaciones recientes — MACA D'tallitos florales"
    },
    nosotras: {
      hash: "#nosotras",
      eyebrow: "Quiénes hacemos MACA",
      title: "Detrás de cada d'tallito",
      story: "hero",
      chroma: "cream",
      pageTitle: "Nosotras — MACA D'tallitos florales"
    }
  };

  // Mi página (#565, tarea 3.2): respuesta pública de /datos/pagina.json. Si no llega o falla, todo queda como hoy.
  let paginaPublicada = null;

  function apiPaginaDatos() {
    return typeof window !== "undefined" ? window.MacaPaginaDatos : null;
  }

  function textoPagina(elemento, valor) {
    const api = apiPaginaDatos();
    if (api && typeof api.ponerTexto === "function") return api.ponerTexto(elemento, valor);
    elemento.textContent = valor === undefined || valor === null ? "" : String(valor);
    return elemento;
  }

  function rutaImagenPagina(llave) {
    const api = apiPaginaDatos();
    if (api && typeof api.rutaImagen === "function") return api.rutaImagen(llave);
    return "/datos/img/" + llave;
  }

  // Un grupo guardado en Mi página es autoritativo aunque hoy esté vacío (su último visible se ocultó). Sin señal,
  // como en una respuesta antigua o una caída, se conserva el paquete.
  function grupoPublicadoPagina(grupo) {
    const api = apiPaginaDatos();
    if (api && typeof api.grupoPublicado === "function") return api.grupoPublicado(paginaPublicada, grupo);
    if (!paginaPublicada) return false;
    const nombre = grupo === "bouquets" ? "ramos" : grupo === "reviews" ? "resenas" : grupo;
    if (paginaPublicada.publicado && typeof paginaPublicada.publicado === "object") {
      return paginaPublicada.publicado[nombre] === true;
    }
    if (!paginaPublicada.published || typeof paginaPublicada.published !== "object") return false;
    const claves = { ramos: "bouquets", resenas: "reviews", blog: "blog", redes: "redes" };
    return paginaPublicada.published[claves[nombre] || nombre] === true;
  }

  function ranuraPublicada(slot) {
    return paginaPublicada && paginaPublicada.nosotras ? paginaPublicada.nosotras[slot] : "";
  }

  function ranuraSrc(slot, fallback) {
    const key = ranuraPublicada(slot);
    return key ? rutaImagenPagina(key) : fallback;
  }

  function ranuraSrcsetAttr(slot, fallback) {
    return ranuraPublicada(slot) ? "" : ` data-founder-srcset="${fallback}"`;
  }

  // Si la foto publicada de una ranura no carga, vuelve a la del paquete (pagina-datos.js, respaldoDeImagen). La ruta
  // es fija del paquete, nunca un dato de la respuesta.
  function ranuraRespaldoAttr(slot, fallback) {
    return ranuraPublicada(slot) ? ` data-respaldo117="${fallback}"` : "";
  }

  // Entradas publicadas por tipo (M3 de #565): las de redes sustituyen a publicaciones.json y las del blog a blog.json,
  // cada una solo si hay al menos una de su tipo; una nunca vacía ni duplica la otra sección.
  function entradasPorTipo() {
    const entradas = paginaPublicada && Array.isArray(paginaPublicada.entradas) ? paginaPublicada.entradas : [];
    const api = apiPaginaDatos();
    if (api && typeof api.dividirEntradas === "function") return api.dividirEntradas(entradas);
    return {
      redes: entradas.filter((entrada) => entrada && entrada.tipo === "red"),
      blogs: entradas.filter((entrada) => entrada && entrada.tipo === "blog")
    };
  }

  // Feed de Redes y blog aparte (v1.17, #565): pagina-datos.js, feedDeRedes.
  function feedDeRedesPagina() {
    const entradas = paginaPublicada && Array.isArray(paginaPublicada.entradas) ? paginaPublicada.entradas : [];
    const api = apiPaginaDatos();
    if (api && typeof api.feedDeRedes === "function") return api.feedDeRedes(entradas);
    const { redes, blogs } = entradasPorTipo();
    return redes.length > 0 ? { feed: [...redes, ...blogs], blogAparte: [] } : { feed: [], blogAparte: blogs };
  }

  // El blog del paquete (blog.json) se conserva mientras no haya entradas del blog publicadas ni un blog guardado
  // (aunque esté vacío). Con solo entradas de redes, Mi página no vuelve autoritativo el blog ni lo oculta.
  function blogEstaticoBloqueado() {
    return entradasPorTipo().blogs.length > 0 || grupoPublicadoPagina("blog");
  }

  // Enlace de una entrada de redes: https y solo los hosts permitidos (pagina-datos.js); otro, ninguno.
  function enlaceSeguroPagina(url) {
    const api = apiPaginaDatos();
    return api && typeof api.enlaceSeguro === "function" ? api.enlaceSeguro(url) || "" : "";
  }

  const paginaLista = (() => {
    const api = apiPaginaDatos();
    return api && typeof api.cargarPagina === "function"
      ? api.cargarPagina().catch(() => null)
      : Promise.resolve(null);
  })();

  function waUrl(message) {
    return `${LINKS.whatsappBase}?text=${encodeURIComponent(message)}`;
  }

  const FALLBACK_REDUCED_MQL = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FALLBACK_FINE_MQL = window.matchMedia("(hover: hover) and (pointer: fine)");
  // Cómo pedir ligera en celular (Ignacio, 13 dic: «un swipe muy agresivo llega hasta las políticas»): en pantallas
  // de teléfono la guía deja la pista pegajosa de 10 pantallas y va en flujo normal, con paradas suaves por sección.
  const CP_LITE_MQL = window.matchMedia("(max-width: 639px), (max-width: 959px) and (pointer: coarse)");
  const NOOP = () => {};
  const FALLBACK_APP_API = Object.freeze({
    playSound: NOOP,
    launchWhatsAppPetal: NOOP,
    prefersReducedMotion: () => FALLBACK_REDUCED_MQL.matches,
    hasFinePointer: () => FALLBACK_FINE_MQL.matches,
    unmountShowcaseViewer: NOOP,
    restoreShowcaseAfterDialog: NOOP
  });
  const appApi = () => window.MacaApp || FALLBACK_APP_API;
  const cpPhone = () => CP_LITE_MQL.matches;
  const cpCompact = () => document.documentElement.dataset.macaGuia === "compacta";
  const cpLite = () => cpPhone() && appApi().prefersReducedMotion();
  const cpStatic = () => appApi().prefersReducedMotion();
  // En teléfono no hay «Seis tiempos clave»: «Ir a políticas» llega a las preguntas, que traen las seis cifras.
  const cpTarget = (selector) => selector === "#politicas-oficiales" ? "#politicas-preguntas" : selector;
  // Cuántos ramos se ven (#259). Si el catálogo no ha cargado, app.js escribe el número al terminar.
  const totalRamosHtml = () => `<span data-total-ramos>${appApi().totalRamos?.() || ""}</span>`;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  let cpCache = null;
  function cacheComoPedirRefs(container) {
    cpCache?.trackObserver?.disconnect();
    cpCache?.faqObserver?.disconnect();
    const masterTrack = container.querySelector("#cp-story-track");
    const l1 = container.querySelector('.cp-layer[data-cp-layer="s1"]');
    const l2 = container.querySelector('.cp-layer[data-cp-layer="s2"]');
    const l3 = container.querySelector('.cp-layer[data-cp-layer="s3"]');
    if (!masterTrack || !l1 || !l2 || !l3) {
      cpCache = null;
      return;
    }
    const faqWrap = container.querySelector("#politicas-preguntas");
    cpCache = {
      container,
      masterTrack,
      background: Array.from(document.querySelector("#cp-ambient")?.children || []),
      backgroundSegment: -1,
      lastOverlayOpacity: "",
      sticky: masterTrack.querySelector(".cp-master-sticky"),
      faqWrap,
      faqDirty: true,
      studioLight: container.querySelector("#cp-studio-light"),
      initialized: false,
      centerDx: 0,
      centerDy: 0,
      geometry: null,
      lastStep: 0,
      targetG: 0,
      drawnG: 0,
      lastBgRgb: "",
      targetProgress: { p1: 0, p2: 0, p3: 0 },
      progress: { p1: 0, p2: 0, p3: 0 },
      layers: { s1: l1, s2: l2, s3: l3 },
      s1Parts: {
        cue: l1.querySelector(".cp-s1-cue"),
        title: l1.querySelector("#cp-hero-title"),
        lead: l1.querySelector(".cp-s1-lead"),
        actions: l1.querySelector(".cp-s1-actions"),
        tracking: l1.querySelector(".r3-seguimiento"),
        gusts: l1.querySelector(".cp-wind-gusts"),
        windPetals: Array.from(l1.querySelectorAll(".cp-wind-p"), (el) => ({
          el, lane: Number(el.dataset.windLane), depth: Number(el.dataset.windDepth), phase: Number(el.dataset.windPhase)
        })),
        stage: l1.querySelector(".cp-s1-stage"),
        cluster: l1.querySelector(".cp-gift-cluster"),
        halo: l1.querySelector(".cp-gift-halo"),
        back: l1.querySelector(".cp-gift-back"),
        bouquet: l1.querySelector(".cp-gift-bouquet"),
        front: l1.querySelector(".cp-gift-front"),
        lid: l1.querySelector(".cp-gift-lid"),
        ribbon: l1.querySelector(".cp-gift-ribbon"),
        bow: l1.querySelector(".cp-gift-bow"),
        bowSparkle: l1.querySelector(".cp-bow-sparkle"),
        lidPetals: Array.from(l1.querySelectorAll(".cp-lid-petal"))
      },
      s2Parts: {
        top: l2.querySelector(".cp-s2-top"),
        ribbonPath: l2.querySelector("#cp-steps-ribbon-path"),
        ribbonEndBow: l2.querySelector(".cp-ribbon-end-bow"),
        label: l2.querySelector("#steps-progress-label"),
        slides: Array.from(l2.querySelectorAll(".cp-step-slide")).map((sl) => ({
          el: sl,
          numFill: sl.querySelector(".cp-step-num-fill"),
          number: sl.querySelector(".cp-step-num-wrap"),
          art: sl.querySelector(".cp-step-art"),
          maskInner: sl.querySelector(".cp-mask-inner"),
          statement: sl.querySelector(".cp-step-statement"),
          artText: sl.querySelector("svg text"),
          strokes: Array.from(sl.querySelectorAll(".cp-art-stroke, .cp-art-ring-stroke")),
          halfRibbon: sl.querySelector(".cp-art-half-ribbon"),
          dots: Array.from(sl.querySelectorAll(".cp-art-dot")),
          calFlap: sl.querySelector(".cp-art-cal-flap"),
          travelBox: sl.querySelector(".cp-art-travel-box"),
          routePoints: sl.querySelector(".cp-art-route") ? CP_ROUTE_POINTS : null
        })),
        indexBtns: Array.from(l2.querySelectorAll(".cp-index-btn"))
      },
      s3Parts: {
        moments: Array.from(l3.querySelectorAll(".cp-s3-moment")),
        title: l3.querySelector(".cp-eyebrow-h2"),
        mapCopy: l3.querySelector(".cp-s3-m1-copy"),
        sigRoute: l3.querySelector("#cp-sig-route-path"),
        mapZone: l3.querySelector(".cp-map-zone-group"),
        mapPin: l3.querySelector(".cp-map-pin-group"),
        zamora: l3.querySelector(".cp-sig-place-zamora"),
        jacona: l3.querySelector(".cp-sig-place-jacona"),
        odoTrack: l3.querySelector(".cp-odometer-track"),
        odoItems: [...l3.querySelectorAll(".cp-odometer-item")],
        payWords: Array.from(l3.querySelectorAll(".cp-pay-word")),
        goldLine: l3.querySelector(".cp-s3-gold-line"),
        storeSteps: Array.from(l3.querySelectorAll(".cp-s3-m4 :is(.cp-s3-address, .cp-s3-mini, .cp-s3-actions)"))
      },
      faqGroups: Array.from(faqWrap.querySelectorAll(".policy-group"))
    };
    const trackObserver = new ResizeObserver(() => {
      if (!cpCache || activeView !== "como-pedir") return;
      cpCache.geometry = null;
      cpCache.faqDirty = true;
      requestScrubTick();
    });
    trackObserver.observe(masterTrack);
    trackObserver.observe(cpCache.s1Parts.stage);

    let faqSyncTimer = 0;
    const faqObserver = new ResizeObserver(() => {
      if (!cpCache || activeView !== "como-pedir") return;
      cpCache.faqDirty = true;
      window.clearTimeout(faqSyncTimer);
      faqSyncTimer = window.setTimeout(() => {
        faqSyncTimer = 0;
        if (activeView === "como-pedir" && cpCache) requestScrubTick();
      }, 300);
    });
    faqObserver.observe(faqWrap);
    cpCache.trackObserver = trackObserver;
    cpCache.faqObserver = faqObserver;
  }

  function clamp01(val) {
    return val <= 0 ? 0 : val >= 1 ? 1 : val;
  }

  function easeInOutCubic(t) {
    const x = clamp01(t);
    if (x < 0.5) return 4 * x * x * x;
    const u = -2 * x + 2;
    return 1 - (u * u * u) * 0.5;
  }

  function rangeEase(p, start, end) {
    const t = clamp01((p - start) / Math.max(0.0001, end - start));
    return easeInOutCubic(t);
  }

  function easeOutBack(t, c1 = 2.15) {
    const u = clamp01(t) - 1;
    return 1 + (c1 + 1) * u * u * u + c1 * u * u;
  }

  function clearComoPedirInlineStyles() {
    cpCache.masterTrack.querySelectorAll("[style], [inert], [data-cp-interactive]").forEach((el) => {
      el.removeAttribute("style");
      if (el.hasAttribute("data-cp-interactive")) {
        el.inert = false;
        el.removeAttribute("aria-hidden");
        el.removeAttribute("data-cp-interactive");
      }
    });
    cpCache.faqGroups.forEach((group) => group.classList.remove("is-in-view"));
  }

  // Modo de la guía: «stage» (pista con escenas) o «lite» (teléfono, flujo normal). Lo lee el CSS por data-cp-mode.
  function syncCpMode() {
    const lite = cpLite();
    const container = cpCache?.container || document.getElementById("view-como-pedir");
    if (container) {
      container.dataset.cpMode = lite ? "lite" : "stage";
      container.toggleAttribute("data-cp-pasos-movil", cpPhone() && !cpStatic());
      container.toggleAttribute("data-cp-compacta", cpCompact());
    }
    const on = lite && activeView === "como-pedir";
    if (on) document.body.dataset.cpMode = "lite";
    else delete document.body.dataset.cpMode;
    document.documentElement.classList.toggle("cp-lite-snap", on);
    syncCpLiteReveal(container, on);
  }

  // En teléfono toda la guía va en la banda clara de la luz (oscura en Noche y Madrugada), sin cambios de fondo.
  function syncCpLiteTone(container) {
    // Madrugada vive dentro de Noche (html[data-fase]), así que basta con la luz del body.
    const dark = document.body.dataset.atmosphere === "noche";
    const tone = dark ? "dark" : "light";
    if (container.dataset.cpTone !== tone) container.dataset.cpTone = tone;
    if (activeView !== "como-pedir") return;
    const chroma = dark ? "navy" : "cream";
    if (document.body.dataset.chroma !== chroma) document.body.dataset.chroma = chroma;
  }

  // Aparición suave de cada paso, momento y grupo de preguntas al entrar en pantalla. Sin JS o con movimiento
  // reducido todo queda visible desde el inicio (la clase cp-lite-anim es la que oculta).
  let cpLiteObserver = null;
  function syncCpLiteReveal(container, on) {
    cpLiteObserver?.disconnect();
    cpLiteObserver = null;
    if (!container) return;
    const animate = on && !appApi().prefersReducedMotion() && "IntersectionObserver" in window;
    container.classList.toggle("cp-lite-anim", animate);
    if (!animate) return;
    cpLiteObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-lite-in");
        cpLiteObserver?.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    container.querySelectorAll(".cp-step-slide, .cp-s3-moment, .policy-group").forEach((el) => {
      if (!el.classList.contains("is-lite-in")) cpLiteObserver.observe(el);
    });
  }

  /* ---------------- Visor completo de capturas (#proof-dialog) ---------------- */
  const proofDialog = document.getElementById("proof-dialog");
  const proofCloseBtn = document.getElementById("proof-close");
  const proofImg = document.getElementById("proof-img");
  const proofTag = document.getElementById("proof-tag");
  const proofTitle = document.getElementById("proof-dialog-title");
  const proofQuote = document.getElementById("proof-quote");
  const proofReply = document.getElementById("proof-reply");
  const proofContext = document.getElementById("proof-context");
  const proofPrevBtn = document.getElementById("proof-prev");
  const proofNextBtn = document.getElementById("proof-next");
  const proofCounter = document.getElementById("proof-counter");
  const proofWhatsapp = document.getElementById("proof-whatsapp");

  let activeProofIndex = 0;
  let lastProofTrigger = null;
  let proofAnims = [];
  const proofFrameWrap = proofDialog ? proofDialog.querySelector(".proof-frame-wrap") : null;
  const proofTextEls = [proofTag, proofTitle, proofQuote, proofReply, proofContext].filter(Boolean);

  function cancelProofAnims() {
    while (proofAnims.length > 0) {
      const a = proofAnims.pop();
      if (a && typeof a.cancel === "function") a.cancel();
    }
  }

  function renderProofAtIndex(index, direction = 0) {
    if (!proofDialog) return;
    cancelProofAnims();

    activeProofIndex = ((index % REVIEWS_DATA.length) + REVIEWS_DATA.length) % REVIEWS_DATA.length;
    const rev = REVIEWS_DATA[activeProofIndex];
    if (proofImg) {
      proofImg.src = rev.img;
      proofImg.alt = `Captura real completa de reseña: ${rev.tag} (${rev.channel})`;
    }
    // K-06 a K-09 C (tanda 2): la captura ya dice la reseña; el visor nombra el ramo y, arriba, el tipo y el canal.
    const proofPartes = String(rev.context || "").split(" · ");
    const proofCanal = proofPartes.length > 1 ? proofPartes.pop() : "";
    if (proofTag) proofTag.textContent = proofCanal ? `${rev.tag} · ${proofCanal}` : rev.tag;
    if (proofTitle) proofTitle.textContent = proofPartes.join(" · ");
    if (proofQuote) proofQuote.textContent = rev.quote;
    if (proofReply) {
      proofReply.textContent = rev.reply || "";
      proofReply.hidden = !String(rev.reply || "").trim();
    }
    if (proofContext) proofContext.textContent = `Fuente verificada: ${rev.channel} de MACA D'tallitos florales`;
    if (proofCounter) proofCounter.textContent = `${activeProofIndex + 1} / ${REVIEWS_DATA.length}`;
    if (proofWhatsapp) {
      proofWhatsapp.href = waUrl(`Hola, vi la reseña «${rev.tag}» de MACA y me gustaría cotizar un ramo así`);
    }

    if (direction !== 0 && !appApi().prefersReducedMotion()) {
      const dir = direction > 0 ? 1 : -1;
      const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
      if (proofFrameWrap && typeof proofFrameWrap.animate === "function") {
        proofAnims.push(
          proofFrameWrap.animate(
            [
              { opacity: 0.25, transform: `translate3d(${dir * 42}px, 0, 0) scale(0.985)` },
              { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" }
            ],
            { duration: 240, easing, fill: "none" }
          )
        );
      }
      for (const el of proofTextEls) {
        if (typeof el.animate === "function") {
          proofAnims.push(
            el.animate(
              [
                { opacity: 0.18, transform: `translate3d(${dir * 24}px, 0, 0)` },
                { opacity: 1, transform: "translate3d(0, 0, 0)" }
              ],
              { duration: 220, easing, fill: "none" }
            )
          );
        }
      }
    }
  }

  function openProofDialog(revId, triggerEl) {
    if (!proofDialog) return;
    cancelProofClosing();
    lastProofTrigger = triggerEl || document.activeElement;
    renderProofAtIndex(REVIEWS_INDEX_BY_ID.get(revId) ?? 0, 0);
    appApi().playSound("roce-amplio", { tag: "captura-resena" });
    if (!proofDialog.open) proofDialog.showModal();
    document.body.classList.add("is-dialog-open");
    if (proofCloseBtn) proofCloseBtn.focus({ preventScroll: true });
  }

  // Auditoría de craft (CR-11): el visor sale como entra, pero más corto: 180 ms de opacidad y 8 px hacia abajo, con el
  // fondo desvaneciéndose a la par. Con movimiento reducido solo opacidad en 120 ms.
  // Revisión adversarial C-06: la salida parte de los valores que se ven en ese momento (si la entrada iba a la mitad,
  // no salta primero a opaco). C-11: abrir otra vez o cambiar de vista cancela una salida pendiente.
  let proofClosing = null;
  let proofClosingBackdrop = null;
  function cancelProofClosing() {
    const exit = proofClosing;
    const backdrop = proofClosingBackdrop;
    proofClosing = null;
    proofClosingBackdrop = null;
    exit?.cancel();
    backdrop?.cancel();
  }
  function closeProofDialog() {
    if (!proofDialog?.open || proofClosing) return;
    if (typeof proofDialog.animate !== "function") { proofDialog.close(); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing = { duration: reduce ? 120 : 180, easing: "ease-out", fill: "forwards" };
    const now = getComputedStyle(proofDialog);
    const exit = proofDialog.animate(reduce
      ? [{ opacity: now.opacity }, { opacity: 0 }]
      : [{ opacity: now.opacity, transform: now.transform }, { opacity: 0, transform: "translate3d(0, 8px, 0)" }], timing);
    let backdrop = null;
    try {
      const veil = getComputedStyle(proofDialog, "::backdrop").opacity || "1";
      backdrop = proofDialog.animate([{ opacity: veil }, { opacity: 0 }], { ...timing, pseudoElement: "::backdrop" });
    } catch (_e) { backdrop = null; }
    proofClosing = exit;
    proofClosingBackdrop = backdrop;
    const finish = () => {
      if (proofClosing !== exit) return;
      proofClosing = null;
      proofClosingBackdrop = null;
      if (proofDialog.open) proofDialog.close();
      exit.cancel();
      backdrop?.cancel();
    };
    exit.finished.then(finish, finish);
  }

  if (proofCloseBtn) proofCloseBtn.addEventListener("click", closeProofDialog);
  if (proofPrevBtn) {
    proofPrevBtn.addEventListener("click", () => {
      appApi().playSound("roce");
      renderProofAtIndex(activeProofIndex - 1, -1);
    });
  }
  if (proofNextBtn) {
    proofNextBtn.addEventListener("click", () => {
      appApi().playSound("roce");
      renderProofAtIndex(activeProofIndex + 1, 1);
    });
  }
  if (proofDialog) {
    proofDialog.addEventListener("close", () => {
      cancelProofAnims();
      document.body.classList.remove("is-dialog-open");
      if (lastProofTrigger?.isConnected && typeof lastProofTrigger.focus === "function") {
        lastProofTrigger.focus();
      }
      lastProofTrigger = null;
    });
    proofDialog.addEventListener("click", (event) => {
      if (event.target === proofDialog) closeProofDialog();
    });
    proofDialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeProofDialog();
    });
    proofDialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        appApi().playSound("roce");
        renderProofAtIndex(activeProofIndex - 1, -1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        appApi().playSound("roce");
        renderProofAtIndex(activeProofIndex + 1, 1);
      }
    });
  }

  /* ---------------- Enrutamiento, cortina y scroll bidireccional ---------------- */
  const builtViews = new Set(["home"]);
  const curtainEl = document.getElementById("view-curtain");
  const curtainEyebrow = document.getElementById("curtain-eyebrow");
  const curtainTitle = document.getElementById("curtain-title");
  const curtainPetals = document.getElementById("curtain-petals");
  const viewAnnounce = document.getElementById("view-announce");
  const scrollProgressEl = document.getElementById("scroll-progress");

  let founderStory = null;
  const FOUNDER_WINDOWS = [0, 0.30, 0.57, 0.79, 1];
  const FOUNDER_HOLDS = [0.22, 0.50, 0.69, 0.91];
  // Entrada de Nosotras (#195, 6 dic): al llegar, el título sube, el retrato aparece y las notas entran una a una.
  const FOUNDER_INTRO_MS = 1300;
  const FOUNDER_SNAP_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", " "]);
  const easeOutCubic = (x) => 1 - (1 - x) ** 3;
  const introStep = (t, from, to) => easeOutCubic(clamp01((t - from) / (to - from)));
  let scrollSoundIntent = 0;
  let scrollSoundFrame = null;
  let reducedScrollBeats = null;
  let pencilNextGrainAt = 0;
  const founderNoteReveals = new Float32Array(10).fill(-1);
  // Tinta que se pinta en cada nota de Daniela (0–4) y Stephanie (5–9); la escribe paintFounderStory.
  const founderInk = new Float32Array(10).fill(1);
  let pencilDrawing = false;
  let activeView = "home";
  let isTransitioning = false;
  let scrubRafId = 0;
  let enteringTimerId = 0;
  let curtainTimers = [];
  let pendingTransition = null;
  let curtainSkyUnsub = null;
  let curtainSkyLastPaint = 0;
  let curtainSkyTimer = 0;
  let curtainSkyPending = null;

  /* Rueda nativa con un solo suavizado visual y ajuste al terminar el gesto. */
  const CP_PROGRESS_LERP = 0.12;
  const CP_SNAP_IDLE_MS = 180;
  const CP_SNAP_DURATION_MS = 580;
  const CP_SCROLL_KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"]);
  let viewListenersAbort = null;
  let userScrollArmed = false;
  let activeTouchCount = 0;
  let snapTimerId = 0;
  let cpSnap = null;
  let lastSnapInfo = null;

  /* ---------------- Ventanas globales del escenario único, interpolación RGB y snap asistido ---------------- */
  const CP_GUIDE_END = 0.881;
  const CP_SEGMENTS = {
    s1: { gA: 0, gB: 0.210 / CP_GUIDE_END, holdG: 0 },
    s2: { gA: 0.193 / CP_GUIDE_END, gB: 0.532 / CP_GUIDE_END, holdG: 0.235 / CP_GUIDE_END },
    s3: { gA: 0.519 / CP_GUIDE_END, gB: 1, holdG: 0.590 / CP_GUIDE_END }
  };

  function sceneG(scene, progress) {
    const { gA, gB } = CP_SEGMENTS[scene];
    return gA + (gB - gA) * progress;
  }

  const CP_STEP_HOLDS = [0.125, 0.375, 0.625, 0.875];
  const CP_MOMENT_HOLDS = [0.195, 0.35, 0.455, 0.556, 0.638, 0.725, 0.887];
  const CP_SNAP_STOPS = [
    { g: 0, scene: "s1" }, { g: 0.112 / CP_GUIDE_END, scene: "s1" },
    ...CP_STEP_HOLDS.map((p) => ({ g: sceneG("s2", p), scene: "s2" })),
    ...CP_MOMENT_HOLDS.map((p) => ({ g: sceneG("s3", p), scene: "s3" })),
    { g: 1, scene: "s3" }
  ];

  const CP_COMPACT_PAYMENT_HOLDS = [.735, .81, .91];
  const CP_PHONE_STOPS = [
    0, .136 / CP_GUIDE_END,
    ...CP_STEP_HOLDS.map(p => sceneG("s2",p)),
    ...[.31,.49,.62,...CP_COMPACT_PAYMENT_HOLDS].map(p => sceneG("s3",p)),
    1
  ];
  let cpPhoneTouch = null;
  let founderPhoneTouch = null;

  function startPhoneDrag(touch) {
    return { id: touch.identifier, x: touch.clientX, y: touch.clientY, start: scrollY, delta: 0 };
  }

  function movePhoneDrag(event, drag, destinationFor) {
    const touch = event.touches[0];
    if (event.touches.length !== 1 || touch.identifier !== drag.id) return false;
    const dx = touch.clientX - drag.x;
    const dy = drag.y - touch.clientY;
    if (!drag.axis) {
      if (Math.hypot(dx, dy) < 7) return true;
      if (Math.abs(dx) >= Math.abs(dy) * 1.1) return false;
      drag.axis = "vertical";
    }
    if (event.cancelable) event.preventDefault();
    drag.delta = dy;
    drag.dest = destinationFor(dy);
    const reach = Math.abs(drag.dest - drag.start);
    const drawn = Math.min(reach, Math.abs(dy) * 1.8);
    window.scrollTo({ top: drag.start + Math.sign(dy) * drawn, behavior: "instant" });
    return true;
  }

  // Una pasada táctil recorre un tramo. La posición sigue el dedo y el resto de la página conserva su scroll nativo.
  function beginCpPhoneTouch(event) {
    const node = event.target instanceof Element ? event.target : null;
    if (!cpPhone() || cpStatic() || !cpCache || event.touches.length !== 1 || !node?.closest(".cp-master-sticky")) return;
    if (node.closest("dialog[open], #audio-settings")) return;
    const {top,span} = getCpGeometry();
    if (scrollY > top+span+3) return;
    cpPhoneTouch = { ...startPhoneDrag(event.touches[0]), top, span };
  }

  function moveCpPhoneTouch(event) {
    const drag = cpPhoneTouch;
    if (!drag) return;
    const handled = movePhoneDrag(event, drag, (dy) => {
      const here = clamp01((drag.start - drag.top) / drag.span);
      const stops = cpCompact() ? CP_PHONE_STOPS : CP_SNAP_STOPS.map(stop => stop.g);
      const limit = dy < 0 ? (stops.findLast(p => p < here - .006) ?? 0) : (stops.find(p => p > here + .006) ?? 1);
      return dy < 0 && drag.start <= drag.top + 7 ? 0 : drag.top + limit * drag.span;
    });
    if (!handled) cpPhoneTouch = null;
  }

  function endCpPhoneTouch(cancelled) {
    const drag = cpPhoneTouch;
    cpPhoneTouch = null;
    if (!drag?.axis) return false;
    userScrollArmed = false;
    cancelComoPedirSnap();
    const crossed = !cancelled && Math.abs(drag.delta)>=24;
    let destination = crossed ? drag.dest : drag.start;
    if (crossed && drag.delta>0 && drag.start>=drag.top+drag.span-7) {
      const {maxScroll,faqTop} = getCpGeometry();
      const head = document.documentElement.dataset.macaCabeceraScroll === "fija" ? document.querySelector(".site-header").offsetHeight : 0;
      destination = Math.min(maxScroll,Math.max(drag.start+innerHeight*.45,faqTop-head-18));
    }
    if (Math.abs(destination-scrollY)>1) {
      cpSnap={startY:scrollY,distance:destination-scrollY};
      requestScrubTick();
    }
    return true;
  }

  const CP_SCROLL_BEATS = [
    [sceneG("s1", 0.58), "caja"],
    [sceneG("s1", 0.78), "liston"],
    ...[0.25, 0.50, 0.75].map((p) => [sceneG("s2", p), "viaje-tarjeta"]),
    ...[0, 1, 2, 3].map((i) => [sceneG("s2", (i + 0.20) / 4), "viaje-tarjeta"]),
    [sceneG("s2", 0.972), "viaje-cierre"],
    [sceneG("s3", 0.059), "entrega-mapa"],
    [sceneG("s3", 0.402), "entrega-turnos"],
    [sceneG("s3", 0.56), "entrega-pago"]
  ].sort((a, b) => a[0] - b[0]);

  const FOUNDER_SCROLL_BEATS = [
    [FOUNDER_WINDOWS[3] + (1 - FOUNDER_WINDOWS[3]) * 0.14, "firma"]
  ];

  // A straight RGB mix between cream and navy passes through a dull grey. Each cream ↔ navy crossing goes
  // through brand blues instead: ink #2E4A63, logo blue #7998B5 and soft blue #EAF2F7.
  const CP_NAVY = [36, 58, 78];
  const CP_CREAM = [245, 241, 234];
  const CP_BLUE_RAMP = [[0.33, [46, 74, 99]], [0.6, [121, 152, 181]], [0.85, [234, 242, 247]]];
  const cpBlueCrossing = (from, to, fromColor) => {
    const steps = fromColor === CP_NAVY ? CP_BLUE_RAMP : CP_BLUE_RAMP.map(([t, rgb]) => [1 - t, rgb]).reverse();
    return steps.map(([t, rgb]) => [from + (to - from) * t, rgb]);
  };

  const CP_BG_STOPS = [
    [0.000, [36, 58, 78]],
    [0.177, [36, 58, 78]],
    ...cpBlueCrossing(0.177, 0.225, CP_NAVY),
    [0.225, [245, 241, 234]],
    [sceneG("s2", 0.213), [245, 241, 234]],
    [sceneG("s2", 0.287), [245, 236, 213]], // Crema + 20 % de dorado claro
    [sceneG("s2", 0.463), [245, 236, 213]],
    [sceneG("s2", 0.537), [237, 242, 233]],
    [sceneG("s2", 0.713), [237, 242, 233]],
    [sceneG("s2", 0.787), [245, 241, 234]],
    [0.501, [245, 241, 234]],
    ...cpBlueCrossing(0.501, 0.553, CP_CREAM),
    [0.553, [36, 58, 78]],
    [sceneG("s3", 0.733), [36, 58, 78]],
    ...cpBlueCrossing(sceneG("s3", 0.733), sceneG("s3", 0.807), CP_NAVY),
    [sceneG("s3", 0.807), [245, 241, 234]],
    [0.850, [245, 241, 234]],
    [0.890, [255, 253, 249]],
    [1.000, [255, 253, 249]]
  ];

  // Luz de tarde (#142, decisión D1): en Noche y Atardecer el recorrido cambia sus tonos claros por los de
  // esa luz, los mismos que luz-de-tarde.css da a --cp-cream y --cp-paper. El azul tinta no cambia.
  const CP_ATMO_SWAPS = {
    noche: {
      "46,74,99": [32, 51, 69],
      "121,152,181": [28, 44, 60],
      "234,242,247": [24, 38, 52],
      "245,241,234": [22, 35, 48],
      "245,236,213": [30, 38, 44],
      "237,242,233": [24, 40, 40],
      "255,253,249": [27, 42, 57]
    },
    atardecer: {
      "234,242,247": [228, 226, 220],
      "245,241,234": [233, 222, 201],
      "245,236,213": [235, 220, 188],
      "237,242,233": [222, 226, 207],
      "255,253,249": [241, 230, 211]
    }
  };
  let cpStopsAtmosphere = "";
  let cpStops = CP_BG_STOPS;
  let cpSwatches = [];

  function cpStopsForAtmosphere(cache) {
    const atmosphere = document.body.dataset.atmosphere || "dia";
    if (atmosphere !== cpStopsAtmosphere) {
      cpStopsAtmosphere = atmosphere;
      const swaps = CP_ATMO_SWAPS[atmosphere] || {};
      cpStops = CP_BG_STOPS.map(([position, rgb]) => [position, swaps[rgb.join(",")] || rgb]);
      cpSwatches = cpStops.map(([, rgb]) => `rgb(${rgb.join(", ")})`);
      cache.backgroundSegment = -1;
    }
    return cpStops;
  }

  function paintCpBackground(progress, cache) {
    const stops = cpStopsForAtmosphere(cache);
    const p = clamp01(progress);
    const lastIdx = stops.length - 1;
    let end = cache.backgroundSegment;
    if (end < 1 || end > lastIdx || p > stops[end][0] || p < stops[end - 1][0]) {
      end = lastIdx;
      for (let i = 1; i <= lastIdx; i += 1) {
        if (p <= stops[i][0]) { end = i; break; }
      }
    }
    const [startG, startRgb] = stops[end - 1];
    const [endG, endRgb] = stops[end];
    const mix = rangeEase(p, startG, endG);
    const [base, overlay] = cache.background;
    const before = cpSwatches[end - 1];
    const after = cpSwatches[end];
    if (cache.backgroundSegment !== end) {
      cache.backgroundSegment = end;
      if (base) base.style.backgroundColor = before;
      if (overlay) overlay.style.backgroundColor = after;
    }
    const nextOpacity = before === after ? "0" : mix.toFixed(4);
    if (overlay && cache.lastOverlayOpacity !== nextOpacity) {
      cache.lastOverlayOpacity = nextOpacity;
      overlay.style.opacity = nextOpacity;
    }
    const r = Math.round(startRgb[0] + (endRgb[0] - startRgb[0]) * mix);
    const g = Math.round(startRgb[1] + (endRgb[1] - startRgb[1]) * mix);
    const b = Math.round(startRgb[2] + (endRgb[2] - startRgb[2]) * mix);
    cache.lastBgRgb = `rgb(${r}, ${g}, ${b})`;
    return 0.299 * r + 0.587 * g + 0.114 * b > 142 ? "light" : "dark";
  }

  // Al cambiar de luz con Cómo pedir abierto, el fondo se repinta en el acto con el mismo fundido de la luz.
  // Un solo temporizador: si la luz cambia otra vez antes de terminar, el anterior no corta el fundido nuevo.
  let cpAtmoFadeTimer = 0;
  new MutationObserver(() => {
    if (cpCache && activeView === "como-pedir" && cpLite()) syncCpLiteTone(cpCache.container);
    if (!cpCache || cpCache.reduced || activeView !== "como-pedir") return;
    const layers = cpCache.background;
    if (!layers.length) return;
    const ms = parseFloat(getComputedStyle(document.body).getPropertyValue("--atmo-ms")) || 1800;
    const transitionValue = `background-color ${ms}ms cubic-bezier(0.42, 0, 0.25, 1)`;
    for (let i = 0; i < layers.length; i += 1) layers[i].style.transition = transitionValue;
    const G = cpCache.drawnG;
    const tone = paintCpBackground(G, cpCache);
    if (cpCache.container.dataset.cpTone !== tone) cpCache.container.dataset.cpTone = tone;
    const chroma = G >= 0.855 ? "ivory" : tone === "light" ? "cream" : "navy";
    if (document.body.dataset.chroma !== chroma) document.body.dataset.chroma = chroma;
    window.clearTimeout(cpAtmoFadeTimer);
    cpAtmoFadeTimer = window.setTimeout(() => {
      for (let i = 0; i < layers.length; i += 1) layers[i].style.transition = "";
    }, ms + 80);
  }).observe(document.body, { attributes: true, attributeFilter: ["data-atmosphere"] });

  // Tanda 2 (10 dic): dónde acaba la rejilla de «Seis tiempos» con el escenario ya encogido, contado desde arriba de la
  function getCpGeometry() {
    const cache = cpCache;
    if (!cache.geometry) {
      const y = window.scrollY;
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const track = cache.masterTrack.getBoundingClientRect();
      const sticky = cache.sticky.getBoundingClientRect();
      const stage = cache.s1Parts.stage.getBoundingClientRect();
      const faqTop = cache.faqWrap.getBoundingClientRect().top + y;
      cache.centerDx = sticky.left + sticky.width / 2 - stage.left - stage.width / 2;
      cache.centerDy = sticky.top + sticky.height * (vw < 640 ? 0.45 : 0.49) - stage.top - stage.height / 2;
      cache.geometry = {
        top: track.top + y,
        span: Math.max(1, track.height - vh),
        maxScroll: Math.max(1, document.documentElement.scrollHeight - vh),
        vh,
        vw,
        faqStarts: cache.faqGroups.map((group) => faqTop + group.offsetTop - vh * 0.99),
        faqTop
      };
      cache.faqDirty = false;
    } else if (cache.faqDirty) {
      const y = window.scrollY;
      const { vh } = cache.geometry;
      const faqTop = cache.faqWrap.getBoundingClientRect().top + y;
      cache.geometry.maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      cache.geometry.faqStarts = cache.faqGroups.map((group) => faqTop + group.offsetTop - vh * 0.99);
      cache.geometry.faqTop = faqTop;
      cache.faqDirty = false;
    }
    return cache.geometry;
  }

  function getGlobalScrollYForG(progress) {
    const { top, span } = getCpGeometry();
    return Math.max(0, Math.round(top + span * clamp01(progress)));
  }

  function cancelComoPedirSnap() {
    clearTimeout(snapTimerId);
    snapTimerId = 0;
    if (cpSnap && lastSnapInfo) lastSnapInfo.cancelled = true;
    cpSnap = null;
  }

  function advanceCpSnap(now) {
    if (!cpSnap) return false;
    cpSnap.startTime ??= now;
    const elapsed = Math.min(1, (now - cpSnap.startTime) / CP_SNAP_DURATION_MS);
    const u = 1 - elapsed;
    const eased = 1 - u * u * u;
    window.scrollTo({ top: Math.round(cpSnap.startY + cpSnap.distance * eased), behavior: "instant" });
    if (elapsed === 1) cpSnap = null;
    return cpSnap !== null;
  }

  function tryExecuteComoPedirSnap() {
    snapTimerId = 0;
    if (activeView !== "como-pedir" || cpStatic() || !userScrollArmed || activeTouchCount > 0 || !cpCache) return;
    userScrollArmed = false;
    const { top, span, maxScroll } = getCpGeometry();
    const y = window.scrollY;
    if (y < top || y > top + span) return;

    const progress = clamp01((y - top) / span);
    const nextIndex = CP_SNAP_STOPS.findIndex((stop) => stop.g > progress);
    if (nextIndex < 1) return;
    const current = CP_SNAP_STOPS[nextIndex - 1];
    const next = CP_SNAP_STOPS[nextIndex];
    const local = (progress - current.g) / (next.g - current.g);
    if (local >= 0.30 && local <= 0.70) return;
    const dir = local > 0.70 ? "next" : "current";
    const destY = Math.min(maxScroll, getGlobalScrollYForG(dir === "next" ? next.g : current.g));
    if (Math.abs(destY - y) < 4) return;
    cpSnap = { startY: y, distance: destY - y };
    lastSnapInfo = { scene: current.scene, dir, fromP: Number(local.toFixed(3)), destY, cancelled: false };
    requestScrubTick();
  }

  function scheduleComoPedirSnap() {
    clearTimeout(snapTimerId);
    snapTimerId = setTimeout(tryExecuteComoPedirSnap, CP_SNAP_IDLE_MS);
  }

  function onCpWheel(event) {
    if (activeView !== "como-pedir" || cpStatic()) return;
    if (Math.abs(event.deltaY) < Math.abs(event.deltaX) || event.ctrlKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest("dialog[open]")) return;
    cancelComoPedirSnap();
    userScrollArmed = true;
    scheduleComoPedirSnap();
  }

  function onCpTouchStart(event) {
    if (activeView !== "como-pedir") return;
    activeTouchCount = event.touches.length;
    cancelComoPedirSnap();
    userScrollArmed = false;
    beginCpPhoneTouch(event);
  }

  function onCpTouchMove(event) {
    if (activeView !== "como-pedir" || cpStatic()) return;
    if (cpPhoneTouch) { moveCpPhoneTouch(event); return; }
    userScrollArmed = true;
  }

  function onCpTouchEnd(event) {
    if (activeView !== "como-pedir") return;
    activeTouchCount = event.touches.length;
    if (!activeTouchCount && endCpPhoneTouch(event.type === "touchcancel")) return;
    if (!activeTouchCount && userScrollArmed) scheduleComoPedirSnap();
  }

  function onCpPointerDown() {
    if (activeView !== "como-pedir") return;
    cancelComoPedirSnap();
    userScrollArmed = false;
  }

  function onCpKeyDown(event) {
    if (activeView !== "como-pedir" || cpStatic() || !CP_SCROLL_KEYS.has(event.key)) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select")) return;
    cancelComoPedirSnap();
    userScrollArmed = true;
    scheduleComoPedirSnap();
  }

  function syncViewGlobalListeners(targetView) {
    viewListenersAbort?.abort();
    viewListenersAbort = null;
    founderPhoneTouch = null;
    if (targetView !== "como-pedir" && targetView !== "nosotras") return;
    viewListenersAbort = new AbortController();
    const opts = { passive: true, signal: viewListenersAbort.signal };
    for (const type of ["wheel", "touchmove", "keydown"]) {
      window.addEventListener(type, armScrollSound, opts);
    }
    if (targetView === "como-pedir") {
      window.addEventListener("wheel", onCpWheel, opts);
      window.addEventListener("touchstart", onCpTouchStart, opts);
      window.addEventListener("touchmove", onCpTouchMove, { ...opts, passive:false });
      window.addEventListener("touchend", onCpTouchEnd, opts);
      window.addEventListener("touchcancel", onCpTouchEnd, opts);
      window.addEventListener("pointerdown", onCpPointerDown, opts);
      window.addEventListener("keydown", onCpKeyDown, opts);
    } else {
      window.addEventListener("touchstart", beginFounderPhoneTouch, opts);
      window.addEventListener("touchmove", moveFounderPhoneTouch, { ...opts, passive: false });
      window.addEventListener("touchend", endFounderPhoneTouch, opts);
      window.addEventListener("touchcancel", endFounderPhoneTouch, opts);
      for (const type of ["wheel", "keydown"]) window.addEventListener(type, armFounderSnap, opts);
    }
  }

  function resetComoPedirScroll() {
    cancelComoPedirSnap();
    userScrollArmed = false;
    activeTouchCount = 0;
    cpPhoneTouch = null;
  }

  function stopCurtainSkySync() {
    curtainSkyUnsub?.();
    curtainSkyUnsub = null;
    window.clearTimeout(curtainSkyTimer);
    curtainSkyTimer = 0;
    curtainSkyPending = null;
    curtainSkyLastPaint = 0;
    if (!curtainEl) return;
    curtainEl.style.removeProperty("--curtain-c1");
    curtainEl.style.removeProperty("--curtain-c2");
    curtainEl.style.removeProperty("--curtain-c3");
    delete curtainEl.dataset.curtainTone;
  }

  function writeCurtainSky(colors) {
    if (!curtainEl || !colors) return;
    curtainSkyLastPaint = performance.now();
    for (let band = 0; band < 3; band += 1) {
      curtainEl.style.setProperty(`--curtain-c${band + 1}`, colors[band]);
    }
    const channel = (index) => {
      const value = parseInt(colors[1].slice(index, index + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
    curtainEl.dataset.curtainTone = luminance < 0.264 ? "dark" : "light";
  }

  // El cielo avisa en el mismo cuadro en que pinta; en modo ligero se escribe cada 80 ms y siempre el último color.
  function onCurtainSky(colors) {
    if (!curtainEl?.classList.contains("is-running")) return;
    const throttle = window.MacaCielo?.ligero ? 80 : 0;
    const wait = throttle - (performance.now() - curtainSkyLastPaint);
    if (wait <= 0) {
      window.clearTimeout(curtainSkyTimer);
      curtainSkyTimer = 0;
      curtainSkyPending = null;
      writeCurtainSky(colors);
      return;
    }
    curtainSkyPending = colors;
    if (!curtainSkyTimer) {
      curtainSkyTimer = window.setTimeout(() => {
        curtainSkyTimer = 0;
        if (curtainSkyPending && curtainEl?.classList.contains("is-running")) writeCurtainSky(curtainSkyPending);
        curtainSkyPending = null;
      }, wait);
    }
  }

  function startCurtainSkySync() {
    const cielo = window.MacaCielo;
    if (curtainSkyUnsub || !cielo?.onSky) return;
    writeCurtainSky(cielo.currentSkyHex?.());
    curtainSkyUnsub = cielo.onSky(onCurtainSky);
  }

  function clearCurtainTimers() {
    while (curtainTimers.length > 0) {
      window.clearTimeout(curtainTimers.pop());
    }
    stopCurtainSkySync();
  }

  function getCurtainLight() {
    const atm = document.body.dataset.atmosphere || "dia";
    return atm === "noche" && document.documentElement.dataset.fase === "madrugada" ? "madrugada" : atm;
  }

  let enteringViewEl = null;
  let enteringAbort = null;

  function clearAllEnteringStates() {
    if (enteringTimerId) {
      window.clearTimeout(enteringTimerId);
      enteringTimerId = 0;
    }
    enteringAbort?.abort();
    enteringAbort = null;
    if (enteringViewEl) {
      enteringViewEl.classList.remove("is-entering");
      enteringViewEl = null;
    }
  }

  function runEnteringAnimation(viewEl) {
    clearAllEnteringStates();
    if (!viewEl || appApi().prefersReducedMotion()) return;
    enteringViewEl = viewEl;
    enteringAbort = new AbortController();
    void viewEl.offsetWidth;
    viewEl.classList.add("is-entering");
    viewEl.addEventListener(
      "animationend",
      (ev) => {
        if (ev.target === viewEl) clearAllEnteringStates();
      },
      { once: true, signal: enteringAbort.signal }
    );
    enteringTimerId = window.setTimeout(clearAllEnteringStates, 280);
  }

  function finishCurtainImmediately() {
    const running = curtainEl && curtainEl.classList.contains("is-running");
    if (!isTransitioning && !running) return;
    if (pendingTransition && pendingTransition.targetView !== "home" && !vistasListas) return;
    clearCurtainTimers();
    if (pendingTransition) {
      const { targetView, focusTarget } = pendingTransition;
      pendingTransition = null;
      activateViewDOM(targetView, focusTarget, { animateEntry: false });
    }
    if (curtainEl) curtainEl.classList.remove("is-running");
    if (curtainPetals) curtainPetals.replaceChildren();
    isTransitioning = false;
    clearAllEnteringStates();
    stepScrollScrub();
  }

  if (curtainEl) {
    curtainEl.addEventListener("click", finishCurtainImmediately);
  }
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) finishCurtainImmediately();
  });

  // Solo con al menos una entrada del blog; sin ellas el blog de blog.json se queda (M3 de #565).
  function aplicarBlogPublicado(container, blogs) {
    const blog = container.querySelector("#blog-integrado");
    if (!blog || !Array.isArray(blogs) || blogs.length === 0) return false;
    blog.hidden = false;
    blog.replaceChildren();
    const section = document.createElement("div");
    section.className = "blog-seccion";
    const wrap = document.createElement("div");
    wrap.className = "container";
    const header = document.createElement("header");
    header.className = "container r3-blog-cabecera";
    const h2 = document.createElement("h2");
    h2.id = "blog-titulo";
    textoPagina(h2, "Blog de MACA");
    const sub = document.createElement("p");
    textoPagina(sub, "Publicaciones del taller.");
    header.append(h2, sub);
    wrap.appendChild(header);
    const cuerpo = document.createElement("div");
    cuerpo.className = "container";
    const api = apiPaginaDatos();
    for (const entrada of blogs) {
      let nodo;
      if (api && typeof api.crearEntrada === "function") {
        nodo = api.crearEntrada(document, entrada);
      } else {
        nodo = document.createElement("article");
        nodo.className = "pagina-entrada";
        const titulo = document.createElement("h3");
        textoPagina(titulo, entrada.titulo);
        nodo.appendChild(titulo);
        if (entrada.texto) {
          const texto = document.createElement("p");
          textoPagina(texto, entrada.texto);
          nodo.appendChild(texto);
        }
      }
      cuerpo.appendChild(nodo);
    }
    section.append(header, cuerpo);
    blog.appendChild(section);
    return true;
  }

  let redesBlogUI;
  // Con el blog dentro del feed, la dirección #blog elige el filtro «Blog del taller» (#565).
  function mostrarBlogEnFeed(container) {
    const boton = container.querySelector('[data-feed-filter="blog"]');
    if (!boton) return;
    if (boton.getAttribute("aria-pressed") !== "true") boton.click();
    boton.closest(".underline-tabs")?.scrollIntoView({ behavior: appApi().prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }
  function blogEnFeedUI(container) {
    redesBlogUI = { mostrar: section => { if (section === "blog") mostrarBlogEnFeed(container); } };
    // En la primera carga los oyentes de los filtros se enlazan después (bindSubViewInteractions).
    if (location.hash === "#blog") requestAnimationFrame(() => mostrarBlogEnFeed(container));
  }

  function conectarBlogEnRedes(container) {
    const blog = container.querySelector("#blog-integrado");
    let mounted = false;
    container.dataset.redesModo = "debajo";
    // Con entradas de redes en Mi página el blog va dentro del feed (v1.17): esta sección no sale. Si el blog no
    // está guardado y no hay entradas del blog, el blog.json del paquete se conserva.
    if (feedDeRedesPagina().feed.length > 0 && blogEstaticoBloqueado()) {
      blog.hidden = true;
      blogEnFeedUI(container);
      return;
    }
    if (aplicarBlogPublicado(container, feedDeRedesPagina().blogAparte)) {
      blog.hidden = false;
      redesBlogUI = { mostrar: () => {} };
      return;
    }
    // Blog guardado sin visibles: no reaparece blog.json ni se monta el blog del paquete.
    if (grupoPublicadoPagina("blog")) {
      blog.hidden = true;
      redesBlogUI = { mostrar: () => {} };
      return;
    }
    blog.hidden = false;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) mount();
    }, {rootMargin: "420px"});

    async function mount() {
      if (mounted) return;
      mounted = true;
      observer.disconnect();
      if (!paginaPublicada) await paginaLista;
      if (feedDeRedesPagina().feed.length > 0 && blogEstaticoBloqueado()) {
        blog.hidden = true;
        blogEnFeedUI(container);
        return;
      }
      if (aplicarBlogPublicado(container, feedDeRedesPagina().blogAparte)) return;
      if (grupoPublicadoPagina("blog")) {
        blog.hidden = true;
        return;
      }
      blog.hidden = false;
      if (!window.MacaBlog) return;
      MacaBlog.montar(blog, {
        integrado: true, redes: REDES_MACA, flecha, waUrl,
        sonido: nombre => appApi().playSound(nombre)
      });
    }

    observer.observe(blog);
    redesBlogUI = {mostrar: section => { if (section === "blog") mount(); }};
    if (location.hash === "#blog") mount();
  }

  /* ---------------- Contenido de los apartados, al abrir el primero (#663) ---------------- */
  let vistasListas = false;
  let vistasPedidas = null;
  let turnoVista = 0;
  let soltarCortina = null; // sigue de una vez si, mientras la cortina espera, se pide el inicio

  function recibirVistas() {
    if (vistasListas || typeof window.MacaVistas !== "function") return vistasListas;
    ({
      CP_ROUTE_POINTS, REVIEWS_DATA, REVIEWS_INDEX_BY_ID, REDES_MACA, renderComoPedirView, renderResenasView,
      renderNosotrasView, renderRedesView, entradaAPostPublicada, FEED_FALLBACK, initFeedLoading,
      ensureInstagramEmbeds, hydrateFeedFromJson, renderResenasPublicadas, feedBrowsers, sortRedesPosts,
      REDES_PAGE_SIZE, ajustarFiltrosRedes, paintRedesPosts, paintFounderInk, instagramPedido,
      bindSubViewInteractions, paintCpGift, paintCpSteps, paintCpDelivery
    } = window.MacaVistas({
      flecha, waUrl, LINKS, cacheComoPedirRefs, syncCpMode, totalRamosHtml, rutaImagenPagina, textoPagina,
      apiPaginaDatos, grupoPublicadoPagina, clamp01, ranuraSrc, ranuraSrcsetAttr, ranuraRespaldoAttr,
      cacheFounderStory, refreshFeedCardCache, requestScrubTick, enlaceSeguroPagina, entradasPorTipo,
      appApi, CP_SEGMENTS, sceneG, scrollToGlobalG, cancelComoPedirSnap, CP_STEP_HOLDS, cpStatic, CP_MOMENT_HOLDS,
      cpCompact, CP_COMPACT_PAYMENT_HOLDS, CP_GUIDE_END, CP_FOCUS_POINTS, cpTarget, attachElasticCarousel,
      openProofDialog, rangeEase, setCpInteractive, easeOutBack, paintCpLayer, cpPhone, revealCpRows,
      get paginaPublicada() { return paginaPublicada; },
      get cpCache() { return cpCache; }
    }));
    vistasListas = true;
    return true;
  }

  // El guion y la hoja completa de estilos. Si algo falla se puede volver a intentar.
  function pedirVistas() {
    vistasPedidas ||= Promise.all([
      recibirVistas() || new Promise((listo) => {
        const guion = document.createElement("script");
        guion.src = window.MacaCarga.vistas;
        guion.onload = () => listo(recibirVistas());
        guion.onerror = () => { guion.remove(); listo(false); };
        document.body.append(guion);
      }),
      window.MacaCarga.completos()
    ]).then((partes) => {
      const listas = partes.every(Boolean);
      if (!listas) vistasPedidas = null;
      return listas;
    });
    return vistasPedidas;
  }

  // El inicio, o un apartado cuyo contenido ya llegó, abre en el mismo instante. Si falta, espera; un toque más reciente gana.
  function conVista(viewId, abrir, fallar) {
    avisarVista();
    const turno = turnoVista;
    if (viewId === "home" || vistasListas) { abrir(); return; }
    // Sin la cortina a la vista, una espera larga se anuncia abajo.
    const aviso = window.setTimeout(() => { if (turno === turnoVista && !isTransitioning) mostrarAviso("Abriendo…"); }, 400);
    pedirVistas().then((listas) => {
      window.clearTimeout(aviso);
      if (turno !== turnoVista) return;
      avisarVista();
      (listas ? abrir : fallar)();
    });
  }

  // Sin conexión y sin el contenido guardado: la página se queda donde estaba, con su dirección, y lo dice.
  const SIN_VISTA = "No pudimos abrir ese apartado. Revisa tu conexión e inténtalo de nuevo.";
  function quedarseEnVista() {
    history.replaceState({ view: activeView, focus: "" }, "", VIEW_META[activeView].hash);
    mostrarAviso(SIN_VISTA, 6000);
  }

  // El mismo renglón que lee el lector de pantalla se muestra abajo cuando no hay cortina que lo diga.
  let avisoTimer = 0;
  function mostrarAviso(texto, ms = 0) {
    if (!viewAnnounce) return;
    window.clearTimeout(avisoTimer);
    viewAnnounce.textContent = texto;
    viewAnnounce.classList.add("is-a-la-vista");
    if (ms) avisoTimer = window.setTimeout(() => viewAnnounce.classList.remove("is-a-la-vista"), ms);
  }
  // Un toque nuevo deja atrás la espera y el aviso anteriores.
  function avisarVista() {
    turnoVista += 1;
    window.clearTimeout(avisoTimer);
    viewAnnounce?.classList.remove("is-a-la-vista");
  }

  function ensureViewBuilt(viewId) {
    if (builtViews.has(viewId)) return;
    const container = document.getElementById(`view-${viewId}`);
    if (!container) return;

    if (viewId === "como-pedir") renderComoPedirView(container);
    if (viewId === "resenas") renderResenasView(container);
    if (viewId === "nosotras") renderNosotrasView(container);
    if (viewId === "redes") {
      const { feed } = feedDeRedesPagina();
      const publicadas = feed.length > 0 || grupoPublicadoPagina("redes");
      if (publicadas) renderRedesView(container, feed.map(entradaAPostPublicada), true);
      else renderRedesView(container, FEED_FALLBACK);
      conectarBlogEnRedes(container);
      initFeedLoading(container);
      refreshFeedCardCache(container);
      // embed.js se pide ya, sin esperar publicaciones.json: el plazo de cada tarjeta no corre en vacío (#269).
      if (!publicadas) {
        ensureInstagramEmbeds();
        hydrateFeedFromJson(container);
      }
    }

    builtViews.add(viewId);
    bindSubViewInteractions(container);
  }

  function aplicarNosotrasEnInicio() {
    const key = ranuraPublicada("las-dos");
    if (!key) return;
    const img = document.querySelector("#home-nosotras img.maca-team-photo");
    if (!img || img.dataset.ranuraAplicada117 === "1") return;
    const local = img.getAttribute("data-src") || img.getAttribute("src") || "";
    for (const attr of ["data-src", "data-srcset", "data-sizes"]) img.removeAttribute(attr);
    if (local && !local.startsWith("data:") && !local.includes("/datos/img/")) img.dataset.respaldo117 = local;
    img.src = rutaImagenPagina(key);
    img.dataset.ranuraAplicada117 = "1";
  }

  function aplicarNosotrasPublicadas() {
    if (!paginaPublicada) return;
    aplicarNosotrasEnInicio();
    for (const img of document.querySelectorAll("img[data-ranura117]")) {
      const slot = img.getAttribute("data-ranura117");
      const key = ranuraPublicada(slot);
      if (!key) continue;
      const url = rutaImagenPagina(key);
      const local = img.dataset.founderSrc || img.getAttribute("src") || "";
      if (local && !local.startsWith("data:") && !local.includes("/datos/img/")) img.dataset.respaldo117 = local;
      img.removeAttribute("data-founder-srcset");
      img.dataset.founderSrc = url;
      img.src = url;
    }
  }

  function aplicarPaginaPublicada() {
    if (!paginaPublicada) return;
    aplicarNosotrasPublicadas();
    if (builtViews.has("resenas") && Array.isArray(paginaPublicada.resenas)
      && (paginaPublicada.resenas.length > 0 || grupoPublicadoPagina("resenas"))) {
      const resenas = document.getElementById("view-resenas");
      if (resenas) renderResenasPublicadas(resenas, paginaPublicada.resenas);
    }
    const { feed, blogAparte } = feedDeRedesPagina();
    const redes = builtViews.has("redes") ? document.getElementById("view-redes") : null;
    const hayRedesPublicadas = feed.length > 0 || grupoPublicadoPagina("redes");
    if (redes && hayRedesPublicadas) {
      const actual = feedBrowsers.get(redes);
      const posts = sortRedesPosts(feed.map(entradaAPostPublicada));
      if (actual) {
        actual.posts = posts;
        actual.publicadas = true;
        actual.limit = REDES_PAGE_SIZE;
      } else {
        feedBrowsers.set(redes, { posts, filter: "todas", limit: REDES_PAGE_SIZE, publicadas: true });
      }
      ajustarFiltrosRedes(redes);
      paintRedesPosts(redes, { announce: false });
      const blogSeccion = redes.querySelector("#blog-integrado");
      if (blogSeccion && (feed.length > 0
        ? blogEstaticoBloqueado()
        : entradasPorTipo().blogs.length === 0 && grupoPublicadoPagina("blog"))) blogSeccion.hidden = true;
      // La nota de cookies sigue solo si el paquete ya pidió embed.js antes de que llegara Mi página.
      const nota = redes.querySelector(".redes-privacidad");
      if (nota) nota.hidden = !instagramPedido() && !document.querySelector('script[data-maca-ig-embed="1"]');
      if (feed.length > 0 && blogEstaticoBloqueado()) blogEnFeedUI(redes);
    }
    if (redes) {
      if (aplicarBlogPublicado(redes, blogAparte)) {
        // El blog publicado reemplaza al del paquete y vuelve a mostrarse si estaba oculto.
      } else if (feed.length === 0 && grupoPublicadoPagina("blog")) {
        const blogSeccion = redes.querySelector("#blog-integrado");
        if (blogSeccion) blogSeccion.hidden = true;
      }
    }
  }

  function makeCurtainSvg(vb, w, h, cls, innerHtml) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", vb);
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));
    svg.style.display = "block";
    svg.innerHTML = innerHtml;
    // Rendimiento (21 dic): se anima la caja y no el <svg>, que Chrome no sabe mover en la GPU.
    const box = document.createElement("i");
    box.className = cls;
    box.append(svg);
    return box;
  }

  const DIA_PETAL_PALETTE = ["#D98E98", "#8FA382", "#C9A227", "#4F6C8A", "#EBB9B9", "#6E7F5E"];
  const STAR_PATH_D = "M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10Z";

  // Producción (Ignacio, 10 dic): en el celular la cortina dura 12 % menos (1220 → 1075 ms) para que el cambio de
  // sección responda antes; landings.css usa la misma cifra en --cortina-ms. Tableta y computadora siguen igual.
  const cortinaCorta = window.matchMedia("(max-width: 679px)");
  const cortinaMs = (ms) => (cortinaCorta.matches ? Math.round(ms * 0.88) : ms);

  function spawnCurtainPetals() {
    if (!curtainPetals || appApi().prefersReducedMotion()) return;
    const light = getCurtainLight();
    const vw = window.innerWidth || 1000;
    const vh = window.innerHeight || 800;
    const frag = document.createDocumentFragment();
    const pendingAnims = [];
    const queueAnim = (el, keyframes, options) => {
      frag.appendChild(el);
      if (typeof el.animate === "function") pendingAnims.push([el, keyframes, options]);
    };

    if (light === "madrugada") {
      ["a", "b"].forEach((band, idx) => {
        const mist = document.createElement("div");
        mist.className = `curtain-mist curtain-mist-${band}`;
        const dir = idx === 0 ? 1 : -1;
        queueAnim(mist, [
          { opacity: 0, transform: `translate3d(${-dir * 26}px, 26px, 0)` },
          { opacity: 0.9, transform: "translate3d(0, 0, 0)", offset: 0.25 },
          { opacity: 0.84, transform: `translate3d(${dir * 22}px, -4px, 0)`, offset: 0.68 },
          { opacity: 0, transform: `translate3d(${dir * 42}px, -18px, 0)` }
        ], { duration: cortinaMs(1180), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
      });
      const stars = [
        [10, 14, 17], [22, 22, 13], [34, 12, 15], [52, 15, 14], [66, 13, 18],
        [78, 22, 14], [89, 16, 17], [14, 42, 14], [86, 44, 15], [18, 66, 13],
        [82, 68, 14], [44, 21, 12], [60, 24, 13], [92, 31, 16]
      ];
      // La cortina conserva el factor diferenciador de Madrugada también en modo ligero:
      // champán, durazno y lila del cosmos elegido, no una versión desteñida de Noche.
      const fills = ["#FFF6EC", "#F6D98B", "#F6B898", "#DEC6F4"];
      stars.forEach(([px, py, size], idx) => {
        const fill = fills[idx % fills.length];
        const inner = idx % 2 === 0
          ? `<path d="${STAR_PATH_D}" fill="${fill}"/>`
          : `<circle cx="12" cy="12" r="4.6" fill="${fill}"/>`;
        const x = Math.round((px / 100) * vw);
        const y = Math.round((py / 100) * vh);
        const fadeAt = +(0.46 + (idx % 4) * 0.06).toFixed(2);
        queueAnim(makeCurtainSvg("0 0 24 24", size, size, "curtain-star", inner), [
          { opacity: 0, transform: `translate3d(${x}px, ${y}px, 0) scale(0.9)` },
          { opacity: 0.96, transform: `translate3d(${x}px, ${y}px, 0) scale(1.08)`, offset: 0.2 },
          { opacity: 0.65, transform: `translate3d(${x}px, ${y}px, 0) scale(0.98)`, offset: fadeAt },
          { opacity: 0.16, transform: `translate3d(${x}px, ${y}px, 0) scale(0.8)`, offset: 0.74 },
          { opacity: 0, transform: `translate3d(${x}px, ${y}px, 0) scale(0.65)` }
        ], { duration: cortinaMs(1120), easing: "ease-out", fill: "forwards" });
      });
    } else if (light === "noche") {
      const stars = [
        [9, 15, 16], [20, 24, 12], [33, 14, 14], [48, 16, 11], [63, 14, 16],
        [77, 21, 13], [88, 15, 15], [13, 44, 13], [86, 46, 14], [12, 72, 15],
        [27, 79, 12], [47, 82, 14], [69, 78, 12], [87, 73, 15], [18, 57, 10], [82, 58, 11]
      ];
      const fills = ["#FFFDF9", "#EBF1F6", "#9AB6D0", "#C9A227"];
      stars.forEach(([px, py, size], idx) => {
        const fill = fills[idx % fills.length];
        const inner = idx % 3 !== 2
          ? `<path d="${STAR_PATH_D}" fill="${fill}"/>`
          : `<circle cx="12" cy="12" r="3.8" fill="${fill}"/>`;
        const x = Math.round((px / 100) * vw);
        const y = Math.round((py / 100) * vh);
        queueAnim(makeCurtainSvg("0 0 24 24", size, size, "curtain-star", inner), [
          { opacity: 0, transform: `translate3d(${x}px, ${y}px, 0) scale(0.84)` },
          { opacity: 0.95, transform: `translate3d(${x}px, ${y}px, 0) scale(1.12)`, offset: 0.22 },
          { opacity: idx % 2 === 0 ? 0.3 : 0.92, transform: `translate3d(${x}px, ${y}px, 0) scale(0.88)`, offset: 0.44 },
          { opacity: idx % 2 === 0 ? 1 : 0.34, transform: `translate3d(${x}px, ${y}px, 0) scale(1.15)`, offset: 0.66 },
          { opacity: 0, transform: `translate3d(${x}px, ${y}px, 0) scale(0.82)` }
        ], { duration: cortinaMs(1140), easing: "ease-in-out", fill: "forwards" });
      });
    } else {
      const isDusk = light === "atardecer";
      const colors = isDusk ? ["#56684C", "#6E7F5E", "#84525A", "#B98482", "#8FA382"] : DIA_PETAL_PALETTE;
      const leafD = "M20 1C33 14 35 34 20 55C5 34 7 14 20 1ZM20 6V50";
      const petalD = "M12 1C19 7 23 16 20 25C18 32 14 33 12 33C10 33 6 32 4 25C1 16 5 7 12 1Z";
      for (let i = 0; i < 10; i += 1) {
        const fill = colors[i % colors.length];
        const isTwig = isDusk && i % 2 === 1;
        const inner = !isDusk
          ? `<path d="${petalD}" fill="${fill}"/>`
          : isTwig
            ? `<path d="M18 45C17 30 19 16 18 4" fill="none" stroke="${fill}" stroke-width="2.2" stroke-linecap="round"/><path d="M18 30C26 24 30 17 30 12C23 14 19 21 18 30Z" fill="${fill}"/><path d="M18 22C10 16 6 10 7 5C14 7 18 14 18 22Z" fill="${fill}"/>`
            : `<path d="${leafD}" fill="${fill}" stroke="#35442E" stroke-width="0.9"/>`;
        const svg = isDusk
          ? makeCurtainSvg(isTwig ? "0 0 36 48" : "0 0 40 56", (isTwig ? 28 : 21) + (i % 3) * 5, (isTwig ? 38 : 29) + (i % 3) * 6, "curtain-leaf", inner)
          : makeCurtainSvg("0 0 24 34", 16 + (i % 3) * 6, 22 + (i % 3) * 7, "curtain-petal", inner);
        const sx = Math.round(((isDusk ? 7 + i * 9.2 : 8 + i * 9) / 100) * vw);
        const sy = Math.round(((isDusk ? 66 + (i % 3) * 9 : 65 + (i % 3) * 10) / 100) * vh);
        const dx = (i % 2 === 0 ? 1 : -1) * (isDusk ? 22 + i * 4 : 24 + i * 5);
        const [r0, r1, r2, r3, r4] = isDusk ? [-10, i * 14, i * 26, i * 40, i * 52] : [0, i * 16, i * 34, i * 52, i * 65];
        const [o1, o2, o3] = isDusk ? [0.92, 0.98, 0.65] : [0.78, 0.92, 0.54];
        const [y0, y2, y3, y4] = isDusk ? [36, -235, -380, -510] : [40, -240, -390, -520];
        const [f1, f2, f3] = isDusk ? [0.6, 0.3, 1.1] : [0.65, 0.35, 1.15];
        queueAnim(svg, [
          { opacity: 0, transform: `translate3d(${sx}px, ${sy + y0}px, 0) rotate(${r0}deg) scale(0.9)` },
          { opacity: o1, transform: `translate3d(${sx + dx * f1}px, ${sy - 90}px, 0) rotate(${r1}deg) scale(1.04)`, offset: 0.25 },
          { opacity: o2, transform: `translate3d(${sx + dx * f2}px, ${sy + y2}px, 0) rotate(${r2}deg) scale(1)`, offset: 0.52 },
          { opacity: o3, transform: `translate3d(${sx + dx * f3}px, ${sy + y3}px, 0) rotate(${r3}deg) scale(0.92)`, offset: 0.78 },
          { opacity: 0, transform: `translate3d(${sx + dx}px, ${sy + y4}px, 0) rotate(${r4}deg) scale(0.84)` }
        ], { duration: cortinaMs(1120), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
      }
    }
    curtainPetals.replaceChildren(frag);
    for (const [el, keyframes, options] of pendingAnims) el.animate(keyframes, options);
  }

  function syncNavButtons(targetView) {
    document.querySelectorAll("[data-switch-view]").forEach((el) => {
      if (el.classList.contains("view-nav-pill") || el.classList.contains("dock-btn")) {
        const isCurrent = el.getAttribute("data-switch-view") === targetView;
        el.classList.toggle("is-active", isCurrent);
        if (isCurrent) {
          el.setAttribute("aria-current", "page");
        } else {
          el.removeAttribute("aria-current");
        }
      }
    });
  }

  function computeLocalSceneProgress(g) {
    return {
      p1: clamp01((g - CP_SEGMENTS.s1.gA) / (CP_SEGMENTS.s1.gB - CP_SEGMENTS.s1.gA)),
      p2: clamp01((g - CP_SEGMENTS.s2.gA) / (CP_SEGMENTS.s2.gB - CP_SEGMENTS.s2.gA)),
      p3: clamp01((g - CP_SEGMENTS.s3.gA) / (CP_SEGMENTS.s3.gB - CP_SEGMENTS.s3.gA))
    };
  }

  function setCpInteractive(el, active) {
    if (el.dataset.cpInteractive === String(active)) return;
    if (!active && el.contains(document.activeElement)) {
      cpCache.sticky.focus({ preventScroll: true });
    }
    el.dataset.cpInteractive = String(active);
    el.inert = !active;
    if (active) el.removeAttribute("aria-hidden");
    else el.setAttribute("aria-hidden", "true");
  }

  function paintCpLayer(el, opacity, active) {
    el.style.opacity = opacity.toFixed(3);
    el.style.visibility = opacity > 0.001 ? "visible" : "hidden";
    setCpInteractive(el, active);
  }

  function revealCpRows(items, progress, active) {
    items.forEach((el, index) => {
      const start = 0.06 + index * 0.21;
      const entry = rangeEase(progress, start, start + 0.19);
      paintCpLayer(el, entry, active && entry > 0.65);
      el.style.translate = `0 ${((1 - entry) * 12).toFixed(1)}px`;
    });
  }

  function updateComoPedirScenes(container) {
    if (!cpCache || cpCache.container !== container) cacheComoPedirRefs(container);
    if (!cpCache) return false;
    const cache = cpCache;
    const { layers, s1Parts, s2Parts, s3Parts, faqGroups } = cache;

    if (cpStatic()) {
      if (!cache.reduced) {
        resetComoPedirScroll();
        clearComoPedirInlineStyles();
        cache.reduced = true;
        cache.initialized = false;
        cache.geometry = null;
        cache.lastStep = 0;
        cache.lastBgRgb = "";
        container.dataset.cpTone = "dark";
      }
      if (cpLite()) syncCpLiteTone(container);
      return false;
    }
    if (cache.reduced) {
      cache.reduced = false;
      cache.geometry = null;
    }

    const geometry = getCpGeometry();
    const { top, span, vh, vw, faqStarts } = geometry;
    const y = window.scrollY;
    const targetG = clamp01((y - top) / span);
    const released = y > top + span + 1;
    const resized = cache.lastPaintGeometry !== geometry;
    cache.lastPaintGeometry = geometry;

    cache.targetG = targetG;
    const previousG = cache.drawnG;
    const diff = targetG - previousG;
    const chasing = cache.initialized && Math.abs(diff) > 0.00025;
    const G = chasing ? previousG + diff * CP_PROGRESS_LERP : targetG;
    cache.targetProgress = computeLocalSceneProgress(targetG);
    if (G !== previousG || !cache.initialized || resized || cache.released !== released) {
      cache.initialized = true;
      cache.released = released;
      cache.drawnG = G;
      cache.progress = computeLocalSceneProgress(G);
      const { p1, p2, p3 } = cache.progress;
      const timeline = G * CP_GUIDE_END;
      const faqEntering = rangeEase(timeline, 0.855, CP_GUIDE_END);
      const tone = paintCpBackground(timeline + faqEntering * (1 - CP_GUIDE_END), cache);
      if (container.dataset.cpTone !== tone) container.dataset.cpTone = tone;
      const chroma = timeline >= 0.855 ? "ivory" : tone === "light" ? "cream" : "navy";
      if (document.body.dataset.chroma !== chroma) document.body.dataset.chroma = chroma;

      const active = timeline < 0.202 ? "s1" : timeline < 0.526 ? "s2" : "s3";
      const blue = 1 - rangeEase(timeline, 0.190, 0.209);
      const steps = rangeEase(timeline, 0.185, 0.218) * (1 - rangeEase(timeline, 0.521, 0.544));
      const deliveryIn = rangeEase(timeline, 0.507, 0.548);
      paintCpLayer(layers.s1, blue, active === "s1");
      paintCpLayer(layers.s2, active === "s2" ? Math.max(0.73, steps) : steps, active === "s2");
      const delivery = active === "s3" ? Math.max(0.76, deliveryIn) : deliveryIn;
      paintCpLayer(layers.s3, delivery, active === "s3" && !released);
      if (blue > 0.001) paintCpGift(s1Parts, p1, blue, vw, vh);
      if (steps > 0.001 || active === "s2") paintCpSteps(s2Parts, p2, active === "s2", steps > 0.001);
      if (delivery > 0.001) paintCpDelivery(s3Parts, p3, active === "s3" && !released);
      s2Parts.top.style.visibility = active === "s2" ? "visible" : "hidden";
      s3Parts.title.style.visibility = active === "s2" && delivery > 0 ? "hidden" : "";
    }
    faqGroups.forEach((group, idx) => {
      group.classList.toggle("is-in-view", y > faqStarts[idx] || group.contains(document.activeElement));
    });
    return chasing;
  }

  const CP_FOCUS_POINTS = {
    "#pasos-reserva": CP_SEGMENTS.s2.holdG,
    "#horarios-envios": CP_SEGMENTS.s3.holdG,
    "#pagos-liquidacion": sceneG("s3", 0.725)
  };

  function scrollToGlobalG(gTarget, immediate = false) {
    if (!cpCache || !cpCache.masterTrack) return;
    userScrollArmed = false;
    cancelComoPedirSnap();
    const destY = getGlobalScrollYForG(gTarget);
    if (immediate) {
      window.scrollTo({ top: destY, behavior: "instant" });
      cpCache.initialized = false;
      updateComoPedirScenes(cpCache.container);
      requestScrubTick();
    } else {
      window.scrollTo({
        top: destY,
        behavior: "smooth"
      });
    }
  }

  function paintWorkshopPanel(workshopPhotos, progress, vw) {
    const strength = vw < 680 ? 0.55 : 1;
    for (const { el, distance } of workshopPhotos) {
      const offset = (progress - 0.5) * 2 * distance * strength;
      el.style.transform = `translate3d(0,${offset.toFixed(2)}px,0)`;
    }
  }

  function getFounderGeometry() {
    if (!founderStory.geometry) {
      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const rect = founderStory.track.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const span = Math.max(1, founderStory.track.offsetHeight - vh);
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      founderStory.geometry = {
        top,
        span,
        exit: Math.min(maxScroll, top + span + .35 * vh),
        // Con letra grande la historia pasa a flujo normal para que quepan la cita y su foto.
        minHeight: vw < 680 ? Math.max(670, 670 * parseFloat(getComputedStyle(document.documentElement).fontSize) / 16) : 670,
        vh,
        vw
      };
    }
    return founderStory.geometry;
  }

  function founderScrollY(progress) {
    const { top, span } = getFounderGeometry();
    return top + span * progress;
  }

  function cacheFounderStory(container) {
    founderStory?.observer?.disconnect();
    const panels = Array.from(container.querySelectorAll("[data-founder-panel]"), (el) => ({
      el,
      heading: document.getElementById(el.getAttribute("aria-labelledby")),
      notes: Array.from(el.querySelectorAll(".founder-note")),
      photos: Array.from(el.querySelectorAll("img[data-founder-src]"))
    }));
    const links = Array.from(container.querySelectorAll(".founder-index a"));
    const workshopPhotos = Array.from(container.querySelectorAll(".founder-workshop [data-drift]"), (el) => ({
      el, distance: Number(el.dataset.drift)
    }));
    const track = container.querySelector(".founder-track");
    founderStory = {
      container, panels, links, workshopPhotos, track,
      paper: container.querySelector(".founder-tone-paper"), sage: container.querySelector(".founder-tone-sage"),
      petals: container.querySelector(".founder-petals"),
      portraits: Array.from(container.querySelectorAll(".founder-photo-crop img")),
      drawn: null, armed: false, active: -1, snapTimer: 0, touches: 0,
      geometry: null, introSettled: false, allPhotosRequested: false, observer: null
    };
    if (track) {
      const ro = new ResizeObserver(() => {
        if (!founderStory) return;
        founderStory.geometry = null;
        if (activeView === "nosotras") requestScrubTick();
      });
      ro.observe(track);
      ro.observe(container.querySelector(".founder-finale-copy"));
      founderStory.observer = ro;
    }
    founderStory.portraits.forEach((img) => {
      img.addEventListener("load", () => fitFounderPortrait(img));
      fitFounderPortrait(img);
    });
    links.forEach((anchor, idx) => {
      anchor.addEventListener("click", (event) => {
        event.preventDefault();
        clearTimeout(founderStory.snapTimer);
        founderStory.armed = false;
        const heading = panels[idx].heading;
        loadFounderPhotos(panels[idx]);
        if (container.classList.contains("has-founder-motion")) {
          window.scrollTo({ top: founderScrollY(FOUNDER_HOLDS[idx]), behavior: "instant" });
          founderStory.drawn = null;
          paintFounderStory();
        } else {
          heading.scrollIntoView({ block: "start", behavior: "instant" });
        }
        if (event.detail === 0) heading.focus({ preventScroll: true });
      });
    });
  }

  function loadFounderPhotos(panel) {
    for (const img of panel.photos) {
      if (img.dataset.founderSrcset) {
        img.srcset = img.dataset.founderSrcset;
        delete img.dataset.founderSrcset;
      }
      img.src = img.dataset.founderSrc;
      delete img.dataset.founderSrc;
    }
    panel.photos.length = 0;
  }

  function fitFounderPortrait(img) {
    const native = Number(img.dataset.nativeWidth);
    const pixels = img.currentSrc.endsWith("-1x.webp") ? Number(img.getAttribute("width")) : native;
    img.closest(".founder-portrait").style.setProperty("--portrait-limit", `${Math.floor(pixels / devicePixelRatio)}px`);
  }

  function paintFounderStory(now = performance.now()) {
    const story = founderStory;
    const { top, span, vh, vw, minHeight, exit } = getFounderGeometry();
    const motion = !appApi().prefersReducedMotion() && vh > minHeight;
    story.container.toggleAttribute("data-founder-gestures", motion && vw < 680 && window.scrollY < exit - 4);
    if (story.container.classList.contains("has-founder-motion") !== motion) {
      story.container.classList.toggle("has-founder-motion", motion);
      story.drawn = null;
      story.lastTs = now;
      story.active = -1;
      story.armed = false;
      story.introSettled = false;
      clearTimeout(story.snapTimer);
      if (!motion) {
        // L-04: sin movimiento las flechas quedan dibujadas completas.
        story.panels.forEach(({ notes }) => notes.forEach((note) => paintFounderInk(note, 1)));
        founderInk.fill(1);
        story.panels.forEach(({ el }) => {
          el.inert = false;
          el.removeAttribute("aria-hidden");
          el.removeAttribute("data-current-founder");
          el.style.opacity = "";
          el.style.visibility = "";
        });
        story.links.forEach((link) => link.removeAttribute("aria-current"));
        story.workshopPhotos.forEach(({ el }) => { el.style.transform = ""; });
      }
    }
    if ((!motion || vw >= 680) && !story.allPhotosRequested) {
      story.panels.forEach(loadFounderPhotos);
      story.allPhotosRequested = true;
    }
    if (!motion) return false;

    const dt = clamp((now - (story.lastTs ?? now)) / 1000, 0.008, 0.05);
    story.lastTs = now;
    const target = clamp01((window.scrollY - top) / span);
    if (!story.allPhotosRequested && window.scrollY + vh * .45 >= top) {
      const upcoming = FOUNDER_WINDOWS.findLastIndex((value, index) => index < story.panels.length && target + .09 >= value);
      loadFounderPhotos(story.panels[Math.max(0, upcoming)]);
      const current = FOUNDER_WINDOWS.findLastIndex((value, index) => index < story.panels.length && target >= value);
      if (current !== upcoming) loadFounderPhotos(story.panels[current]);
    }
    const previous = story.drawn ?? target;
    const settling = Math.abs(target - previous) > 0.0006;
    const progress = settling ? previous + (target - previous) * (1 - Math.exp(-dt * 14)) : target;
    const intro = story.introAt == null ? 1 : clamp01((performance.now() - story.introAt) / FOUNDER_INTRO_MS);
    if (intro >= 1) story.introAt = null;
    if (story.drawn === progress && story.introDrawn === intro && story.introAt == null) return false;
    story.drawn = progress;
    story.introDrawn = intro;

    if (!story.introSettled) {
      story.container.style.setProperty("--intro-head", introStep(intro, 0, 0.32).toFixed(3));
      story.container.style.setProperty("--intro-name", introStep(intro, 0.14, 0.46).toFixed(3));
      story.container.style.setProperty("--intro-photo", introStep(intro, 0.08, 0.58).toFixed(3));
    }
    story.paper.style.opacity = (rangeEase(progress, 0.16, 0.36) * (1 - rangeEase(progress, 0.54, 0.70))).toFixed(3);
    story.sage.style.opacity = (rangeEase(progress, 0.53, 0.68) * (1 - rangeEase(progress, 0.77, 0.92))).toFixed(3);
    story.petals.style.transform = `translate3d(0,${(14 * (0.5 - progress)).toFixed(2)}%,0)`;

    const last = story.panels.length - 1;
    const active = FOUNDER_WINDOWS.findLastIndex((value, idx) => idx <= last && progress >= value);
    story.panels.forEach(({ el, notes }, idx) => {
      const start = FOUNDER_WINDOWS[idx];
      const end = FOUNDER_WINDOWS[idx + 1];
      const local = clamp01((progress - start) / (end - start));
      const enter = idx === 0 ? 1 : rangeEase(progress, start - 0.026, start + 0.04);
      const exit = idx === last ? 1 : 1 - rangeEase(progress, end - 0.037, end + 0.027);
      const opacity = enter * exit;
      const selected = idx === active;
      if (story.active !== active) {
        if (!selected && el.contains(document.activeElement)) story.links[active].focus({ preventScroll: true });
        el.inert = !selected;
        el.toggleAttribute("data-current-founder", selected);
        if (selected) el.removeAttribute("aria-hidden");
        else el.setAttribute("aria-hidden", "true");
      }
      const alpha = selected ? Math.max(0.78, opacity) : opacity * 0.26;
      el.style.opacity = alpha.toFixed(3);
      el.style.visibility = alpha > 0.002 ? "visible" : "hidden";
      if (idx === 2 && alpha > 0.002) paintWorkshopPanel(story.workshopPhotos, local, vw);
      if (idx === last && selected) el.style.setProperty("--ink-in", rangeEase(local, 0.09, 0.48).toFixed(3));
      if (!selected || !notes.length) return;
      notes.forEach((note, noteIdx) => {
        const offset = noteIdx * 0.083;
        const reveal = noteIdx === 0 ? 1 : rangeEase(local, offset - 0.145, offset + 0.15);
        const enterNote = introStep(intro, 0.36 + noteIdx * 0.09, 0.62 + noteIdx * 0.09);
        const ink = Math.min(reveal, enterNote);
        if (!story.introSettled) note.style.setProperty("--note-in", enterNote.toFixed(3));
        note.style.setProperty("--ink-in", ink.toFixed(3));
        paintFounderInk(note, ink);
        // L-04: el lápiz suena con esta misma tinta (updateFounderPencilSound), no con una cuenta aparte.
        if (idx < 2) founderInk[idx * 5 + noteIdx] = ink;
      });
      el.style.setProperty("--quote-in", rangeEase(local, 0.32, 0.60).toFixed(3));
    });
    // Bug 2 (9 dic): al terminar la entrada, ninguna nota se queda a medias aunque su retrato se haya visto durante ella.
    if (intro >= 1 && !story.introSettled) story.panels.forEach(({ notes }) => notes.forEach((n) => n.style.removeProperty("--note-in")));
    if (intro >= 1) story.introSettled = true;

    if (story.active !== active) {
      story.active = active;
      story.links.forEach((link, idx) => {
        if (idx === active) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    }
    return settling || intro < 1;
  }

  function beginFounderPhoneTouch(event) {
    const node = event.target instanceof Element ? event.target : null;
    if (!founderStory?.container.hasAttribute("data-founder-gestures") || event.touches.length !== 1 ||
        !node?.closest(".r3-nosotras-entrada, .founder-sticky") ||
        node.closest("dialog[open], #audio-settings")) return;

    clearTimeout(founderStory.snapTimer);
    founderStory.armed = false;
    // Un segundo gesto toma la posición actual aunque la parada anterior siga entrando.
    window.scrollTo({ top: scrollY, behavior: "instant" });
    const { top, span, exit } = getFounderGeometry();
    founderPhoneTouch = {
      ...startPhoneDrag(event.touches[0]),
      stops: [0, ...FOUNDER_HOLDS.map(p => top + p * span), exit]
    };
  }

  function moveFounderPhoneTouch(event) {
    const drag = founderPhoneTouch;
    if (!drag) {
      armFounderSnap(event);
      return;
    }
    const handled = movePhoneDrag(event, drag, (dy) => dy < 0
      ? (drag.stops.findLast(stop => stop < drag.start - 7) ?? 0)
      : (drag.stops.find(stop => stop > drag.start + 7) ?? drag.start));
    if (!handled) founderPhoneTouch = null;
  }

  function endFounderPhoneTouch(event) {
    const drag = founderPhoneTouch;
    founderPhoneTouch = null;
    if (!drag?.axis) {
      armFounderSnap(event);
      return;
    }
    const advanced = event.type !== "touchcancel" && Math.abs(drag.delta) >= 24;
    const destination = advanced ? drag.dest : drag.start;
    if (Math.abs(destination - scrollY) > 1) window.scrollTo({ top: destination, behavior: "smooth" });
  }

  function armFounderSnap(event) {
    if (activeView !== "nosotras" || !founderStory?.container.classList.contains("has-founder-motion")) return;
    if (event.type === "keydown" && !FOUNDER_SNAP_KEYS.has(event.key)) return;
    if (event.type.startsWith("touch")) {
      founderStory.touches = event.touches.length;
      if (event.type !== "touchmove" && !founderStory.armed) return;
    }
    founderStory.armed = true;
    scheduleFounderSnap();
  }

  function scheduleFounderSnap() {
    clearTimeout(founderStory.snapTimer);
    if (!founderStory.touches) founderStory.snapTimer = setTimeout(snapFounderStory, CP_SNAP_IDLE_MS);
  }

  function snapFounderStory() {
    if (activeView !== "nosotras" || !founderStory.armed) return;
    founderStory.armed = false;
    founderStory.snapTimer = 0;
    const { top: start, span } = getFounderGeometry();
    const progress = (window.scrollY - start) / span;
    const stops = [0, ...FOUNDER_HOLDS, 1];
    const next = stops.findIndex((stop) => stop > progress);
    if (next < 1 || progress <= 0) return;
    const local = (progress - stops[next - 1]) / (stops[next] - stops[next - 1]);
    if (local >= 0.30 && local <= 0.70) return;
    const destination = start + span * (local > 0.70 ? stops[next] : stops[next - 1]);
    if (Math.abs(destination - window.scrollY) > 6) window.scrollTo({ top: destination, behavior: "smooth" });
  }

  function armScrollSound(event) {
    if (!event.isTrusted || !appApi().scrollSoundsEnabled?.() || (activeView !== "nosotras" && activeView !== "como-pedir")) return;
    if (event.type === "wheel" && (event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY))) return;
    if (event.type === "keydown" && !CP_SCROLL_KEYS.has(event.key)) return;
    scrollSoundIntent = performance.now() + 650;
  }

  function getStaticScrollBeats(y) {
    if (!reducedScrollBeats) {
      const selectors = activeView === "nosotras"
        ? [
          [".founder-note", "lapiz"],
          ["#founder-mothers-day", "firma"]
        ]
        : [
          [".cp-s1-stage", "caja"],
          [".cp-step-slide:not([data-step-idx='4'])", "viaje-tarjeta"],
          [".cp-step-slide[data-step-idx='4']", "viaje-cierre"],
          [".cp-s3-m1", "entrega-mapa"],
          [".cp-s3-m2", "entrega-turnos"],
          [".cp-s3-m3", "entrega-pago"],
          [".cp-policies-faq-wrap", "politicas-folio"]
        ];
      reducedScrollBeats = selectors.flatMap(([selector, sound]) => {
        const container = document.getElementById(`view-${activeView}`);
        return Array.from(container.querySelectorAll(selector), (node) => [
          y + node.getBoundingClientRect().top - innerHeight * 0.46,
          sound
        ]);
      }).sort((a, b) => a[0] - b[0]);
    }
    return reducedScrollBeats;
  }

  function resetScrollSound() {
    scrollSoundIntent = 0;
    scrollSoundFrame = null;
    reducedScrollBeats = null;
    pencilNextGrainAt = 0;
    settleFounderPencil();
    founderNoteReveals.fill(-1);
    appApi().stopScrollBreeze?.();
  }

  /* L-04 (13 dic): el lápiz suena solo mientras una flecha visible cambia de tinta, y con la misma tinta que pinta
     paintFounderStory. Antes se recalculaba aparte y sonaba en «Formación» aunque esa flecha ya estaba completa, y
     no esperaba la entrada de las notas. Al dejar de moverse la tinta, el grano se apaga en 40 ms. */
  function updateFounderPencilSound(now) {
    const audio = appApi();
    // Sin mirar cuánto se movió la página: la tinta sigue unos 300 ms después del scroll (suavizado) y el lápiz con ella.
    if (audio.prefersReducedMotion()) {
      settleFounderPencil(audio);
      return;
    }
    let activeDrawingDelta = 0;
    for (let slot = 0; slot < founderInk.length; slot += 1) {
      const ink = founderInk[slot];
      const prevInk = founderNoteReveals[slot] < 0 ? ink : founderNoteReveals[slot];
      founderNoteReveals[slot] = ink;
      const delta = Math.abs(ink - prevInk);
      // Un salto grande es un cambio de retrato o un regreso por el índice: la flecha no se dibujó, no suena.
      if (ink > 0.02 && ink < 0.98 && delta > 0.002 && delta < 0.35) {
        activeDrawingDelta = Math.max(activeDrawingDelta, delta);
      }
    }

    if (activeDrawingDelta <= 0) {
      settleFounderPencil(audio);
      return;
    }
    pencilDrawing = true;
    if (now >= pencilNextGrainAt) {
      const intervalMs = 120 + Math.random() * 60; // 120 a 180 ms
      pencilNextGrainAt = now + intervalMs;
      const intensity = Math.min(1, activeDrawingDelta * 28);
      if (typeof audio.playPencilGrain === "function") {
        audio.playPencilGrain(intensity);
      } else {
        audio.playSound("lapiz");
      }
    }
  }

  // La flecha se detuvo o terminó: corta el grano que siga sonando y deja listo el siguiente trazo para sonar en cuanto empiece.
  function settleFounderPencil(audio = appApi()) {
    if (!pencilDrawing) return;
    pencilDrawing = false;
    pencilNextGrainAt = 0;
    audio.stopPencilGrains?.();
  }

  function paintScrollSound(now, snapping = false) {
    const audio = appApi();
    if (!audio.scrollSoundsEnabled?.() || now > scrollSoundIntent) {
      scrollSoundFrame = null;
      settleFounderPencil(audio);
      return;
    }

    const guide = activeView === "como-pedir";
    const isStatic = audio.prefersReducedMotion() || (guide && cpLite()) || (!guide && !founderStory.container.classList.contains("has-founder-motion"));
    const y = window.scrollY;
    const position = isStatic ? y : guide ? cpCache.drawnG : founderStory.drawn;
    const previous = scrollSoundFrame;
    const distance = previous ? Math.abs(y - previous.y) : 0;
    const velocity = distance * 1000 / Math.max(16, now - (previous?.time ?? now));
    const speed = 0.70 * (previous?.speed || 0) + 0.30 * velocity;
    scrollSoundFrame = { y, position, time: now, speed };
    if (!previous || distance > innerHeight * 0.68) return;

    if (guide && !isStatic && !snapping && position < CP_SEGMENTS.s1.gB) {
      if (distance > 0) audio.updateScrollBreeze(speed);
    } else {
      audio.stopScrollBreeze();
    }
    if (position === previous.position) {
      settleFounderPencil(audio);
      return;
    }

    if (!guide && !isStatic) {
      updateFounderPencilSound(now);
    }

    const beats = isStatic ? getStaticScrollBeats(y) : guide ? CP_SCROLL_BEATS : FOUNDER_SCROLL_BEATS;
    const forward = position > previous.position;
    const index = forward
      ? beats.findIndex(([beat]) => previous.position < beat && position >= beat)
      : beats.findLastIndex(([beat]) => previous.position >= beat && position < beat);
    if (index >= 0) audio.playScrollCue(beats[index][1], `${activeView}-${isStatic ? "estatico" : "escena"}-${index}`);
  }

  let feedCardCache = [];

  function refreshFeedCardCache(container) {
    if (!container) {
      feedCardCache = [];
      return;
    }
    feedCardCache = Array.from(container.querySelectorAll('.ig-embed-card[data-scrub="feed-card"]'), (el) => ({
      el,
      col: Number(el.getAttribute("data-scrub-col")) || 0,
      vis: null,
      shift: null,
      paintedVis: null,
      paintedShift: null,
      paintedPe: ""
    }));
  }

  function resetFeedCardCacheState() {
    for (const item of feedCardCache) {
      item.vis = null;
      item.shift = null;
      item.paintedVis = null;
      item.paintedShift = null;
      item.paintedPe = "";
    }
  }

  function stepScrollScrub(now = performance.now()) {
    if (scrubRafId) cancelAnimationFrame(scrubRafId);
    scrubRafId = 0;
    if (document.hidden) return;

    const activeContainer = document.getElementById(`view-${activeView}`);
    if (!activeContainer) return;
    if (activeView === "como-pedir") {
      const wasSnapping = Boolean(cpSnap);
      const snapping = advanceCpSnap(now);
      const chasing = updateComoPedirScenes(activeContainer);
      paintScrollSound(now, wasSnapping);
      if (scrollProgressEl && cpCache) {
        const ratio = clamp01(window.scrollY / getCpGeometry().maxScroll);
        scrollProgressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (snapping || chasing) requestScrubTick();
      return;
    }

    const vh = window.innerHeight || 800;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    if (scrollProgressEl) {
      const ratio = clamp01(window.scrollY / maxScroll);
      scrollProgressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }

    if (activeView === "home") return;

    let needsAnotherFrame = false;
    if (activeView === "nosotras") {
      if (paintFounderStory(now)) needsAnotherFrame = true;
      paintScrollSound(now);
    }

    if (activeView === "redes") {
      if (appApi().prefersReducedMotion()) {
        for (const { el } of feedCardCache) {
          el.style.opacity = "";
          el.style.translate = "";
          el.style.scale = "";
          el.style.pointerEvents = "";
        }
        return;
      }

      const scrollY = window.scrollY;
      const useStagger = window.innerWidth >= 1080;

      // FASE 1 (READ): lecturas de layout agrupadas
      const rects = feedCardCache.map((item) => (item.el.hidden ? null : item.el.getBoundingClientRect()));

      // FASE 2 (WRITE): solo muta las propiedades que realmente cambiaron
      for (let i = 0; i < feedCardCache.length; i += 1) {
        const rect = rects[i];
        if (!rect) continue;
        const item = feedCardCache[i];
        const colStagger = useStagger ? item.col * 38 : 0;
        const startEnterY = vh * 0.98 - colStagger;
        const endEnterY = vh * 0.48 - colStagger;
        let enterRaw = clamp01((startEnterY - rect.top) / Math.max(1, startEnterY - endEnterY));
        if (maxScroll > 40 && scrollY >= maxScroll - 80 && rect.top < vh * 0.96) enterRaw = 1;
        const enterTarget = 1 - (1 - enterRaw) ** 2.2;

        const startExitY = vh * 0.42;
        const endExitY = vh * 0.04;
        const exitRaw = scrollY <= 12 ? 1 : clamp01((rect.bottom - endExitY) / Math.max(1, startExitY - endExitY));
        const exitTarget = 1 - (1 - exitRaw) ** 2;

        const targetVis = enterTarget * exitTarget;
        const targetShift = (1 - enterTarget) * 34 - (1 - exitTarget) * 26;
        const nextVis = lerp(item.vis ?? targetVis, targetVis, 0.13);
        const nextShift = lerp(item.shift ?? targetShift, targetShift, 0.13);
        const settledVis = Math.abs(targetVis - nextVis) <= 0.002 ? targetVis : nextVis;
        const settledShift = Math.abs(targetShift - nextShift) <= 0.15 ? targetShift : nextShift;

        if (settledVis !== targetVis || settledShift !== targetShift) needsAnotherFrame = true;
        item.vis = settledVis;
        item.shift = settledShift;

        const visKey = settledVis.toFixed(3);
        const shiftKey = settledShift.toFixed(1);
        const peKey = settledVis < 0.18 ? "none" : "";
        if (visKey !== item.paintedVis) {
          item.paintedVis = visKey;
          item.el.style.opacity = visKey;
          item.el.style.scale = (0.965 + settledVis * 0.035).toFixed(4);
        }
        if (shiftKey !== item.paintedShift) {
          item.paintedShift = shiftKey;
          item.el.style.translate = `0 ${shiftKey}px`;
        }
        if (peKey !== item.paintedPe) {
          item.paintedPe = peKey;
          item.el.style.pointerEvents = peKey;
        }
      }
    }

    if (needsAnotherFrame) requestScrubTick();
  }

  function requestScrubTick() {
    if (!scrubRafId && !document.hidden) {
      scrubRafId = requestAnimationFrame((now) => {
        scrubRafId = 0;
        stepScrollScrub(now);
      });
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (scrubRafId) {
        cancelAnimationFrame(scrubRafId);
        scrubRafId = 0;
      }
      cancelComoPedirSnap();
      if (founderStory) clearTimeout(founderStory.snapTimer);
    } else {
      requestScrubTick();
    }
  });

  window.addEventListener("scroll", () => {
    if (activeView === "como-pedir" && userScrollArmed && !activeTouchCount) scheduleComoPedirSnap();
    if (activeView === "nosotras" && founderStory?.armed && !founderStory.touches) scheduleFounderSnap();
    requestScrubTick();
  }, { passive: true });
  window.addEventListener("resize", () => {
    if (cpCache) cpCache.geometry = null;
    if (founderStory) founderStory.geometry = null;
    founderStory?.portraits.forEach(fitFounderPortrait);
    reducedScrollBeats = null;
    requestScrubTick();
  }, { passive: true });
  FALLBACK_REDUCED_MQL.addEventListener("change", () => {
    resetScrollSound();
    syncCpMode();
    requestScrubTick();
  });
  // Al girar una tableta o cruzar 640 px la guía cambia de largo: se vuelve a la misma sección y no al mismo píxel.
  const CP_MODE_SECTIONS = ["#pasos-reserva", "#horarios-envios", "#politicas-oficiales"];
  function currentCpSection() {
    if (activeView !== "como-pedir" || !cpCache) return null;
    if (!cpCache.reduced) {
      if (cpCache.faqWrap.getBoundingClientRect().top <= innerHeight * 0.4) return "#politicas-oficiales";
      const timeline = cpCache.drawnG * CP_GUIDE_END;
      return timeline < 0.202 ? "" : timeline < 0.526 ? "#pasos-reserva" : "#horarios-envios";
    }
    const line = innerHeight * 0.4;
    let found = "";
    for (const selector of CP_MODE_SECTIONS) {
      const el = cpCache.container.querySelector(cpTarget(selector));
      if (el && el.getBoundingClientRect().top <= line) found = selector;
    }
    return found;
  }
  CP_LITE_MQL.addEventListener("change", () => {
    const section = currentCpSection();
    if (cpCache) cpCache.geometry = null;
    resetScrollSound();
    syncCpMode();
    if (section !== null) {
      requestAnimationFrame(() => {
        if (!section) window.scrollTo({ top: 0, behavior: "instant" });
        else if (!cpStatic() && Object.hasOwn(CP_FOCUS_POINTS, section)) scrollToGlobalG(CP_FOCUS_POINTS[section], true);
        else document.querySelector(cpTarget(section))?.scrollIntoView({ behavior: "instant", block: "start" });
        requestScrubTick();
      });
    }
    requestScrubTick();
  });

  function activateViewDOM(targetView, focusSelector = "", opts = {}) {
    const { animateEntry = false } = opts;
    ensureViewBuilt(targetView);

    const dialogEl = document.getElementById("ramo-dialog");
    if (dialogEl && dialogEl.open) {
      dialogEl.close();
      document.body.classList.remove("is-dialog-open");
    }
    if (proofDialog && proofDialog.open) {
      cancelProofClosing();
      proofDialog.close();
    }

    if (targetView !== "home") {
      appApi().unmountShowcaseViewer();
    }

    clearAllEnteringStates();
    let matchedViewEl = null;
    document.querySelectorAll(".landing-view").forEach((viewEl) => {
      const match = viewEl.getAttribute("data-view") === targetView;
      viewEl.hidden = !match;
      viewEl.classList.toggle("is-active", match);
      if (match) matchedViewEl = viewEl;
    });

    if (animateEntry && matchedViewEl) {
      runEnteringAnimation(matchedViewEl);
    }

    if (activeView !== targetView) resetScrollSound();
    activeView = targetView;
    syncCpMode();
    syncViewGlobalListeners(targetView);
    const meta = VIEW_META[targetView] || VIEW_META.home;
    document.body.setAttribute("data-active-view", targetView);
    document.body.setAttribute("data-section", meta.story);
    if (meta.chroma) {
      document.body.setAttribute("data-chroma", meta.chroma);
    } else {
      document.body.removeAttribute("data-chroma");
    }
    document.title = meta.pageTitle;
    syncNavButtons(targetView);

    if (viewAnnounce) {
      viewAnnounce.textContent = `Mostrando apartado: ${meta.title}.`;
    }

    if (targetView === "nosotras" && founderStory) {
      // Con cortina, la vista cambia a los 440 ms y la cortina se va hacia los 1000 ms.
      founderStory.introAt = appApi().prefersReducedMotion() ? null : performance.now() + (animateEntry ? 0 : 560);
      founderStory.introDrawn = null;
      founderStory.introSettled = false;
    }

    resetComoPedirScroll();
    if (targetView === "como-pedir") {
      cpCache.initialized = false;
      cpCache.geometry = null;
    }

    if (targetView === "redes") redesBlogUI?.mostrar(focusSelector==="#blog-integrado"?"blog":"redes");
    if (focusSelector) {
      if (targetView === "como-pedir" && Object.hasOwn(CP_FOCUS_POINTS, focusSelector) && !cpStatic()) {
        scrollToGlobalG(CP_FOCUS_POINTS[focusSelector], true);
      } else {
        const targetEl = document.querySelector(cpTarget(focusSelector));
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: appApi().prefersReducedMotion() ? "auto" : "smooth", block: "start" });
        }
      }
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    stepScrollScrub();
    if (targetView === "redes" && matchedViewEl) {
      resetFeedCardCacheState();
      requestScrubTick();
    }
    if (targetView === "home") {
      window.setTimeout(() => appApi().restoreShowcaseAfterDialog(), 120);
    }
  }

  function normalizeViewAndFocus(targetView, focusTarget = "") {
    if (targetView === "politicas") {
      return { view: "como-pedir", focus: focusTarget || "#politicas-oficiales" };
    }
    return { view: VIEW_META[targetView] ? targetView : "home", focus: focusTarget };
  }

  function switchView(rawTargetView, opts = {}) {
    const { pushHash = true, focusTarget = "" } = opts;
    const resolved = normalizeViewAndFocus(rawTargetView, focusTarget);
    const targetView = resolved.view;
    const resolvedFocus = resolved.focus;

    if (pushHash) {
      const nextHash = resolvedFocus === "#politicas-oficiales" ? "#politicas-oficiales" : VIEW_META[targetView].hash;
      if (window.location.hash !== nextHash) {
        history.pushState({ view: targetView, focus: resolvedFocus }, "", nextHash);
      }
    }

    if (isTransitioning && pendingTransition && !vistasListas) {
      // La cortina sigue cerrada esperando el contenido: se abre en lo último que se pidió.
      pendingTransition = { targetView, focusTarget: resolvedFocus };
      if (targetView === "home" && soltarCortina) soltarCortina();
      return;
    }

    if (targetView === activeView) avisarVista(); // lo que venía en camino ya no abre

    if (targetView === activeView && !resolvedFocus) {
      appApi().playSound("roce");
      window.scrollTo({ top: 0, behavior: appApi().prefersReducedMotion() ? "auto" : "smooth" });
      return;
    }

    if (targetView === activeView && resolvedFocus) {
      appApi().playSound(resolvedFocus === "#politicas-oficiales" ? "politicas-folio" : "roce");
      const targetEl = document.querySelector(cpTarget(resolvedFocus));
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: appApi().prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      }
      return;
    }

    const reduced = appApi().prefersReducedMotion();
    if (reduced || !curtainEl || isTransitioning) {
      conVista(targetView, () => activateViewDOM(targetView, resolvedFocus, { animateEntry: false }), quedarseEnVista);
      return;
    }

    clearCurtainTimers();
    isTransitioning = true;
    pendingTransition = { targetView, focusTarget: resolvedFocus };
    const meta = VIEW_META[targetView];
    if (curtainEyebrow) {
      curtainEyebrow.textContent = resolvedFocus === "#politicas-oficiales" ? "Políticas claras MACA" : meta.eyebrow;
    }
    if (curtainTitle) {
      curtainTitle.textContent = resolvedFocus === "#politicas-oficiales" ? "Políticas oficiales" : meta.title;
    }

    appApi().playSound("transicion", { tag: "cortina-sublanding" });
    curtainEl.classList.remove("is-running");
    void curtainEl.offsetWidth;
    curtainEl.classList.add("is-running");
    startCurtainSkySync();
    spawnCurtainPetals();

    let inicio = performance.now();
    const alLlegar = (ms, hacer) => curtainTimers.push(
      window.setTimeout(hacer, Math.max(0, inicio + cortinaMs(ms) - performance.now()))
    );
    const abrirCortina = () => {
      alLlegar(1000, () => runEnteringAnimation(document.getElementById(`view-${activeView}`)));
      alLlegar(1230, () => {
        curtainEl.classList.remove("is-running");
        stopCurtainSkySync();
        if (curtainPetals) curtainPetals.replaceChildren();
        isTransitioning = false;
        stepScrollScrub();
      });
    };
    const cambiar = () => {
      if (!pendingTransition) return;
      // Rendimiento (21 dic): la cortina tapa toda la página; la tinta cambia de golpe debajo. Antes cruzaba en 520 ms y
      // recalculaba cada texto en cada cuadro sin que se viera.
      const root = document.documentElement;
      root.setAttribute("data-cortina-corte", "");
      const { targetView: destino, focusTarget: foco } = pendingTransition;
      pendingTransition = null;
      activateViewDOM(destino, foco, { animateEntry: false });
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => root.removeAttribute("data-cortina-corte")));
      abrirCortina();
    };
    alLlegar(440, () => {
      if (!pendingTransition) return;
      if (pendingTransition.targetView === "home" || vistasListas) { cambiar(); return; }
      // El contenido aún viene en camino (#663): la cortina se queda cerrada y sigue en cuanto llega.
      const desde = performance.now();
      const quietas = curtainEl.getAnimations({ subtree: true }).filter((anim) => anim.playState === "running");
      quietas.forEach((anim) => anim.pause());
      const seguir = (hacer, espera = 0) => alLlegar(440 + espera, () => {
        quietas.forEach((anim) => anim.play());
        hacer();
      });
      soltarCortina = () => {
        soltarCortina = null;
        avisarVista();
        inicio += performance.now() - desde;
        seguir(cambiar);
      };
      conVista(targetView, () => soltarCortina?.(), () => {
        soltarCortina = null;
        if (curtainEyebrow) curtainEyebrow.textContent = "Sin conexión";
        if (curtainTitle) curtainTitle.textContent = "Inténtalo de nuevo";
        pendingTransition = null;
        quedarseEnVista();
        inicio += performance.now() - desde + 1600;
        seguir(abrirCortina);
      });
    });
  }

  /* ---------------- Interacciones internas de cada sub-landing ---------------- */
  function attachElasticCarousel(railEl, opts = {}) {
    if (!railEl || railEl.dataset.elasticBound === "1") {
      return railEl ? railEl.__elasticCtrl : null;
    }
    railEl.dataset.elasticBound = "1";
    railEl.classList.add("elastic-carousel");

    const {
      snapToCard = false,
      tiltCards = false,
      maxPull = 48,
      stiffnessPx = 105
    } = opts;

    const rubberDamp = (over) => {
      const s = over < 0 ? -1 : 1;
      return s * maxPull * (1 - 1 / (1 + Math.abs(over) / stiffnessPx));
    };

    let rubberX = 0, rubberV = 0, scrollPos = 0, scrollVel = 0, scrollTarget = null;
    let tiltDeg = 0, tiltV = 0, isPointerDown = false, activePointerId = null;
    let axisLock = null, startX = 0, startY = 0, startScrollLeft = 0, movedPx = 0;
    let suppressClick = false, rafId = 0, dragRafId = 0, lastTs = 0;
    let pendingScrollLeft = null;

    const SAMPLE_CAP = 8;
    const sampleT = new Float64Array(SAMPLE_CAP);
    const sampleX = new Float64Array(SAMPLE_CAP);
    let sampleHead = 0, sampleCount = 0;
    const resetSamples = () => { sampleHead = 0; sampleCount = 0; };
    const pushSample = (t, x) => {
      sampleT[sampleHead] = t;
      sampleX[sampleHead] = x;
      sampleHead = (sampleHead + 1) % SAMPLE_CAP;
      if (sampleCount < SAMPLE_CAP) sampleCount += 1;
    };

    let metrics = null;
    const readMetrics = () => {
      if (!metrics) {
        const maxScroll = Math.max(0, railEl.scrollWidth - railEl.clientWidth);
        // K-11 (tanda 2): los destinos usan la misma regla que el snap del CSS (borde de la tarjeta contra el borde del
        // riel más scroll-padding). Se mide el centro, que la inclinación de las tarjetas no mueve.
        const padSnap = parseFloat(window.getComputedStyle(railEl).scrollPaddingLeft) || 0;
        const railBox = railEl.getBoundingClientRect();
        const cards = Array.from(railEl.children);
        const lefts = cards.map((card) => {
          const r = card.getBoundingClientRect();
          const left = r.left + r.width / 2 - card.offsetWidth / 2 - railBox.left - railEl.clientLeft + railEl.scrollLeft;
          return clamp(Math.round(left - padSnap), 0, maxScroll);
        });
        metrics = { maxScroll, clientWidth: railEl.clientWidth, cards, lefts };
      }
      return metrics;
    };
    const ro = new ResizeObserver(() => { metrics = null; });
    ro.observe(railEl);

    function applyVisuals() {
      railEl.style.transform = Math.abs(rubberX) > 0.05 ? `translate3d(${rubberX.toFixed(2)}px, 0, 0)` : "";
      if (tiltCards) {
        railEl.style.setProperty("--deck-tilt", Math.abs(tiltDeg) > 0.03 ? `${tiltDeg.toFixed(2)}deg` : "0deg");
      }
    }

    function flushDragFrame() {
      dragRafId = 0;
      if (pendingScrollLeft !== null) {
        railEl.scrollLeft = pendingScrollLeft;
        pendingScrollLeft = null;
      }
      applyVisuals();
    }

    function stopSpringLoop() {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      if (dragRafId) { window.cancelAnimationFrame(dragRafId); dragRafId = 0; }
      lastTs = 0;
      railEl.classList.remove("is-springing");
    }

    function startSpringLoop() {
      if (rafId) return;
      if (document.hidden || appApi().prefersReducedMotion()) { railEl.classList.remove("is-springing"); return; }
      lastTs = 0;
      rafId = window.requestAnimationFrame(tickSpring);
    }

    function bounceBoundary(bound, isTargetMode) {
      if (Math.abs(scrollVel) > 60) rubberV += clamp(-scrollVel * 0.28, -520, 520);
      scrollPos = bound;
      scrollVel = 0;
      if (isTargetMode) scrollTarget = bound;
    }

    function tickSpring(now) {
      rafId = 0;
      if (document.hidden || appApi().prefersReducedMotion()) {
        rubberX = rubberV = scrollVel = tiltDeg = tiltV = 0;
        scrollTarget = null;
        applyVisuals();
        stopSpringLoop();
        return;
      }
      if (!lastTs) lastTs = now;
      const totalDt = clamp((now - lastTs) / 1000, 0.001, 0.12);
      const subSteps = Math.max(1, Math.ceil(totalDt / 0.016));
      const dt = totalDt / subSteps;
      lastTs = now;

      const { maxScroll } = readMetrics();
      let scrolledDuringFrame = false;

      for (let s = 0; s < subSteps; s += 1) {
        if (Math.abs(rubberX) > 0.01 || Math.abs(rubberV) > 0.1) {
          rubberV += (-260 * rubberX - 28 * rubberV) * dt;
          rubberX = clamp(rubberX + rubberV * dt, -maxPull * 1.15, maxPull * 1.15);
        } else {
          rubberX = rubberV = 0;
        }

        if (scrollTarget !== null || Math.abs(scrollVel) > 6) {
          scrolledDuringFrame = true;
          if (scrollTarget !== null) {
            scrollVel += (135 * (scrollTarget - scrollPos) - 23.2 * scrollVel) * dt;
            scrollPos += scrollVel * dt;
            if (scrollPos < 0 && scrollVel < -60) bounceBoundary(0, true);
            else if (scrollPos > maxScroll && scrollVel > 60) bounceBoundary(maxScroll, true);
            else scrollPos = clamp(scrollPos, 0, maxScroll);
          } else {
            scrollVel *= Math.exp(-5.0 * dt);
            scrollPos += scrollVel * dt;
            if (scrollPos < 0) bounceBoundary(0, false);
            else if (scrollPos > maxScroll) bounceBoundary(maxScroll, false);
          }
          if (Math.abs(scrollVel) <= 6 && (scrollTarget === null || Math.abs(scrollPos - scrollTarget) < 0.5)) {
            if (scrollTarget !== null) scrollPos = clamp(scrollTarget, 0, maxScroll);
            scrollVel = 0;
            scrollTarget = null;
          }
        }

        if (tiltCards) {
          if (Math.abs(tiltDeg) > 0.01 || Math.abs(tiltV) > 0.05) {
            tiltV += (-180 * tiltDeg - 20 * tiltV) * dt;
            tiltDeg += tiltV * dt;
          } else {
            tiltDeg = tiltV = 0;
          }
        }
      }

      if (scrolledDuringFrame) {
        railEl.classList.add("is-springing");
        railEl.scrollLeft = scrollPos;
      } else {
        railEl.classList.remove("is-springing");
      }

      applyVisuals();

      const settled =
        Math.abs(rubberX) < 0.25 &&
        Math.abs(rubberV) < 4 &&
        Math.abs(scrollVel) < 6 &&
        scrollTarget === null &&
        (!tiltCards || (Math.abs(tiltDeg) < 0.05 && Math.abs(tiltV) < 0.5));

      if (!settled) {
        rafId = window.requestAnimationFrame(tickSpring);
      } else {
        rubberX = rubberV = scrollVel = tiltDeg = tiltV = 0;
        scrollTarget = null;
        applyVisuals();
        stopSpringLoop();
      }
    }

    function computeGestureVelocity() {
      if (sampleCount < 2) return 0;
      const now = performance.now();
      const newestIdx = (sampleHead - 1 + SAMPLE_CAP) % SAMPLE_CAP;
      const newestT = sampleT[newestIdx];
      if (now - newestT > 135) return 0;
      let oldestIdx = newestIdx;
      for (let i = 1; i < sampleCount; i += 1) {
        const idx = (sampleHead - 1 - i + SAMPLE_CAP) % SAMPLE_CAP;
        if (now - sampleT[idx] <= 140) oldestIdx = idx;
        else break;
      }
      const dt = (newestT - sampleT[oldestIdx]) / 1000;
      return dt < 0.003 ? 0 : clamp((sampleX[newestIdx] - sampleX[oldestIdx]) / dt, -2600, 2600);
    }

    function releasePointerGesture(cancelled = false) {
      if (!isPointerDown) return;
      isPointerDown = false;
      const wasX = axisLock === "x";
      axisLock = null;
      // K-11 (tanda 2): el snap del CSS no vuelve en el cuadro de soltar; el muelle lo quita al asentarse.
      if (wasX) railEl.classList.add("is-springing");
      railEl.classList.remove("is-dragging");
      if (dragRafId) {
        window.cancelAnimationFrame(dragRafId);
        dragRafId = 0;
        flushDragFrame();
      }
      if (activePointerId !== null) {
        try {
          if (railEl.hasPointerCapture && railEl.hasPointerCapture(activePointerId)) {
            railEl.releasePointerCapture(activePointerId);
          }
        } catch (_err) {}
      }
      activePointerId = null;

      if (!wasX) {
        resetSamples();
        return;
      }

      if (movedPx > 8) {
        suppressClick = true;
        window.setTimeout(() => {
          suppressClick = false;
        }, 60);
      }

      const vx = cancelled ? 0 : computeGestureVelocity();
      resetSamples();
      const { maxScroll, lefts } = readMetrics();

      if (Math.abs(rubberX) > 0.5) {
        rubberV = clamp(vx * 0.25, -620, 620);
        scrollVel = 0;
        scrollTarget = null;
        startSpringLoop();
        return;
      }

      if (snapToCard) {
        scrollPos = railEl.scrollLeft;
        scrollVel = -vx;
        const projected = scrollPos + scrollVel / 4.5;
        let nearest = scrollPos;
        let bestDist = Infinity;
        for (let i = 0; i < lefts.length; i += 1) {
          const d = Math.abs(lefts[i] - projected);
          if (d < bestDist) {
            bestDist = d;
            nearest = lefts[i];
          }
        }
        scrollTarget = clamp(nearest, 0, maxScroll);
        if (tiltCards) tiltV = clamp(-vx * 0.006, -12, 12);
        startSpringLoop();
        return;
      }

      if (Math.abs(vx) > 25) {
        scrollPos = railEl.scrollLeft;
        scrollVel = -vx;
        scrollTarget = null;
        startSpringLoop();
      } else if (tiltCards && (Math.abs(tiltDeg) > 0.05 || Math.abs(tiltV) > 0.5)) {
        startSpringLoop();
      } else {
        railEl.classList.remove("is-springing");
      }
    }

    railEl.addEventListener("pointerdown", (e) => {
      if (appApi().prefersReducedMotion() || e.button > 0) return;
      stopSpringLoop();
      readMetrics();
      isPointerDown = true;
      activePointerId = e.pointerId;
      axisLock = null;
      startX = e.clientX;
      startY = e.clientY;
      startScrollLeft = railEl.scrollLeft;
      movedPx = 0;
      suppressClick = false;
      pendingScrollLeft = null;
      resetSamples();
      pushSample(performance.now(), e.clientX);
    }, { passive: true });

    railEl.addEventListener("pointermove", (e) => {
      if (!isPointerDown || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!axisLock) {
        if (Math.hypot(dx, dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          axisLock = "x";
          railEl.classList.add("is-dragging");
          try { railEl.setPointerCapture(e.pointerId); } catch (_err) {}
        } else {
          axisLock = "y";
          return;
        }
      }
      if (axisLock !== "x") return;

      movedPx = Math.max(movedPx, Math.abs(dx));
      const now = performance.now();
      const newestIdx = (sampleHead - 1 + SAMPLE_CAP) % SAMPLE_CAP;
      const dtInst = sampleCount > 0 ? Math.max(0.004, (now - sampleT[newestIdx]) / 1000) : 0.016;
      const instVx = sampleCount > 0 ? (e.clientX - sampleX[newestIdx]) / dtInst : 0;
      pushSample(now, e.clientX);

      const { maxScroll } = readMetrics();
      const rawScroll = startScrollLeft - dx;
      if (rawScroll < 0) {
        pendingScrollLeft = 0;
        rubberX = rubberDamp(-rawScroll);
      } else if (rawScroll > maxScroll) {
        pendingScrollLeft = maxScroll;
        rubberX = rubberDamp(maxScroll - rawScroll);
      } else {
        pendingScrollLeft = rawScroll;
        rubberX = 0;
      }

      if (tiltCards) tiltDeg = clamp(-instVx * 0.0022, -3.5, 3.5);
      if (!dragRafId) dragRafId = window.requestAnimationFrame(flushDragFrame);
    }, { passive: true });

    railEl.addEventListener("pointerup", (e) => {
      if (e.pointerId === activePointerId) releasePointerGesture(false);
    }, { passive: true });
    railEl.addEventListener("pointercancel", (e) => {
      if (e.pointerId === activePointerId) releasePointerGesture(true);
    }, { passive: true });

    railEl.addEventListener("dragstart", (e) => {
      e.preventDefault();
    });

    railEl.addEventListener(
      "click",
      (e) => {
        if (suppressClick) {
          e.preventDefault();
          e.stopPropagation();
          suppressClick = false;
        }
      },
      true
    );

    railEl.addEventListener(
      "wheel",
      (e) => {
        if (appApi().prefersReducedMotion()) return;
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) <= 2) return;
        const { maxScroll } = readMetrics();
        if (railEl.scrollLeft <= 1 && e.deltaX < 0) {
          rubberX = clamp(rubberDamp(Math.abs(rubberX) + Math.abs(e.deltaX) * 0.35), -maxPull, maxPull);
          rubberV = clamp(rubberV + 180, -520, 520);
          applyVisuals();
          startSpringLoop();
        } else if (railEl.scrollLeft >= maxScroll - 1 && e.deltaX > 0) {
          rubberX = -clamp(Math.abs(rubberDamp(Math.abs(rubberX) + Math.abs(e.deltaX) * 0.35)), 0, maxPull);
          rubberV = clamp(rubberV - 180, -520, 520);
          applyVisuals();
          startSpringLoop();
        }
      },
      { passive: true }
    );

    function nudgeBoundary(dir) {
      if (appApi().prefersReducedMotion()) return;
      stopSpringLoop();
      rubberX = dir < 0 ? 7 : -7;
      rubberV = dir < 0 ? 440 : -440;
      applyVisuals();
      startSpringLoop();
    }

    function stepBy(dir) {
      const d = dir < 0 ? -1 : 1;
      const { maxScroll, clientWidth, cards, lefts } = readMetrics();
      if ((d < 0 && railEl.scrollLeft <= 2) || (d > 0 && railEl.scrollLeft >= maxScroll - 2)) {
        nudgeBoundary(d);
        return false;
      }

      let targetLeft = clamp(railEl.scrollLeft + d * Math.max(260, Math.round(clientWidth * 0.78)), 0, maxScroll);
      let targetCard = null;

      if (cards.length > 0 && lefts.length > 0) {
        let curIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < lefts.length; i += 1) {
          const dist = Math.abs(lefts[i] - railEl.scrollLeft);
          if (dist < bestDist) {
            bestDist = dist;
            curIdx = i;
          }
        }
        let nextIdx = clamp(curIdx + d, 0, cards.length - 1);
        if (Math.abs(lefts[nextIdx] - railEl.scrollLeft) < 4) {
          nextIdx = clamp(curIdx + d * 2, 0, cards.length - 1);
        }
        targetLeft = lefts[nextIdx];
        targetCard = cards[nextIdx];
      }

      if (appApi().prefersReducedMotion()) {
        railEl.scrollLeft = targetLeft;
        return true;
      }

      stopSpringLoop();
      scrollPos = railEl.scrollLeft;
      scrollTarget = targetLeft;
      scrollVel = d * 560;
      if (tiltCards) tiltV = d * -11;
      startSpringLoop();

      if (targetCard) {
        const animTarget = targetCard.querySelector(".review-proof-btn") || targetCard;
        if (animTarget && typeof animTarget.animate === "function") {
          animTarget.animate(
            [
              { opacity: 0.84, transform: `translate3d(${d * 20}px, 0, 0)` },
              { opacity: 1, transform: "translate3d(0, 0, 0)" }
            ],
            { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      }
      return true;
    }

    const ctrl = {
      stepBy,
      nudgeBoundary,
      getState() {
        return {
          rubberX,
          rubberV,
          scrollVel,
          scrollTarget,
          tiltDeg,
          scrollLeft: railEl.scrollLeft,
          maxScroll: readMetrics().maxScroll
        };
      }
    };
    railEl.__elasticCtrl = ctrl;
    return ctrl;
  }

  /* ---------------- Delegación de clics y rutas ---------------- */
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-switch-view]");
    if (!trigger) return;
    if (trigger.tagName === "A") event.preventDefault();
    const targetView = trigger.getAttribute("data-switch-view");
    const focusTarget = trigger.getAttribute("data-focus-target") || "";
    switchView(targetView, { pushHash: true, focusTarget });
  });

  const homeShowcaseThumbs = document.getElementById("showcase-thumbs");
  if (homeShowcaseThumbs) {
    attachElasticCarousel(homeShowcaseThumbs, {
      // K-11 (tanda 2): la vitrina termina con el muelle en un chip, en la misma posición que su snap del CSS. Con la
      // inercia libre se detenía entre dos chips y el snap la jalaba de golpe (26–59 px) al asentarse.
      snapToCard: true,
      tiltCards: false,
      maxPull: 38
    });
  }

  function resolveInitialRoute() {
    const h = window.location.hash.toLowerCase();
    if (h === "#como-pedir") return { view: "como-pedir", focus: "" };
    if (h === "#politicas" || h === "#politicas-oficiales" || h === "#politicas-preguntas") return { view: "como-pedir", focus: "#politicas-oficiales" };
    if (Object.hasOwn(CP_FOCUS_POINTS, h)) return { view: "como-pedir", focus: h };
    if (h === "#resenas") return { view: "resenas", focus: "" };
    if (h === "#nosotras") return { view: "nosotras", focus: "" };
    if (h === "#blog") return { view:"redes", focus:"#blog-integrado" };
    if (h === "#redes") return { view:"redes", focus:"" };
    return { view: "home", focus: "" };
  }

  window.addEventListener("popstate", () => {
    clearCurtainTimers();
    pendingTransition = null;
    if (curtainEl) curtainEl.classList.remove("is-running");
    if (curtainPetals) curtainPetals.replaceChildren();
    isTransitioning = false;
    const route = resolveInitialRoute();
    conVista(route.view, () => activateViewDOM(route.view, route.focus, { animateEntry: false }), quedarseEnVista);
  });

  paginaLista.then((pagina) => {
    if (!pagina) return;
    paginaPublicada = pagina;
    aplicarPaginaPublicada();
  });

  // Adelanta la descarga: al quedar libre la página y, por si acaso, al apoyar el dedo en un enlace a un apartado.
  if (!recibirVistas()) {
    const guardarVistas = () => (window.requestIdleCallback || window.setTimeout)(() => window.MacaCarga.guardar(window.MacaCarga.vistas, "script"));
    if (document.readyState === "complete") guardarVistas();
    else window.addEventListener("load", guardarVistas, { once: true });
    document.addEventListener("pointerdown", (event) => {
      const enlace = event.target.closest?.("[data-switch-view]");
      if (enlace && enlace.getAttribute("data-switch-view") !== "home") pedirVistas();
    }, { passive: true });
  }

  const initialRoute = resolveInitialRoute();
  if (initialRoute.view !== "home") {
    conVista(initialRoute.view, () => activateViewDOM(initialRoute.view, initialRoute.focus, { animateEntry: false }), quedarseEnVista);
  } else {
    stepScrollScrub();
  }

  (() => {
    const mountMotivo = (back) => {
      const SVG_NS = "http://www.w3.org/2000/svg";
      const wrap = document.createElement("div");
      wrap.className = "motivo-cp-l";
      wrap.style.display = "none";
      wrap.innerHTML = '<svg class="motivo-vines" aria-hidden="true"></svg>'
        + '<div class="motivo-drift" aria-hidden="true"></div>';
      back.appendChild(wrap);

      const vines = wrap.querySelector(".motivo-vines");
      const drift = wrap.querySelector(".motivo-drift");
      const footer = document.querySelector(".site-footer");
      const leafD = "M 0 0 C 8 -10 22 -11 32 -2 C 21 8 8 8 0 0 Z";
      const paints = ["#EBB9B9", "#D98E98", "#F7EDE0", "#F2C9A8", "#CDBBDD", "#F4D9A6"];
      const flower = (r) => {
        const petals = [[0, -1.5], [1.4, -0.5], [0.9, 1.15], [-0.9, 1.15], [-1.4, -0.5]];
        return petals.map(([x, y]) => `<circle class="pf" cx="${(x * r).toFixed(1)}" cy="${(y * r).toFixed(1)}" r="${r}"/>`).join("")
          + `<circle class="pt" r="${(r * 0.75).toFixed(1)}"/><circle class="pc" r="${(r * 0.36).toFixed(1)}"/>`;
      };
      const smoothPath = (points) => {
        let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
        for (let i = 0; i < points.length - 1; i += 1) {
          const p0 = points[i - 1] || points[i], p1 = points[i], p2 = points[i + 1], p3 = points[i + 2] || p2;
          d += ` C ${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)}, `
            + `${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)}, `
            + `${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
        }
        return d;
      };

      const driftFrag = document.createDocumentFragment();
      const driftItems = Array.from({ length: 11 }, (_, i) => {
        const rest = document.createElement("div");
        rest.className = "motivo-rest";
        const threshold = 0.42 + (0.55 * i) / 11;
        const values = {
          "--x": `${((i * 0.618034) % 1) * 96 + 1}vw`,
          "--w": `${13 + (i * 7) % 9}px`,
          "--b": `${5 + (i * 5) % 12}px`,
          "--r": `${((i * 53) % 150) - 75}deg`,
          "--fr": `${((i * 97) % 300) - 150}deg`,
          "--fx": `${((i * 37) % 30) - 15}vw`,
          "--op": `${0.62 + ((i * 3) % 4) * 0.08}`,
          "--th": `${threshold}`
        };
        for (const [k, v] of Object.entries(values)) rest.style.setProperty(k, v);
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 40 56");
        svg.innerHTML = `<path d="M20 2C30 10 36 22 34 36C32 48 24 54 20 54C16 54 8 48 6 36C4 22 10 10 20 2Z" fill="${paints[i % paints.length]}"/>`;
        rest.appendChild(svg);
        driftFrag.appendChild(rest);
        return { el: rest, threshold, isOn: false };
      });
      drift.replaceChildren(driftFrag);

      let model = [], lastKey = "", raf = 0, activeCtrl = null, vinesVisible = false;

      const buildVinesIfVisible = () => {
        if (!vinesVisible) return;
        const width = innerWidth, height = innerHeight, mobile = width < 680;
        const key = `${width}x${height}`;
        if (key === lastKey) return;
        lastKey = key;
        vines.setAttribute("viewBox", `0 0 ${width} ${height}`);
        vines.replaceChildren();
        model = [];

        for (const side of ["l", "r"]) {
          const direction = side === "l" ? 1 : -1;
          const startX = side === "l" ? 16 : width - 16;
          const bottom = height - (mobile ? 70 : 40);
          const group = document.createElementNS(SVG_NS, "g");
          group.setAttribute("class", `motivo-side motivo-side-${side}`);
          const points = [[startX - direction * 10, -12]];
          for (let i = 1; i <= 7; i += 1) {
            points.push([startX + direction * 18 * Math.sin(i * 1.25 + (side === "l" ? 0 : 1.1)), (bottom * i) / 7]);
          }
          const stem = document.createElementNS(SVG_NS, "path");
          stem.setAttribute("class", "motivo-stem");
          stem.setAttribute("d", smoothPath(points));
          group.appendChild(stem);
          vines.appendChild(group);

          const length = stem.getTotalLength();
          const leafSamples = [];
          for (let at = 40, n = 0; at < length - 20; at += mobile ? 46 : 58, n += 1) {
            leafSamples.push({ pt: stem.getPointAtLength(at), at: at / length, scale: 0.7 + (n % 3) * 0.12 });
          }
          const flowerSamples = [[0.32, 1], [0.46, 3], [0.6, 4]].map(([fraction, step]) => ({
            pt: stem.getPointAtLength(length * fraction), at: fraction, step
          }));

          stem.style.strokeDasharray = `${length} ${length}`;
          stem.style.strokeDashoffset = length;
          stem.style.setProperty("--branch-length", `${length}px`);

          const items = [];
          const subFrag = document.createDocumentFragment();
          for (const { pt, at, scale } of leafSamples) {
            const leaf = document.createElementNS(SVG_NS, "path");
            leaf.setAttribute("class", "motivo-leaf");
            leaf.setAttribute("d", leafD);
            const pos = document.createElementNS(SVG_NS, "g");
            pos.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) scale(${scale})`);
            pos.appendChild(leaf);
            subFrag.appendChild(pos);
            items.push({ el: leaf, at, isOn: false });
          }
          for (const { pt, at, step } of flowerSamples) {
            const blossom = document.createElementNS(SVG_NS, "g");
            blossom.setAttribute("class", "motivo-flower");
            blossom.innerHTML = flower(mobile ? 4.4 : 7);
            const pos = document.createElementNS(SVG_NS, "g");
            pos.setAttribute("transform", `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
            pos.appendChild(blossom);
            subFrag.appendChild(pos);
            items.push({ el: blossom, at, step, isOn: false });
          }
          group.appendChild(subFrag);
          model.push({ stem, length, items });
        }
      };

      const paint = () => {
        raf = 0;
        if (document.hidden || document.body.dataset.activeView !== "como-pedir") return;
        const dusk = document.body.dataset.atmosphere === "atardecer";
        buildVinesIfVisible();

        const vh = innerHeight;
        const vw = innerWidth;
        const progress = cpCache?.drawnG ?? clamp01(scrollY / Math.max(1, document.documentElement.scrollHeight - vh));
        const footerTop = footer?.getBoundingClientRect().top ?? vh * 2;

        if (vinesVisible) {
          const growth = 0.14 + 0.86 * Math.min(1, progress);
          const curStep = Math.ceil(progress * 4);
          for (const branch of model) {
            branch.stem.style.strokeDashoffset = branch.length * (1 - growth);
            for (const item of branch.items) {
              const onStep = item.step ? item.step <= curStep : item.at <= growth;
              if (item.isOn !== onStep) {
                item.isOn = onStep;
                item.el.classList.toggle("is-on", onStep);
              }
            }
          }
        }
        const yOff = Math.min(vw < 680 ? -66 : 0, footerTop - vh);
        drift.style.transform = `translate3d(0,${yOff.toFixed(1)}px,0)`;
        for (const item of driftItems) {
          const on = !dusk && progress >= item.threshold;
          if (item.isOn !== on) {
            item.isOn = on;
            item.el.classList.toggle("is-on", on);
          }
        }
      };

      const schedule = () => {
        if (!raf && !document.hidden) raf = requestAnimationFrame(paint);
      };

      const syncActiveState = () => {
        const on = document.body.dataset.activeView === "como-pedir";
        wrap.style.display = on ? "block" : "none";
        if (on) {
          vinesVisible = getComputedStyle(vines).visibility !== "hidden";
          if (!activeCtrl) {
            activeCtrl = new AbortController();
            const { signal } = activeCtrl;
            window.addEventListener("scroll", schedule, { passive: true, signal });
            window.addEventListener("resize", () => { lastKey = ""; schedule(); }, { passive: true, signal });
            document.addEventListener("visibilitychange", () => {
              if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; }
              else if (!document.hidden) schedule();
            }, { signal });
          }
          schedule();
        } else {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          activeCtrl?.abort();
          activeCtrl = null;
        }
      };

      new MutationObserver(syncActiveState).observe(document.body, {
        attributes: true,
        attributeFilter: ["data-active-view", "data-atmosphere"]
      });
      syncActiveState();
    };

    const existing = document.querySelector(".maca-atmosphere-back");
    if (existing) {
      mountMotivo(existing);
    } else {
      const obs = new MutationObserver(() => {
        const back = document.querySelector(".maca-atmosphere-back");
        if (back) { obs.disconnect(); mountMotivo(back); }
      });
      obs.observe(document.body, { childList: true });
    }
  })();

  document.addEventListener("maca:r3-guia",()=>{
    if (activeView !== "como-pedir" || !cpCache) return;
    resetComoPedirScroll();
    cpCache.geometry = null;
    syncCpMode();
    requestScrubTick();
  });
  window.MacaLandingsDebug = {
    getComoPedirProgress() {
      if (!cpCache) return null;
      return {
        g: cpCache.drawnG,
        targetG: cpCache.targetG,
        ...cpCache.progress,
        target: { ...(cpCache.targetProgress || cpCache.progress) },
        activeStep: cpCache.lastStep || 1,
        bgRgb: cpCache.lastBgRgb || ""
      };
    },
    getSceneScrollRange(sceneId) {
      if (!cpCache || !cpCache.masterTrack) return null;
      const seg = CP_SEGMENTS[sceneId];
      if (!seg) return null;
      const { vh, top: trackTop, span: masterSpan } = getCpGeometry();
      const startY = Math.round(trackTop + masterSpan * seg.gA);
      const endY = Math.round(trackTop + masterSpan * seg.gB);
      const holdY = Math.round(trackTop + masterSpan * seg.holdG);
      return {
        startY,
        endY,
        holdY,
        span: Math.max(1, endY - startY),
        screens: Number(((endY - startY) / vh).toFixed(2))
      };
    },
    getFluidState() {
      return {
        engine: activeView === "como-pedir" && !cpStatic() ? "native" : "none",
        mode: cpLite() ? "lite" : cpPhone() ? "stage-pasos" : "stage",
        compact:cpCompact(),
        touchStops:(cpCompact()?CP_PHONE_STOPS:CP_SNAP_STOPS.map(stop=>stop.g)).slice(),
        geometry:cpCache && !cpStatic() ? getCpGeometry() : null,
        progressLerp: CP_PROGRESS_LERP,
        snapActive: Boolean(cpSnap),
        lastSnap: lastSnapInfo ? { ...lastSnapInfo } : null
      };
    }
  };
})();
