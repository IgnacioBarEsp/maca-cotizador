# E-066 — Cambiar de pestaña sin perder lo escrito en Catálogo

El 11 de diciembre de 2026 se cerró el [cambio #264](../../../openspec/changes/archive/2026-12-11-guard-tab-change-in-catalog/design.md#evidencia-local). Con cambios sin guardar en la ficha de un insumo, o con una carga desde Excel lista para cargar, tocar otra pestaña ya no pierde el trabajo: abre la ventana de la casa, como la ficha del ramo. «‹ Catálogo» dentro de la carga pregunta lo mismo. `Root.tsx` no cambió. Datos ficticios.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | SKIP · sin Edge | La sesión en la nube no tiene navegador real y la descarga de Chromium está bloqueada, así que no hay capturas. Las filas de abajo se responden leyendo el código y comparándolo con la ventana del ramo y del insumo. |
| Elegido por delegación | Sin variante nueva: nota [Local] de P-04 | Orquestador lo decidió: es el patrón de salida de la ficha del ramo (#168, #204). Queda como nota de [P-04](../ux/11-galeria.md#pantallas), con el texto que aceptó: «¿Salir sin cargar la lista?», «Descartar la carga» y «Seguir con la carga». |
| Huecos y distancia | PASS en código | La ventana es la `ConfirmWindow` de #201 y nace de «‹ Catálogo», como la del insumo. No se mueve nada de la pantalla de carga. |
| Alcance de los patrones | PASS | Ningún patrón nuevo: la ventana de salida ya vive en el ramo, el insumo y la venta de mostrador. |
| Símbolos | PASS | Ningún símbolo nuevo; la copia elevada es el mismo `BackCopy` «‹ Catálogo». |
| Familia | PASS | Rojo para descartar y tinta para seguir, como «Descartar cambios» y «Seguir editando». |
| Flujos | PASS | F-11 en [10-flujos](../ux/10-flujos.md) dice cuándo pregunta la carga. «Descartar la carga» está en `flows/registry.ts` con «Seguir con la carga» como vuelta atrás, y `flowContract.test.ts` lo exige. |
| Pruebas que fallan antes | PASS | `tabLeave.test.ts`: 5 fallaron antes del arreglo de pestaña, 1 antes del de «‹ Catálogo» y 4 antes de las correcciones de la revisión adversarial. |
| Recorrido en jsdom a 360 × 800 | PASS · 16 de 16 | Web export `catalog-tabs`. Insumo con cambios: pregunta, «Seguir editando» conserva, «Descartar cambios» lleva a Pedidos; sin cambios no pregunta. Carga: pregunta por pestaña y por «‹ Catálogo» con la lista lista, no pregunta vacía ni con «Corrige el archivo en Excel». En `main` daba 2 PASS y 6 FAIL. |
| Foco al cerrar la ventana | SKIP | Se devuelve a «‹ Catálogo» como en el ramo y el insumo, y una prueba lo exige en el código. jsdom no mueve el foco en toques simulados, ni siquiera en la ficha del insumo, que ya lo hacía. |
| Ancho de 320 px y texto al 200 % | SKIP | Sin Edge en la sesión. Queda para `test-catalog-tabs.mjs` en la PC. |
| Lector de pantalla y Galaxy S21 | SKIP | Quedan para el lote de APK, según [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md). |
| Pruebas de regresión | PASS | App: 61 archivos y 685 pruebas; TypeScript sin errores; `npm test` con 9 pruebas de Node. |
| Rollback | PASS | Una copia aislada de `main` en `0d60ff6` pasó 675 pruebas. No hay campos guardados nuevos. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Código y diseño, contexto limpio, sobre `a4f2f1e` | 0 Blocker, 2 Major, 6 Minor, 2 Question | Los 2 Major se corrigieron: una carga fallida ya no ofrece «Descartar la carga» y el foco vuelve a «‹ Catálogo». También m1, m2 y en parte m4. m3 queda, porque Orquestador aceptó el título. m5 y m6 ya pasaban antes y quedan fuera de alcance. El detalle está en el [diseño](../../../openspec/changes/archive/2026-12-11-guard-tab-change-in-catalog/design.md#revisión-adversarial). |
