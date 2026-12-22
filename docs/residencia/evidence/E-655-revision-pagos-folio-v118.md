# E-655 - Pagos por revisar y consulta pública de folio v1.18

Issue [#655](https://github.com/IgnacioBarEsp/maca-cotizador/issues/655), F25 y F26. Canon v1.18 (P-134, D-064) con datos ficticios. Sin push, despliegue, cambios remotos, D1/KV de producción ni clientes reales.

## Pagos por revisar (F25)

- La bandeja usa la libreta verde rayada con clip superior, el recibo dibujado «Todo cuadra» y el texto exacto de qué aparecerá ahí; conserva la lista con motivo, importe, clienta, folio y fecha, y la hoja existente para confirmar, anular con confirmación, corregir fecha y abrir el pedido.
- Comparación saneada con la referencia privada final v1.18, sin versionarla ni enlazarla: se corrigió el clip y el fondo al canon de libreta verde rayada; el texto explicativo se oscureció un punto a `#414d44` para superar 4.5:1 también sobre la raya roja (4.96:1) sin alterar el resto del tema.
- Contrato reutilizado sin endpoints, tablas, campos ni migraciones: pagos append-only, `paymentChecks117`, permiso `pedidos`, revisión vieja, reversa/reemplazo atómicos, idempotencia, dos sesiones, `Deshacer` de 8 s y avisos accionables.
- Estados de carga, error, sin permiso, sin red, reintento y vacío cubiertos; nunca se presenta un fallo de red o permiso como lista vacía.

## Consulta pública de folio (F26) y entrada desde la landing

- `PublicTrack117` usa el canon de folio y el tema de la landing (Día/Noche) y conserva la ruta `/seguimiento`, el código solo en el fragmento y el cuerpo `{ folio, code }`, el mapa `maca-track-access-v118` por folio normalizado sin leer ni pisar la clave cruda v1.17, la foto solo con pedido activo, opt-in activo y fuente permitida, los estados cancelado/cerrado y la caducidad.
- Sin acceso guardado ni código en el fragmento, la pantalla muestra que hacen falta el folio y el enlace enviado por el taller, con «Volver a Cómo pedir» y «Escribir por WhatsApp»; el texto de ayuda bajo el campo ya no repite esa explicación. Un enlace compartido válido no muestra el aviso ni suma pasos.
- Al consultar un folio sin código ligado, la página corta localmente antes del `fetch`, anuncia la acción concreta de abrir el enlace del taller y no consume un intento del límite público. El servidor conserva el mismo 404 uniforme para las consultas que sí llegan con código ausente, incorrecto o de otro folio.
- La landing enlaza dos veces a `/seguimiento` (Cómo pedir y pie) sin `.html` ni query. `landing/functions/seguimiento.js` responde `302` en la misma pestaña a `<PAGINA_API>/seguimiento`, sin query ni token y con `Location` sin fragmento para que el navegador conserve `#acceso=`; si `PAGINA_API` falta o es inválido, pasa al respaldo estático accesible `landing/seguimiento.html`, sin `meta` refresh ni scripts en línea, con folio + enlace del taller, retorno y WhatsApp. El paquete conserva la CSP sin `'unsafe-inline'` ni jsDelivr.

## Verificación local

- **App dirigida:** 9 archivos / 89 pruebas PASS; tras el ajuste visual de pagos, 3 archivos / 17 PASS (`paymentReviewV118` 3/3, `PublicTrack117` 13/13 con aviso sin acceso, enlace directo y corte local sin POST, `TrackOrder117.preview` 1/1). `npm run lint` y `tsc --noEmit` PASS.
- **Servidor dirigido:** 4 archivos / 77 pruebas PASS (`tracking`, `payment-review`, `tracking-sync`, `health`). El ensayo `product/server/scripts/test-folio-worker-local-655.mjs` con Edge real y Worker local Miniflare D1/KV ficticio PASS: código por folio, POST real, foto ficticia, reintento, dos folios, recarga saneada, sin POST sin código, 404 uniforme y sin exposición. Suites completas previas del mismo change: shared 66/1081 y server 58/798 PASS (aviso conocido de cierre de workerd clasificado, no convertido en PASS).
- **Edge F25/F26:** matriz 360/390/1280 px × Día/Noche, 100 % y 200 %, con datos ficticios: 0 fallos de contraste WCAG, 0 px de desborde, 0 palabras partidas, objetivos ≥48 px y 12 recorridos de teclado/foco/aria/Escape PASS. Capturas locales en Temp, no versionadas.
- **Aviso sin acceso:** 12 combinaciones 360/390/1280 × Día/Noche × 100/200 %: 0 desborde, 0 palabras partidas, enlaces ≥48 px, contraste 8.24 Día / 6.46 Noche y ningún request de API.
- **Landing:** `landing/qa-seguimiento.mjs` PASS en tres bloques: estático/función, navegación de los dos enlaces en Edge al Worker local sin sesión/query/request antes del código, y enlace compartido directo con un solo POST y sin pasos extra. `landing/qa-paquete.mjs` PASS en copia temporal: 87 referencias locales, 1 archivo de función y respaldo idénticos a la fuente, sin archivos internos, 3 scripts en línea con hash en CSP y sin `'unsafe-inline'`/jsDelivr. La copia usó marcadores locales para recursos ignorados por Git ausentes en este equipo; no se versionan ni equivalen a publicación.
- **Vista previa local:** «Ver como cliente» abre con la proyección local y sin llamar a las rutas públicas.

## Integración conjunta #651/#655

Base `2eaef893` rebasada limpia sobre #651 `61d76e00`; #667 `4fc43025` (unión de specs/docs, mismo código) no se incorpora en esta base. Prueba conjunta montada 8 archivos/63 PASS en `product/app`: `orders117.payment.test.ts` (Pagos por revisar desde Pedidos, libro real y tombstones), `connectedQuote117.test.ts` (Más › Pagos por revisar y Ajustes del taller con `track` real: carga de ajuste y `openOrder` abre el bloque del pedido con `followOpen`), `Settings118.test.ts` (sección «Seguimiento de pedidos» única en Ajustes), `TrackOrder117.preview.test.ts` (bloque del pedido y vista previa local), `tombstones118.test.ts`, `paymentReviewV118.test.ts`, `paymentReviewEntry117.test.ts` y `Track117.test.ts`. `npm run lint` y `tsc --noEmit` PASS. Sin shell, ruta ni preferencia duplicada; no se repite Edge porque F25/F26 y la vista Pages `14e3c3ba` (GET+HEAD 302, 22 ramos, 0 JS, 0 POST sin código) ya están registrados.

## Pendientes y reversa

Solo queda el gate/archivo orquestador y publicación. [Revisión de código y diseño](https://github.com/IgnacioBarEsp/maca-cotizador/issues/655#issuecomment-7938244008). La reversa de este change es revertir la UI/pruebas y retirar `landing/functions/seguimiento.js` y los enlaces nuevos (volviendo a `/seguimiento.html` si hace falta); no hay migración ni datos que limpiar y el rollback quedó `verified` con el ensayo real ya citado.

Vista previa Pages 14e3c3ba: Edge vio 22 ramos y dos enlaces. GET y HEAD a Seguimiento devuelven 302 al Worker con no-store y no-referrer. La entrada sin código no envía POST de seguimiento. Cero errores JavaScript. [Evidencia de Pages en vista previa](https://github.com/IgnacioBarEsp/maca-cotizador/issues/655#issuecomment-7938350538).
