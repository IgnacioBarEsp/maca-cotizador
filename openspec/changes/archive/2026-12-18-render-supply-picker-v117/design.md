## Context

El editor P-93 ofrece Añadir flores e insumos. La búsqueda y el alta en memoria se han separado en #500. Falta la ventana del HTML v1.17 y observar la selección y el cierre en la receta real del editor.

## Goals / Non-Goals

La ventana respeta la referencia en ambos temas, a 320 y 360, en tableta y en escritorio. Sus acciones se alcanzan con teclado y ampliación. La búsqueda usa el catálogo vigente. Al elegir, se añade una unidad en la receta activa y se recalculan sus importes. Una segunda selección incrementa la misma línea. El cierre conserva la receta. Una búsqueda sin resultados ofrece alta y no crea registros por sí misma. Cambiar de sesión no permite reutilizar una selección anterior. Queda fuera lo siguiente. Persistir insumos nuevos, alterar costos, seleccionar la comparación de paquetes, abrir el laboratorio en producción o cambiar la referencia.

## Decisions

Ignacio eligió el HTML v1.17. Mantener la estructura de picker y stockList. La receta y su costo están al fondo. Al abrir la ventana se busca por nombre, se elige un resultado o se solicita el alta. El diálogo debe devolver el foco al editor al cerrar e impedir selecciones de una opción anterior. Se verifica con un catálogo local sintético, incluso sin conexión, y con el mismo adaptador de selección que usará el anfitrión autorizado.

## Risks / Trade-offs

Añadir a la opción equivocada, repetir una pulsación, mostrar precios obsoletos, ocultar la última fila o salir del diálogo con el foco. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar la ventana y su ensayo por PR. Repetir los recorridos del editor de laboratorio. El almacén no se modifica.
