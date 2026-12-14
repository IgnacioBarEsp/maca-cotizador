## Why

P-40 (#375) evitó que entrar borrara sin preguntar lo hecho sin cuenta, pero la única forma de entrar sigue siendo borrarlo. La opción B, «Llevarlo a mi cuenta», quedó como seguimiento en #374 porque los cambios locales chocan con el catálogo y los folios de la cuenta (ver `brownfield-baseline.md`).

## Riesgo de datos

| Riesgo | Cómo se cierra |
|---|---|
| La cuenta ya tiene datos | Solo viajan registros creados en el teléfono (clientas, cotizaciones, pedidos, pagos), con ids propios: se suman, no reemplazan. El catálogo y los precios no viajan. |
| Choque de ids | Los ids son UUID; si uno coincidiera, el Worker responde conflicto y queda «por revisar», nunca sobrescribe en silencio. |
| Clientas duplicadas | Una clienta capturada en los dos lados queda dos veces. No se fusiona por nombre (podría juntar a dos personas); queda como límite conocido. |
| Pagos | Viajan con su pedido (`initialPayment`) o como pago propio, en el orden en que se guardaron; el Worker valida que el pedido exista. |
| Folios | `L0-0001` se renumera con el código del dispositivo nuevo después de su `folioHighWater`; si se repitiera, el Worker agrega sufijo y lo marca para revisar. |
| Fotos | Viajan todas las de la cola: subir una foto de más no daña; perder la de una cotización sí. |
| Rechazo del Worker (autor, rol, referencia que no viajó) | Lo llevado se envía como el dispositivo nuevo **antes** de borrar; un rechazo o una respuesta que no llega no borra nada y descarta la copia. El autor `local` se reescribe con el uid de la cuenta. |
| Trabajo apartado de la misma cuenta | Se fusiona como el mismo dispositivo; uno revocado bloquea. |
| Corte de red | La copia se escribe aparte antes de borrar; el cambio de cuenta corre desde su marca (#262). Un corte deja el teléfono como estaba o termina desde la copia. Cada cambio conserva su `opId`, así que un reintento no duplica ni en el teléfono ni en el Worker. |
| Cambios a datos de muestra | Un cambio a un registro que no nació en el teléfono no tiene dónde caer: se queda fuera y se nombra. |
| Trabajo apartado de un dispositivo revocado | No se mezcla: «Llevarlo» se rechaza con un aviso y nada se borra (D-054 sigue igual). |

## What Changes

- `planLink` acepta `carryLocal` y devuelve `first-link` con `carry`.
- `carryLocalWork` copia lo que viaja al apartado de la cuenta como el dispositivo nuevo; `switchAccount` lo devuelve a la cola desde su marca. `describeCarry` nombra lo que viaja y lo que queda fuera.
- Cuenta: la ventana de la casa ofrece «Llevarlo a mi cuenta», «Seguir sin cuenta» y «Borrar de este teléfono y entrar» (P-43 A, por delegación). La bienvenida ofrece «Llevarlo a mi cuenta» bajo su aviso.
- Pruebas `src/shell/carryLocal.test.ts` (cortes en cada escritura y reintentos) y recorrido Edge `scripts/test-carry-local.mjs`.

## Non-goals

- Fusionar clientas repetidas o llevar cambios de precios y catálogo.
- Saber antes de entrar si la cuenta está vacía (P-43 B, descartada).
- Cambiar el Worker, el protocolo o el esquema.

## Surfaces

`ui`, `data-migration-sync`. Sin cambio de esquema, protocolo ni Worker.

## Rollback

Revertir el PR. Lo ya llevado es trabajo normal de la cuenta; nada queda en un formato nuevo.
