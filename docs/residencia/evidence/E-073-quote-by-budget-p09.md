# E-073 — Por presupuesto, P-09 (#48)

El 11 de diciembre de 2026 se programó [#48](https://github.com/IgnacioBarEsp/maca-cotizador/issues/48) según la variante A de [P-09](../ux/propuestas/P-09/README.md), con la ronda 2 que le toca a #48, en el [change program-quote-by-budget](../../../openspec/changes/archive/2026-12-14-program-quote-by-budget/design.md). Rama `nube/48-presupuesto`, sobre `nube/p11-pantallas` con `nube/p09-diseno` fusionada. Todas las pruebas usan datos ficticios.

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
| Aviso del 100 % | PASS · Vitest | Calla mientras cobra el monto dentro de la regla; vuelve si quitar flores baja el 100 % debajo del monto, y también si agregar flores deja el monto bajo el precio más bajo normal (revisión nube, m1: con 2 rosas, «Usar $520.00»). La prueba vieja de 2 rosas fijaba el aviso callado; ahora usa 1.1 rosas, que suben el 100 % sin pasar el piso. |
| Revisión nube (m1, m2, m5) | PASS · Vitest | 5 pruebas nuevas en la suite de App; 4 fallan con 76ac84c y pasan con el arreglo (la quinta, campo vacío o en cero, cuida que la ayuda no cambie). m1 en `src/quote/budget.test.ts`: esperaba 52000 y recibía null. m2 en `src/ui/BudgetScreen.test.ts`: a 200 % la fila no se apilaba y la cifra no tenía tope. m5: «1.250», «12345678» y «12,50,0» mostraban la ayuda del campo vacío. |
| Re-revisión 4 en la nube, nit 4 (12 de diciembre de 2026) | PASS · Vitest | Un monto bien escrito de ocho cifras o más («12345678», «12,345,678») decía «No entiendo ese monto» y nunca el tope. Ahora dice «Ese monto pasa del tope. El más alto es $9,999,999.99.», con el mismo rojo y en el mismo lugar; «1.250» y «12,50,0» siguen con «No entiendo ese monto». 2 pruebas nuevas en `src/ui/BudgetScreen.test.ts`, las dos fallan sin el arreglo. Suites tras fusionar #95: App 996, Shared 172, Worker 195; `tsc` sin errores. |
| Contrato de flujos | PASS | F-04 en `flows/registry.ts` y `10-flujos.md`; `BudgetScreen` registrada. |
| Revisión de Orquestador en Edge | PASS · Vitest | Corregido tras fusionar aedde046: la fila muestra lo que se cobra ($900.00) y abajo «normal $1,040.00 · ganas $500.00»; con el 100 % queda igual (3 pruebas nuevas). El renglón del presupuesto se parte en cualquier espacio, con espacios normales (76ac84c quitó el espacio fijo junto a cada monto): ningún monto se parte por dentro, pero a 200 % un monto puede quedar solo en su línea, contra el detalle de la casa «ninguna cifra sola en su línea». Se acepta así hasta verlo en Edge (revisión nube, m3). El precio final se cortaba al 200 % también en `main` (34 px a 68 px en un campo de 190 px): ahora crece hasta 1.2×, como el total de la vista previa, y el campo hasta 228 px. |
| Regresión tras la revisión nube | PASS | App: `tsc --noEmit` sin errores; Vitest 907 pruebas en 76 archivos (902 + 5); `node --test` de scripts 17 de 17. Shared sin cambios: `tsc` sin errores y 157 en 14. `npm run openspec:validate` en la raíz: 22 de 22; `residency:state:check --change program-quote-by-budget` PASS y `design:test` 19 de 19. Aviso conocido: `ExperimentalWarning: SQLite`, de Node, ya salía antes. |
| Regresión | PASS | App 902 pruebas en 76 archivos y 17 de scripts; Shared 157 en 14; Worker 177 en 19 y 7 de respaldo (tras fusionar aedde046). `fixture-patches` 2 de 2. TypeScript sin errores en los tres. OpenSpec estricto 22 de 22; `residency:state:check --change program-quote-by-budget`, `residency:state:test` 33 y `design:test` 19. Sin `--change` falla porque la rama lleva también el change activo de P-11. |
| Recorrido en Edge | SKIP | `scripts/test-budget-flow.mjs` a 360 y 320 px, también con texto al 200 %: monto vacío con teclado, $900, editor a $900.00, vuelta con «Regresar a Por presupuesto», $12,500 con Ramo Jardín a $10,400.00 y ninguna cifra fuera de la pantalla (m2), «1.250» con «No entiendo ese monto» (m5), $300 y «te pasas $220.00»; mide que el precio no se corte y que ningún monto se parta. Escrito en la nube sin navegador; le toca a Orquestador. `test-quote-entry.mjs` ahora quita la puerta encendida para medir cada combinación. |
| Capturas y revisión adversarial | SKIP | Orquestador. |
| `sdd:ready:propose` | SKIP | GraphQL bloqueado en la nube. |
| Fusión sobre el archivo de #95 (14 de diciembre de 2026) | PASS | `nube/48-archivo` sale de `nube/95-archivo` y fusiona `sdd/issue-48-budget` (`0a135ae`) sin choques. |
| Fusión de `main` vía `nube/95-archivo` (`50106f5`, #262 y #222 archivados; 14 de diciembre) | PASS | Choque solo en `11-galeria.md` (P-09 y P-10, se conservan las dos). Shared 197, Worker 240 y 7 de respaldo, App 1028 y 17 de scripts; `tsc` sin errores. |
| Q1 y Q2 decididas (14 de diciembre de 2026) | PASS · documento | Q1: el último precio es por ramo y tamaño, y 10-data-model se corrige (4.3 y datos derivados); el código no cambia. Q2: sin cambio en #48; no toca datos. Ver el [diseño](../../../openspec/changes/archive/2026-12-14-program-quote-by-budget/design.md). |
| Ensayo de rollback de datos (nube, 14 de diciembre de 2026) | PASS · Vitest | Con el validador compartido de `main` (96f23c6), el de la app y el Worker anteriores, una cotización con `entry: 'presupuesto'` y `budgetCents` 90000, con y sin precio final, pasa `validateRecord` sin error. Prueba temporal en un worktree de `main`, no se guardó. |
| Recorrido en Edge (Orquestador, en la PC, punta de #49, 14 de diciembre) | PASS (según Orquestador) | Los 26 recorridos de la app, entre ellos `test-budget-flow.mjs` con Ramo Jardín y «1.250» a 360 y 320 px y al 200 %, pasaron. La nube no vio la corrida ni sus capturas. |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-09 A, con la ronda 2: fila en una línea, tamaño en el nombre, monto vacío y catálogo sin ramos. |
| Huecos y acciones lejos | Los ramos salen justo debajo del monto que los elige. |
| Patrón fuera de su alcance | No. Filas con foto, como Cotizar; el monto usa la misma línea editable que el precio final. |
| Un símbolo, dos significados | No. El lápiz marca lo editable. |
| Familia | La de Cotizar y el editor. |
| Revisión nube (P-09, galería) | Desde 150 % la fila apila la foto, como Cotizar; la cifra topa en 1.5× apilada y 1.2× al lado. El monto que no se entiende usa el rojo de error del editor. Elección y variantes en [11-galería](../ux/11-galeria.md). Sin capturas: no hay navegador en la nube. |

## Límites conocidos

- El recorrido de Edge con Ramo Jardín y «1.250» pasó en la PC (según Orquestador); las capturas a 360, 320 y 200 % y m3 (un monto solo en su línea a 200 %) siguen por confirmar. Q1 y Q2 quedaron decididas en el [diseño](../../../openspec/changes/archive/2026-12-14-program-quote-by-budget/design.md).
- Los toques (8 y 10) son estimados con el código; el recorrido cuenta 4 hasta el editor y falta medirlo en Edge.
- «Armar uno desde cero» y el saldo en Ramo especial esperan a #49.
- El título usa el tope de `Title` (1.3×); falta confirmar en Edge que «presupuesto» no se parte a 320 px y 200 %.
- `test-order-receipt.mjs` ya no encontraba su texto en `settings-routes.tsx` antes de este cambio (P-11 cambió la firma de `order`).
