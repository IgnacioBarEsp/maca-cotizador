# Tareas

- [x] 1. Verificar el issue, preparar el cambio y fijar alcance. Evidencia: #125 y compuerta de propuesta, 13 PASS.
- [x] 2. Actualizar README y guía de activación. Evidencia: 16 enlaces locales válidos en 8 Markdown y revisión de las seis guías.
- [x] 3. Implementar gates de secretos, configuración, sondas y rollback en QA. Evidencia: actionlint 1.7.12, exportación web, dry-run de Wrangler y 102 pruebas del Worker, incluida GET /health.
- [x] 4. Implementar build, firma, 16 KB, suma y Release privada. Evidencia: actionlint 1.7.12 y autoprueba de 16 KB (un APK sintético válido y dos inválidos). El APK firmado real corresponde a la tarea 7.
- [x] 5. Validar artefactos y flujos antes del handoff. Evidencia: PASS de OpenSpec estricto, residencia y comprobación de enlaces.
- [x] 6. Activar el entorno y ensayar QA y rollback remoto. Evidencia (28 nov 2026): entorno `qa` con 13 secretos, el token de Cloudflare creado y cargado por Ignacio sin pasar por el agente. Ensayo desde la rama con un disparador temporal: la primera ejecución publicó QA y verificó salud y página (PASS); la segunda usó a propósito una prueba de salud inexistente, el workflow marcó FAIL y Wrangler restauró sola la versión anterior al 100 % («Restauración automática de QA», 20 s después). Después, QA respondió 200 en `/health` y en la página, y 401 en `/api/v1/pull` sin sesión. Los identificadores de las versiones quedan en la carpeta privada. Los cambios temporales se quitaron antes del merge.
- [x] 7. Publicar un APK de prueba e instalarlo en el S21. Evidencia (28 nov 2026): Release privada `v0.2.0` creada por el workflow desde la etiqueta (la primera ejecución falló porque `sdkmanager` no estaba en el PATH del runner; se corrigió en `e300362`). La descarga coincide con su SHA-256 (empieza en `a1fc920f5b12bfcc`), la alineación de 16 KB da PASS en 20 bibliotecas, `apksigner` confirma la llave de Release y el Galaxy S21 instaló la versión 0.2.0 después de desinstalar la de la llave anterior.
- [x] 8. Corregir la revisión adversarial. Evidencia (29 nov 2026): una revisión independiente (OpenCode) encontró 0 Blockers, 3 Majors, 1 Minor y 1 Question, y todos se corrigieron en `d9ec70d`:
  - **M1:** el entorno `qa` acepta solo `main` y `v*`, y el job de despliegue exige `main`.
  - **M2:** la compilación corre sin entorno ni secretos de firma. El job `sign-and-release` no hace checkout ni ejecuta scripts del repositorio: descarga el artifact, alinea, firma y verifica con el SDK. Los valores públicos de Expo pasaron a secretos del repositorio, enmascarados.
  - **M3:** una compuerta bloquea las migraciones pendientes con `DROP` o `RENAME` sin aprobación en su primera línea. La guía documenta expand/contract y la recuperación del esquema.
  - **m1:** el SKIP dice que no se desplegó ni se publicó nada.
  - **Q1:** la guía aclara que la cuenta de Cloudflare solo aloja pruebas.

  Verificación real: la etiqueta `v0.2.1` (versión de la app subida a 0.2.1) corrió los tres jobs en PASS y publicó la pre-release privada. Su descarga coincide con el SHA-256 publicado; `apksigner` muestra el mismo certificado que la llave de Release del almacén privado; `zipalign -c -P 16` y `check-16kb-alignment.mjs` dan PASS en 20 bibliotecas. No se instaló en el S21 porque no estaba conectado; la v0.2.0, con la misma llave, ya se había instalado en la tarea 7.
