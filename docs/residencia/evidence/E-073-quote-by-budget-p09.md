# E-073 — Por presupuesto, P-09 (#48)

El 11 de diciembre de 2026 se programó [#48](https://github.com/IgnacioBarEsp/maca-cotizador/issues/48) según la variante A de [P-09](../ux/propuestas/P-09/README.md), con la ronda 2 que le toca a #48, en el [change program-quote-by-budget](../../../openspec/changes/program-quote-by-budget/design.md). Rama `nube/48-presupuesto`, sobre `nube/p11-pantallas` con `nube/p09-diseno` fusionada. Todas las pruebas usan datos ficticios.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Pruebas antes del código | PASS · Vitest | Con `main` 1bd5eb6: Shared falla al importar `domain/budget`; App falla 8 de 8 (`openBudgetQuote is not a function`). Con solo `budget.ts` copiado a `main`, Shared pasa 11 de 11 y App sigue fallando 8 de 8. |
| Piso sin promociones | PASS · Vitest | Una promoción ×1.5 no baja el piso: con $650 el ramo de piso $700 no entra. |
| Cobro y bordes | PASS · Vitest | Con $900, un ramo de $871 al 100 % cobra $871 y uno de $1,040 cobra $900. Justo en el piso ($700) entra; un centavo abajo, no. En el 100 % cobra el 100 %. |
| Tamaños y orden | PASS · Vitest | Cada tamaño cuenta aparte y se ordena por distancia del 100 % al monto. |
| Ninguno entra | PASS · Vitest | Los 3 de piso más bajo, con lo que se pasan; el editor abre al 100 %, ligado a la receta. |
| Ramos que se saltan | PASS · Vitest | Inactivo, sin precio o con insumo faltante; un insumo dado de baja sigue contando. Monto 0 o negativo: lista vacía. |
| Último precio cobrado | PASS · Vitest | La aceptada más nueva del mismo ramo y tamaño; ignora enviadas, rechazadas y cotizaciones sin ramo. |
| `budgetCents` | PASS · Vitest | Se guarda y se lee con `entry: 'presupuesto'`; «Hacer otra versión» lo conserva; una cotización desde un ramo no lo escribe. |
| Aviso del 100 % | PASS · Vitest | Calla mientras cobra el monto; vuelve si quitar flores baja el 100 % debajo del monto. |
| Contrato de flujos | PASS | F-04 en `flows/registry.ts` y `10-flujos.md`; `BudgetScreen` registrada. |
| Revisión de Orquestador en Edge | PASS · Vitest | Corregido tras fusionar aedde046: la fila muestra lo que se cobra ($900.00) y abajo «normal $1,040.00 · ganas $500.00»; con el 100 % queda igual (3 pruebas nuevas). El renglón del presupuesto se parte entre palabras con un espacio fijo junto a cada monto. El precio final se cortaba al 200 % también en `main` (34 px a 68 px en un campo de 190 px): ahora crece hasta 1.2×, como el total de la vista previa, y el campo hasta 228 px. |
| Regresión | PASS | App 902 pruebas en 76 archivos y 17 de scripts; Shared 157 en 14; Worker 177 en 19 y 7 de respaldo (tras fusionar aedde046). `fixture-patches` 2 de 2. TypeScript sin errores en los tres. OpenSpec estricto 22 de 22; `residency:state:check --change program-quote-by-budget`, `residency:state:test` 33 y `design:test` 19. Sin `--change` falla porque la rama lleva también el change activo de P-11. |
| Recorrido en Edge | SKIP | `scripts/test-budget-flow.mjs` a 360 y 320 px, también con texto al 200 %: monto vacío con teclado, $900, editor a $900.00, vuelta con «Regresar a Por presupuesto», $300 y «te pasas $220.00»; mide que el precio no se corte y que ningún monto se parta. Escrito en la nube sin navegador; le toca a Orquestador. `test-quote-entry.mjs` ahora quita la puerta encendida para medir cada combinación. |
| Capturas y revisión adversarial | SKIP | Orquestador. |
| `sdd:ready:propose` | SKIP | GraphQL bloqueado en la nube. |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-09 A, con la ronda 2: fila en una línea, tamaño en el nombre, monto vacío y catálogo sin ramos. |
| Huecos y acciones lejos | Los ramos salen justo debajo del monto que los elige. |
| Patrón fuera de su alcance | No. Filas con foto, como Cotizar; el monto usa la misma línea editable que el precio final. |
| Un símbolo, dos significados | No. El lápiz marca lo editable. |
| Familia | La de Cotizar y el editor. |

## Límites conocidos

- Los toques (8 y 10) son estimados con el código; el recorrido cuenta 4 hasta el editor y falta medirlo en Edge.
- «Armar uno desde cero» y el saldo en Ramo especial esperan a #49.
- El título usa el tope de `Title` (1.3×); falta confirmar en Edge que «presupuesto» no se parte a 320 px y 200 %.
- `test-order-receipt.mjs` ya no encontraba su texto en `settings-routes.tsx` antes de este cambio (P-11 cambió la firma de `order`).
