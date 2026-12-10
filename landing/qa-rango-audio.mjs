// Prueba local de la función de Range del audio (#230): node landing/qa-rango-audio.mjs
// No cubre el enrutado de Pages: tras publicar, pedir con Range también assets/sonidos/movil/<pista>.m4a.
import assert from "node:assert/strict";
import { onRequestGet, onRequestHead, rango } from "./functions/assets/sonidos/[[ruta]].js";
const datos = new Uint8Array(1000).map((_, i) => i % 256);
const env = { ASSETS: { fetch: async () => new Response(datos, { status: 200, headers: { "Content-Type": "application/octet-stream", "Content-Length": "1000", ETag: '"v1"' } }) } };
const pedir = (headers = {}, ruta = "movil/a.m4a") => onRequestGet({ request: new Request("https://x/assets/sonidos/" + ruta, { headers }), env });
let r = await pedir(); assert.equal(r.status, 200); assert.equal(r.headers.get("Accept-Ranges"), "bytes"); assert.equal((await r.arrayBuffer()).byteLength, 1000);
assert.equal(r.headers.get("Content-Type"), "audio/mp4"); assert.match(r.headers.get("Cache-Control"), /immutable/); assert.equal(r.headers.get("X-Content-Type-Options"), "nosniff");
r = await pedir({}, "transicion-1.wav"); assert.equal(r.headers.get("Content-Type"), "audio/wav");
r = await pedir({ Range: "bytes=0-99" }); assert.equal(r.status, 206); assert.equal(r.headers.get("Content-Range"), "bytes 0-99/1000"); assert.equal(r.headers.get("Content-Length"), "100");
assert.deepEqual(new Uint8Array(await r.arrayBuffer()), datos.slice(0, 100)); assert.match(r.headers.get("Cache-Control"), /immutable/);
r = await pedir({ Range: "bytes=900-" }); assert.equal(r.headers.get("Content-Range"), "bytes 900-999/1000");
r = await pedir({ Range: "bytes=-50" }); assert.equal(r.headers.get("Content-Range"), "bytes 950-999/1000");
r = await pedir({ Range: "bytes=990-5000" }); assert.equal(r.headers.get("Content-Range"), "bytes 990-999/1000");
r = await pedir({ Range: "bytes=2000-" }); assert.equal(r.status, 416); assert.equal(r.headers.get("Content-Range"), "bytes */1000");
r = await pedir({ Range: "bytes=0-1,5-9" }); assert.equal(r.status, 200);
r = await pedir({ Range: "items=0-1" }); assert.equal(r.status, 200);
r = await pedir({ Range: "bytes=0-9", "If-Range": '"v1"' }); assert.equal(r.status, 206);
r = await pedir({ Range: "bytes=0-9", "If-Range": '"v0"' }); assert.equal(r.status, 200);
r = await onRequestHead({ request: new Request("https://x/assets/sonidos/a.m4a", { headers: { Range: "bytes=0-9" } }), env }); assert.equal(r.status, 206); assert.equal(r.body, null);
assert.equal(rango("bytes=5-2", 1000), null);
console.log("PASS rango de audio: 200, 206 (inicio, sufijo, recorte), 416, varios rangos, If-Range, HEAD, tipo y caché");
