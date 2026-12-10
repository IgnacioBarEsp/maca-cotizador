# E-041 — Retención y anonimización de datos personales (#97)

- Fecha: 9 de diciembre de 2026.
- Issue: [#97](https://github.com/IgnacioBarEsp/maca-cotizador/issues/97).
- Change OpenSpec: [retention-anonymization](../../../openspec/changes/archive/2026-12-09-retention-anonymization/proposal.md).
- Decisiones: D-019, D-029, D-039 y D-044 en [03-decisions](../03-decisions.md); sección 6 de [10-data-model](../10-data-model.md) y sección 5.5 del [ADR](../08-architecture-decision.md).
- Runbook: [06 RESPALDO Y RESTAURACION](<../guia/06 RESPALDO Y RESTAURACION.md>).
- Datos: solo ficticios, creados por las pruebas. El gate sigue: no hay datos personales reales hasta que MACA confirme los plazos.

## Qué cambió

| Pieza | Antes | Ahora |
|---|---|---|
| Diccionario | `anonymizedAt` sin uso; solo el pedido toleraba faltar su dirección | `PERSONAL_FIELDS` por entidad, `anonymizeFields` (también limpia a quien recibió en el historial de entregas) y un campo personal obligatorio deja de exigirse con `anonymizedAt` |
| Retención | Ningún proceso aplicaba los plazos | `retention.ts` corre cada día en el Workflow `maca-respaldo`, antes del respaldo: pedidos, cotizaciones y clientas, en páginas de 8, como cambios del servidor con revisión, `change_log` y `seq` |
| Imágenes | Se quedaban en KV | Se borran antes del registro, salvo las que son `photoKey` o `sharePhotoKey` de un registro vivo |
| Rechazo | — | `sync.ts` rechaza como `anonymized` un parche de un teléfono que escribe un dato personal sobre un registro anonimizado |
| App | — | `readClient` descarta la ficha anonimizada, como una fusionada o borrada |
| Copias | 30 diarias | Además, la primera corrida del mes escribe `mensual-AAAA-MM` sin datos personales; se conservan 12, aparte de las diarias |

No cambian el protocolo, las dependencias, la configuración de wrangler ni ninguna pantalla.

## Validaciones

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `openspec validate retention-anonymization --strict` | PASS | Change válido |
| `npm run typecheck` en shared, Worker y app | PASS | Sin errores |
| Shared Vitest | PASS | 12 archivos y 115 pruebas, 4 en `test/retention-fields.test.ts` |
| Worker Vitest en workerd | PASS | 17 archivos y 141 pruebas, 7 en `test/retention.test.ts` |
| App Vitest | PASS | 51 archivos y 538 pruebas, una nueva en `src/quote/repository.test.ts` (ver advertencias) |
| Script `node --test scripts/respaldo.test.mjs` | PASS | 7 pruebas |
| `wrangler deploy --dry-run` | PASS | 138.80 KiB; enlaza `env.BACKUP_WORKFLOW (BackupWorkflow)` |
| Mutación: quitar el rechazo `anonymized` | PASS | La prueba del Worker falla, así que el rechazo está cubierto |
| Corrida en las cuentas de MACA | SKIP | Va con el despliegue (#65) y después de que MACA confirme los plazos. No se cuenta como verificado |

### Lo que prueba `test/retention.test.ts`

1. **Pedido vencido.** Un pedido entregado hace 31 días y uno cancelado hace 40 quedan sin dirección, destinatario, tarjeta, quien recibió ni imágenes, con `anonymizedAt`. Conservan folio, monto, notas de producción y estado, y siguen validando. El de 29 días no se toca. Sus imágenes salen de KV y las del reciente se quedan. Un dispositivo recibe el pedido anonimizado al sincronizar. Su parche con el nombre del destinatario se rechaza como `anonymized`, y uno con notas de producción pasa. Una segunda corrida no escribe nada en `change_log`.
2. **Cotizaciones.** Pierden sus imágenes:
   - la rechazada hace 31 días;
   - la enviada hace 91;
   - el borrador de 91;
   - la aceptada cuyo pedido ya se anonimizó.

   La enviada hace 89 no se toca. Una imagen que también es la foto de un ramo del catálogo se queda en KV.
3. **Clientas.** Una clienta de hace 800 días se conserva porque una ficha fusionada hacia ella tiene una cotización reciente. Lo mismo pasa con una que tiene un pedido abierto y con una de 700 días. Una inactiva de 760 días queda solo con canal, fechas y `anonymizedAt`, y sigue validando. Cuando la cotización de la fusionada envejece, la siguiente corrida limpia a las dos fichas del grupo.
4. **Meses de calendario.** El 31 de marzo menos un mes es el 28 de febrero, y el 29 de febrero menos 24 meses es el 28 de febrero.
5. **Presupuesto.** Una página de 8 pedidos usa 34 consultas o menos de las 50 del plan Free.
6. **Falla aislada.** Si los pasos de la retención fallan, el respaldo termina `ok` y `retencion/estado` dice `error`, sin contenido.
7. **Copia mensual.** La primera corrida de noviembre escribe `mensual-2026-11`. Ningún cliente, cotización ni pedido descifrado tiene un campo personal, y todos llevan `anonymizedAt`. El nombre ficticio no aparece. La segunda corrida del mes no la reescribe. De 13 mensuales quedan las 12 más recientes, y la clienta en D1 conserva su nombre.

## Alcance visual y continuidad del protocolo 08

Este change no agrega componentes, pantallas, textos ni cambios de diseño.

- **Paso 0:** se arregla con el dato. Una clienta anonimizada se ve como una borrada.
- **Contrato de diseño:** `designContract.test.ts` pasa 95 de 95.
- **Pruebas visuales:** no se repitieron. Ninguna pantalla cambia, y LM Studio estaba ocupado por otro agente (un modelo a la vez). Sigue vigente la auditoría de cada pantalla que muestra el efecto:

| Pantalla y efecto | Auditoría vigente |
|---|---|
| Clientes, lista: la ficha anonimizada no aparece | [E-021](E-021-client-relationships.md): primer vistazo PASA; prueba en frío FALLA, señal de la primera ronda, aceptado por Ignacio el 1 de diciembre |
| Editor de cotización: «Para: Sin asignar» | [E-022](E-022-quote-editor-in-place.md): primer vistazo PASA; prueba en frío FALLA en «Ver tarjeta», aceptado por Ignacio el 1 de diciembre (como en E-027) |
| Detalle del pedido: solo el folio, sin «Recibe…» ni dirección | [E-023](E-023-order-detail-in-place.md): prueba en frío PASA y primer vistazo PASA, en reposo y en entrega |
| Agenda de pedidos: la fila sin «Recibe…» | [E-025](E-025-list-title-filters.md): prueba en frío PASA y primer vistazo PASA |

## Advertencias clasificadas

- **«The Workers runtime canceled this request because it detected that your Worker's code had hung»**. Aparece una vez por corrida del Worker, igual que en [E-038](E-038-encrypted-backup-and-restore-drill.md): es ruido del motor local de Workflows. Vitest sale con código 0.
- **`designContract.test.ts` falló en la corrida completa de la app de esta PC.** Fue la regla de cajas blancas de #201, por tiempo: `Test timed out in 5000ms`, sin aserción fallida. Pasó una vez, y otra tras fusionar main con #116 (550 de 551). Sola pasa siempre (95 de 95, y 145 de 145 junto con `repository.test.ts`). Este change no toca ese archivo ni ninguna pantalla, así que se clasifica como intermitente por carga de la PC; en CI la suite queda en verde.

## Riesgos y límites

- **Plazos.** Un plazo mal puesto borra sin vuelta atrás. Los valores salen solo de `setting/global`, validado por el diccionario, y las pruebas fijan cada frontera un día antes y un día después.
- **Restaurar.** Una copia anterior trae de vuelta lo que ya se había borrado, hasta la siguiente corrida diaria. El runbook pide revisar `retencion/estado` al día siguiente.
- **CPU.** Los 10 ms por paso del plan Free no se miden en local. Se miden con la copia diaria en el primer despliegue con llave (#65).
- **Más conservador que la tabla.** La sección 6 habla de «sin pedidos entregados». La retención tampoco borra a una clienta con una cotización reciente o con un pedido abierto (diseño, D3).

## Revisión adversarial

La hizo Claude el 9 de diciembre de 2026, con las dos mitades, código y diseño. Codex, kimi y big-pickle estaban sin cupo, y el modelo local estaba ocupado por otro agente. El resultado fue cero Blockers y cero Majors:
- dos Minors corregidos: el desborde de meses al final del mes y la nota de Time Travel en el runbook;
- los demás, aceptados con su razón.

La tabla completa está en el [diseño del change](../../../openspec/changes/archive/2026-12-09-retention-anonymization/design.md).

### Segunda revisión, independiente (9 de diciembre de 2026)

La hizo un subagente de Claude en un contexto limpio, con pruebas de sondeo. Codex no tenía cupo. Encontró 1 Major, 5 Minors y 2 Questions.

| Hallazgo | Clase | Resolución |
|---|---|---|
| Las páginas de clientas incluían a las activas: con unas 320 activas antes, una inactiva nunca se alcanzaba y el estado decía `ok` | Major | Corregido: el filtro del grupo inactivo va en el SQL, con la cadena de `client_alias` resuelta en una consulta recursiva. Prueba: 10 activas antes de una inactiva y la primera página la anonimiza |
| La venta de mostrador sobre un borrador anonimizado devolvía los datos personales | Minor | Corregido: se rechaza como `anonymized`. Prueba en `orders.test.ts` |
| Una cotización aceptada sin pedido vivo, porque nunca se convirtió o porque se borró el pedido, no perdía sus imágenes | Minor | Corregido: el plazo de destinatarios corre desde `acceptedAt`. Prueba con las dos y con una de pedido abierto que se respeta |
| Cualquier error del lote contaba como «saltado» y el estado decía `ok` | Minor | Corregido: solo la guarda `abort_guard` se salta; otro error detiene la corrida y el estado dice `error`. Pruebas de los dos caminos |
| Un rezago de imágenes podía gastar las 1000 escrituras diarias de KV del plan Free y frenar el respaldo | Minor | Corregido: 300 imágenes por corrida y estado `incompleto`; el registro cuyas imágenes no caben espera. Prueba con un presupuesto de 2 |
| Los datos personales siguen en los teléfonos: imágenes en caché `img:` y ediciones rechazadas | Minor | Pendiente para la app en [#222](https://github.com/IgnacioBarEsp/maca-cotizador/issues/222): limpiar la caché al recibir `anonymizedAt` y cambiar el aviso «vuelve a guardar», que pasa por el protocolo 08 |
| Restaurar una copia mensual anonimiza todo | Question | Resuelta en el runbook: la mensual sirve solo para las cuentas cuando no queda una diaria |
| Notas de pedido, motivos y títulos de cotización sobreviven a la retención | Question | Para MACA, con los plazos: coincide con la especificación; se revisa si el ADR pide más |

Corridas después de los arreglos: Worker 146 de 146 (antes 141), script de restauración 7 de 7 y `tsc` sin errores. El aviso «code had hung» de workerd también sale en `main` (134 de 134), así que ya existía.
