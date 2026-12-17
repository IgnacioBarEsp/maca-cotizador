# Tareas de carga inicial

## 1. Trazabilidad y revisión

- [x] 1.1 Verificar contrato de identidad y huella de alta inmutable en diccionario.
- [x] 1.2 Generar plan por origen con validación de costos, unidades, alias, compras y fotos.
- [x] 1.3 Probar datos inválidos, repetidos y ambiguos frente a un cero verificado.

## 2. Operación y recuperación

- [x] 2.1 Verificar taller, permiso, época y aprobación antes de escribir.
- [x] 2.2 Probar interrupción, pérdida de confirmación, concurrencia y renombre sin duplicar ni sobrescribir.
- [x] 2.3 Restaurar un lote ficticio, conciliar fotos y referencias y registrar límites de la carga.

## 3. Cierre

- [x] 3.1 Evidenciar pruebas, compatibilidad, privacidad, documentación y reversión.
- [x] 3.2 Revisión adversarial independiente de código y diseño, correcciones y segunda verificación.
- [x] 3.3 Verificación de deuda y preparación para la compuerta local de archivo.

## Evidencia local

DoR de #177 13/13, #176 cerrado. Artefactos completos y validación estricta local. El diccionario rechaza sustituir, agregar después o modificar la huella inmutable y conserva las filas anteriores. El mismo valor se acepta. 419 casos de Shared y 1856 de App, tipos correctos en ambos. La carga se ensaya por separado. Implementación y pruebas de DeepSeek V4.1 Flash 1214 por OpenCode Go.

Ver [E-177](../../../../docs/residencia/evidence/E-177-carga-recuperable.md) para los pasos de ensayo, resultados y límites. La validación final de Server dio 332/332 en 32 archivos y tipos sin errores. Se reprodujo el aviso conocido de workerd documentado en E-038. Se corrigieron la separación de talleres de las pruebas, el paso de un origen en conflicto a la receta, el tratamiento de precios pendientes y el ensamblado del caso concurrente. Las comprobaciones de recuperación cubren el acuse perdido, la paginación, la carrera entre dos administradores, una interrupción de KV y la restauración cifrada.

La revisión independiente de diseño confirmó el alcance interno. La de código verificó las cinco correcciones, sin Blocker ni Major. La combinación de compra desactivada y foto pendiente requiere conciliación manual y está documentada. Sin dependencias nuevas ni cambio de esquema. El diccionario sigue leyendo filas sin huella. No se autoriza la carga real.

OpenSpec local 43/43, artefactos 4/4. Manuales de residencia revisados, 16 directorios privados ignorados y sin seguimiento. README enlaza directamente el ensayo y la lista de opciones aplazadas. Enlaces relativos revisados sin roturas. Revisión de contenido y señales de secretos sin hallazgos. Project OS sin deriva en dos ejecuciones. Doctor 14 PASS, 0 FAIL, 2 WARN por árbol de trabajo y sincronización de deuda con GitHub fuera del doctor, 13 SKIP de capacidades no ejercidas. Registro de deuda capturado sin deuda nueva.
