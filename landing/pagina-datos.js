// Mi página (#565, tarea 3.2): lectura segura de /datos/pagina.json para la landing.
// Todo texto de la respuesta entra al DOM con textContent y nunca como HTML: un nombre, una descripción, un alt
// o una entrada con «<img onerror=…>» se ve como texto. app.js y landings.js comparten una sola lectura (cargarPagina
// sin opciones) y las reglas puras de aquí: combinar ramos, separar entradas por tipo y el respaldo de una imagen de
// /datos/img que no carga. Lo prueba product/shared/test/landing-pagina-datos.test.ts.
(function (raiz) {
  'use strict';

  var VERSION = 1;
  var LLAVE = /^[0-9a-f]{32}$/;
  var SLUG = /^[a-z0-9-]{1,60}$/;
  var GLB = /^assets\/3d-web-v2\/[a-z0-9-]{1,60}\.glb$/;
  var ID = /^[A-Za-z0-9_-]{1,64}$/;
  var FECHA = /^\d{4}-\d{2}-\d{2}$/;
  /** Un día que existe: «2026-02-31» no pasa. */
  function esFecha(valor) {
    if (typeof valor !== 'string' || !FECHA.test(valor)) return false;
    var dia = new Date(valor + 'T00:00:00Z');
    return !isNaN(dia) && dia.toISOString().slice(0, 10) === valor;
  }
  var RANURAS = ['retrato-1', 'retrato-2', 'las-dos', 'taller-1', 'taller-2', 'taller-3', 'taller-4'];
  // Los mismos largos que deja escribir el taller: nada de lo que guarda se queda fuera de la página.
  var MAX = { ramos: 200, tamanos: 11, resenas: 60, entradas: 60, fotos: 6, titulo: 100, blog: 6000, red: 1000, alt: 180, enlace: 450 };
  var MAX_CITA = 260;
  var MAX_MOTIVO = 40;
  var COLOR_FONDO = /^#[0-9A-Fa-f]{6}$/;
  var REDES_RESENA = ['whatsapp', 'instagram', 'facebook'];
  var RUTA_PAGINA = '/datos/pagina.json';
  var ESPERA_MS = 3000;
  // Capacidad validada del Worker v1.18: distingue un vacA-o intencional de un vacA-o heredado v1.17 tras rollback.
  var CAPACIDAD_RAMOS = 'bouquets-explicit-v118';
  // Tarjeta de un ramo publicado sin foto, o cuya foto no carga y no tiene una del paquete (está en Git).
  var RESPALDO_RAMO = 'assets/maca-wordmark-440.webp';
  var RUTA_IMAGEN = '/datos/img/';
  var RUTA_MODELO = '/datos/glb/';
  var lecturaCompartida = null;

  function esObjeto(valor) {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
  }

  /**
   * Señal canónica de la proyección pública: único contrato vigente `published`, un objeto con una clave booleana por
   * grupo (bouquets, reviews, blog, redes). Indica qué grupos guardó la florista, aunque hayan quedado vacíos a
   * propósito al ocultar o quitar su último elemento. Sin campo o con otra forma todo queda sin configurar: una
   * respuesta antigua sin `published` sigue mostrando sus entradas no vacías y, si vienen vacías, el paquete.
   */
  function capacidadesPagina(datos) {
    if (!esObjeto(datos) || !Array.isArray(datos.capabilities)) return [];
    return datos.capabilities.slice(0, 16).filter(function (capacidad) {
      return typeof capacidad === 'string' && /^[a-z0-9-]{1,64}$/.test(capacidad);
    });
  }

  function normalizarPublicado(datos, totalRamos) {
    var salida = { ramos: false, resenas: false, blog: false, redes: false };
    var bruto = esObjeto(datos) ? datos.published : null;
    if (!esObjeto(bruto)) return salida;
    var conRamos = typeof totalRamos === 'number'
      ? totalRamos > 0
      : (Array.isArray(datos.bouquets) && datos.bouquets.length > 0);
    salida.ramos = bruto.bouquets === true
      && (capacidadesPagina(datos).indexOf(CAPACIDAD_RAMOS) !== -1 || conRamos);
    salida.resenas = bruto.reviews === true;
    salida.blog = bruto.blog === true;
    salida.redes = bruto.redes === true;
    return salida;
  }

  /** ¿La respuesta publicada guardó este grupo? Acepta la página normalizada o la respuesta cruda. */
  function grupoPublicado(pagina, grupo) {
    if (!esObjeto(pagina)) return false;
    var nombre = grupo === 'bouquets' ? 'ramos' : grupo === 'reviews' ? 'resenas' : grupo;
    if (esObjeto(pagina.publicado)) return pagina.publicado[nombre] === true;
    if (!esObjeto(pagina.published)) return false;
    var claves = { ramos: 'bouquets', resenas: 'reviews', blog: 'blog', redes: 'redes' };
    if (pagina.published[claves[nombre] || nombre] !== true) return false;
    if (nombre !== 'ramos') return true;
    // Solo un Ramos vacA-o con la capacidad v1.18 (o con ramos visibles) es autoritativo; el v1.17 vacA-o cae al paquete.
    return capacidadesPagina(pagina).indexOf(CAPACIDAD_RAMOS) !== -1
      || (Array.isArray(pagina.bouquets) && pagina.bouquets.length > 0);
  }

  function texto(valor, max) {
    return typeof valor === 'string' && valor.trim().length > 0 && valor.length <= max ? valor : undefined;
  }

  function centavos(valor) {
    return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 ? valor : undefined;
  }

  // Enlaces de redes (m8 de #565): la misma regla, caso por caso, que normalizeSocialUrl117 de
  // product/shared/src/domain/page117.ts; la tabla de product/shared/test/social-url117.test.ts prueba las dos.
  var IG_HOSTS = ['www.instagram.com', 'instagram.com'];
  var FB_HOSTS = ['www.facebook.com', 'facebook.com', 'm.facebook.com'];
  var IG_PUBLICACION = /^\/(?:[A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])?\/)?(p|reel)\/([A-Za-z0-9_-]{1,64})\/?$/;
  var FB_ID = /^[A-Za-z0-9_-]{1,100}$/;
  var FB_PUBLICACION_USUARIO = /^\/([A-Za-z0-9](?:[A-Za-z0-9.]{0,48}[A-Za-z0-9])?)\/(posts|videos)\/([A-Za-z0-9_-]{1,100})\/?$/;
  var FB_REEL = /^\/reel\/([A-Za-z0-9_-]{1,100})\/?$/;
  var FB_COMPARTIDA = /^\/share\/(p|r|v)\/([A-Za-z0-9_-]{1,100})\/?$/;
  var FB_BASE = 'https://www.facebook.com';
  var TT_HOSTS = ['www.tiktok.com', 'tiktok.com', 'm.tiktok.com'];
  var TT_CORTOS = ['vm.tiktok.com', 'vt.tiktok.com'];
  var TT_PUBLICACION = /^\/@([A-Za-z0-9._]{1,40})\/(video|photo)\/([0-9]{5,25})\/?$/;
  var TT_CORTO = /^\/([A-Za-z0-9]{5,20})\/?$/;
  var TT_COMPARTIDA = /^\/t\/([A-Za-z0-9]{5,20})\/?$/;

  /** Los parámetros de la lista, cada uno un id válido; null si falta o no es válido alguno. */
  function parametrosFacebook(url, nombres) {
    var partes = [];
    for (var i = 0; i < nombres.length; i++) {
      var valor = url.searchParams.get(nombres[i]);
      if (valor === null || !FB_ID.test(valor)) return null;
      partes.push(nombres[i] + '=' + valor);
    }
    return partes.join('&');
  }

  function publicacionFacebook(url) {
    var ruta = url.pathname;
    var usuario = FB_PUBLICACION_USUARIO.exec(ruta);
    if (usuario && !/\.php$/i.test(usuario[1])) return FB_BASE + '/' + usuario[1] + '/' + usuario[2] + '/' + usuario[3];
    var reel = FB_REEL.exec(ruta);
    if (reel) return FB_BASE + '/reel/' + reel[1];
    var compartida = FB_COMPARTIDA.exec(ruta);
    if (compartida) return FB_BASE + '/share/' + compartida[1] + '/' + compartida[2] + '/';
    function conParametros(rutaCanonica, nombres) {
      var consulta = parametrosFacebook(url, nombres);
      return consulta === null ? undefined : FB_BASE + rutaCanonica + '?' + consulta;
    }
    if (ruta === '/watch' || ruta === '/watch/') return conParametros('/watch/', ['v']);
    if (ruta === '/photo' || ruta === '/photo/') return conParametros('/photo/', ['fbid']);
    if (ruta === '/photo.php') return conParametros('/photo.php', ['fbid']);
    if (ruta === '/permalink.php') return conParametros('/permalink.php', ['story_fbid', 'id']);
    if (ruta === '/story.php') return conParametros('/story.php', ['story_fbid', 'id']);
    return undefined;
  }

  /**
   * Enlace de una publicación en su forma canónica, o undefined. Solo https, sin usuario, clave ni puerto. Instagram:
   * /p/<código>/, /reel/<código>/ o /<usuario>/p|reel/<código>/ → https://www.instagram.com/p|reel/<código>/. Facebook:
   * /<usuario>/posts|videos/<id>, /reel/<id>, /share/p|r|v/<id>/, /watch/?v=, /photo/?fbid=, /photo.php?fbid=,
   * /permalink.php?story_fbid=&id= o /story.php?story_fbid=&id= → la misma en www.facebook.com, con solo esos
   * parámetros. TikTok: /@<usuario>/video|photo/<id>, /t/<código>/ o el enlace corto que copia el teléfono
   * (vm. o vt.tiktok.com/<código>/). Sin hash ni otros parámetros. Perfiles, l.php (el redirector de Facebook), profile.php, sharer, diálogos
   * y cualquier otra ruta se rechazan.
   */
  function enlaceRed(valor) {
    if (typeof valor !== 'string' || valor.length > MAX.enlace || /[\s\u0000-\u001f\u007f-\u009f]/.test(valor)) return undefined;
    var url;
    try {
      url = new URL(valor);
    } catch (error) {
      return undefined;
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return undefined;
    if (IG_HOSTS.indexOf(url.hostname) !== -1) {
      var publicacion = IG_PUBLICACION.exec(url.pathname);
      return publicacion ? 'https://www.instagram.com/' + publicacion[1] + '/' + publicacion[2] + '/' : undefined;
    }
    if (FB_HOSTS.indexOf(url.hostname) !== -1) return publicacionFacebook(url);
    if (TT_HOSTS.indexOf(url.hostname) !== -1) {
      var video = TT_PUBLICACION.exec(url.pathname);
      if (video) return 'https://www.tiktok.com/@' + video[1] + '/' + video[2] + '/' + video[3];
      var pasada = TT_COMPARTIDA.exec(url.pathname);
      return pasada ? 'https://www.tiktok.com/t/' + pasada[1] + '/' : undefined;
    }
    if (TT_CORTOS.indexOf(url.hostname) !== -1) {
      var corto = TT_CORTO.exec(url.pathname);
      return corto ? 'https://' + url.hostname + '/' + corto[1] + '/' : undefined;
    }
    return undefined;
  }

  function ramo(dato) {
    if (!esObjeto(dato) || typeof dato.id !== 'string' || !ID.test(dato.id)) return null;
    var nombre = texto(dato.name, 120);
    if (nombre === undefined) return null;
    var limpio = { id: dato.id, nombre: nombre };
    if (typeof dato.slug === 'string' && SLUG.test(dato.slug)) limpio.slug = dato.slug;
    var descripcion = texto(dato.description, 500);
    if (descripcion !== undefined) limpio.descripcion = descripcion;
    var tecnica = texto(dato.technique, 120);
    if (tecnica !== undefined) limpio.tecnica = tecnica;
    if (typeof dato.photoKey === 'string' && LLAVE.test(dato.photoKey)) limpio.foto = dato.photoKey;
    // El 3D que subió el taller (glbKey) va antes que el del paquete.
    if (typeof dato.glbKey === 'string' && LLAVE.test(dato.glbKey)) limpio.glb = RUTA_MODELO + dato.glbKey;
    else if (typeof dato.glb === 'string' && GLB.test(dato.glb)) limpio.glb = dato.glb;
    if (esObjeto(dato.prices) && Array.isArray(dato.prices.sizes)) {
      var tamanos = dato.prices.sizes.slice(0, MAX.tamanos).map(function (tamano) {
        return esObjeto(tamano) && texto(tamano.label, 120) !== undefined && centavos(tamano.cents) !== undefined
          ? { etiqueta: tamano.label, centavos: tamano.cents }
          : null;
      }).filter(Boolean);
      if (tamanos.length > 0) {
        limpio.precios = {
          desde: Math.min.apply(null, tamanos.map(function (tamano) { return tamano.centavos; })),
          tamanos: tamanos,
        };
      }
    }
    return limpio;
  }

  function entrada(dato) {
    if (!esObjeto(dato) || typeof dato.id !== 'string' || !ID.test(dato.id)) return null;
    if (dato.kind !== 'blog' && dato.kind !== 'red') return null;
    var titulo = texto(dato.title, MAX.titulo);
    if (titulo === undefined || !esFecha(dato.date)) return null;
    var limpia = { id: dato.id, tipo: dato.kind, titulo: titulo, fecha: dato.date };
    var cuerpo = texto(dato.text, dato.kind === 'blog' ? MAX.blog : MAX.red);
    if (cuerpo !== undefined) limpia.texto = cuerpo;
    var fotos = (Array.isArray(dato.photoKeys) ? dato.photoKeys : [dato.photoKey]).filter(function (llave) {
      return typeof llave === 'string' && LLAVE.test(llave);
    }).slice(0, MAX.fotos);
    if (fotos.length > 0) {
      limpia.foto = fotos[0];
      if (fotos.length > 1) limpia.fotos = fotos;
    }
    if (dato.kind === 'red') {
      var enlace = enlaceRed(dato.url);
      if (enlace === undefined) return null;
      limpia.enlace = enlace;
    }
    return limpia;
  }

  /** Texto breve de la respuesta con la misma regla del lado v1.18: sin controles ni exceso de largo. */
  function textoMeta(valor, max, permiteSalto) {
    if (typeof valor !== 'string' || valor.length > max) return undefined;
    for (var i = 0; i < valor.length; i++) {
      var code = valor.charCodeAt(i);
      if (code <= 0x1f && !(permiteSalto && code === 0x0a)) return undefined;
      if (code === 0x7f) return undefined;
    }
    var limpio = valor.trim();
    return limpio.length > 0 ? limpio : undefined;
  }

  function resena(dato) {
    if (!esObjeto(dato) || typeof dato.key !== 'string' || !LLAVE.test(dato.key) || texto(dato.alt, MAX.alt) === undefined) return null;
    var limpia = { foto: dato.key, alt: dato.alt };
    if (typeof dato.id === 'string' && ID.test(dato.id)) limpia.id = dato.id;
    // slug: la captura del paquete que el taller no cambió; conserva su encuadre.
    if (typeof dato.slug === 'string' && /^r[0-9]{1,2}$/.test(dato.slug)) limpia.slug = dato.slug;
    if (REDES_RESENA.indexOf(dato.source) !== -1) limpia.source = dato.source;
    var cita = textoMeta(dato.quote, MAX_CITA, true);
    if (cita !== undefined) limpia.quote = cita;
    var motivo = textoMeta(dato.tag, MAX_MOTIVO, false);
    if (motivo !== undefined) limpia.tag = motivo;
    if (typeof dato.background === 'string' && COLOR_FONDO.test(dato.background)) limpia.background = dato.background;
    return limpia;
  }

  /** Los tres lugares de la portada (izquierda, centro y derecha; null si no hay ramo para uno), o null si no vienen: sigue como está. */
  function portada(datos) {
    if (!Array.isArray(datos) || datos.length !== 3) return null;
    var trio = datos.map(function (dato) {
      if (!esObjeto(dato) || typeof dato.id !== 'string' || !ID.test(dato.id)) return null;
      return typeof dato.slug === 'string' && SLUG.test(dato.slug) ? { id: dato.id, slug: dato.slug } : { id: dato.id };
    });
    return trio.some(Boolean) ? trio : null;
  }

  /**
   * Revisa de nuevo la respuesta del Worker. Devuelve null si no es la versión esperada: la landing sigue entonces con
   * sus JSON fijos y sus fotos del paquete, sin aviso visible.
   */
  function normalizarPagina(datos) {
    if (!esObjeto(datos) || datos.version !== VERSION || !Array.isArray(datos.bouquets)) return null;
    var ramos = datos.bouquets.slice(0, MAX.ramos).map(ramo).filter(Boolean);
    var vitrina = typeof datos.showcase === 'string' && ramos.some(function (r) { return r.id === datos.showcase && r.glb; })
      ? datos.showcase
      : null;
    var nosotras = {};
    if (esObjeto(datos.nosotras)) {
      RANURAS.forEach(function (ranura) {
        var llave = datos.nosotras[ranura];
        if (typeof llave === 'string' && LLAVE.test(llave)) nosotras[ranura] = llave;
      });
    }
    var alts = {};
    if (esObjeto(datos.alts)) {
      Object.keys(nosotras).forEach(function (ranura) {
        var alt = textoMeta(datos.alts[nosotras[ranura]], MAX.alt, false);
        if (alt !== undefined) alts[nosotras[ranura]] = alt;
      });
    }
    var resenas = (Array.isArray(datos.reviews) ? datos.reviews : []).slice(0, MAX.resenas).map(resena).filter(Boolean);
    var destacada = typeof datos.featuredReviewId === 'string' && ID.test(datos.featuredReviewId) ? datos.featuredReviewId : undefined;
    if (destacada !== undefined) {
      var posDestacada = -1;
      for (var i = 0; i < resenas.length; i++) {
        if (resenas[i].id === destacada) { posDestacada = i; break; }
      }
      if (posDestacada >= 0) {
        if (posDestacada > 0) resenas.unshift(resenas.splice(posDestacada, 1)[0]);
        resenas[0].destacada = true;
      }
    }
    var entradas = (Array.isArray(datos.posts) ? datos.posts : []).slice(0, MAX.entradas).map(entrada).filter(Boolean);
    var trio = portada(datos.hero);
    return Object.assign({
      ramos: ramos,
      vitrina: vitrina,
      nosotras: nosotras,
      resenas: resenas,
      entradas: entradas,
      publicado: normalizarPublicado(datos, ramos.length),
    }, trio ? { portada: trio } : {}, Object.keys(alts).length > 0 ? { alts: alts } : {});
  }

  /**
   * Pide /datos/pagina.json con 3 segundos de espera. Devuelve la respuesta normalizada o null; nunca lanza ni deja
   * ver un aviso: la landing sigue con sus JSON fijos y sus fotos del paquete. Sin opciones, app.js y landings.js
   * reciben la misma promesa: el JSON se pide una sola vez por visita.
   */
  function cargarPagina(opciones) {
    if (opciones === undefined) {
      if (!lecturaCompartida) lecturaCompartida = leerPagina({});
      return lecturaCompartida;
    }
    return leerPagina(opciones || {});
  }

  function leerPagina(op) {
    var buscar = op.fetch || (typeof fetch === 'function' ? fetch : null);
    if (!buscar) return Promise.resolve(null);
    var espera = typeof op.timeoutMs === 'number' && op.timeoutMs > 0 ? op.timeoutMs : ESPERA_MS;
    var controlador = typeof AbortController === 'function' ? new AbortController() : null;
    var temporizador = 0;
    var terminado = false;
    function limpiar() {
      if (temporizador && typeof clearTimeout === 'function') clearTimeout(temporizador);
      temporizador = 0;
    }
    return new Promise(function (resolver) {
      function terminar(valor) {
        if (terminado) return;
        terminado = true;
        limpiar();
        resolver(valor);
      }
      // El tope corre aunque el navegador no tenga AbortController: entonces la petición sigue, pero ya no se espera.
      if (typeof setTimeout === 'function') {
        temporizador = setTimeout(function () {
          if (terminado) return;
          terminado = true;
          temporizador = 0;
          if (controlador) {
            try { controlador.abort(); } catch (error) {}
          }
          resolver(null);
        }, espera);
      }
      var peticion;
      try {
        peticion = buscar(RUTA_PAGINA, controlador ? { signal: controlador.signal, cache: 'no-store' } : { cache: 'no-store' });
      } catch (error) {
        terminar(null);
        return;
      }
      Promise.resolve(peticion).then(function (respuesta) {
        if (!respuesta || !respuesta.ok) return null;
        return respuesta.json();
      }).then(function (datos) {
        terminar(normalizarPagina(datos));
      }).catch(function () {
        terminar(null);
      });
    });
  }

  /**
   * Ramos del paquete con la respuesta encima: ordena y completa por slug, oculta los no publicados y arma tarjetas
   * nuevas. Cada ramo publicado lleva fotoRespaldo: la foto del paquete si tiene slug, si no la del respaldo general; un
   * ramo sin foto usa ese respaldo desde el inicio. Sin señal y sin ramos conserva el paquete; con Ramos guardado y
   * vacío devuelve una lista vacía para que no reaparezcan los ocultos ni sus fichas. Con portada elegida, `portada`
   * trae el id de catálogo de sus tres ramos (null en el lugar de uno que no está en la lista).
   */
  function combinarRamos(rawRamos, pagina) {
    var lista = Array.isArray(rawRamos) ? rawRamos : [];
    if (!pagina || !Array.isArray(pagina.ramos)) {
      return { raw: lista, modelosExtra: {}, vitrinaId: null };
    }
    if (pagina.ramos.length === 0) {
      // Un 200 autoritativo con Ramos guardado y cero visibles oculta también los del paquete y sus fichas.
      if (grupoPublicado(pagina, 'ramos')) return { raw: [], modelosExtra: {}, vitrinaId: null };
      // Solo cambió la portada: sus ramos son los del paquete y se reconocen por su slug.
      return Object.assign({ raw: lista, modelosExtra: {}, vitrinaId: null }, conPortada(pagina, function (elegido) {
        return lista.some(function (r) { return r.id === elegido.slug; }) ? elegido.slug : null;
      }));
    }
    var empaquetados = new Map(lista.map(function (r) { return [r.id, r]; }));
    var usados = new Set();
    var raw = [];
    var modelosExtra = {};
    var idPorModelo = new Map();
    pagina.ramos.forEach(function (publicado) {
      var base = publicado.slug ? empaquetados.get(publicado.slug) || null : null;
      var id = base ? base.id : (publicado.slug || publicado.id);
      if (usados.has(id)) id = 'pagina-' + publicado.id;
      var raiz = id;
      var sufijo = 1;
      while (usados.has(id)) id = raiz + '-' + sufijo++;
      usados.add(id);
      idPorModelo.set(publicado.id, id);
      var local = base ? (base.fotoNormalizada || base.foto || '') : '';
      var respaldo = local || RESPALDO_RAMO;
      var item = Object.assign({}, base || {}, {
        id: id,
        nombre: publicado.nombre,
        descripcion: publicado.descripcion !== undefined ? publicado.descripcion : (base ? base.descripcion || '' : ''),
        tecnica: publicado.tecnica !== undefined ? publicado.tecnica : (base ? base.tecnica || 'Ramo' : 'Ramo'),
        fotoNormalizada: publicado.foto ? rutaImagen(publicado.foto) : respaldo,
        fotoRespaldo: respaldo,
        publicado: true,
      });
      if (publicado.precios) item.precios = publicado.precios;
      if (base) {
        item.foto = base.foto;
        item.tieneJumbo = base.tieneJumbo;
        item.vitrina = base.vitrina === true;
      }
      raw.push(item);
      if (publicado.glb) modelosExtra[id] = { glb: publicado.glb };
    });
    var vitrinaId = pagina.vitrina && idPorModelo.has(pagina.vitrina) ? idPorModelo.get(pagina.vitrina) : null;
    return Object.assign({ raw: raw, modelosExtra: modelosExtra, vitrinaId: vitrinaId }, conPortada(pagina, function (elegido) {
      return idPorModelo.get(elegido.id) || null;
    }));
  }

  function conPortada(pagina, idDe) {
    return pagina.portada ? { portada: pagina.portada.map(function (elegido) { return elegido && idDe(elegido); }) } : {};
  }

  /**
   * Entradas por tipo: las de redes sustituyen a publicaciones.json y las del blog a blog.json, cada una solo si hay al
   * menos una de su tipo. Una entrada de un tipo nunca vacía ni duplica la otra sección.
   */
  function dividirEntradas(entradas) {
    var lista = Array.isArray(entradas) ? entradas : [];
    return {
      redes: lista.filter(function (entrada) { return entrada && entrada.tipo === 'red'; }),
      blogs: lista.filter(function (entrada) { return entrada && entrada.tipo === 'blog'; }),
    };
  }

  /**
   * Cada tipo en su lugar, como en la página de siempre: las redes en la cuadrícula de publicaciones y el blog en su
   * sección «Blog de MACA». Una entrada nunca sale dos veces.
   */
  function feedDeRedes(entradas) {
    var partes = dividirEntradas(entradas);
    return { feed: partes.redes, blogAparte: partes.blogs };
  }

  /**
   * Respaldo de una imagen de /datos/img que no carga: con data-respaldo117 vuelve a esa foto local; con el atributo
   * vacío se oculta. Se aplica una sola vez por imagen.
   */
  function respaldoDeImagen(evento) {
    var img = evento && evento.target;
    if (!img || typeof img.getAttribute !== 'function' || String(img.tagName || '').toUpperCase() !== 'IMG') return false;
    var respaldo = img.getAttribute('data-respaldo117');
    if (respaldo === null) return false;
    var actual = img.currentSrc || img.getAttribute('src') || '';
    if (actual.indexOf(RUTA_IMAGEN) === -1) return false;
    img.removeAttribute('data-respaldo117');
    img.removeAttribute('srcset');
    if (respaldo) img.setAttribute('src', respaldo);
    else img.setAttribute('hidden', '');
    return true;
  }

  /** Un solo oyente en captura: el error de una imagen no sube, pero se ve al bajar. */
  function instalarRespaldoImagenes(doc) {
    if (!doc || typeof doc.addEventListener !== 'function') return;
    doc.addEventListener('error', respaldoDeImagen, true);
  }

  /** El único modo de poner texto de la respuesta: textContent. */
  function ponerTexto(elemento, valor) {
    elemento.textContent = valor === undefined || valor === null ? '' : String(valor);
    return elemento;
  }

  function crear(doc, etiqueta, clase, contenido) {
    var elemento = doc.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (contenido !== undefined) ponerTexto(elemento, contenido);
    return elemento;
  }

  /** «$850» o «$1,234.50». */
  function formatoPrecio(cents) {
    var pesos = cents / 100;
    return '$' + pesos.toLocaleString('es-MX', { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  }

  /** Ruta de una imagen publicada, por la función de Pages del mismo dominio. */
  function rutaImagen(llave) {
    return RUTA_IMAGEN + llave;
  }

  function crearImagen(doc, llave, alt) {
    var img = doc.createElement('img');
    img.setAttribute('src', rutaImagen(llave));
    img.setAttribute('data-respaldo117', '');
    img.setAttribute('alt', alt || '');
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
    return img;
  }

  /** Datos de una tarjeta de ramo, hechos con nodos: nombre, descripción, técnica y «Desde $…». */
  function crearRamo(doc, dato) {
    var tarjeta = crear(doc, 'article', 'pagina-ramo');
    if (dato.foto) tarjeta.appendChild(crearImagen(doc, dato.foto, dato.nombre));
    tarjeta.appendChild(crear(doc, 'h3', 'pagina-ramo-nombre', dato.nombre));
    if (dato.descripcion) tarjeta.appendChild(crear(doc, 'p', 'pagina-ramo-descripcion', dato.descripcion));
    if (dato.tecnica) tarjeta.appendChild(crear(doc, 'p', 'pagina-ramo-tecnica', dato.tecnica));
    if (dato.precios) tarjeta.appendChild(crear(doc, 'p', 'pagina-ramo-precio', 'Desde ' + formatoPrecio(dato.precios.desde)));
    return tarjeta;
  }

  /** «22 de diciembre», como las fechas del blog de la página; con el año si no es el de hoy. */
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaLarga(iso) {
    var partes = String(iso).split('-').map(Number);
    if (!MESES[partes[1] - 1]) return String(iso);
    return partes[2] + ' de ' + MESES[partes[1] - 1] + (partes[0] === new Date().getFullYear() ? '' : ' de ' + partes[0]);
  }

  /**
   * El marco de las fotos de una publicación: siempre el mismo (4:5) y solo cambia la foto. Con varias se pasan de lado,
   * con el dedo o con su flecha. Una foto que no carga se quita con su punto; sin ninguna, se quita el marco.
   */
  function llenarMarco(doc, marco, llaves, titulo) {
    var tira = crear(doc, 'div', 'foto-tira');
    var puntos = null;
    var sigue = null;
    llaves.forEach(function (llave, i) {
      var img = crearImagen(doc, llave, titulo + (llaves.length > 1 ? ', foto ' + (i + 1) : ''));
      img.addEventListener('error', function () {
        img.remove();
        if (tira.children.length === 0) { marco.remove(); return; }
        if (!puntos) return;
        puntos.children[0].remove();
        if (tira.children.length < 2) { puntos.remove(); sigue.remove(); } else marcar();
      });
      tira.appendChild(img);
    });
    marco.appendChild(tira);
    if (llaves.length < 2) return marco;
    sigue = crear(doc, 'button', 'foto-sigue');
    sigue.setAttribute('type', 'button');
    sigue.setAttribute('aria-label', 'Siguiente foto');
    puntos = crear(doc, 'span', 'foto-puntos');
    puntos.setAttribute('aria-hidden', 'true');
    llaves.forEach(function (_llave, i) { puntos.appendChild(crear(doc, 'i', i === 0 ? 'es-hoy' : '')); });
    var cual = function () { return tira.clientWidth ? Math.round(tira.scrollLeft / tira.clientWidth) : 0; };
    function marcar() {
      var hoy = cual();
      Array.prototype.forEach.call(puntos.children, function (punto, i) { punto.className = i === hoy ? 'es-hoy' : ''; });
    }
    tira.addEventListener('scroll', marcar, { passive: true });
    sigue.addEventListener('click', function () {
      tira.scrollTo({ left: ((cual() + 1) % tira.children.length) * tira.clientWidth, behavior: 'auto' });
    });
    marco.appendChild(puntos);
    marco.appendChild(sigue);
    return marco;
  }

  /** El texto de una publicación. Uno largo enseña sus primeros renglones y se abre ahí mismo. */
  var LARGO_A_LA_VISTA = 240;
  function crearTexto(doc, valor, clase) {
    var partes = [crear(doc, 'p', clase, valor)];
    if (valor.length <= LARGO_A_LA_VISTA && valor.split('\n').length <= 6) return partes;
    partes[0].className = (clase ? clase + ' ' : '') + 'texto-largo';
    var leer = crear(doc, 'button', 'leer-todo', 'Leer todo');
    leer.setAttribute('type', 'button');
    leer.setAttribute('aria-expanded', 'false');
    leer.addEventListener('click', function () {
      var abierto = leer.getAttribute('aria-expanded') === 'true';
      leer.setAttribute('aria-expanded', String(!abierto));
      partes[0].classList.toggle('es-abierto', !abierto);
      ponerTexto(leer, abierto ? 'Leer todo' : 'Cerrar');
    });
    partes.push(leer);
    return partes;
  }

  /** Una entrada del blog, con la misma tarjeta de blog.js y blog.css. */
  function crearEntrada(doc, dato) {
    var articulo = crear(doc, 'article', 'blog-card blog-aviso');
    var fotos = dato.fotos || (dato.foto ? [dato.foto] : []);
    if (fotos.length > 0) articulo.appendChild(llenarMarco(doc, crear(doc, 'figure', 'blog-foto'), fotos, dato.titulo));
    var cuerpo = crear(doc, 'div', 'blog-cuerpo');
    cuerpo.appendChild(crear(doc, 'h3', 'blog-titulo', dato.titulo));
    var renglon = crear(doc, 'p', 'blog-kicker');
    var fecha = crear(doc, 'time', '', fechaLarga(dato.fecha));
    fecha.setAttribute('datetime', dato.fecha);
    renglon.appendChild(fecha);
    cuerpo.appendChild(renglon);
    if (dato.texto) crearTexto(doc, dato.texto, 'blog-texto').forEach(function (parte) { cuerpo.appendChild(parte); });
    articulo.appendChild(cuerpo);
    return articulo;
  }

  raiz.MacaPaginaDatos = {
    normalizarPagina: normalizarPagina,
    normalizarPublicado: normalizarPublicado,
    grupoPublicado: grupoPublicado,
    cargarPagina: cargarPagina,
    ponerTexto: ponerTexto,
    formatoPrecio: formatoPrecio,
    rutaImagen: rutaImagen,
    enlaceSeguro: enlaceRed,
    respaldoRamo: RESPALDO_RAMO,
    combinarRamos: combinarRamos,
    dividirEntradas: dividirEntradas,
    feedDeRedes: feedDeRedes,
    respaldoDeImagen: respaldoDeImagen,
    crearRamo: crearRamo,
    crearEntrada: crearEntrada,
    crearTexto: crearTexto,
    llenarMarco: llenarMarco,
  };

  if (raiz.document) instalarRespaldoImagenes(raiz.document);
})(typeof window !== 'undefined' ? window : globalThis);
