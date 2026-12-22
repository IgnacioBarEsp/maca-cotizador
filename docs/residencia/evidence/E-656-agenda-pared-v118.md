# E-656 — Agenda de pared F7 y barra de escritorio v1.18

Evidencia local de [#656](https://github.com/IgnacioBarEsp/maca-cotizador/issues/656) sobre la base integrada `3c448d17` (#648/#651/#664), con datos ficticios y capturas locales no versionadas. Variante P-134 (HTML final v1.18).

## Edge y matriz de anchos

- Agenda en pared desde 1180 px sin búsqueda ni filtro: siete días consecutivos, `Atrasados` solo con el ancla en hoy, leyenda de seis estados, `Nada esta semana` en vacío y `Por cobrar` por día.
- Entre 851 y 1179 px, con búsqueda/filtro/fecha activos y en teléfono (360, 390, 850) se conserva la lista v1.18 de #648. El ancla de semana se conserva al abrir la búsqueda y volver a la pared.
- Marco real de #651 en el fixture vivo: una sola `workshop-nav` en todos los anchos; barra superior única (`workshop-header`) desde 851 px y esquina móvil + dock inferior por debajo. Sin riel duplicado.
- Clientes montada sobre `ConnectedQuote117` a 850, 851, 1024, 1099, 1100, 1179, 1180 y 1280 px: una columna hasta 1099 y lista + ficha lado a lado desde 1100, con la misma barra única y 0 px de desborde horizontal.
- Matriz Día/Noche a 360, 390, 850, 851, 1024, 1099, 1100, 1179, 1180 y 1280 px; 200 % de texto en 390 y 1280; seis estilos de #651 (`corcho`, `pizarra`, `kraft`, `libreta`, `casillas`, `foto`) con cambio de post-it (`arranca`, `colorea`, `encima` y gis en Pizarra) y movimiento reducido sin animaciones ni rotaciones. 46 capturas locales en carpeta temporal fuera de Git; `errors: []`.
- Ayuda flotante sin empujar el tablero, Escape/Entendido devuelven foco; menú de tarjeta y hoja de cambio de entrega como `<dialog>` modal nativo (`ModalDialog117`), con retorno de foco.
- Acción de entrega: hoja con anticipación bloqueada, guardado con escritor `editDelivery` y ACK, `Deshacer` con nueva entrada de historial; pagos centinela intactos.
- Dos sesiones reales: una segunda sesión con su propio `author`, deps y `SyncEngine` cambia la entrega al 25 mediante el mismo escritor; el `Deshacer` local compara fecha, revisión y `lastOpId` crudo, se rechaza visiblemente y no modifica la entrega ni los pagos.
- Arrastre cancelado con Escape y con `lostpointercapture`: fantasma `aria-hidden`, sin clic sintomático ni escritura; destino fuera de regla rechazado con motivo; arrastre desde Atrasados y corrección acotada al deshacer; archivo reversible con Deshacer; cesto/menú Cancelar abre el flujo existente de #648 sin cancelar ni mandar a Papelera; Avanzar prepara con saldo cero y abre cobro con saldo; pan en hueco cambia de semana sin escribir.
- Vuelta al lector de Agenda lista a 1179 px al final del recorrido vivo, sin recargar ni recrear la sesión: la pared se desmonta, `agPared118` queda falso, `#results` está visible y el centinela de sesión y el snapshot completo del almacén son idénticos antes/después (sin escrituras). Se conservan la fecha `2026-12-25` e historial de `pared-1`, la fecha `2026-12-20` de `pared-late`, las marcas sin archivar `pared-done` y los pagos centinela; el filtro de fecha muestra `D1-0011` y el lector no desborda a 100 % ni 200 % (0 px). Captura `pared-lista-lector-1179-dia.png`.
- PIN real (`PinLock117` + `AppLock`/`useAppLocked117`): con la hoja abierta, bloquear cierra la hoja (`open=false`, no modal), deja solo el diálogo `pin-lock` sobre el taller inerte, no escribe y conserva el estado; al desbloquear con el teclado real 1234 la hoja se reabre como modal, recupera el foco y la acción continúa. En pruebas montadas, `AppLock` bloquea abrir/cancelar/cambiar entrega, cancela gestos y cierra ayuda/menú sin escribir.

## Pruebas automáticas y contratos

- `npx vitest run` dirigido de pared, acciones, interacción, flujos, `ModalDialog117`, `AppLock`, pedidos, Clientes, estilos y `ConnectedQuote117`: 131/131 PASS. Suite completa `npx vitest run`: 277 archivos, 3573/3573 PASS.
- `npx tsc --noEmit`: PASS.
- ESLint de los archivos tocados: PASS.
- `git diff --check`: PASS.
- `npm run residency:state:check -- --change portar-agenda-pared-taller-v118`: PASS (sin archivos privados rastreados).
- `node ./.project-constructor/openspec.mjs validate portar-agenda-pared-taller-v118 --strict --no-interactive`: PASS.
- Contratos existentes de #648: `applyOrder117`/`editDelivery` con `baseRevision`, ACK por `opId`, rechazo de fecha/regla/revisión/permiso/sesión, archivo con `orderMarks118` y pagos append-only; ninguna acción de pared borra o edita movimientos de dinero.
- Ajuste de integración en `ConnectedQuote117`: `retentionPort` se declara antes de los returns tempranos de carga para conservar el orden de hooks que exige `connectedQuote117Hooks.test.ts` (React #310 al pasar de catálogo cargando a listo); la declaración duplicada se retiró y el archivo coincide con la base.
- Rollback ensayado en worktree temporal aislado: revertir los commits de #656 (`23fdca6e` y `021fbbf5`) sobre `021fbbf5` devuelve exactamente el árbol de `4fc43025` (`git diff --quiet` 0; mismo tree-id `a4fb7e9e`). Sobre esa base revertida pasan 5 archivos dirigidos (26/26), incluida una prueba temporal de compatibilidad que lee el mismo almacén y conserva fecha, historial, marcas y pagos. Sin migración, DDL, llamada a Worker de producción ni capturas versionadas.

## Límites

- #657 (motor global de gestos y recorridos de teléfono) sigue fuera de #656: `WallGestureBridge118` conserva el contrato mínimo local sin importar código de #657.
- Capturas, rutas privadas y fuentes de P-134 no se versionan; no hay push, despliegue, archivo OpenSpec ni cierre remoto en esta evidencia.

## Revisión independiente

Vitest fijado 4.1.12, 53/53 en pared, interacción, acciones y flujos. El regreso a Agenda lista conserva estado e historial. Revisión de acción situada, iconos, patrones de confirmación y retorno según P-134. [Cierre de revisión #656](https://github.com/IgnacioBarEsp/maca-cotizador/issues/656#issuecomment-7938878949).
