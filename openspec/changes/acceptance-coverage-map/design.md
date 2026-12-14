## Context

Los encabezados de requisito y escenario de las specs activas forman el inventario. Los títulos repetidos entre requisitos se distinguen por su requisito y los escenarios se mantienen en el orden de la spec. El mapa pertenece a la documentación de residencia. El CI verifica que las filas coincidan y que cada referencia apunte a un archivo con el texto citado.

## Goals / Non-Goals

Registrar evidencia identificable y contar escenarios con referencia. Las suites y los expedientes conservan su responsabilidad de ejecutar o registrar las pruebas. La presencia de una referencia no equivale a un resultado de ejecución en el corte actual.

## Decisions

- Se mantiene Markdown editable en un archivo navegable. Un generador automático que asignara pruebas por similitud de títulos tendría menor costo inicial y podría atribuir cobertura incorrecta. El validador comprueba estructura y existencia. La pertinencia exige leer las aserciones y el resultado.
- La guía por módulo conserva sus identificadores históricos. Su resumen y el total de OpenSpec se validan de forma independiente.
- El CI ejecuta el comprobador con Node sin paquetes adicionales, ante cambios a las specs, las pruebas de producto y los expedientes citados.

## Risks / Trade-offs

Un título válido puede seguir existiendo cuando cambian las aserciones, los pasos o el resultado. Al cambiar un escenario o una prueba, la revisión debe comprobar pertinencia además de ejecutar el script. Los expedientes históricos solo respaldan el recorrido y el entorno que documentan.

## Migration Plan

Aplicar los dos WIP sobre `main`, conservar el registro generado del constructor y reemplazar el enlace a E-042, ya asignado. Revertir los archivos de esta entrega y retirar su paso de CI para restaurar la línea base. No hay datos persistidos afectados.
