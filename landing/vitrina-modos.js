/*
 * Modos de «Gíralo en 3D» (L-05, prototipo de Claude en la nube, 13 dic 2026).
 *
 * MACA elige en ramos.json, en la llave "vitrina3d", dos cosas que se combinan:
 *   1. Qué ramo destaca ("destacado"):
 *      - "fijo" (de fábrica): el de "ramo", o el que lleva "vitrina": true, o el primero.
 *      - "dia", "semana", "mes" o "anio": el ramo del periodo. Si hay "ramo", ese es el elegido por MACA para el periodo;
 *        si no, rota solo por la lista "rotacion" (o por todos los ramos habilitados con 3D), con la fecha de Zamora.
 *   2. Cómo se pasa a otro ramo ("navegacion"):
 *      - "solo" (de fábrica, K-38 D): un solo ramo, sin flechas ni repisa.
 *      - "flechas": flechas a los lados del ramo (K-38 A).
 *      - "lista": la repisa de fotos bajo la vitrina (K-37 B).
 *   Además, un "sello" opcional de una lista cerrada («Te recomendamos», …) sobre el nombre del ramo destacado. En los
 *   modos de periodo el sello de fábrica es «Ramo del día/de la semana/del mes/del año».
 *
 * Nada de esto inventa datos de MACA: sin la llave, la vitrina se ve igual que hoy. El texto de los sellos es fijo (no
 * se acepta texto libre) para que un error de dedo no llegue a la página.
 *
 * Funciona en el navegador (window.MacaVitrinaModos) y en Node (pruebas: node --test landing/vitrina-modos.test.mjs).
 */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  else raiz.MacaVitrinaModos = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ZONA = "America/Mexico_City";
  const NAVEGACIONES = ["solo", "flechas", "lista"];
  const PERIODOS = {
    dia: "Ramo del día",
    semana: "Ramo de la semana",
    mes: "Ramo del mes",
    anio: "Ramo del año"
  };
  const SELLOS = {
    "te-recomendamos": "Te recomendamos",
    "recomendacion-de-la-casa": "Recomendación de la casa",
    "favorito-de-la-casa": "El favorito de la casa",
    "los-clientes-lo-aman": "Los clientes lo aman"
  };

  let formato = null;
  // Fecha civil en Zamora (UTC−6, sin horario de verano desde 2022): todos los visitantes ven el mismo ramo del día.
  function fechaLocal(ahora) {
    const fecha = ahora instanceof Date && !Number.isNaN(ahora.getTime()) ? ahora : new Date();
    try {
      formato = formato || new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" });
      const partes = {};
      for (const p of formato.formatToParts(fecha)) partes[p.type] = p.value;
      return { y: Number(partes.year), m: Number(partes.month), d: Number(partes.day) };
    } catch (_err) {
      const corrida = new Date(fecha.getTime() - 6 * 3600 * 1000);
      return { y: corrida.getUTCFullYear(), m: corrida.getUTCMonth() + 1, d: corrida.getUTCDate() };
    }
  }

  // Número que cambia una vez por periodo. Las semanas empiezan en lunes.
  function numeroDePeriodo(periodo, ahora) {
    const { y, m, d } = fechaLocal(ahora);
    const dias = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    if (periodo === "dia") return dias;
    if (periodo === "semana") return Math.floor((dias + 3) / 7); // 1 ene 1970 fue jueves
    if (periodo === "mes") return y * 12 + (m - 1);
    if (periodo === "anio") return y;
    return 0;
  }

  function texto(valor) {
    return typeof valor === "string" ? valor.trim().toLowerCase() : "";
  }

  function normalizar(config, vistaPrevia) {
    const base = config && typeof config === "object" && !Array.isArray(config) ? config : {};
    const previa = vistaPrevia && typeof vistaPrevia === "object" ? vistaPrevia : {};
    let destacado = texto(previa.destacado) || texto(base.destacado);
    if (destacado === "año") destacado = "anio";
    if (destacado !== "fijo" && !PERIODOS[destacado]) destacado = "fijo";
    let navegacion = texto(previa.navegacion) || texto(base.navegacion);
    if (!NAVEGACIONES.includes(navegacion)) navegacion = "solo";
    const sello = SELLOS[texto(base.sello)] ? texto(base.sello) : "";
    const ramo = typeof base.ramo === "string" ? base.ramo.trim() : "";
    const rotacion = Array.isArray(base.rotacion) ? base.rotacion.filter((id) => typeof id === "string").map((id) => id.trim()) : [];
    return { destacado, navegacion, sello, ramo, rotacion };
  }

  /**
   * @param {object} config  La llave "vitrina3d" de ramos.json (o nada).
   * @param {Array<{id:string, vitrina?:boolean}>} ramos  Ramos con 3D, en el orden del catálogo.
   * @param {Date} [ahora]
   * @param {{destacado?:string, navegacion?:string}} [vistaPrevia]  Solo para probar desde la dirección.
   */
  function resolver(config, ramos, ahora, vistaPrevia) {
    const lista = Array.isArray(ramos) ? ramos.filter((r) => r && typeof r.id === "string") : [];
    const opciones = normalizar(config, vistaPrevia);
    const ids = new Set(lista.map((r) => r.id));
    const deExhibicion = (lista.find((r) => r.vitrina === true) || lista[0] || {}).id || "";
    const elegido = ids.has(opciones.ramo) ? opciones.ramo : "";

    let destacadoId = elegido || deExhibicion;
    let selloTexto = opciones.sello ? SELLOS[opciones.sello] : "";
    let origen = elegido ? "elegido" : "exhibicion";

    if (opciones.destacado !== "fijo") {
      if (!elegido) {
        const vistos = new Set();
        let rueda = opciones.rotacion.filter((id) => ids.has(id) && !vistos.has(id) && vistos.add(id));
        if (rueda.length === 0) rueda = lista.map((r) => r.id);
        if (rueda.length > 0) {
          const n = numeroDePeriodo(opciones.destacado, ahora);
          destacadoId = rueda[((n % rueda.length) + rueda.length) % rueda.length];
          origen = "rotacion";
        }
      }
      if (!selloTexto) selloTexto = PERIODOS[opciones.destacado];
    }

    return {
      destacado: opciones.destacado,
      navegacion: opciones.navegacion,
      destacadoId,
      sello: destacadoId ? selloTexto : "",
      origen
    };
  }

  // ?vista-destacado=semana&vista-navegacion=flechas: para que MACA vea un modo antes de cambiar ramos.json.
  // No acepta sellos: un enlace compartido no puede poner en boca de MACA algo que no eligió.
  function leerVistaPrevia(busqueda) {
    try {
      const params = new URLSearchParams(busqueda || "");
      const previa = {};
      const destacado = texto(params.get("vista-destacado"));
      const navegacion = texto(params.get("vista-navegacion"));
      if (destacado) previa.destacado = destacado;
      if (navegacion) previa.navegacion = navegacion;
      return previa;
    } catch (_err) {
      return {};
    }
  }

  return { resolver, leerVistaPrevia, numeroDePeriodo, fechaLocal, SELLOS, PERIODOS, NAVEGACIONES };
});
