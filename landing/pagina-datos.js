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
  var RANURAS = ['retrato-1', 'retrato-2', 'las-dos', 'taller-1', 'taller-2', 'taller-3', 'taller-4'];
  var MAX = { ramos: 200, tamanos: 11, resenas: 24, entradas: 20 };
  var MAX_CITA = 260;
  var MAX_MOTIVO = 40;
  var COLOR_FONDO = /^#[0-9A-Fa-f]{6}$/;
  var REDES_RESENA = { whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook' };
  var RUTA_PAGINA = '/datos/pagina.json';
  var ESPERA_MS = 3000;
  // Capacidad validada del Worker v1.18: distingue un vacA-o intencional de un vacA-o heredado v1.17 tras rollback.
  var CAPACIDAD_RAMOS = 'bouquets-explicit-v118';
  // Tarjeta de un ramo publicado sin foto, o cuya foto no carga y no tiene una del paquete (está en Git).
  var RESPALDO_RAMO = 'assets/maca-wordmark-440.webp';
  var RUTA_IMAGEN = '/datos/img/';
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
   * parámetros. Sin hash ni otros parámetros. Perfiles, l.php (el redirector de Facebook), profile.php, sharer, diálogos
   * y cualquier otra ruta se rechazan.
   */
  function enlaceRed(valor) {
    if (typeof valor !== 'string' || valor.length > 300 || /[\s\u0000-\u001f\u007f-\u009f]/.test(valor)) return undefined;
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
    if (typeof dato.glb === 'string' && GLB.test(dato.glb)) limpio.glb = dato.glb;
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
    var titulo = texto(dato.title, 80);
    if (titulo === undefined || typeof dato.date !== 'string' || !FECHA.test(dato.date)) return null;
    var limpia = { id: dato.id, tipo: dato.kind, titulo: titulo, fecha: dato.date };
    var cuerpo = texto(dato.text, 400);
    if (cuerpo !== undefined) limpia.texto = cuerpo;
    if (typeof dato.photoKey === 'string' && LLAVE.test(dato.photoKey)) limpia.foto = dato.photoKey;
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
    if (!esObjeto(dato) || typeof dato.key !== 'string' || !LLAVE.test(dato.key) || texto(dato.alt, 120) === undefined) return null;
    var limpia = { foto: dato.key, alt: dato.alt };
    if (typeof dato.id === 'string' && ID.test(dato.id)) limpia.id = dato.id;
    if (typeof dato.source === 'string' && Object.prototype.hasOwnProperty.call(REDES_RESENA, dato.source)) limpia.source = dato.source;
    var cita = textoMeta(dato.quote, MAX_CITA, true);
    if (cita !== undefined) limpia.quote = cita;
    var motivo = textoMeta(dato.tag, MAX_MOTIVO, false);
    if (motivo !== undefined) limpia.tag = motivo;
    if (typeof dato.background === 'string' && COLOR_FONDO.test(dato.background)) limpia.background = dato.background;
    return limpia;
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
    return {
      ramos: ramos,
      vitrina: vitrina,
      nosotras: nosotras,
      resenas: resenas,
      entradas: entradas,
      publicado: normalizarPublicado(datos, ramos.length),
    };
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
   * vacío devuelve una lista vacía para que no reaparezcan los ocultos ni sus fichas.
   */
  function combinarRamos(rawRamos, pagina) {
    var lista = Array.isArray(rawRamos) ? rawRamos : [];
    if (!pagina || !Array.isArray(pagina.ramos)) {
      return { raw: lista, modelosExtra: {}, vitrinaId: null };
    }
    if (pagina.ramos.length === 0) {
      // Un 200 autoritativo con Ramos guardado y cero visibles oculta también los del paquete y sus fichas.
      return { raw: grupoPublicado(pagina, 'ramos') ? [] : lista, modelosExtra: {}, vitrinaId: null };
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
      if (publicado.slug && publicado.glb) modelosExtra[publicado.slug] = { glb: publicado.glb };
    });
    var vitrinaId = pagina.vitrina && idPorModelo.has(pagina.vitrina) ? idPorModelo.get(pagina.vitrina) : null;
    return { raw: raw, modelosExtra: modelosExtra, vitrinaId: vitrinaId };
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
   * Redes como v1.17 (#565): con al menos una entrada de redes, el feed lleva redes y blog juntos (filtros Todo, Blog del
   * taller y Redes) y el blog no sale aparte. Sin entradas de redes, Redes sigue con publicaciones.json y las del blog van
   * en su sección (M3). Una entrada nunca sale dos veces.
   */
  function feedDeRedes(entradas) {
    var partes = dividirEntradas(entradas);
    if (partes.redes.length === 0) return { feed: [], blogAparte: partes.blogs };
    return { feed: partes.redes.concat(partes.blogs), blogAparte: [] };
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

  function crearResena(doc, dato) {
    var figura = crear(doc, 'figure', 'pagina-resena' + (dato.destacada ? ' is-destacada' : ''));
    if (dato.background && figura.style && typeof figura.style.setProperty === 'function') {
      figura.style.setProperty('background-color', dato.background);
    }
    figura.appendChild(crearImagen(doc, dato.foto, dato.alt));
    if (dato.source && REDES_RESENA[dato.source]) {
      figura.appendChild(crear(doc, 'small', 'pagina-resena-red', REDES_RESENA[dato.source]));
    }
    if (dato.quote) figura.appendChild(crear(doc, 'blockquote', 'pagina-resena-cita', dato.quote));
    if (dato.tag) figura.appendChild(crear(doc, 'span', 'pagina-resena-motivo', dato.tag));
    return figura;
  }

  function crearEntrada(doc, dato) {
    var articulo = crear(doc, 'article', 'pagina-entrada');
    if (dato.foto) articulo.appendChild(crearImagen(doc, dato.foto, ''));
    articulo.appendChild(crear(doc, 'h3', 'pagina-entrada-titulo', dato.titulo));
    var fecha = crear(doc, 'time', 'pagina-entrada-fecha', dato.fecha);
    fecha.setAttribute('datetime', dato.fecha);
    articulo.appendChild(fecha);
    if (dato.texto) articulo.appendChild(crear(doc, 'p', 'pagina-entrada-texto', dato.texto));
    // Solo https y los hosts de redes permitidos, aunque el dato ya venga revisado por normalizarPagina.
    var seguro = dato.enlace ? enlaceRed(dato.enlace) : undefined;
    if (seguro) {
      var enlace = crear(doc, 'a', 'pagina-entrada-enlace', 'Ver publicación');
      enlace.setAttribute('href', seguro);
      enlace.setAttribute('target', '_blank');
      enlace.setAttribute('rel', 'noopener noreferrer');
      articulo.appendChild(enlace);
    }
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
    crearResena: crearResena,
    crearEntrada: crearEntrada,
  };

  if (raiz.document) instalarRespaldoImagenes(raiz.document);
})(typeof window !== 'undefined' ? window : globalThis);
