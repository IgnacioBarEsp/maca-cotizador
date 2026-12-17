# Evidencia de #439

## 1. Contrato

- [x] 1.1 Verificar [#439](https://github.com/IgnacioBarEsp/maca-cotizador/issues/439) y su Project. DoR de propuesta sin fallos. Revisar la [base](brownfield-baseline.md) y el [diseño](design.md).

## 2. Ejecución

- [x] 2.1 Proyectar solo los campos públicos autorizados y mantener orden e identificadores públicos. Rechazar un catálogo vacío, campos privados y claves duplicadas.
- [x] 2.2 No admitir precios sin autorización o vencidos, imágenes retiradas o referencias GLB inválidas.
- [x] 2.3 Confirmar exactamente la vista previa sobre la revisión vigente y rechazar concurrencia. Una reversión genera otra revisión con permisos actuales y nunca restaura un medio retirado.

## 3. Cierre

- [x] 3.1 Validar perfiles, enlaces, guías, secretos, compatibilidad y reversión.
- [x] 3.2 Revisión adversarial por otro revisor y resolución de bloqueos. Preparar controles de archivo.

## Verificación local del 17 de diciembre de 2026

DeepSeek V4.1 Flash 1214 mediante OpenCode Go. Se descartaron dos respuestas sin código válido. La primera propuesta de código comparaba solo campos conocidos y podía volver a copiar propiedades extra. El implementador corrigió la confirmación para validar y proyectar el candidato antes de compararlo. La suite rechaza una nota añadida tras la vista previa, una modificación de precio incluso con permiso renovado, cambios de orden y un medio retirado durante la reversión. La revisión anterior permanece intacta. Tipos correctos, tres escenarios aislados y 344/344 pruebas compartidas. Residencia y coordinador 45/45.

Revisión independiente en contexto limpio. 0 Blocker y 0 Major. Se observaron dos Minor de cobertura en el caso de alias de entrada y la combinación de vista previa antigua con revisión esperada actual. La prueba auxiliar en memoria produjo un aviso experimental de Node al quitar tipos. La suite oficial no depende de esa operación. El implementador corrigió ambos Minor y el revisor repitió cuatro comprobaciones adicionales sin hallazgos abiertos.

La suite de 0a9d9915 sin la nueva prueba pasó 341/341. El árbol landing sigue en 85550a9ed98358b4925756c68a6c2445a735fef3. No hubo escrituras ni migración.

Los formatos de identificadores y nombres de archivo son ejemplos sintéticos del contrato. No fijan las claves o rutas de producción. La prueba no valida los bytes GLB ni el renderizador.

La idea de gestionar el catálogo de #118 se separa de la publicación real. Continúa pendiente el adaptador de servidor y la revisión pública previa a su activación.

Vitest y TypeScript existentes. Sin cambios de paquetes ni dependencias.

OpenSpec 1.6.0 validó 44/44. Los siete enlaces relativos resolvieron.

DoR 13/13. Seis guías revisadas y 16 carpetas privadas bajo control. Sin valores privados. Constructor 1.0.0 de 71b86233, 62/62 pruebas de capacidades, adopción y preparación, incluida recuperación tras interrupción. Dos ejecuciones de project-os:check sin deriva, OPSX y deuda correctos. Doctor 14 PASS, 0 FAIL, 2 WARN por cambios locales y sincronización GitHub fuera del doctor. Los 13 SKIP corresponden a perfiles inactivos, MCP e índices.

El comando conjunto de archivo con selector explícito y --run-local pasó 20/20, sin excepciones. OpenSpec local sincronizó el delta y archivó el expediente. La evidencia remota corresponde a la PR enlazada desde la incidencia.

Integración de #440 tras el archivo. La nueva base 40a79ca7 añade el escenario Cómo pedir. Se conservan sus filas y su árbol landing b1a0fbdf95dd1f392d5c7ada3d1e0757c3f31119 sin diferencias. Total recalculado de 172/780.
