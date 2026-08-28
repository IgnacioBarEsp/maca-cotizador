# E-002 — Revisión adversarial de la fuente de verdad

- Fecha: 28 de agosto de 2026.
- Cambio revisado: `establish-maca-project-source-of-truth` / issue #79.
- Alcance de revisión: documentación, Project, horas, privacidad y gobierno SDD. No se revisa producto porque todavía no existe.

## Preguntas adversariales y resultado

| Riesgo buscado | Resultado |
|---|---|
| ¿Se eligió Expo/React Native, proveedor, base de datos o autenticación antes de discovery? | No. Se registra como dirección de producto y decisión técnica pendiente. |
| ¿Alguna promesa del deck se volvió opcional por accidente? | No. Catálogo, recetas, tres formas de cotizar, ajustes, compartir, pedidos, pagos informativos, resumen de materiales y reportes de temporada están en la promesa interna. |
| ¿La página pública se presentó como comprometida? | No. Conserva literalmente su condición y 0 horas reservadas. |
| ¿Se introdujo información privada de MACA? | No. Solo hay estructura, conteos y reglas de manejo de fuentes; no existen recetas, costos, contactos, fotos ni audio. |
| ¿Se duplicaron horas? | No. La revisión remota confirma 0 h en épicas, 500 h en tareas hoja y 500 h total. |
| ¿Se eliminó historia útil al limpiar issues? | No. Los issues se cerraron y archivaron con comentarios de consolidación; no se borraron. |
| ¿La evidencia podría convertirse en una narrativa sin prueba? | Mitigado. Cada cambio requiere enlaces a issue, OpenSpec, pruebas, revisión, PR y horas reales. |
| ¿El mecanismo de rollback fue solo teórico? | Mitigado. Se ensayó una falla controlada en un repositorio temporal y su rollback exacto restauró el archivo creado. |

## Hallazgos

- Blockers: 0.
- Majors: 0.
- Menor: las horas reales de E-001 aún no tienen un valor numérico porque Ignacio no proporcionó una bitácora de tiempo. Se muestra como pendiente, no como cero ni como valor estimado. Debe completarse antes de usar esta evidencia como dato de reporte final.

## Veredicto

El cambio puede pasar a archive: no hay inconsistencia material de alcance, selección técnica prematura, pérdida de historia, doble conteo ni exposición de datos privados. La captura honesta de horas reales queda como seguimiento documental, sin bloquear la preparación del repositorio ni alterar las 500 horas oficiales.
