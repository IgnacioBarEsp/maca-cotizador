# Línea base: avisos, secciones y estados (#204)

Corte de partida: `e22c405` (`main`, tras fusionar #201 en el PR #203). La DoR de #204 dio 13/13 PASS.

## Estado previo en el código

1. **Kit (`product/app/src/ui/kit.tsx`):**
   - `Notice` info es un recuadro azul claro con texto de tinta, ok es salvia claro con texto `#4F5E45` y error es rosa claro con texto rojo. Los tres tienen esquinas de 12 px y texto de 14 px. Warn ya es una línea dorada sin fondo (#201).
   - `Card` es papel con borde, esquinas de 14 px y sombra.
   - `Tag` es una píldora de esquinas de 6 px con fondo de color.
   - `ListItem` muestra su `badge` como `Tag`.
2. **Ficha del insumo (`InsumoScreen.tsx`):** salir con cambios muestra una barra de texto bajo «‹ Catálogo». «Borrar» pregunta en el lugar con `TextAction` (#120).
3. **Conversión a pedido (`OrderWizard.tsx`):** salir sin guardar muestra una barra con filas (B de #201).
4. **Tarjetas:**
   - en Tu cuenta y este teléfono, «Cambios que no se pudieron guardar» y «Cambios al mismo tiempo»;
   - en Pedidos, «Pagos por revisar», con el dibujo dorado;
   - en Abrir MACA, la confirmación de «Olvidé mi clave»;
   - en el detalle del pedido, la receta (`kit.recipeCard`).
5. **Píldoras:**
   - en el detalle del pedido, «Práctica» (`PendingOrder`);
   - en el selector «Desde un ramo», «Revisa la receta» y «No se ofrece» (`RamoCard.tsx`, tarjeta de papel).

   `QuoteList` con `ListItem` y `OrderStatus` usan `Tag`, pero ninguna pantalla los monta.
6. **Contrato (`designContract.test.ts`):** prohíbe `Card` y `Tag` en algunas pantallas, pero no en el kit, en Tu cuenta, en Pedidos ni en el selector. Además exige `kit.recipeCard` en la receta del pedido.

## Inventario

El inventario con archivo, línea y pantalla está en la ronda 1 de #204: 46 `Notice` info, ok o error, 5 `Card` y 5 `Tag` en `product/app/src/ui/` y `product/app/src/shell/`.
