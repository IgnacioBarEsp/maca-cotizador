## Why

La auditoría de F-10 en [10 Flujos](../../../../docs/residencia/ux/10-flujos.md) encontró que una ficha a medias se queda como duplicada. [#250](https://github.com/IgnacioBarEsp/maca-cotizador/issues/250) lleva P-05 al plan de rediseño [#127](https://github.com/IgnacioBarEsp/maca-cotizador/issues/127). Se eligió por delegación la variante B con los ajustes de la ronda 2.

## What Changes

- El buscador de Clientes dice «Nombre o teléfono» y, si nadie tiene ese nombre o ese teléfono completo, ofrece «+ «Alma Ficticia»» bajo los resultados.
- Esa fila y el «+» del título abren la hoja corta «Clienta nueva», con lo buscado en su campo. Nada se guarda hasta «Guardar clienta»; «Cancelar», Escape y Atrás no escriben.
- Un teléfono repetido nombra a su dueña con un solo dato y deja un único botón, «Usar esa ficha». Un nombre igual avisa y deja guardar.
- Lo escrito sin guardar se conserva para esa misma búsqueda mientras la florista siga en Clientes.
- Un teléfono vale solo si está completo: 10 dígitos de México, o el «+» y la clave de otro país. Aplica al buscar, al guardar, en la ficha y al escribir o llamar.
- Ninguna hoja, menú o confirmación queda sobre el bloqueo. Todas pasan por `sheet.tsx`; lo escrito espera en memoria.
- Nombre, teléfono y nota miden al menos 48 px al escribir, sin mover el texto. La nota va en sans.
- La lista, la ficha y la hoja crecen con el tamaño de letra del navegador; al 200 % el dato baja bajo el nombre.

## Capabilities

### Modified Capabilities

- `product-quoting` actualiza cómo se busca y se crea una clienta, el teléfono repetido, el nombre igual y el tamaño de los campos.
- `product-experience` corrige el nombre del alta en Clientes: «Agregar clienta».

## Impact

Interfaz, lógica cliente de presentación y documentación. `ClientsScreen.tsx`, `ClientRelationships.tsx`, `NewClientSheet.tsx`, `sheet.tsx`, `keyboardInset.ts`, `newClient.ts`, `phone.ts`, el subrayado y el buscador sin caja de `kit.tsx`, `textScale.ts`, el registro de flujos, sus pruebas y dos recorridos en Edge. Las hojas de `OrderDetail.tsx` y las ventanas de `kit.tsx` usan la misma ventana compartida. `saveClient` rechaza un teléfono nuevo incompleto. No cambian el esquema, la sincronización ni el Worker. Cubre de [#134](https://github.com/IgnacioBarEsp/maca-cotizador/issues/134) la prevención de duplicadas nuevas; unir o quitar las que ya existen (134-C) y los datos de 134-B quedan fuera. El riesgo principal es que dos teléfonos creen a la misma persona sin conexión; se describe en el diseño. Revertir el commit devuelve la ficha en blanco.
