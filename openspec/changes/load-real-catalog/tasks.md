Originating issue: [#43](https://github.com/IgnacioBarEsp/maca-cotizador/issues/43). Rama apilada sobre el cotizador (#112).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Enriquecer #43 con la sección del 27 de noviembre y el bloque de readiness. Gate de propose: 13 PASS y 0 FAIL.
- [x] 1.2 Registrar D-048 en `03-decisions.md`: el catálogo no es dato personal; sus datos reales nunca se versionan y llegan a la app solo por una carga a la cuenta.

## 2. Dominio y app

- [x] 2.1 `catalog-package.ts`: formato, validación con el diccionario, plan idempotente por nombre, ramo con flor desconocida rechazado y tipo de foto por sus primeros bytes. Evidencia: shared 80/80, con 8 pruebas nuevas.
- [x] 2.2 `catalog/package.ts` e «Cargar mi catálogo completo» en la web, con vista previa del plan. Evidencia: app 141/141 (2 pruebas nuevas: carga completa y segunda carga sin duplicados); prueba de vocabulario con los archivos nuevos.

## 3. Catálogo real (privado)

- [ ] 3.1 Normalizar los archivos de MACA en `docs/residencia/private/catalogo-real/`: paquete, CSV de flores e insumos y lista «Revisar lo precargado». Solo se versiona el conteo.
- [ ] 3.2 Cargar el paquete en la cuenta de prueba desde la web y verificar que aparece en el Galaxy S21 al sincronizar. Evidencia sanitizada (conteos y capturas sin precios) en E-016.

## 4. Calidad y cierre

- [ ] 4.1 Barrido de privacidad del diff: ningún precio, receta, foto ni nombre de ramo real de MACA versionado.
- [ ] 4.2 Revisión adversarial independiente; corregir Blockers y Majors.
- [ ] 4.3 Validar: pruebas de shared, server y app; exportación web; OpenSpec estricto; `residency:state:check`; deuda y gate de archivo sin FAIL.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar después del merge de #112;
- commits por rutas explícitas;
- PR que cierre #43, CI y merge.
