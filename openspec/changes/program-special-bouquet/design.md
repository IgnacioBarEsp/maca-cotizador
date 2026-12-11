# Diseño de program-special-bouquet

## Decisiones

- **Lista.** Materiales activos, los elegidos primero en el orden en que se pusieron; el buscador filtra por nombre. Cada fila: nombre, «$X el tallo» y − y +. Con − en la cantidad mínima la flor sale de la elección (`Stepper allowZero`).
- **Precio.** `scratchFullCents` usa los mismos números que el editor (`storedNumbers`); el pie muestra el 100 %. «Seguir» se apaga sin flores ni insumos.
- **Saldo.** Con monto: «Quedan $X», «Justo en $X» o «Te pasas $X». El monto viaja a `budgetCents`; el editor muestra «Presupuesto $X · te pasas $Y» como en #48.
- **Cotización.** `entry: 'cero'`, `modelId` nulo, título «Ramo especial», ligada al 100 %. No fija el precio en el monto: la florista lo ajusta en el editor.
- **Tarjeta.** `scratchCardList` pone una línea por flor, surtido o follaje («Rosa ficticia, 1 tallo»); los insumos no salen. Sin flores, salen todas las líneas. Sin costos ni montos. Tope de 500 caracteres con «y N más». La florista la cambia con «Cambiar la lista de flores»; si cambia la receta después, la lista vuelve a armarse.
- **Vuelta.** ‹ Ramo especial conserva las flores elegidas; ‹ Por presupuesto conserva el monto.
- **Ganancia al 200 %** (Orquestador): topa en 1.2× como el precio final.

## Fuera de este cambio

- Foto de referencia (#92) y cargos libres.
- Volver del editor y pulsar «Seguir» otra vez abre un borrador nuevo, igual que en #48.

## Evidencia local

- [E-074](../../../docs/residencia/evidence/E-074-special-bouquet-p09.md).
- [P-09](../../../docs/residencia/ux/propuestas/P-09/README.md).
