# Historia verificable

Esta cronología registra hechos ocurridos. No convierte un deck, un prototipo o una tarea administrativa en una funcionalidad terminada.

| Fecha o periodo | Hecho | Evidencia o fuente | Efecto actual |
|---|---|---|---|
| 14 jul – 18 dic 2026 | Periodo aprobado para la residencia; 500 horas oficiales. | Documentos administrativos de residencia. | Marco oficial del plan. |
| Jul–ago 2026 | Se levantó el problema de cotización repetitiva y se organizó un primer backlog de 500 horas. | Plan previo e issues históricos. | Punto de partida; se normaliza para no duplicar horas. |
| Ago 2026 | Se preparó y entregó a MACA el deck final de 15 diapositivas. | Deck final y registro de actualizaciones. | Las promesas internas del deck pasan a ser referencia de alcance. |
| Ago 2026 | MACA recibió positivamente el deck y compartió su primer paquete de información. | Registro de actualizaciones y material privado entregado. | Hay insumos reales para discovery; siguen privados. |
| 27 ago 2026 | Se confirmó que el producto será universal, con cuentas separadas equivalentes, operación sin conexión y sincronización al reconectar. | Decisiones actuales de Ignacio. | Se debe investigar y especificar antes de elegir arquitectura. |
| 27 ago 2026 | Se confirmó que las funciones internas, incluido resumen de materiales y reportes de temporada, son promesas reales; la página pública sigue condicionada. | Decisiones actuales de Ignacio. | Se normaliza el alcance y el backlog. |
| 27 ago 2026 | Se completó el cambio SDD #79 para preparar repositorio, fuente de verdad, backlog y sistema de evidencia. | Issue #79, PR #80 y evidencia E-001. | El proyecto puede registrar trabajo y evidencia de forma consistente; no equivale a producto implementado. |
| 28 ago 2026 | Se completó el discovery técnico #39 y se autorizó el spike aislado #33. | Issue #39, PR #81, evidencia E-003 y decisión D-009. | Expo/React Native queda como candidato para ser comprobado, sin arquitectura ni proveedor de producción aprobados. |
| 28 ago 2026 | El spike Expo #33 verificó en web de escritorio persistencia SQLite, outbox, reconexión simulada, conflictos por revisión y recarga con datos ficticios. | Evidencia E-004 y change `spike-expo-universal-sync`. | La evidencia apoya continuar el análisis de Expo; Android, iPhone y web móvil siguen pendientes de ejecución física. |
| 28 ago 2026 | Se compararon las seis guías heredadas con las fuentes vigentes y se detectó deriva en promesas internas, distribución de horas y dirección universal. | Issue #83, decisión D-011 y change `keep-residency-guides-current`. | Las versiones actuales viven en `docs/residencia/guia` y cada change debe revisarlas antes del archivo. |
| 30 ago 2026 | Se completó la validación física #85 del spike Expo. Ignacio reportó correcto el flujo base y los conflictos repetidos en Galaxy S21 con Android 15 (Expo Go/Chrome) e iPhone 16 Pro con iOS 26.6.1 (Expo Go/Safari). | [E-006](evidence/E-006-physical-expo-platform-validation.md), issue #85. | La evidencia física es favorable y los conflictos se conservan visibles sin bloquear la app. Expo Go y Chrome eran las últimas versiones descargadas de tienda ese día, aunque no se capturó su número exacto; esa deuda menor no convierte el spike en soporte definitivo. |

## Artefactos históricos

El README original anterior al bootstrap se conserva en [history/README-pre-bootstrap.md](history/README-pre-bootstrap.md). Sus referencias a “trabajo futuro” para los reportes internos ya no describen el alcance actual; se conservan como evidencia de la evolución, no como norma vigente.

Los seis documentos `00`–`05` del Desktop también son antecedentes al 24 de agosto. Sus roles de consulta continúan en [guia/00 EMPIEZA AQUI.md](<guia/00 EMPIEZA AQUI.md>) y las otras cinco guías enlazadas desde allí; el contenido histórico no se borra ni se presenta como política actual.
