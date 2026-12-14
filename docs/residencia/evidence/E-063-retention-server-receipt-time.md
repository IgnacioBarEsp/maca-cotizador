# E-063 — La retención cuenta desde la hora en que llegó cada fecha

El 11 de diciembre de 2026, Claude (nube) corrigió [#268](https://github.com/IgnacioBarEsp/maca-cotizador/issues/268) en la rama `nube/268-retencion-hora-servidor`, sobre `main` en `b1174c2` (P-06 integrado). El cambio es [retention-server-receipt-time](../../../openspec/changes/archive/2026-12-11-retention-server-receipt-time/design.md). Solo datos ficticios y pruebas locales en workerd; nada se desplegó.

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

## Qué se corrió (primera entrega y revisión de Orquestador)

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| `npm ci` en la raíz, `product/server` y `product/shared` | PASS | Salida 0. |
| Línea base del servidor en `b1174c2` | PASS | `tsc --noEmit` sin errores; Vitest 18 archivos, 164 pruebas. |
| Servidor con el cambio, tras la revisión de Orquestador | PASS | `tsc --noEmit` sin errores; Vitest 19 archivos, 179 pruebas (164 más 15 nuevas). La primera entrega (`dab4bc6`) pasaba 174. |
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
| Major: revertir el commit completo borraba la migración 0004 y la restauración del runbook 06 fallaría con respaldos que ya traen `received` | Corregido: la reversa conserva 0004 y revierte solo el código ([diseño](../../../openspec/changes/archive/2026-12-11-retention-server-receipt-time/design.md#migration-plan)); la migración lo dice. |
| Minor: tras «No la mandé», una aceptación sin conexión que llega después toma una hora nueva para `sentAt` | Aceptado: se equivoca del lado de conservar y es raro; queda en el diseño. |
| Minor: una fecha con forma válida pero imposible, que `julianday` no lee, antes no vencía nunca; ahora vence por su hora de llegada | Aceptado en la primera entrega; Orquestador pidió conservar el comportamiento anterior y se corrigió (ver abajo). |
| Minor: faltaban casos de cancelado, «No la mandé», pull y borrado | Corregido: tres pruebas nuevas. |
| Minor: un borrado dejaba `received` en la lápida | Corregido: borrar y fusionar lo dejan en nulo; tras la revisión de Orquestador, también la reaplicación de borrados al restaurar. |
| Pregunta: tras revertir y volver a desplegar, las fechas cambiadas en medio conservan una hora vieja | Documentado en la primera entrega como inofensivo; Orquestador mostró que sí adelanta un borrado y se corrigió (ver abajo). |

Lo que resistió: todas las escrituras de `records` mantienen `received`; no viaja a los teléfonos; una edición no puede alargar un plazo porque las fechas de retención no cambian sin su transición; el SQL maneja los nulos; el número de consultas por operación no cambia.

### Segunda revisión: Orquestador sobre `dab4bc6`

Otro asiento, en otro contexto: 0 Blocker, 4 Major y 2 Minor, más un paso de la guía 06. Todos se corrigieron en la misma rama, cada uno con una prueba nueva en `retention-clock.test.ts` y una mutación que la hace fallar (6 mutaciones, 6 detectadas).

| Hallazgo | Cierre | Mutación que la prueba detecta |
|---|---|---|
| Major: corregir a «En camino» y volver a entregar con la misma fecha conservaba la hora vieja y borraba a la nueva receptora | Corregido: entrar otra vez a entregar, cancelar, enviar, aceptar o cerrar renueva la hora aunque la fecha se repita (D2). | No renovar al entrar a la transición. |
| Major: una cotización que llega mientras corre la limpieza no salvaba a su clienta | Corregido: el mismo lote que la anonimiza vuelve a calcular su grupo y su actividad, y un guardia lo aborta si está ocupada (D8). | Quitar ese guardia. |
| Major: la foto de una cotización viva se borraba de KV antes de saber si la escritura se aplicaba | Corregido: se anonimiza primero; las llaves entran en el mismo lote a una lista pendiente en `meta` y se borran de KV después. Si KV falla, quedan pendientes y la siguiente corrida las borra (D9). | Borrar antes de anonimizar; sacar de la lista una llave cuyo borrado falló. |
| Major: tras una reversa y una vuelta a publicar, lo que entró con el código viejo quedaba sin hora o con una vieja y podía borrarse ese día | Corregido: `received` guarda también la fecha a la que pertenece cada hora; sin entrada válida, un registro escrito después de 0004 cuenta desde su escritura en `change_log`, y si esa hora no se lee no se borra (D7). Se corrigió la garantía del plan de migración. | Ignorar `change_log`. |
| Minor: reaplicar los borrados de un respaldo dejaba `received` | Corregido en `backup-format.ts`; `backup.test.ts` lo comprueba tras restaurar y tras Time Travel. | — |
| Minor: una fecha ilegible empezaba a vencer | Corregido en ese momento: el registro no vencía, como antes. La tercera revisión lo cambió a pedido de Orquestador (ver abajo). | Volver a la fórmula anterior. |
| Guía 06: un Time Travel a un instante anterior a 0004 deja la base sin la columna | Corregido: la guía aplica las migraciones antes del SQL posterior y de abrir la app. | — |

Una página de la retención sigue dentro de las 50 consultas de Workers Free (45 en el peor caso); la prueba de presupuesto de `retention.test.ts` pasa.

### Tercera revisión: Claude (nube) sobre `5faeb26`

Contexto limpio, solo lectura: 0 Blocker, 1 Major, 2 Minor y un comentario repetido. Orquestador pidió corregirlos en la misma rama.

| Hallazgo | Cierre | Mutación que la prueba detecta |
|---|---|---|
| Major: la retención anonimizaba con un `seq` nuevo sin escribir `received`; un pedido o cotización de antes de 0004 o de un Worker revertido pasaba a contar desde la limpieza y dejaba ocupada a su clienta vencida otros 24 meses | Corregido: el mismo `UPDATE` escribe `received` con la hora que ya tenía cada fecha; anonimizar no es actividad (D10). Sin hora confiable cuenta una sola vez desde esa escritura y otra corrida no la mueve. | Anonimizar sin escribir `received` (2 pruebas fallan); fijar siempre la hora actual (2 fallan). |
| Minor: una fecha con forma válida pero que no existe (hora 25, minuto 61, 31 de febrero) entraba y no vencía nunca | Corregido: el servidor rechaza esas fechas al darlas de alta, editarlas, vender en tienda o pagar, solo si son nuevas, así que un registro viejo se sigue sincronizando; lo ya guardado cuenta desde la hora del servidor o desde la última escritura del registro (D3, D11). | Quitar el respaldo de la última escritura en `since` (1 falla); no validar el alta (1 falla). |
| Minor: faltaba la prueba de una clienta vencida con pedidos sin `received` | Corregido: pedido de antes de 0004, pedido de un Worker revertido, dos corridas seguidas y el caso sin hora confiable. | — |
| Comentario repetido sobre `clientGroupsSql` | Quitado. | — |

Orquestador había pedido en la segunda revisión que una fecha ilegible no venciera; ahora pidió lo contrario y se siguió el pedido más reciente.

| Comprobación (tercera revisión) | Veredicto | Evidencia observada |
|---|---|---|
| Servidor | PASS | `tsc --noEmit` sin errores; Vitest 19 archivos, 184 pruebas (179 más 5); `respaldo.test.mjs` 7 de 7. |
| Shared | PASS | `tsc --noEmit` sin errores; Vitest 12 archivos, 118 pruebas, con 2 nuevas de fechas que no existen. |
| App | SKIP | No usa las funciones nuevas; `validateRecord` no cambió. |
| Mutaciones | PASS | 4 de 4 detectadas. |
| `openspec:validate` y `project-os:check` | PASS | 19 de 19; salida 0, incluido `debt:check`. |
| `sdd:ready:archive -- --change retention-server-receipt-time --run-local` | PASS | 17 de 17. |
| Aviso de workerd «code had hung» | WARN, clasificado | El mismo de [E-054](E-054-security-hardening.md), sin fallar pruebas. |

Queda abierto: un registro de un Worker revertido cuya hora en `change_log` no se lee sigue sin vencer hasta que el código nuevo lo escriba una vez.

### Cuarta revisión: Codex (CX-268R2) sobre `5c65a41`

Otro asiento, en otro contexto: **solicitar cambios**, 0 Blocker, 5 Major y 2 Minor. Orquestador pidió corregir tres Major y los dos Minor con código, y dejar dos Major como riesgo aceptado. Cada prueba nueva está en `retention-clock.test.ts` y **falla sobre `5c65a41`** (7 de 7); con el arreglo pasan.

| Hallazgo | Cierre | Prueba |
|---|---|---|
| Major: se borraba una foto que un borrador nuevo reutilizaba en `imageKeys`; solo se revisaban `photoKey` y `sharePhotoKey` | Corregido: una lista compartida, `IMAGE_KEY_FIELDS`, y la revisión de fotos incluye las listas de todos los registros vivos (D12). | «una foto que un borrador nuevo reutiliza…»; regresión: dos vencidas con la misma foto se anonimizan y la foto se borra. |
| Major: una corrida retiraba de la lista pendiente una llave que otra había vuelto a anotar; el respaldo leía `meta` antes que `records` | Corregido: anotaciones `<llave>.<id>`, cada corrida retira solo las suyas; el respaldo copia `meta` al final (D13). | «una corrida retira solo sus avisos…»; «una anonimización entre la copia de records y la de meta…». |
| Major: una fecha legada que SQLite mueve de día (`2023-02-31`, hora 24) se borraba antes o nunca | Corregido: una fecha vale solo si al pasarla a `julianday` y escribirla de nuevo queda igual, en SQL y en el Worker; si no, cuenta desde la hora del servidor o la última escritura (D3). | «una fecha legada que SQLite mueve de día…». |
| Major: un Worker anterior a #268 sobre la base nueva | Riesgo aceptado: producción nace con este Worker; regla en la guía 06 y en `ACTIVAR_DESPLIEGUE_Y_RELEASES.md`. | — |
| Major: 0004 aplicada sin `received_since_seq` | Riesgo aceptado con la misma regla; además la retención se pausa con `sin_marcador` (D14). | «sin el marcador de 0004 la retención se pausa…». |
| Minor: un título con forma de fecha imposible se rechazaba | Corregido: solo se validan los campos cuya regla es un instante (D11). | «un título que parece una fecha…», más un caso en `dictionary.test.ts`. |
| Minor: una corrida que saltaba un registro decía `ok` | Corregido: dice `incompleto` (D14). | «si una corrida salta un registro vencido…». |

Mutaciones detectadas: no excluir las listas de los candidatos al elegir la página (3 pruebas fallan) y aceptar cualquier fecha que `Date.parse` lea (1 falla).

| Comprobación (cuarta revisión) | Veredicto | Evidencia observada |
|---|---|---|
| Servidor | PASS | `tsc --noEmit` sin errores; Vitest 19 archivos, 192 pruebas (184 más 8); `respaldo.test.mjs` 7 de 7. |
| Shared | PASS | `tsc --noEmit` sin errores; Vitest 12 archivos, 118 pruebas. |
| Pruebas nuevas sobre `5c65a41` | PASS (fallan como se espera) | 7 de 7 fallan con el código anterior. |
| App | SKIP | No usa las funciones cambiadas. |
| Guía de producción `07 PRODUCCION Y TRASPASO.md` | SKIP | Solo existe en la rama `nube/234-produccion`, fuera de `main` y de esta rama; la regla queda en la guía 06 y en la de despliegue. |

## Cierre

Quinta revisión: Claude (nube), en un contexto limpio, sobre `bc6377b`. **Aprobado**: 0 Blocker, 0 Major, 3 Minor y 2 Question. Confirmó los siete arreglos de la cuarta revisión y que sus 7 pruebas fallan sobre `5c65a41`.

| Hallazgo | Cierre |
|---|---|
| Minor: el rollback automático de `deploy-qa.yml` (`wrangler rollback "$previous"`, y el de producción en `nube/65-deploy-prod`) regresa a un Worker anterior a #268 si una sonda falla en el despliegue que aplica 0004 | **Anotado, sin cambiar los workflows** (fuera de este cambio). En ese despliegue la versión anterior es siempre anterior a #268, así que el rollback rompería la regla de las guías: la retención vieja volvería a contar desde la fecha del teléfono y a ignorar las `imageKeys` ajenas mientras dure. En QA los datos son ficticios (D-039). Si pasa, se publica de nuevo un Worker con #268 en cuanto la sonda responda; está escrito en `ACTIVAR_DESPLIEGUE_Y_RELEASES.md` y en el diseño. El guard que propone la revisión (no hacer rollback si `0004_record_received.sql` estaba pendiente en esa corrida) queda para #65. |
| Minor: la propuesta y `readiness.json` decían «se revierte el código» y que `retencion/estado` no cambiaba; la propuesta no nombraba `backup.ts` ni `dictionary.ts` | Corregido: una sola reversa (corregir hacia adelante, sin volver a un Worker anterior, conservar 0004), el estado `sin_marcador` y los dos archivos. |
| Minor: `sin_marcador` sin procedimiento ni aviso | Corregido: la guía 06 dice cómo leer `retencion/estado` en la revisión semanal (es el único aviso) y trae el SQL que repone `received_since_seq` con el último `seq` escrito antes de aplicar 0004 según `d1_migrations`. La prueba «la reparación de la guía 06…» corre ese SQL: una clienta escrita antes de 0004 se anonimiza y una escrita después sin hora se conserva. Con `MAX(seq)` sin filtro, la que sugería la revisión, la prueba falla: la clienta escrita después se borra por la fecha del teléfono. |
| Question: quién garantiza que #268 llegue a `main` antes del primer despliegue a producción | Abierta para Ignacio y #65 / #234. Si producción ya tuviera un Worker anterior, el primer hallazgo sería Major. |
| Question: una foto reutilizada en un borrador que aún no se sincroniza | Abierta como condición para #92: hoy ninguna pantalla escribe `imageKeys`. |

El comentario en #268 con la nueva regla de reversión queda para quien abra el PR.

| Comprobación (cierre, árbol fusionado con `main` en `1bd5eb6`) | Veredicto | Evidencia observada |
|---|---|---|
| Merge de `main` | PASS | Merge normal; un solo conflicto, textual, en el índice de evidencia: se conservan E-062, E-065, E-067, E-068 y E-063. |
| Servidor | PASS | `tsc --noEmit` sin errores; Vitest 19 archivos, 193 pruebas (192 más la de la reparación); `respaldo.test.mjs` 7 de 7. |
| Shared | PASS | `tsc --noEmit` sin errores; Vitest 12 archivos, 127 pruebas (118 de esta rama más las de `main`). |
| App | PASS (solo tipos) | `tsc --noEmit` sin errores. Vitest y los recorridos de navegador no se corrieron: el cambio no toca `product/app`. |
| Mutación de la reparación | PASS | `MAX(seq)` sin filtro hace fallar la prueba nueva (1 de 1). |
| Aviso de workerd «code had hung» | WARN, clasificado | El mismo de [E-054](E-054-security-hardening.md), sin fallar pruebas. |
| `sdd:ready:archive -- --change retention-server-receipt-time --run-local` | PASS | 17 de 17, más `residency-state-review` PASS, sobre el commit anterior al archivo. |
| Archivo | PASS | OpenSpec local fijado: el change pasó a `openspec/changes/archive/2026-12-11-retention-server-receipt-time` y `product-data-model` se sincronizó (1 requisito modificado). |
| `openspec:validate` | PASS | 20 de 20, ya archivado. |
| `project-os:check` | PASS | Salida 0, incluido `debt:check` (39 items, plan 4 de 5). |
| `residency:state:test` | PASS | 33 de 33. |
| Despliegue, migración remota y Galaxy S21 | SKIP | Fuera de este trabajo. |
