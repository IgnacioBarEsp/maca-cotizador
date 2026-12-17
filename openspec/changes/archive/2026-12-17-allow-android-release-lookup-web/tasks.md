# Tareas

- [x] 1.1 Confirmar rechazo con la política original en navegador.
- [x] 1.2 Limitar el permiso a la ruta y comprobar que las demás directivas no cambian.
- [x] 1.3 Probar la consulta paginada y el rechazo de destinos ajenos en Edge.
- [x] 2.1 Evidenciar reversión, privacidad y compatibilidad.
- [x] 2.2 Resolver la revisión independiente y registrar controles del repositorio.

## Evidencia

[Ensayo E-452](../../../../docs/residencia/evidence/E-452-consulta-web.md). La prueba del archivo falló antes del cambio y pasó después, 2/2 con Edge. Se interceptó localmente cada petición permitida y se exigió rechazo de las restantes. Exportación web nueva con cabecera idéntica al archivo fuente. No usar una exportación antigua. Queda pendiente la actualización de documentos ya almacenados antes de activar la interfaz. La revisión independiente de #452 no encontró Blocker ni Major. Se corrigió la referencia a la base de integración.

DoR 13/13. OpenSpec local 43/43, revisión de guías correcta, 16 directorios privados ignorados sin seguimiento. Verificación de enlaces y revisión de adiciones sin señales de credenciales. Sin dependencias nuevas. Deuda registrada. Project OS dos veces sin deriva. Constructor local, pruebas de adopción, capacidades y preparación 62/62, incluida recuperación de una operación interrumpida. Doctor 14 PASS, 0 FAIL, 2 WARN por cambios locales y sincronización de deuda GitHub fuera del doctor, 13 SKIP sin acreditar. DeepSeek V4.1 Flash 1214 por OpenCode Go implementó la política y la prueba. Validación local por separado.
