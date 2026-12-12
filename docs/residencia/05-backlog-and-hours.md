# Backlog y horas oficiales

## Regla de conteo

El plan oficial conserva **500 horas estimadas**. La suma pertenece solo a las tareas hoja. Las épicas son agrupadores y tienen **0 horas**, para no contar una vez la épica y otra vez sus tareas hijas.

Las horas reales son un registro separado del trabajo efectivamente invertido: se llevan en una bitácora privada y a la evidencia solo van sus totales (D-025). Pueden resultar mayores o menores a 500 y no alteran retrospectivamente la estimación oficial del reporte.

## Distribución oficial única

Distribución vigente desde el 29 de septiembre de 2026, tras la redistribución aprobada en el change #90:

| Fase / épica actual | Horas en tareas hoja | Objetivo resumido |
|---|---:|---|
| 0. Trámite | 32 | Revisiones, evidencias administrativas y tiempo formal de residencia. |
| 1. Investigación | 36 | Contexto de MACA, observación, reglas y validación de necesidades. |
| 2. Diseño | 47 | Flujos, experiencia, datos y criterios antes de construir. |
| 3. Catálogos y recetas | 77 | Materiales, adicionales, modelos, recetas y normalización de insumos. |
| 4. Cotizador | 102 | Referencias y precio final, tres formas de cotizar, ficha de cliente, imagen de referencia, historial y casos. |
| 5. Nota al cliente | 30 | Cotización y comprobante con folio, compartibles sin costos internos. |
| 6. Pedidos | 64 | Conversión, canal externo, estados, entrega, reglas con aviso, pagos informativos, agenda y avisos. |
| 7. Calidad y despliegue | 64 | Pruebas, usabilidad, seguridad, retención de datos, respaldo y liberación. |
| 8. Documentación y entrega | 48 | Manuales, capacitación, reporte y actas. |
| **Total** | **500** | **Estimación oficial de residencia.** |

### Redistribución del 29 de septiembre de 2026 (46 horas)

**Se agregaron** siete tareas hoja con 46 horas oficiales en total:

| Issue | Tarea | Fase | Horas |
|---|---|---|---:|
| #91 | Ficha mínima de cliente, historial y fusión por teléfono | 4 | 10 |
| #92 | Imagen de referencia en cotización y pedido | 4 | 4 |
| #93 | Folio de pedido y comprobante compartible | 5 | 8 |
| #94 | Pedidos de canal externo | 6 | 4 |
| #95 | Reglas operativas configurables y avisos | 6 | 6 |
| #96 | Avisos locales y resumen diario de la agenda | 6 | 8 |
| #97 | Retención, anonimización y borrado de datos personales | 7 | 6 |

**Se tomaron** de estas tareas:
- #9: −1 (obsoleta, cerrada como *not planned*);
- #29: −4 y #30: −8 (el material ya documenta el proceso);
- #34: −4 y #36: −2;
- #41: −3, #45: −4 y #46: −8 (las referencias y el precio humano simplifican el motor);
- #53: −3 y #54: −5;
- #57: −2 y #60: −2.

El detalle y los motivos están en `backlog-restructure.md`, dentro del change `reconcile-maca-process-evidence` de OpenSpec, y en [E-007](evidence/E-007-maca-process-reconciliation.md). Es una redistribución de la estimación oficial, no un compromiso de esfuerzo real.

## Organización del tablero

