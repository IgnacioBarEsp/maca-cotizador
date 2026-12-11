# E-058 — Datos personales en el teléfono tras la retención

El 11 de diciembre de 2026 se comprobó en local el [cambio #222](../../../openspec/changes/clean-personal-data-on-device/design.md), con personas, teléfonos e imágenes ficticias. Continúa la retención del servidor de [E-041](E-041-retention-anonymization.md). El cambio sigue abierto: falta la revisión adversarial.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| El problema existe | PASS · reproducido | Las pruebas nuevas, sobre una copia de `715a1b0`, fallan en 8 de 9 casos. En KV las imágenes ya se borraban; en el teléfono, no. |
| Limpieza en los tres almacenes | PASS | El contrato común se ejecuta en memoria, IndexedDB y SQLite. Rechazos y conflictos quedan visibles sin el dato; los de otra ficha y lo pendiente no cambian. |
| Interrupción a mitad | PASS | En SQLite, un corte tras limpiar el registro y antes de borrar la imagen revierte todo y el reintento termina. En IndexedDB, un aviso quitado durante la limpieza no reaparece. En el motor, el cursor no avanza si la escritura falla. |
| Servidor y teléfono juntos | PASS | Con el Worker real en pruebas: tras `runRetention`, un teléfono con una edición sin conexión y una imagen descargada queda sin el dato. |
| Nada pendiente se pierde | PASS | Sobreviven la edición sin enviar, la foto en cola, la foto del catálogo, la imagen compartida con otro registro y el monto de un pago sin guardar. |
| Recorrido en Edge | PASS · simulado | `test-device-retention.mjs`, 360 × 800, con la sesión y la base cifrada reales y un servidor simulado: edición sin conexión, rechazo y aviso; desconexión y recarga; «Olvidé mi clave», «Cancelar» y confirmar. |
| Regresión | PASS | Vitest: App 687 en 61 archivos, Worker 158 en 18 y Shared 127 en 13. TypeScript sin errores. Edge: Ajustes, ventanas sobre el bloqueo, Catálogo, tarjeta, ficha de la clienta y recuperación de pagos. |
| Teléfono Android | SKIP | No se probó `secure_delete` con SQLCipher ni una desconexión interrumpida en un equipo real. La apertura que la termina se revisó en código, sin prueba automática. |
| Rollback | SKIP | Sin migración ni cambio de formato. El ensayo queda para el archivo. |
| Revisión adversarial | SKIP | Pendiente, en contexto limpio. |

## Revisión visual

El único cambio visible es el texto de un aviso en «Tu cuenta y este teléfono».

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | Pendiente: falta elegir el texto y darle su fila en la [galería](../ux/11-galeria.md). Hasta entonces `residency:state:check` da FAIL. |
| Huecos y distancia | El aviso y «Quitar aviso» conservan su lugar. |
| Alcance de los patrones | Mismo aviso de texto; ningún patrón nuevo. |
| Símbolos | Ninguno nuevo. |
| Familia | Sans, como los demás avisos. La frase repite la introducción de la sección. |
