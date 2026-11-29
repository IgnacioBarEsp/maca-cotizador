# E-018 · Deuda de producto y gates de D-041

Fecha del ensayo: 28 de noviembre de 2026. Cambio [pay-product-debt](../../../openspec/changes/pay-product-debt/TLDR.md), issue #128.

## Deuda de producto

| Deuda | Corrección y evidencia local |
| --- | --- |
| `debt-2d5ea0e0bcb9` | El borrador compara sus referencias guardadas con las actuales de «Mis precios». «Usar los precios de hoy» recalcula con ellas y conserva el precio escrito y su motivo. Pruebas de repositorio. |
| `debt-cf50bba05479` | El aviso conserva su animación al cambiar el texto. En el teléfono, si se retira a media entrada, la salida parte de la opacidad actual. Con movimiento reducido solo cambia la opacidad en 150 ms. Prueba de movimiento y 23–24 cuadros medidos en Edge local: la opacidad siguió aumentando sin saltar a 1 al cambiar el texto, en ambos ajustes. Sin medición de salida en hardware Android. |
| `debt-bd132967e1a2` | El Worker aplica siete días desde que observa una foto huérfana. Antes de borrarla comprueba las referencias en D1 y bloquea referencias nuevas a la llave retirada. Conserva las fotos de ramos, las referencias de cotizaciones y las fotos compartidas. Las pruebas cubren una referencia que reaparece entre barridos y el reintento tras un fallo de KV. |
| `debt-1aca42491fcd` | La copia local se conserva tras un rechazo definitivo y el ramo avisa junto a las acciones para tomar o elegir otra foto. Un fallo de red deja la foto pendiente. Pruebas de cola y vocabulario. |

La limpieza procesa hasta 40 llaves por hora. Revertir el Worker detiene los barridos. Para recuperar una foto retirada, vuelve a guardarla con una llave nueva desde la copia del dispositivo.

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

### Comprobaciones automáticas

- Shared: 86 pruebas. App: 185 pruebas, más 3 de exportación. Worker: 104 pruebas. Typecheck de los tres paquetes en verde.
- OpenSpec estricto, estado de residencia, sync del constructor, paridad de sync, OPSX y presupuesto de deuda en verde. El plan de producto bajó a 0/5 unidades.
- Exportación web local y empaquetado de Wrangler en modo dry-run con el cron y los assets en verde. Doctor en PASS: 15 PASS, 0 FAIL, 1 WARN por la sincronización de GitHub que el doctor no ejecuta y 13 SKIP del perfil.
- La instalación fijada reportó avisos de auditoría de dependencias en raíz, app y servidor. No hubo cambios de dependencias ni lockfiles.
