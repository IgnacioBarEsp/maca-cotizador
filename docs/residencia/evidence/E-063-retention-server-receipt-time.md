# E-063 — La retención cuenta desde la hora en que llegó cada fecha

El 11 de diciembre de 2026, Claude (nube) corrigió [#268](https://github.com/IgnacioBarEsp/maca-cotizador/issues/268) en la rama `nube/268-retencion-hora-servidor`, sobre `main` en `b1174c2` (P-06 integrado). El cambio es [retention-server-receipt-time](../../../openspec/changes/retention-server-receipt-time/design.md). Solo datos ficticios y pruebas locales en workerd; nada se desplegó.

## Prueba que falla antes

`product/server/test/retention-clock.test.ts`, corrida sobre `b1174c2` con solo la migración 0004 agregada:

| Caso | Antes | Después |
|---|---|---|
| Clienta registrada hoy con fecha de hace 800 días | FAIL: anonimizada esa noche | PASS: conserva nombre, teléfono y su fecha |
| Pedido entregado hoy con fecha de hace 40 días | FAIL: destinataria borrada | PASS |
| Cotización de hoy con fecha vieja que ocupa a su clienta | FAIL: la clienta se anonimizaba | PASS |
| Borrador creado sin internet hace 120 días que llegó hace 30 | FAIL: imágenes purgadas | PASS: conserva fecha e imágenes |
| Plazo vencido de verdad con edición no personal hoy | FAIL solo por la hora de llegada, que no existía; el borrado ya ocurría | PASS: se borra igual que hoy |
| Reloj adelantado 5 horas (cotización enviada) | PASS | PASS: cuenta desde la fecha del teléfono |
| Datos de antes del cambio | PASS | PASS: vencen por su fecha y editar no les agrega hora |

Después de la revisión adversarial se agregaron tres casos más, que pasan: venta en tienda (cotización nueva y borrador existente; el pago no guarda hora), pedido cancelado con reloj atrasado, y «No la mandé» que quita la hora de `sentAt`, el borrado que deja `received` en nulo y el pull sin `received`.

Dos mutaciones hacen fallar las pruebas: dar siempre la hora actual a cada fecha (falla «plazo vencido» y «datos de antes») y no guardar la hora en la venta en tienda (falla su caso).

## Qué se corrió

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| `npm ci` en la raíz, `product/server` y `product/shared` | PASS | Salida 0. |
| Línea base del servidor en `b1174c2` | PASS | `tsc --noEmit` sin errores; Vitest 18 archivos, 164 pruebas. |
| Servidor con el cambio | PASS | `tsc --noEmit` sin errores; Vitest 19 archivos, 174 pruebas (164 más 10 nuevas). |
| Restauración (`node --test scripts/respaldo.test.mjs`) | PASS | 7 de 7. |
| Aviso de workerd «code had hung» | WARN, clasificado | Aparece igual en la línea base, sin fallar ninguna prueba; ya clasificado en [E-054](E-054-security-hardening.md). |
| App y shared | SKIP | El cambio no toca `product/app` ni `product/shared`; no se corrieron. |
| `openspec:validate` | PASS | 19 de 19, con el change abierto. |
| `project-os:check` | PASS | Salida 0, incluido `debt:check` (39 items, plan 4 de 5). |
| `sdd:ready:archive -- --change retention-server-receipt-time --run-local` | PASS | 17 de 17: change, readiness, OpenSpec estricto y deuda con el assessment `clean` capturado. |
| `sdd:ready:propose -- --issue 268` | FAIL (entorno) | La comprobación del issue usa GraphQL de GitHub, bloqueado en esta nube. El issue se leyó por REST: abierto, de Ignacio, sin etiquetas ni comentarios. |
| Despliegue, migración remota y Galaxy S21 | SKIP | Fuera de este trabajo; lo hace Orquestador. |

## Revisión adversarial

Claude (nube), en un contexto limpio, sobre `954c48a`: 0 Blocker, 1 Major, 4 Minor y 1 pregunta.

| Hallazgo | Cierre |
|---|---|
| Major: revertir el commit completo borraba la migración 0004 y la restauración del runbook 06 fallaría con respaldos que ya traen `received` | Corregido: la reversa conserva 0004 y revierte solo el código ([diseño](../../../openspec/changes/retention-server-receipt-time/design.md#migration-plan)); la migración lo dice. |
| Minor: tras «No la mandé», una aceptación sin conexión que llega después toma una hora nueva para `sentAt` | Aceptado: se equivoca del lado de conservar y es raro; queda en el diseño. |
| Minor: una fecha con forma válida pero imposible, que `julianday` no lee, antes no vencía nunca; ahora vence por su hora de llegada | Aceptado: es lo correcto y no cambia los datos existentes. |
| Minor: faltaban casos de cancelado, «No la mandé», pull y borrado | Corregido: tres pruebas nuevas. |
| Minor: un borrado dejaba `received` en la lápida | Corregido: borrar y fusionar lo dejan en nulo. La reaplicación de borrados al restaurar no lo toca; solo guarda instantes. |
| Pregunta: tras revertir y volver a desplegar, las fechas cambiadas en medio conservan una hora vieja | Documentado: nunca adelanta un borrado porque el plazo usa la más reciente. |

Lo que resistió: todas las escrituras de `records` mantienen `received`; no viaja a los teléfonos; una edición no puede alargar un plazo porque las fechas de retención no cambian sin su transición; el SQL maneja los nulos; el número de consultas por operación y por página no cambia. La revisión independiente de otro asiento (Codex) queda pendiente antes de fusionar.
