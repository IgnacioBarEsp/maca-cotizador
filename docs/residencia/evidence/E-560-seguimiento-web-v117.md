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


## Revalidación en la app web

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | P-116. Hoja y página pública del HTML v1.17. |
| Huecos | En Ajustes se activa el seguimiento y se abre un pedido anterior. En detalle, la foto y el enlace quedan en el bloque Seguimiento. |
| Alcance | Marca del taller, folio, etapa, fecha, turno y foto elegida en la consulta pública. |
| Símbolo | Un mismo enlace abre la consulta. Copiar confirma el resultado y ofrece un campo seleccionable cuando el navegador lo impide. |
| Familia | Controles de 48 px, jerarquía v1.17 y paneles consistentes con Ajustes y Agenda. |

Edge y WebKit a 360 × 800, 100 % y texto al 200 %, con datos ficticios. La ruta pública de la app exportada enfoca el folio y actualiza la etapa sin mover el foco. Si una lectura falla, conserva la etapa y dice «Sin conexión». Una consulta posterior restablece «En vivo». Ajustes y detalle se verificaron con un montaje de las pantallas integradas.

La segunda revisión confirmó el regreso a «Ver como cliente» desde Escape y Listo. El campo de folio tiene contraste Día de 3,51:1 con el fondo interior y 3,36:1 con el exterior. Noche 5,40:1 y 6,05:1. El contorno de 3 px mide 6,30:1 de Día y 9,59:1 en Noche. Hoja 24 px y controles públicos 4 px. El buscador integrado de Ajustes conserva radio 12 px como ajuste menor. La nueva revisión deja 0 Blockers y 0 Majors.

[Edge · foco de regreso](../ux/propuestas/seguimiento-560/edge-foco-regreso-Escape.png) · [WebKit · foco de regreso](../ux/propuestas/seguimiento-560/webkit-foco-regreso-Listo.png) · [Folio Edge de Día](../ux/propuestas/seguimiento-560/edge-folio-foco-day.png) · [Folio WebKit en Noche](../ux/propuestas/seguimiento-560/webkit-folio-foco-night.png).

El candidato sobre protocolo 5 pasó el tipado del Worker y 101 pruebas focales de seguimiento, Papelera y unión de presentaciones. Con la activación ausente, siguen entrando pedidos y anticipos y se rechazan las escrituras nuevas de seguimiento sin modificar datos ni registrar la operación.

Al habilitarse el contrato en el laboratorio, el ajuste de D1 gobierna también un alta guardada en un teléfono con el ajuste anterior. La misma transacción compara la revisión del ajuste y conserva el anticipo. Una edición de ajuste con revisión vieja falla, y el lote de seguimiento vuelve a comprobar el permiso de la sesión. Un encendido local espera el código nuevo antes de habilitar Copiar enlace. La revalidación independiente cerró con cero Blockers y Majors.

El taller puede integrar el lector en protocolo 5 con las escrituras de seguimiento pausadas. La activación y la reversión al lector compatible se entregan en [#628](https://github.com/IgnacioBarEsp/maca-cotizador/issues/628). Antes de ese corte, la versión anterior mantiene el formato que conoce. Se reprodujo en laboratorio el rechazo de las escrituras nuevas con la bandera apagada y se comprobó que los pedidos, cobros y vínculos no cambian. iPhone físico diferido por Ignacio.

La app pasó 371 pruebas focales y tipado. Las pruebas de dominio y diccionario pasaron 52. En D1, retención y ensayo de restauración pasaron 22. El límite del folio mantiene disponible la consulta con su código vigente aunque otra persona haya fallado; el límite por dirección corta la consulta antes de comprobarla.

La escritura de seguimiento comprueba dentro de D1 la época original de la solicitud, incluida el alta automática con o sin anticipo. El circuito de lectura y la deduplicación existente se conservan. Pasaron 70 pruebas focales de seguimiento, perfil y pausa de presentaciones. La revisión independiente de la integración cerró con cero Blockers y Majors.
