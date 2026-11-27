# E-015 — Cotizador desde un ramo

Estado al 27 de noviembre de 2026. Verificación local del cambio [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112).

| Verificación | Resultado | Evidencia |
|---|---|---|
| Dominio compartido | PASS | 71 pruebas y TypeScript |
| Worker | PASS | 97 pruebas de workerd, 12 semillas de convergencia y presupuesto D1 comprobado |
| App | PASS | 134 pruebas y TypeScript después de los ajustes de autoguardado, vista previa y vigencia |
| Edge en perfil aislado | PASS | 16 escenarios y 0 errores de consola. Precio en dos toques, descuento con motivo, cliente obligatorio, teléfono repetido, aviso de precio, búsqueda, vencimiento derivado y reenvío congelado |
| Tarjeta compartida en Edge | PASS | PNG real de 370 × 272. La prueba simuló el destino y el portapapeles. Los centinelas de costos, receta, nota y teléfono no aparecen |
| Datos privados CA-COT-03 | PASS | Casos 1 a 5 coinciden en costo y referencias. El diagnóstico coincide con el costo correcto y confirma el desvío descrito en [E-013](E-013-calculation-validation-cases.md) |
| Catálogo ficticio | Parcial | [Lista y recetas](catalogo-demo-cotizador.md). La importación y los ocho precios se comprobaron localmente. Quedan por cargar desde la interfaz y completar dos fotos |
| APK, Android emulado y entorno desplegado | Pendiente | Android 15, API 35, arranca en x86_64 y ADB reporta 16 384 bytes por página. Gradle prepara el APK release local. El entorno desplegado tiene un gate separado. |
| Hápticos y condiciones físicas del Galaxy S21 | Pendiente | Verificación en hardware para respuesta táctil y comportamiento específico de Samsung |

La interfaz conserva la dirección B, con el precio a la vista al abrir el ramo y una tarjeta de envío separada de los controles internos. La tarjeta no incorpora la foto de la referencia visual. Incluye el anticipo y la fecha exacta de vigencia, conforme al alcance compartido.

## Revisión adversarial local

| Hallazgo | Ajuste verificado |
|---|---|
| Una edición de otra cuenta podía quedar congelada al enviar una tarjeta abierta | El repositorio comprueba la versión vista y los datos de la tarjeta antes de cambiar el estado. Cubierto en app y Edge |
| Una recarga fallida tras una escritura podía provocar un segundo guardado | La sesión conserva el resultado de la escritura y programa el push. Cubierto por pruebas de app |
| Un fallo en un guardado activo podía perder el temporizador de la edición posterior | El autoguardado reintenta la edición reciente. Cubierto por pruebas de app |
| Cambiar solo la vigencia podía reescribir precios actualizados por la socia | Se omiten los campos sin editar. Cubierto por pruebas de app |
| La cadena de revisiones podía tomar como propia una operación de otra instalación | El Worker exige que la cadena sea de la misma instalación. La prueba de dos cuentas conserva la cotización enviada y reporta conflicto |
| El Worker podía aceptar fechas incoherentes o atribuir un alta a otra cuenta | Comprueba fechas de transición, congela el cliente al enviar y valida la autoría con la cuenta autenticada |

En Edge se midió escala 0.97, transición de 120 ms y vuelta a escala 1 al interrumpir el toque. Con movimiento reducido y en los controles de cantidad se observó respuesta inmediata sin escala. La revisión estática de movimiento se contrastó en Edge. La interacción física queda pendiente.
