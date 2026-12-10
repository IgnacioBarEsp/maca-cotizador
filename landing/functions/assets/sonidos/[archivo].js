// Pages atiende los .m4a completos aunque el navegador pida un rango (200 en vez de 206). Safari en iPhone necesita 206
// para reproducir audio y cualquier navegador lo usa para reanudar o saltar. Esta función pide el archivo a los assets
// y responde el tramo pedido; sin cabecera Range devuelve el archivo tal cual (#230).
export function rango(cabecera, tamano) {
  const m = /^bytes=(\d*)-(\d*)$/.exec((cabecera || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let inicio, fin;
  if (m[1] === "") { const n = Number(m[2]); if (n === 0) return null; inicio = Math.max(0, tamano - n); fin = tamano - 1; }
  else { inicio = Number(m[1]); fin = m[2] === "" ? tamano - 1 : Math.min(Number(m[2]), tamano - 1); }
  if (inicio >= tamano || inicio > fin) return null;
  return { inicio, fin };
}

export async function onRequestGet({ request, env }) {
  const respuesta = await env.ASSETS.fetch(request.url);
  const pedido = request.headers.get("Range");
  if (respuesta.status !== 200) return respuesta;
  const cabeceras = new Headers(respuesta.headers);
  cabeceras.set("Accept-Ranges", "bytes");
  if (!pedido) return new Response(respuesta.body, { status: 200, headers: cabeceras });
  const cuerpo = await respuesta.arrayBuffer();
  const tramo = rango(pedido, cuerpo.byteLength);
  if (!tramo) {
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
