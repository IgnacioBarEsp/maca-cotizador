# Residencia MACA: empieza aquí

Actualizado: **27 de noviembre de 2026**. Esta es la entrada práctica para Ignacio. Si una afirmación de aquí contradice una fuente canónica enlazada, prevalece la fuente canónica y la contradicción debe registrarse.

> La residencia se entregó en diciembre de 2026. El estado de esta guía es del 27 de noviembre y queda como historia. El estado al día, las fuentes que se leen primero y el siguiente issue están en [«Empieza aquí»](../README.md#empieza-aquí) (#218). Desde #216 la única fuente de diseño es [08](../ux/08-protocolo-de-diseno.md); el deck y el prototipo alfa quedan como antecedente.

## Estado actual

- **Terminado:** el trámite inicial, el deck para MACA, la preparación del repositorio, el discovery y el spike Expo. El spike se validó físicamente en #85.
- **Material de MACA incorporado.** MACA envió videos, audios y capturas de su proceso real, y se capturaron sus políticas publicadas. Todo quedó como evidencia sanitizada en [E-007](../evidence/E-007-maca-process-reconciliation.md), y los originales siguen en la carpeta privada, que Git ignora.
- **Decisiones D-012 a D-026** ([decisiones](../03-decisions.md)):
  - precio con referencias y precio final humano;
  - ficha mínima de cliente, que sustituye D-004;
  - agenda con avisos locales;
  - folio y comprobante;
  - pedidos de canal externo;
  - reglas como avisos;
  - privacidad y retención;
  - seguridad del dispositivo.

  El enlace público de seguimiento queda como posibilidad condicionada.
- **Decisiones D-027 a D-030:**
  - preguntas mínimas a MACA. La confirmación usa el formulario y la videollamada de D-049.
  - evidencia de entrega con nombre, parentesco, fecha y hora;
  - plazos de retención propuestos;
  - validación del cálculo con cinco casos.
- **Change #90 integrado** el 30 de septiembre de 2026 ([PR #99](https://github.com/IgnacioBarEsp/maca-cotizador/pull/99)). Dejó evidencia, decisiones y entregables de UX, incluidos los clientes. El backlog quedó reestructurado, con los issues nuevos #91 a #98 y 500 horas redistribuidas. Se cerraron #22, #29 y #30.
- **Sanitización del README histórico (#100, D-031).** Un pasaje con la receta real de un modelo se sustituyó por una descripción genérica ([E-008](../evidence/E-008-historical-recipe-sanitization.md)).
- **ADR #88 (Change 2), aprobado el 3 de octubre de 2026:**
  - el [ADR-001](../08-architecture-decision.md) define una arquitectura de USD 0, sin tarjeta (D-032 a D-041), con su [ruta de escalamiento](../09-scaling-path.md);
  - lo respaldan micro-spikes de backend, web y Android, con datos ficticios ([E-009](../evidence/E-009-production-architecture-spikes.md));
  - una revisión adversarial independiente encontró 3 Blockers y 6 Majors, y su re-verificación, 2 Majors más. Todos se corrigieron. Entre otros cambios:
    - se decidió cifrar los datos de la web con una frase de acceso, con un prototipo probado que se integra en el código de producto;
    - la atomicidad se probó en la base real;
  - las dos pruebas de Ignacio en el Galaxy S21 pasaron: el reinicio de la app y el arranque de la web sin red;
  - el iPhone y otros gates quedan pendientes y no cuentan como aprobados;
  - el [PR #102](https://github.com/IgnacioBarEsp/maca-cotizador/pull/102) lo integró el 3 de octubre y cerró #88.
- **Migración de perfiles de evidencia (#103, D-042):**
  - el constructor del repositorio pasó a la versión 1.0.0, que pide Node 22 o 24;
  - los perfiles técnicos todavía no se activan en todo el repositorio, porque esa versión no puede verificar su evidencia;
  - cada change de producto declara las superficies de producto que toca, y el gate le exige la evidencia de esos perfiles ([E-010](../evidence/E-010-constructor-upgrade-profile-evidence.md)).
- **Base del producto:** la app tiene catálogo, recetas e importación ([E-012](../evidence/E-012-product-base-and-catalog.md)). El piloto de Pedidos y su comprobante tienen evidencia local en [E-017](../evidence/E-017-build-orders.md). Reportes y despliegue de producción permanecen en el plan de cierre.
- Cada perfil técnico se activará en todo el repositorio cuando una versión publicada del constructor pueda verificar su evidencia y el perfil tenga evidencia real del trabajo de producto (D-042, #104).
- **Retoma (13 de noviembre de 2026):** el trabajo estuvo detenido desde el 5 de octubre. El plan de cierre (D-043) ordena los bloques por valor hasta el 18 de diciembre, con la app funcional como prototipo y una sola sesión con MACA. El modelo de datos y los criterios de aceptación están en [10-data-model](../10-data-model.md) y [11-acceptance-criteria](../11-acceptance-criteria.md); qué prueba cubre cada criterio y qué falta, en [12-acceptance-coverage](../12-acceptance-coverage.md).
- **Rediseño (14 a 26 de noviembre de 2026):** la interfaz de C4 no se parecía al deck y se rehízo. El deck y el prototipo alfa son la verdad visual (D-045). Ignacio eligió la dirección de diseño B, «Marca del logo» (D-046). La app ya tiene la marca de MACA, el lenguaje de florería, el catálogo con fotos y la receta con − y + ([plan de experiencia](../ux/05-plan-de-experiencia-maca.md), [E-014](../evidence/E-014-maca-experience.md)).
- **Cotizador #112.** La rama de trabajo permite cotizar desde un ramo, ajustar el precio, elegir cliente, compartir y ver el historial. El Worker de prueba está desplegado. Dos cuentas ficticias ya probaron sincronización y bloqueo de una enviada en la API de QA. Queda por completar el recorrido autenticado en navegador y Galaxy S21. [E-015](../evidence/E-015-build-quoter.md).
- **Calendario:** se mantienen todas las promesas y el riesgo queda aceptado, sin revisión formal (D-024).

## Qué hacer ahora

El [backlog y la asignación de horas](../05-backlog-and-hours.md) reúnen el alcance y el esfuerzo previsto.

1. **Preparar el ensayo de #112** con el catálogo ficticio y el Galaxy S21. La guía [03](<03 PLAN DE ACCION.md>) indica los pasos y el orden.
2. **Agendar con MACA la sesión del 2 o 3 de diciembre** (unas 2 horas). Se medirán cinco cotizaciones desde un ramo con cada método y se revisarán los ajustes precargados. [Guía 02](<02 PREGUNTAS PARA MACA.md>).
3. **Comprobar el estado de los trámites del ITESZ** (#11 a #14 y #78), cuyo objetivo era el 20 de noviembre.
4. **Registrar las horas reales** en la bitácora privada; a la evidencia solo van los totales.

A MACA solo le tocan sesiones que ya estaban planeadas:
- **La sesión del 2 o 3 de diciembre (#35), con el cotizador funcionando:** revisan lo precargado. La línea base del tiempo se pidió después por formulario, y el cronometraje se canceló el 11 de diciembre de 2026 ([D-052](../03-decisions.md#cierre-sin-cronometraje-11-de-diciembre-de-2026)). En esa misma sesión:
  - confirman los plazos de retención (D-029, D-039);
  - deciden si pagan la cuenta Apple;
  - hacen la sesión de cuentas;
  - dan el modelo de la tablet.
- **La capacitación (#70):** reciben la recomendación de privacidad y se decide quién renueva cada año la instalación de iPhone.

## Dónde mirar

| Necesidad | Guía |
|---|---|
| Entender alcance, fases y 500 horas | [01 PLAN DEL PROYECTO](<01 PLAN DEL PROYECTO.md>) |
| Enviar las dudas que faltan | [02 PREGUNTAS PARA MACA](<02 PREGUNTAS PARA MACA.md>) |
| Saber el orden inmediato | [03 PLAN DE ACCION](<03 PLAN DE ACCION.md>) |
| Ver lo que cambió | [04 REGISTRO DE ACTUALIZACIONES](<04 REGISTRO DE ACTUALIZACIONES.md>) |
| Revisar alcance y defensa académica | [05 AUDITORIA DE ALCANCE Y TITULACION](<05 AUDITORIA DE ALCANCE Y TITULACION.md>) |
| Respaldar, restaurar y entregar accesos | [06 RESPALDO Y RESTAURACION](<06 RESPALDO Y RESTAURACION.md>) |
| Desplegar en producción y traspasar a las cuentas de MACA | [07 PRODUCCION Y TRASPASO](<07 PRODUCCION Y TRASPASO.md>) |
| Entender a las usuarias y a los clientes | [Experiencia de usuario](../ux/README.md) |
| Revisar cómo se ve y cómo habla la app | [Plan de experiencia](../ux/05-plan-de-experiencia-maca.md) |
| Escribir y revisar la tesis por capítulos | [Tesis de residencia](../tesis/README.md) |
| Ver tareas y estado diario | [GitHub Project](https://github.com/users/IgnacioBarEsp/projects/2) |

## Fuentes canónicas

- [Índice de residencia](../README.md)
- [Contexto y fuentes](../00-context-and-sources.md)
- [Decisiones vigentes](../03-decisions.md)
- [Historia verificable](../04-history.md)
- [Tesis de residencia](../tesis/README.md)
- [Plan de experiencia](../ux/05-plan-de-experiencia-maca.md)
- [Discovery técnico](../07-technical-discovery.md)
- [ADR-001 — arquitectura universal de producción](../08-architecture-decision.md)
- [E-009 — micro-spikes de la arquitectura](../evidence/E-009-production-architecture-spikes.md)
- [E-010 — constructor 1.0.0 y evidencia de perfiles por change](../evidence/E-010-constructor-upgrade-profile-evidence.md)
- [E-007 — proceso real de MACA](../evidence/E-007-maca-process-reconciliation.md)

Los seis documentos homónimos del escritorio anterior son antecedentes del 24 de agosto. Hoy se conservan en la carpeta privada del repositorio. No deben usarse para decidir el estado actual.
