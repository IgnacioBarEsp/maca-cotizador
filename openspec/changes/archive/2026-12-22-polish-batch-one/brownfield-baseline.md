# Línea base

- `QuoteFlow.tsx`: `PriceChoices` muestra `referenceName` («al 69 %») y la cifra; el pie dice «Ver tarjeta»; `EditorRow` de «Para» muestra «Sin asignar» sin ícono.
- `OrdersScreen.tsx`: «Venta en tienda» vive en el `footer` de `Screen`; `AgendaResults` vacío dice «Hoy no hay entregas.»; la fila muestra el saldo sin palabra.
- `BudgetScreen.tsx`: el campo vacío muestra `placeholder="0"`.
- `Root.tsx`: el contenido ocupa todo el ancho.
- Deriva registrada: `openspec/specs/product-quoting/spec.md` nombra «Ver tarjeta» en dos escenarios (Prices changed before sending again; Choosing a client before preview). Este change agrega el requisito con el nombre nuevo; al archivar, esos dos escenarios dicen «Ver la cotización para enviar».
- Medida: capturas `docs/residencia/ux/propuestas/pulido/lote-1/antes-*.png` a 360 y 1280.
