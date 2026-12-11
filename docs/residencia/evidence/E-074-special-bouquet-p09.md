# E-074 — Ramo especial, P-09 (#49)

El 11 de diciembre de 2026 se programó [#49](https://github.com/IgnacioBarEsp/maca-cotizador/issues/49) según la variante A de [P-09](../ux/propuestas/P-09/README.md), con los puntos 2 y 3 de la ronda 2, en el [change program-special-bouquet](../../../openspec/changes/program-special-bouquet/design.md). Rama `nube/49-ramo-especial`, sobre `nube/48-presupuesto` (381809b4) con 76ac84cc fusionado. Todas las pruebas usan datos ficticios.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Pruebas antes del código | WARN · Vitest | Las pruebas se escribieron después del código. Con 76ac84cc fallan 7 de 7 en `scratch.test.ts` y `SpecialScreen.test.ts` no encuentra la pantalla. |
| Líneas y precio | PASS · Vitest | Las líneas siguen el orden elegido; cantidad 0, vacía, material inactivo o faltante se saltan. El pie suma al 100 % con los números del editor; sin flores no hay suma. |
| Cotización | PASS · Vitest | `entry: 'cero'`, sin ramo, título «Ramo especial», ligada al 100 %; con monto guarda `budgetCents`. Sin elección no abre. |
| Tarjeta sin costos | PASS · Vitest | La lista lleva flores y follaje con cantidad y unidad («Rosa ficticia, 1 tallo»); sin precios, costos ni insumos. Cabe en 500 caracteres con «y N más». La florista la cambia con «Cambiar la lista de flores». |
| Saldo | PASS · Vitest | «Quedan $X», «Justo en $X» o «Te pasas $X». Quitar con − en la mínima saca la flor y conserva el orden de las demás. |
| Ganancia al 200 % | PASS · código | Revisión de Orquestador: la ganancia topa en 1.2× como el precio final. Falta verlo en Edge. |
| Revisión de Orquestador en Edge (8aeaaa0e) | PASS · Vitest | Pruebas primero: 3 nuevas fallaban antes del arreglo. Ninguna fila cambia de lugar al tocar; lo elegido sube solo al entrar o al buscar (`listOrder`). Volver del editor y «Seguir» reabre el mismo borrador: sin cambios, igual; con otras flores, la receta cambia y un precio escrito se queda (`reopenScratchQuote`). Al 200 %, `RecipeRow` y `Stepper` ponen − cantidad + debajo y no cortan nombres ni unidades. Filas sin sangría. |
| Contrato de flujos | PASS | F-03 en `flows/registry.ts` y `10-flujos.md`; `SpecialScreen` registrada. |
| Regresión | PASS | App 915 pruebas en 78 archivos y 17 de scripts; Shared 157 en 14; Worker 177 en 19 y 7 de respaldo. `fixture-patches` 2 de 2. TypeScript sin errores en los tres. OpenSpec estricto 23 de 23; `residency:state:check --change program-special-bouquet`, `residency:state:test` 33 y `design:test` 19. |
| Recorrido en Edge | SKIP | `scripts/test-special-flow.mjs` a 360 y 320 px, también con texto al 200 %: elegir, dos toques en el mismo punto dan +2 a la misma flor y ninguna fila se mueve, al 200 % − cantidad + debajo y nada cortado, − que saca el papel, editor al 100 %, vuelta y «Seguir» que reabre el borrador con $400.00, lista de la tarjeta sin $ ni papel, cambiarla, desde $300 «Quedan» y «Te pasas», y en «Por presupuesto» el mismo ramo reabre su borrador y otro abre uno nuevo. Escrito en la nube sin navegador; le toca a Orquestador. |
| Capturas y revisión adversarial | SKIP | Orquestador. |
| `sdd:ready:propose` | SKIP | GraphQL bloqueado en la nube. |

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | P-09 A, con el saldo de C y «Armar uno desde cero» en su propia fila. |
| Huecos y acciones lejos | «Seguir» va en el pie, junto al precio que suma. |
| Patrón fuera de su alcance | No. Filas de la receta con − y +, y el buscador de Catálogo. |
| Un símbolo, dos significados | No. El chevron lleva a otro lugar. |
| Familia | La de la receta del editor y «Por presupuesto». |

## Límites conocidos

- Los toques (15 y 19) son estimados con el código; falta medirlos en Edge.
- «Desde un ramo» abre un borrador nuevo cada vez, también en `main`; no se cambió aquí.
- En «Por presupuesto», otro monto con el mismo ramo abre un borrador nuevo, porque cambia lo que se cobra.
- Si la florista cambia la receta en el editor, su lista escrita se rehace desde la receta.
- La foto de referencia espera a #92; los cargos libres quedan fuera.
