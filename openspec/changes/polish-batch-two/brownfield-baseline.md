# Línea base

- `OrderDetail.tsx`: `DELIVERY_STEPS = ['Armar', 'Listo', 'Entregar']`; `confirmado`, `pendiente_anticipo` y `en_produccion` caen en el paso 0, así que «Armar» sale lleno en un pedido «Confirmado».
- `OrdersScreen.tsx` (`AgendaResults`): el detalle dice «Falta cobrar» y la derecha el saldo sin palabra, «Liquidado» o «Pagado de más»; sin etapa. La fila «Apartar un pedido» va después de la agenda con `marginTop: space.xl`.
- `QuoteLists.tsx`: las filas de «Aceptadas» abiertas desde Pedidos no llevan chevron.
- `kit.tsx` (`BottomNav`): nombres con tope 1.2× (13.2 px). Medido en Edge sobre origin/main con el texto al 200 %: a 360 px «Catálogo» ocupa 222–282 dentro de 216–288, sin encimarse; tampoco a 320 px.
- Medido al 200 % en main: «Apartar un pedido» empieza en y = 700 de 800 con cuatro pedidos; su conteo queda bajo el pliegue.
- Deriva registrada: el change sin archivar `polish-batch-one` pide «Falta cobrar» en la fila (escenario «An order with a balance»). Este change lo reemplaza con un delta MODIFIED del mismo requisito; por eso `polish-batch-one` se archiva antes que este.
- «Liquidado» (detalle y comprobante) y «Pagado» (lista) decían lo mismo; con la regla 0 queda una palabra, «Pagado», la de la clienta. «Pagado de más» no va en dorado: es dinero por devolver, no algo hecho (regla 5).
- Capturas: `docs/residencia/ux/propuestas/pulido/lote-2/antes-*.png`.
