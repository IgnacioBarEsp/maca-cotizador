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

  const FEED_FALLBACK = [
    {
      id: "ig-dia-hombre",
      red: "instagram",
      tipo: "Carrusel",
      categoria: "ramos",
      fecha: "2026-11-19",
      titulo: "Ramo Día del Hombre y caja de regalo",
      texto: "Rosas rojas, crisantemos y eucalipto en papel azul rey acompañados de caja de regalo.",
      url: "https://www.instagram.com/p/Df8n7FHmehS/"
    },
    {
      id: "fb-hortensias-azules",
      red: "facebook",
      tipo: "Foto",
      categoria: "ramos",
      fecha: "2026-11-16",
      titulo: "Ramo de hortensias azules y rosas blancas",
      texto: "Combinación de hortensias azules, rosas blancas y claveles durazno en papel kraft y blanco.",
      url: "https://www.facebook.com/permalink.php?story_fbid=pfbid02oY2H7etpKVyJdQzksYQjjLjoWcNcKZGdu1Hms8Uh4mm9Nem16T8gQJPmLsGdfPS4l&id=61556287291037"
    },
    {
      id: "ig-ramo-carla",
      red: "instagram",
      tipo: "Carrusel",
      categoria: "ramos",
      fecha: "2026-11-07",
      titulo: "Versión especial del ramo Carla",
      texto: "Gerberas, rosas y claveles en papel salvia y crema con listón personalizado de cumpleaños.",
      url: "https://www.instagram.com/p/DfdOkveGVAp/"
    },
    {
      id: "fb-lilis-delirio",
      red: "facebook",
      tipo: "Foto",
      categoria: "ramos",
      fecha: "2026-11-06",
      titulo: "Lirios para mi delirio",
      texto: "Lirios blancos y rosados con claveles en papel rosa pastel y beige con listón dorado de Feliz cumpleaños.",
      url: "https://www.facebook.com/permalink.php?story_fbid=pfbid036EAqgJctK9ngJHuvnirrabEixim1V7yzes9hCgzK7eRzz84qrh2GU6T5RVA63wK4l&id=61556287291037"
    },
    {
      id: "ig-reel-equipo",
      red: "instagram",
      tipo: "Reel",
      categoria: "reels",
      fecha: "2026-11-02",
      titulo: "Detrás de cámaras con el equipo de MACA",
      texto: "Un momento de humor del equipo entre pedidos y jornadas en la florería.",
      url: "https://www.instagram.com/reel/DfQ6_WQudjs/"
    },
    {
      id: "ig-semana-lilis",
      red: "instagram",
      tipo: "Carrusel",
      categoria: "ramos",
      fecha: "2026-10-31",
      titulo: "Semana de lilis blancas y eucalipto",
      texto: "Lilis frescas con eucalipto en papel rosa rubor hechas bajo pedido.",
      url: "https://www.instagram.com/p/DfK-cY9GaJW/"
    },
    {
      id: "ig-reel-habitaciones",
      red: "instagram",
      tipo: "Reel",
      categoria: "reels",
      fecha: "2026-10-25",
      titulo: "Detrás de cámaras: decoración de habitaciones",
      texto: "Preparando una sorpresa especial con decoración de habitación para cumpleaños.",
      url: "https://www.instagram.com/reel/De73osjt35P/"
    },
    {
      id: "ig-ramo-tematico",
      red: "instagram",
      tipo: "Carrusel",
      categoria: "ramos",
      fecha: "2026-10-24",
      titulo: "Ramo temático en azul y negro",
      texto: "Diseño personalizado en flores azules y blancas con papel negro, azul marino y siluetas de dragón.",
      url: "https://www.instagram.com/p/De5s6nZDD2U/"
    },
    {
      id: "fb-ramo-graduacion",
      red: "facebook",
      tipo: "Foto",
      categoria: "ramos",
      fecha: "2026-10-20",
      titulo: "Ramo de graduación con rosas blancas",
      texto: "Rosas blancas, eucalipto y birrete de graduación en papel azul grisáceo con listón blanco hechos bajo pedido.",
      url: "https://www.facebook.com/permalink.php?story_fbid=pfbid0qrF5VC16ZAmaTzuAXKvkNYw7hW9DDg6jmtWEcRjd7mcGN8b3St5jJFUaNjNMwZYFl&id=61556287291037"
    }
  ];

  const REVIEWS_DATA = [
    {
      id: "r1",
      channel: "Instagram",
      img: "assets/resenas/r1.webp",
      fit: "contain",
      pos: "center center",
      bg: "#121417",
      tag: "Pedido personalizado",
      quote: "«Yo también amé!!!! Jejeje… A ustedes por captar mi idea jejeje y ayudarme a dar un pasito más con mi amors»",
      reply: "MACA: «Muchas gracias por la confianza!!»",
      context: "Ramo azul y blanco con girasol · Instagram"
    },
    {
      id: "r2",
      channel: "WhatsApp",
      img: "assets/resenas/r2.webp",
      fit: "contain",
      pos: "center center",
      bg: "#9D8F87",
      tag: "Regalo especial",
      quote: "«Te quiero felicitar, a mi marido le gustó mucho mucho, poco faltó pa que llorara»",
      reply: "MACA: «Qué gusto ser parte de sus momentos bonitos. Gracias por confiar en nuestros D'tallitos»",
      context: "Mensaje de cliente · WhatsApp"
    },
    {
      id: "r3",
      channel: "Instagram",
      img: "assets/resenas/r3.webp",
      fit: "cover",
      pos: "center 46%",
      bg: "#EFE5D8",
      tag: "Sorpresa a distancia",
      quote: "«De Qro hasta Michoacán»",
      reply: "Entregas sorpresa coordinadas a distancia hasta Zamora y Jacona.",
      context: "Entrega documentada · Clientes"
    },
    {
      id: "r4",
      channel: "Instagram",
      img: "assets/resenas/r4.webp",
      fit: "contain",
      pos: "center center",
      bg: "#FFFFFF",
      tag: "Ramo favorito",
      quote: "«Woow está hermosísimo!! Se lucieron neta!! También me encantó. Muchas gracias!!»",
      reply: "MACA: «Recuerdo de nuestro ramo favorito. Gracias por la confianza»",
      context: "Ramo redondo en tonos rosa"
    },
    {
      id: "r5",
      channel: "Instagram",
      img: "assets/resenas/r5.webp",
      fit: "contain",
      pos: "center center",
      bg: "#121417",
      tag: "Servicio y calidad",
      quote: "«Oye solo para agradecerles, los ramos están hermosos y la calidad y atención también jaja muchas gracias por su servicio y calidad, no cualquiera atiende como ustedes, las felicito y muchísimas gracias!»",
      reply: "Reseña destacada por trato cercano y calidad floral.",
      context: "Atención al cliente · Instagram"
    },
    {
      id: "r6",
      channel: "Instagram",
      img: "assets/resenas/r6.webp",
      fit: "contain",
      pos: "center center",
      bg: "#0E1116",
      tag: "Cliente frecuente",
      quote: "«Muchísimas gracias… Esta fue la primera compra de muchas»",
      reply: "MACA: «Recuerde que guardamos historial de sus compras para regalos o descuentos»",
      context: "Programa de clientes frecuentes"
    },
    {
      id: "r7",
      channel: "Instagram",
      img: "assets/resenas/r7.webp",
      fit: "contain",
      pos: "center center",
      bg: "#F7F5F2",
      tag: "Duración y frescura",
      quote: "«Ya se abrieron!! Muy lindas, después de una semana siguen hermosas»",
      reply: "MACA: «Estos mensajes nos causan mucha felicidad»",
      context: "Lilis rosadas tras 7 días · Instagram"
    },
    {
      id: "r8",
      channel: "Instagram",
      img: "assets/resenas/r8.webp",
      fit: "cover",
      pos: "center 36%",
      bg: "#EFE5D8",
      tag: "Recompra",
      quote: "«Muchas gracias, excelente trabajo. Y lo seguiré haciendo, espero poder volver a pedir uno pronto! Graciaaas!»",
      reply: "MACA: «Mil gracias por la confianza»",
      context: "Ramo rosa con gerberas y claveles"
    },
    {
      id: "r9",
      channel: "Instagram",
      img: "assets/resenas/r9.webp",
      fit: "cover",
      pos: "center 34%",
      bg: "#1A222B",
      tag: "Para novia",
      quote: "«Gracias a ustedes, le encantaron a mi novia»",
      reply: "MACA: «Muchísimas gracias por la confianza»",
      context: "Ramo abundante de rosas lila y rosa"
    },
    {
      id: "r10",
      channel: "Instagram",
      img: "assets/resenas/r10.webp",
      fit: "cover",
      pos: "center 32%",
      bg: "#EFE5D8",
      tag: "Acabado floral",
      quote: "«Wow, está divinoooo, muchísimas gracias!»",
      reply: "MACA: «Gracias por la confianza»",
      context: "Ramo durazno y rosa con tarjeta MACA"
    },
    {
      id: "r11",
      channel: "Instagram",
      img: "assets/resenas/r11.webp",
      fit: "contain",
      pos: "center center",
      bg: "#161B20",
      tag: "Graduación",
      quote: "«Siempre con la mejor florería»",
      reply: "Cliente feliz en ceremonia de graduación.",
      context: "Hortensias azules y chocolates · Instagram"
    },
    {
      id: "r12",
      channel: "Instagram",
      img: "assets/resenas/r12.webp",
      fit: "cover",
      pos: "center 34%",
      bg: "#EFE5D8",
      tag: "Ramo corazón",
      quote: "«Gracias, igual no lo había comentado, pero me gustó mucho su trabajo»",
      reply: "MACA: «Cliente feliz»",
      context: "Diseño corazón de gerberas rosas y blancas"
    },
    {
      id: "r14",
      channel: "Instagram",
      img: "assets/resenas/r14.webp",
      fit: "cover",
      pos: "center 38%",
      bg: "#EFE5D8",
      tag: "Listón personalizado",
      quote: "«Muchaaaaas graciaaaaas! Con ese ya tengo el sí»",
      reply: "Ramo rojo con listón impreso «Para la más hermosa».",
      context: "Momento especial · Instagram"
    },
    {
      id: "r15",
      channel: "Instagram",
      img: "assets/resenas/r15.webp",
      fit: "cover",
      pos: "center 40%",
      bg: "#EFE5D8",
      tag: "Mensaje real",
      quote: "«Para mi novia hermosa, en este día no serás espectadora, te amo»",
      reply: "MACA: «Hoy tuvimos varias bonitas novias que no fueron espectadoras»",
      context: "Ramo lila de gerberas y margaritas"
    },
    {
      id: "r16",
      channel: "Instagram",
      img: "assets/resenas/r16.webp",
      fit: "cover",
      pos: "center 34%",
      bg: "#EFE5D8",
      tag: "Recomendación",
      quote: "«Las seguiré recomendando mil veces»",
      reply: "MACA: «En verdad mil gracias por sus bonitas palabras»",
      context: "Docena de rosas blancas y eucalipto"
    }
  ];

  const REVIEWS_BY_ID = new Map(REVIEWS_DATA.map((r) => [r.id, r]));
  const REVIEWS_INDEX_BY_ID = new Map(REVIEWS_DATA.map((r, i) => [r.id, i]));

  const POLICY_CHAPTERS = [
    {
      id: "pol-envios",
      num: "01",
      title: "Políticas de Envíos",
      intro: "Cuidamos cada detalle desde el diseño hasta la entrega. Para garantizar un servicio organizado aplican las siguientes condiciones:",
      rows: [
        {
          topic: "Datos de entrega",
          items: [
            "Es responsabilidad del cliente proporcionar dirección completa y correcta, con referencias claras.",
            "Dirección incorrecta o incompleta puede retrasar el envío o requerir un nuevo cargo."
          ]
        },
        {
          topic: "Horarios y turnos",
          items: [
            "No se hacen entregas en horas exactas o específicas.",
            "Dos turnos de entrega (matutino y vespertino), variables según fecha y demanda.",
            "El turno se elige con anticipación (no el mismo día) y no está permitido cambiarlo una noche antes ni el día de la entrega por logística de producción.",
            "Los días lunes las entregas y/o envíos son a partir de las 12:30 del medio día."
          ]
        },
        {
          topic: "Espera y reenvío",
          items: [
            "Nuestro repartidor esperará máximo 10 minutos en el domicilio indicado; sin respuesta, el pedido regresa a tienda para resguardo.",
            "Si se solicita un segundo envío, deberá cubrirse nuevamente y pagarse antes de volver a salir de tienda."
          ]
        },
        {
          topic: "Responsabilidad",
          items: [
            "Entregado en la dirección indicada y confirmado con evidencia, MACA no se hace responsable por el manejo posterior del producto.",
            "Si el destinatario no se encuentra pero un tercero autorizado recibe el pedido, se considerará entrega completada."
          ]
        }
      ]
    },
    {
      id: "pol-recoleccion",
      num: "02",
      title: "Políticas de Recolección en Tienda",
      intro: "Si elegiste recolectar tu pedido en nuestra tienda física, toma en cuenta estas condiciones:",
      rows: [
        {
          topic: "Puntualidad y días",
          items: [
            "Tu pedido estará disponible en el horario acordado previamente; te pedimos puntualidad por trabajar con flores frescas.",
            "No contamos con entregas ni recolección los domingos o días festivos, salvo fechas especiales anunciadas con anticipación."
          ]
        },
        {
          topic: "Resguardo máximo",
          items: [
            "Guardamos tu pedido por máximo 1 hora después del horario acordado.",
            "Para reagendar, avísanos con al menos 3 horas de anticipación (sujeto a disponibilidad).",
            "Pasado el tiempo de resguardo no se garantiza la frescura de la flor ni reembolso."
          ]
        },
        {
          topic: "¿Quién puede recoger?",
          items: [
            "Puedes enviar a alguien más a recoger tu pedido, siempre que mencione el nombre completo y número del pedido."
          ]
        }
      ]
    },
    {
      id: "pol-cancelacion",
      num: "03",
      title: "Políticas de Cancelación",
      intro: "Entendemos que pueden surgir imprevistos. Si necesitas cancelar un pedido:",
      rows: [
        {
          topic: "Tiempo mínimo",
          items: [
            "Aceptamos cancelaciones con mínimo 48 horas de anticipación respecto a la fecha de entrega o recolección."
          ]
        },
        {
          topic: "Anticipos",
          items: [
            "Los anticipos no son reembolsables bajo ninguna circunstancia (incluye cambio de opinión, eventos reprogramados o motivos personales)."
          ]
        },
        {
          topic: "Pago completo",
          items: [
            "Con al menos 48 horas de anticipación puedes elegir: crédito del 80% para un futuro pedido (válido por 3 meses; no aplicable en San Valentín, Día de las Madres y/o Día de Flores Amarillas) o reembolso del 50% del total pagado.",
            "Con menos de 48 horas de anticipación no se reembolsa ningún monto, ya que el pedido entra en proceso desde antes."
          ]
        }
      ],
      closing: "Gracias por comprender que tu pedido representa tiempo, flores y recursos preparados con amor. Estas políticas nos ayudan a seguir floreciendo contigo."
    },
    {
      id: "pol-reembolsos",
      num: "04",
      title: "Políticas de Reclamaciones y Reembolsos",
      intro: "Si algo no salió como esperabas, estas reglas definen plazos, procedencia y soluciones:",
      rows: [
        {
          topic: "Plazos y titularidad",
          items: [
            "En envíos tienes hasta 15 minutos después de recibir tu pedido para reportar cualquier inconveniente.",
            "Solo el cliente puede reportar inconvenientes: cuando un d'tallito es enviado por sorpresa, la persona que recibe no podrá presentar reclamaciones.",
            "Al recoger en tienda cualquier reclamo debe hacerse al momento; al salir de nuestras instalaciones no nos hacemos responsables por daños."
          ]
        },
        {
          topic: "Reembolsos y solución",
          items: [
            "Únicamente procede cuando el error sea directamente atribuible a MACA (pedido no entregado por error operativo interno o error grave en los datos generado por la tienda; evaluación individual).",
            "No se realizan reembolsos de dinero en efectivo, transferencias, depósitos o pagos con tarjeta bajo ninguna circunstancia.",
            "Opciones de solución: reemplazo del arreglo floral o crédito para una futura compra (no aplicable en San Valentín, Día de las Madres o Día de Flores Amarillas)."
          ]
        },
        {
          topic: "No aplican",
          items: [
            "Dirección incorrecta o incompleta, destinatario no disponible, reclamación fuera de plazo (15 minutos en envíos o al momento en tienda), o arreglo modificado o desarmado por el cliente."
          ]
        },
        {
          topic: "No son errores",
          items: [
            "Variación en tamaño natural de la flor, cambios ligeros de tono o apertura, sustitución por flor similar ante falta de disponibilidad (se notifica al cliente) y variación en papel o envoltura dentro de la misma gama de color."
          ]
        }
      ],
      closing: "Al trabajar con flores naturales, cada d'tallito es artesanal y único."
    }
  ];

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

  function originNetworkIcon(channel) {
    if (String(channel).toLowerCase() === "whatsapp") {
      return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/></svg>';
  }

  const POLICY_FAQS = [
    {
      group: "Envíos a domicilio",
      questions: [
        {
          q: "¿En qué horario entregan y qué pasa los lunes?",
          a: "Entregamos en Zamora y zona centro de Jacona dentro de dos turnos (matutino 11:00 am – 2:00 pm y vespertino 2:00 pm – 5:00 pm), sin hora exacta. Los lunes las entregas comienzan a partir de las 12:30 del medio día; domingos y festivos cerramos, salvo fechas especiales anunciadas."
        },
        {
          q: "¿Y si no estoy en casa cuando llega el repartidor?",
          a: "Nuestro repartidor espera un máximo de 10 minutos en el domicilio. Si no hay respuesta, el pedido regresa a tienda para resguardo o puede recibirlo un tercero autorizado. Un segundo envío tiene costo adicional que se liquida antes de salir."
        },
        {
          q: "¿Qué datos de dirección necesitan?",
          a: "Es importante compartir la dirección completa y correcta con referencias claras. Una dirección incompleta o incorrecta puede retrasar el envío o requerir un nuevo cargo."
        },
        {
          q: "¿Cuánto cuesta el envío?",
          a: "El costo del envío depende de la zona. Compártenos la dirección para cotizarlo antes de apartar tu pedido."
        },
        {
          q: "¿Cómo se liquida, puedo cambiar de turno y en qué horario atienden en línea?",
          a: "Los pedidos con envío a domicilio se liquidan antes del envío (no contamos con pago contra entrega); si recoges en tienda liquidas el resto al momento. El turno se elige con anticipación y no se cambia el mismo día ni una noche antes. Nuestra atención en línea es de 10:30 am a 6:00 pm (mensajes posteriores se responden al día siguiente)."
        }
      ]
    },
    {
      group: "Recolección en tienda",
      questions: [
        {
          q: "¿Cuánto tiempo guardan mi ramo si me atraso?",
          a: "Guardamos tu pedido hasta 1 hora después de tu horario acordado. Si necesitas reagendar, avísanos con al menos 3 horas de anticipación (sujeto a disponibilidad). Después de la hora de resguardo no podemos garantizar la frescura de la flor ni reembolso."
        },
        {
          q: "¿Puede recoger mi pedido otra persona?",
          a: "Sí. Puedes enviar a alguien más a Amado Nervo Poniente 79 siempre que mencione el nombre completo y número de pedido."
        }
      ]
    },
    {
      group: "Cancelaciones",
      questions: [
        {
          q: "¿Puedo cancelar mi pedido?",
          a: "Aceptamos cancelaciones con mínimo 48 horas de anticipación. Los anticipos del 50% no son reembolsables. Si ya pagaste el total y cancelas con al menos 48 horas, eliges entre crédito del 80% válido por 3 meses (no aplica en San Valentín, Día de las Madres o Día de Flores Amarillas) o reembolso del 50% del total pagado. Con menos de 48 horas ya no hay reembolso porque la flor ya se preparó."
        }
      ]
    },
    {
      group: "Reclamaciones y cuidados",
      questions: [
        {
          q: "¿Qué pasa si llega dañado o hubo un error?",
          a: "En envíos tienes 15 minutos tras la entrega para reportarlo directamente como cliente (en entregas sorpresa la persona receptora no presenta reclamos); al recoger en tienda se revisa al momento. Si el error fue interno de MACA ofrecemos reemplazo del arreglo floral o crédito para futura compra."
        },
        {
          q: "¿Las flores pueden variar ligeramente?",
          a: "Al trabajar con flores frescas naturales puede haber ligeras variaciones en tamaño, tono o apertura, sustitución por flor similar avisándote antes o papel dentro de la misma gama de color."
        }
      ]
    }
  ];

  /* ---------------- SVGs ilustrados propios: Caja MACA y Mapa Zamora/Jacona ---------------- */
  function buildMacaGiftBoxBackSvg() {
    return `<svg viewBox="0 0 360 360" width="360" height="360" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="macaBoxInner" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EDF2E9"/>
          <stop offset="55%" stop-color="#EDF2E9"/>
          <stop offset="100%" stop-color="#F3D27A"/>
        </linearGradient>
      </defs>
      <ellipse cx="180" cy="326" rx="112" ry="14" fill="rgba(36, 58, 78, 0.34)"/>
      <polygon points="82,134 278,134 292,160 68,160" fill="#F5F1EA" stroke="#C9A227" stroke-width="1.2"/>
      <rect x="68" y="158" width="224" height="162" rx="6" fill="url(#macaBoxInner)"/>
      <line x1="82" y1="134" x2="82" y2="160" stroke="rgba(117, 91, 0, 0.25)" stroke-width="1"/>
      <line x1="278" y1="134" x2="278" y2="160" stroke="rgba(117, 91, 0, 0.25)" stroke-width="1"/>
    </svg>`;
  }

  function buildMacaGiftBoxFrontSvg() {
    return `<svg viewBox="0 0 360 360" width="360" height="360" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="macaBoxFrontGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFDF9"/>
          <stop offset="52%" stop-color="#F5F1EA"/>
          <stop offset="100%" stop-color="#EDF2E9"/>
        </linearGradient>
        <linearGradient id="macaFoilGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F3D27A"/>
          <stop offset="50%" stop-color="#C9A227"/>
          <stop offset="100%" stop-color="#755B00"/>
        </linearGradient>
      </defs>
      <rect x="68" y="158" width="224" height="162" rx="6" fill="url(#macaBoxFrontGrad)" stroke="#C9A227" stroke-width="1.4"/>
      <rect x="78" y="168" width="204" height="142" rx="4" fill="none" stroke="rgba(201, 162, 39, 0.48)" stroke-width="1.1"/>
      <rect x="68" y="158" width="224" height="10" fill="rgba(46, 74, 99, 0.1)"/>
      <g transform="translate(180 242)">
        <circle cx="0" cy="0" r="32" fill="#FFFDF9" stroke="url(#macaFoilGrad)" stroke-width="1.5"/>
        <circle cx="0" cy="0" r="27" fill="none" stroke="rgba(201, 162, 39, 0.45)" stroke-width="0.9"/>
        <text x="0" y="-2" text-anchor="middle" font-family="Georgia, serif" font-size="13" letter-spacing="2" fill="#755B00">MACA</text>
        <text x="0" y="12" text-anchor="middle" font-family="sans-serif" font-size="7" letter-spacing="0.9" fill="#2E4A63">D'TALLITOS</text>
      </g>
    </svg>`;
  }

  function buildMacaGiftBoxLidSvg() {
    return `<svg viewBox="0 0 360 360" width="360" height="360" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="macaLidTop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#FFFDF9"/>
          <stop offset="60%" stop-color="#F5F1EA"/>
          <stop offset="100%" stop-color="#EDF2E9"/>
        </linearGradient>
        <linearGradient id="macaLidRim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F5F1EA"/>
          <stop offset="100%" stop-color="#EDF2E9"/>
        </linearGradient>
      </defs>
      <rect x="60" y="166" width="240" height="9" rx="2" fill="rgba(36, 58, 78, 0.22)"/>
      <polygon points="72,116 288,116 300,136 60,136" fill="url(#macaLidTop)" stroke="#C9A227" stroke-width="1.3"/>
      <rect x="60" y="136" width="240" height="32" rx="4" fill="url(#macaLidRim)" stroke="#C9A227" stroke-width="1.4"/>
      <line x1="63" y1="162" x2="297" y2="162" stroke="#F3D27A" stroke-width="1.4"/>
    </svg>`;
  }

  function buildMacaGiftBoxRibbonSvg() {
    return `<svg viewBox="0 0 360 360" width="360" height="360" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="macaGoldBandV" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#755B00"/>
          <stop offset="28%" stop-color="#F3D27A"/>
          <stop offset="52%" stop-color="#F5F1EA"/>
          <stop offset="78%" stop-color="#C9A227"/>
          <stop offset="100%" stop-color="#755B00"/>
        </linearGradient>
        <linearGradient id="macaGoldBandH" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F5F1EA"/>
          <stop offset="45%" stop-color="#F3D27A"/>
          <stop offset="100%" stop-color="#C9A227"/>
        </linearGradient>
      </defs>
      <rect x="60" y="147" width="240" height="10" fill="url(#macaGoldBandH)" opacity="0.95"/>
      <polygon points="169,116 191,116 194,136 166,136" fill="url(#macaGoldBandV)"/>
      <rect x="166" y="136" width="28" height="184" fill="url(#macaGoldBandV)"/>
      <line x1="170" y1="136" x2="170" y2="320" stroke="rgba(255, 253, 249, 0.5)" stroke-width="1"/>
      <line x1="190" y1="136" x2="190" y2="320" stroke="rgba(117, 91, 0, 0.45)" stroke-width="1"/>
    </svg>`;
  }

  function buildMacaGiftBoxBowSvg() {
    return `<svg viewBox="0 0 360 360" width="360" height="360" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="macaBowWing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#F5F1EA"/>
          <stop offset="48%" stop-color="#F3D27A"/>
          <stop offset="100%" stop-color="#C9A227"/>
        </linearGradient>
        <linearGradient id="macaBowDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#C9A227"/>
          <stop offset="100%" stop-color="#755B00"/>
        </linearGradient>
      </defs>
      <!-- Colas satinadas -->
      <path d="M174 126 C158 142 138 156 124 168 L138 171 L143 180 C156 164 169 148 178 130 Z" fill="url(#macaBowDark)" stroke="#F3D27A" stroke-width="0.8"/>
      <path d="M186 126 C202 142 222 156 236 168 L222 171 L217 180 C204 164 191 148 182 130 Z" fill="url(#macaBowDark)" stroke="#F3D27A" stroke-width="0.8"/>
      <!-- Lazos traseros -->
      <path d="M178 119 C146 86 106 94 114 120 C120 138 156 130 178 124 Z" fill="url(#macaBowDark)"/>
      <path d="M182 119 C214 86 254 94 246 120 C240 138 204 130 182 124 Z" fill="url(#macaBowDark)"/>
      <!-- Lazos frontales luminosos -->
      <path d="M176 120 C146 74 116 86 124 112 C131 131 158 128 177 123 Z" fill="url(#macaBowWing)" stroke="#755B00" stroke-width="0.9"/>
      <path d="M184 120 C214 74 244 86 236 112 C229 131 202 128 183 123 Z" fill="url(#macaBowWing)" stroke="#755B00" stroke-width="0.9"/>
      <!-- Pliegues interiores -->
      <path d="M173 119 C155 103 139 106 142 116" fill="none" stroke="#755B00" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M187 119 C205 103 221 106 218 116" fill="none" stroke="#755B00" stroke-width="1.3" stroke-linecap="round"/>
      <!-- Nudo central -->
      <rect x="169" y="111" width="22" height="20" rx="8" fill="url(#macaBowWing)" stroke="#755B00" stroke-width="1.2"/>
      <ellipse cx="180" cy="117" rx="6" ry="3" fill="#FFFDF9" opacity="0.72"/>
    </svg>`;
  }

  function buildScene1WindPetalsHtml() {
    const far = [
      { lane: 0.16, depth: 0.55, phase: 0.06, kind: "petal", fill: "#F5F1EA" },
      { lane: 0.34, depth: 0.50, phase: 0.18, kind: "leaf", fill: "#EDF2E9" },
      { lane: 0.56, depth: 0.60, phase: 0.11, kind: "petal", fill: "#F3D27A" },
      { lane: 0.74, depth: 0.52, phase: 0.24, kind: "petal", fill: "#FFFDF9" },
      { lane: 0.86, depth: 0.58, phase: 0.03, kind: "leaf", fill: "#EDF2E9" }
    ];
    const mid = [
      { lane: 0.20, depth: 0.92, phase: 0.12, kind: "petal", fill: "#F3D27A" },
      { lane: 0.31, depth: 1.00, phase: 0.22, kind: "petal", fill: "#FFFDF9" },
      { lane: 0.44, depth: 0.95, phase: 0.04, kind: "leaf", fill: "#EDF2E9" },
      { lane: 0.54, depth: 1.04, phase: 0.16, kind: "petal", fill: "#F3D27A" },
      { lane: 0.64, depth: 0.90, phase: 0.28, kind: "petal", fill: "#F5F1EA" },
      { lane: 0.76, depth: 0.98, phase: 0.09, kind: "leaf", fill: "#EDF2E9" },
      { lane: 0.85, depth: 0.94, phase: 0.20, kind: "petal", fill: "#C9A227" }
    ];
    const near = [
      { lane: 0.24, depth: 1.38, phase: 0.14, kind: "petal", fill: "#F3D27A" },
      { lane: 0.48, depth: 1.45, phase: 0.02, kind: "petal", fill: "#FFFDF9" },
      { lane: 0.68, depth: 1.35, phase: 0.19, kind: "leaf", fill: "#EDF2E9" },
      { lane: 0.82, depth: 1.42, phase: 0.08, kind: "petal", fill: "#F3D27A" }
    ];
    return [...far, ...mid, ...near].map((p) => {
      const pathD = p.kind === "leaf"
        ? "M12 2C20 8 22 20 14 31C12 34 10 34 8 31C2 20 4 8 12 2Z"
        : "M12 1C19 7 23 16 20 25C18 32 14 33 12 33C10 33 6 32 4 25C1 16 5 7 12 1Z";
      return `<svg class="cp-wind-p" data-wind-lane="${p.lane}" data-wind-depth="${p.depth}" data-wind-phase="${p.phase}" viewBox="0 0 24 34" width="24" height="34" aria-hidden="true"><path d="${pathD}" fill="${p.fill}"/></svg>`;
    }).join("");
  }

  function buildBowSparkleSvg() {
    return `<svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true" focusable="false">
      <circle cx="60" cy="60" r="26" fill="rgba(243, 210, 122, 0.28)"/>
      <path d="M60 12 L64 53 L105 60 L64 67 L60 108 L56 67 L15 60 L56 53 Z" fill="#FFFDF9"/>
      <circle cx="60" cy="60" r="5" fill="#FFFDF9"/>
    </svg>`;
  }

  function buildLidPetalsHtml() {
    return [
      `<svg class="cp-lid-petal cp-lid-petal-1" viewBox="0 0 24 34" width="16" height="22" aria-hidden="true"><path d="M12 1C19 7 23 16 20 25C18 32 14 33 12 33C10 33 6 32 4 25C1 16 5 7 12 1Z" fill="#F3D27A"/></svg>`,
      `<svg class="cp-lid-petal cp-lid-petal-2" viewBox="0 0 24 34" width="14" height="20" aria-hidden="true"><path d="M12 1C19 7 23 16 20 25C18 32 14 33 12 33C10 33 6 32 4 25C1 16 5 7 12 1Z" fill="#FFFDF9"/></svg>`,
      `<svg class="cp-lid-petal cp-lid-petal-3" viewBox="0 0 24 34" width="15" height="21" aria-hidden="true"><path d="M12 2C20 8 22 20 14 31C12 34 10 34 8 31C2 20 4 8 12 2Z" fill="#F5F1EA"/></svg>`
    ].join("");
  }

  function buildStepsRibbonSvg() {
    return `<svg class="cp-steps-ribbon-svg" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path id="cp-steps-ribbon-path" class="cp-gold-stroke" pathLength="1000" d="M-20,64 C160,24 280,104 440,58 C600,14 740,102 900,56 C1015,24 1095,62 1148,58" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
      <g class="cp-ribbon-end-bow" transform="translate(1152 58)">
        <path d="M-2,-1 C-16,-14 -28,-6 -22,5 C-18,12 -7,7 -2,2 Z" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <path d="M2,-1 C16,-14 28,-6 22,5 C18,12 7,7 2,2 Z" fill="none" stroke="currentColor" stroke-width="1.8"/>
        <path d="M-1,2 L-12,20 M1,2 L12,20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="3.5" fill="currentColor"/>
      </g>
    </svg>`;
  }

  function buildStepLineArtSvg(stepNum) {
    if (stepNum === 1) {
      return `<svg class="cp-step-art-svg" viewBox="0 0 260 220" aria-hidden="true" focusable="false">
        <path class="cp-art-stroke" pathLength="1000" d="M44,58 C44,42 58,32 76,32 L192,32 C210,32 224,42 224,58 L224,132 C224,148 210,158 192,158 L108,158 L72,186 L78,158 L76,158 C58,158 44,148 44,132 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <circle class="cp-art-dot cp-art-dot-1" cx="104" cy="96" r="5" fill="currentColor"/>
        <circle class="cp-art-dot cp-art-dot-2" cx="134" cy="96" r="5" fill="currentColor"/>
        <circle class="cp-art-dot cp-art-dot-3" cx="164" cy="96" r="5" fill="currentColor"/>
      </svg>`;
    }
    if (stepNum === 2) {
      return `<svg class="cp-step-art-svg" viewBox="0 0 260 220" aria-hidden="true" focusable="false">
        <path class="cp-art-stroke" pathLength="1000" d="M52,54 L208,54 L208,162 L176,184 L52,184 Z M52,82 L208,82 M92,36 L92,60 M168,36 L168,60" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path class="cp-art-cal-flap" d="M176,184 L176,158 L208,162 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
        <path class="cp-art-ring-stroke" pathLength="1000" d="M84,126 C88,104 122,96 154,104 C178,110 184,138 164,152 C142,166 96,162 84,140 C79,130 82,118 92,112" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        <text x="130" y="138" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="currentColor">48 h</text>
      </svg>`;
    }
    if (stepNum === 3) {
      return `<svg class="cp-step-art-svg" viewBox="0 0 260 220" aria-hidden="true" focusable="false">
        <circle cx="130" cy="110" r="68" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.24" stroke-dasharray="5 5"/>
        <path class="cp-art-half-ribbon" pathLength="1000" d="M130,42 A68,68 0 0 1 130,178" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
        <text x="130" y="120" text-anchor="middle" font-family="Georgia, serif" font-size="34" fill="currentColor">50 %</text>
      </svg>`;
    }
    return `<svg class="cp-step-art-svg" viewBox="0 0 260 220" aria-hidden="true" focusable="false">
      <!-- Casa + Tienda en trazo minimalista -->
      <path class="cp-art-stroke" pathLength="1000" d="M24,154 L24,118 L48,100 L72,118 L72,154 Z M184,154 L184,114 L236,114 L236,154 Z M178,114 L242,114 L234,96 L186,96 Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <defs>
        <mask id="cp-delivery-trace">
          <path class="cp-art-stroke" pathLength="1000" d="M76,144 C108,82 146,82 180,142" fill="none" stroke="white" stroke-width="6"/>
        </mask>
      </defs>
      <path class="cp-art-route" d="M76,144 C108,82 146,82 180,142" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 5" stroke-linecap="round" mask="url(#cp-delivery-trace)"/>
      <g class="cp-art-travel-box" transform="translate(128 96)">
        <rect x="-14" y="-12" width="28" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>
        <line x1="0" y1="-12" x2="0" y2="10" stroke="currentColor" stroke-width="1.8"/>
        <path d="M0,-12 C-8,-20 -13,-14 -4,-12 M0,-12 C8,-20 13,-14 4,-12" fill="none" stroke="currentColor" stroke-width="1.6"/>
      </g>
    </svg>`;
  }

  function buildSignatureRouteSvg() {
    return `<svg class="cp-sig-map-svg" viewBox="63 38 522 290" role="img" aria-label="Trazo caligráfico desde la tienda MACA hacia Zamora y Jacona centro">
      <defs>
        <radialGradient id="cpSigAura" cx="50%" cy="52%" r="50%">
          <stop offset="0%" stop-color="rgba(243, 210, 122, 0.24)"/>
          <stop offset="60%" stop-color="rgba(243, 210, 122, 0.07)"/>
          <stop offset="100%" stop-color="rgba(36, 58, 78, 0)"/>
        </radialGradient>
      </defs>
      <g aria-hidden="true">
        <g class="cp-map-zone-group">
          <ellipse cx="332" cy="184" rx="260" ry="136" fill="url(#cpSigAura)"/>
        </g>

        <!-- Trazo continuo dorado tipo firma hecha a mano -->
        <path id="cp-sig-route-path" pathLength="1000"
          d="M156,192 C204,152 219,84 310,102 C384,118 467,155 510,104 C540,68 474,87 440,123 C400,166 356,214 401,240 Q432,258 470,256"
          fill="none" stroke="#F3D27A" stroke-width="2.6" stroke-linecap="round"/>

        <!-- Origen M (MACA tienda) -->
        <g transform="translate(156 192)">
          <g class="cp-map-pin-group">
            <circle cx="0" cy="0" r="20" fill="rgba(243, 210, 122, 0.2)"/>
            <circle cx="0" cy="0" r="13" fill="#F3D27A"/>
            <text x="0" y="5" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="700" fill="#243A4E">M</text>
          </g>
        </g>

        <g class="cp-sig-place-zamora">
          <circle cx="510" cy="104" r="4.5" fill="#F3D27A"/>
          <text x="506" y="67" text-anchor="middle" font-family="Georgia, serif" font-size="32" fill="#FFFDF9">Zamora</text>
        </g>

        <g class="cp-sig-place-jacona">
          <circle cx="470" cy="256" r="4.5" fill="#F3D27A"/>
          <text x="463" y="297" text-anchor="middle" font-family="Georgia, serif" font-size="29" fill="#FFFDF9">Jacona centro</text>
        </g>
      </g>
    </svg>`;
  }

  const CP_ROUTE_POINTS = (() => {
    const N = 128, SUB = 512;
    const xs = new Float64Array(SUB + 1), ys = new Float64Array(SUB + 1), arc = new Float64Array(SUB + 1);
    for (let i = 0; i <= SUB; i += 1) {
      const t = i / SUB, u = 1 - t, u2 = u * u, t2 = t * t;
      xs[i] = u2 * u * 76 + 3 * u2 * t * 108 + 3 * u * t2 * 146 + t2 * t * 180;
      ys[i] = u2 * u * 144 + 3 * u2 * t * 82 + 3 * u * t2 * 82 + t2 * t * 142;
      if (i > 0) arc[i] = arc[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
    }
    const total = arc[SUB];
    const pts = new Array(N + 1);
    let j = 0;
    for (let i = 0; i <= N; i += 1) {
      const target = (total * i) / N;
      while (j < SUB - 1 && arc[j + 1] < target) j += 1;
      const seg = arc[j + 1] - arc[j] || 1;
      const f = (target - arc[j]) / seg;
      pts[i] = { x: xs[j] + (xs[j + 1] - xs[j]) * f, y: ys[j] + (ys[j + 1] - ys[j]) * f };
    }
    return pts;
  })();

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

  function buildFullPolicyChaptersHtml() {
    return POLICY_CHAPTERS.map((ch) => {
      const rowsHtml = ch.rows.map((r) => `
        <div class="ledger-row">
          <h4>${r.topic}</h4>
          <ul>${r.items.map((it) => `<li>${it}</li>`).join("")}</ul>
        </div>
      `).join("");
      const closingHtml = ch.closing ? `<p class="ledger-closing">${ch.closing}</p>` : "";
      return `
        <section id="${ch.id}" class="full-policy-chapter">
          <h3>${ch.num} · ${ch.title}</h3>
          <p class="ledger-intro">${ch.intro}</p>
          ${rowsHtml}
          ${closingHtml}
        </section>
      `;
    }).join("");
  }

  /* ---------------- 1. #como-pedir: 4 escenas a pantalla completa ligadas al scroll ---------------- */
  function renderComoPedirView(container) {

    const faqGroupsHtml = POLICY_FAQS.map((grp, idx) => `
      <div class="policy-group" data-faq-col="${idx % 2}">
        <span class="policy-group-rule" aria-hidden="true"></span>
        <h3 class="policy-group-heading">${grp.group}</h3>
        <div class="policy-faq-list">
          ${grp.questions.map((item) => `
            <details class="policy-faq">
              <summary class="policy-faq-summary">
                <h4>${item.q}</h4>
                <svg class="ledger-chevron" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </summary>
              <p class="policy-faq-answer">${item.a}</p>
            </details>
          `).join("")}
        </div>
      </div>
    `).join("");

    container.setAttribute("data-cp-tone", "dark");
    container.innerHTML = `
      <div id="cp-story-track" class="cp-master-track">
        <div class="cp-master-sticky" tabindex="-1" aria-label="Guía de pedido">
          <section class="cp-layer cp-layer-s1" data-cp-layer="s1" aria-labelledby="cp-hero-title">
            <div id="cp-studio-light" class="cp-studio-light" aria-hidden="true"></div>
            <div class="cp-s1-wind" aria-hidden="true">
              <svg class="cp-wind-gusts" viewBox="0 0 1000 600" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-linecap="round">
                <path d="M16 362C134 305 228 319 319 283M48 380C152 342 198 344 241 332M669 236C764 175 865 214 976 139M757 242C822 221 876 224 930 197M652 414C736 403 819 360 900 359" vector-effect="non-scaling-stroke"/>
              </svg>
              ${buildScene1WindPetalsHtml()}
            </div>
            <div class="container cp-s1-grid">
              <div class="cp-s1-copy">
                <h1 id="cp-hero-title" class="chroma-display" tabindex="-1">Cómo pedir<br>tu d'tallito</h1>
                <!-- Primer cuadro, variante B · A (Ignacio, 8 dic; decisión 24): el lead dice el canal y el botón verde
                     flotante se aparta mientras se ven los enlaces (data-wa-fab-quiet); vuelve al bajar a los pasos.
                     «Ver los cuatro pasos ↓» baja suave y el ramo se envuelve en el camino. -->
                <p class="chroma-lead cp-s1-lead">Aparta tu fecha por WhatsApp.</p>
                <div class="chroma-actions cp-s1-actions" data-wa-fab-quiet>
                  <a class="cp-text-link toc-link" href="#pasos-reserva">Ver los cuatro pasos ${flecha("abajo")}</a>
                  <a class="cp-text-link toc-link" href="#politicas-oficiales">Ir a políticas ${flecha("abajo")}</a>
                </div>
                <p class="r3-seguimiento"><a class="cp-text-link" href="/seguimiento.html">Consultar estado de tu pedido</a></p>
              </div>

              <div class="cp-s1-stage" aria-hidden="true">
                <div class="cp-gift-cluster">
                  <div class="cp-gift-halo"></div>
                  <div class="cp-gift-layer cp-gift-back">${buildMacaGiftBoxBackSvg()}</div>
                  <div class="cp-gift-layer cp-gift-bouquet">
                    <img src="assets/ramos-norm/frida.webp" alt="" width="720" height="720" fetchpriority="high" decoding="async">
                  </div>
                  <div class="cp-gift-layer cp-gift-front">${buildMacaGiftBoxFrontSvg()}</div>
                  <div class="cp-gift-layer cp-gift-lid">${buildMacaGiftBoxLidSvg()}</div>
                  <div class="cp-gift-layer cp-gift-ribbon">${buildMacaGiftBoxRibbonSvg()}</div>
                  <div class="cp-gift-layer cp-gift-bow">${buildMacaGiftBoxBowSvg()}</div>
                  <div class="cp-bow-sparkle">${buildBowSparkleSvg()}</div>
                  <div class="cp-lid-petals">${buildLidPetalsHtml()}</div>
                </div>
              </div>
            </div>
          </section>

          <!-- CAPA S2: «El viaje del ramo» — 4 pasos abiertos sin tarjetas ni píldoras, con hilo dorado -->
          <section id="pasos-reserva" class="cp-layer cp-layer-s2" data-cp-layer="s2" aria-labelledby="guia-pasos-titulo">
            <div class="container cp-s2-shell">
              <div class="cp-s2-top">
                <h2 id="guia-pasos-titulo" class="cp-eyebrow-h2" tabindex="-1">El viaje del ramo</h2>
                <span id="steps-progress-label" class="cp-step-counter" aria-live="polite">Paso 1 de 4</span>
              </div>

              <div class="cp-steps-ribbon-wrap" aria-hidden="true">${buildStepsRibbonSvg()}</div>

              <div class="cp-step-viewport">
                <article class="cp-step-slide is-current" data-step-idx="1">
                  <div class="cp-step-num-wrap" aria-hidden="true">
                    <span class="cp-step-num-outline">01</span>
                    <span class="cp-step-num-fill">01</span>
                  </div>
                  <div class="cp-step-statement">
                    <h3><span class="cp-mask-line"><span class="cp-mask-inner">Cuéntanos tu idea</span></span></h3>
                    <p class="cp-step-lead">Escríbenos por WhatsApp o por DM.</p>
                    <p class="cp-step-sub"><a class="cp-text-link" data-whatsapp-cta href="${waUrl("Hola, me gustaría recibir asesoría sin costo extra para armar un d'tallito")}" target="_blank" rel="noopener noreferrer">Asesoría sin costo →</a></p>
                  </div>
                  <div class="cp-step-art">${buildStepLineArtSvg(1)}</div>
                </article>

                <article class="cp-step-slide" data-step-idx="2">
                  <div class="cp-step-num-wrap" aria-hidden="true">
                    <span class="cp-step-num-outline">02</span>
                    <span class="cp-step-num-fill">02</span>
                  </div>
                  <div class="cp-step-statement">
                    <h3><span class="cp-mask-line"><span class="cp-mask-inner">48 horas antes</span></span></h3>
                    <p class="cp-step-lead">Pide tus flores con dos días de anticipación.</p>
                  </div>
                  <div class="cp-step-art">${buildStepLineArtSvg(2)}</div>
                </article>

                <article class="cp-step-slide" data-step-idx="3">
                  <div class="cp-step-num-wrap" aria-hidden="true">
                    <span class="cp-step-num-outline">03</span>
                    <span class="cp-step-num-fill">03</span>
                  </div>
                  <div class="cp-step-statement">
                    <h3><span class="cp-mask-line"><span class="cp-mask-inner">50 % de anticipo</span></span></h3>
                    <p class="cp-step-lead">Aparta tu fecha con la mitad del total.</p>
                  </div>
                  <div class="cp-step-art">${buildStepLineArtSvg(3)}</div>
                </article>

                <article class="cp-step-slide" data-step-idx="4">
                  <div class="cp-step-num-wrap" aria-hidden="true">
                    <span class="cp-step-num-outline">04</span>
                    <span class="cp-step-num-fill">04</span>
                  </div>
                  <div class="cp-step-statement">
                    <h3><span class="cp-mask-line"><span class="cp-mask-inner">Domicilio o tienda</span></span></h3>
                    <p class="cp-step-lead">Recibe en tu turno o recoge en tienda.</p>
                  </div>
                  <div class="cp-step-art">${buildStepLineArtSvg(4)}</div>
                </article>
              </div>

              <nav class="cp-step-index" aria-label="Índice de los 4 pasos">
                <button type="button" class="cp-index-btn is-active" data-jump-step="1">
                  <span class="cp-idx-num">01</span>
                  <span class="cp-idx-txt">Idea</span>
                </button>
                <button type="button" class="cp-index-btn" data-jump-step="2">
                  <span class="cp-idx-num">02</span>
                  <span class="cp-idx-txt">48 horas</span>
                </button>
                <button type="button" class="cp-index-btn" data-jump-step="3">
                  <span class="cp-idx-num">03</span>
                  <span class="cp-idx-txt">50%</span>
                </button>
                <button type="button" class="cp-index-btn" data-jump-step="4">
                  <span class="cp-idx-num">04</span>
                  <span class="cp-idx-txt">Entrega</span>
                </button>
              </nav>
            </div>
          </section>

          <!-- CAPA S3: «Dónde y cuándo» — 4 momentos revelados con el scroll (marino -> crema) -->
          <section id="horarios-envios" class="cp-layer cp-layer-s3" data-cp-layer="s3" aria-labelledby="horarios-titulo">
            <div class="container cp-s3-shell">
              <h2 id="horarios-titulo" class="cp-eyebrow-h2">Dónde y cuándo</h2>

              <div class="cp-s3-viewport">
                <!-- Momento 1: Firma caligráfica de cobertura -->
                <div class="cp-s3-moment cp-s3-m1">
                  <div class="cp-s3-m1-grid">
                    <div class="cp-s3-m1-copy">
                      <h3 class="cp-s3-display" tabindex="-1">Llegamos a tu puerta</h3>
                      <a class="btn-primary r3-entrega-mapa" href="${LINKS.maps}" target="_blank" rel="noopener noreferrer">Cómo llegar</a>
                    </div>
                    <div class="cp-s3-m1-art">${buildSignatureRouteSvg()}</div>
                  </div>
                </div>

                <!-- Momento 2: Odómetro de dos turnos -->
                <div class="cp-s3-moment cp-s3-m2">
                  <h3 class="cp-s3-kicker-serif" tabindex="-1">Dos turnos</h3>
                  <div class="cp-odometer-window" role="group" aria-label="Turnos de 11 a 2 y de 2 a 5">
                    <div class="cp-odometer-track">
                      <div class="cp-odometer-item">
                        <span class="cp-odometer-digits">11 – 2</span>
                        <span class="cp-odometer-label">mañana</span>
                      </div>
                      <div class="cp-odometer-item">
                        <span class="cp-odometer-digits">2 – 5</span>
                        <span class="cp-odometer-label">tarde</span>
                      </div>
                    </div>
                  </div>
                  <p class="cp-s3-mini">Lunes desde 12:30</p>
                </div>

                <!-- Momento 3: Tres palabras grandes con máscara -->
                <div id="pagos-liquidacion" class="cp-s3-moment cp-s3-m3">
                  <h3 class="cp-s3-kicker-serif" tabindex="-1">Paga como prefieras</h3>
                  <div class="cp-pay-words">
                    <p class="cp-pay-word cp-pay-word-1"><span class="cp-mask-inner">Efectivo.</span></p>
                    <p class="cp-pay-word cp-pay-word-2"><span class="cp-mask-inner">Transferencia.</span></p>
                    <p class="cp-pay-word cp-pay-word-3"><span class="cp-mask-inner">Tarjeta.</span></p>
                  </div>
                  <p class="cp-s3-gold-line">Apartas con el 50 %, liquidas antes del envío</p>
                </div>

                <!-- Momento 4: Cierre limpio en crema -->
                <div class="cp-s3-moment cp-s3-m4">
                  <div class="cp-store-layout">
                    <div class="cp-store-copy">
                      <h3 class="cp-s3-display cp-s3-address" tabindex="-1">Amado Nervo Poniente 79<span>Col. Centro, Zamora</span></h3>
                      <p class="cp-s3-mini">10:30 am a 7:00 pm</p>
                      <div class="chroma-actions cp-s3-actions">
                        <a class="btn-primary" href="${LINKS.maps}" target="_blank" rel="noopener noreferrer">Cómo llegar</a>
                        <a class="cp-text-link" data-whatsapp-cta href="${waUrl("Hola, quiero revisar costo de envío y disponibilidad de turno")}" target="_blank" rel="noopener noreferrer">Cotizar mi envío</a>
                      </div>
                    </div>
                    <figure class="cp-store-photo">
                      <img src="assets/fotos/maca-ig/web/taller-a-3.webp" alt="Logotipo dorado de MACA en la pared azul de su tienda en Zamora" width="1204" height="1600" loading="lazy" decoding="async">
                    </figure>
                  </div>
                </div>
              </div>
            </div>
          </section>

        </div>
      </div>

      <!-- Salida continua en marfil: Preguntas frecuentes + Política completa sin corte -->
      <section id="politicas-preguntas" class="cp-policies-faq-wrap" aria-labelledby="cp-faq-title">
        <div class="container">
          <h2 id="cp-faq-title" class="act-heading" tabindex="-1"><span class="cp-stage-only">Preguntas frecuentes</span><span class="cp-lite-only">Políticas y preguntas</span></h2>
          <div class="policy-groups-grid">${faqGroupsHtml}</div>

          <details id="politica-completa" class="full-policy-drawer">
            <summary class="full-policy-summary">
              <span>Ver la política completa (4 apartados)</span>
              <svg class="ledger-chevron" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <polyline points="6 9 12 15 18 9"/>
              </svg>
            </summary>
            <div class="full-policy-body"></div>
          </details>

          <p class="policy-updated-note">Última actualización de políticas: noviembre de 2026.</p>
          <aside class="r3-seguimiento-final" aria-labelledby="r3-seguimiento-titulo">
            <h3 id="r3-seguimiento-titulo">¿Ya apartaste tu d'tallito?</h3>
            <a class="cp-text-link" href="/seguimiento.html">Consultar estado de tu pedido ${flecha("derecha")}</a>
          </aside>
        </div>
      </section>

      <section class="chapter-next" aria-label="Siguiente apartado">
        <div class="container chapter-next-grid">
          <button type="button" class="chapter-next-link" data-switch-view="resenas">
            <span>
              <span class="chapter-next-kicker">15 capturas reales</span>
              <span class="chapter-next-title">Reseñas de clientes</span>
            </span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
          <button type="button" class="chapter-next-link" data-switch-view="home">
            <span>
              <span class="chapter-next-kicker">Vista principal</span>
              <span class="chapter-next-title">Volver a los ramos</span>
            </span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
        </div>
      </section>
    `;
    cacheComoPedirRefs(container);
    syncCpMode();
    const fullPolicyDetails = container.querySelector("#politica-completa");
    if (fullPolicyDetails) {
      const hydratePolicy = () => {
        const body = fullPolicyDetails.querySelector(".full-policy-body");
        if (body && !body.childElementCount) body.innerHTML = buildFullPolicyChaptersHtml();
      };
      fullPolicyDetails.addEventListener("toggle", hydratePolicy, { once: true });
      fullPolicyDetails.addEventListener("pointerenter", hydratePolicy, { once: true });
    }
  }

  /* ---------------- 2. #resenas: Destacada + Marquesina + Mazo deslizable ---------------- */
  const DECK_REVIEW_IDS = ["r1", "r2", "r4", "r7", "r14", "r16"];

  function buildAllReviewThumbsHtml() {
    return REVIEWS_DATA.map((rev) => `
      <button
        type="button"
        class="all-proof-thumb"
        data-open-proof="${rev.id}"
        aria-label="Abrir captura ${rev.tag} (${rev.channel})"
      >
        <img src="${rev.img}" alt="${rev.tag}" loading="lazy" decoding="async">
        <span class="origin-inline">${originNetworkIcon(rev.channel)}<span>${rev.tag}</span></span>
      </button>
    `).join("");
  }

  // Navegación del apartado: la misma con las capturas del paquete y con las reseñas publicadas (m5 de #565).
  function resenasNavHtml() {
    return `
      <section class="chapter-next" aria-label="Siguiente apartado">
        <div class="container chapter-next-grid">
          <button type="button" class="chapter-next-link" data-switch-view="redes">
            <span>
              <span class="chapter-next-kicker is-handle">@maca_dtallitos</span>
              <span class="chapter-next-title">Ver día a día en Redes</span>
            </span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
          <button type="button" class="chapter-next-link" data-switch-view="home">
            <span>
              <span class="chapter-next-kicker">${totalRamosHtml()} diseños</span>
              <span class="chapter-next-title">Volver a los ramos</span>
            </span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
        </div>
      </section>
    `;
  }

  function tarjetaResenaPublicada(api, resena) {
    if (api && typeof api.crearResena === "function") return api.crearResena(document, resena);
    const figura = document.createElement("figure");
    figura.className = "pagina-resena" + (resena.destacada ? " is-destacada" : "");
    if (resena.background && figura.style) figura.style.backgroundColor = resena.background;
    const img = document.createElement("img");
    img.setAttribute("src", rutaImagenPagina(resena.foto));
    img.setAttribute("alt", resena.alt || "");
    img.setAttribute("loading", "lazy");
    figura.appendChild(img);
    const redes = { whatsapp: "WhatsApp", instagram: "Instagram", facebook: "Facebook" };
    if (resena.source && redes[resena.source]) {
      const red = document.createElement("small");
      red.className = "pagina-resena-red";
      red.textContent = redes[resena.source];
      figura.appendChild(red);
    }
    if (resena.quote) {
      const cita = document.createElement("blockquote");
      cita.className = "pagina-resena-cita";
      cita.textContent = resena.quote;
      figura.appendChild(cita);
    }
    if (resena.tag) {
      const motivo = document.createElement("span");
      motivo.className = "pagina-resena-motivo";
      motivo.textContent = resena.tag;
      figura.appendChild(motivo);
    }
    return figura;
  }

  // Reseñas publicadas (m5 de #565): cambia solo las tarjetas. Las capturas del paquete ([data-resenas-paquete]) ceden
  // su lugar a la cuadrícula publicada una sola vez; la navegación del apartado (.chapter-next) nunca se borra.
  function renderResenasPublicadas(container, resenas) {
    let grid = container.querySelector(".pagina-resenas-grid");
    if (!grid) {
      for (const paquete of container.querySelectorAll("[data-resenas-paquete]")) paquete.remove();
      const section = document.createElement("section");
      section.className = "reviews-masthead";
      section.setAttribute("aria-labelledby", "res-titulo");
      const wrap = document.createElement("div");
      wrap.className = "container";
      const kicker = document.createElement("span");
      kicker.className = "chroma-kicker";
      textoPagina(kicker, "Clientes reales · Zamora y Jacona");
      const title = document.createElement("h1");
      title.id = "res-titulo";
      title.className = "monograph-title chroma-display";
      textoPagina(title, "Clientes felices");
      const lead = document.createElement("p");
      lead.className = "monograph-lead";
      textoPagina(lead, "Mensajes auténticos de quienes ya enviaron un d'tallito.");
      grid = document.createElement("div");
      grid.className = "pagina-resenas-grid";
      wrap.append(kicker, title, lead, grid);
      section.appendChild(wrap);
      const nav = container.querySelector(".chapter-next");
      if (nav) container.insertBefore(section, nav);
      else container.appendChild(section);
    }
    const api = apiPaginaDatos();
    grid.replaceChildren(...resenas.map((resena) => tarjetaResenaPublicada(api, resena)));
  }

  function renderResenasView(container) {
    if (paginaPublicada && Array.isArray(paginaPublicada.resenas)
      && (paginaPublicada.resenas.length > 0 || grupoPublicadoPagina("resenas"))) {
      container.innerHTML = resenasNavHtml();
      renderResenasPublicadas(container, paginaPublicada.resenas);
      return;
    }
    const line1 = [
      "«No cualquiera atiende como ustedes»",
      "«Después de una semana siguen hermosas»",
      "«De Qro hasta Michoacán»",
      "«Con ese ya tengo el sí»"
    ];
    const line2 = [
      "15 capturas reales",
      "Siempre con la mejor florería",
      "Las seguiré recomendando mil veces",
      "Historial de compras para descuentos"
    ];
    const html1 = [...line1, ...line1].map((t) => `<span class="marquee-item">${t}<span class="marquee-sep" aria-hidden="true">✦</span></span>`).join("");
    const html2 = [...line2, ...line2].map((t) => `<span class="marquee-item is-gold">${t}<span class="marquee-sep" aria-hidden="true">·</span></span>`).join("");

    const featured = REVIEWS_DATA[4]; // r5
    const deckReviews = DECK_REVIEW_IDS
      .map((id) => REVIEWS_BY_ID.get(id))
      .filter(Boolean);

    const deckHtml = deckReviews.map((rev) => `
      <article class="deck-polaroid">
        <button
          type="button"
          class="review-proof-btn"
          data-open-proof="${rev.id}"
          aria-label="Ampliar captura de ${rev.tag} (${rev.channel})"
        >
          <span class="review-proof-window" style="background-color: ${rev.bg}">
            <img
              src="${rev.img}"
              alt="Reseña real: ${rev.tag}"
              class="is-${rev.fit}"
              style="object-position: ${rev.pos}"
              loading="lazy"
              decoding="async"
            >
          </span>
        </button>
        <div class="deck-meta-row">
          <span class="origin-inline">${originNetworkIcon(rev.channel)}<span>${rev.channel}</span></span>
          <span class="review-context">${rev.tag}</span>
        </div>
        <blockquote class="review-quote">${rev.quote}</blockquote>
      </article>
    `).join("");

    container.innerHTML = `
      <section class="reviews-masthead" aria-labelledby="res-titulo" data-resenas-paquete>
        <div class="container">
          <span class="chroma-kicker">Clientes reales · Zamora y Jacona</span>
          <h1 id="res-titulo" class="monograph-title chroma-display">
            <span class="reveal-mask"><span class="reveal-mask-inner">Clientes felices</span></span>
          </h1>
          <p class="monograph-lead">Mensajes auténticos de quienes ya enviaron un d'tallito.</p>

          <div class="spotlight-split">
            <div class="spotlight-polaroid-trigger">
              <button type="button" class="review-proof-btn" data-open-proof="${featured.id}" aria-label="Abrir captura destacada (${featured.channel})">
                <span class="review-proof-window" style="background-color: ${featured.bg}">
                  <img src="${featured.img}" alt="Captura destacada de servicio y calidad" class="is-${featured.fit}" fetchpriority="high" decoding="async">
                </span>
              </button>
            </div>
            <div class="spotlight-copy">
              <span class="origin-inline">${originNetworkIcon(featured.channel)}<span>${featured.channel} · Reseña destacada</span></span>
              <blockquote>${featured.quote}</blockquote>
              <p class="spotlight-meta">${featured.context}</p>
            </div>
          </div>
        </div>

        <div class="dual-marquee">
          <div class="marquee-lanes" aria-hidden="true">
            <div class="marquee-lane is-forward">${html1}</div>
            <div class="marquee-lane is-reverse">${html2}</div>
          </div>
          <!-- WCAG 2.2.2 (#259): la franja se pausa con toque, ratón o teclado. -->
          <button type="button" id="marquee-toggle" class="marquee-toggle" aria-label="Pausar las frases">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
              <g class="marquee-toggle-pausa"><line x1="9" y1="6" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="18"/></g>
              <path class="marquee-toggle-seguir" d="M9 6l9 6-9 6z"/>
            </svg>
          </button>
        </div>
      </section>

      <section class="section" aria-labelledby="resenas-mazo-titulo" data-resenas-paquete>
        <div class="container">
          <div class="deck-header">
            <div>
              <h2 id="resenas-mazo-titulo" class="deck-heading">Mazo de polaroids</h2>
              <p class="deck-sub">6 seleccionadas</p>
            </div>
            <div class="deck-nav" role="group" aria-label="Mover mazo de reseñas">
              <button type="button" id="deck-prev" class="viewer-ctrl-btn" aria-label="Reseña anterior">${flecha("izquierda", true)}</button>
              <button type="button" id="deck-next" class="viewer-ctrl-btn" aria-label="Siguiente reseña">${flecha("derecha", true)}</button>
            </div>
          </div>

          <div class="elastic-viewport">
            <div id="polaroid-deck" class="polaroid-deck" tabindex="0" aria-label="Carrusel horizontal de reseñas">${deckHtml}</div>
          </div>

          <div class="reviews-all-footer">
            <button type="button" id="toggle-all-reviews" class="btn-secondary" aria-expanded="false" aria-controls="reviews-all-gallery">
              Ver las 15 capturas reales
            </button>
            <p class="reviews-privacy-note">Capturas recortadas para cuidar la privacidad.</p>
          </div>

          <div id="reviews-all-gallery" class="reviews-all-gallery" hidden></div>
        </div>
      </section>
      ${resenasNavHtml()}
    `;
  }

  /* ---------------- 4. #nosotras: dos retratos anotados y el Día de las Madres ---------------- */
  const MACA_FOUNDERS = [
    {
      id: "daniela",
      name: "Daniela",
      native: [1035, 1035],
      oneX: [518, 518],
      crop: "M.05 0H.40C.46 0 .46 .17 .51 .19C.57 .23 .91 .18 1 .21V1H0V.07Q0 0 .05 0Z",
      alt: "Daniela sonríe con un ramo de girasoles entre los brazos",
      quote: "Detrás de cada ramo hay un pedacito de mis sueños.",
      notes: [
        ["Formación", "Ingeniera industrial"],
        ["En MACA", "Dirige administración, finanzas y gestión de marca"],
        ["Flor favorita", "Lisianthus"],
        ["Su sueño", "Una marca con intención que conecte y crezca"],
        ["Un lugar feliz", "Bosques y cabañas"]
      ]
    },
    {
      id: "stephanie",
      name: "Stephanie",
      native: [1204, 1170],
      oneX: [602, 585],
      crop: "M.05 0H.26C.31 0 .32 .08 .35 .14C.39 .22 .46 .225 .57 .225H1V1H0V.07Q0 0 .05 0Z",
      alt: "Stephanie mira un ramo de girasoles y rosas en sus brazos",
      // K-27 A (tanda 2, Ignacio): una frase suya, corta, como la de Daniela.
      quote: "Soy alguien llena de metas, sueños y ambiciones.",
      notes: [
        ["Formación", "Ingeniera industrial"],
        ["En MACA", "Dirige operaciones de producto y producción"],
        ["Color favorito", "Verde"],
        ["Su pasión", "Hacer negocios y cumplir sus metas con MACA"],
        ["Para desconectar", "Naturaleza y pueblitos"]
      ]
    }
  ];

  /* L-04 (Ignacio, 13 dic): flechas a mano, como crayón sobre papel, del color de la luz activa.
     Sin librería: cada flecha son dos pasadas del mismo trazo (la segunda movida un poco, como al repasar), un grano de
     papel con feTurbulence (filtro #founder-crayon) y una máscara que la dibuja de la cola a la punta. La máscara la
     mueve paintFounderInk con el mismo valor de tinta que suena en updateFounderPencilSound. */
  const FOUNDER_ARROW_SHAPES = {
    side: { box: "0 0 100 32", tail: "M2 25C35 28 56 4 95 12", head: "M84 4L95 12L83 18" },
    wide: { box: "0 0 100 94", tail: "M3 10C41 12 61 48 95 87", head: "M81 84L95 87L92 72" },
    compact: { box: "0 0 100 94", tail: "M8 84C24 78 42 54 49 18", head: "M34 30L49 18L55 35" }
  };
  // La cola se dibuja en el 72 % de la tinta y la punta en el resto, como una mano que levanta el crayón.
  const FOUNDER_TAIL_SHARE = 0.72;

  function founderArrowSeed(text) {
    let hash = 2166136261;
    for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    let state = hash >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), state | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Segunda pasada: los mismos puntos movidos hasta ±amount unidades, siempre igual para la misma flecha.
  function founderArrowRepass(d, rand, amount) {
    return d.replace(/-?\d+(?:\.\d+)?/g, (n) => (Number(n) + (rand() * 2 - 1) * amount).toFixed(1));
  }

  function founderArrowSvg(shapes, key, extraClass = "") {
    const box = FOUNDER_ARROW_SHAPES[shapes[0]].box;
    const groups = shapes.map((shape) => {
      const { tail, head } = FOUNDER_ARROW_SHAPES[shape];
      const rand = founderArrowSeed(`${key}-${shape}`);
      const mask = `founder-ink-${key}-${shape}`;
      const variant = shapes.length > 1 ? ` founder-arrow-${shape}` : "";
      return `
          <mask id="${mask}" maskUnits="userSpaceOnUse" x="-12" y="-12" width="124" height="118">
            <g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">
              <path data-ink="tail" d="${tail}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="0"/>
              <path data-ink="head" d="${head}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="0"/>
            </g>
          </mask>
          <g class="founder-ink${variant}" mask="url(#${mask})" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
            <path class="founder-ink-pass" d="${tail}${head}" vector-effect="non-scaling-stroke"/>
            <path class="founder-ink-repass" d="${founderArrowRepass(tail, rand, 1.4)}${founderArrowRepass(head, rand, 1)}" vector-effect="non-scaling-stroke"/>
          </g>`;
    }).join("");
    return `<svg class="founder-arrow${extraClass ? ` ${extraClass}` : ""}" viewBox="${box}" fill="none" aria-hidden="true" focusable="false">${groups}
        </svg>`;
  }

  // Tinta 0–1 de una nota: cola primero, punta después. Con 0 la raya queda fuera del patrón (sin punto de la tapa).
  function paintFounderInk(note, ink) {
    const tail = Math.min(1, ink / FOUNDER_TAIL_SHARE);
    const head = clamp01((ink - FOUNDER_TAIL_SHARE) / (1 - FOUNDER_TAIL_SHARE));
    let paths = founderInkPaths.get(note);
    if (!paths) {
      paths = Array.from(note.querySelectorAll("[data-ink]"));
      founderInkPaths.set(note, paths);
    }
    for (const path of paths) {
      const share = path.dataset.ink === "tail" ? tail : head;
      const offset = share <= 0 ? "1.01" : (1 - share).toFixed(4);
      if (path.getAttribute("stroke-dashoffset") !== offset) path.setAttribute("stroke-dashoffset", offset);
    }
  }

  const founderInkPaths = new WeakMap();

  function buildFounderProfile({ id, name, native, oneX, crop, alt, quote, notes }) {
    const photo = `assets/fotos/maca-ig/web/${id}-retrato`;
    const retratoSlot = id === "daniela" ? "retrato-1" : "retrato-2";
    const retratoSrc = ranuraSrc(retratoSlot, `${photo}-1x.webp`);
    const retratoSrcset = ranuraSrcsetAttr(retratoSlot, `${photo}-1x.webp 1x, ${photo}-2x.webp 2x`);
    // L-04 (13 dic): la nota 3 lleva la flecha larga (escritorio), la corta (640–679 px) y, aparte, la de lado del
    // teléfono, que antes se encogía a 19 px dentro del cuadro de 94 de alto.
    const noteHtml = notes.map(([label, copy], idx) => `
      <div class="founder-note">
        <dt>${label}</dt>
        <dd>${copy}</dd>
        ${idx === 2
          ? `${founderArrowSvg(["wide", "compact"], `${id}-${idx}`, "founder-arrow--varias")}${founderArrowSvg(["side"], `${id}-${idx}-tel`, "founder-arrow--tel")}`
          : founderArrowSvg(["side"], `${id}-${idx}`)}
      </div>
    `).join("");

    return `
      <article class="founder-card founder-card--${id}" data-founder-panel aria-labelledby="founder-${id}">
        <header class="founder-name">
          <h2 id="founder-${id}" tabindex="-1">${name}</h2>
          <p>Cofundadora de MACA</p>
        </header>
        <svg class="founder-crop-definition" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <clipPath id="founder-crop-${id}" clipPathUnits="objectBoundingBox">
              <path d="${crop}"/>
            </clipPath>
          </defs>
        </svg>
        <figure class="founder-portrait">
          <div class="founder-photo-crop" style="--portrait-ratio:${native[0]} / ${native[1]}">
            <img data-ranura117="${retratoSlot}" data-founder-src="${retratoSrc}"${retratoSrcset}${ranuraRespaldoAttr(retratoSlot, `${photo}-1x.webp`)} width="${oneX[0]}" height="${oneX[1]}" data-native-width="${native[0]}" loading="lazy" ${id === "daniela" ? 'fetchpriority="high" ' : ""}decoding="async" alt="${alt}">
          </div>
          ${quote ? `<figcaption class="founder-portrait-quote">«${quote}»</figcaption>` : ""}
        </figure>
        <dl class="founder-notes">${noteHtml}</dl>
      </article>
    `;
  }

  function renderNosotrasView(container) {
    container.innerHTML = `
      <svg class="founder-crop-definition" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          <!-- L-04: grano de crayón sobre papel. El ruido abre poros en el trazo y lo mueve un poco en el borde.
               Las cifras van en unidades de la flecha; la versión fina es para las flechas chicas (≤ 679 px). -->
          <filter id="founder-crayon" x="-15%" y="-30%" width="130%" height="160%" color-interpolation-filters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="7" result="grano"/>
            <feDisplacementMap in="SourceGraphic" in2="grano" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="borde"/>
            <feColorMatrix in="grano" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.45" result="poros"/>
            <feComposite in="borde" in2="poros" operator="in"/>
          </filter>
          <filter id="founder-crayon-fino" x="-15%" y="-30%" width="130%" height="160%" color-interpolation-filters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.3" numOctaves="2" seed="7" result="grano"/>
            <feDisplacementMap in="SourceGraphic" in2="grano" scale="4.5" xChannelSelector="R" yChannelSelector="G" result="borde"/>
            <feColorMatrix in="grano" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3 2.45" result="poros"/>
            <feComposite in="borde" in2="poros" operator="in"/>
          </filter>
        </defs>
      </svg>
      <section class="r3-nosotras-entrada" aria-labelledby="nosotras-titulo">
        <div class="r3-nosotras-escena">
          <svg class="r3-nosotras-ramas" viewBox="0 0 760 450" aria-hidden="true" focusable="false">
            <g class="r3-trazos-ramas">
              <path pathLength="100" d="M338 399C259 382 175 365 119 296S73 155 111 107"/>
              <path pathLength="100" d="M432 400C531 380 647 335 655 250C662 178 627 141 648 102"/>
              <path pathLength="100" d="M161 337Q112 321 87 292M111 283Q155 245 149 211M91 237Q67 204 48 199M96 163Q124 158 135 143M557 359Q607 336 615 293M632 313Q655 307 692 277M654 239Q620 213 607 178M647 162Q663 148 683 139"/>
              <path pathLength="100" d="M182 350Q136 363 111 343Q156 329 182 350ZM132 307Q132 271 158 263Q153 300 132 307ZM106 270Q69 267 60 237Q100 245 106 270ZM93 214Q119 210 129 184Q105 185 93 214ZM89 183Q63 166 62 144Q87 154 89 183ZM510 377Q551 389 571 366Q530 360 510 377ZM585 345Q588 315 564 300Q566 333 585 345ZM634 304Q665 318 686 299Q656 288 634 304ZM654 253Q674 220 695 214Q689 246 654 253ZM642 200Q617 195 609 170Q638 176 642 200Z"/>
            </g>
            <g class="r3-trazos-flores">
              <path pathLength="100" d="M112 108C97 118 82 107 86 96C69 83 79 68 93 70C95 51 115 49 123 67C139 59 153 76 142 87C151 102 132 114 112 108Z M104 96C96 88 107 75 116 81C126 89 118 100 104 96Z"/>
              <path pathLength="100" d="M648 106C630 111 617 98 622 88C606 78 614 59 629 62C632 44 654 39 663 59C679 54 693 68 682 82C691 99 672 114 648 106Z M642 94C633 87 640 72 651 73C667 79 660 99 642 94Z"/>
              <path pathLength="100" d="M147 218C137 220 125 208 129 201C121 194 125 182 134 182C138 173 153 172 159 181C173 179 177 191 169 200C175 210 159 221 147 218Z M144 203Q141 192 151 192Q161 199 151 206Z"/>
              <path pathLength="100" d="M609 179C593 174 587 166 592 157C585 149 597 141 606 142C611 131 625 135 628 145C642 149 636 163 625 164C622 176 614 183 609 179Z M604 160Q605 150 614 153Q623 161 611 165Z"/>
              <path pathLength="100" d="M50 200C41 205 28 198 31 190C21 185 27 174 37 177C42 168 54 172 55 181C66 182 63 197 50 200Z M40 188Q47 182 51 191"/>
              <path pathLength="100" d="M684 140C674 144 665 135 670 127C661 122 670 111 678 114C685 106 698 112 698 121C709 128 697 143 684 140Z M677 128Q685 119 693 128"/>
              <path pathLength="100" d="M300 344Q345 333 380 338T463 337"/>
            </g>
          </svg>
          <div class="r3-nosotras-texto">
            <h1 id="nosotras-titulo"><span><b>Conoce a</b></span> <span><b>MACA</b></span></h1>
            <p>Daniela y Stephanie, las manos detrás de cada d'tallito.</p>
          </div>
        </div>
      </section>
      <div class="founder-track">
        <div class="founder-sticky">
          <div class="founder-atmosphere" aria-hidden="true">
            <div class="founder-tone founder-tone-paper"></div>
            <div class="founder-tone founder-tone-sage"></div>
            <svg viewBox="0 0 1000 700" preserveAspectRatio="none" class="founder-petals">
              <path d="M59 204C34 202 25 221 31 235C52 234 68 219 59 204Z" fill="#C9A227" opacity=".46"/>
              <path d="M937 158C925 161 925 177 946 184C960 169 949 157 937 158Z" fill="#7998B5" opacity=".48"/>
              <path d="M49 563C23 528 21 568 28 583C51 587 58 576 49 563Z" fill="#7A8B6F" opacity=".37"/>
              <path d="M948 542C942 521 919 517 913 526C909 541 931 555 948 542Z" fill="#C9A227" opacity=".37"/>
            </svg>
          </div>
          <div class="container founder-frame">
            <header class="founder-masthead">
              <h2>Detrás de cada d'tallito</h2>
              <nav class="founder-index" aria-label="Recorrido de Nosotras">
                <a href="#founder-daniela">Daniela</a>
                <a href="#founder-stephanie">Stephanie</a>
                <a href="#taller-maca-titulo">El taller</a>
                <a href="#founder-mothers-day">Las dos</a>
              </nav>
            </header>
            <div class="founder-panels">
              ${MACA_FOUNDERS.map(buildFounderProfile).join("")}
              <section id="taller-maca" class="founder-workshop" data-founder-panel aria-labelledby="taller-maca-titulo">
                <header class="workshop-title">
                  <h2 id="taller-maca-titulo" tabindex="-1">Manos que crean</h2>
                  <p>De los primeros tallos a los ramos listos para entregar.</p>
                </header>
                <div class="workshop-photos">
                  <figure class="workshop-photo workshop-photo-maker" data-drift="-16">
                    <img data-ranura117="taller-1" data-founder-src="${ranuraSrc("taller-1", "assets/fotos/maca-ig/web/taller-a-1.webp")}"${ranuraRespaldoAttr("taller-1", "assets/fotos/maca-ig/web/taller-a-1.webp")} alt="Stephanie acomoda tallos junto a un ramo de rosas en el taller de MACA" width="1200" height="1600" loading="lazy" decoding="async">
                  </figure>
                  <figure class="workshop-photo workshop-photo-orders" data-drift="19">
                    <img data-ranura117="taller-2" data-founder-src="${ranuraSrc("taller-2", "assets/fotos/maca-ig/web/taller-b-2.webp")}"${ranuraRespaldoAttr("taller-2", "assets/fotos/maca-ig/web/taller-b-2.webp")} alt="Cubetas con flores y ramos en preparación alrededor del mostrador de MACA" width="1308" height="1600" loading="lazy" decoding="async">
                  </figure>
                  <figure class="workshop-photo workshop-photo-bouquet" data-drift="-11">
                    <img data-ranura117="taller-3" data-founder-src="${ranuraSrc("taller-3", "assets/fotos/maca-ig/web/taller-b-3.webp")}"${ranuraRespaldoAttr("taller-3", "assets/fotos/maca-ig/web/taller-b-3.webp")} alt="Una persona sostiene un ramo de girasoles y flores azules frente a la pared del taller" width="1305" height="1600" loading="lazy" decoding="async">
                  </figure>
                  <figure class="workshop-photo workshop-photo-counter" data-drift="12">
                    <img data-ranura117="taller-4" data-founder-src="${ranuraSrc("taller-4", "assets/fotos/maca-ig/web/taller-b-5.webp")}"${ranuraRespaldoAttr("taller-4", "assets/fotos/maca-ig/web/taller-b-5.webp")} alt="Flores, envolturas y regalos sobre el mostrador de MACA" width="1307" height="1600" loading="lazy" decoding="async">
                  </figure>
                </div>
              </section>
              <section class="founder-finale" data-founder-panel aria-labelledby="founder-mothers-day">
                <div class="founder-finale-copy">
                  <p class="founder-origin">Dos ingenieras, nuestras primeras flores.</p>
                  <h2 id="founder-mothers-day" tabindex="-1">Valió cada desvelo</h2>
                  <p>Empezamos sin experiencia en flores. El Día de las Madres de 2026 llenamos la agenda y lo más bonito fue verlas sonreír.</p>
                  <blockquote>
                    <p>«Sin ti, MACA no funciona.»</p>
                    <cite>Stephanie, a Daniela</cite>
                  </blockquote>
                </div>
                <figure class="founder-finale-photo">
                  <img class="maca-team-photo" data-ranura117="las-dos" data-founder-src="${ranuraSrc("las-dos", "assets/fotos/maca-ig/web/taller-b-1-680.webp")}"${ranuraRespaldoAttr("las-dos", "assets/fotos/maca-ig/web/taller-b-1-680.webp")}${ranuraSrcsetAttr("las-dos", "assets/fotos/maca-ig/web/taller-b-1-680.webp 680w, assets/fotos/maca-ig/web/taller-b-1.webp 1305w")} sizes="(max-width: 640px) 92vw, 560px" width="1305" height="1600" loading="lazy" decoding="async" alt="Daniela y Stephanie sentadas juntas en el taller de MACA tras preparar los ramos del Día de las Madres">
                </figure>
              </section>
            </div>
          </div>
        </div>
      </div>

      <section class="chapter-next" aria-label="Siguiente apartado">
        <div class="container chapter-next-grid">
          <button type="button" class="chapter-next-link" data-switch-view="redes">
            <span class="chapter-next-title">Ver nuestro día a día</span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
          <button type="button" class="chapter-next-link" data-switch-view="home">
            <span class="chapter-next-title">Volver a los ramos</span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
        </div>
      </section>
    `;
    cacheFounderStory(container);
  }

  /* ---------------- 5. #redes: Embeds oficiales recientes del día a día ---------------- */
  function socialNetworkIcon(red) {
    if (red === "facebook") {
      return '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H8v3h2.5v8h3z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
  }

  // K-23 B (tanda 2): las redes de MACA, una vez cada una. Agregar una red es agregar una línea aquí.
  const REDES_MACA_ICONO_TIKTOK = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 4c.6 2.6 2.4 4.2 5 4.5"/></svg>';
  // Z4 B (Ignacio, 9 dic): la fila de Redes es Instagram, Facebook y TikTok, los tres de REDES_MACA.
  const REDES_MACA = [
    { nombre: "Instagram", url: LINKS.instagram, ico: socialBrandBadgeIcon("instagram") },
    { nombre: "Facebook", url: LINKS.facebook, ico: socialBrandBadgeIcon("facebook") },
    { nombre: "TikTok", url: LINKS.tiktok, ico: REDES_MACA_ICONO_TIKTOK },
  ];

  function socialBrandBadgeIcon(red) {
    if (red === "facebook") {
      return '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H8v3h2.5v8h3z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.3"/><circle cx="17.3" cy="6.7" r="1.25" fill="#F3D27A" stroke="none"/></svg>';
  }

  const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
  }

  function cleanSocialPermalink(url, red) {
    const raw = String(url || "").trim();
    if (!raw) {
      return red === "facebook" ? LINKS.facebook : "https://www.instagram.com/maca_dtallitos/";
    }
    if (red === "facebook") {
      return raw.split("#")[0];
    }
    const clean = raw.split("?")[0].split("#")[0].replace(/\/+$/, "");
    return clean ? `${clean}/` : "https://www.instagram.com/maca_dtallitos/";
  }

  let igEmbedScriptPromise = null;

  function ensureInstagramEmbeds() {
    if (typeof window.instgrm?.Embeds?.process === "function") {
      try {
        window.instgrm.Embeds.process();
      } catch (_err) {
        // Conserva tarjetas de respaldo intactas
      }
      return;
    }

    if (!igEmbedScriptPromise) {
      igEmbedScriptPromise = new Promise((resolve) => {
        let script = document.querySelector('script[data-maca-ig-embed="1"]');
        if (script?.dataset.macaIgLoaded === "1") {
          resolve(true);
          return;
        }
        if (!script) {
          script = document.createElement("script");
          script.async = true;
          script.src = "https://www.instagram.com/embed.js";
          script.dataset.macaIgEmbed = "1";
          document.body.appendChild(script);
        }
        script.addEventListener("load", () => {
          script.dataset.macaIgLoaded = "1";
          resolve(true);
        }, { once: true });
        script.addEventListener("error", () => {
          // Se quita el script fallido para que el siguiente intento cree uno nuevo y no espere un evento que ya pasó (#269).
          script.remove();
          igEmbedScriptPromise = null;
          resolve(false);
        }, { once: true });
        // Sin respuesta de Meta no hay evento de error: el plazo de cada tarjeta (L-03) cubre ese caso.
      });
    }

    igEmbedScriptPromise.then((ok) => {
      if (ok && typeof window.instgrm?.Embeds?.process === "function") {
        try {
          window.instgrm.Embeds.process();
        } catch (_err) {
          // Conserva tarjetas de respaldo intactas
        }
      }
      // L-03: si embed.js no cargó, las tarjetas de Instagram pasan de una vez a su estado de error.
      if (!ok) failFeedStages("instagram");
    });
  }

  /* ---------------- Esqueleto de carga de las publicaciones (L-03) ----------------
     Mientras Meta responde, cada tarjeta muestra un esqueleto con la forma de la publicación y la vista previa espera
     invisible debajo. La tarjeta pasa a «lista» cuando Instagram mide su iframe (mensaje MEASURE) o cuando el iframe
     terminó de cargar; pasa a «error» si embed.js falla o si no hay respuesta 12 s después de que la tarjeta entra en
     pantalla. Una respuesta tardía gana sobre el error. */
  const FEED_EMBED_TIMEOUT_MS = 12000;
  const FEED_EMBED_LOAD_GRACE_MS = 800;
  const feedStageState = new WeakMap();
  let feedMessageListenerBound = false;
  let feedStageObserver = null;
  // Un solo anuncio por vista: aunque publicaciones.json vuelva a pintar la cuadrícula, el lector oye «Mostrando N
  // publicaciones.» una vez (#269).
  const feedStatusAnnounced = new WeakSet();

  function feedStages(root = document) {
    return Array.from(root.querySelectorAll(".ig-embed-stage[data-embed-state]"));
  }

  // Solo cuentan las tarjetas a la vista cuyo plazo ya arrancó: una tarjeta que la visitante no ha alcanzado (o que el
  // filtro oculta) no deja la cuadrícula ocupada ni retrasa el anuncio (M-1 de la revisión de #269).
  function updateFeedBusy(grid) {
    if (!grid) return;
    let started = 0;
    let pending = 0;
    let failed = 0;
    for (const stage of feedStages(grid)) {
      if (stage.closest(".ig-embed-card")?.hidden) continue;
      if (!feedStageState.get(stage)?.started) continue;
      started += 1;
      const state = stage.getAttribute("data-embed-state");
      if (state === "cargando") pending += 1;
      else if (state === "error") failed += 1;
    }
    grid.setAttribute("aria-busy", pending > 0 ? "true" : "false");
    const statusEl = grid.closest("section")?.querySelector("#feed-status");
    if (statusEl && started > 0 && pending === 0 && !feedStatusAnnounced.has(statusEl)) {
      feedStatusAnnounced.add(statusEl);
      const shown = grid.querySelectorAll(".ig-embed-card:not([hidden])").length;
      const text = failed === started
        ? `Mostrando ${shown} publicaciones; las vistas previas no cargaron.`
        : `Mostrando ${shown} publicaciones.`;
      if (statusEl.textContent !== text) statusEl.textContent = text;
    }
  }

  function setFeedStageState(stage, next) {
    const info = feedStageState.get(stage);
    const current = stage.getAttribute("data-embed-state");
    if (current === next || current === "lista") return;
    stage.setAttribute("data-embed-state", next);
    if (next === "lista" || next === "error") {
      stage.removeAttribute("aria-busy");
      if (info?.timer) window.clearTimeout(info.timer);
      if (info?.grace) window.clearTimeout(info.grace);
      feedStageObserver?.unobserve(stage);
    }
    const errorEl = stage.querySelector(".ig-stage-error");
    if (errorEl) errorEl.hidden = next !== "error";
    syncFeedFrameFocus(stage);
    updateFeedBusy(stage.closest("#feed-grid"));
  }

  // Mientras espera o si falló, la vista previa invisible no entra en el recorrido del teclado (#269).
  function syncFeedFrameFocus(stage) {
    const frame = stage.querySelector("iframe");
    if (!frame) return;
    const usable = stage.getAttribute("data-embed-state") === "lista";
    if (usable) {
      frame.removeAttribute("tabindex");
      frame.inert = false;
    } else {
      frame.setAttribute("tabindex", "-1");
      frame.inert = true;
    }
  }

  function failFeedStages(red) {
    for (const stage of feedStages()) {
      if (stage.getAttribute("data-embed-state") !== "cargando") continue;
      if (red && stage.getAttribute("data-embed-red") !== red) continue;
      setFeedStageState(stage, "error");
    }
  }

  function watchFeedIframe(stage, iframe) {
    const info = feedStageState.get(stage);
    if (!info || info.iframe === iframe) return;
    info.iframe = iframe;
    syncFeedFrameFocus(stage);
    iframe.addEventListener("load", () => {
      // Facebook no avisa cuando pinta; Instagram suele mandar MEASURE antes de este plazo.
      if (info.grace) window.clearTimeout(info.grace);
      info.grace = window.setTimeout(() => setFeedStageState(stage, "lista"), stage.getAttribute("data-embed-red") === "facebook" ? 0 : FEED_EMBED_LOAD_GRACE_MS);
    });
  }

  function onFeedEmbedMessage(event) {
    if (!/^https:\/\/(www\.)?instagram\.com$/.test(String(event.origin || ""))) return;
    let data = event.data;
    if (typeof data === "string") {
      try { data = JSON.parse(data); } catch (_err) { return; }
    }
    if (!data || data.type !== "MEASURE") return;
    for (const stage of feedStages()) {
      const iframe = stage.querySelector("iframe");
      if (iframe && iframe.contentWindow === event.source) {
        setFeedStageState(stage, "lista");
        return;
      }
    }
  }

  // El plazo cuenta solo con la pestaña a la vista: con la pestaña oculta se pausa y sigue al volver (#269).
  function startFeedStageTimer(stage) {
    const info = feedStageState.get(stage);
    if (!info || info.started || stage.getAttribute("data-embed-state") !== "cargando") return;
    info.started = true;
    info.remaining = FEED_EMBED_TIMEOUT_MS;
    armFeedStageTimer(stage);
    updateFeedBusy(stage.closest("#feed-grid"));
  }

  function armFeedStageTimer(stage) {
    const info = feedStageState.get(stage);
    if (!info || !info.started || info.timer || document.hidden) return;
    if (stage.getAttribute("data-embed-state") !== "cargando") return;
    info.armedAt = Date.now();
    info.timer = window.setTimeout(() => {
      info.timer = 0;
      if (stage.getAttribute("data-embed-state") === "cargando") setFeedStageState(stage, "error");
    }, Math.max(0, info.remaining));
  }

  function onFeedVisibilityChange() {
    for (const stage of feedStages()) {
      const info = feedStageState.get(stage);
      if (!info || !info.started) continue;
      if (document.hidden) {
        if (!info.timer) continue;
        window.clearTimeout(info.timer);
        info.timer = 0;
        info.remaining -= Date.now() - info.armedAt;
      } else {
        armFeedStageTimer(stage);
      }
    }
  }

  // Antes de repintar la cuadrícula se sueltan las tarjetas viejas: sin observador ni plazos vivos.
  function releaseFeedStages(root) {
    for (const stage of feedStages(root)) {
      const info = feedStageState.get(stage);
      if (info?.timer) window.clearTimeout(info.timer);
      if (info?.grace) window.clearTimeout(info.grace);
      feedStageObserver?.unobserve(stage);
      feedStageState.delete(stage);
    }
  }

  function initFeedLoading(root) {
    if (!feedMessageListenerBound) {
      window.addEventListener("message", onFeedEmbedMessage);
      document.addEventListener("visibilitychange", onFeedVisibilityChange);
      feedMessageListenerBound = true;
    }
    if (!feedStageObserver && "IntersectionObserver" in window) {
      feedStageObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) if (entry.isIntersecting) startFeedStageTimer(entry.target);
      }, { rootMargin: "0px 0px 120px 0px" });
    }
    for (const stage of feedStages(root)) {
      if (feedStageState.has(stage)) continue;
      const info = { iframe: null, timer: 0, grace: 0, started: false, remaining: FEED_EMBED_TIMEOUT_MS, armedAt: 0 };
      feedStageState.set(stage, info);
      const existing = stage.querySelector("iframe");
      if (existing) watchFeedIframe(stage, existing);
      // embed.js cambia el blockquote por su iframe: se vigila ese reemplazo.
      new MutationObserver(() => {
        const iframe = stage.querySelector("iframe");
        if (iframe) watchFeedIframe(stage, iframe);
      }).observe(stage, { childList: true, subtree: true });
      if (feedStageObserver) feedStageObserver.observe(stage);
      else startFeedStageTimer(stage);
    }
    updateFeedBusy(root.querySelector?.("#feed-grid") || root.closest?.("#feed-grid"));
  }

  const POST_DATE_FORMATTER = (() => {
    try {
      return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric" });
    } catch (_err) {
      return null;
    }
  })();

  function formatPostDate(fecha) {
    const raw = String(fecha || "").trim();
    if (!raw) return "Publicación reciente";
    if (POST_DATE_FORMATTER && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const parsed = new Date(`${raw}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) return POST_DATE_FORMATTER.format(parsed);
    }
    return raw;
  }

  const REDES_PAGE_SIZE = 6;
  const feedBrowsers = new WeakMap();

  function sortRedesPosts(posts) {
    return [...posts].sort((a, b) => String(b.fecha || "").localeCompare(String(a.fecha || "")));
  }

  function postsForFilter(posts, filter) {
    if (filter === "todas") return posts;
    if (filter === "blog") return posts.filter(post => post.red === "blog");
    if (filter === "redes") return posts.filter(post => post.red !== "blog");
    return posts.filter(post => {
      const isVideo = post.categoria ? post.categoria === "reels" : String(post.tipo).toLowerCase() === "reel";
      return filter === "videos" ? isVideo : !isVideo;
    });
  }

  function paintRedesPosts(container, {append = false, announce = true} = {}) {
    const state = feedBrowsers.get(container);
    const grid = container.querySelector("#feed-grid");
    const button = container.querySelector("#feed-more");
    const matching = postsForFilter(state.posts, state.filter);
    const visible = matching.slice(0, state.limit);
    const from = append ? grid.children.length : 0;
    if (state.publicadas) {
      const nodos = visible.slice(from).map((post, idx) => crearTarjetaPublicada(document, post, from + idx));
      if (!append && nodos.length === 0) {
        // Filtro sin entradas: el mismo texto de v1.17.
        const vacio = document.createElement("p");
        vacio.className = "redes-sigue";
        textoPagina(vacio, "Pronto compartiremos más del taller.");
        nodos.push(vacio);
      }
      if (append) {
        for (const nodo of nodos) grid.appendChild(nodo);
      } else {
        releaseFeedStages(grid);
        grid.replaceChildren(...nodos);
      }
      grid.setAttribute("aria-busy", "false");
      button.hidden = visible.length === matching.length;
      refreshFeedCardCache(container);
      requestScrubTick();
      if (announce) textoPagina(container.querySelector("#feed-status"), `Mostrando ${visible.length} de ${matching.length} publicaciones.`);
      return grid.children[from];
    }
    if (append) {
      grid.insertAdjacentHTML("beforeend", buildInstagramEmbedCardsHtml(visible.slice(from), from));
    } else {
      releaseFeedStages(grid);
      grid.innerHTML = buildInstagramEmbedCardsHtml(visible);
    }
    button.hidden = visible.length === matching.length;
    initFeedLoading(grid);
    ensureInstagramEmbeds();
    refreshFeedCardCache(container);
    requestScrubTick();
    if (announce) {
      container.querySelector("#feed-status").textContent = `Mostrando ${visible.length} de ${matching.length} publicaciones.`;
    }
    return grid.children[from];
  }

  function entradaAPostPublicada(entrada) {
    const esRed = entrada.tipo === "red";
    let red = "blog";
    let categoria = "fotos";
    let url = entrada.enlace || "";
    if (esRed) {
      try {
        const host = new URL(url).hostname;
        red = host === "www.facebook.com" ? "facebook" : "instagram";
      } catch (_err) {
        red = "instagram";
      }
      categoria = /\/reel\//.test(url) ? "reels" : "fotos";
    }
    return {
      id: entrada.id,
      tipo: esRed ? (red === "facebook" ? "Publicación" : (categoria === "reels" ? "Reel" : "Publicación")) : "Blog",
      red,
      categoria,
      fecha: entrada.fecha,
      titulo: entrada.titulo,
      texto: entrada.texto || "",
      foto: entrada.foto || "",
      enlace: url,
      publicado: true
    };
  }

  // Tarjeta de una entrada publicada: todo el texto de la respuesta entra con textContent, nunca como HTML.
  function crearTarjetaPublicada(doc, post, indice) {
    const article = doc.createElement("article");
    article.className = "ig-embed-card";
    article.dataset.scrub = "feed-card";
    article.dataset.scrubCol = String(indice % 3);
    article.dataset.feedNetwork = post.red;
    const summary = doc.createElement("div");
    summary.className = "ig-card-summary";
    if (post.foto) {
      const img = doc.createElement("img");
      img.className = "pagina-entrada-foto";
      img.setAttribute("src", rutaImagenPagina(post.foto));
      img.setAttribute("data-respaldo117", "");
      img.setAttribute("alt", "");
      img.setAttribute("loading", "lazy");
      img.setAttribute("decoding", "async");
      summary.appendChild(img);
    }
    const kicker = doc.createElement("span");
    kicker.className = "ig-fallback-kicker";
    const redLabel = post.red === "facebook" ? "Facebook" : post.red === "instagram" ? "Instagram" : "Blog del taller";
    // Como v1.17 y las tarjetas del paquete: «Instagram · 10 dic 2026».
    textoPagina(kicker, `${redLabel} · ${formatPostDate(post.fecha)}`);
    const titulo = doc.createElement("h3");
    textoPagina(titulo, post.titulo);
    summary.append(kicker, titulo);
    if (post.texto) {
      const texto = doc.createElement("p");
      textoPagina(texto, post.texto);
      summary.appendChild(texto);
    }
    const enlaceSeguro = post.enlace ? enlaceSeguroPagina(post.enlace) : "";
    if (enlaceSeguro) {
      const enlace = doc.createElement("a");
      enlace.className = "btn-secondary ig-fallback-cta";
      enlace.setAttribute("href", enlaceSeguro);
      enlace.setAttribute("target", "_blank");
      enlace.setAttribute("rel", "noopener noreferrer");
      textoPagina(enlace, `Ver en ${redLabel}`);
      summary.appendChild(enlace);
    }
    article.appendChild(summary);
    return article;
  }

  // L-03 B: el esqueleto copia la forma de una publicación (encabezado, foto 4:5 y dos renglones) para que nada
  // brinque cuando llega la vista previa. Es decorativo: el estado se anuncia en #feed-status y con aria-busy.
  function feedSkeletonHtml() {
    return `
      <div class="ig-stage-underlay feed-skeleton" aria-hidden="true">
        <span class="sk-head"><span class="sk sk-avatar"></span><span class="sk-head-lines"><span class="sk sk-line sk-w55"></span><span class="sk sk-line sk-w30"></span></span></span>
        <span class="sk sk-media"></span>
        <span class="sk sk-line sk-w80"></span>
        <span class="sk sk-line sk-w45"></span>
      </div>
    `;
  }

  // Si Meta falla o tarda demasiado, la tarjeta lo dice en el mismo espacio reservado y remite al botón «Abrir en …» del
  // resumen, que es la única salida de cada tarjeta (Ignacio, revisión de #269: «Deja solo una»).
  function feedAvisoHtml(networkLabel) {
    return `<p class="ig-stage-error" hidden>La vista previa no cargó. Puedes verla con «Abrir en ${escapeHtml(networkLabel)}», aquí abajo.</p>`;
  }

  function buildInstagramEmbedCardsHtml(posts, offset = 0) {
    return posts.map((post, idx) => {
      const isFb = post.red === "facebook";
      const red = isFb ? "facebook" : "instagram";
      const networkLabel = isFb ? "Facebook" : "Instagram";
      const permalink = cleanSocialPermalink(post.url, red);
      const fechaLabel = formatPostDate(post.fecha);
      const tipoLabel = post.tipo || "Post";
      const cat = post.categoria || (tipoLabel.toLowerCase() === "reel" ? "reels" : "ramos");
      const fallbackText = post.texto || post.caption || "";
      const fbPluginSrc = `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(permalink)}&show_text=true&width=350`;

      const stageMarkup = isFb
        ? `
          <div class="ig-embed-stage" data-embed-state="cargando" data-embed-red="facebook" data-embed-formato="facebook" aria-busy="true">
            ${feedSkeletonHtml()}
            ${feedAvisoHtml("Facebook")}
            <iframe
              class="fb-embed-frame"
              src="${escapeHtml(fbPluginSrc)}"
              width="350"
              height="585"
              style="border:none;overflow:hidden"
              allowfullscreen
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
              loading="lazy"
              title="${escapeHtml(post.titulo)} — Facebook"
            ></iframe>
          </div>
        `
        : `
          <div class="ig-embed-stage" data-embed-state="cargando" data-embed-red="instagram" data-embed-formato="${tipoLabel.toLowerCase() === "reel" ? "reel" : "post"}" aria-busy="true">
            ${feedSkeletonHtml()}
            ${feedAvisoHtml("Instagram")}
            <blockquote
              class="instagram-media"
              data-instgrm-permalink="${escapeHtml(permalink)}?utm_source=ig_embed&amp;utm_campaign=loading"
              data-instgrm-version="14"
            >
            </blockquote>
          </div>
        `;

      return `
        <article class="ig-embed-card" data-scrub="feed-card" data-scrub-col="${(offset + idx) % 3}" data-feed-cat="${escapeHtml(cat)}" data-feed-network="${escapeHtml(red)}">
          <div class="ig-embed-bar">
            <div class="ig-embed-meta">
              <!-- Fecha del carrusel (Ignacio, 9 dic: «C»): el ícono dice la red; el tipo y la fecha van en un renglón. -->
              <span class="origin-inline is-dark${isFb ? " is-fb" : ""}">${socialNetworkIcon(red)}<span><span class="sr-only">${escapeHtml(networkLabel)} · </span>${escapeHtml(tipoLabel)} · ${escapeHtml(fechaLabel)}</span></span>
            </div>
          </div>
          ${stageMarkup}
          <div class="ig-card-summary">
            <span class="ig-fallback-kicker">${escapeHtml(fechaLabel)} · ${escapeHtml(networkLabel)} · ${escapeHtml(tipoLabel)}</span>
            <h3>${escapeHtml(post.titulo)}</h3>
            <p>${escapeHtml(fallbackText)}</p>
            <a class="btn-secondary ig-fallback-cta" href="${escapeHtml(permalink)}" target="_blank" rel="noopener noreferrer">Abrir en ${escapeHtml(networkLabel)}<span class="sr-only">: ${escapeHtml(post.titulo)}</span> ${flecha("fuera")}</a>
          </div>
        </article>
      `;
    }).join("");
  }

  // Filtros de Redes: con Mi página, Todo, Blog del taller y Redes como v1.17, siempre los tres; sin ella, los del paquete
  // (K-12 B). Los botones se reetiquetan en su lugar para conservar sus oyentes y la lente de luz-interacciones.js.
  const FILTROS_PAQUETE = [["todas", "Todo"], ["fotos", "Fotos"], ["videos", "Videos"]];
  const FILTROS_PAGINA = [["todas", "Todo"], ["blog", "Blog del taller"], ["redes", "Redes"]];
  function ajustarFiltrosRedes(container) {
    const state = feedBrowsers.get(container);
    const botones = [...container.querySelectorAll("[data-feed-filter]")];
    if (!state || botones.length !== FILTROS_PAGINA.length) return;
    const filtros = state.publicadas ? FILTROS_PAGINA : FILTROS_PAQUETE;
    state.filter = "todas";
    botones.forEach((boton, indice) => {
      const [clave, etiqueta] = filtros[indice];
      boton.dataset.feedFilter = clave;
      textoPagina(boton, etiqueta);
      boton.classList.toggle("is-active", indice === 0);
      boton.setAttribute("aria-pressed", String(indice === 0));
    });
  }

  function renderRedesView(container, initialPosts = FEED_FALLBACK, publicadas = false) {
    const state = {posts: sortRedesPosts(initialPosts), filter: "todas", limit: REDES_PAGE_SIZE, publicadas};
    feedBrowsers.set(container, state);
    const posts = state.posts.slice(0, state.limit);
    const gridInicial = publicadas ? "" : buildInstagramEmbedCardsHtml(posts);

    container.innerHTML = `
      <section class="midnight-hero" aria-labelledby="redes-titulo">
        <div class="container">
          <span class="chroma-kicker">Día a día en el taller</span>
          <h1 id="redes-titulo" class="chroma-display">
            <span class="reveal-mask"><span class="reveal-mask-inner">Ramos, arreglos y reels</span></span>
            <span class="reveal-mask"><span class="reveal-mask-inner">en nuestras redes</span></span>
          </h1>

          <!-- K-23 B (tanda 2, Ignacio): sin tarjetas de perfil; cada red sale una vez, al inicio del riel. -->
          <div class="elastic-viewport">
            <nav class="highlights-rail" aria-label="Accesos rápidos de MACA">
              ${REDES_MACA.map((r) => `<a class="highlight-story red-historia" href="${r.url}" target="_blank" rel="noopener noreferrer">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">${r.ico}</span></span>
                <span>${r.nombre}</span>
              </a>`).join("")}
              <!-- Z4 B (Ignacio, 9 dic): en la fila van Instagram, Facebook y TikTok; a WhatsApp se entra por muchos otros lados. -->
              <button type="button" class="highlight-story" data-switch-view="nosotras">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">M·S</span></span>
                <span>Nosotras</span>
              </button>
              <button type="button" class="highlight-story" data-switch-view="como-pedir" data-focus-target="#pasos-reserva">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">48h</span></span>
                <span>Pedidos</span>
              </button>
              <button type="button" class="highlight-story" data-switch-view="como-pedir" data-focus-target="#pagos-liquidacion">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">50%</span></span>
                <span>Pagos</span>
              </button>
              <button type="button" class="highlight-story" data-switch-view="como-pedir" data-focus-target="#politicas-oficiales">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">04</span></span>
                <span>Políticas</span>
              </button>
              <button type="button" class="highlight-story" data-switch-view="resenas">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">15</span></span>
                <span>Clientes</span>
              </button>
              <a class="highlight-story" href="${LINKS.maps}" target="_blank" rel="noopener noreferrer">
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner">Mapa</span></span>
                <span>Visítanos</span>
              </a>
            </nav>
          </div>
        </div>
      </section>

      <section class="section" id="r3-redes-publicaciones" aria-labelledby="feed-titulo">
        <div class="container">
          <h2 id="feed-titulo" class="sr-only">Publicaciones recientes de MACA</h2>
          <div class="underline-tabs" role="group" aria-label="Filtrar publicaciones del día a día">
            <!-- K-12 B (tanda 2): por tipo, sin conteo; cabe en una fila del teléfono y ningún filtro queda vacío. -->
            <button type="button" class="tab-underline is-active" data-feed-filter="todas" aria-pressed="true">Todo</button>
            <button type="button" class="tab-underline" data-feed-filter="fotos" aria-pressed="false">Fotos</button>
            <button type="button" class="tab-underline" data-feed-filter="videos" aria-pressed="false">Videos</button>
          </div>
          <p id="feed-status" class="sr-only" aria-live="polite">Cargando publicaciones…</p>

          <div id="feed-grid" class="ig-embeds-grid" aria-busy="true">${gridInicial}</div>

          <div class="redes-feed-more">
            <button class="btn-secondary" type="button" id="feed-more" aria-controls="feed-grid" hidden>Ver más publicaciones</button>
          </div>

          <div class="redes-more-bar">
            <p class="redes-sigue">Para ver más publicaciones, encuéntranos en ${REDES_MACA.map((r) => `<a href="${r.url}" target="_blank" rel="noopener noreferrer">${r.nombre}</a>`).join(" · ")}</p>
            <!-- Con Mi página las tarjetas no cargan nada de Meta: la nota de cookies no aplica (#565). -->
            <p class="redes-sigue redes-privacidad"${publicadas ? " hidden" : ""}>Las publicaciones se cargan desde Instagram y Facebook, que pueden usar cookies.</p>
          </div>
        </div>
      </section>

      <section id="blog-integrado" class="r3-blog-integrado" aria-labelledby="blog-titulo" hidden>
        <div class="container"><h2 id="blog-titulo">Blog de MACA</h2></div>
      </section>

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
              <span class="chapter-next-kicker">${totalRamosHtml()} diseños y 3D</span>
              <span class="chapter-next-title">Volver a los ramos</span>
            </span>
            <span class="chapter-next-arrow" aria-hidden="true">${flecha("derecha")}</span>
          </button>
        </div>
      </section>
    `;
    if (publicadas) {
      ajustarFiltrosRedes(container);
      paintRedesPosts(container, { announce: false });
    }
  }

  const FEED_LIST_TIMEOUT_MS = 8000;

  async function hydrateFeedFromJson(container) {
    if (entradasPorTipo().redes.length > 0 || grupoPublicadoPagina("redes")) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), FEED_LIST_TIMEOUT_MS);
    try {
      const res = await fetch("publicaciones.json", {cache: "default", signal: controller.signal});
      if (!res.ok) return;
      const data = await res.json();
      if (!Array.isArray(data?.publicaciones) || data.publicaciones.length === 0) return;

      const state = feedBrowsers.get(container);
      if (!state || state.publicadas || entradasPorTipo().redes.length > 0 || grupoPublicadoPagina("redes")) return;
      const posts = sortRedesPosts(data.publicaciones);
      if (JSON.stringify(posts) !== JSON.stringify(state.posts)) {
        state.posts = posts;
        paintRedesPosts(container);
      }
    } catch (_err) {
      // Mantiene las publicaciones de respaldo si falla la lista.
    } finally {
      window.clearTimeout(timer);
    }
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
      if (nota) nota.hidden = !igEmbedScriptPromise && !document.querySelector('script[data-maca-ig-embed="1"]');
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

  function paintCpGift(parts, progress, opacity, width, height) {
    const fadeCopy = rangeEase(progress, 0.04, 0.31);
    const fadeCue = rangeEase(progress, 0.01, 0.19);
    const center = rangeEase(progress, 0.10, 0.48);
    const back = rangeEase(progress, 0.15, 0.43);
    const front = rangeEase(progress, 0.24, 0.57);
    const tuck = rangeEase(progress, 0.29, 0.63);
    const hide = rangeEase(progress, 0.52, 0.67);
    const lid = rangeEase(progress, 0.54, 0.74);
    const ribbon = rangeEase(progress, 0.64, 0.83);
    const bow = clamp01((progress - 0.76) / 0.16);
    const sparkle = rangeEase(progress, 0.81, 0.91) * (1 - rangeEase(progress, 0.93, 1));
    const lidPetals = rangeEase(progress, 0.55, 0.67) * (1 - rangeEase(progress, 0.72, 0.89));
    const wind = rangeEase(progress, 0.16, 0.43) * (1 - rangeEase(progress, 0.77, 1));

    if (parts.cue) parts.cue.style.opacity = (1 - fadeCue).toFixed(3);
    [parts.title, parts.lead, parts.actions, parts.tracking].forEach((el) => {
      if (el) el.style.opacity = (1 - fadeCopy).toFixed(3);
    });
    setCpInteractive(parts.actions, opacity > 0.5 && fadeCopy < 0.55);
    setCpInteractive(parts.tracking, opacity > 0.5 && fadeCopy < 0.55);
    cpCache.studioLight.style.opacity = (0.45 + 0.55 * center).toFixed(3);
    parts.gusts.style.opacity = (wind * 0.31).toFixed(3);
    parts.gusts.style.transform = `translate3d(${(-8 + progress * 16).toFixed(2)}%,0,0)`;

    parts.windPetals.forEach(({ el, lane, depth, phase }, index) => {
      const t = clamp01((progress - 0.15 - phase) / 0.64);
      const curve = Math.sin(t * Math.PI);
      const x = -50 + t * (width + 100) * (0.78 + 0.22 * depth);
      const y = lane * height - curve * 53 * depth + Math.sin(t * 6.9 + index) * 19;
      el.style.opacity = (wind * curve * 0.58).toFixed(3);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(t * 185 - 26).toFixed(1)}deg) scale(${(0.66 + depth * 0.34).toFixed(3)})`;
    });

    const growth = width < 640 ? 0.48 * center + 0.32 * front : 0.56 * center;
    parts.cluster.style.transform = `translate3d(${(cpCache.centerDx * center).toFixed(1)}px,${(cpCache.centerDy * center).toFixed(1)}px,0) scale(${(1 + growth).toFixed(4)})`;
    parts.halo.style.opacity = (0.76 + 0.24 * center).toFixed(3);
    parts.back.style.opacity = back.toFixed(3);
    parts.back.style.transform = `translate3d(0,${(24 * (1 - back)).toFixed(2)}%,0)`;
    parts.bouquet.style.opacity = (1 - hide).toFixed(3);
    parts.bouquet.style.transform = `translate3d(0,${(21 * tuck).toFixed(2)}%,0) scale(${(1 - 0.45 * tuck).toFixed(3)})`;
    parts.front.style.opacity = front.toFixed(3);
    parts.front.style.transform = `translate3d(0,${(20 * (1 - front)).toFixed(2)}%,0)`;
    parts.lid.style.opacity = lid.toFixed(3);
    parts.lid.style.transform = `translate3d(0,${(-23 * (1 - lid)).toFixed(2)}%,0)`;
    parts.ribbon.style.opacity = ribbon.toFixed(3);
    parts.ribbon.style.transform = `scaleY(${(0.84 + 0.16 * ribbon).toFixed(4)})`;
    parts.bow.style.opacity = rangeEase(bow, 0, 0.44).toFixed(3);
    parts.bow.style.transform = `scale(${(0.88 + 0.12 * easeOutBack(bow, 1.4)).toFixed(4)})`;
    parts.bowSparkle.style.opacity = (sparkle * 0.68).toFixed(3);
    parts.bowSparkle.style.transform = `scale(${(0.78 + 0.40 * sparkle).toFixed(3)})`;
    parts.lidPetals.forEach((el, idx) => {
      el.style.opacity = lidPetals.toFixed(3);
      el.style.transform = `translate3d(${((idx - 1) * lidPetals * 12).toFixed(1)}px,${(lidPetals * -32).toFixed(1)}px,0) rotate(${(idx * 35 - 55).toFixed(1)}deg)`;
    });
  }

  function paintCpSteps(parts, progress, active, visible) {
    const step = Math.min(3, Math.floor(progress * 4));
    if (cpCache.lastStep !== step + 1) {
      cpCache.lastStep = step + 1;
      // Z5 (tanda 2): «Paso N de 4» se funde en 280 ms (140 sale, 140 entra), como el nombre del arco, sin golpe.
      const z5Lab = parts.label; const z5Txt = `Paso ${step + 1} de 4`;
      z5Lab.__z5?.cancel();
      if (!z5Lab.textContent || typeof z5Lab.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        z5Lab.textContent = z5Txt;
      } else {
        const z5Sale = z5Lab.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-2px)" }], { duration: 140, easing: "ease", fill: "forwards" });
        z5Lab.__z5 = z5Sale;
        z5Sale.onfinish = () => {
          z5Lab.textContent = z5Txt; z5Sale.cancel();
          z5Lab.__z5 = z5Lab.animate([{ opacity: 0, transform: "translateY(2px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 140, easing: "ease" });
        };
      }
      parts.indexBtns.forEach((btn, idx) => {
        btn.classList.toggle("is-active", idx === step);
        if (idx === step) btn.setAttribute("aria-current", "step");
        else btn.removeAttribute("aria-current");
      });
    }

    parts.slides.forEach((slide, idx) => {
      const start = idx / 4;
      const end = (idx + 1) / 4;
      const enter = idx === 0 ? 1 : rangeEase(progress, start - 0.027, start + 0.035);
      const exit = idx === 3 ? 0 : rangeEase(progress, end - 0.035, end + 0.027);
      const local = clamp01((progress - start) * 4);
      const current = idx === step;
      const alpha = active ? (current ? 0.74 + 0.26 * enter * (1 - exit) : 0.22 * enter * (1 - exit)) : 0;
      paintCpLayer(slide.el, alpha, active && idx === step);
      if (alpha < 0.002) return;

      const offset = ((1 - enter) - exit) * 55;
      const copy = current ? 0.75 + 0.25 * enter * (1 - exit) : 0;
      const fill = rangeEase(local, 0.04, 0.31);
      const draw = rangeEase(local, 0, 0.83);
      slide.number.style.visibility = current ? "visible" : "hidden";
      slide.number.style.transform = `translate3d(${(offset * 0.35).toFixed(1)}px,0,0)`;
      slide.art.style.transform = `translate3d(${(offset * 0.24).toFixed(1)}px,0,0)`;
      slide.statement.style.opacity = copy.toFixed(3);
      slide.numFill.style.clipPath = `inset(${((1 - fill) * 100).toFixed(1)}% 0 0)`;
      slide.maskInner.style.transform = `translate3d(0,${((1 - enter) * 62).toFixed(1)}%,0)`;
      if (slide.artText) slide.artText.style.opacity = current ? "1" : "0";
      slide.strokes.forEach((stroke) => {
        stroke.style.strokeDashoffset = ((1 - draw) * 1000).toFixed(1);
      });
      if (slide.halfRibbon) slide.halfRibbon.style.strokeDashoffset = ((1 - draw) * 1000).toFixed(1);
      slide.dots.forEach((dot, idx) => {
        const t = rangeEase(local, 0.27 + idx * 0.17, 0.48 + idx * 0.17);
        dot.style.opacity = t.toFixed(3);
        dot.style.transform = `scale(${(0.85 + t * 0.15).toFixed(3)})`;
      });
      if (slide.calFlap) slide.calFlap.style.opacity = rangeEase(local, 0.48, 0.78).toFixed(3);
      if (slide.travelBox) {
        const t = rangeEase(local, 0.25, 0.98);
        const sample = t * (slide.routePoints.length - 1);
        const index = Math.floor(sample);
        const point = slide.routePoints[index];
        const next = slide.routePoints[index + (t === 1 ? 0 : 1)];
        const x = point.x + (next.x - point.x) * (sample - index);
        const y = point.y + (next.y - point.y) * (sample - index);
        slide.travelBox.style.opacity = rangeEase(local, 0.17, 0.35).toFixed(3);
        slide.travelBox.style.transform = `translate(${x.toFixed(1)}px,${(y - 11).toFixed(1)}px) rotate(${(-8 + t * 16).toFixed(1)}deg)`;
      }
    });

    if (!visible) return;
    parts.ribbonPath.style.strokeDashoffset = ((1 - clamp01(progress / 0.96)) * 1000).toFixed(1);
    const knot = rangeEase(progress, 0.945, 0.995);
    parts.ribbonEndBow.style.opacity = knot.toFixed(3);
    parts.ribbonEndBow.style.transform = `translate(1152px,58px) scale(${(0.85 + knot * 0.15).toFixed(3)})`;
  }

  function revealCpRows(items, progress, active) {
    items.forEach((el, index) => {
      const start = 0.06 + index * 0.21;
      const entry = rangeEase(progress, start, start + 0.19);
      paintCpLayer(el, entry, active && entry > 0.65);
      el.style.translate = `0 ${((1 - entry) * 12).toFixed(1)}px`;
    });
  }

  function paintCpDelivery(parts, progress, active) {
    const compact = cpCompact();
    const boundaries = compact ? [0,.365,.685,1] : [0,.252,.512,.77,1];
    const lastMoment = boundaries.length-2;
    const moment = boundaries.findLastIndex((value, idx) => idx <= lastMoment && progress >= value);
    parts.moments.forEach((el, idx) => {
      const start = boundaries[idx];
      const end = boundaries[idx + 1];
      const fadeIn = idx === 0 ? 1 : rangeEase(progress, start - 0.013, start + 0.043);
      const fadeOut = idx >= lastMoment ? 0 : rangeEase(progress, end - 0.043, end + 0.013);
      const selected = idx === moment;
      const alpha = selected ? 0.83 + 0.17 * fadeIn * (1 - fadeOut) : 0;
      paintCpLayer(el, alpha, active && idx === moment);
      el.style.clipPath = `inset(0 ${(fadeOut * 3).toFixed(1)}% 0 ${((1 - fadeIn) * 3).toFixed(1)}%)`;
      if (idx === 0) parts.mapCopy.style.visibility = active && selected ? "visible" : "hidden";
    });

    if (moment === 0) {
      const signature = rangeEase(progress, 0.014, 0.225);
      parts.sigRoute.style.strokeDashoffset = ((1 - signature) * 1000).toFixed(1);
      parts.mapZone.style.opacity = (0.35 + 0.65 * signature).toFixed(3);
      parts.mapZone.style.transform = `scale(${(0.74 + 0.26 * signature).toFixed(3)})`;
      parts.mapPin.style.opacity = (0.8 + 0.2 * rangeEase(progress, 0, 0.055)).toFixed(3);
      parts.zamora.style.opacity = rangeEase(signature, 0.55, 0.68).toFixed(3);
      parts.jacona.style.opacity = rangeEase(signature, 0.94, 0.998).toFixed(3);
    }
    if (moment === 1) {
      if (cpPhone()) {
        parts.odoTrack.style.transform = "";
        revealCpRows(parts.odoItems, (progress - boundaries[1]) / (boundaries[2] - boundaries[1]), active);
      } else {
        const roll = compact ? rangeEase(progress, .50, .60) : rangeEase(progress, .365, .441);
        parts.odoTrack.style.transform = `translate3d(0,${(-50 * roll).toFixed(2)}%,0)`;
        for (const item of parts.odoItems) {
          paintCpLayer(item, 1, active);
          item.style.translate = "";
        }
      }
    }
    if (moment === 3) {
      // Errores de la tanda 2 (Ignacio, 8 dic): sin la foto (K-05 C) «Dónde y cuándo» entraba de golpe. Ahora tiene su
      // secuencia como los otros tres momentos: la dirección sube como las palabras de «Paga como prefieras», y luego
      // llegan el horario y «Cómo llegar», escalonados con el scroll.
      const tramos = [[0.77, 0.83], [0.8, 0.86], [0.83, 0.89]];
      parts.storeSteps.forEach((el, idx) => {
        const [a, b] = tramos[Math.min(idx, tramos.length - 1)];
        const enter = rangeEase(progress, a, b);
        el.style.opacity = enter.toFixed(3);
        el.style.transform = `translate3d(0,${(22 * (1 - enter)).toFixed(1)}px,0)`;
      });
    }
    if (moment !== 2) return;
    const local = clamp01((progress - boundaries[2]) / (boundaries[3] - boundaries[2]));
    if (cpPhone()) {
      for (const item of parts.payWords) item.firstElementChild.style.transform = "";
      revealCpRows(parts.payWords, local, active);
      parts.goldLine.style.opacity = rangeEase(local, .66, .83).toFixed(3);
      return;
    }
    const payment = compact ? 0.512 + local * .258 : progress;
    const changes = [0.593, 0.674];
    const word = payment < changes[0] ? 0 : payment < changes[1] ? 1 : 2;
    parts.payWords.forEach((el, idx) => {
      el.style.translate = "";
      const enter = idx === 0 ? rangeEase(payment, 0.511, 0.548) : rangeEase(payment, changes[idx - 1] - 0.008, changes[idx - 1] + 0.033);
      const exit = idx === 2 ? 0 : rangeEase(payment, changes[idx] - 0.029, changes[idx] + 0.004);
      const selected = idx === word;
      paintCpLayer(el, selected ? 0.72 + 0.28 * enter * (1 - exit) : 0, active && selected);
      el.firstElementChild.style.transform = `translate3d(0,${(31 * (1 - enter - exit)).toFixed(1)}%,0)`;
    });
    parts.goldLine.style.opacity = rangeEase(payment, 0.698, 0.735).toFixed(3);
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
      activateViewDOM(targetView, resolvedFocus, { animateEntry: false });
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

    curtainTimers.push(
      window.setTimeout(() => {
        if (!pendingTransition) return;
        // Rendimiento (21 dic): la cortina tapa toda la página; la tinta cambia de golpe debajo. Antes cruzaba en 520 ms y
        // recalculaba cada texto en cada cuadro sin que se viera.
        const root = document.documentElement;
        root.setAttribute("data-cortina-corte", "");
        activateViewDOM(pendingTransition.targetView, pendingTransition.focusTarget, { animateEntry: false });
        pendingTransition = null;
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => root.removeAttribute("data-cortina-corte")));
      }, cortinaMs(440))
    );

    curtainTimers.push(
      window.setTimeout(() => {
        const targetEl = document.getElementById(`view-${targetView}`);
        runEnteringAnimation(targetEl);
      }, cortinaMs(1000))
    );

    curtainTimers.push(
      window.setTimeout(() => {
        curtainEl.classList.remove("is-running");
        stopCurtainSkySync();
        if (curtainPetals) curtainPetals.replaceChildren();
        isTransitioning = false;
        stepScrollScrub();
      }, cortinaMs(1230))
    );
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

  function bindLookbookTiles(rootEl) {
    const grid = rootEl.querySelector("#feed-grid");
    if (!grid || grid.dataset.feedGridBound === "1") return;
    grid.dataset.feedGridBound = "1";

    let activeCard = null;
    let cardRect = null;
    let cardScrollY = 0;
    let glowRaf = 0;
    let lastX = 0;
    let lastY = 0;

    grid.addEventListener("pointerdown", (event) => {
      if (event.target instanceof Element && event.target.closest(".ig-embed-card a")) {
        appApi().playSound("petalo");
      }
    }, { passive: true });

    grid.addEventListener("click", (event) => {
      const link = event.target instanceof Element ? event.target.closest(".ig-embed-card a") : null;
      if (!link) return;
      appApi().playSound("liston");
      appApi().launchWhatsAppPetal(link);
    });

    grid.addEventListener("pointermove", (event) => {
      if (!appApi().hasFinePointer() || appApi().prefersReducedMotion() || event.pointerType !== "mouse") return;
      const card = event.target instanceof Element ? event.target.closest(".ig-embed-card") : null;
      if (!card) { activeCard = null; cardRect = null; return; }
      if (card !== activeCard || !cardRect || cardScrollY !== window.scrollY) {
        activeCard = card;
        cardRect = card.getBoundingClientRect();
        cardScrollY = window.scrollY;
      }
      lastX = event.clientX;
      lastY = event.clientY;
      if (!glowRaf) {
        glowRaf = window.requestAnimationFrame(() => {
          glowRaf = 0;
          if (!activeCard || !cardRect || cardRect.width <= 0 || cardRect.height <= 0) return;
          const gx = ((lastX - cardRect.left) / cardRect.width) * 100;
          const gy = ((lastY - cardRect.top) / cardRect.height) * 100;
          activeCard.style.setProperty("--gx", `${gx.toFixed(1)}%`);
          activeCard.style.setProperty("--gy", `${gy.toFixed(1)}%`);
        });
      }
    }, { passive: true });

    grid.addEventListener("pointerleave", () => {
      if (glowRaf) { window.cancelAnimationFrame(glowRaf); glowRaf = 0; }
      activeCard = null;
      cardRect = null;
    }, { passive: true });
  }

  function bindComoPedirKeyboard(root) {
    const sticky = root.querySelector(".cp-master-sticky");
    const heroActions = [...root.querySelectorAll(".cp-s1-actions a")];
    const stepTitle = root.querySelector("#guia-pasos-titulo");
    const stepButtons = [...root.querySelectorAll("[data-jump-step]")];
    const moments = [...root.querySelectorAll(".cp-s3-moment h3")];
    const addressActions = [...root.querySelectorAll(".cp-s3-actions a")];
    const mapAction = root.querySelector(".r3-entrega-mapa");
    const faqTitle = root.querySelector("#cp-faq-title");
    const firstQuestion = root.querySelector(".policy-faq-summary");
    const momentPositions = [0.204, 0.43, 0.725, 0.887];
    const destinations = new Map([
      ...heroActions.map((el) => [el, 0]),
      [stepTitle, CP_SEGMENTS.s2.holdG],
      ...moments.map((el, idx) => [el, sceneG("s3", momentPositions[idx])]),
      ...addressActions.map((el) => [el, sceneG("s3", 0.887)]),
      [mapAction, sceneG("s3", 0.31)]
    ]);

    function focusScene(el) {
      const g = destinations.get(el);
      if (g !== undefined) scrollToGlobalG(g, true);
      else if (el === faqTitle) {
        cancelComoPedirSnap();
        faqTitle.scrollIntoView({ behavior: "instant", block: "start" });
      }
      el.focus({ preventScroll: true });
    }

    stepButtons.forEach((button, idx) => {
      button.addEventListener("click", (event) => {
        appApi().playSound("viaje-tarjeta", { tag: "salto-viaje" });
        scrollToGlobalG(sceneG("s2", CP_STEP_HOLDS[idx]), event.detail === 0);
      });
    });

    root.addEventListener("focusin", (event) => {
      if (cpStatic() || !cpCache) return;
      const el = event.target;
      if (el.closest(".cp-layer-s1") && cpCache.progress.p1 > 0.05) {
        scrollToGlobalG(0, true);
      }
      if (el.closest(".cp-s3-actions") && cpCache.progress.p3 < 0.83) {
        scrollToGlobalG(sceneG("s3", 0.887), true);
      }
      el.closest(".policy-group")?.classList.add("is-in-view");
    });

    const forward = new Map([
      [heroActions.at(-1), stepTitle],
      [stepButtons.at(-1), moments[0]],
      [moments[0], moments[1]],
      [moments[1], moments[2]],
      [moments[2], moments[3]],
      [addressActions.at(-1), faqTitle],
      [mapAction, moments[1]]
    ]);
    const backward = new Map([
      [stepTitle, heroActions.at(-1)],
      [moments[0], stepButtons.at(-1)],
      [moments[1], moments[0]],
      [moments[2], moments[1]],
      [moments[3], moments[2]],
      [faqTitle, addressActions.at(-1)],
      [mapAction, moments[0]],
      [firstQuestion, faqTitle]
    ]);

    root.addEventListener("keydown", (event) => {
      if (cpStatic()) return;
      const stops = event.target === moments[1] ? CP_MOMENT_HOLDS.slice(1, 3)
        : event.target === moments[2] ? (cpCompact() ? CP_COMPACT_PAYMENT_HOLDS : CP_MOMENT_HOLDS.slice(3, 6)) : null;
      if (stops && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
        const current = stops.reduce((nearest, p, idx) =>
          Math.abs(p - cpCache.progress.p3) < Math.abs(stops[nearest] - cpCache.progress.p3) ? idx : nearest, 0);
        const next = Math.max(0, Math.min(stops.length - 1, current + (event.key === "ArrowRight" ? 1 : -1)));
        event.preventDefault();
        scrollToGlobalG(sceneG("s3", stops[next]), true);
        event.target.focus({ preventScroll: true });
        return;
      }
      if (event.key !== "Tab") return;
      let destination = (event.shiftKey ? backward : forward).get(event.target);
      if (cpCompact()) {
        if (!event.shiftKey && event.target === moments[0]) destination = mapAction;
        if (!event.shiftKey && event.target === moments[2]) destination = faqTitle;
        if (event.shiftKey && event.target === moments[1]) destination = mapAction;
        if (event.shiftKey && event.target === faqTitle) destination = moments[2];
      }
      if (!event.shiftKey && event.target === faqTitle) destination = firstQuestion;
      if (event.target === sticky) {
        const timeline = cpCache.drawnG * CP_GUIDE_END;
        destination = timeline < 0.202 ? (cpCache.progress.p1 < 0.15 ? heroActions[0] : stepTitle)
          : timeline < 0.526 ? stepTitle
          : moments[cpCache.s3Parts.moments.findIndex((el) => !el.inert)] ?? faqTitle;
      }
      if (!destination) return;
      event.preventDefault();
      focusScene(destination);
    });
  }

  function bindSubViewInteractions(rootEl) {
    const isOrderGuide = rootEl.id === "view-como-pedir";
    rootEl.querySelectorAll("[data-whatsapp-cta]").forEach((link) => {
      let cue = "liston";
      if (isOrderGuide && link.closest(".cp-step-slide")) cue = "viaje-tarjeta";
      if (isOrderGuide && link.closest(".cp-s3-actions")) cue = "entrega-mapa";
      link.addEventListener("click", (event) => {
        appApi().playSound(cue, { tag: "whatsapp-cta" });
        appApi().launchWhatsAppPetal(event.currentTarget);
      });
    });

    rootEl.querySelectorAll(".toc-link[href^='#']").forEach((link) => {
      link.addEventListener("click", (event) => {
        // Revisión adversarial C-09: Ctrl/Cmd/Mayús/Alt+clic o botón no primario quedan en manos del navegador.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
        const href = link.getAttribute("href");
        const toPolicies = isOrderGuide && href === "#politicas-oficiales";
        // «Ver los cuatro pasos»: recorre la escena completa hasta el primer paso, así el ramo se envuelve en el camino.
        const toSteps = isOrderGuide && href === "#pasos-reserva";
        if (toSteps && !cpStatic()) {
          event.preventDefault();
          appApi().playSound("roce");
          scrollToGlobalG(CP_FOCUS_POINTS["#pasos-reserva"], event.detail === 0);
          if (event.detail === 0) rootEl.querySelector("#guia-pasos-titulo")?.focus({ preventScroll: true });
          return;
        }
        const dest = rootEl.querySelector(cpTarget(href)) || document.querySelector(href);
        if (dest) {
          event.preventDefault();
          appApi().playSound(toPolicies ? "politicas-folio" : "roce");
          if (toPolicies) cancelComoPedirSnap();
          dest.scrollIntoView({ behavior: event.detail === 0 || appApi().prefersReducedMotion() ? "instant" : "smooth", block: "start" });
          // Revisión adversarial C-02: con teclado el foco también llega al destino en movimiento reducido.
          if (event.detail === 0) {
            const titulo = toSteps ? "#guia-pasos-titulo" : toPolicies ? "#cp-faq-title" : "";
            if (titulo) rootEl.querySelector(titulo)?.focus({ preventScroll: true });
          }
        }
      });
    });

    if (isOrderGuide) bindComoPedirKeyboard(rootEl);

    // Acordeones de Políticas (FAQ + política completa)
    const supportsDetailsHeight =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("interpolate-size", "allow-keywords") &&
      CSS.supports("selector(::details-content)");
    const detailsAnimMap = new WeakMap();

    rootEl.querySelectorAll(".policy-faq, .full-policy-drawer").forEach((details) => {
      details.addEventListener("toggle", () => {
        appApi().playSound("politicas-folio", { tag: "acordeon-politicas" });
      });
      if (supportsDetailsHeight) return;

      const summary = details.querySelector(":scope > summary");
      if (!summary) return;
      summary.addEventListener("click", (ev) => {
        if (appApi().prefersReducedMotion() || typeof details.animate !== "function") return;
        ev.preventDefault();
        const prev = detailsAnimMap.get(details);
        if (prev) prev.cancel();

        const startH = details.offsetHeight;
        details.style.overflow = "clip";
        if (!details.open) {
          details.open = true;
          const endH = details.offsetHeight;
          const anim = details.animate(
            [{ height: `${startH}px` }, { height: `${endH}px` }],
            { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
          detailsAnimMap.set(details, anim);
          anim.onfinish = () => {
            details.style.overflow = "";
            detailsAnimMap.delete(details);
          };
        } else {
          const endH = summary.offsetHeight;
          const anim = details.animate(
            [{ height: `${startH}px` }, { height: `${endH}px` }],
            { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
          detailsAnimMap.set(details, anim);
          anim.onfinish = () => {
            details.open = false;
            details.style.overflow = "";
            detailsAnimMap.delete(details);
          };
        }
      });
    });

    // Reseñas: Mazo deslizable + resorte elástico + Galería de las 15 capturas
    const deckEl = rootEl.querySelector("#polaroid-deck");
    const deckPrevBtn = rootEl.querySelector("#deck-prev");
    const deckNextBtn = rootEl.querySelector("#deck-next");
    if (deckEl) {
      const nativeTouch = matchMedia("(pointer: coarse)").matches;
      const deckCtrl = nativeTouch ? null : attachElasticCarousel(deckEl, {
        snapToCard: true,
        tiltCards: true,
        maxPull: 48
      });
      deckEl.classList.toggle("is-native-touch", nativeTouch);

      function stepReview(direction) {
        if (deckCtrl) return deckCtrl.stepBy(direction);

        // El navegador maneja el gesto y el snap. Las flechas miden el mazo visible en cada toque.
        const cards = Array.from(deckEl.children);
        if (!cards.length) return;
        const first = cards[0].offsetLeft;
        const end = deckEl.scrollWidth - deckEl.clientWidth;
        const left = deckEl.scrollLeft;
        const stops = cards.map(card => Math.min(end, card.offsetLeft - first));
        const next = direction > 0
          ? stops.find(stop => stop > left + 2)
          : stops.reverse().find(stop => stop < left - 2);
        if (next !== undefined) deckEl.scrollLeft = next;
      }
      if (deckPrevBtn) {
        deckPrevBtn.addEventListener("click", () => {
          appApi().playSound("roce");
          stepReview(-1);
        });
      }
      if (deckNextBtn) {
        deckNextBtn.addEventListener("click", () => {
          appApi().playSound("roce");
          stepReview(1);
        });
      }
      deckEl.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          appApi().playSound("roce");
          stepReview(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          appApi().playSound("roce");
          stepReview(1);
        }
      });
    }

    const highlightsRailEl = rootEl.querySelector(".highlights-rail");
    if (highlightsRailEl) {
      attachElasticCarousel(highlightsRailEl, {
        snapToCard: false,
        tiltCards: false,
        maxPull: 42
      });
    }

    const marqueeToggle = rootEl.querySelector("#marquee-toggle");
    if (marqueeToggle) {
      marqueeToggle.addEventListener("click", () => {
        const pausada = marqueeToggle.closest(".dual-marquee").classList.toggle("is-paused");
        marqueeToggle.setAttribute("aria-label", pausada ? "Mover las frases" : "Pausar las frases");
      });
    }

    const toggleAllRevBtn = rootEl.querySelector("#toggle-all-reviews");
    const allGalleryEl = rootEl.querySelector("#reviews-all-gallery");
    if (toggleAllRevBtn && allGalleryEl) {
      toggleAllRevBtn.addEventListener("click", () => {
        const willOpen = allGalleryEl.hidden;
        if (willOpen && !allGalleryEl.childElementCount) {
          allGalleryEl.innerHTML = buildAllReviewThumbsHtml();
        }
        appApi().playSound("roce");
        allGalleryEl.hidden = !willOpen;
        toggleAllRevBtn.setAttribute("aria-expanded", String(willOpen));
        toggleAllRevBtn.textContent = willOpen ? "Ocultar las 15 capturas" : "Ver las 15 capturas reales";
      });
    }

    rootEl.addEventListener("click", (event) => {
      const btn = event.target instanceof Element ? event.target.closest("[data-open-proof]") : null;
      if (btn) openProofDialog(btn.getAttribute("data-open-proof"), btn);
    });

    // Feed social (#redes)
    bindLookbookTiles(rootEl);

    const feedState = feedBrowsers.get(rootEl);
    const feedMore = rootEl.querySelector("#feed-more");
    if (feedState && feedMore) {
      const filters = [...rootEl.querySelectorAll("[data-feed-filter]")];
      feedMore.hidden = feedState.posts.length <= REDES_PAGE_SIZE;
      filters.forEach(button => {
        button.addEventListener("click", () => {
          const next = button.dataset.feedFilter;
          if (next === feedState.filter) return;
          appApi().playSound("roce");
          feedState.filter = next;
          feedState.limit = REDES_PAGE_SIZE;
          for (const item of filters) {
            item.classList.toggle("is-active", item === button);
            item.setAttribute("aria-pressed", String(item === button));
          }
          paintRedesPosts(rootEl);
        });
      });
      feedMore.addEventListener("click", event => {
        if (feedMore.hidden) return;
        feedState.limit += REDES_PAGE_SIZE;
        const first = paintRedesPosts(rootEl, {append: true});
        if (first && (event.detail === 0 || feedMore.hidden)) {
          first.tabIndex = -1;
          first.setAttribute("aria-label", first.querySelector("h3").textContent);
          first.focus({preventScroll: true});
        }
      });
    }

    rootEl.querySelectorAll(".highlight-story").forEach((item) => {
      item.addEventListener("click", () => appApi().playSound("roce"));
    });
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
    activateViewDOM(route.view, route.focus, { animateEntry: false });
  });

  paginaLista.then((pagina) => {
    if (!pagina) return;
    paginaPublicada = pagina;
    aplicarPaginaPublicada();
  });

  const initialRoute = resolveInitialRoute();
  if (initialRoute.view !== "home") {
    activateViewDOM(initialRoute.view, initialRoute.focus, { animateEntry: false });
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
