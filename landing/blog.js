/*
 * Blog de MACA (L-06, prototipo de Claude en la nube, 13 dic 2026).
 * Reemplaza el contenido de «Redes» por avisos, carteles, promociones y publicaciones destacadas que MACA
 * escribe en blog.json. Sin incrustaciones de Instagram ni Facebook: nada de terceros se carga al abrir la vista;
 * cada publicación destacada es un enlace normal (y una foto local, si ellas la eligen).
 *
 * En el navegador queda en window.MacaBlog; en Node (pruebas) se exporta con module.exports.
 * landings.js llama a MacaBlog.montar(contenedor, ayudas) al construir la vista «redes» (#blog).
 */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.MacaBlog = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ZONA = "America/Mexico_City";
  const ARCHIVO = "blog.json";
  const TOPE_CARGA_MS = 8000;
  const TOPE_NOVEDADES = 12;
  const TOPE_DESTACADAS = 9;
  const MAX_TITULO = 90;
  const MAX_TEXTO = 400;

  // Lo que ellas pueden escribir en "tipo". El orden es el de los filtros.
  const TIPOS = {
    aviso: { filtro: "Avisos", etiqueta: "Aviso" },
    promo: { filtro: "Promociones", etiqueta: "Promoción" },
    cartel: { filtro: "Carteles", etiqueta: "Cartel" },
    destacada: { filtro: "De redes", etiqueta: "Publicación" },
  };
  const REDES = { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" };
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  // Fotos: solo archivos locales de assets/fotos/maca-ig/blog/, carpeta privada que no se versiona (D-048).
  const RUTA_IMAGEN = /^assets\/fotos\/maca-ig\/blog\/[A-Za-z0-9._-]+\.(webp|avif|jpe?g|png)$/;
  // Las entradas de ejemplo usan un dibujo genérico que sí está en el repositorio.
  const RUTA_IMAGEN_EJEMPLO = /^assets\/blog-ejemplos\/[A-Za-z0-9._-]+\.svg$/;
  const FECHA = /^\d{4}-\d{2}-\d{2}$/;

  const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);

  /* ---------------- Fechas (hora de Zamora, igual para todos los visitantes) ---------------- */
  function hoyZamora(ahora = new Date()) {
    // Por partes, para no depender de cómo arma la fecha cada idioma.
    const partes = {};
    for (const p of new Intl.DateTimeFormat("en-US", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(ahora)) partes[p.type] = p.value;
    return `${partes.year}-${partes.month}-${partes.day}`;
  }

  function fechaValida(s) {
    if (typeof s !== "string" || !FECHA.test(s)) return false;
    const [a, m, d] = s.split("-").map(Number);
    const f = new Date(Date.UTC(a, m - 1, d));
    return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d;
  }

  // «8 de diciembre»; con el año solo si no es el de hoy (regla de la casa).
  function fechaLarga(iso, hoy) {
    const [a, m, d] = iso.split("-").map(Number);
    const base = `${d} de ${MESES[m - 1]}`;
    return hoy && hoy.slice(0, 4) === String(a) ? base : `${base} de ${a}`;
  }

  function vigencia(e, hoy) {
    if (!e.hasta) return "";
    if (e.hasta === hoy) return "Último día: hoy";
    return `Hasta el ${fechaLarga(e.hasta, hoy)}`;
  }

  /* ---------------- Enlaces ---------------- */
  function enlaceSeguro(url) {
    if (typeof url !== "string") return "";
    let u;
    try {
      u = new URL(url.trim());
    } catch (_e) {
      return "";
    }
    if (u.protocol !== "https:" || u.username || u.password) return "";
    return u.href;
  }

  function redDeUrl(url) {
    try {
      const host = new URL(url).hostname.replace(/^www\./, "").replace(/^m\./, "");
      if (host === "instagram.com") return "instagram";
      if (host === "facebook.com" || host === "fb.com") return "facebook";
      if (host === "tiktok.com" || host.endsWith(".tiktok.com")) return "tiktok";
    } catch (_e) { /* nada */ }
    return "";
  }

  /* ---------------- Datos: qué se muestra hoy ---------------- */
  // Revisa cada entrada. Lo que no cumple se descarta con su motivo (las pruebas y la consola lo dicen),
  // nunca se muestra a medias.
  function revisar(e, vistos) {
    if (!e || typeof e !== "object" || Array.isArray(e)) return { motivo: "no es una entrada" };
    const id = typeof e.id === "string" ? e.id.trim() : "";
    if (!/^[a-z0-9-]{1,60}$/.test(id)) {
      // Se nombra con lo que traiga (id o título, recortado) para que en ?vista-blog=revisar sepan cuál es.
      const nombre = String(id || (typeof e.titulo === "string" ? e.titulo : "")).slice(0, 60);
      return { id: nombre, motivo: id ? "id con mayúsculas, espacios o acentos (solo minúsculas, números y guiones)" : "falta id (minúsculas, números y guiones)" };
    }
    if (vistos.has(id)) return { id, motivo: "id repetido" };
    if (!Object.hasOwn(TIPOS, e.tipo)) return { id, motivo: `tipo desconocido: ${e.tipo}` };
    const titulo = typeof e.titulo === "string" ? e.titulo.trim() : "";
    if (!titulo) return { id, motivo: "falta título" };
    if (titulo.length > MAX_TITULO) return { id, motivo: `título de más de ${MAX_TITULO} letras` };
    const texto = typeof e.texto === "string" ? e.texto.trim() : "";
    if (texto.length > MAX_TEXTO) return { id, motivo: `texto de más de ${MAX_TEXTO} letras` };
    if (!fechaValida(e.fecha)) return { id, motivo: "fecha inválida (AAAA-MM-DD)" };
    for (const k of ["desde", "hasta"]) {
      if (e[k] !== undefined && e[k] !== "" && !fechaValida(e[k])) return { id, motivo: `${k} inválida (AAAA-MM-DD)` };
    }
    const desde = e.desde || "";
    const hasta = e.hasta || "";
    if (desde && hasta && desde > hasta) return { id, motivo: "desde es después de hasta" };
    if (e.tipo === "promo" && !hasta) return { id, motivo: "una promoción necesita hasta (último día)" };

    let imagen = "";
    let alt = "";
    if (e.imagen !== undefined && e.imagen !== "") {
      const ruta = typeof e.imagen === "string" ? e.imagen : "";
      if (!RUTA_IMAGEN.test(ruta) && !(e.ejemplo === true && RUTA_IMAGEN_EJEMPLO.test(ruta))) return { id, motivo: "imagen fuera de assets/fotos/maca-ig/blog/" };
      alt = typeof e.alt === "string" ? e.alt.trim() : "";
      if (!alt) return { id, motivo: "la imagen necesita alt (qué se ve en la foto)" };
      imagen = e.imagen;
    }
    if (e.tipo === "cartel" && !imagen) return { id, motivo: "un cartel necesita imagen y alt" };

    let url = "";
    let red = "";
    if (e.tipo === "destacada") {
      url = enlaceSeguro(e.url);
      red = redDeUrl(url);
      if (!url || !red) return { id, motivo: "url de Instagram, Facebook o TikTok (https) inválida" };
    } else if (e.enlace !== undefined) {
      const en = e.enlace;
      url = enlaceSeguro(en && en.url);
      if (!url) return { id, motivo: "enlace.url debe ser https" };
    }
    const textoEnlace = e.enlace && typeof e.enlace.texto === "string" ? e.enlace.texto.trim().slice(0, 40) : "";

    return {
      entrada: {
        id, tipo: e.tipo, titulo, texto, fecha: e.fecha, desde, hasta, imagen, alt, url, red,
        textoEnlace, fijado: e.fijado === true, ejemplo: e.ejemplo === true,
      },
    };
  }

  // Devuelve lo que se ve hoy, ya ordenado: fijadas primero y luego la más nueva.
  function preparar(datos, { hoy = hoyZamora(), ejemplos = false } = {}) {
    const lista = datos && Array.isArray(datos.entradas) ? datos.entradas : [];
    const vistos = new Set();
    const descartadas = [];
    const novedades = [];
    const destacadas = [];
    for (const cruda of lista) {
      const r = revisar(cruda, vistos);
      if (!r.entrada) {
        descartadas.push({ id: r.id || "", motivo: r.motivo });
        continue;
      }
      const e = r.entrada;
      vistos.add(e.id);
      if (e.ejemplo && !ejemplos) continue;
      if (e.desde && e.desde > hoy) continue; // programada
      if (!e.desde && e.fecha > hoy) continue; // con fecha futura y sin desde: también espera a su día
      if (e.hasta && e.hasta < hoy) continue; // vencida
      (e.tipo === "destacada" ? destacadas : novedades).push(e);
    }
    const orden = (a, b) => (b.fijado - a.fijado) || (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0);
    novedades.sort(orden);
    destacadas.sort(orden);
    return { hoy, novedades: novedades.slice(0, TOPE_NOVEDADES), destacadas: destacadas.slice(0, TOPE_DESTACADAS), descartadas };
  }

  // Filtros: solo los tipos que hoy tienen algo (ningún filtro vacío, como K-12 B). Con un solo tipo, sin filtros.
  function filtros(estado) {
    const cuenta = {};
    for (const e of [...estado.novedades, ...estado.destacadas]) cuenta[e.tipo] = (cuenta[e.tipo] || 0) + 1;
    const tipos = Object.keys(TIPOS).filter((t) => cuenta[t]);
    return tipos.length > 1 ? tipos : [];
  }

  /* ---------------- HTML ---------------- */
  const ICONOS = {
    aviso: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    promo: '<path d="M3.5 12.5 11.5 4.5h8v8l-8 8z"/><circle cx="15.5" cy="8.5" r="1.4"/>',
    cartel: '<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/>',
  };
  const icono = (tipo) => ICONOS[tipo]
    ? `<svg class="blog-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONOS[tipo]}</svg>`
    : "";

  function foto(e) {
    if (!e.imagen) return "";
    // Proporción fija 4:5 para que nada brinque al llegar la foto.
    return `<figure class="blog-foto"><img src="${esc(e.imagen)}" alt="${esc(e.alt)}" width="800" height="1000" loading="lazy" decoding="async"></figure>`;
  }

  function sello(e) {
    return e.ejemplo ? '<span class="blog-ejemplo">Ejemplo</span>' : "";
  }

  function tarjeta(e, hoy, ayudas) {
    const flecha = ayudas.flecha || (() => "");
    const tipo = TIPOS[e.tipo];
    const fechaTxt = fechaLarga(e.fecha, hoy);
    const vig = vigencia(e, hoy);
    let accion = "";
    if (e.tipo === "destacada") {
      const red = REDES[e.red];
      accion = `<a class="btn-secondary blog-accion" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">Ver en ${esc(red)}<span class="sr-only">: ${esc(e.titulo)}</span> ${flecha("fuera")}</a>`;
    } else if (e.tipo === "promo" && typeof ayudas.waUrl === "function" && !e.ejemplo) {
      const msg = `Hola, vi la promoción «${e.titulo}» en la página de MACA y me gustaría pedir`;
      accion = `<a class="btn-secondary blog-accion" href="${esc(ayudas.waUrl(msg))}" target="_blank" rel="noopener noreferrer" data-blog-wa>Pedir por WhatsApp<span class="sr-only">: ${esc(e.titulo)}</span> ${flecha("fuera")}</a>`;
    } else if (e.url) {
      accion = `<a class="btn-secondary blog-accion" href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(e.textoEnlace || "Ver más")}<span class="sr-only">: ${esc(e.titulo)}</span> ${flecha("fuera")}</a>`;
    }
    const kicker = e.tipo === "destacada"
      ? `${esc(REDES[e.red])} · ${esc(fechaTxt)}`
      : `${esc(tipo.etiqueta)} · ${esc(fechaTxt)}`;
    return `
      <li class="blog-item" data-blog-tipo="${esc(e.tipo)}">
        <article class="blog-card blog-${esc(e.tipo)}${e.fijado ? " is-fijado" : ""}${e.imagen ? " con-foto" : ""}" aria-labelledby="blog-t-${esc(e.id)}">
          ${foto(e)}
          <div class="blog-cuerpo">
            <h3 id="blog-t-${esc(e.id)}" class="blog-titulo">${esc(e.titulo)}</h3>
            <p class="blog-kicker">${icono(e.tipo)}<span>${kicker}</span>${e.fijado ? '<span class="blog-fijado">Importante</span>' : ""}${sello(e)}</p>
            ${e.texto ? `<p class="blog-texto">${esc(e.texto)}</p>` : ""}
            ${vig ? `<p class="blog-vigencia">${esc(vig)}</p>` : ""}
            ${accion}
          </div>
        </article>
      </li>`;
  }

  function cuerpoHtml(estado, ayudas = {}) {
    const redes = Array.isArray(ayudas.redes) ? ayudas.redes : [];
    const sigue = redes.length
      ? `<p class="blog-sigue">Síguenos en ${redes.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.nombre)}</a>`).join(" · ")}</p>`
      : "";
    const tipos = filtros(estado);
    const total = estado.novedades.length + estado.destacadas.length;
    if (!total) {
      return `
        <div class="blog-vacio">
          <p class="blog-vacio-titulo">Por ahora no hay avisos ni promociones.</p>
          ${sigue}
        </div>`;
    }
    const barra = tipos.length
      ? `<div class="underline-tabs blog-filtros" role="group" aria-label="Filtrar el blog">
          <button type="button" class="tab-underline is-active" data-blog-filtro="todo" aria-pressed="true">Todo</button>
          ${tipos.map((t) => `<button type="button" class="tab-underline" data-blog-filtro="${t}" aria-pressed="false">${esc(TIPOS[t].filtro)}</button>`).join("")}
        </div>`
      : "";
    const bloque = (lista, id, titulo) => lista.length
      ? `<section class="blog-bloque" aria-labelledby="${id}">
          <h2 id="${id}" class="blog-bloque-titulo">${titulo}</h2>
          <ul class="blog-lista" role="list">${lista.map((e) => tarjeta(e, estado.hoy, ayudas)).join("")}</ul>
        </section>`
      : "";
    return `
      ${barra}
      <p class="sr-only" aria-live="polite" data-blog-estado></p>
      ${bloque(estado.novedades, "blog-novedades", "Avisos y promociones")}
      ${bloque(estado.destacadas, "blog-destacadas", "Lo más destacado de nuestras redes")}
      ${sigue}`;
  }

  // Los mismos accesos rápidos que tenía Redes (redes, Nosotras, Pedidos, Pagos, Políticas, Clientes, Visítanos),
  // con el mismo marcado para que sigan valiendo sus estilos y el clic de landings.js.
  function riel(ayudas) {
    const redes = Array.isArray(ayudas.redes) ? ayudas.redes : [];
    if (!redes.length) return "";
    const boton = (vista, foco, corto, nombre) => `<button type="button" class="highlight-story" data-switch-view="${vista}"${foco ? ` data-focus-target="${foco}"` : ""}>
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">${corto}</span></span>
                <span>${nombre}</span>
              </button>`;
    return `
          <div class="elastic-viewport">
            <nav class="highlights-rail" aria-label="Accesos rápidos de MACA">
              ${redes.map((r) => `<a class="highlight-story red-historia" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">${r.ico || ""}</span></span>
                <span>${esc(r.nombre)}</span>
              </a>`).join("")}
              ${boton("nosotras", "", "M·S", "Nosotras")}
              ${boton("como-pedir", "#pasos-reserva", "48h", "Pedidos")}
              ${boton("como-pedir", "#pagos-liquidacion", "50%", "Pagos")}
              ${boton("como-pedir", "#politicas-oficiales", "04", "Políticas")}
              ${boton("resenas", "", "15", "Clientes")}
              ${ayudas.mapa ? `<a class="highlight-story" href="${esc(ayudas.mapa)}" target="_blank" rel="noopener noreferrer">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">Mapa</span></span>
                <span>Visítanos</span>
              </a>` : ""}
            </nav>
          </div>`;
  }

  function vistaHtml(ayudas = {}) {
    if (ayudas.integrado) return `
      <header class="container r3-blog-cabecera">
        <h2 id="blog-titulo">Blog de MACA</h2>
        <p>Avisos y promociones del taller.</p>
      </header>
      <div class="blog-seccion">
        <div class="container" data-blog-cuerpo aria-busy="true">
          <p class="blog-cargando">Cargando avisos…</p>
        </div>
      </div>`;
    const flecha = ayudas.flecha || (() => "");
    return `
      <section class="midnight-hero blog-hero" aria-labelledby="blog-titulo">
        <div class="container">
          <span class="chroma-kicker">Avisos y novedades</span>
          <h1 id="blog-titulo" class="chroma-display">
            <span class="reveal-mask"><span class="reveal-mask-inner">Lo nuevo en MACA</span></span>
          </h1>
          ${riel(ayudas)}
        </div>
      </section>
      <div class="section blog-seccion">
        <div class="container" data-blog-cuerpo aria-busy="true">
          <p class="blog-cargando">Cargando avisos…</p>
        </div>
      </div>
      <section class="chapter-next" aria-label="Siguiente apartado">
        <div class="container chapter-next-grid">
          <button type="button" class="chapter-next-link" data-switch-view="nosotras">
            <span>
              <span class="chapter-next-kicker">Daniela y Stephanie</span>
              <span class="chapter-next-title">Conoce quiénes hacen MACA</span>
            </span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
          <button type="button" class="chapter-next-link" data-switch-view="home">
            <span>
              <span class="chapter-next-kicker">Catálogo y 3D</span>
              <span class="chapter-next-title">Volver a los ramos</span>
            </span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
        </div>
      </section>`;
  }

  /* ---------------- Navegador ---------------- */
  function aplicarFiltro(raizEl, tipo) {
    let vis = 0;
    raizEl.querySelectorAll(".blog-item").forEach((li) => {
      const ok = tipo === "todo" || li.getAttribute("data-blog-tipo") === tipo;
      li.hidden = !ok;
      if (ok) vis += 1;
    });
    // Un bloque sin nada visible se oculta con su título.
    raizEl.querySelectorAll(".blog-bloque").forEach((b) => {
      b.hidden = !b.querySelector(".blog-item:not([hidden])");
    });
    const estadoEl = raizEl.querySelector("[data-blog-estado]");
    if (estadoEl) estadoEl.textContent = vis === 1 ? "Mostrando 1 entrada." : `Mostrando ${vis} entradas.`;
    return vis;
  }

  function enlazar(raizEl, ayudas) {
    const sonar = typeof ayudas.sonido === "function" ? ayudas.sonido : () => {};
    const botones = Array.from(raizEl.querySelectorAll("[data-blog-filtro]"));
    botones.forEach((b) => b.addEventListener("click", () => {
      sonar("roce");
      botones.forEach((x) => {
        const on = x === b;
        x.classList.toggle("is-active", on);
        x.setAttribute("aria-pressed", String(on));
      });
      aplicarFiltro(raizEl, b.getAttribute("data-blog-filtro") || "todo");
    }));
    raizEl.querySelectorAll(".blog-accion").forEach((a) => a.addEventListener("click", () => sonar("petalo")));
  }

  // Vista previa sin tocar blog.json: ?vista-blog=ejemplos muestra las entradas de ejemplo;
  // ?vista-blog-hoy=AAAA-MM-DD finge otra fecha para revisar vigencias.
  function opcionesDeUrl(busqueda) {
    const p = new URLSearchParams(busqueda || "");
    const hoy = p.get("vista-blog-hoy");
    const modo = p.get("vista-blog");
    return { ejemplos: modo === "ejemplos" || modo === "revisar", revisar: modo === "revisar", hoy: fechaValida(hoy) ? hoy : undefined };
  }

  // Devuelve { datos, error }; error dice en español qué falló (para ?vista-blog=revisar).
  async function traer(fetcher, tope = TOPE_CARGA_MS) {
    const ctl = typeof AbortController === "function" ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), tope) : 0;
    try {
      const r = await fetcher(ARCHIVO, ctl ? { cache: "no-cache", signal: ctl.signal } : { cache: "no-cache" });
      if (!r || !r.ok) return { datos: null, error: `No se pudo abrir ${ARCHIVO}${r && r.status ? ` (código ${r.status})` : ""}.` };
      const texto = await r.text();
      try {
        return { datos: JSON.parse(texto), error: "" };
      } catch (e) {
        return { datos: null, error: `${ARCHIVO} tiene un error de escritura (una coma de más o de menos, o comillas «» en lugar de "): ${e && e.message ? e.message : e}` };
      }
    } catch (_e) {
      return { datos: null, error: "No hubo respuesta a tiempo." };
    } finally {
      clearTimeout(t);
    }
  }

  async function cargar(fetcher, tope = TOPE_CARGA_MS) {
    return (await traer(fetcher, tope)).datos;
  }

  // ?vista-blog=revisar: un recuadro arriba con lo que no se muestra y por qué. Solo para ellas al editar.
  function revisionHtml(estado, error) {
    const filas = estado.descartadas.map((d) => `<li><strong>${esc(d.id || "(sin id)")}</strong>: ${esc(d.motivo)}</li>`).join("");
    const resumen = error
      ? `<p>${esc(error)}</p>`
      : estado.descartadas.length
        ? `<p>${estado.descartadas.length === 1 ? "1 entrada no se muestra" : `${estado.descartadas.length} entradas no se muestran`}:</p><ul>${filas}</ul>`
        : "<p>Todo bien: todas las entradas se pueden mostrar.</p>";
    return `<div class="blog-revision" role="status"><p class="blog-revision-titulo">Revisión de ${ARCHIVO}</p>${resumen}</div>`;
  }

  // Una foto que falta (la carpeta de fotos no se sube a GitHub) no deja un marco vacío.
  function ocultarFotosRotas(raizEl) {
    raizEl.querySelectorAll(".blog-foto img").forEach((img) => {
      const quitar = () => {
        const fig = img.closest(".blog-foto");
        if (fig) fig.hidden = true;
      };
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) quitar();
      else img.addEventListener("error", quitar, { once: true });
    });
  }

  async function montar(contenedor, ayudas = {}) {
    contenedor.innerHTML = vistaHtml(ayudas);
    const cuerpo = contenedor.querySelector("[data-blog-cuerpo]");
    const { datos, error } = await traer(ayudas.fetch || ((...a) => fetch(...a)));
    const opc = opcionesDeUrl(typeof location !== "undefined" ? location.search : "");
    const estado = preparar(datos || {}, { hoy: opc.hoy || hoyZamora(), ejemplos: opc.ejemplos });
    if (estado.descartadas.length && typeof console !== "undefined") {
      console.warn("blog.json: entradas que no se muestran", estado.descartadas);
    }
    if (!cuerpo) return estado;
    const revision = opc.revisar ? revisionHtml(estado, error) : "";
    if (!datos) {
      const redes = Array.isArray(ayudas.redes) ? ayudas.redes : [];
      cuerpo.innerHTML = `${revision}<div class="blog-vacio"><p class="blog-vacio-titulo">No pudimos cargar los avisos.</p>${redes.length ? `<p class="blog-sigue">Lo más nuevo está en ${redes.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.nombre)}</a>`).join(" · ")}</p>` : ""}</div>`;
    } else {
      cuerpo.innerHTML = revision + cuerpoHtml(ayudas.integrado ? {...estado,destacadas:[]} : estado, ayudas);
      enlazar(cuerpo, ayudas);
      ocultarFotosRotas(cuerpo);
    }
    cuerpo.setAttribute("aria-busy", "false");
    return estado;
  }

  return { hoyZamora, fechaValida, fechaLarga, vigencia, enlaceSeguro, redDeUrl, preparar, filtros, cuerpoHtml, vistaHtml, aplicarFiltro, opcionesDeUrl, cargar, traer, revisionHtml, montar, TIPOS, RUTA_IMAGEN };
});
