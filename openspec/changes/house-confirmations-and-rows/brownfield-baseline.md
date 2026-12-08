# Línea base: confirmaciones y filas de la casa (#201)

Corte de partida: `33fd2be` (`main`, tras fusionar #190 en el PR #202). Pre-propose con 13/13 PASS en #201.

## Estado previo en el código

1. **Kit (`product/app/src/ui/kit.tsx`):** `Button` secondary es papel `#FFFDF9` con borde `#BEC7CC`. `Button` danger es papel con borde `#D7A9A7` y texto rojo. `Notice` warn es un recuadro `#FBF2D3` con esquinas de 12 px y texto de 14 px en dorado oscuro. `PhotoPicker` ya tiene la ventana de la casa: velo al 22 %, papel de 264 px y filas de 48 px en serif, anclada con `measureInWindow`.
2. **Ficha del ramo (`RamoScreen.tsx`):** al salir con cambios, una barra bajo «‹ Catálogo» muestra un `Notice` warn, «Seguir editando» y la caja roja «Salir sin guardar». En «Otras opciones», «Borrar este ramo» es una caja roja, y su confirmación muestra tres cajas: «Sí, borrar», «Dejar de ofrecerlo» y «No». «Quitar», en la línea de receta abierta, también es una caja roja.
3. **Ficha del insumo (`InsumoScreen.tsx`):** ya usa `TextAction`, la acción de texto de 48 px de #120, definida dentro de la pantalla. Sus dos avisos de foto son `Notice` warn.
4. **Fuera de Catálogo:** hay `Button` secondary en Ajustes, Tu cuenta y este teléfono, Cargar desde Excel, Precios y descuentos y los pagos por revisar. Hay `Button` danger en la cancelación del pedido, la captura por revisar en Pedidos, la salida de la conversión a pedido y «Olvidé mi clave». Los cuatro secondary de la vista previa usan `outlinePrimary` (transparente con borde de tinta) y no son cajas blancas.
5. **Contrato (`designContract.test.ts`):** prohíbe cajas en la ficha del insumo y en la ventana de la foto, pero no en las demás pantallas ni en `Notice`.

## Inventario

El inventario completo, con archivo, línea y pantalla, está en la ronda 1 de #201: 18 secondary, 8 danger y 20 `Notice` warn en `product/app/src/ui/` y `product/app/src/shell/`.
