Originating issue: [#40](https://github.com/IgnacioBarEsp/maca-cotizador/issues/40), con #41, #42 y la importación de #43.

Cada tarea se marca solo cuando su evidencia existe. La evidencia está en [E-012](../../../../docs/residencia/evidence/E-012-product-base-and-catalog.md).

## 1. Preparación

- [x] 1.1 Enriquecer #40 con el bloque de readiness y mover #38 y #40 a #43 a `En progreso`. Gate de propose: 13 PASS y 0 FAIL (13 de noviembre de 2026).

## 2. Código compartido (`product/shared`)

- [x] 2.1 Portar el protocolo v1 del spike con las deltas de las entidades `setting` y `model`. La suite de contrato del spike pasa.
- [x] 2.2 Implementar la aritmética racional, el costo y las referencias, con pruebas de CA-CAT-02, CA-CAT-03 y CA-CAT-05.
- [x] 2.3 Implementar el diccionario de `setting`, `material` y `model` y `validateRecord`, con pruebas negativas. `shared`: 47/47 y tipos sin errores.

## 3. Servidor (`product/server`)

- [x] 3.1 Portar el Worker y su suite del spike.
- [x] 3.2 Validar el registro resultante con el diccionario, los campos inmutables y las operaciones permitidas por entidad.
- [x] 3.3 Sembrar `setting/global` con la migración `0003` y devolver el `uid` en el vínculo.
- [x] 3.4 Limitar la página de pull a 500 registros y 256 KB, con su prueba. `server`: 82/82 y tipos sin errores.

## 4. App (`product/app`)

- [x] 4.1 Crear la app Expo SDK 57 con versiones exactas y portar almacén cifrado, vínculo, bloqueo y transporte; frase de acceso en web y bloqueo por inactividad.
- [x] 4.2 Pantallas de materiales: lista, búsqueda, alta, edición, desactivación y borrado solo sin uso (CA-CAT-01, CA-CAT-06).
- [x] 4.3 Pantallas de modelos: receta, alternativas, variantes y costo con referencias (CA-CAT-03, CA-CAT-04, CA-CAT-05).
- [x] 4.4 Pantalla de ajustes con los factores.
- [x] 4.5 Estados de carga, vacío, error y sin conexión, y revisión de accesibilidad. `app`: 55/55, tipos sin errores y prueba en el navegador.

## 5. Importación y CI

- [x] 5.1 Importación de la lista de insumos en `shared` y su pantalla en la app, con pruebas sobre un archivo ficticio (CA-CAT-07).
- [x] 5.2 Workflow `product.yml`; su secuencia (`npm ci`, tipos, pruebas y exportación web) pasó en local en las tres carpetas.

## 6. Calidad y cierre

- [x] 6.1 Revisar la auditoría de dependencias de Expo SDK 57 (debt-822796e64295): vitest 4.1.12 y ningún paquete marcado en los bundles.
- [x] 6.2 Modelo de amenazas del vínculo, el bloqueo y el cifrado.
- [x] 6.3 Ensayo local de respaldo y restauración de D1 con datos ficticios: PASS.
- [x] 6.4 Prueba manual en el navegador. La prueba en el Galaxy S21 con dos dispositivos reales pasa al change del cotizador, que despliega el entorno de prueba (diseño, riesgos).
- [x] 6.5 Evidencia E-012, documentación y revisión de las seis guías (`residency-state-review.json`).
- [x] 6.6 Barrido de secretos y datos privados: sin hallazgos reales.
- [x] 6.7 Revisión adversarial independiente y corrección de Blockers y Majors: 0 Blockers y 5 Majors, todos resueltos y re-verificados; los 12 Minors, corregidos.
- [x] 6.8 Deuda, readiness y `npm run sdd:ready:archive -- --change build-product-base-and-catalog --run-local` sin FAIL: debt capture clean (resuelve debt-822796e64295), gate de deuda PASS y gate de archivo 16 PASS con esta casilla como único pendiente.

## Cierre del repositorio

Fuera de la lista: archivar, Purpose de las specs nuevas, commits por rutas explícitas, PR que cierre #40, #41 y #42, CI y merge. #43 queda abierta hasta la carga real del catálogo (D-043).
