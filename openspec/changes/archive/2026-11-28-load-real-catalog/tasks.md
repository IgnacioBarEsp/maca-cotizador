Originating issue: [#43](https://github.com/IgnacioBarEsp/maca-cotizador/issues/43). Rama apilada sobre el cotizador (#112).

Cada tarea se marca solo cuando su evidencia existe.

## 1. Preparación

- [x] 1.1 Enriquecer #43 con la sección del 27 de noviembre y el bloque de readiness. Gate de propose: 13 PASS y 0 FAIL.
- [x] 1.2 Registrar D-048 en `03-decisions.md`: el catálogo no es dato personal; sus datos reales nunca se versionan y llegan a la app solo por una carga a la cuenta.

## 2. Dominio y app

- [x] 2.1 `catalog-package.ts`: formato, validación con el diccionario, plan idempotente por nombre, ramo con flor desconocida rechazado y tipo de foto por sus primeros bytes. Evidencia: shared 80/80, con 8 pruebas nuevas.
- [x] 2.2 `catalog/package.ts` e «Cargar mi catálogo completo» en la web, con vista previa del plan. Evidencia: app 141/141 (2 pruebas nuevas: carga completa y segunda carga sin duplicados); prueba de vocabulario con los archivos nuevos.

## 3. Catálogo real (privado)

- [x] 3.1 Normalizar los archivos de MACA en `docs/residencia/private/catalogo-real/`: paquete, CSV de flores e insumos y lista «Revisar lo precargado». Solo se versiona el conteo. Evidencia (27 y 28 nov 2026): 25 flores e insumos, 22 ramos y 22 fotos; con las reglas corregidas tras la revisión, el plan del paquete real da 0 problemas.
- [x] 3.2 Cargar el paquete en la cuenta de prueba desde la web y verificar que aparece en el Galaxy S21 al sincronizar. Evidencia sanitizada (conteos y capturas sin precios) en E-016. Cumplida (28 nov 2026): la web reportó 24 flores e insumos y 22 ramos con foto; en el S21 llegaron los 22 ramos con sus fotos y los 24 insumos. Uno de los 25 insumos coincidía por nombre con uno ficticio y no se duplicó (E-016, «Carga del paquete real en QA»).

## 4. Calidad y cierre

- [x] 4.1 Barrido de privacidad del diff: ningún precio, receta, foto ni nombre de ramo real de MACA versionado. Evidencia (28 nov 2026): el diff contra el cotizador se cruzó con los 47 nombres y los precios del paquete real privado: 0 nombres de ramo o flor de MACA (solo las palabras genéricas «Surtido» y «Follajes»), 0 fotos en base64, 0 nombres de personas; los montos redondos que coinciden son de las pruebas ficticias («Flor ficticia», «Papel ficticio»).
- [x] 4.2 Revisión adversarial independiente; corregir Blockers y Majors. Evidencia (27 nov 2026): otro modelo revisó en solo lectura el commit del cambio: 0 Blockers, 3 Majors, 1 Minor y 1 Question. Los tres Majors y el Minor se corrigieron en `c2d169a` (ahora `1695edf`): tamaños con id repetido o más de 10, foto con base64 dañado, archivo de más de 40 MB rechazado antes de leerlo, y el ramo completo validado con el diccionario en el plan; 8 pruebas nuevas. La Question (si la propuesta describe la carga real como hecha) se resuelve en 3.2.
- [x] 4.3 Validar: pruebas de shared, server y app; exportación web; OpenSpec estricto; `residency:state:check`; deuda y gate de archivo sin FAIL. Cumplida (28 nov 2026): shared 86, server 101 y app 184 más 3 de node con tipos; exportación web; OpenSpec estricto; residency:state:check PASS; sync estable, opsx 35 PASS y doctor PASS; 0 enlaces rotos en los Markdown versionados; deuda clean y el plan en 4 de 5; el gate de archivo sin FAIL.

## Cierre del repositorio

Fuera de la lista de tareas:
- archivar después del merge de #112;
- commits por rutas explícitas;
- PR que cierre #43, CI y merge.
