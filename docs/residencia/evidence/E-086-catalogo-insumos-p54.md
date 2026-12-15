# E-086 · Catálogo e insumos sobre el sistema base (P-54, lote 5, PR A)

Issue [#413](https://github.com/IgnacioBarEsp/maca-cotizador/issues/413) · change `redesign-catalog-and-materials` · galería P-54 en [11-galeria.md](../ux/11-galeria.md).

## Automática

- `npx tsc --noEmit -p .`: sin errores.
- `npx vitest run`: 142 archivos, 1795 pruebas en verde. Nuevas: `catalogView.ts` (lógica pura), `CatalogScreen.mounted.test.ts` (archivar con «Deshacer», «Restaurar», la hoja guarda lo escrito, cuántos ramos cambian, mostrar no disponibles), `PhotoCard.test.ts` y el contrato P-54 de `designContract.test.ts` con su mutación.
- `npx vitest run src/flows`: 9 de 9 (F-11 con la hoja del insumo, toques 4 · 10, 61 acciones vigiladas).
- `node --test scripts/test-catalog-flow.mjs scripts/test-catalog-tabs.mjs`: en verde en Edge.
- `npm run openspec:validate` 41 de 41; `npm run project-os:check` PASS.

## Capturas

`scripts/capturar-catalogo.mjs` en Edge a 360 × 800: ramos, archivados en hoja, insumos con no disponibles y editar insumo, en Día, Noche y Día al 200 %. 12 tomas, 0 hallazgos (`docs/residencia/ux/propuestas/lote5/p54-revision.json`). Datos ficticios. Las capturas compilan con `--clear` para que la caché de Metro no deje Noche en Día.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-54, prototipos `p6-catalogo` y `p6-insumos` aceptados por Fable (líder de diseño) en `VEREDICTO-LOTES-5-6.md` §R3, con las correcciones de §2; registrada en la [galería](../ux/11-galeria.md). |
| Huecos y distancia | Pestañas Ramos e Insumos arriba, el buscador y la lista. En Ramos, la rejilla de dos columnas pone la foto primero y el nombre con su precio pegado debajo; «Archivados (N)» cierra la rejilla. En Insumos, el precio por pieza queda en la misma línea del nombre, a la derecha, y el paquete debajo; «Mostrar lo que no está disponible» y «Cargar desde Excel» cierran la lista. El flotante deja aire bajo la última fila. |
| Alcance de los patrones | Solo componentes del sistema base: `Tabs` y `PhotoCard` (nuevos), `ListRow` con `valueMeta` y `status`, `Surface`, `SystemSearch`, `Fab`, `SkeletonRows`, `EmptyState`, `SystemSheet` (Archivados y la hoja del insumo), `ConfirmSheet` (descartar y borrar), `Chip` como radio en «Se mide por», `SystemField`, `AmountField`, `SystemSwitch` y el aviso con «Deshacer». El catálogo no escribe colores, radios ni fuentes (contrato P-54). |
| Símbolos | Lucide del sistema: lupa, ›, +, × de la hoja y la palomita de lo elegido. «No disponible» es palabra en tinta, sin caja ni glifo. |
| Familia | Serif en los títulos y las cifras de las tarjetas; la sans de la escala del sistema en lo demás. Pizarra tenue para lo elegido; ocre en el aviso de cuántos ramos cambian; terracota solo en «Borrar». Al integrar P-53 las cifras siguen su regla (`figure` en Caslon, «Desde» en la letra del texto). |

## Fuera de esta evidencia

- El estado `rechazado` del prototipo: la app no rechaza nombres repetidos (design.md, desviaciones).
- SKIP: teléfono físico y TalkBack (lote de APK).

## Ronda 1 (QA PR, `681f1bb1`): 0 Blocker, 1 Major, 3 Minor, 1 Nit

- **M1 · tabla «Revisión visual».** Agregada arriba; `npm run residency:state:check -- --change redesign-catalog-and-materials` en PASS.
- **m1 · número.** E-085 es de P-53 (#410): esta evidencia pasa a E-086, en la galería, la tarea, la revisión de estado y el índice.
- **m3 · `Tabs`.** Prueba del orden de Tab: solo la elegida lleva `tabIndex` 0. El doble de `Pressable` ahora muestra `tabindex`.
- **m2 · cifras de P-53.** Se aplica al integrar P-53: el importe en `figure` y Caslon (`ListRow.valueMeta` incluido) y «Desde» en la letra del texto, sin el estilo propio de `PhotoCard`.
- **n1 · el aviso cuenta los ramos archivados.** A propósito: el precio del archivado también cambia y vuelve así si se restaura.
- **`Surface.part` contra 4B de P-53:** pide decisión de Fable antes de integrar (QA recomienda filas sueltas sobre el papel y retirar `part`).

## Veredicto de Fable (R1) y su decisión sobre `Surface.part`

- **Filas sueltas.** Se retira `Surface.part`: Insumos va en filas de 56 con el divisor fino, sin tarjeta; el bloque final, igual, separado por 24 de aire (`SystemSwitch.divider`, con prueba). El contrato P-54 falla si Catálogo vuelve a usar `Surface`.
- **Aire al final.** Ramos e Insumos dejan bajo la última fila el alto del botón flotante: «Cargar desde Excel» y «Archivados (N)» quedan sobre «+ Insumo» y «+ Ramo».
- **Capturas nuevas** (Día al 100 %, 0 hallazgos): `archivar-deshacer`, `ramos-final` (fila «Archivados (2)»), `insumos-final`, `sin-resultados`, `nuevo-insumo` y `vacio` (sin cuenta: P-31). `MACA_SOLO` repite solo los estados pedidos; la fixture acepta `?vacio=1`.
- **Indicador de guardado en la cabecera:** ninguna raíz lo lleva hoy (design.md, desviaciones).
- **«Pellón» en /usr/bin/bash.00:** es el dato de la fixture (paquete de /usr/bin/bash.00). La app acepta 0 como precio (`hasPackagePrice`); si un insumo sin precio debe decir que falta es una pregunta de datos, anotada para Ignacio.
- **Recorridos de Edge** `test-catalog-flow` y `test-catalog-tabs`: 10 de 10; vitest 1796.


## Integración de P-53 (#410, #411 y #412 en main, `6aa93ed3`)

- **Choques resueltos** según la tabla de QA R1:
  - `ListRow`: `status` y `valueMeta` de P-54 sobre la fila de P-53 (importe en `figure`, `AmountText` en los renglones, `divider` y `liftLeading`).
  - `Fab`: `accessibilityLabel` de P-54 con `reduced` de P-53.
  - `testDoubles`: `tabindex` (m3) junto a `data-pointer-events`; `Image` muestra `src` y `data-resize`.
  - `InsumoScreen` y el vacío de Catálogo: se queda la versión de P-54 (hoja del sistema, sin `EditableValue`; vacío con `EmptyState`).
  - `designContract`: «lleno en Tu cuenta» de P-53; la ficha del ramo con `EditableValue`; el insumo, campo del sistema.
  - `Surface` queda la de P-53 (4B); Catálogo ya no la usa.
- **m2 · cifras.** `PhotoCard` deja su estilo propio: «Desde» va en la letra del texto y el importe, con `AmountText`, en Caslon tabular y `figure`, con prueba. En `ListRow`, el valor en dinero va en `figure` y «c/tallo» debajo en meta.
- **Pruebas:** tsc limpio; vitest 1832 de 1832; recorridos de Edge del catálogo 10 de 10. Las 18 tomas se repitieron con P-53, con 0 hallazgos.
