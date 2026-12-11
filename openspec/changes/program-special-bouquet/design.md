# Diseño de program-special-bouquet

## Decisiones

- **Lista.** Materiales activos; el buscador filtra por nombre. Lo elegido sube, en el orden en que se puso, solo al entrar o al cambiar la búsqueda: mientras se toca, ninguna fila cambia de lugar (`listOrder`; revisión de Orquestador en Edge, «otra flor quedaba bajo el dedo»). Las filas van sin sangría (`RecipeRow plain`), alineadas con el título y la búsqueda. Cada fila: nombre, «$X el tallo» y − y +. Con − en la cantidad mínima la flor sale de la elección (`Stepper allowZero`).
- **Precio.** `scratchFullCents` usa los mismos números que el editor (`storedNumbers`); el pie muestra el 100 %. «Seguir» se apaga sin flores ni insumos.
- **Saldo.** Con monto: «Quedan $X», «Justo en $X» o «Te pasas $X». El monto viaja a `budgetCents`; el editor muestra «Presupuesto $X · te pasas $Y» como en #48.
- **Cotización.** `entry: 'cero'`, `modelId` nulo, título «Ramo especial», ligada al 100 %. No fija el precio en el monto: la florista lo ajusta en el editor.
- **Tarjeta.** `scratchCardList` pone una línea por flor, surtido o follaje («Rosa ficticia, 1 tallo»); los insumos no salen. Sin flores, salen todas las líneas. Sin costos ni montos. Tope de 500 caracteres con «y N más». La florista la cambia con «Cambiar la lista de flores»; si cambia la receta después, la lista vuelve a armarse.
- **Vuelta.** ‹ Ramo especial muestra lo que tiene el borrador; ‹ Por presupuesto conserva el monto.
- **Mismo borrador** (revisión de Orquestador). El editor devuelve el borrador que dejó guardado. «Seguir» sin cambios lo reabre con su precio y su clienta; con otras flores, `reopenScratchQuote` cambia su receta (cada flor que se queda conserva su línea con la cantidad nueva) y el precio sigue la regla del editor: uno escrito se queda, uno ligado a la regla la sigue. En «Por presupuesto», el mismo ramo, tamaño y monto reabre su borrador; otro ramo u otro monto abre uno nuevo. Descartar lo olvida.
- **200 %** (revisión de Orquestador). Desde 150 % de texto, `RecipeRow` pone − cantidad + debajo del nombre y el precio, y no corta nombres ni detalles; `Stepper` saca la unidad de su lugar fijo bajo el número. Vale también para la receta del editor y de Ramo. Solo el monto va junto en el detalle («$18.00 el tallo» se parte entre palabras).
- **Ganancia al 200 %** (Orquestador): topa en 1.2× como el precio final.

## Fuera de este cambio

- Foto de referencia (#92) y cargos libres.

## Evidencia local

- [E-074](../../../docs/residencia/evidence/E-074-special-bouquet-p09.md).
- [P-09](../../../docs/residencia/ux/propuestas/P-09/README.md).
