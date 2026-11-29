# E-018 · Deuda de producto y gates de D-041

Ensayo de QA del 28 de noviembre de 2026. Correcciones y comprobaciones locales del 29 de noviembre. Cambio [pay-product-debt](../../../openspec/changes/archive/2026-11-29-pay-product-debt/TLDR.md), issue #128.

## Deuda de producto

| Deuda | Corrección y evidencia local |
| --- | --- |
| `debt-2d5ea0e0bcb9` | El borrador compara sus referencias guardadas con las actuales de «Mis precios». «Usar los precios de hoy» recalcula con ellas y conserva el precio escrito y su motivo. Pruebas de repositorio. |
| `debt-cf50bba05479` | El aviso conserva su animación al cambiar el texto. En el teléfono, si se retira a media entrada, la salida parte de la opacidad actual. Con movimiento reducido solo cambia la opacidad en 150 ms. Prueba de la transición de salida y medición cuadro a cuadro del reemplazo en Edge. La salida a media entrada está cubierta por la función que ejecuta el componente en el teléfono. La medición en hardware Android sigue pendiente. |
| `debt-1aca42491fcd` | La copia local se conserva tras un rechazo definitivo y el ramo avisa junto a las acciones para tomar o elegir otra foto. Un fallo de red deja la foto pendiente. La prueba de pantalla procesa un rechazo, renderiza el ramo con su aviso y ambas acciones, comprueba que otra foto no hereda el aviso y verifica que un error de red mantiene la foto pendiente. |


## Decisión de la revisión adversarial

La revisión independiente de #128 (B-01 y M-01) mostró que una foto sin referencia en D1 todavía puede pertenecer a un borrador local o a un respaldo. Se retiró la limpieza automática de KV del cambio. `debt-bd132967e1a2` sigue abierta. El diseño futuro requiere candidatas marcadas al eliminar o reemplazar una referencia conocida, referencias materializadas e indexadas, una gracia mayor que la retención de respaldos y Time Travel, una copia anterior al borrado y un simulacro de restauración conjunta de D1 y KV.

El constructor 1.0.0 rechaza volver a capturar un assessment con contenido distinto y tampoco tiene una operación de reapertura. Se corrigieron en Git el assessment activo, la captura y el registro canónico para retirar solo la resolución que quedó invalidada. La captura original sigue en el historial.

## Gates contra QA

| Gate | Resultado | Evidencia |
| --- | --- | --- |
| Edge de escritorio | PASS de recuperación | La web abierta sin red recuperó el borrador ficticio y su aviso de cambios por enviar después de cerrar por completo el navegador y volver a abrir el mismo perfil. `navigator.storage.persisted()` devolvió `false` antes y después. |
| Chrome de escritorio | PASS de recuperación | La web abierta sin red recuperó el borrador ficticio y su aviso de cambios por enviar después de cerrar por completo el navegador y volver a abrir el mismo perfil. `navigator.storage.persisted()` devolvió `false` antes y después. |
| Token auténtico vencido en `/api/v1/link` | PASS | HTTP 401 `unauthenticated`. Las 13 tablas revisadas quedaron idénticas. |
| Token auténtico vencido en `/api/v1/pull` | PASS | HTTP 401 `unauthenticated` con el mismo token como Bearer. Las 13 tablas revisadas quedaron idénticas. Pull exige una credencial Device. |
| Token auténtico de otro proyecto de Firebase | SKIP | El inventario de Firebase confirmó un segundo proyecto accesible. No hay credencial ficticia disponible para ese proyecto, como se registró en [E-015](E-015-build-quoter.md). |

Los dos navegadores se ejecutaron en modo sin ventana con perfiles de prueba separados. Se usó la cuenta ficticia existente y cada borrador quedó local porque la conexión se interrumpió antes de editar. La recuperación en el mismo perfil demuestra persistencia después del cierre. La API de almacenamiento confirma que ambos navegadores dejaron el espacio sin reserva contra desalojo.

Firebase emitió el token de una cuenta ficticia existente. Se esperó hasta que pasó su fecha real de vencimiento y se enviaron las dos solicitudes con el token original. El bloque terminó 19 segundos después del vencimiento. Se comparó en memoria el SHA-256 de las filas ordenadas de cada tabla antes del vínculo, entre solicitudes y al final. Coincidieron los tres resultados para las 13 tablas legibles, incluida la secuencia de SQLite y el historial de migraciones. Se excluyó la tabla interna del proveedor. El vínculo comprueba la caducidad del token. El pull comprueba que ese token no sea aceptado como credencial de la app.

