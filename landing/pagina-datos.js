// Mi página (#565, tarea 3.2): lectura segura de /datos/pagina.json para la landing.
// Todo texto de la respuesta entra al DOM con textContent y nunca como HTML: un nombre, una descripción, un alt
// o una entrada con «<img onerror=…>» se ve como texto. Este archivo no cambia nada visible por sí solo; app.js y
// landings.js lo usarán al conectar la lectura (3.2). Lo prueba product/shared/test/landing-pagina-datos.test.ts.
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
  var RUTA_PAGINA = '/datos/pagina.json';
  var ESPERA_MS = 3000;

  function esObjeto(valor) {
    return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
  }

  function texto(valor, max) {
    return typeof valor === 'string' && valor.trim().length > 0 && valor.length <= max ? valor : undefined;
  }

  function centavos(valor) {
    return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0 ? valor : undefined;
  }

  /** Enlace de redes: https, www.instagram.com con /p/ o /reel/, o www.facebook.com con ruta; nada más. */
  function enlaceRed(valor) {
    if (typeof valor !== 'string' || valor.length > 300) return undefined;
    var url;
    try {
      url = new URL(valor);
    } catch (error) {
      return undefined;
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return undefined;
    if (url.hostname === 'www.instagram.com' && /^\/(?:p|reel)\/[A-Za-z0-9_-]{1,64}\/?$/.test(url.pathname)) return url.href;
    if (url.hostname === 'www.facebook.com' && url.pathname.length > 1) return url.href;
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
    var resenas = (Array.isArray(datos.reviews) ? datos.reviews : []).slice(0, MAX.resenas).map(function (resena) {
      return esObjeto(resena) && typeof resena.key === 'string' && LLAVE.test(resena.key) && texto(resena.alt, 120) !== undefined
        ? { foto: resena.key, alt: resena.alt }
        : null;
    }).filter(Boolean);
    var entradas = (Array.isArray(datos.posts) ? datos.posts : []).slice(0, MAX.entradas).map(entrada).filter(Boolean);
    return { ramos: ramos, vitrina: vitrina, nosotras: nosotras, resenas: resenas, entradas: entradas };
  }

  /**
   * Pide /datos/pagina.json con 3 segundos de espera. Devuelve la respuesta normalizada o null; nunca lanza ni deja
   * ver un aviso: la landing sigue con sus JSON fijos y sus fotos del paquete.
   */
  function cargarPagina(opciones) {
    var op = opciones || {};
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
      if (controlador && typeof setTimeout === 'function') {
        temporizador = setTimeout(function () {
          if (terminado) return;
          terminado = true;
          temporizador = 0;
          try { controlador.abort(); } catch (error) {}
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
    return '/datos/img/' + llave;
  }

  function crearImagen(doc, llave, alt) {
    var img = doc.createElement('img');
    img.setAttribute('src', rutaImagen(llave));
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
    var figura = crear(doc, 'figure', 'pagina-resena');
    figura.appendChild(crearImagen(doc, dato.foto, dato.alt));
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
    if (dato.enlace) {
      var enlace = crear(doc, 'a', 'pagina-entrada-enlace', 'Ver publicación');
      enlace.setAttribute('href', dato.enlace);
      enlace.setAttribute('target', '_blank');
      enlace.setAttribute('rel', 'noopener noreferrer');
      articulo.appendChild(enlace);
    }
    return articulo;
  }

  raiz.MacaPaginaDatos = {
    normalizarPagina: normalizarPagina,
    cargarPagina: cargarPagina,
    ponerTexto: ponerTexto,
    formatoPrecio: formatoPrecio,
    rutaImagen: rutaImagen,
    crearRamo: crearRamo,
    crearResena: crearResena,
    crearEntrada: crearEntrada,
  };
})(typeof window !== 'undefined' ? window : globalThis);
