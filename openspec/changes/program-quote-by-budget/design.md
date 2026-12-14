# Diseño de program-quote-by-budget

## Decisiones

- **Piso sin promociones.** `normalFloorCents` toma el mínimo de las referencias que no son promoción. Una promoción encendida no baja el piso sin que nadie la elija. `checkFinalPrice` no cambia (confirmado por Orquestador).
- **Cobro.** `budgetCharge = min(monto, 100 %)`. Si el monto queda entre el piso y el 100 %, el borrador abre con el precio fijo en el monto; si alcanza el 100 % o ninguno entra, abre ligado al 100 %, que sigue a la receta.
- **Cada tamaño cuenta aparte**, porque MACA los definió. La fila dice «Ramo Luna · Grande».
- **Orden.** Los que entran, por distancia del 100 % al monto; los 3 más cercanos, por piso ascendente.
- **Último precio.** El de la cotización aceptada más nueva del mismo ramo y tamaño.
- **Aviso del 100 %.** Se calla mientras el precio es el monto y el monto sigue dentro de la regla: entre el precio más bajo normal y el 100 %. Si quitar flores baja el 100 % por debajo del monto, el aviso vuelve, porque entonces se cobraría de más. Si agregar flores sube el precio más bajo normal por encima del monto, también vuelve: el monto ya es un descuento que pide motivo (D-013) y el aviso explica por qué y ofrece «Usar» el 100 % (revisión nube #48, m1).
- **Fila en una línea** (ronda 2): «ganas $540.00 · último $920.00». A la derecha va lo que se cobra. Si se cobra el monto y no el 100 %, la línea abre con «normal $1,040.00» (revisión de Orquestador en Edge).
- **200 %** (revisión de Orquestador): «Presupuesto $300.00 · te pasas $220.00» se parte entre palabras y nunca dentro de un monto. El precio final del editor crece hasta 1.2× como el total de la vista previa; en `main` se cortaba «$520.00» a 68 px en un campo de 190 px.
- **Fila al 200 %** (revisión nube, m2): desde 150 % la foto va arriba y el nombre y la cifra usan todo el ancho, como Cotizar. La cifra no se parte y crece con tope: 1.5× apilada y 1.2× junto a la foto, así cabe hasta «$9,999,999.99» a 320 dp. El fixture `?presupuesto` suma Ramo Jardín a $10,400.00. Elección en la [galería](../../../docs/residencia/ux/11-galeria.md) (P-09).
- **Monto que no se entiende** (revisión nube, m5): «1.250» u ocho cifras dicen «No entiendo ese monto. Escríbelo así: 1250 o 1,250.50.» en rojo en el lugar de la ayuda, con el subrayado en rojo, como el precio del editor.
- **Monto conservado.** El monto vive en `Root` mientras el editor está abierto; ‹ Por presupuesto lo encuentra con su lista.
- **Título al 200 %.** `Title` ya topa en 1.3×; el recorrido busca palabras partidas a 360 y 320 px.

## Preguntas abiertas (revisión nube)

- **Q1.** El último precio cobrado es por ramo **y tamaño** (`budgetKey`); [10-data-model](../../../docs/residencia/10-data-model.md) dice «de ese modelo» y «por modelo». Falta decidir si se actualiza 10-data-model; no se cambió aquí.
- **Q2.** Con el catálogo sin ramos, «Aún no hay ramos» manda a «Catálogo» solo con palabras; Cotizar ofrece «Agregar mis ramos». Tampoco hay estado de error si `api.catalog` es null (mismo patrón que `BouquetPicker`). Queda para una decisión de diseño.

## Fuera de este cambio

- «Armar uno desde cero» y el saldo «Quedan / Te pasas» en Ramo especial: #49.
- Foto de referencia (#92) y cargos libres.

## Evidencia local

- [E-073](../../../docs/residencia/evidence/E-073-quote-by-budget-p09.md).
- [P-09](../../../docs/residencia/ux/propuestas/P-09/README.md).
