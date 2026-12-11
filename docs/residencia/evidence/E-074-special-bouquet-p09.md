# E-074 — Ramo especial, P-09 (#49)

El 11 de diciembre de 2026 se programó [#49](https://github.com/IgnacioBarEsp/maca-cotizador/issues/49) según la variante A de [P-09](../ux/propuestas/P-09/README.md), con los puntos 2 y 3 de la ronda 2, en el [change program-special-bouquet](../../../openspec/changes/program-special-bouquet/design.md). Rama `nube/49-ramo-especial`, sobre `nube/48-presupuesto` (381809b4) con 76ac84cc fusionado. Todas las pruebas usan datos ficticios.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Pruebas antes del código | WARN · Vitest | Las pruebas se escribieron después del código. Con 76ac84cc fallan 7 de 7 en `scratch.test.ts` y `SpecialScreen.test.ts` no encuentra la pantalla. |
| Líneas y precio | PASS · Vitest | Las líneas siguen el orden elegido; cantidad 0, vacía, material inactivo o faltante se saltan. El pie suma al 100 % con los números del editor; sin flores no hay suma. |
| Cotización | PASS · Vitest | `entry: 'cero'`, sin ramo, título «Ramo especial», ligada al 100 %; con monto guarda `budgetCents`. Sin elección no abre. |
| Tarjeta sin costos | PASS · Vitest | La lista lleva flores y follaje con cantidad y unidad («Rosa ficticia, 1 tallo»); sin precios, costos ni insumos. Cabe en 500 caracteres con «y N más». La florista la cambia con «Cambiar la lista de flores». Al enviar se guarda la lista que vio la clienta (corregido tras la revisión nube #49, B1; antes no se podía enviar). |
| Saldo | PASS · Vitest | «Quedan $X», «Justo en $X» o «Te pasas $X». Quitar con − en la mínima saca la flor y conserva el orden de las demás. |
| Ganancia al 200 % | PASS · código | Revisión de Orquestador: la ganancia topa en 1.2× como el precio final. Falta verlo en Edge. |
| Revisión de Orquestador en Edge (8aeaaa0e) | PASS · Vitest | Pruebas primero: 3 nuevas fallaban antes del arreglo. Ninguna fila cambia de lugar al tocar; lo elegido sube solo al entrar o al buscar (`listOrder`). Volver del editor y «Seguir» reabre el mismo borrador: sin cambios, igual; con otras flores, la receta cambia y un precio escrito se queda (`reopenScratchQuote`). Al 200 %, `RecipeRow` y `Stepper` ponen − cantidad + debajo y no cortan nombres ni unidades. Filas sin sangría. |
| Revisión adversarial nube #49 (54655d2) | PASS · Vitest | 1 Blocker, 1 Major, 5 Minor y 3 Question. Pruebas primero: con 54655d2 fallan 9 pruebas nuevas y 1 aserción nueva; después pasan, igual que las 5 reproducciones de la revisión. **B1**: enviar o «Ya la mandé» lanzaba «cambió mientras la enviabas» y la lista se perdía; ahora `transitionQuote` recibe la lista que mostró la tarjeta (generada o escrita) y la guarda en `shareDescription`; sin ella, guarda la que arma la receta. **M1**: el cuadro guarda lo que se escribe («0», «0.», «.5»), así que «0.5» ya no termina en 5; «.5» y «5.» cuentan en la receta, el pie y «+». Una flor en 0 no cuenta y con + vuelve a su lugar. **m1**: al reabrir con temporada, la flor nueva entra a precio de temporada. **m2**: una flor que el editor pasó a paquete conserva esa línea y elegirla por unidad agrega una línea por unidad. **m3**: la lista escrita dura mientras la app está abierta, también al salir del editor y volver. |
| Contrato de flujos | PASS | F-03 en `flows/registry.ts` y `10-flujos.md`; `SpecialScreen` registrada. |
| Regresión tras la revisión nube #49 | PASS | App: TypeScript sin errores y Vitest 923 pruebas en 78 archivos (`--maxWorkers=2`). Shared y Worker no cambian; no se volvieron a correr. OpenSpec estricto en la raíz. Aviso de Node «SQLite is an experimental feature»: del entorno, ya estaba. |
| Regresión | PASS | App 915 pruebas en 78 archivos y 17 de scripts; Shared 157 en 14; Worker 177 en 19 y 7 de respaldo. `fixture-patches` 2 de 2. TypeScript sin errores en los tres. OpenSpec estricto 23 de 23; `residency:state:check --change program-special-bouquet`, `residency:state:test` 33 y `design:test` 19. |
| Recorrido en Edge | SKIP | `scripts/test-special-flow.mjs` a 360 y 320 px, también con texto al 200 %: elegir, dos toques en el mismo punto dan +2 a la misma flor y ninguna fila se mueve, al 200 % − cantidad + debajo y nada cortado, − que saca el papel, editor al 100 %, vuelta y «Seguir» que reabre el borrador con $400.00, lista de la tarjeta sin $ ni papel, cambiarla, desde $300 «Quedan» y «Te pasas», y en «Por presupuesto» el mismo ramo reabre su borrador y otro abre uno nuevo. Escrito en la nube sin navegador; le toca a Orquestador. |
| Recorrido en Edge de las correcciones | SKIP | Sin navegador en la nube. Falta agregar a `test-special-flow.mjs` el paso de enviar (y «Ya la mandé») y teclear «0.5» en el listón, y correrlo; le toca a Orquestador. |
| Capturas y revisión adversarial | SKIP | Orquestador. La revisión adversarial nube #49 está corregida en código; falta su re-revisión y la mitad de diseño en Edge. |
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
- La lista escrita vive en la memoria de la app hasta enviar: si la app se cierra antes, vuelve la generada. Guardarla con el borrador pide un campo nuevo en el diccionario y en el servidor (hoy rechaza `shareDescription` en un borrador); se deja para un change aparte (revisión nube #49, m3).
- Pendientes de la revisión nube #49: «Armar uno desde cero» no sale cuando no hay ramos con precio (m4); en «Por presupuesto» la llave del borrador es el tamaño con que se abrió (m5); el pie de «Ramo especial» no suma las líneas por paquete del editor (resto de m2); Q1 (el «+» al pasar de «tallo» a «tallos» al 200 %), Q2 (borrador duplicado si falla la relectura) y Q3 (sin prueba de comportamiento de `leaveEditor`).
- La foto de referencia espera a #92; los cargos libres quedan fuera.
