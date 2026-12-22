# E-653 — F19 Fechas, F20 Ventas y F21 Mi página v1.18

[#653](https://github.com/IgnacioBarEsp/maca-cotizador/issues/653) · 21 de diciembre de 2026 · datos ficticios · sin remoto ni publicación de `main`.

## F21 · Bloqueo de Ramos vacío corregido en preview

- Capacidad pública aditiva `bouquets-explicit-v118` en la respuesta de `/api/v1/public/page`; los campos anteriores (`version: 1`, `published`, `bouquets`, etc.) se conservan.
- La decisión explícita de vacío/oculto vive en el lateral `pageMeta118/global` (`publishedBouquets: true`). `setting.page117.published.bouquets: true` ya lo escribía v1.17 y no basta por sí solo.
- Si el estado es legado v1.17 (`published.bouquets: true`, cero ramos visibles y sin lateral v1.18), el público responde `published.bouquets: false` y el lector nuevo cae al paquete. Con lateral v1.18 explícito responde `published.bouquets: true` y `bouquets: []`; la landing nueva oculta el grupo.
- Preview Pages `2e49df94` corregida: la API v1.17 vigente devolvió 0 ramos con marcador legado `true`. En Edge real, preview y producción mostraron 22 ramos, con 0 errores de JavaScript. El paquete se limitó a assets públicos y la QA de 107 referencias, CSP y 4 primeras pinturas dio 0 diferencias.
- PASS independiente con la preview `2e49df94` en Edge real interceptando la respuesta pública ficticia con `capabilities: ['bouquets-explicit-v118']`, `published.bouquets: true` y `bouquets: []`: mostró 0 ramos, 1 lectura y 0 errores de JavaScript. Contrasta con el Worker real legado, que conservó 22 ramos. Sin escritura externa.
- No se editó `landing/seguimiento.html`: #655 integra su cambio en el empaquetado final.

## Worker nuevo, D1 y rollback

- Prueba integrada local con Worker nuevo y D1: un compañero de primera visibilidad v1.18 (`pageMeta` con `publishedBouquets: true`) escribe modelo, ajuste y `pageMeta118/global` en el mismo lote. El público devuelve la capacidad, `published.bouquets: true` y `bouquets: []`. Al eliminar el lateral del mismo D1 queda solo el estado legado y el público responde `published.bouquets: false` (fallback al paquete).
- La operación v1.17 exacta sin `pageMeta` sigue usando el lote legado modelo+ajuste: no escribe lateral, su replay es idempotente y no lo añade. `previousPageMetaFields` tampoco aparece.
- Un tombstone de `pageMeta118` no se pisa al crear: el Worker responde conflicto limpio `stale_revision`, sin lote parcial ni error 500. La app y el Worker nunca crean tombstones remotos de `pageMeta118`: no existe `delete` para esa entidad (`kind_not_allowed`); el tombstone local de un fallo de ACK se recupera con un nuevo intento de creación.
- Si un Worker anterior rechaza `pageMeta` con `bad_page_visibility117`, el motor retiene la operación y el borrador sin pérdida; al redesplegar se aplica.
- **Garantía de rollback:** antes de la primera edición v1.18, volver al Worker v1.17 está comprobado: el lector nuevo cae al paquete. Después de una edición v1.18 que oculte ramos o deje el grupo vacío a propósito, un rollback puro a Worker v1.17 con Pages nuevo no puede distinguirlo del legado y volvería a mostrar el paquete. Hay que conservar el Worker público compatible (roll-forward) o restaurar el taller con una versión compatible con capacidad/sidecar F21. Está registrado en `design.md` y en `docs/engineering/ACTIVAR_DESPLIEGUE_Y_RELEASES.md`.

## Congelamiento v1.17

- Copias congeladas en `product/shared/test/fixtures/v117/` extraídas de `9dad1011` (`9dad101118bb4c7fe3e72e03647bb65e3f1a08f2`), fijadas por SHA-256:
  - `dates117.ts`: blob `959738dd1b2addc3a982898bba9aebd3a9eb1d68`, SHA-256 `4e2d6fd67830da49d657be7ee35b0f4188d0cdb4265a19fbf1e28f882521de9c`.
  - `page117.ts`: blob `f03d263f6a48a34e7e2ac2101efbb8e9d30721f1`, SHA-256 `d8c91dbf85422ee205244d06e272845dbf0d2ad953351faffc844528ff11edaf`.
- `git hash-object` de ambos fixtures coincide con los blobs de `9dad1011`; una prueba independiente confirmó que esos blobs son idénticos a los del Worker de producción `4c8b214d`. La prueba local verifica los SHA-256 y ejecuta los lectores/escritores congelados `readDates547`, `encodeDates547`, `checkSettingPage117`, `readSettingPage117`, `readModelPage117`, `checkPagePosts117` y `readPagePosts117` frente a canónicos nuevos y laterales.
- Vitest local compartido 4.1.12: 59/59 en la corrida dirigida reportada por la revisión; suite completa local 69 archivos, 1098/1098 PASS.

## Rebase sobre main `074e3655` (#648/#662/#664/#665)

- Commits rebasados: `cb302e45` (F19–F21) y `0c575f49` (freeze Pages/legado). Sin push ni despliegue.
- Conflictos resueltos en `types.ts`, `dictionary.ts`, `server/src/sync.ts`, `recovered.ts`, `deviceNotices.ts` y `10-flujos.md`: se conservan las reglas de main `orderMarks118`/`validateOrderCancel118` y las entidades laterales `calendarMeta118`/`pageMeta118`, validaciones `pageMeta`, fotos de referencia y reglas de creación v1.18. Ambos bloques de `pageMetaKeys118` y `validateOrderCancel118` coexisten.
- `10-flujos.md` toma los conteos reales de `FLOWS.guarded`: 131 acciones (confirmar 59, deshacer 44, sin-guardar 12, inverso 16). `flowContract` pasa 11/11.
- `landing/seguimiento.html` no se tocó; #655 mantiene su followup.

## QA dirigida post-rebase

- `product/shared`: `npm test` → 69 archivos, 1098 pruebas PASS.
- `product/app` dirigido → 12 archivos, 199 pruebas PASS: `flowContract`, `MyPage117`, `Dates117`, `pageStore117`, `dateStore117`, `sales117`, `salesRead117`, `recovered`, `deviceNotices`, `accountLink`, `cuentaV118` y `orders118.mounted`.
- `product/app` Edge v1.18: `test-orders-v118.mjs` → 62 capturas, 0 errores; `test-cuenta-118.mjs` → 6/6 PASS.
- Typecheck de `product/app`, `product/server` y `product/shared`: PASS. Lint de `product/app`: PASS.
- `product/server` Workerd/D1 local dirigido → 4 archivos, 73 pruebas PASS (`public-page`, `page117-sync`, `sidecars118`, `paired-quote117`). Incluye el compañero v1.18 escribiendo `pageMeta118` en D1, vacío autoritativo con capacidad, el mismo D1 sin lateral cayendo al paquete legado, la op v1.17 exacta sin lateral, tombstones y retención.
- OpenSpec estricto local del change, `residency:state:check --change portar-fechas-ventas-pagina-taller-v118` y `acceptance:map:check`: PASS.
- Evidencia previa de la preview `2e49df94`: 22 ramos con Worker legado, 0 ramos y 1 lectura con respuesta marcada interceptada, 0 errores JS; 107 referencias/CSP/4 primeras pinturas sin diferencias; 59/59 compartido. Referencia independiente de los blobs congelados contra el Worker prod `4c8b214d`.

## QA focalizada en Edge con fixture real (#653)

- Fixture `product/app/scripts/fixtures/fechasVentasPagina118.tsx` y recorrido `product/app/scripts/test-fechas-ventas-pagina-118.mjs`: un solo export de Expo monta `Dates117`, `Sales117` y `MyPage117` reales sobre `MemoryRecordStore` + `SyncEngine` con `UnlinkedTransport` y datos ficticios; sin red, sin datos reales y sin escritura externa. Comando dirigido desde `product/app`: `MACA_PLAYWRIGHT_MODULE=<playwright/index.mjs> node --test scripts/test-fechas-ventas-pagina-118.mjs`.
- Edge local: 5/5 PASS (4 subtests más el test raíz), 16.6 s, 0 errores de página o consola fuera del aviso esperado de script bloqueado en `about:srcdoc` del iframe sandbox.
  - Matriz: 360, 390, 851, 1024 y 1280 px × Día/Noche × Fechas/Ventas/Mi página (30 casos) al 200 %, sin desborde horizontal ni palabras partidas; fondos Día/Noche correctos. Incluye tablas de Ventas abiertas a 360 px al 200 %: palabras completas en una línea y desplazamiento dentro de su región, sin desbordar la página.
  - Fechas: almanaque de 12 meses con leyenda de 4 tipos y marcas de diciembre; fecha fija retirada (`San Valentín`) ausente; quitar día sin envío con Enter, `Deshacer` con Enter y restauración; alta de promoción con atajo de semana, porcentaje 15 % y vista previa viva; menú contextual cerrado con Escape devolviendo el foco al botón que lo abrió; solo lectura desactiva quitar; fallo de carga muestra «No se pudieron cargar las fechas.» y «Recargar»; fallo de guardado muestra «No se pudo guardar. Intenta de nuevo.» y conserva la fecha.
  - Ventas: apertura en 30 días con 5 pedidos, Total acordado `$1,100`, promedio `$220`, 68.2 % cobrado, 10 billetes accesibles (7 de 10); periodos 7/30/90 con teclado y valores `$800`/`$1,100`/`$1,300`; rango personalizado inválido y vacío; gráfica SVG con rol/imagen y etiqueta accesible; tablas de cobrado/por cobrar y de ramos con «Otros» abiertas por teclado/click y accesibles; fallo de carga muestra «No se pudieron cargar las ventas.». Sin mutaciones.
  - Mi página: cinco filas de inicio; iframe `sandbox="allow-same-origin"`; vista previa de Ramos y Reseñas con la reseña visible y el ramo visible, sin la reseña oculta ni el ramo oculto; plegado/desplegado de vista previa con Enter y foco conservado; borrar reseña con `Deshacer` restaura la reseña destacada y su metadato; ramo oculto/mostrado con precio en pausa; solo lectura desactiva precios y visibilidad; fallo de carga muestra «No se pudo abrir Mi página.» y «Reintentar»; fallo de guardado conserva lo visible y permite reintentar.

## Defectos reproducidos y corregidos en esta QA

1. `product/app/src/order/dateStore117.ts`: la huella de la base incluía `removedAnnual`/`metaRevision`, pero `parseSetting547` compara solo el ajuste canónico; con `calendarMeta118/global` existente todo guardado de Fechas fallaba con «La información cambió. Vuelve a cargar antes de guardar.». Se separa `canonicalFingerprint` para el CAS del ajuste y se actualiza `result.metaRevision` tras el CAS del lateral. Regresión añadida en `dateStore117.test.ts` (2 pruebas): fecha fija retirada actualiza el lateral y encadena guardados; `dateStore117.test.ts` queda 24/24 PASS.
2. `product/app/src/ui/Sales117.web.tsx`: al 200 % y 360 px las cabeceras de las tablas se partían en dos líneas («Semana», «Pedidos», «Cobrado», «Importe»). Las dos tablas van dentro de `.tableScroll` con desplazamiento horizontal propio, foco visible y celdas sin `overflow-wrap:anywhere`; la página no desborda. Verificado en la matriz y en Ventas con las tablas abiertas.
3. `product/app/src/ui/dateStyle117.ts`: el título de Fechas y la leyenda del almanaque se partían al 200 %; se ajusta el mínimo del `clamp` del `h1` a `1.45rem` con `overflow-wrap:normal` y la leyenda a elementos sin salto de palabra. Verificado en la matriz 200 %.
4. `product/app/src/ui/MyPage117.web.tsx`: la vista previa local se renderiza también en inicio y en las secciones (Ramos, Vitrina, Fotos, Reseñas, Blog y redes) dentro de `.mpLayout`, para que la comprobación de vista previa de Ramos/Reseñas y el plegado funcionen en la pantalla real. Verificado por el recorrido Edge de Mi página.
5. `product/app/scripts/large-text.mjs`: `brokenWords` ignoraba el texto recortado a 0 para lector de pantalla (`clip: rect(0,0,0,0)`), que Edge seguía midiendo como palabra fuera de pantalla (`$1,100.` en la región viva de Ventas). Se excluye ese texto oculto a la vista sin ocultar texto visible.

## Validaciones dirigidas de esta ronda

- `product/app`: `npm run typecheck` PASS; `npm run lint` PASS.
- `product/app` Vitest dirigido: `dateStore117`, `MyPage117`, `Dates117`, `flowContract`, `sales117`, `salesRead117`, `pageStore117` → 7 archivos, 103 pruebas PASS (`sales117` 10 incluidas las nuevas de agrupación diaria/semanal y «Otros»).
- `product/app` Edge focalizado: 5/5 PASS según `test-fechas-ventas-pagina-118.mjs`.
- OpenSpec estricto local del change, `residency:state:check --change portar-fechas-ventas-pagina-taller-v118` y `acceptance:map:check`: PASS tras actualizar esta evidencia, `readiness.json`, `tasks.md` y la galería.
- No se repitieron las suites completas shared/Workerd ni los recorridos Edge previos; se conserva la evidencia ya registrada arriba. `landing/seguimiento.html` sigue sin tocarse (#655).

## Integración de main `5b089e72` (#651, tombstones y limpieza)

- Merge local `--no-commit` de `main 5b089e72` sobre `f7df1c47`: 6 conflictos resueltos conservando ambos conjuntos:
  - `types.ts` y `dictionary.ts`: unión de `EntityName`/`DICTIONARY_ENTITIES` con `retentionPolicy118`, `retentionAction118`, `retentionAudit118` y los laterales `calendarMeta118`/`pageMeta118`.
  - `recovered.ts` y `deviceNotices.ts`: nombres, formas sin nombre y lugares incluyen los tres ámbitos de limpieza junto a Fechas y Mi página.
  - `ACTIVAR_DESPLIEGUE_Y_RELEASES.md`: se conserva la garantía F21 (`bouquets-explicit-v118`/rollback) y la sección «Pausa de contingencia de limpieza (#651)».
  - `10-flujos.md`: prosa integrada de #651 y P-134; conteos tomados de `FLOWS.guarded`: **137** (confirmar 63, deshacer 46, sin guardar 12, inversa 16), coincidentes con la tabla.
- Verificación dirigida posterior al merge, sin repetir la matriz ni suites completas:
  - `product/app` Vitest: `dateStore117`, `pageStore117`, `salesRead117`, `retention118Guards`, `tombstones118` y `flowContract` → 6 archivos, 77 pruebas PASS.
  - `product/server` Vitest con D1 local sintética: `retention118` y `retention118-sync` → 2 archivos, 10 pruebas PASS.
  - Typecheck de `product/app`, `product/shared` y `product/server`: PASS.
- `landing/seguimiento.html` y las funciones de folio de la landing siguen sin tocarse; #655/PR #669 continúa en CI.

## Cierre de evidencias dirigidas (22 dic 2026)

- Merge local `ed88f741` (#655) aplicado sobre `8f6ec6c4` sin conflictos, con snapshot staging coincidente con la preview real `14e3c3ba` (landings.js combinado, pagina-datos, seguimiento.html y Function); se integra en el commit de freeze de esta ronda. La revisión independiente de código y diseño quedó registrada en https://github.com/IgnacioBarEsp/maca-cotizador/issues/653#issuecomment-7939215987 y el assessment de deuda en `.project-os/debt/assessments/portar-fechas-ventas-pagina-taller-v118.json` con `result: clean`. Sin push, deploy, PR ni publicación de Pages `main`.
- Nuevos tests dirigidos, sin repetir matriz ni suites completas:
  - `pageStore117.test.ts`: «Ya revisé los costos de hoy» escribe sólo `costChecked117` en el material real (`engine.update`), conserva `packagePriceCents`, ajuste y material no usado; el pendiente contiene únicamente ese campo.
  - `connectedQuote117.test.ts`: el botón de revisión escribe con permiso `catalogo`; al retirar el permiso se rechaza con «No autorizado» y no cambia el material ni el contador de cambios.
  - `offerDates117.test.ts`: `saveDates547` guarda día sin envío y promoción; `readOrders`/`offeredShifts` bloquean Apartar en el día y `assessBook117` pide motivo; `offerDates547` expone la promoción como oferta manual.
  - `workspace117.test.ts`: la promoción guardada en Fechas no se autoaplica al abrir el editor, sólo se aplica al elegirla y no altera la búsqueda por presupuesto (`budgetView117` antes/después igual).
  - Resultado: 4 archivos, **83/83 PASS**; `npm run typecheck` en `product/app`: PASS.
- Verificación UI restante:
  - `MyPage117`, `privatePhotos117`, `moreMenu117`, `workshopMore118`, `Dates117`, `themeStyle117` y `flowContract` → 7 archivos, **69/69 PASS** (tests de foto y preview conservados; `privatePhotos117` 8/8).
  - `designContract.test.ts` → **84/84 PASS** con `--testTimeout=120000`; con el timeout por defecto de 30 s una prueba pesada agotó tiempo sin fallo de aserción, por lo que se reporta como timeout de entorno, no como PASS en la corrida por defecto.
- Tareas marcadas con evidencia concreta en `tasks.md`: 1.1, 1.2, 1.3, 3.2, 3.5, 5.2, 6.1, 6.2, 6.3, 6.5, 7.2 y 7.5. Faltantes auténticos registrados aparte: pruebas UI dirigidas de fechas 3.1, 3.3 y 3.4, documentación condicional 5.5, editor de Reseñas 6.4, contraste/objetivos exhaustivos 6.6, capturas privadas/comparación 7.3 y gates manuales 7.6.

## Corrección de MAJORS visuales Edge 390 al 200 % (22 dic 2026)

- **Fechas / almanaque**: `Almanac118` distingue el mes actual con `aria-current="date"`, borde/fondo con tokens `--k-sel`/`--k-selBg` y peso 700; `dateStyle117.ts` usa rejilla `repeat(auto-fit,minmax(2.8rem,1fr))` y `white-space:nowrap` para los meses. En Edge 390 al 200 % resultan 3 columnas × 4 filas: MAR, MAY, AGO y NOV quedan completos en una línea, sin solapes ni desborde; un solo mes lleva `aria-current`. Contraste AA renderizado del almanaque comprobado en Día y Noche (≥4.5:1).
- **Ventas Noche**: el periodo activo (30 días) usa tinta oscura `var(--base)` sobre `var(--action)` y el bloque kraft fuerza tinta `#2b241c` en todos sus textos, corrigiendo la tinta clara sobre crema. A 390 px y 200 % los campos Desde/Hasta se apilan (358 px cada uno, tipo de 32 px sin reducir) y muestran el año completo; el guarda mide el ancho del texto de fecha + indicador nativo y falla si se recorta o si se reduce el tipo. Contraste AA del texto renderizado del selector de periodo y de todos los textos de `.kraft` ≥4.5:1, y sin palabras partidas.
- **Guardas focales añadidas** en `product/app/scripts/test-fechas-ventas-pagina-118.mjs`: contraste AA renderizado (resolviendo fondos sólidos y gradientes), ajuste del almanaque a 200 % sin solapes/derrame, mes actual único, reflujo y tipo de fechas, y capturas privadas opcionales solo si `MACA_653_CAPTURE_DIR` está definido (sin archivos versionados).
- **Evidencia ejecutada**: `MACA_PLAYWRIGHT_MODULE=<playwright/index.mjs> node --test scripts/test-fechas-ventas-pagina-118.mjs` → Edge focalizado 5/5 PASS, 30.9 s; `npm run typecheck` PASS; `npx eslint scripts/test-fechas-ventas-pagina-118.mjs src/ui/Sales117.web.tsx src/ui/Dates117.web.tsx src/ui/dateStyle117.ts src/ui/themeStyle117.ts --max-warnings 0` PASS; `npx vitest run src/ui/Dates117.test.ts src/ui/themeStyle117.test.ts src/platform/kitWeb.test.ts` → 3 archivos, 32/32 PASS. Capturas actualizadas fuera del repositorio: `dates-390-dia-200.png` (100 942 bytes) y `sales-390-noche-200.png` (72 872 bytes); sin capturas nuevas versionadas, sin push ni deploy.

## Cierre focal de 3.1, 3.3, 3.4, 6.4, 5.5, 6.6 y 7.3 (22 dic 2026)

- **Extensión focal única** de `product/app/scripts/test-fechas-ventas-pagina-118.mjs` sobre el fixture existente y sondas de sólo lectura `storedDates()`/`storedPage()` en `fechasVentasPagina118.tsx` (MemoryRecordStore + SyncEngine sin red):
  - 3.1: `Navidad` visible se retira desde `Editar fecha`; toast «Quitaste Navidad», fila ausente, `calendarMeta118.removedAnnual` = `['valentin','navidad']`, `dates117` canónico conserva `navidad`; `Deshacer` restaura la fila, devuelve `['valentin']` y no reescribe `dates117`.
  - 3.3: `Graduaciones` se edita a `Graduación ficticia`, `16/6`, anticipación `10` con vista previa viva; `dates117` persiste nombre/día/mes/anticipación; el interruptor maestro apaga/enciende avisos y el de fila persiste `on: false/true`.
  - 3.4: `Promo ficticia 15` ofrece «Repetir el próximo año»; la copia aparece con rango 2027 y aviso «Repetiste Promo ficticia 15 el próximo año»; Escape cierra el menú y devuelve el foco.
  - 6.4: reseña `r2` editada con red Facebook, cita, motivo, fondo `#EEDDC8` y descripción; `page117.reviews` conserva sólo `id/key/alt/visible`; `pageMeta118` persiste los metadatos, la vista previa refleja la cita nueva, al reabrir el editor se conservan los valores y `r1` sigue destacada.
- **Defecto real corregido** en `product/app/src/page/pageStore117.ts`: al editar una reseña no destacada con `featured: false`, el merge borraba la destacada de otra reseña. Ahora sólo cambia `featuredReviewId` si `featured === true` o si se desmarca la reseña que tenía la estrella; el guarda Edge cubre que `r1` permanece destacada. Sin otros cambios de lógica.
- **Documentación 5.5**: `docs/residencia/10-data-model.md` sección 4.8 documenta `calendarMeta118/global`, `pageMeta118/global` y la vigencia de costos de 72 h, con enlaces a las specs de experiencia de producto y pedidos.
- **6.6 y 7.3**: matriz Edge 360/390/851/1024/1280 Día/Noche al 200 %, objetivos/teclado/foco/movimiento reducido, guardas AA renderizadas ≥4.5:1 en almanaque Día/Noche y Ventas Noche, y 18 capturas privadas ficticias fuera del repositorio (incluidas `dates-390-dia-200.png` y `sales-390-noche-200.png`) con revisión independiente: ambas corregidas legibles a 390 px y 200 %, tres visuales cerrados. Sin rutas privadas en la evidencia.
- **Validaciones**: Edge focalizado 5/5 PASS; `npm run typecheck` PASS; lint dirigido PASS; Vitest dirigido `pageStore117`/`MyPage117`/`Dates117` → 3 archivos, 52/52 PASS; enlaces relativos comprobados; OpenSpec estricto, `acceptance:map:check` y `residency:state:check` PASS. 7.6 corresponde a la compuerta de archivo.

## Freeze y pendiente

- Freeze local en el commit de merge posterior a `8f6ec6c4` que integra `ed88f741` (#655), los tests/evidencia de esta ronda y el assessment de deuda; snapshot de staging igual a la preview real `14e3c3ba`. Sin push, deploy, PR ni publicación de Pages `main`.
- El freeze v1.17 permanece intacto tras el rebase: `dates117.ts` y `page117.ts` conservan sus blobs y SHA-256 fijados; el lector congelado se validó contra producción.
- El candidato continúa a la compuerta de archivo. Sin push, deploy ni publicación de Pages `main`.


## Revisión tras integrar #671 y #672

- Worker/D1 74/74 en seis suites de salud, página pública, sincronización, laterales y respaldo cifrado. Un aviso de Workerd en la suite de respaldo también se reproduce en el candidato anterior 208d7e15, que pasa 11/11. Las pruebas de salud y del contrato lateral pasan.
- Se conserva la carga de vistas de la landing de #672. Los metadatos de reseñas se dibujan desde landings-vistas.js. El catálogo y Folio mantienen rutas y permisos. Shared 34/34 en landing-pagina-datos y sonda estática de Seguimiento PASS.
- El conteo de protección vuelve a coincidir con el registro de acciones tras #656, con 138. [Revisión independiente](https://github.com/IgnacioBarEsp/maca-cotizador/issues/653#issuecomment-7940283534).