No se crearon cuentas ni proyectos. Siguen abiertos la web sin conexión en iPhone, el desalojo real del navegador, la fusión y la anonimización, y la restauración en las cuentas definitivas.

## Reproducción del aviso en Edge

1. En una copia de desarrollo, montar `Notice` de `src/ui/kit` dentro de un contenedor de ancho completo. Usar el mismo nodo React, sin cambiar su `key`. Mostrar `<Notice animated tone="warn">{texto}</Notice>` solo cuando haya texto.
2. En un botón del kit, poner «Primer aviso en curso» en el estado y, con `setTimeout` de 70 ms, cambiarlo por «Esta foto quedó solo aquí. Tómala de nuevo o elige otra para guardarla en tu cuenta.». Exportar con `expo export --platform web` y servir la compilación local por HTTP.
3. En Edge, registrar con `requestAnimationFrame` durante 360 ms. Por cuadro, leer `textContent` de `[aria-live="polite"]` y `getComputedStyle(elemento.parentElement).opacity`. Buscar el primer cuadro del segundo texto. Debe conservar el progreso del anterior, seguir por debajo de 1 y alcanzar 1 al terminar. Repetir con la preferencia `prefers-reduced-motion: reduce` y comprobar que el estilo calculado de `transform` sea `none`.

| Edge 158.0.4370.45 | Cuadros | Opacidad antes del cambio | Opacidad al cambiar | Final |
| --- | --- | --- | --- | --- |
| 1280 px, movimiento normal | 23 | 0.781 | 0.878 | 1 |
| 390 px, movimiento reducido | 23 | 0.796 | 0.903 | 1 |

En los dos anchos, la prueba local mostró el aviso completo sin desbordamiento horizontal. Las dos acciones midieron 56 px de alto. Tab enfocó «Cambiar foto» y el árbol de accesibilidad de Edge mostró ambos nombres y la región viva `polite`. Se comprobó el aviso crema-dorado del kit (`#FBF2D3`) contra el lenguaje visual de las tarjetas y acciones de la [dirección B](../ux/07-contrato-visual.md). La prueba de `RamoScreen` confirma que el ramo usa el aviso y esas acciones tras el rechazo real de la cola. La observación del lector de pantalla en un teléfono queda fuera de este ensayo web.

## Alcance de autenticación y recuperación

- El límite de confianza de D-041 sigue entre Firebase, que emite el token de identidad, y el Worker, que emite y exige la credencial del teléfono para pull. Perder la vigencia del token o presentarlo en lugar de esa credencial no debe permitir vincular, leer ni escribir. Las pruebas locales del Worker comprueban caducidad, firma, proyecto y lista permitida. El negativo en QA usa un token ficticio existente y consultas D1 de solo lectura. El token del otro proyecto sigue en SKIP.
- `git diff --exit-code origin/main -- product/server` devolvió 0 y diff vacío. El change solo entrega interfaz y documentación. La retirada de la migración y del cron elimina la necesidad de coordinar cambios en D1 y KV en este change.
- Se verificó el rollback local con un índice Git temporal. Se cargó `HEAD` con `git read-tree`, se aplicó en reversa el diff binario de `product/app` con `git apply --reverse --cached` y se compararon app, shared y server contra `origin/main`. Las tres rutas coincidieron y no cambió el árbol de trabajo. El rollback operativo consiste en volver al artefacto anterior de la app, que ignora la marca local de fotos rechazadas. Las solicitudes negativas de QA no requirieron restaurar datos.

### Comprobaciones automáticas

- Comprobación de enlaces: 84 relativos en 10 Markdown, 0 rotos. E-018 queda a dos saltos del README raíz. El barrido local de líneas añadidas dio 0 coincidencias para llaves Firebase, JWT, URLs workers.dev, claves privadas y tokens GitHub.
- Shared: 86 pruebas. App: 188 pruebas, más 3 de exportación. Worker: 101 pruebas. Typecheck de los tres paquetes en verde.
- OpenSpec estricto, estado de residencia, sync del constructor, paridad de sync, OPSX y presupuesto de deuda en verde. El plan de producto quedó en 1/5 unidades.
- Exportación web local en verde. Doctor en PASS: 15 PASS, 0 FAIL, 1 WARN por la sincronización de GitHub que el doctor no ejecuta y 13 SKIP del perfil.
- `npm --prefix product/app audit --omit=dev --json` reportó 8 avisos heredados (5 moderados, 3 altos, 0 críticos). El diff confirmó que el manifiesto y el lockfile de app coinciden con `origin/main`.
