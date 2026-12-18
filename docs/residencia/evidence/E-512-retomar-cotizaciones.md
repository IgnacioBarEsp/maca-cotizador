# Mis cotizaciones · #512

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/512) · [Recorrido](E-506-recorrido-cotizar.md) · [Guardado](E-510-guardar-recorrido.md) · [F-01 y F-02](../ux/10-flujos.md) · [P-97](../ux/11-galeria.md).

## Elección previa

Ignacio eligió exclusivamente el recorrido de Mis cotizaciones del HTML v1.17. Un cambio de rótulo en el editor no permite localizar y retomar otro borrador. Al confirmar Guardar y salir, la lista se convierte en la raíz de navegación. Desde Inicio sí ofrece Volver. Se conserva el marco del taller.

Se midieron en Edge 28 vistas de la referencia en un perfil aislado sin red. Con y sin filas, día y noche a 320, 360, 390, 850, 851, 1024 y 1160 px de ancho. Solo se usaron recetas sintéticas. Las capturas y las medidas se conservan fuera del repositorio.

| Revisión visual | Elección y medida antes de programar |
|---|---|
| Elegido por Ignacio | P-97. Mis cotizaciones del HTML v1.17 y acceso desde el recorrido de Cotizar. |
| Huecos | A 360 × 800, margen lateral de 20 px. El título y Cotizar ocupan dos líneas. Las seis categorías forman dos filas. A 1024 px, columna de 760 px centrada y una sola línea para las acciones de cabecera. |
| Alcance | Una pulsación en Guardar y salir guarda la propuesta completa y abre la lista. Otra en la fila reabre la receta. Desde Inicio, una pulsación en Mis cotizaciones y otra en la fila. El filtro y la búsqueda se aplican en la vista. No se borra ni se cobra aquí. |
| Símbolo | Cotizar lleva el signo más. La lupa precede a «Folio, encargo o cliente». Retomar borrador tiene flecha y aparece una sola vez. Las demás filas llevan su estado. La fila completa se puede activar. |
| Familia | Título y precios con la misma familia que Cotizar. Búsqueda y categorías de 48 px. El subrayado de la selección y el estado textual mantienen la distinción sin depender solo del color. Se respetan ambos temas y la ampliación. |

El HTML de ensayo simula el guardado. La aplicación solo confirma la persistencia local del taller. Mantener el trabajo ante errores y no presentar una subida a servidor sin confirmación.

## Recorridos comprobados

- Sin red, Guardar y salir abre la lista tras escribir y muestra un único Retomar borrador.
- Desde Inicio se puede volver, recorrer la lista con teclado, buscar, filtrar y cotizar desde el vacío.
- Al reabrir dos opciones se recuperan la selección, las recetas, los importes, los nombres, el encargo y el canal. El siguiente guardado actualiza la misma fila.
- Un fallo de escritura mantiene la edición y muestra Sin guardar. El adaptador también rechaza una base obsoleta.
- El bloqueo, el cambio de sesión o de almacén y el cambio de filtro descartan la apertura pendiente.

La prueba de 500 filas sintéticas comprueba el agrupamiento y el filtrado sin duplicar la fila destacada. La prueba de interfaz guarda y recupera dos borradores diferentes. Son alcances distintos. También se contrastaron tildes y fechas con punto, guion, barra y año abreviado. Una actualización de catálogo incompatible impide abrir con precios desfasados.

## Revisión independiente

Se corrigieron dos hallazgos mayores de código. El primer paso perdía el encargo y el canal iniciales. El segundo conservaba una edición al cambiar el almacén o el autor sin cambiar de sesión. Se preserva la edición cuando solo cambia el contenedor del mismo almacén. Ahora se distingue un fallo al abrir de un fallo al guardar, se cancela la apertura lenta al filtrar y se separa el aviso del control Deshacer.

En diseño, el título y la pista de búsqueda quedaban limitados a 320 px con texto al doble. Corregido el hallazgo mayor mediante división del título y pista en varias líneas, conservando la frase y el nombre accesible. Se ajustaron la sombra del arco y los espacios entre filas. La segunda revisión de las capturas en día y noche cerró los hallazgos. Las [diferencias](../descartadas.md) pendientes incluyen los borradores incompletos y las filas que aún requieren clientes, fotos o folios.

## Controles y reversión

Preparación 13/13. Tipos correctos. Pasaron 42 pruebas dirigidas, 2140 de la aplicación, 63 scripts, 540 de dominio y 62 del constructor. La regla de ventanas detectó una importación en línea de ViewStyle. Se cambió a importación nombrada y se repitió la suite completa sin modificar la regla. OpenSpec estricto 44/44 y dos comprobaciones estables de Project OS. Doctor 14 PASS, 2 WARN por el árbol de trabajo y la deuda de GitHub, 13 SKIP.

Edge pasó el recorrido de lista con 37 capturas, vacío y contenido, nueve combinaciones de tamaño y escala por tema y una comparativa de dos filas. También pasó la regresión del editor con 72 capturas. El laboratorio comprobó que no hubiera peticiones externas ni errores de consola. Las exportaciones de laboratorio web y Android no contienen los identificadores de prueba buscados. Los avisos de caché vacía y colores corresponden a la compilación de Metro y su consola. Git normaliza finales de línea.

Sin activar la ruta ni migrar datos. Para revertir, retirar la composición de lista y su proyección mediante PR, conservar el escritor y repetir las pruebas del editor, guardado y reapertura. Prueba física aplazada por Ignacio.
