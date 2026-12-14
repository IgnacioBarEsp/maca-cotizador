# P-09 · Por presupuesto y Ramo especial · Ronda 1

10 y 11 de diciembre de 2026. Solo diseño: ramos, flores, personas y precios ficticios; las fotos son las de muestra de la app.
Los números son los de [10-flujos](../../10-flujos.md): **F-04** es «Por presupuesto» ([#48](https://github.com/IgnacioBarEsp/maca-cotizador/issues/48)) y **F-03** es «Ramo especial», desde cero ([#49](https://github.com/IgnacioBarEsp/maca-cotizador/issues/49)).

## Decisión

Variante **A**, por delegación. Se programa en dos cambios: primero #48, luego #49.

- **Presupuesto:** incluye los ramos cuyo precio al 100 % queda por debajo del monto, porque #48 pide «cercanos al monto». CA-COT-05, D-012 y HU-04 se corrigen en el mismo cambio. Nunca sugiere menos que el precio mínimo de la regla.
- **Si ninguno entra:** los 3 más cercanos y «Armar uno desde cero».
- **Ramo especial:** la tarjeta lleva la lista de flores, que se puede editar antes de enviar. Sin ella, la clienta solo vería un nombre y un total. La foto espera a #92.
- **Cargos libres:** quedan fuera.

## Variantes

- **A.** Cada puerta tiene su lista y las dos terminan en «Ajustar la cotización».
- **B.** Hoja con el monto, catálogo filtrado y editor vacío.
- **C.** Una sola mesa con el monto y las flores juntos.

| Por presupuesto | Ninguno entra | Ajustar |
|---|---|---|
| ![Lista de ramos que entran en $900](a-presupuesto.webp) | ![Los tres más cercanos a $500](a-ninguno.webp) | ![Editor que dice cuánto se pasa](a-ajustar.webp) |

| Ramo especial, buscar | Ramo especial | Editor |
|---|---|---|
| ![Buscador de flores](a-especial-buscar.webp) | ![Lista con cantidades y suma](a-especial.webp) | ![Editor al 100 %](a-especial-editor.webp) |

| Presupuesto al 200 % | Especial al 200 % |
|---|---|
| ![Por presupuesto con texto al 200 %](a-texto-200-presupuesto.webp) | ![Ramo especial con texto al 200 %](a-texto-200-especial.webp) |

## Reglas de precio

**Reglas que no se mueven:**
- **Entra** un ramo si el monto alcanza su precio más bajo de la regla. **Se cobra** el monto o el 100 %, lo que sea menor. Así nunca se sugiere menos que la regla.
- Ese «precio más bajo» debe ser el **normal, sin promociones**: el motor hoy compara contra todas, y una promoción encendida bajaría el piso sin que nadie la eligiera.
- La app no elige flores, no propone cantidades ni sustituye nada. Los tamaños cuentan porque MACA los definió.

## Flujo
10 de diciembre de 2026. Datos ficticios. Todos los conteos son **estimados** con la medida de F-01 medida en P-06 (9 toques): cada toque, selección o campo escrito suma 1, incluida la pestaña Cotizar. Terminan en la tarjeta «Lista para enviar» con clienta; desde ahí sigue F-01 sin cambios («Enviar» y «Ya aceptó», +2).

### Casos

- **F-04 usual:** la clienta tiene $900.00. Escribir el monto, elegir el ramo más cercano, «Para» (3) y «Ver tarjeta».
- **F-04 largo:** tiene $500.00 y ningún ramo entra. Elegir el más cercano, escribir una cantidad menor, quitar una flor, «Para» y «Ver tarjeta».
- **F-03 usual:** 12 rosas, 5 lisianthus, 2 eucaliptos y 1 papel, buscando cada uno por su nombre; «Para» y «Ver tarjeta».
- **F-03 largo:** lo usual + cambiar el nombre (2) + «Guardar como ramo nuevo» y «Guardar» (2).

| Tramo | Lugar (regla 9) | Hoy | A | B | C |
|---|---|---:|---:|---:|---:|
| Cotizar, abrir la puerta y escribir el monto | pantalla · dato (B: hoja) | no existe | 3 | 3 | 3 |
| Llegar a los ramos que entran | dato (A) · pantalla (C) | — | **0** | 1 | 1 |
| Elegir el ramo | pantalla | — | 1 | 1 | 1 |
| «Para», escribir, elegir y «Ver tarjeta» | dato | — | 4 | 4 | 4 |
| **F-04 usual** | | 8 y buscar a ojo* | **8** | 9 | 9 |
| **F-04 largo** (+2 de ajuste) | | — | **10** | 11 | 11 |
| Cotizar y abrir la puerta | pantalla | no existe | 2 | 2 | 2 |
| Cuatro flores con su cantidad | dato | — | 8 | **14** | 8 |
| Pasar al precio | pantalla | — | 1 | 0 | 1 |
| «Para», escribir, elegir y «Ver tarjeta» | dato | — | 4 | 4 | 4 |
| **F-03 usual** | | no existe | **15** | 20 | **15** (16 con monto) |
| **F-03 largo** | | — | **19** | 24 | **19** |

\* Hoy se hace con F-01: elegir a ojo en la cuadrícula, abrir y escribir $900.00. Nada dice qué ramos entran hasta abrirlos uno por uno.

- En A y C cada flor cuesta 2: escribir el nombre y la cantidad. En B cuesta 4 porque usa el buscador de hoy: agrega de una en una y se cierra (3 escrituras de cantidad; el papel llega en 1).

### La tira (A)

| Paso | Pantalla | Acción | Lugar | Queda |
|---|---|---|---|---|
| **F-04** 1 | Cotizar | «Por presupuesto» | pantalla | El monto, vacío y con el teclado abierto |
| 2 | Por presupuesto | Escribir $900 | dato | Debajo, los ramos que entran, del más cercano al más lejano |
| 3 | Por presupuesto | Elegir el ramo | pantalla | «Ajustar la cotización» con $900.00, la ganancia y «Presupuesto $900.00» |
| 3b | Por presupuesto | Ninguno entra: elegir uno de los 3 más cercanos | pantalla | El editor **al 100 %**, con «te pasas $280.00», que baja al quitar flores |
| **F-03** 1 | Cotizar | «Ramo especial» | pantalla | La lista de flores e insumos del catálogo |
| 2 | Ramo especial | Buscar y poner la cantidad | dato | Lo elegido sube al entrar o al buscar, nunca bajo el dedo; el pie suma el precio al 100 % |
| 3 | Ramo especial | «Seguir» | pantalla | «Ajustar la cotización» con su costo y los precios de la regla |
| Común | Ajustar la cotización | «Para» y «Ver tarjeta» | dato | «Lista para enviar» (P-06) |

### Lo que viaja, salida y estado final

- Viaja: el monto, hasta la cotización guardada (`budgetCents`); el ramo y su tamaño; las flores y cantidades.
- Salida: ‹ Por presupuesto conserva el monto y la lista; ‹ Ramo especial conserva lo elegido. El borrador se guarda solo desde la primera flor (el modelo pide al menos una línea); antes no hay nada que descartar.
- Vuelta atrás: − y + se revierten entre sí; «Quitar» ofrece «Deshacer» (P-03). Nada mueve dinero ni borra.
- Estado final: un borrador con su tarjeta. Nada de esto cambia el catálogo; «Guardar como ramo nuevo» (F-17) es aparte.

## Comparación

### Cuatro preguntas por variante

**A · La casa: cada puerta con su lista, y las dos terminan en el editor**
1. Huecos y cercanía: los ramos salen debajo del monto que los elige; el precio suma en el pie mientras se ponen flores. Con pocos ramos queda media pantalla vacía, y con el teclado abierto se ven unas 3 filas.
2. Patrones: filas con foto y el − y + de la receta. El pie con cifra y «Seguir» no tiene patrón en 08.
3. Símbolos: el lápiz, editable; el chevron, otro lugar. Correctos.
4. Familia: alta; es la misma lectura de Cotizar y de la receta.
- Regla que rompe: **4**, leve: «Seguir» vive en el pie, separado de la lista por un hueco si hay pocas flores. «Ver tarjeta» ya lo hace hoy.

**B · Lo que ya existe: hoja con el monto, catálogo filtrado y editor vacío**
1. Huecos: cambiar el monto obliga a volver y reabrir la hoja. El editor empieza con $0.00 como protagonista.
2. Patrones: la hoja corta es para 2 a 4 datos y aquí captura uno. La cuadrícula está en su alcance.
3. Símbolos: correctos.
4. Familia: la más cercana al código de hoy, y la foto ayuda a reconocer. Pero se comparan 4 ramos por pantalla, contra más de 5 en A.
- Reglas que rompe: **9** (hoja para un solo dato) y **1** ($0.00 protagonista).

**C · Una sola mesa: monto y flores juntos**
1. Huecos: los ramos que entran quedan detrás de una fila, lejos del monto.
2. Patrones: igual que A, más una fila que lleva a otra lista.
3. Símbolos: correctos.
4. Familia: «A la medida» reemplaza dos nombres que Ignacio ya eligió para la portada.
- Regla que rompe: **1** (dos tareas en una pantalla). Lo mejor: «Quedan $125.20» mientras se arma.

### Rúbrica (1 a 5)

| Criterio | A | B | C |
|---|---:|---:|---:|
| Se ve qué entra en el monto | 5 | 4 | 3 |
| Riesgo de cobrar mal (bajo = 5) | 4 | 4 | 4 |
| Toques (F-04 · F-03) | 5 | 2 | 4 |
| Familia y patrones en alcance | 4 | 3 | 3 |
| Texto al 200 % y mínimos | 4 | 4 | 3 |
| Cabe al 14 y se prueba por separado | 4 | 5 | 2 |
| **Total / 30** | **26** | **22** | **19** |

**Críticas externas:** gemma-4-26b local eligió A. glm-4.7-flash local eligió C, con errores de lectura sobre A. Desempató la rúbrica.

## Lo que falta

### Ronda 2 (pulido)

1. Fila de ramo en una línea: «ganas $540.00 · último $920.00». El monto ya está arriba (pedido de las dos críticas).
2. Traer el saldo de C: si se llega a «Ramo especial» desde «Por presupuesto», el monto viaja y el pie dice «Quedan $125.20» o «Te pasas $93.20».
3. Más peso a «Armar uno desde cero» cuando ninguno entra.
4. Diseñar el monto vacío, el catálogo sin ramos, el tamaño en la fila («Ramo Luna · Grande») y la pantalla con el teclado abierto.
5. El título al 200 %: «presupuesto» se parte en 360 px. La maqueta lo topa en 1.7×; el título de la app no tiene tope.
6. Revisión en Edge de #48 (Orquestador, 11 dic): la cifra grande de la fila es lo que se cobra. Con $900, Sol dice «$900.00» y abajo «normal $1,040.00 · ganas $500.00 · último…». Si se cobra el 100 %, la fila queda como en el punto 1.
7. Revisión en Edge de #48 (Orquestador, 11 dic): al 200 % la ganancia no debe verse más grande que el precio final. Topa en 1.2× (#49).

8. Revisión en Edge de #49 (Orquestador, 11 dic): ninguna fila se mueve mientras se toca «+»; lo elegido sube solo al entrar o al cambiar la búsqueda. Al 200 % el − cantidad + va debajo del nombre y el precio, sin cortar nombres ni unidades. Volver del editor y «Seguir» reabre el mismo borrador. Las filas se alinean con el título y la búsqueda.

Los puntos 2, 3, 7 y 8 y la lista de flores de la tarjeta quedaron en #49 ([E-074](../../../evidence/E-074-special-bouquet-p09.md)).

### Antes de programar

- P-06 ya está en `main`. Corregir el criterio (CA-COT-05, D-012, HU-04) y cambiar `product-experience`, que hoy pide «Muy pronto» en las dos puertas.
- «Hacer otra versión» debe conservar el presupuesto.
- Callar «El precio al 100 % cambió a…» cuando el precio viene del presupuesto: hoy saldría con cada flor que se mueva.
- Pruebas: montos justo en el piso y en el 100 %, promoción encendida, tamaños, receta con un insumo dado de baja, ramo sin precio y borrador sin flores.
- La tarjeta de un ramo especial lleva la lista de flores (ver «Decisión»): hoy sale solo con el nombre y el total.
- Medir los toques con el recorrido automatizado y hacer la revisión adversarial de código y diseño.

## Qué ya soporta el motor

Leído en la rama de P-06, ya fusionada. Conviene comprobarlo otra vez en `main`.

| Pieza | Estado |
|---|---|
| Precio de un ramo **y de cada tamaño** contra todos los precios de la regla | Listo: `modelTotals` ✔ |
| Cobrar un monto escrito y no moverlo al cambiar la receta | Listo: `editDraft` ✔ ($900.00 se queda) |
| Pedir motivo si el monto cae bajo el precio más bajo de la regla | Listo: `reasonRequired` ✔ |
| Precio ligado al 100 %, que baja al quitar flores | Listo ✔ (es lo que necesita «te pasas») |
| Entradas `presupuesto` y `cero`; campo `budgetCents`, congelado al enviar | Listo en el modelo de datos compartido; la app todavía no lee ni guarda `budgetCents` |
| Guardar el resultado como ramo nuevo | Listo: `saveQuoteAsModel` (F-17) |
| Encender cada puerta por separado en Cotizar | Listo: `availableWays` en `HomeScreen` |
| Último precio cobrado | Falta la función; sale de la última cotización aceptada de ese ramo |
| Qué ramos entran en un monto | Falta la función; es pura, sobre lo anterior |
| Abrir un borrador sin ramo | Falta: el modelo exige de 1 a 60 líneas ✔, así que no se guarda hasta la primera flor |
| Cargo libre (mano de obra, extra) | El motor lo calcula y el editor lo muestra; no hay con qué agregarlo, quitarlo ni cambiarlo |
| Imagen de referencia (#92) | Solo el campo `imageKeys`; la cotización no lo lee ni lo guarda |
