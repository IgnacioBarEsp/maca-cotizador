# E-058 — Datos personales en el teléfono tras la retención

El 11 de diciembre de 2026 se comprobó en local el [cambio #222](../../../openspec/changes/archive/2026-12-14-clean-personal-data-on-device/design.md), con personas, teléfonos e imágenes ficticias. Continúa la retención del servidor de [E-041](E-041-retention-anonymization.md). El cambio sigue abierto: faltan Android, el rollback y la fila de la galería.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| El problema existe | PASS · reproducido | Las pruebas nuevas, sobre una copia de `715a1b0`, fallan en 8 de 9 casos. En KV las imágenes ya se borraban; en el teléfono, no. |
| Limpieza en los tres almacenes | PASS | El contrato común se ejecuta en memoria, IndexedDB y SQLite. Rechazos y conflictos quedan visibles sin el dato; los de otra ficha y lo pendiente no cambian. |
| Interrupción a mitad | PASS | En SQLite, un corte tras limpiar el registro y antes de borrar la imagen revierte todo y el reintento termina. En IndexedDB, un aviso quitado durante la limpieza no reaparece. En el motor, el cursor no avanza si la escritura falla. |
| Servidor y teléfono juntos | PASS | Con el Worker real en pruebas: tras `runRetention`, un teléfono con una edición sin conexión y una imagen descargada queda sin el dato. |
| Nada pendiente se pierde | PASS | Sobreviven la edición sin enviar, la foto en cola, la foto del catálogo, la imagen compartida con otro registro y el monto de un pago sin guardar. |
| Recorrido en Edge | PASS · simulado | `test-device-retention.mjs`, 360 × 800, con la sesión y la base cifrada reales y un servidor simulado: edición sin conexión, rechazo y aviso; desconexión y recarga; «Olvidé mi clave», «Cancelar» y confirmar. |
| Aviso sin quitar con otra edición detrás (M1) | PASS | La prueba falla en `a232c05`. Ahora el rechazo se limpia, lo pendiente se conserva y se envía, y el registro queda limpio. |
| Regresión | PASS | Vitest: App 692, Worker 160 y Shared 132. TypeScript sin errores. Edge tras la revisión: Ajustes y ventanas sobre el bloqueo. Catálogo, tarjeta, ficha de la clienta y recuperación de pagos se recorrieron en `a232c05` y no se repitieron. |
| Teléfono Android | SKIP | No se probó `secure_delete` con SQLCipher ni una desconexión interrumpida en un equipo real. La apertura que la termina se revisó en código, sin prueba automática. |
| Rollback | SKIP | Sin migración ni cambio de formato. El ensayo queda para el archivo. Regla de #268: del lado del servidor se corrige hacia adelante con un Worker nuevo, sin volver a uno anterior a #268 ([guía 06](../guia/06%20RESPALDO%20Y%20RESTAURACION.md)). |
| Revisión adversarial | PASS | Contexto limpio, sobre `a232c05`: 0 Blocker, 2 Major, 9 Minor y 2 Question. M1 corregido; M2 ya existía y pasa a #262. Lo demás, corregido o explicado en el [diseño](../../../openspec/changes/archive/2026-12-14-clean-personal-data-on-device/design.md). Las correcciones no tuvieron una segunda lectura. |
| Segunda revisión adversarial, H1 y H2 (11 de diciembre de 2026, nube) | PASS · Vitest | Sobre #268 (`nube/268-retencion-hora-servidor`) con #222 fusionado. H1: cuando el pedido que ganó un `order_exists` llega anonimizado, el conflicto ya no guarda destinataria, teléfono, dirección ni mensaje de la venta perdedora (la foto de la venta perdedora no tenía prueba propia en esta ronda; la tiene desde la tercera revisión). H2: un pedido rechazado que el servidor nunca guardó pierde sus datos personales y su foto cuando su cotización llega anonimizada; conserva su motivo, porque el servidor nunca vio un dato personal ahí. Regla única en `followsCleared` (`shared/src/protocol/retention.ts`), usada por los tres almacenes y por la limpieza de fotos. Las 2 pruebas de la revisión fallaban antes y pasan; quitar cualquiera de las dos partes vuelve a fallar una. Al fusionar con F-16, un grupo de cambios con uno vencido dice que pasó el plazo (1 prueba nueva). Shared 148, App 832, Worker 200 en 20 (con H3 y H4 en verde gracias a #268), TypeScript sin errores. |
| Tercera revisión de H1 y H2 (12 de diciembre de 2026, nube) | PASS · Vitest | La revisión adversarial de H1 y H2 encontró que una lápida contaba como plazo vencido: si la socia borraba la cotización o el pedido ganador, la captura perdía destinataria, dirección y foto aunque el plazo no hubiera pasado, y borrar la cotización en el teléfono borraba la foto de un pedido rechazado. Ahora `followsCleared` sigue solo registros anonimizados, en los tres almacenes y en la limpieza de fotos. Además, la captura que sigue a su cotización vencida toma su `anonymizedAt`, así un pedido con envío sigue en «Pedidos por revisar» sin dirección ni destinataria, y el aviso no pide volver a guardarlo. 4 pruebas de app (A1 a A4) y 2 de shared (la foto de la venta perdedora, y el ganador borrado) fallaban antes o al quitar su parte del arreglo. Shared 150, App 836, Worker sin cambios, TypeScript sin errores. |

## Revisión visual

El único cambio visible es el texto de un aviso en «Tu cuenta y este teléfono».

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-10, variante A: «Pasó el plazo para guardar sus datos personales y se borraron. Este cambio ya no se puede guardar.» La fila de la [galería](../ux/11-galeria.md) se añade al fusionar; hasta entonces `residency:state:check` da FAIL. |
| Huecos y distancia | Tres líneas a 360 px, sin desborde. El aviso y «Quitar aviso» conservan su lugar. |
| Alcance de los patrones | Mismo aviso de texto; ningún patrón nuevo. |
| Símbolos | Ninguno nuevo. |
| Familia | Sans, como los demás avisos. La introducción de la sección dice «Se quedó lo que ya estaba guardado.»; #256 la cambia. |

## Cierre en la PC

13 de diciembre de 2026, orquestador, datos ficticios. Rama `sdd/issue-222-device-retention` con `main` (#262 y #281).

- Fusión con `main`: un choque en `deviceNotices.ts`. Se conservaron los avisos de pagos de #262 y el de plazo vencido de #222, que va antes del aviso general de pagos. tsc y Vitest de la app pasan: 978 de 978.
- Edge, `test-device-retention.mjs` completo. El recorrido, escrito sin navegador, tenía tres pasos viejos que se corrigieron:
  - «Quitar aviso» deja «Deshacer» mientras la pantalla sigue abierta (P-07), y el aviso se va al salir.
  - Después de volver a vincular, el recorrido espera la descarga antes de contar los registros.
  - Se agregó el aviso P-10 a 320 × 640 con texto al 200 %, sin palabras partidas ni desborde.
- Reversa: una base limpiada por #222, con un cambio rechazado por plazo vencido, la abre el almacén de `main`. No muestra ningún dato personal, conserva el cursor y guarda un cambio nuevo, y #222 la vuelve a abrir. Este cambio no sube la versión de la base.
- Pendiente fuera de este cambio: TalkBack y la prueba en Android en el S21 (#254); la confirmación de plazos de MACA antes de cargar datos reales (#92).

