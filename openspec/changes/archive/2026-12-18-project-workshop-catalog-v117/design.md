## Context

Las pantallas de inicio y presupuesto y el editor v1.17 trabajan sobre un contrato en memoria. La aplicación ya lee materiales, modelos y reglas del taller con readCatalog. Falta traducirlos sin introducir datos de muestra o confundir una sesión antigua con la que está abierta.

## Goals / Non-Goals

Los materiales y presentaciones del catálogo y los tamaños de cada modelo se leen sin copiar autores, fotos, notas administrativas ni configuraciones de ejemplo. Sin precios de taller cargados se impide cotizar con tarifas de muestra. Un ejemplo sintético recorre lectura del repositorio, presupuesto, elección y cálculo del editor. Otra sesión, catálogo obsoleto, tamaño ambiguo y compra pendiente no permiten abrir la selección. Las acciones de iniciar desde cero o por presupuesto pasan el monto y la sugerencia exactos, sin mezclar ventas de distintos talleres ni retener objetos mutables del catálogo. Queda fuera lo siguiente. Cambiar esquema o repositorio, consultar información privada, decidir precios iniciales, añadir ventas, activar la UI o escribir borradores.

## Decisions

El anfitrión entrega exclusivamente registros del almacén autorizado y una clave de revisión que cambia con el contenido o la sesión. Separar las acciones de inicio de las del presupuesto y comprobar que aún pertenecen al catálogo presentado. Reutilizar readCatalog después de comprobar que se dispone de la configuración real y que el diccionario acepta los registros pertinentes. Conservar solo los campos de dominio necesarios. El historial de precios proviene de ventas del mismo taller expresamente entregadas por el anfitrión. No inferir ventas de un borrador ni incluir imágenes.

## Risks / Trade-offs

Arrastrar datos privados a la interfaz, aplicar tarifas de muestra, mostrar un modelo de otro taller o invalidar la receta elegida al recargar el catálogo. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar el adaptador y las pruebas mediante PR. La ruta existente y su almacenamiento permanecen sin cambios. Repetir lectura de catálogo y prueba de selección.
