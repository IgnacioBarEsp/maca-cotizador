# Tareas

- [x] 1. Verificar el issue, preparar el cambio y fijar alcance. Evidencia: #125 y compuerta de propuesta, 13 PASS.
- [x] 2. Actualizar README y guía de activación. Evidencia: 16 enlaces locales válidos en 8 Markdown y revisión de las seis guías.
- [x] 3. Implementar gates de secretos, configuración, sondas y rollback en QA. Evidencia: actionlint 1.7.12, exportación web, dry-run de Wrangler y 102 pruebas del Worker, incluida GET /health.
- [x] 4. Implementar build, firma, 16 KB, suma y Release privada. Evidencia: actionlint 1.7.12 y autoprueba de 16 KB (un APK sintético válido y dos inválidos). El APK firmado real corresponde a la tarea 7.
- [x] 5. Validar artefactos y flujos antes del handoff. Evidencia: PASS de OpenSpec estricto, residencia y comprobación de enlaces.
- [ ] 6. Activar el entorno y ensayar QA y rollback remoto. Evidencia pendiente: ejecución real y registro privado de la versión restaurada.
- [x] 7. Publicar un APK de prueba e instalarlo en el S21. Evidencia (28 nov 2026): Release privada `v0.2.0` creada por el workflow desde la etiqueta (la primera ejecución falló porque `sdkmanager` no estaba en el PATH del runner; se corrigió en `e300362`). La descarga coincide con su SHA-256 (empieza en `a1fc920f5b12bfcc`), la alineación de 16 KB da PASS en 20 bibliotecas, `apksigner` confirma la llave de Release y el Galaxy S21 instaló la versión 0.2.0 después de desinstalar la de la llave anterior.
