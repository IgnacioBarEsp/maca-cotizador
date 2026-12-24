/*
 * MACA D'tallitos florales — contenido de Cómo pedir, Reseñas, Redes y Nosotras (#663).
 * Solo datos y HTML de los apartados. landings.js lo pide al abrir el primero y conserva la navegación, la cortina y el
 * movimiento; así la portada no carga ni compila lo que todavía no se ve.
 */

window.MacaVistas = (base) => {
  "use strict";

  const {
    flecha, waUrl, LINKS, cacheComoPedirRefs, syncCpMode, totalRamosHtml, totalResenas, capturasReales, rutaImagenPagina, textoPagina,
    apiPaginaDatos, grupoPublicadoPagina, clamp01, ranuraSrc, ranuraSrcsetAttr, ranuraRespaldoAttr,
    cacheFounderStory, refreshFeedCardCache, requestScrubTick, enlaceSeguroPagina, entradasPorTipo,
    appApi, CP_SEGMENTS, sceneG, scrollToGlobalG, cancelComoPedirSnap, CP_STEP_HOLDS, cpStatic, CP_MOMENT_HOLDS,
    cpCompact, CP_COMPACT_PAYMENT_HOLDS, CP_GUIDE_END, CP_FOCUS_POINTS, cpTarget, attachElasticCarousel,
    openProofDialog, rangeEase, setCpInteractive, easeOutBack, paintCpLayer, cpPhone, revealCpRows
  } = base;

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

  // Reseñas de Mi página: ocupan el lugar de las del paquete en esta misma lista, así el apartado y el visor son los mismos.
  // La captura que no cambió (slug) conserva su encuadre, la respuesta de MACA y el nombre del ramo.
  const RESENAS_PAQUETE = new Map(REVIEWS_BY_ID);
  const REDES_RESENA = { whatsapp: "WhatsApp", instagram: "Instagram", facebook: "Facebook" };
  let resenasPublicadas = null;

  function usarResenasPublicadas(resenas) {
    resenasPublicadas = JSON.stringify(resenas);
    REVIEWS_DATA.splice(0, REVIEWS_DATA.length, ...resenas.map((dato, i) => {
      const paquete = RESENAS_PAQUETE.get(dato.slug);
      const channel = REDES_RESENA[dato.source] || "";
      return {
        id: dato.id || `publicada-${i}`,
        slug: paquete ? dato.slug : "",
        channel,
        img: paquete ? paquete.img : rutaImagenPagina(dato.foto),
        fit: paquete ? paquete.fit : "contain",
        pos: paquete ? paquete.pos : "center center",
        alt: dato.alt || "",
        bg: dato.background || (paquete ? paquete.bg : "#EFE5D8"),
        tag: dato.tag || "",
        quote: dato.quote ? (/^[«"“]/.test(dato.quote) ? dato.quote : `«${dato.quote}»`) : "",
        reply: paquete ? paquete.reply : "",
        context: paquete ? paquete.context.replace(` · ${paquete.channel}`, channel ? ` · ${channel}` : "") : ""
      };
    }));
    REVIEWS_BY_ID.clear();
    REVIEWS_INDEX_BY_ID.clear();
    REVIEWS_DATA.forEach((rev, i) => { REVIEWS_BY_ID.set(rev.id, rev); REVIEWS_INDEX_BY_ID.set(rev.id, i); });
  }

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

  function originNetworkIcon(channel) {
    if (String(channel).toLowerCase() === "facebook") return socialNetworkIcon("facebook");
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
                <p class="r3-seguimiento"><a class="cp-text-link" href="/seguimiento">Consultar estado de tu pedido</a></p>
              </div>

              <div class="cp-s1-stage" aria-hidden="true">
                <div class="cp-gift-cluster">
                  <div class="cp-gift-halo"></div>
                  <div class="cp-gift-layer cp-gift-back">${buildMacaGiftBoxBackSvg()}</div>
                  <div class="cp-gift-layer cp-gift-bouquet">
                    <img src="assets/ramos-norm/frida-v2.webp" alt="" width="720" height="720" fetchpriority="high" decoding="async">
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
            <a class="cp-text-link" href="/seguimiento">Consultar estado de tu pedido ${flecha("derecha")}</a>
          </aside>
        </div>
      </section>

      <section class="chapter-next" aria-label="Siguiente apartado">
        <div class="container chapter-next-grid">
          <button type="button" class="chapter-next-link" data-switch-view="resenas">
            <span>
              <span class="chapter-next-kicker" data-total-capturas>${capturasReales(totalResenas())}</span>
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

  // Lo que escribió una persona («Compra online = fácil», «javascript: …») no es código, pero la regla de Trusted Types de
  // index.html rechazaría el apartado entero al verlo dentro de un atributo: «=» y «:» van como entidad y se leen igual.
  const textoResena = (value) => escapeHtml(value).replace(/=/g, "&#61;").replace(/:/g, "&#58;");
  const nombreResena = (rev) => textoResena(rev.tag || "reseña de cliente") + (rev.channel ? ` (${rev.channel})` : "");
  const origenResenaHtml = (rev, texto) => rev.channel || texto
    ? `<span class="origin-inline">${rev.channel ? originNetworkIcon(rev.channel) : ""}<span>${texto}</span></span>`
    : "";
  const imagenResenaHtml = (rev, alt, extra) => `<img src="${rev.img}" alt="${textoResena(rev.alt || alt)}"${rev.img.startsWith("/datos/") ? ' data-respaldo117=""' : ""} ${extra} decoding="async">`;

  function buildAllReviewThumbsHtml() {
    return REVIEWS_DATA.map((rev) => `
      <button
        type="button"
        class="all-proof-thumb"
        data-open-proof="${rev.id}"
        aria-label="Abrir captura ${nombreResena(rev)}"
      >
        ${imagenResenaHtml(rev, rev.tag, 'loading="lazy"')}
        ${origenResenaHtml(rev, textoResena(rev.tag))}
      </button>
    `).join("");
  }

  // Navegación del apartado.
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

  // Frases de la franja, con la reseña de la que salen: si el taller quita esa reseña o cambia lo que dice, su frase también se va.
  const FRASES_RESENAS = [
    [["r5", "No cualquiera atiende como ustedes"], ["r7", "Después de una semana siguen hermosas"], ["r3", "De Qro hasta Michoacán"], ["r14", "Con ese ya tengo el sí"]],
    [["r11", "Siempre con la mejor florería"], ["r16", "Las seguiré recomendando mil veces"]]
  ];

  function frasesResenas() {
    const sigue = ([slug, frase]) => REVIEWS_DATA.some((rev) => (rev.slug || rev.id) === slug && rev.quote.toLowerCase().includes(frase.toLowerCase()));
    const [citas, otras] = FRASES_RESENAS.map((frases) => frases.filter(sigue).map(([, frase]) => frase));
    const line1 = citas.map((frase) => `«${frase}»`);
    const dichas = [...citas, ...otras].map((frase) => frase.toLowerCase());
    for (const rev of REVIEWS_DATA) {
      if (line1.length >= FRASES_RESENAS[0].length) break;
      if (rev.quote && rev.quote.length <= 60 && !dichas.some((frase) => rev.quote.toLowerCase().includes(frase))) line1.push(rev.quote);
    }
    const line2 = [capturasReales(REVIEWS_DATA.length), ...otras, "Historial de compras para descuentos"];
    // Una franja corta se repite hasta llenar el ancho; sin frases no se dibuja.
    const llena = (frases) => { while (frases.length && frases.length < 4) frases.push(...frases); return frases; };
    return [llena(line1), llena(line2)];
  }

  // Lo publicado llegó con el apartado ya armado: se vuelve a armar con sus reseñas, una sola vez por respuesta. Con una
  // captura abierta se espera a que la cierren; quien ya estaba ahí conserva su lugar, su galería abierta y su foco.
  function renderResenasPublicadas(container, resenas) {
    if (resenasPublicadas === JSON.stringify(resenas)) return;
    const visor = document.getElementById("proof-dialog");
    if (visor?.open) {
      visor.addEventListener("close", () => renderResenasPublicadas(container, resenas), { once: true });
      return;
    }
    const foco = container.contains(document.activeElement) ? document.activeElement.id : null;
    const galeria = container.querySelector('#toggle-all-reviews[aria-expanded="true"]');
    // Sin esto, el navegador recorre la página al cambiar lo que está a la vista.
    const raiz = document.documentElement;
    raiz.style.overflowAnchor = "none";
    setTimeout(() => { raiz.style.overflowAnchor = ""; }, 400);
    renderResenasView(container);
    bindResenas(container);
    if (galeria) container.querySelector("#toggle-all-reviews")?.dispatchEvent(new CustomEvent("abrir"));
    if (foco !== null) {
      const destino = (foco && document.getElementById(foco)) || document.getElementById("polaroid-deck") || container.querySelector("h1");
      if (destino.tagName === "H1") destino.tabIndex = -1;
      destino.focus({ preventScroll: true });
    }
  }

  function renderResenasView(container) {
    const publicadas = base.paginaPublicada && base.paginaPublicada.resenas;
    if (Array.isArray(publicadas) && (publicadas.length > 0 || grupoPublicadoPagina("resenas"))) usarResenasPublicadas(publicadas);

    const [line1, line2] = frasesResenas();
    const html1 = [...line1, ...line1].map((t) => `<span class="marquee-item">${textoResena(t)}<span class="marquee-sep" aria-hidden="true">✦</span></span>`).join("");
    const html2 = [...line2, ...line2].map((t) => `<span class="marquee-item is-gold">${textoResena(t)}<span class="marquee-sep" aria-hidden="true">·</span></span>`).join("");

    // Lo publicado trae primero la destacada; las seis siguientes van en el mazo.
    const total = REVIEWS_DATA.length;
    const featured = resenasPublicadas ? REVIEWS_DATA[0] : REVIEWS_BY_ID.get("r5");
    const deckReviews = resenasPublicadas
      ? REVIEWS_DATA.slice(1, 1 + DECK_REVIEW_IDS.length)
      : DECK_REVIEW_IDS.map((id) => REVIEWS_BY_ID.get(id)).filter(Boolean);

    const deckHtml = deckReviews.map((rev) => `
      <article class="deck-polaroid">
        <button
          type="button"
          class="review-proof-btn"
          data-open-proof="${rev.id}"
          aria-label="Ampliar captura de ${nombreResena(rev)}"
        >
          <span class="review-proof-window" style="background-color: ${rev.bg}">
            ${imagenResenaHtml(rev, `Reseña real${rev.tag ? `: ${rev.tag}` : ""}`, `class="is-${rev.fit}" style="object-position: ${rev.pos}" loading="lazy"`)}
          </span>
        </button>
        ${rev.channel || rev.tag ? `<div class="deck-meta-row">
          ${origenResenaHtml(rev, rev.channel)}
          ${rev.tag ? `<span class="review-context">${textoResena(rev.tag)}</span>` : ""}
        </div>` : ""}
        ${rev.quote ? `<blockquote class="review-quote">${textoResena(rev.quote)}</blockquote>` : ""}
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

          ${featured ? `<div class="spotlight-split">
            <div class="spotlight-polaroid-trigger">
              <button type="button" class="review-proof-btn" data-open-proof="${featured.id}" aria-label="Abrir captura destacada${featured.channel ? ` (${featured.channel})` : ""}">
                <span class="review-proof-window" style="background-color: ${featured.bg}">
                  ${imagenResenaHtml(featured, `Captura destacada${featured.tag ? `: ${featured.tag}` : ""}`, `class="is-${featured.fit}" style="object-position: ${featured.pos}" fetchpriority="high"`)}
                </span>
              </button>
            </div>
            <div class="spotlight-copy">
              ${origenResenaHtml(featured, `${featured.channel ? `${featured.channel} · ` : ""}Reseña destacada`)}
              ${featured.quote ? `<blockquote>${textoResena(featured.quote)}</blockquote>` : ""}
              ${featured.context || featured.tag ? `<p class="spotlight-meta">${textoResena(featured.context || featured.tag)}</p>` : ""}
            </div>
          </div>` : ""}
        </div>

        ${total ? `<div class="dual-marquee">
          <div class="marquee-lanes" aria-hidden="true">
            ${html1 ? `<div class="marquee-lane is-forward">${html1}</div>` : ""}
            <div class="marquee-lane is-reverse">${html2}</div>
          </div>
          <!-- WCAG 2.2.2 (#259): la franja se pausa con toque, ratón o teclado. -->
          <button type="button" id="marquee-toggle" class="marquee-toggle" aria-label="Pausar las frases">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
              <g class="marquee-toggle-pausa"><line x1="9" y1="6" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="18"/></g>
              <path class="marquee-toggle-seguir" d="M9 6l9 6-9 6z"/>
            </svg>
          </button>
        </div>` : ""}
      </section>

      ${deckReviews.length ? `<section class="section" aria-labelledby="resenas-mazo-titulo" data-resenas-paquete>
        <div class="container">
          <div class="deck-header">
            <div>
              <h2 id="resenas-mazo-titulo" class="deck-heading">Mazo de polaroids</h2>
              <p class="deck-sub">${deckReviews.length === 1 ? "1 seleccionada" : `${deckReviews.length} seleccionadas`}</p>
            </div>
            ${deckReviews.length > 1 ? `<div class="deck-nav" role="group" aria-label="Mover mazo de reseñas">
              <button type="button" id="deck-prev" class="viewer-ctrl-btn" aria-label="Reseña anterior">${flecha("izquierda", true)}</button>
              <button type="button" id="deck-next" class="viewer-ctrl-btn" aria-label="Siguiente reseña">${flecha("derecha", true)}</button>
            </div>` : ""}
          </div>

          <div class="elastic-viewport">
            <div id="polaroid-deck" class="polaroid-deck" tabindex="0" aria-label="Carrusel horizontal de reseñas">${deckHtml}</div>
          </div>

          <div class="reviews-all-footer">
            ${total > deckReviews.length + 1 ? `<button type="button" id="toggle-all-reviews" class="btn-secondary" aria-expanded="false" aria-controls="reviews-all-gallery">
              Ver las ${capturasReales(total)}
            </button>` : ""}
            <p class="reviews-privacy-note">Capturas recortadas para cuidar la privacidad.</p>
          </div>

          <div id="reviews-all-gallery" class="reviews-all-gallery" hidden></div>
        </div>
      </section>` : total ? `<div class="container reviews-all-footer">
        <p class="reviews-privacy-note">Capturas recortadas para cuidar la privacidad.</p>
      </div>` : ""}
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
    if (red === "tiktok") return REDES_MACA_ICONO_TIKTOK.replace('width="24" height="24"', 'width="14" height="14"');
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

  // Desde que se pide algo a Meta, la nota de cookies se queda, aunque lo publicado ya no traiga vistas previas.
  let metaPedida = false;

  function ensureInstagramEmbeds() {
    metaPedida = true;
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
      initFeedLoading(grid);
      if (grid.querySelector(".instagram-media")) ensureInstagramEmbeds();
      // La nota de cookies solo si alguna tarjeta carga su vista previa de Meta, o si ya se había pedido una.
      const nota = container.querySelector(".redes-privacidad");
      if (nota) nota.hidden = !metaPedida && !grid.querySelector(".ig-embed-stage[data-embed-red]");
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

  // Una publicación de Mi página usa la misma tarjeta que las de siempre: su vista previa oficial o, si el taller le puso
  // foto, la foto en ese mismo marco. Las que ya venían en la página conservan su tipo («Carrusel», «Foto», «Reel»).
  function entradaAPostPublicada(entrada) {
    const url = entrada.enlace || "";
    const deSiempre = FEED_FALLBACK.find((post) => enlaceSeguroPagina(post.url) === url);
    const red = /^https:\/\/(?:www|vm|vt)\.tiktok\.com\//.test(url) ? "tiktok" : /^https:\/\/www\.facebook\.com\//.test(url) ? "facebook" : "instagram";
    const esVideo = /\/(?:reel|videos?|watch|share\/[rv])\//.test(url) || /^https:\/\/v[mt]\./.test(url);
    return {
      id: entrada.id,
      tipo: deSiempre ? deSiempre.tipo : esVideo ? (red === "tiktok" ? "Video" : "Reel") : "Publicación",
      red,
      categoria: deSiempre ? deSiempre.categoria : esVideo ? "reels" : "ramos",
      fecha: entrada.fecha,
      titulo: entrada.titulo,
      texto: entrada.texto || "",
      fotos: entrada.fotos || (entrada.foto ? [entrada.foto] : []),
      url,
      // Meta no incrusta los enlaces cortos de «Compartir» y la página no carga nada de TikTok: esas van con su foto.
      sinVista: red === "tiktok" || /\/share\//.test(url),
      publicado: true
    };
  }

  // Tarjeta de una entrada publicada: todo el texto de la respuesta entra con textContent, nunca como HTML.
  function crearTarjetaPublicada(doc, post, indice) {
    const molde = doc.createElement("div");
    molde.innerHTML = buildInstagramEmbedCardsHtml([{ ...post, titulo: "", texto: "" }], indice);
    const article = molde.firstElementChild;
    const api = apiPaginaDatos();
    textoPagina(article.querySelector(".ig-card-summary h3"), post.titulo);
    article.querySelector("iframe")?.setAttribute("title", `${post.titulo} — Facebook`);
    const enlace = article.querySelector(".ig-fallback-cta .sr-only");
    if (enlace) textoPagina(enlace, `: ${post.titulo}`);
    const texto = article.querySelector(".ig-card-summary p");
    if (post.texto) texto.replaceWith(...api.crearTexto(doc, post.texto, ""));
    else texto.remove();
    const marco = article.querySelector('[data-embed-formato="foto"]');
    if (marco) api.llenarMarco(doc, marco, post.fotos, post.titulo);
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
      const red = isFb || post.red === "tiktok" ? post.red : "instagram";
      const networkLabel = isFb ? "Facebook" : red === "tiktok" ? "TikTok" : "Instagram";
      const permalink = red === "tiktok" ? String(post.url) : cleanSocialPermalink(post.url, red);
      const fechaLabel = formatPostDate(post.fecha);
      const tipoLabel = post.tipo || "Post";
      const cat = post.categoria || (tipoLabel.toLowerCase() === "reel" ? "reels" : "ramos");
      const fallbackText = post.texto || post.caption || "";
      const fbPluginSrc = `https://www.facebook.com/plugins/post.php?href=${encodeURIComponent(permalink)}&show_text=true&width=350`;

      const stageMarkup = post.fotos?.length
        ? '<div class="ig-embed-stage" data-embed-formato="foto"></div>'
        : post.sinVista
        ? ""
        : isFb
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

  // Filtros de Redes: siempre los de la página (K-12 B). Si con Mi página todo es del mismo tipo, sobran y no salen.
  function ajustarFiltrosRedes(container) {
    const state = feedBrowsers.get(container);
    const botones = [...container.querySelectorAll("[data-feed-filter]")];
    if (!state || botones.length === 0) return;
    state.filter = "todas";
    botones.forEach((boton) => {
      const activo = boton.dataset.feedFilter === "todas";
      boton.classList.toggle("is-active", activo);
      boton.setAttribute("aria-pressed", String(activo));
    });
    botones[0].closest(".underline-tabs").hidden = ["fotos", "videos"].some((tipo) => postsForFilter(state.posts, tipo).length === 0);
    container.querySelector("#feed-grid")?.classList.toggle("es-de-mi-pagina", state.publicadas);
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
              <button type="button" class="highlight-story" data-switch-view="resenas"${totalResenas() ? "" : " hidden"}>
                <span class="highlight-ring" aria-hidden="true"><span class="highlight-inner" data-total-clientes>${totalResenas()}</span></span>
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

          <div id="feed-grid" class="ig-embeds-grid${publicadas ? " es-de-mi-pagina" : ""}" aria-busy="true">${gridInicial}</div>

          <div class="redes-feed-more">
            <button class="btn-secondary" type="button" id="feed-more" aria-controls="feed-grid" hidden>Ver más publicaciones</button>
          </div>

          <div class="redes-more-bar">
            <p class="redes-sigue">Para ver más publicaciones, encuéntranos en ${REDES_MACA.map((r) => `<a href="${r.url}" target="_blank" rel="noopener noreferrer">${r.nombre}</a>`).join(" · ")}</p>
            <p class="redes-sigue redes-privacidad">Las publicaciones se cargan desde Instagram y Facebook, que pueden usar cookies.</p>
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

  /* ---------------- Interacciones internas de cada apartado ---------------- */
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
      if (cpStatic() || !base.cpCache) return;
      const el = event.target;
      if (el.closest(".cp-layer-s1") && base.cpCache.progress.p1 > 0.05) {
        scrollToGlobalG(0, true);
      }
      if (el.closest(".cp-s3-actions") && base.cpCache.progress.p3 < 0.83) {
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
          Math.abs(p - base.cpCache.progress.p3) < Math.abs(stops[nearest] - base.cpCache.progress.p3) ? idx : nearest, 0);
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
        const timeline = base.cpCache.drawnG * CP_GUIDE_END;
        destination = timeline < 0.202 ? (base.cpCache.progress.p1 < 0.15 ? heroActions[0] : stepTitle)
          : timeline < 0.526 ? stepTitle
          : moments[base.cpCache.s3Parts.moments.findIndex((el) => !el.inert)] ?? faqTitle;
      }
      if (!destination) return;
      event.preventDefault();
      focusScene(destination);
    });
  }

  // Reseñas: mazo deslizable con resorte elástico, franja de frases y galería con todas las capturas.
  function bindResenas(rootEl) {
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
      const alternar = (event) => {
        const willOpen = allGalleryEl.hidden;
        if (willOpen && !allGalleryEl.childElementCount) {
          allGalleryEl.innerHTML = buildAllReviewThumbsHtml();
        }
        if (event.type === "click") appApi().playSound("roce");
        allGalleryEl.hidden = !willOpen;
        toggleAllRevBtn.setAttribute("aria-expanded", String(willOpen));
        toggleAllRevBtn.textContent = willOpen ? `Ocultar las ${REVIEWS_DATA.length} capturas` : `Ver las ${capturasReales(REVIEWS_DATA.length)}`;
      };
      toggleAllRevBtn.addEventListener("click", alternar);
      toggleAllRevBtn.addEventListener("abrir", alternar);
    }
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

    bindResenas(rootEl);

    const highlightsRailEl = rootEl.querySelector(".highlights-rail");
    if (highlightsRailEl) {
      attachElasticCarousel(highlightsRailEl, {
        snapToCard: false,
        tiltCards: false,
        maxPull: 42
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

  /* ---------------- Escenas de Cómo pedir (el avance las pide desde landings.js) ---------------- */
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
    base.cpCache.studioLight.style.opacity = (0.45 + 0.55 * center).toFixed(3);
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
    parts.cluster.style.transform = `translate3d(${(base.cpCache.centerDx * center).toFixed(1)}px,${(base.cpCache.centerDy * center).toFixed(1)}px,0) scale(${(1 + growth).toFixed(4)})`;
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
    if (base.cpCache.lastStep !== step + 1) {
      base.cpCache.lastStep = step + 1;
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

  return {
    CP_ROUTE_POINTS, REVIEWS_DATA, REVIEWS_INDEX_BY_ID, REDES_MACA, renderComoPedirView, renderResenasView,
    renderNosotrasView, renderRedesView, entradaAPostPublicada, FEED_FALLBACK, initFeedLoading,
    ensureInstagramEmbeds, hydrateFeedFromJson, renderResenasPublicadas, feedBrowsers, sortRedesPosts,
    REDES_PAGE_SIZE, ajustarFiltrosRedes, paintRedesPosts, paintFounderInk,
    bindSubViewInteractions, paintCpGift, paintCpSteps, paintCpDelivery
  };
};
