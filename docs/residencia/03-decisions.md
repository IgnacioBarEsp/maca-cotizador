# Decisiones vigentes

| ID | Decisión | Estado | Razón y consecuencia |
|---|---|---|---|
| D-001 | Se conserva el título oficial aprobado que dice “sistema web”. | Vigente | Es el nombre administrativo de la residencia; no impide que la solución final sea universal. |
| D-002 | La dirección de producto es universal: Android, iPhone y web, con operación sin conexión y sincronización posterior. | Vigente; técnica pendiente | Es una expectativa de producto. Expo/React Native es una opción preferida, no una arquitectura aprobada todavía. |
| D-003 | Mayra y Stephanie tendrán cuentas separadas, con las mismas capacidades. | Vigente | Simplifica la primera versión; cualquier diferencia de permisos requerirá una decisión posterior. |
| D-004 | Los datos del cliente viven en cada cotización y pedido, no en un módulo CRM independiente. | Vigente | Responde al alcance presentado y evita un módulo innecesario. |
| D-005 | Todo lo interno del deck es promesa real. Solo la página pública de catálogo es un intento condicionado. | Vigente | Mantiene una sola lectura del alcance y evita etiquetas confusas. |
| D-006 | Las 500 horas oficiales se estiman exclusivamente en tareas hoja del backlog. Las horas personales efectivamente invertidas se registran por separado como evidencia honesta. | Vigente | Evita duplicar las horas de épicas y conserva coherencia administrativa. |
| D-007 | Los insumos originales de MACA permanecen privados; el repositorio solo tendrá resúmenes sanitizados y datos de prueba ficticios. | Vigente | Protege recetas, costos, contactos y material de la florería. |
| D-008 | Cada cambio relevante seguirá SDD y antes de archivarse dejará evidencia útil para el reporte final. | Vigente | El reporte se construye con evidencia acumulada, no al final desde memoria. |
| D-009 | Expo/React Native con almacenamiento local se aprueba como candidato para un spike aislado, no como arquitectura de producción. | Vigente | El spike debe probar Android, iPhone, web escritorio y web móvil con datos ficticios antes de seleccionar proveedor, instalar capacidades de producción o activar perfiles técnicos. |
| D-010 | La propuesta de sincronización usa último cambio aceptado por servidor para información editable y protección por revisión u operación para cotizaciones, pedidos y anotaciones de pago. | Vigente; pendiente de prueba | Conserva la intención de que gane la última sincronización confirmada, sin permitir que una cotización compartida, un estado de pedido o un anticipo se pierdan por una sobrescritura completa. |

## Decisiones pendientes después del discovery

1. Regla de cálculo, redondeos, descuentos y excepciones a partir del Excel y validación con MACA.
2. Arquitectura universal: evaluación comparativa de Expo/React Native y alternativas, datos locales, sincronización, autenticación, respaldo, costos y licencias.
3. Implementación y prueba de la estrategia de concurrencia y recuperación ante conflictos de sincronización ya propuesta.
4. Qué métricas, filtros y periodos incluirán el resumen de materiales y los reportes de temporada.
5. Criterios concretos para decidir si queda tiempo suficiente para la página pública condicionada.

Ninguna de estas preguntas se resuelve por inferencia ni se convierte en código hasta pasar por su issue, decisión y especificación correspondiente.
