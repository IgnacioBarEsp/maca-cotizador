# Backlog y horas oficiales

## Regla de conteo

El plan oficial conserva **500 horas estimadas**. La suma pertenece solo a las tareas hoja; las épicas son agrupadores y deben tener **0 horas**. Así se evita contar una vez la épica y otra vez sus tareas hijas.

Las horas reales son un registro separado de trabajo efectivamente invertido. Pueden resultar mayores o menores a 500 y se documentan en evidencia; no alteran retrospectivamente la estimación oficial del reporte.

## Distribución oficial única

| Fase / épica actual | Horas en tareas hoja | Objetivo resumido |
|---|---:|---|
| 0. Trámite | 33 | Revisiones, evidencias administrativas y tiempo formal de residencia. |
| 1. Investigación | 48 | Contexto de MACA, observación, reglas y validación de necesidades. |
| 2. Diseño | 53 | Flujos, experiencia, datos y criterios antes de construir. |
| 3. Catálogos y recetas | 80 | Materiales, modelos, recetas y normalización de insumos. |
| 4. Cotizador | 100 | Reglas, tres formas de cotizar, ajustes, historial y casos. |
| 5. Nota al cliente | 30 | Información compartible sin costos internos. |
| 6. Pedidos | 50 | Conversión, estados, entrega, pagos informativos y seguimiento. |
| 7. Calidad y despliegue | 58 | Pruebas, usabilidad, seguridad, respaldo y liberación. |
| 8. Documentación y entrega | 48 | Manuales, capacitación, reporte y actas. |
| **Total** | **500** | **Estimación oficial de residencia.** |

## Organización del tablero

- El tablero operativo es [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- Las épicas históricas #8, #17, #31, #38, #44, #52, #55, #61 y #67 agrupan el plan anterior; tras la conciliación conservarán 0 horas.
- Las tareas hoja asociadas conservan los 500 horas de la tabla. Las tareas ya terminadas se muestran como `Completado`; el material cerrado que ya no debe aparecer se archiva.
- El cambio de preparación #79 tiene 0 horas oficiales y registra trabajo de gobierno, fuente de verdad y evidencia. No infla el plan de producto.
- La página pública condicionada no tiene horas reservadas. Los reportes de materiales y de temporada sí son parte de las promesas internas y se planificarán dentro de las fases correspondientes, sin crear una segunda bolsa de horas.

## Estado que debe mantenerse después de cada cambio

1. Un issue representa un resultado observable, no una nota duplicada ni un recordatorio informal.
2. El issue se enlaza al cambio OpenSpec, evidencia, pruebas y PR que lo cierran.
3. El Project muestra solo `Pendiente`, `Bloqueado`, `En progreso`, `Completado` o `Archivado` para el trabajo activo.
4. Si una tarea se divide, se redistribuyen sus horas entre tareas hoja; nunca se vuelve a sumar la épica.
5. Al cerrar una tarea, se agrega una evidencia breve y la hora real; el documento final toma esa información, no inventa una narrativa posterior.

## Próxima ola de trabajo

1. Cerrar el cambio #85: evidencia física del spike, revisión documental y archivo SDD, sin inflar las 500 horas oficiales.
2. Iniciar discovery de reglas de cotización con los insumos existentes y MACA.
3. Tomar la decisión técnica universal mediante un ADR con criterios de conexión, datos, privacidad, costo, mantenimiento y evidencia física disponible.
4. Convertir esa decisión en la primera especificación de producto antes de construir módulos.