- El tablero operativo es [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- Las épicas #8, #17, #31, #38, #44, #52, #55, #61 y #67 tienen 0 horas y listan sus hijos vigentes en su sección Enriquecida.
- Las tareas ya terminadas se muestran como `Completado`; el material cerrado que ya no debe aparecer se archiva. Ningún issue se borra (D-025).
- Los cambios de gobierno (#79, #83, #85, #90, #100 y #103) y el ADR #88 tienen 0 horas oficiales. No inflan el plan de producto. #104, que rastrea la activación global de los perfiles, tampoco tiene horas.
- Las posibilidades condicionadas (#74, #75 y #98) no tienen horas reservadas. Los reportes de materiales y de temporada sí son promesas internas y viven dentro de sus fases.
- Las fechas objetivo siguen el orden de dependencias: change #90, ADR #88, diseño y después los módulos. D-024 mantiene todas las promesas y acepta el riesgo de calendario.

## Estado que debe mantenerse después de cada cambio

1. Un issue representa un resultado observable, no una nota duplicada ni un recordatorio informal.
2. El issue se enlaza al cambio OpenSpec, la evidencia, las pruebas y el PR que lo cierran.
3. El Project muestra solo `Pendiente`, `Bloqueado`, `En progreso`, `Completado` o `Archivado` para el trabajo activo.
4. Si una tarea se divide o aparece alcance nuevo aprobado, se redistribuyen horas entre tareas hoja; nunca se vuelve a sumar la épica.
5. Al cerrar una tarea se agrega una evidencia breve con el total de horas reales. El documento final toma esa información; no inventa una narrativa posterior.

## Próxima ola de trabajo

1. **Change #90 integrado** el 30 de septiembre de 2026 (PR #99). Se cerraron #22, #29 y #30. Después se sanitizó el README histórico (#100, D-031).
2. **Preguntas mínimas a MACA (D-027):** no se envía el Google Form ni se pide acceso al Sheet. #25, #26 y #27 quedan resueltos con evidencia o por diseño, y #24 y #46 dejan de estar bloqueados. Los cinco casos de validación salen del video, del libro exportado y de las fichas, y la pestaña copia queda como caso de diagnóstico (D-030).
3. **ADR #88 (change 2), aprobado el 3 de octubre de 2026:**
   - spikes de backend, web y Android hechos ([E-009](evidence/E-009-production-architecture-spikes.md));
   - [ADR-001](08-architecture-decision.md) y [ruta de escalamiento](09-scaling-path.md) vigentes;
   - integrado el 3 de octubre de 2026 por el PR #102.

   **Migración de perfiles de evidencia (#103, D-042):** el constructor pasa a 1.0.0. Cada change de producto declara las superficies de producto que toca, y el gate de archivo le exige la evidencia de esos perfiles. Todo change registra además su revisión de superficies (`product-surface-review`) ([E-010](evidence/E-010-constructor-upgrade-profile-evidence.md)). La activación global de los perfiles se rastrea en #104. Ni #103 ni #104 tienen horas oficiales.
4. **Plan de cierre (D-043, 13 de noviembre de 2026):** ver la sección siguiente.

## Plan de cierre (D-043)

El trabajo estuvo detenido del 5 de octubre al 13 de noviembre de 2026. Se mantienen todas las promesas y las fechas objetivo del Project siguen este orden:

| Semana | Bloque | Issues |
|---|---|---|
| 13 a 17 nov | Modelo de datos y criterios de aceptación (change de diseño) | #32, #36 |
| 17 a 24 nov | Base de la app, catálogo y recetas, herramienta de importación y casos de validación del cálculo; revisión de las dependencias Expo (debt-822796e64295) | #40 a #43, #24 |
| 26 nov | Dirección B, catálogo con fotos y receta con − y + | #110, #42 |
| 27 nov a 1 dic | Cotizar desde un ramo con precio final, ficha mínima, compartir e historial. Preparar catálogo ficticio, entorno de prueba y verificación en dos dispositivos con el Galaxy S21 | #112, #45 a #47, #50, #51, #53, #54, #91 |
| 2 o 3 dic | Sesión con MACA. Medir los mismos cinco encargos desde un ramo con la hoja y con la app, y revisar los valores precargados. Si la sesión de cuentas no alcanza, una llamada antes del 5 de diciembre. No se realizó: la sustituyeron D-049 y D-050, y D-052 canceló el cronometraje | #35, #23, #37, #34 |
| 3 a 8 dic | Piloto de Pedidos con conversión, pagos, comprobante, agenda Hoy y Mañana y avisos locales. Canal externo, resumen ampliado y reglas completas quedan después del piloto con aprobación fechada. | #123, #56 a #60, #93 a #96 |
| 8 a 11 dic | Pruebas, seguridad, reportes de temporada, despliegue en las cuentas de MACA, gates de D-041, ensayo de restauración, carga real del catálogo y arranque del piloto | #62, #64, #65, #66 (reportes), #97, #43 |
| 11 a 18 dic | Piloto, manuales, capacitación con la prueba de tareas reales, reporte final y entrega; la medición posterior se canceló el 11 de diciembre (D-052) | #63, #66, #68 a #72 |

- El modelo de datos ([10-data-model](10-data-model.md)) y los criterios ([11-acceptance-criteria](11-acceptance-criteria.md)) son el primer bloque.
- La app funcional en incrementos sustituye al prototipo separado; #34 conserva sus horas y se cierra en la sesión con MACA.
- La base del producto permite importar la lista de insumos desde la app ([E-012](evidence/E-012-product-base-and-catalog.md)). #112 tiene verificación local del cotizador y su Worker de prueba está desplegado. La API desplegada ya verificó dos cuentas ficticias, la sincronización, el bloqueo de una enviada y la CPU. Queda por completar el recorrido autenticado en navegador y Galaxy S21. [E-015](evidence/E-015-build-quoter.md).
- Por presupuesto, ramo especial e imagen de referencia (#48, #49, #92) forman el siguiente incremento del cotizador. [El guion del plan de experiencia](ux/05-plan-de-experiencia-maca.md#plan-10--validación-con-maca) usa las rutas disponibles en #112.
- El piloto con datos reales dura lo que quede después del ensayo de restauración, alrededor de una semana.
