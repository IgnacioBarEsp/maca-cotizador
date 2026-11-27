# E-015 — Cotizador desde un ramo

Estado al 27 de noviembre de 2026. Verificación local del cambio [#112](https://github.com/IgnacioBarEsp/maca-cotizador/issues/112).

| Verificación | Resultado | Evidencia |
|---|---|---|
| Dominio compartido | PASS | 72 pruebas y TypeScript |
| Worker | PASS | 98 pruebas de workerd, 12 semillas de convergencia y presupuesto D1 comprobado |
| App | PASS | 137 pruebas y TypeScript después de los ajustes de autoguardado, vista previa y vigencia |
| Edge en perfil aislado | PASS | 16 escenarios y 0 errores de consola. Precio en dos toques, descuento con motivo, cliente obligatorio, teléfono repetido, aviso de precio, búsqueda, vencimiento derivado y reenvío congelado |
| Tarjeta compartida en Edge | PASS | PNG real de 370 × 272. La prueba simuló el destino y el portapapeles. Los centinelas de costos, receta, nota y teléfono no aparecen |
| Datos privados CA-COT-03 | PASS | Casos 1 a 5 coinciden en costo y referencias. El diagnóstico coincide con el costo correcto y confirma el desvío descrito en [E-013](E-013-calculation-validation-cases.md) |
| Catálogo ficticio | Parcial | [Lista y recetas](catalogo-demo-cotizador.md). La importación y los ocho precios se comprobaron localmente. Quedan por cargar desde la interfaz y completar dos fotos |
| APK de prueba local | PASS en Android emulado | ADB reportó 16 384 bytes por página. Se probó arranque, edición sin conexión, persistencia, ficha, tarjeta y hoja de compartir de Android. El APK interno de EAS conserva su gate independiente. |
| Hápticos y condiciones físicas del Galaxy S21 | Pendiente | Verificación en hardware para respuesta táctil y comportamiento específico de Samsung |

La interfaz conserva la dirección B, con el precio a la vista al abrir el ramo y una tarjeta de envío separada de los controles internos. Para B-4, «Lista para enviar» y su PNG incluyen la foto del ramo del catálogo cuando está disponible; se verificó en la web (Edge sin ventana) y queda pendiente repetirlo en el S21. Al enviar, la llave de esa foto se congela en la cotización (`sharePhotoKey`), así que al volver a compartir sale la misma aunque después cambie la del ramo. La tarjeta también incluye el anticipo y la fecha exacta de vigencia. La exportación conserva el valor de `shareImage` y excluye la imagen de referencia del cliente.

- PASS en Edge sin ventana bajo la política de contenido de QA. La tarjeta mostró la foto ficticia cargada desde el catálogo y el PNG de 370 × 444 incluyó 53 609 píxeles del color centinela. El destino de compartir se simuló. TypeScript, 137 tests de la app y OpenSpec en modo estricto pasaron.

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

## Android emulado y archivo de EAS

- Android 15 API 35, imagen Google APIs de 16 KB, x86_64. El APK release local del código nativo de `1c6a7d5` se compiló con Gradle 9.3.1 desde una ruta corta de Windows después de que Ninja falló en la ruta larga. SHA-256 `cb85665b850f374e9e475498f2698b9412bd34be18ee5a3a77b4eb431878ee01`. El verificador reportó 20 bibliotecas compatibles, incluida SQLite. La instalación y el arranque pasaron. La suite de contrato de almacenamiento pasó 10 de 10 en SQLCipher, ejecutada desde «Ayuda técnica» del APK.
- Con un ramo ficticio: precio disponible en dos toques, historial vacío si solo se consulta y borrador persistente al ajustar cantidad sin red, forzar el cierre y abrir de nuevo. Al preparar el envío, el precio bajo exigió motivo. Guardar la ficha abrió la tarjeta. Compartir como imagen abrió el selector real de Android. Se cerró el selector y se registró la aceptación. No hubo destinatario real.
- EAS CLI 24.8.0, `build:inspect --platform android --profile preview --stage archive`. El verificador aceptó 111 archivos de `product/app` y `product/shared`. La configuración raíz omitía inicialmente el producto. Se corrigió en `53dbdf3`.
- En Edge se verificó que el campo de precio conserva un único indicador de foco visible color tinta de 2 px. El recorrido adversarial de 16 escenarios pasó en la misma exportación, con 0 errores de consola.

## Entorno ficticio desplegado

- Web y Worker de QA con D1 y KV independientes. El acceso y las referencias de la versión desplegada se conservan en la carpeta privada. Las tres migraciones D1 pasaron.
- La página, `manifest.json` y `sw.js` devolvieron HTTP 200. `/api/v1/pull` sin credencial devolvió HTTP 401.
- Firebase se verificó en Spark, USD 0 al mes. Se crearon dos usuarias ficticias. Ambas obtuvieron `403 not_allowed` antes de agregar sus UIDs a D1. Las contraseñas de prueba quedan fuera del repositorio.
- PASS en la API desplegada. Dos cuentas y dos instalaciones preservaron autoría y revisión. Del alta al pull inmediato se observaron 503 ms. Al editar en sentido inverso con pull programado a 12 s se observaron 12.250 s. D1 empleó 8 sentencias para alta, 10 para edición y 4 para cada pull. El Worker rechazó costo incoherente, cambio de origen y teléfono fuera de E.164 sin cambiar la revisión.
- PASS en la API desplegada el 27 de noviembre de 2026. La cuenta B recibió el borrador creado por A en 12.230 s desde la confirmación del alta, con pull programado a los 12 s, autoría de A y revisión 1. A lo marcó como enviado y B recibió la revisión 2. El Worker rechazó el cambio de precio de B con `frozen_quote:finalPriceCents`. Otro pull confirmó el estado enviado, el precio original y la revisión 2.
- PASS en rollback. Se desplegó temporalmente una segunda versión y se restauró la versión anterior al 100 %. Los probes de página, manifiesto y consulta sin sesión volvieron a dar 200, 200 y 401.
- PASS en CPU del Worker desplegado el 27 de noviembre de 2026. En una segunda ejecución del mismo flujo, Wrangler Tail registró `cpuTime` de 3 ms para el push que creó una cotización y 4 ms para el pull incremental que la devolvió. Ambas solicitudes fueron HTTP 200 y quedaron bajo el máximo de 10 ms. La pareja se identificó por el orden de las solicitudes etiquetadas en la sesión de prueba. Los 12.227 s observados en el cliente para esta ejecución incluyen la espera programada.
- Quedan el negativo con un token auténtico de un proyecto Firebase distinto y las pruebas en hardware. Las pruebas de sincronización anteriores corresponden a clientes de prueba de la API.
