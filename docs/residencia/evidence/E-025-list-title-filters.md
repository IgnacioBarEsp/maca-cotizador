# E-025. Filtros de listas en el título

Cambio asociado a [#167](https://github.com/IgnacioBarEsp/maca-cotizador/issues/167) (`list-title-filters`). Corte anterior a la implementación: `3a30373` (`origin/main`), con 477 pruebas Vitest y 9 Node en App y 107 en Shared; DoR 13/13 sin dependencias abiertas. La alternativa A y las correcciones de la crítica externa fueron aprobadas por Ignacio el 1 de diciembre de 2026. Todas las capturas y recorridos usan datos ficticios y la [foto demo de rosas pastel](../../../landing/assets/fotos/demo-rosas-pastel.webp).

## Inventario de acciones antes y después

| Acción | Entrada en el corte | Entrada después del cambio |
| --- | --- | --- |
| Filtrar estado del historial | `PaperSegments` (3 rápidos) + «Otros estados» | Título («Por responder ⌄») despliega los 7 estados con check de tinta |
| Filtrar vista de la agenda | `PaperSegments` (`Hoy`, `Mañana`, `Cancelados`) | Título («Hoy ⌄») despliega `Hoy`, `Mañana`, `Próximos días` y `Cancelados` |
| Buscar en historial y agenda | Limitada al estado o día elegido («Busca por folio, cliente o ramo») | Global («Clienta o ramo») sobre todos los estados o días, mostrando estado/día cuando difiere |
| Abrir cotización y convertir o ver pedido | Tarjetas con botones en la lista | Fila editorial en tinta abre `QuoteShareScreen`, donde siguen «Convertir en pedido» y «Ver pedido» |
| Abrir pedido y vender en tienda | Tarjeta `Card` con `AmountPanel` + botón superior | Fila editorial en tinta con saldo e inicio en «Venta en tienda» al pie |

## Verificación automática y en Edge

El [recorrido reproducible](../../../product/app/scripts/test-list-filters.mjs) ejecuta historial y agenda reales con datos ficticios en memoria y red saliente bloqueada.

| Validación | Resultado |
| --- | --- |
| App | PASS · 46 archivos, 482 pruebas de Vitest y 9 de Node, `typecheck` PASS y `export:web:local` PASS |
| Rendimiento 500 registros | PASS · `history.test.ts` (500 cotizaciones coincidentes) < 50 ms; `agenda.test.ts` (500 pedidos coincidentes + cacheo de día) < 50 ms y mapa de pagos `O(N+M)` en `AgendaResults` |
| Shared | PASS · 11 archivos, 107 pruebas y `typecheck` PASS |
| OpenSpec local estricto | PASS · 18 de 18 |
| Contrato visual (`designContract.test.ts`) | PASS · prohíbe `PaperSegments`, `Eyebrow`, `OrderDisclosure` («Otros estados»), `Chips`, `Tag`, `Card`, `AmountPanel` y color dorado en filas |
| Edge a 360 × 800 y 320 × 560 | PASS · 0 errores de consola; 7 estados desde título, navegación por teclado con retorno de foco (`Enter`, `ArrowDown`, `Espacio`), «Todas las cotizaciones», búsqueda global en historial (aceptadas y vencidas) y agenda (`Próximos días` sin traslape, cancelados, folio `D1-0142`), privacidad sin calle ni número en `Col.`, y 320 px sin desborde |
| Android 15 en emulador de 16 KB | PASS · el primer Atrás cierra el filtro de Agenda y conserva Hoy o Próximos días. El segundo vuelve a Cotizar. En Historial se comprobó el cierre del filtro y la vuelta a Cotizar. PASS · TalkBack vuelve al título de Historial y Agenda al elegir y al pulsar Atrás con el filtro abierto. |

La primera ejecución en Android salió de Pedidos con el filtro abierto. La prueba de Edge reprodujo el defecto y verificó que el foco vuelve al título después de la corrección. El APK de prueba de la rama integrada se verificó con datos ficticios a 360 × 800. SHA-256 `3D6D617CC5AC0DF5F2FE4297DD8FB4DCD3FCB33B40D3B6936A815E1D53F8B4DF`.

Capturas de 360 × 800 con datos ficticios: historial [en reposo](E-025/historial-reposo.png), [menú de estados](E-025/historial-menu.png) y [búsqueda global](E-025/historial-busqueda.png); agenda [en reposo](E-025/agenda-reposo.png), [menú de días](E-025/agenda-menu.png) y [búsqueda global](E-025/agenda-busqueda.png).

## TalkBack en Android · 4 de diciembre de 2026

En el APK de control, elegir «Borradores» trasladó el foco a [«Cotizar»](E-025/android-historial-foco-original.png). La corrección de `TitleFilter` espera a que se retire el menú y devuelve el foco accesible al título vigente. El recorrido de Edge confirmó que el foco por teclado se conserva.

- Historial: el foco volvió al título al elegir [«Borradores»](E-025/android-historial-seleccion.png) y al [cerrar con Atrás](E-025/android-historial-atras.png). Abrir una cotización y volver mantuvo el estado seleccionado.
- Agenda: el foco volvió a «Mañana» al elegirla y al [cerrar con Atrás](E-025/android-agenda-atras.png). El segundo Atrás volvió a Cotizar.
- Android 15, páginas de memoria de 16 KB, 360 × 800 y datos ficticios. Se comprobó el contorno de foco con el servicio TalkBack activo. El emulador no grabó audio. SHA-256 del APK de prueba `8CFAFE8F9D91828C6A7D6A7AAE46A7778E5CFCC1FB03929CC67E2A532B557CFD`.

## Revisión adversarial (código y diseño)

La revisión independiente de Codex (`gpt-6.2-sol`, sandbox `read-only`, excluyendo `docs/residencia/private/`) cubrió ambas mitades (`1` Blocker y `6` Majors corregidos):

- **Código, privacidad, accesibilidad y rendimiento:**
  1. *Blocker (exposición de domicilio en `agendaLocation` sin coma):* `'Col. Ficticia Calle Centinela 13'` devolvía la calle completa tras `Col.`. Se extrajo `safeNeighborhood` con corte previo a `#`, dígitos y prefijos viales (`Calle`, `Av.`, `Blvd.`, etc.) más límite de 32 caracteres, probado con controles negativos en `agenda.test.ts` y `OrdersComponents.test.ts`.
  2. *Major (fecha perdida en pedidos cancelados):* `agendaDayLabel` mostraba `'Cancelado'` en lugar de la fecha real. Se mantuvo la fecha real de entrega (`Hoy`, `Mañana` o fecha corta) visible tanto en la vista `Cancelados` como en aciertos globales.
  3. *Major (nombre accesible incompleto en Agenda):* se amplió `accessibilityLabel` de cada fila de pedido con folio, ramo, hora, detalle y saldo/estado.
  4. *Major (navegación por teclado en `TitleFilter`):* se añadieron referencias `trigger` y `items`, navegación `ArrowUp`/`ArrowDown`/`Escape`, foco al abrir y retorno de foco al título al cerrar, comprobado en Edge.
  5. *Major (complejidad cuadrática en 500 registros):* se reemplazó el `.filter()` anidado de pagos en `AgendaResults` por un mapa `paymentsByOrder` (`O(P)`), caché de etiquetas por `deliveryDate` y pruebas con 500 coincidencias completas bajo 50 ms.
  6. *Minor (dato dependiente de fecha):* se fijó `validUntil: '2099-12-31'` en el test SSR de `OrdersComponents.test.ts`.
- **Diseño UX (`08-protocolo-de-diseno.md`):**
  1. *Major (hora de inicio de turno confundida con hora acordada):* cuando falta `deliveryTime`, la columna izquierda muestra `Sin hora` en lugar del inicio del turno y traslada `shift.label` a la línea de detalle.
  2. *Major (densidad por fila en Agenda):* se conserva la disposición exacta de 3 columnas aprobada en el prototipo A (`hoja-fi.png` 6–8): hora, título+subtítulo y saldo en tinta.

## Autoauditoría del paso 5

| Medida | Observación a 360 × 800 |
| --- | --- |
| Paso 0 (`¿Se arregla con el dato?`) | No: conservar `PaperSegments` y «Otros estados» contradice el protocolo 08 y fragmenta estados y días al buscar. Modelo mental (#167): en Pedidos la florista mira lo de hoy o mañana; en historial busca por clienta o ramo o filtra las pendientes de respuesta. |
| Elementos visibles | Historial: 4 elementos base (regreso, título `Por responder ⌄`, buscador `Clienta o ramo` y lista) ≤ 12. Agenda: cabecera `BrandBar`, título `Hoy ⌄`, buscador, lista completa del día y acción `Venta en tienda` al pie (≤ 12 bloques de pantalla). |
| Líneas de ayuda y de propósito | 0 líneas de ayuda y 0 líneas de propósito. |
| Momentos dorados | 0 momentos dorados en Historial (fila e importes en tinta `#2E4A63`); 1 solo momento dorado en Pedidos (`BrandBar` de MACA). |
| Tarjetas, píldoras, eyebrows o datos repetidos | 0 tarjetas `Card`, 0 `AmountPanel`, 0 `PaperSegments`, 0 `Chips`, 0 `Tag` en filas, 0 `Eyebrow` y 0 «Otros estados». |
| Prueba del recién llegado | SKIP · pendiente de sesión presencial con florista de MACA. |
| Prueba en frío (`google/gemma-4-12b-qat`) | `agenda-reposo.png` (`sha256: c03f82c64d632ee7633a84fb724fdd1f362b2ded302add085c7e8c621a491135`): **PASA** (reconoció agenda diaria de entregas y que tocar abre detalles del pedido). `historial-reposo.png` (`sha256: b3a2bb72c1baab8887148744050f4c7afc72f442ef7b2ae9799fb50b2e32ceb0`): **FALLA** declarada real porque «Por responder ⌄» sin la palabra «cotizaciones» comunicó solicitudes pendientes sin explicitar el historial completo; se registra como aceptado por Ignacio al tratarse del título exacto aprobado en la ronda 1 el 1 de diciembre de 2026 (`RONDA1-FILTROS-Y-RAMO.md`). LM Studio descargado tras la corrida (`lms unload --all`). |
| Primer vistazo (`google/gemma-4-12b-qat`) | **PASA** en [historial](E-025/historial-reposo.png.frio.json) (`zonas: [1, 0, 2]`: título y buscador primero, sin acción en el pie) y **PASA** en [agenda](E-025/agenda-reposo.png.frio.json) (`zonas: [0, 1, 1]`: marca y título «Hoy» primero antes que «Venta en tienda»). |
| Tamaños de texto | Tokens aprobados: título historial 28/33 (`display`), título agenda 51/59 (`day`), fila título e importe 18/24 serif, hora 13.5 semibold tabular, detalle 13/19 (`small`), buscador 16. Ninguno inventado. |
| Contraste 4.5:1 y 3:1 | Sobre crema `#F5F1EA`: tinta `#2E4A63` 8.20:1, azul `#4A6D8C` 4.84:1, gris `#5E6873` 5.04:1, línea `#D9DAD7` y foco buscador `#4A6D8C`. |
| Objetivos de 48 px | PASS · medidos en Edge en `Filtrar cotizaciones`, `Filtrar pedidos`, las 7 / 4 filas `PaperRow plain` y `Venta en tienda`. |
