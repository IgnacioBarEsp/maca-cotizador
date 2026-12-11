// Pages atiende los audios completos aunque el navegador pida un rango (200 en vez de 206). Safari en iPhone necesita 206
// para reproducir audio y cualquier navegador lo usa para reanudar o saltar. Esta función pide el archivo a los assets
// y responde el tramo pedido; sin cabecera Range devuelve el archivo tal cual (#230).
// [[ruta]] cubre también subcarpetas: el celular pide assets/sonidos/movil/<pista>.m4a.
// _headers no se aplica a las respuestas de una función, así que aquí se ponen el tipo, la caché y la seguridad.
const TIPOS = { m4a: "audio/mp4", wav: "audio/wav", mp3: "audio/mpeg" };
const SEGURIDAD = {
  "Cache-Control": "public, max-age=31536000, immutable",
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

// Un solo rango «bytes=a-b», «bytes=a-» o «bytes=-n». Devuelve null si no se entiende o pide varios (se responde 200,
// RFC 9110 §14.2) y { invalido: true } si se entiende pero cae fuera del archivo (416).
export function rango(cabecera, tamano) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((cabecera || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let inicio, fin;
  if (m[1] === "") { const n = Number(m[2]); if (n === 0) return { invalido: true }; inicio = Math.max(0, tamano - n); fin = tamano - 1; }
  else { inicio = Number(m[1]); fin = m[2] === "" ? tamano - 1 : Math.min(Number(m[2]), tamano - 1); }
  if (m[1] !== "" && m[2] !== "" && Number(m[2]) < inicio) return null;
  if (inicio >= tamano) return { invalido: true };
  return { inicio, fin };
}

function cabecerasDe(respuesta, url) {
  const cabeceras = new Headers(respuesta.headers);
  const tipo = TIPOS[(new URL(url).pathname.split(".").pop() || "").toLowerCase()];
  if (tipo) cabeceras.set("Content-Type", tipo);
  for (const [nombre, valor] of Object.entries(SEGURIDAD)) cabeceras.set(nombre, valor);
  cabeceras.set("Accept-Ranges", "bytes");
  return cabeceras;
}

export async function onRequestGet({ request, env }) {
  const respuesta = await env.ASSETS.fetch(request.url);
  if (respuesta.status !== 200) return respuesta;
  const cabeceras = cabecerasDe(respuesta, request.url);
  const pedido = request.headers.get("Range");
  // If-Range: si el archivo cambió desde que el navegador guardó su parte, se manda completo.
  const siRango = request.headers.get("If-Range");
  const etag = respuesta.headers.get("ETag");
  if (!pedido || (siRango && (!etag || siRango !== etag))) return new Response(respuesta.body, { status: 200, headers: cabeceras });
  const cuerpo = await respuesta.arrayBuffer();
  const tramo = rango(pedido, cuerpo.byteLength);
  if (!tramo) return new Response(cuerpo, { status: 200, headers: cabeceras });
  if (tramo.invalido) {
    cabeceras.set("Content-Range", `bytes */${cuerpo.byteLength}`);
    cabeceras.delete("Content-Length");
    return new Response(null, { status: 416, headers: cabeceras });
  }
  cabeceras.set("Content-Range", `bytes ${tramo.inicio}-${tramo.fin}/${cuerpo.byteLength}`);
  cabeceras.set("Content-Length", String(tramo.fin - tramo.inicio + 1));
  return new Response(cuerpo.slice(tramo.inicio, tramo.fin + 1), { status: 206, headers: cabeceras });
}

export async function onRequestHead(contexto) {
  const respuesta = await onRequestGet(contexto);
  return new Response(null, { status: respuesta.status, headers: respuesta.headers });
}
