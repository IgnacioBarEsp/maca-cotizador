// Entrada pública de seguimiento desde la landing (#655): /seguimiento redirige a la página pública del
// Workshop en PAGINA_API (/seguimiento), sin token ni query y en la misma pestaña. El navegador conserva el
// fragmento (#acceso=...&folio=...) al seguir una redirección sin fragmento. Sin PAGINA_API válida se muestra
// el aviso accesible estático (seguimiento.html) como respaldo, sin duplicar la app ni ejecutar scripts en línea.
const RUTA_SEGUIMIENTO = "/seguimiento";
const CABECERAS_SEGURIDAD = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

function origenApi(valor) {
  if (typeof valor !== "string") return null;
  const limpio = valor.trim();
  if (!limpio) return null;
  try {
    const url = new URL(limpio);
    const local = url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost");
    if ((url.protocol !== "https:" && !local) || url.username || url.password || url.search || url.hash) return null;
    return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
  } catch (_err) {
    return null;
  }
}

function metodoNoPermitido() {
  return new Response(JSON.stringify({ error: "method_not_allowed" }), {
    status: 405,
    headers: {
      Allow: "GET, HEAD",
      "Content-Type": "application/json; charset=utf-8",
      ...CABECERAS_SEGURIDAD,
    },
  });
}

export function onRequest(contexto) {
  const request = contexto.request;
  if (request.method !== "GET" && request.method !== "HEAD") return metodoNoPermitido();
  const base = origenApi(contexto.env && contexto.env.PAGINA_API);
  if (!base) return contexto.next();
  const headers = {
    Location: `${base}${RUTA_SEGUIMIENTO}`,
    ...CABECERAS_SEGURIDAD,
  };
  return new Response(null, { status: 302, headers });
}
