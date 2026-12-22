// Mi página (#565, tarea 3.2): función de Pages que reenvía /datos/pagina.json y /datos/img/<llave> al Worker de
// PAGINA_API. Así la landing pide todo a su mismo dominio y la CSP sigue en 'self', sin hosts nuevos. Sin PAGINA_API
// la página responde 204 y una ruta que no es de Mi página, 404; en los dos casos la landing se queda con sus JSON fijos; otro método que no sea
// GET o HEAD, 405. De Pages a workers.dev toda petición llega con la dirección de Cloudflare: con PAGINA_API_SECRETO
// (el mismo valor que PUBLIC_PAGE_PROXY_SECRET del Worker) la función reenvía la de la visitante para el límite por IP.
const RUTA_IMAGEN = /^\/datos\/img\/([0-9a-f]{32})$/;
// Tope de la lectura al Worker: la landing espera 3 s, así que más allá de 2.5 s ya no sirve la respuesta.
const ESPERA_MS = 2500;
const SECRETO_MIN = 32;
const SEGURIDAD = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Content-Type-Options": "nosniff",
};

function metodoNoPermitido() {
  return new Response(JSON.stringify({ error: "method_not_allowed" }), {
    status: 405,
    headers: {
      Allow: "GET, HEAD",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

// Cabeceras hacia el Worker: nunca copia las de la visitante; solo su dirección, firmada con el secreto compartido.
function cabecerasDestino(request, env) {
  const cabeceras = { accept: "application/json" };
  const secreto = env && typeof env.PAGINA_API_SECRETO === "string" ? env.PAGINA_API_SECRETO : "";
  const ip = request.headers.get("cf-connecting-ip");
  if (secreto.length >= SECRETO_MIN && ip) {
    cabeceras["x-maca-pagina-secreto"] = secreto;
    cabeceras["x-maca-ip-cliente"] = ip;
  }
  return cabeceras;
}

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

// Respuesta de GET y HEAD. El Worker solo contesta GET, así que HEAD también le pide GET para dar el mismo estado y las
// mismas cabeceras; con conCuerpo en false cancela el cuerpo del Worker sin leerlo y responde sin cuerpo.
async function responder({ request, env }, conCuerpo) {
  const base = baseApi(env && env.PAGINA_API);
  let url;
  try {
    url = new URL(request.url);
  } catch (_err) {
    return noEncontrado();
  }
  // Sin PAGINA_API no hay página que leer: 204 y no 404, para que cada visita no deje un error en la consola (#650).
  if (!base) return url.pathname === "/datos/pagina.json" ? new Response(null, { status: 204, headers: { "Cache-Control": "no-store", ...SEGURIDAD } }) : noEncontrado();
  const destinoUrl = destino(url, base);
  if (!destinoUrl) return noEncontrado();
  let respuesta;
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), ESPERA_MS);
  try {
    respuesta = await fetch(destinoUrl, { method: "GET", headers: cabecerasDestino(request, env), signal: controlador.signal });
  } catch (_err) {
    // El Worker no respondió (o pasó el tope): 502; la landing sigue con su paquete igual que con un 404.
    return new Response(JSON.stringify({ error: "unavailable" }), {
      status: 502,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...SEGURIDAD,
      },
    });
  } finally {
    clearTimeout(temporizador);
  }
  if (conCuerpo) return new Response(respuesta.body, { status: respuesta.status, headers: cabeceras(respuesta) });
  if (respuesta.body) {
    try {
      await respuesta.body.cancel();
    } catch (_err) {
      // Un cuerpo ya cerrado no cambia la respuesta sin cuerpo.
    }
  }
  return new Response(null, { status: respuesta.status, headers: cabeceras(respuesta) });
}

function sinCuerpo(respuesta) {
  return new Response(null, { status: respuesta.status, headers: respuesta.headers });
}

export async function onRequestGet(contexto) {
  return responder(contexto, true);
}

// HEAD: los mismos estado y cabeceras que GET, sin cuerpo; el de 404 y 502 también se quita.
export async function onRequestHead(contexto) {
  return sinCuerpo(await responder(contexto, false));
}

export async function onRequest(contexto) {
  if (contexto.request.method === "GET") return onRequestGet(contexto);
  if (contexto.request.method === "HEAD") return onRequestHead(contexto);
  return metodoNoPermitido();
}
