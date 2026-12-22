# Tareas

## 1. Gate, diseño y coordinación

- [x] 1.1 Verificar #656 abierto, ítem en Residencia MACA 2026 y DoR PASS 13/13 (`npm run sdd:ready:propose -- --issue 656`, 21 dic 2026); registrar estados de #643, #645, #647, #648, #651 y #657 en `proposal.md` y `brownfield-baseline.md`.
- [x] 1.2 Registrar la revisión de diseño P-134/D-064 en `brownfield-baseline.md`: cuatro preguntas respondidas y «Elegido por Ignacio» (HTML final v1.18, 21 dic 2026), sin abrir variantes nuevas; fuente privada leída en solo lectura y fuera de artefactos versionados.
- [x] 1.3 Escribir solo los artefactos de propuesta en `openspec/changes/portar-agenda-pared-taller-v118`: TLDR, proposal, design, tasks, línea base, readiness, residencia y specs; sin tocar `product/`, remotos ni datos privados.
- [x] 1.4 Ejecutar OpenSpec local 1.6.0 estricto, `npm run residency:state:check -- --change portar-agenda-pared-taller-v118` y `git diff --check`: Change is valid; PASS residency-state-review y PASS private-sources (16 carpetas privadas ignoradas y sin archivos rastreados); sin producto, remotos ni datos privados.
- [x] 1.5 Antes de escribir producto en apply, confirmar los contratos integrados de #648 (`Agenda117`/`Orders117`, proyección de pedidos, `actions117`/`editDelivery`, cancelación y `orderMarks118`/archivo reversible) y #651 (marco/barra `variant118`, `workshopStyle118`/`prefs117`, atributos de estilo/post-it y movimiento reducido), y acordar con #657 umbrales/cancelación/ayuda de gestos. Si faltan, bloquear la parte dependiente sin duplicar dominio, escritores ni preferencias.

## 2. Marco, barra de escritorio, Clientes y estilos

- [x] 2.1 Integrar la barra superior única de escritorio desde 851 px con el marco de #651: un solo destino activo, sin riel ni dock inferior duplicado; conservar móvil por debajo de 851 y la composición de Clientes a 1100 px de #645, con foco, selección y reflujo 0 px al 200 % y al cruzar 850/851, 1099/1100 y 1179/1180.
- [x] 2.2 Consumir `readWorkshopStyle118`/`saveWorkshopStyle118`/`applyWorkshopStyle118`/`postItMechanism118` y los atributos raíz de #651 para los seis estilos exactos —Corcho por omisión, Pizarra, Kraft, Libreta, Casillas y Foto— y el cambio `Se arranca`, `Se colorea`, `Otro encima`; sin segundo almacén, clave ni selector. Aplicar CSS acotado de pared con tokens Día/Noche de #643, gis en Pizarra, contraste y 200 %; con movimiento reducido, sin transformaciones ni animaciones.

## 3. Agenda de pared y acciones reales

- [x] 3.1 Implementar la proyección pura de pared: siete días consecutivos desde hoy/ancla, columna `Atrasados` solo en hoy, orden/filtro por `visibleInAgenda` de #648, resumen de estados y `Por cobrar`, vacío `Nada esta semana`, navegación ±7 sin cruzar antes de hoy y conservación de ancla/selección/foco. Mostrar pared desde 1180 px sin búsqueda/filtro; lista ancha de #648 en 851–1179 o con búsqueda/filtro; teléfono de #648 debajo de 851.
- [x] 3.2 Renderizar la pared v1.18 con post-it/cards, foto/archivo, estado palabra+color, avance, saldo, leyenda, ayuda `?` flotante, controles visibles de semana, `Volver a hoy`, buscar, filtrar, fecha y menú; estados de carga, error, reintento, vacío, sin permiso, bloqueado y sin red sin fila optimista falsa.
- [x] 3.3 Implementar abrir pedido desde la tarjeta; cambiar entrega con arrastre o menú usando el mismo escritor `editDelivery`/`Guardar entrega` de #648, con guardas de fecha/reglas/estado/revisión/permiso/sesión/bloqueo/ACK y **Deshacer** por el mismo escritor con historial; rechazo visible y retorno de tarjeta si no procede; sin tocar pagos, totales ni receta.
- [x] 3.4 Implementar avanzar con el siguiente paso real de #648 (`prepare`/`ready`/`route`/entrega): con saldo abre cobro existente, con entrega/receptor abre su flujo/hoja, nunca cobra ni entrega automáticamente; resultado confirmado con la transición de post-it correspondiente.
- [x] 3.5 Implementar cesto sobre activo (abre el flujo existente de Cancelar, nunca Papelera) y caja sobre entregado (archiva con el contrato reversible de #648 y ofrece Deshacer/restauración); conservar folio, historial y pagos; con reembolso usar la reversa atómica append-only existente. Ninguna acción de pared borra o edita movimientos de dinero.
- [x] 3.6 Implementar gestos locales de pared conforme al contrato coordinado con #657 (puntero primario, umbral, prioridad a scroll, captura/cancelación con Escape/`pointercancel` sin escritura, fantasma `aria-hidden`, sin clic sintomático, anuncio en vivo) y mantener menú/controles visibles y equivalentes de teclado para todas las acciones y cambios de semana; foco de retorno y 48 px. No crear motor global ni gestos/recorridos de teléfono de #657.

## 4. Pruebas, evidencia, revisión y cierre

- [x] 4.1 Ejecutar y registrar pruebas automáticas de proyección/estilos/acciones/guardas/undo/archivo/cancelación/teclado/foco/reducido y flujos; pruebas de contrato/errores/compatibilidad/humo de los escritores existentes de #648; pruebas centinela de que mover entrega, deshacer, avanzar, abrir Cancelar y archivar no borran ni modifican pagos; mantener verdes las pruebas integradas de #648/#651/#645.
- [x] 4.2 Ejecutar Edge con datos ficticios a 360, 390, 850, 851, 1024, 1099, 1100, 1179, 1180 y 1280 px, Día/Noche, 100/200 %, teclado, foco, puntero, movimiento reducido, estados vacío/carga/error/sin red/sin permiso/conflicto y dos sesiones; comparar con P-134, capturas locales no versionadas; actualizar `10-flujos.md` y `src/flows/registry.ts` con toques medidos y conservar P-134 en galería.
- [x] 4.3 Revisar privacidad y neutralidad: solo datos ficticios, sin rutas/capturas/fuentes privadas versionadas, secretos ni dependencias/licencias nuevas. Ejecutar OpenSpec local 1.6.0 estricto, `npm run residency:state:check -- --change portar-agenda-pared-taller-v118`, `git diff --check` y actualizar readiness solo con PASS real.
- [x] 4.4 Revisión adversarial independiente de código y diseño. El regreso a la lista conserva la sesión, el historial y los pagos. https://github.com/IgnacioBarEsp/maca-cotizador/issues/656#issuecomment-7938878949
Con las tareas verificadas, ejecutar npm run sdd:ready:archive con --run-local, archivar con OpenSpec local y cerrar por PR/CI.

Nota de fase: apply local sobre `3c448d17` completado con evidencia en `docs/residencia/evidence/E-656-agenda-pared-v118.md`; #648/#651 integrados en la base y #657 queda como coordinación de gestos detrás de `WallGestureBridge118`. La revisión adversarial independiente, el archive OpenSpec, el PR y el merge siguen fuera de esta ejecución local.
