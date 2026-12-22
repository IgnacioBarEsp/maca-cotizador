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

## QA local ejecutada

- `product/shared`: `npm test` → 69 archivos, 1098 pruebas PASS.
- `product/server`: dirigidas `test/public-page.test.ts`, `test/page117-sync.test.ts`, `test/sidecars118.test.ts` → 3 archivos, 52 pruebas PASS (incluye el caso Worker nuevo + D1 y el tombstone).
- `product/app`: `src/page/pageStore117.test.ts` → 29 pruebas PASS (incluye destacada que conserva `publishedBouquets`, fusión por campo de metadatos y conflicto entre teléfonos, tombstone local y retención ante Worker anterior).
- Typecheck de `product/app` y `product/server`: PASS.
- Lint de `product/app`: PASS.
- OpenSpec estricto local del change: PASS. `residency:state:check --change portar-fechas-ventas-pagina-taller-v118`: PASS. `acceptance:map:check`: PASS (725 de 1438 escenarios con cobertura, 31 parciales).
- La corrida completa de `product/app` bajo carga paralela dio 3423 PASS y 3 timeouts en pruebas ajenas y pesadas (contrato visual y sesión); las tres pasan dirigidas y aisladas con hasta 120 s. La corrida completa de `product/server` quedó bloqueada por el fallo común de `workerd` al cancelar peticiones colgadas; las pruebas dirigidas de las superficies tocadas pasan.

## Pendiente

- Comparación Edge del taller (F19/F20/F21) y Worker local sobre el mismo D1; sin datos reales.
- Cierre de la revisión adversarial y archivo final; sin commit, push ni publicación de Pages `main`.
