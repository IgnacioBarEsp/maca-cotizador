# E-064 — Lo que no se envió no se pierde al cambiar de cuenta, P-13 C (#262)

Fecha: 11 de diciembre de 2026. Issue: [#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262). Rama: `nube/262-recuperar-rechazados`, sobre `b1174c2` (con P-06).

## Resultado

| Caso | Antes | Ahora |
|---|---|---|
| El teléfono perdió la credencial y conserva la base | Abría como si no hubiera cuenta; entrar otra vez borraba lo pendiente | Pide la contraseña de esa cuenta, renueva el mismo dispositivo y envía lo pendiente |
| Entra otra cuenta y hay trabajo sin enviar | Se borraba sin aviso | Muestra qué espera (pedidos con folio, pagos, clientas, cotizaciones, precios y fotos). La salida principal vuelve a la cuenta anterior y lo envía; la otra lo deja aparte en el teléfono |
| Vuelve a entrar la cuenta que dejó trabajo aparte | — | Su trabajo regresa a la cola como su propio dispositivo, con sus folios y fotos |
| Borrar lo apartado | — | Fila aparte, con la ventana de la casa que nombra lo que se borra |
| M1: aviso de un cambio de pedido rechazado | «Pedido.» | «Pedido D1-0007 …» |
| M2: pago rechazado por inválido | Quedaba enterrado | Espera en «Pagos por revisar» |
| M3: registros perdidos al restaurar el servidor | Nadie los leía | «Se perdió al restaurar tu cuenta» los lista para capturarlos otra vez |
| n1: «No la mandé» y enseguida «Ya la mandé» | La aceptación de la socia caía en conflicto | Vale, con su pedido y su anticipo; un envío nuevo o un cambio en medio siguen en conflicto |
| n2: el teléfono que tocó «No la mandé» | No se enteraba | «Tu socia ya tenía la respuesta de la clienta: «…» quedó aceptada.» |
| q1: sin catálogo cargado | «Quedó lista para enviar.» | Dice que los precios no se revisaron; se puede enviar igual |

## Diseño (P-13)

Tres estructuras a 360 × 800 y con texto al 200 %: A la casa (aviso y fila roja), B volver primero y borrar con ventana, C volver primero y dejarlo aparte. Gana C porque conserva lo pendiente. Ronda 2 tras la crítica: el correo sale de las etiquetas, la sección se llama «Sin enviar, solo en este teléfono» y borrar vive fuera del momento de entrar. Detalle en la [galería](../ux/11-galeria.md). Crítica: un subagente Claude independiente; faltan Gemini, Codex y los modelos locales.

## Comprobaciones

- app: `tsc` sin errores; `npm test` 64 archivos y 729 pruebas, más 9 de `node --test`.
- shared: `tsc` sin errores; 12 archivos y 116 pruebas.
- server: `tsc` sin errores; `npm test` 18 archivos y 166 pruebas, más 7 de `node --test`.
- Las pruebas M1, M2 y M3 de `nube/253-pruebas-revision` estaban en rojo sobre `b1174c2` y quedan en verde.
- `flows/registry.ts` cambia en un commit propio, porque P-06 y P-07 también lo tocan.

## Límites y pendientes

- El servidor no guarda el contenido de las revisiones; n1 se apoya en que «Ya la mandé» repite la fecha original y un «Enviar» nuevo escribe la suya. Un cliente fuera de la app podría cambiar la receta y reenviar con la fecha vieja en una sola operación.
- Si el servidor desconecta el teléfono de la cuenta nueva, el motor borra todo, también lo apartado. No se tocó `engine.ts` (#222 lo cambia).
- Un pago rechazado por una fecha futura queda por revisar, pero anotarlo en un pedido vuelve a validar la misma fecha: falta poder corregirla ahí.
- Sin recorrido en navegador: el entorno de la nube no tiene uno. Las capturas son maquetas con las fuentes y los colores de la casa.

## Rollback

Revertir los commits de la rama restaura el comportamiento anterior; lo apartado en un teléfono queda en `parkedWork` sin usarse y no afecta a la cuenta.
