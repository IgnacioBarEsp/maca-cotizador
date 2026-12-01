## Context

Se documenta el desarrollo en el contexto de la residencia y su reporte final. El residente mantiene el texto y el índice. Los cambios de producto y su evidencia se conservan bajo sus propietarios existentes. El estado de cada afirmación se acota a su fuente, versión y entorno.

## Goals / Non-Goals

El capítulo cubre las cinco secciones de desarrollo, deja documentada la mejora continua del arnés e incorpora derivados sanitizados verificables. El capítulo VI concentra las mediciones de resultados. La programación de los diseños y la exportación final tienen su propio alcance.

## Decisions

- El índice de la tesis fija el nombre de V y VI. La numeración histórica de #143 se conserva como deriva en la línea base.
- Se cotejan los bloques integrados contra decisiones, especificaciones y E-009 y E-011 a E-019. Para E-020 se fija el commit de la rama de #121. Las etiquetas Verificado, Parcial y Pendiente se aplican según evidencia, entorno y alcance.
- Se documenta E1 como implementación parcial, y G1, la ficha y la lista A de 134-A como diseño aprobado y pendiente de programación. La comparación del arnés aclara que las rondas corresponden a tareas distintas.
- Se incorporan los tres derivados revisados. Las figuras 5.1 a 5.4 y 5.8 llevan una indicación visible de maquetación pendiente.
- El formato Markdown y las figuras PNG aprovechan la estructura existente. Las capturas íntegras y la exportación directa a PDF quedan fuera del flujo de redacción de este capítulo. No hay dependencias, licencias, servicios ni formatos nuevos por mantener.

## Risks / Trade-offs

- Evidencia de QA atribuida a producción. Cada pasaje indica alcance y entorno y conserva los pendientes explícitos.
- Exposición de información comercial o personal. Se inspeccionan los derivados y se revisa el texto antes de versionarlo.
- Deriva de fuentes. Se conservan el corte documental y las referencias a versiones o secciones verificables.

## Migration Plan

La publicación consiste en integrar el cambio documental tras la revisión independiente. Para revertirlo se revierten sus commits y se comprueban enlaces, OpenSpec y estado de residencia.
