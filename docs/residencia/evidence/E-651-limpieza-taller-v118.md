# E-651 — Ajustes, limpieza del taller y reversión v1.18

Evidencia local del 21 de diciembre de 2026 sobre `3c448d17`, rebasado sobre `main` `4b019472` (#662, con #648 y #664 integrados). Solo datos ficticios y D1/Workerd de laboratorio; sin push, merge, despliegue ni variables remotas nuevas.

## Rebase, automerges y deriva documental

- Se revisaron los automerges de producto de #648 y #664 sobre `Orders117`, `useOrders117`, `PaymentReview117`, `Bin555`, `Settings118`, `ConnectedQuote117`, `useSession`, `salesRead117`, `tombstones118`, `sync.ts`, `backup.ts` y `workshopStyle118.ts`.
- La integración es aditiva: `orderMarks118` y `quoteMarks118` son marcas vigentes e integradas; no hay segundo almacén, campos nuevos en registros estrictos ni conflictos de producto pendientes.
- Pull ordinario omite `reserved` y las tres entidades internas de limpieza; los tombstones saneados de pedido/cotización sí viajan para libros y ventas. `toRemote` legado de ack/conflicto sigue vacío.
- Ventas (`readSales117`) y el libro real `Pagos por revisar` (`useOrders117` → `readPaymentBookRows118` → `mergePaymentBookRows118`) consumen tombstones, deduplican por id y calculan saldo con reversas.
- Drift documental cerrado: `specs/product-experience/spec.md` actualiza Limpieza del taller al estado final (#648 integrado, controles solo administración en línea, purga de 30 días apagada por omisión, pausa/incompatibilidad en lectura con fallo cerrado y «Deshacer» previo real); `specs/product-orders/spec.md` sustituye «borrador local» por la marca integrada; `brownfield-baseline.md`, `TLDR.md`, `proposal.md` y `design.md` incluyen nota de historial breve sin reescribir el corte inicial. No se modificaron escenarios de otros módulos.

## Pruebas post-rebase e independientes

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Tipado app y servidor | PASS | `npm run typecheck` en `product/app` y `product/server` sin errores. |
| App dirigida | PASS | 16 archivos, 170 pruebas: `tombstones118`, `orders117.payment`, `paymentReview117`, `salesRead117`, `retention118Guards`, `Settings118`, `flowContract`, `bin555`, `marks118`, `orders118.mounted`, `useOrders117`, `agenda117`, `pinLockWeb`, `pinLock117`, `modalDialog117`, `f9f10Mounted`. |
| Shared (independiente Codex) | PASS | `npm ci` local en `product/shared` + `tsc` PASS + Vitest 4.1.12: 67 archivos, 1084 pruebas PASS. |
| Workerd (independiente Codex) | PASS | Vitest 4.1.12: `retention118` y `retention118-sync`, 2 archivos/10 pruebas PASS, salida 0. En la corrida local propia: 4 archivos/31 pruebas PASS; el pool dejó un `workerd ... canceled request ... hung` al cerrar sin fallo de prueba (WARN de terminación). |
| `produccion-publicacion.test.mjs` | PASS | 93/93 con Git Bash en PATH, incluido el caso #651 de `vars.QA_RETENTION118_PAUSED` (434 s). |
| Edge enfocado #651 | PASS | `scripts/test-651-ajustes-faltantes.mjs`: 6/6 (5 subcasos + suite) en Edge real con datos ficticios, sin capturas versionadas. |
| OpenSpec local | PASS | `node node_modules/@fission-ai/openspec/bin/openspec.js validate portar-mas-ajustes-avisos-taller-v118 --strict --no-interactive`: Change is valid. |
| Residencia y privacidad | PASS | `npm run residency:state:check -- --change portar-mas-ajustes-avisos-taller-v118`: PASS residency-state-review y PASS private-sources; `git diff --check` sin salida. |
| Independencia documental | PASS | `docs/residencia/README.md` → `docs/residencia/evidence/README.md` → `E-651-limpieza-taller-v118.md`: 3 archivos, enlaces relativos, 2 saltos, sin rutas privadas ([revisión #651](https://github.com/IgnacioBarEsp/maca-cotizador/issues/651#issuecomment-7937144574); autorización [#596](https://github.com/IgnacioBarEsp/maca-cotizador/issues/596)). |

## Edge enfocado: PIN, contraste, estados y sesión/taller

`product/app/scripts/test-651-ajustes-faltantes.mjs` corre en Edge real con `ariaSnapshot` y teclado como evidencia de accesibilidad:

- **PIN crear/quitar y guardas: PASS.** Diálogo modal nativo con foco inicial y retorno al disparador; error de coincidencia no guarda PIN; creación con confirmación sin escribir el PIN en claro; «Bloquear ahora» conectado; quitar pide confirmación y cancelar conserva PIN; guardar/quitar limpia la clave local y actualiza `prefs.pin`. Teclado: Enter/Tab/Shift+Tab/Escape.
- **Contraste seis estilos Día/Noche: PASS.** Se comprobaron tokens (`--k-ag-bg`, `--k-ag-paper`, `--k-ag-ink`) y colores renderizados de quién, hora, pago, dirección, folio, estado y fecha para Corcho, Pizarra, Kraft, Libreta, Casillas y Foto en Día y Noche (12 combinaciones): todos los pares de texto medidos ≥ 4.5 (incluido el mínimo tinta/fondo de Corcho 5.25 y el mínimo renderizado de folio Casillas día 5.26). Fallo real encontrado y corregido con cambio mínimo en `product/app/src/ui/workshopStyle118.ts`: en Noche los textos forzaban tinta clara sobre tableros de papel claro (1.04–2.20) y en Pizarra de día el pago/dirección/folio heredaban tinta oscura sobre tablero oscuro (1.11); se añadieron reglas de tinta por estilo y fondo de papel de fecha, con `!important` acotado y selectores del contenedor real. La prueba cubre los 12 casos.
- **Reglas: PASS.** `ariaSnapshot` de cabecera y hojas; edición y rebase por cambio externo muestran conflicto, conservan borrador, enfocan la elección y permiten «Conservar la otra»; guardado con teclado; error de red y conflicto de revisión muestran mensaje y enfocan `rules-error`; estados guardando y solo lectura bloquean guardar/pasos o campos; cambio de sesión/taller remonta la pantalla y descarta el borrador del ámbito anterior.
- **Avisos: PASS.** `ariaSnapshot` de filtros y filas; filtro por teclado; descartar enfoca «Deshacer» y deshacer devuelve foco a la fila; recuperar devuelve foco al título; estado vacío explica y «Ir a Agenda» responde con teclado; fallos de descarte/deshacer/recuperar muestran estado y conservan la lista; cambio de sesión/taller no hereda descartes (claves por ámbito y reposición de la lista).
- **Limpieza: PASS.** Carga diferida, error con reintento por teclado, pausa de contingencia sin controles destructivos, confirmación requerida, política inválida con confirmación explícita y solo lectura; una respuesta lenta del ámbito anterior no pisa el estado del nuevo ámbito tras cambiar sesión/taller.

Estados operativos cubiertos con datos ficticios: carga (Limpieza), vacío (Avisos y Cuenta/Personas), error/conflicto (Reglas, Avisos, Limpieza, Personas), sin red/offline (Entrada/Cuenta, error de Limpieza), sin permiso (Reglas solo lectura, Limpieza en lectura, Papelera sin administración) y sesión/taller cambiados (borradores, descartes y respuestas lentas aislados). El lector de pantalla físico y dispositivo real quedan **fuera de cobertura: SKIP, no PASS**.

## Edge previo y capturas locales

- `test-pages-118.mjs`: PASS 1/1. Ajustes, Reglas y Avisos a 360/390/1280, Día/Noche, 100/200 % (36 combinaciones), sin desborde ni palabras partidas; interacciones de limpieza, vista previa con retorno de foco, Reglas en solo lectura, Papelera con pendiente/Deshacer/VACIAR y filtros/descarte/Deshacer de Avisos.
- `test-cuenta-118.mjs`: PASS 6/6. Personas, Mi cuenta, Entrada, PIN y Ayuda; Día/Noche, 360/390/1280, 200 %, movimiento reducido, teclado, foco, contraste ≥ 4.5 en Noche y estados vacío/error/sin red/conflicto; 19 capturas locales.
- `test-orders-v118.mjs`: PASS. Apartar, Agenda Corcho, comanda, cancelada, Mis pedidos y Papelera; 360/390/1280, Día/Noche, 200 %, movimiento reducido y teclado/foco; 62 capturas locales.
- `test-dock-118.mjs`: PASS 1/1. Dock a 200 %, anillo de foco, Enter, `safe-area` y sin cortes.
- 81 capturas ficticias locales (19 + 62) en carpetas temporales fuera del repositorio; no se versionaron capturas, rutas ni datos privados.

## Respaldo, restauración y rollback

- `workshop-backup.test.ts` y `backup.test.ts` PASS en Workerd: respaldo/restauración conservan cotización con `quoteMarks118`, pedido con `orderMarks118` y pago ficticio; la restauración rota la época y desactiva la purga hasta nueva confirmación.
- `retention118.test.ts` rollback PASS sobre D1 ficticia: la pausa excluye archivo 7d, purga, proceso de acciones vencidas y cierre irreversible; «Deshacer» con CAS, desactivar política, proyección y `runBackup` siguen disponibles.
- `retention118-sync.test.ts` PASS: lector/escritor v1.17 congelado recibe la página de pull con tombstone saneado sin cortes ni resurrección; reservas durables `folios` y `order_quote` intactas; sin PII en D1 ni en pull.
- `deploy-qa.yml` lee `vars.QA_RETENTION118_PAUSED` (ausente/`false` activo; solo `true` pausa), sin crear ni modificar variables remotas. La limpieza corre dentro del `BackupWorkflow` existente tras la retención de privacidad, con cron único `0 9 * * *` (09:00 UTC).

## Revisión independiente

La revisión de código y diseño comprobó ubicación de acciones, alcance de patrones, iconos sin significados duplicados y coherencia con Clientes y Precios y descuentos. El contraste de Agenda quedó corregido y medido. El lector físico y el dispositivo real quedan SKIP. [Cierre de la revisión de #651](https://github.com/IgnacioBarEsp/maca-cotizador/issues/651#issuecomment-7937777637).
