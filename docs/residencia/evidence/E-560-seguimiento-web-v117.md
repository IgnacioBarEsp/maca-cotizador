# E-560 — Seguimiento público de pedidos (#560/#561)

[#560](https://github.com/IgnacioBarEsp/maca-cotizador/issues/560) · change `connect-workshop-order-tracking-web-v117` · rama `codex/seguimiento-web-v117-560`.

## Alcance

Ajustes del taller › «Seguimiento de pedidos», el bloque «Seguimiento» del pedido y la página pública «¿Cómo va tu ramo?». Las reglas de etapa, código, folio, foto permitida y caducidad viven en `product/shared/src/domain/tracking117.ts`; el Worker y la app usan las mismas.

## Re-revisión v2

0 Blocker, 0 Major y 6 Minor. Los 6 Minor quedaron corregidos:

- **m1:** «Consultar otro folio» vacía el código antes de la siguiente consulta, para no gastar un intento del folio nuevo; prueba en `product/app/src/ui/Track117.test.ts` («Consultar otro folio» vacía el código…).
- **m2:** el efecto del bloque del pedido depende del pedido, su ramo y su cotización, no de cada render; prueba de que no relee `listRecords` al volver a renderizar y sí al cambiar el pedido/ramo en `Track117.test.ts`.
- **m3:** la caducidad de la app y la del Worker usan la misma regla compartida (`trackEndedAt117`, `trackExpiredAt117`, `trackExpired117` y `TRACK_DAY_MS117`) con la fecha más tardía entre la del teléfono y la recepción del servidor cuando se conoce; pruebas en `product/shared/test/tracking117.test.ts` y `product/app/src/order/track117.test.ts`.
- **m4:** el código se guarda en `sessionStorage` de la pestaña antes de quitarlo de la URL y se lee al recargar o volver con Atrás; nunca sale de esa pestaña; prueba en `Track117.test.ts` (guardar, quitar y recargar).
- **m5:** al volver a encender un pedido se conserva la foto elegida o «Sin foto», sin imponer la del ramo; pruebas en `product/app/src/ui/Track117.test.ts` para Ajustes del taller y el bloque del pedido.
- **m6:** `docs/residencia/ux/10-flujos.md` dice que la consulta pública muestra folio, descripción, etapa, entrega, fecha, turno y foto elegida.

## Verificación

- `npx tsc --noEmit` en `product/shared`, `product/app` y `product/server`: PASS.
- `npx vitest run` completo en `product/app`: 210 archivos, 2580 pruebas, PASS.
- `npx vitest run` completo en `product/server`: 37 archivos, 402 pruebas, PASS (aviso conocido de `workerd` sobre petición cancelada, sin pruebas fallidas).
- `npx vitest run test/tracking117.test.ts` en `product/shared`: 46 pruebas, PASS.

## Datos

Solo datos ficticios en las pruebas; sin capturas ni datos de clientas.
