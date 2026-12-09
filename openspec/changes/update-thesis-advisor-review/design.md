# Design

## D1. Un solo corte: 8 de diciembre de 2026

El capítulo V y el VI adoptan el mismo corte. Lo integrado en `main` hasta esa fecha se describe como verificado o parcial según su evidencia; lo que no tiene evidencia queda pendiente.

## D2. El capítulo VI reporta solo lo medido

Las cifras del capítulo VI salen de las suites ejecutadas el 8 de diciembre sobre `main` (`e22c405`), de E-020, de E-034 a E-036 y de D-050. El tiempo, la usabilidad, el piloto y el impacto llevan `[PENDIENTE: medición con MACA]`. Los dos tiempos de la línea base se presentan como parciales y sin mediana.

## D3. La portada no entra a Git

Los datos de la portada (número de control y nombres de los asesores) se pasan al exportador con `--cover` desde `docs/residencia/private/tesis/portada.json`, ignorado por Git. El texto versionado sigue nombrando a las personas de MACA por su rol.

## D4. Nombre de la carrera

Se usa el de la carta de presentación del ITESZ y del reporte preliminar: «Ingeniería en Tecnologías de la Información y las Comunicaciones».

## Riesgos

- Convertir evidencia técnica en impacto: cada apartado distingue verificado, parcial y pendiente.
- Datos privados: revisión adversarial con prohibición de abrir imágenes y carpetas privadas.
