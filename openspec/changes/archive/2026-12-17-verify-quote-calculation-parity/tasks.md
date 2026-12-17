# Evidencia de #434

## 1. Contrato

- [x] 1.1 Confirmar [issue y proyecto](https://github.com/IgnacioBarEsp/maca-cotizador/issues/434). El 17 de diciembre el gate de propuesta pasó 13 controles sin excepciones tras corregir las mayúsculas del encabezado.
- [x] 1.2 Documentar la [base](brownfield-baseline.md), el [oráculo independiente](design.md) y la [delta](specs/product-quoting/spec.md).

## 2. Caracterización

- [x] 2.1 Entregar un único archivo de prueba sobre funciones reales con dos tamaños, precio manual y ajuste sin factor.
- [x] 2.2 Verificar la proyección de B y el contraste con A, precio omitido frente a cero y discrepancia de un centavo.
- [x] 2.3 Verificar prueba aislada, tipos y suite completa de shared. Registrar resultados y advertencias.

## 3. Revisión y cierre

- [x] 3.1 Revisar en contexto independiente el diff, el cálculo y sus límites. Resolver Blocker y Major.
- [x] 3.2 Validar documentación, perfiles, guías, enlaces, herramientas, segunda corrida y reversión.
- [x] 3.3 Completar readiness, ejecutar el gate local de archivo y conservar su salida antes de archivar. El resultado del comando y el estado de entrega se detallan abajo.

## Evidencia local del 17 de diciembre de 2026

La implementación se limitó a [quote-parity.test.ts](../../../../product/shared/test/quote-parity.test.ts). DeepSeek V4.1 Flash 1214 mediante OpenCode Go produjo las dos revisiones. El agente recibió solo contratos saneados, importes sintéticos y, para corregir, su primera salida. Se denegaron herramientas y se revisó el texto antes de aplicarlo.

- Primera revisión. Cuatro pruebas verdes pero **FAIL** en TypeScript, TS2345 y TS2322. La firma comunicada admitía valores desconocidos. El repositorio usa Fields con líneas serializadas. Se devolvió al mismo implementador.
- Segunda revisión. El archivo usa el protocolo de [persistencia](../../../../product/app/src/quote/repository.ts) y compara el texto JSON de cada variante. En product/shared pasaron npm test -- test/quote-parity.test.ts --reporter=verbose (4/4), npm run typecheck y npm test (341/341, 29 archivos). Vitest 4.1.12 y TypeScript 5.9.3. Sin avisos de esas pruebas. Git normaliza a LF al añadir el archivo en Windows.
- Revisión independiente en contexto limpio. El revisor repitió los cuatro casos sin caché, tipos y suite. Confirmó aritmética y transformación con el contrato de [order](../../../../product/shared/src/domain/order.ts). Cero Blocker y Major. Minor registrado, P contiene una unidad por paquete y por sí solo no distingue la división por tamaño de paquete. [pricing.test.ts](../../../../product/shared/test/pricing.test.ts) ya lo comprueba con un paquete de diez. No se infiere que la aplicación elija B automáticamente. Sin interfaz modificada.
- Reversión ensayada. Una extracción limpia de product/shared en 3380e3d1 sin la nueva prueba, con dependencias fijadas, pasó 337/337, 28 archivos. No hay migración.
- OpenSpec 1.6.0 validó 44/44. El control de residencia con --change explícito aceptó las seis guías y las 16 carpetas privadas. Pasaron sus 33 pruebas. El constructor 1.0.0 del tag v1.0.0, commit 71b86233, pasó 62/62 en harness-capabilities, adoption y readiness. Incluye adopción interrumpida, recuperación y rollback con originales conservados.
- Dos corridas de npm run project-os:check dieron IN_SYNC, OPSX y deuda sin fallo. Doctor JSON con 14 PASS, 0 FAIL, 2 WARN por el trabajo propio sin confirmar y la sincronización de deuda que el doctor no ejecuta. Se mantienen 13 SKIP de perfiles inactivos, MCP e índices. No hay dependencias nuevas.
- Los 18 enlaces relativos del cambio resolvieron en el árbol activo. El manual rector se localiza desde AGENTS.md y docs/residencia/README.md. La revisión de fuentes y de los archivos destinados a Git no encontró datos privados ni reglas universales nuevas.

## Bloqueo original antes de #435

FAIL del comando compuesto npm run sdd:ready:archive -- --change verify-quote-calculation-parity --run-local. Su primera etapa ejecuta residency:state:check sin pasar --change y encuentra 23 cambios activos, 22 de ellos anteriores. El selector explícito de residencia sí pasa. Se aplazaron el archivo, la sincronización de la spec, la PR y la CI.

Resultado de las dos etapas con el nombre explícito, en el árbol completo y sin modificar cambios ajenos. npm run residency:state:check -- --change verify-quote-calculation-parity dio PASS para guías y privados. project-os readiness-check --target . --phase archive --change verify-quote-calculation-parity --run-local dio 20 PASS, 0 FAIL y 0 excepciones. La causa se corrigió por separado en [#435](https://github.com/IgnacioBarEsp/maca-cotizador/issues/435), integrado en aa21c78a. Se repite la verificación sin apartar los otros expedientes.

El comando conjunto de archivo con selector explícito y --run-local pasó 20/20, sin excepciones. OpenSpec local sincronizó el delta y archivó el expediente. La evidencia remota corresponde a la PR enlazada desde la incidencia.
