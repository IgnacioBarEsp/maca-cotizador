// Prueba local de la función de Range del audio (#230): node landing/qa-rango-audio.mjs
import assert from "node:assert/strict";
import { onRequestGet, rango } from "./functions/assets/sonidos/[archivo].js";
const datos = new Uint8Array(1000).map((_, i) => i % 256);
const env = { ASSETS: { fetch: async () => new Response(datos, { status: 200, headers: { "Content-Type": "audio/mp4", "Content-Length": "1000" } }) } };
const pedir = (range) => onRequestGet({ request: new Request("https://x/assets/sonidos/a.m4a", { headers: range ? { Range: range } : {} }), env });
let r = await pedir(); assert.equal(r.status, 200); assert.equal(r.headers.get("Accept-Ranges"), "bytes"); assert.equal((await r.arrayBuffer()).byteLength, 1000);
r = await pedir("bytes=0-99"); assert.equal(r.status, 206); assert.equal(r.headers.get("Content-Range"), "bytes 0-99/1000"); assert.equal(r.headers.get("Content-Length"), "100");
assert.deepEqual(new Uint8Array(await r.arrayBuffer()), datos.slice(0, 100));
r = await pedir("bytes=900-"); assert.equal(r.status, 206); assert.equal(r.headers.get("Content-Range"), "bytes 900-999/1000");
r = await pedir("bytes=-50"); assert.equal(r.headers.get("Content-Range"), "bytes 950-999/1000");
r = await pedir("bytes=990-5000"); assert.equal(r.headers.get("Content-Range"), "bytes 990-999/1000");
r = await pedir("bytes=2000-"); assert.equal(r.status, 416); assert.equal(r.headers.get("Content-Range"), "bytes */1000");
assert.equal(rango("bytes=5-2", 1000), null); assert.equal(rango("items=0-1", 1000), null);
console.log("PASS rango de audio: 200, 206 (inicio, sufijo, recorte) y 416");
