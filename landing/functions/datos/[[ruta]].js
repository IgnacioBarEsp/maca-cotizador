// Mi página (#565, tarea 3.2): función de Pages que reenvía /datos/pagina.json y /datos/img/<llave> al Worker de
// PAGINA_API. Así la landing pide todo a su mismo dominio y la CSP sigue en 'self', sin hosts nuevos. Sin PAGINA_API
// (o con una ruta que no es de Mi página) responde 404 y la landing se queda con sus JSON fijos.
const RUTA_IMAGEN = /^\/datos\/img\/([0-9a-f]{32})$/;
const SEGURIDAD = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
};

function noEncontrado() {
  return new Response(JSON.stringify({ error: "not_found" }), {
    status: 404,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function baseApi(valor) {
  if (typeof valor !== "string") return null;
  const limpio = valor.trim();
  if (!limpio) return null;
  try {
    const url = new URL(limpio);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch (_err) {
    return null;
  }
}

function destino(url, base) {
  if (url.pathname === "/datos/pagina.json") return `${base}/api/v1/public/page`;
  const imagen = RUTA_IMAGEN.exec(url.pathname);
  if (imagen) return `${base}/api/v1/public/page/img/${imagen[1]}`;
  return null;
}

function cabeceras(origen) {
  const cabeceras = new Headers();
  for (const nombre of ["content-type", "cache-control", "x-content-type-options"]) {
    const valor = origen.headers.get(nombre);
    if (valor) cabeceras.set(nombre, valor);
  }
  for (const [nombre, valor] of Object.entries(SEGURIDAD)) cabeceras.set(nombre, valor);
  return cabeceras;
}

export async function onRequestGet({ request, env }) {
  const base = baseApi(env && env.PAGINA_API);
  if (!base) return noEncontrado();
  let url;
  try {
    url = new URL(request.url);
  } catch (_err) {
    return noEncontrado();
  }
  const destinoUrl = destino(url, base);
  if (!destinoUrl) return noEncontrado();
  let respuesta;
  try {
    respuesta = await fetch(destinoUrl, { method: "GET", headers: { accept: "application/json" } });
  } catch (_err) {
    return new Response(JSON.stringify({ error: "not_found" }), {
      status: 502,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...SEGURIDAD,
      },
    });
  }
  return new Response(respuesta.body, { status: respuesta.status, headers: cabeceras(respuesta) });
}

export async function onRequestHead(contexto) {
  const respuesta = await onRequestGet(contexto);
  return new Response(null, { status: respuesta.status, headers: respuesta.headers });
}

export async function onRequest(contexto) {
  if (contexto.request.method === "GET") return onRequestGet(contexto);
  if (contexto.request.method === "HEAD") return onRequestHead(contexto);
  return noEncontrado();
}
