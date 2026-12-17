# Tareas de add-material-presentation-unit-cost

## 1. Dominio

- [x] 1.1 `material-presentations.ts`: tipos, validación, `purchaseFor` y costo por unidad en centavos.
- [x] 1.2 `Material.presentations` y `RecipeLine.presentationId` opcionales; `recipeLines` usa `purchaseFor`.
- [x] 1.3 Pruebas en `product/shared/test/material-presentations.test.ts`: 2 de 10 a $100 = $20, compatibilidad, redondeo, unidades inválidas, cero, referencia inexistente, desactivar y renombrar.

## 2. Persistencia

2.1 aplazada por Ignacio el 17 de diciembre. [A y B](../../../../docs/residencia/descartadas.md) quedan fuera de este cambio.

- [x] 2.0 El corte inicial rechazaba referencias sincronizadas; 2.2 sustituye ese rechazo.
- [x] 2.2 Presentaciones en el diccionario compartido por la sincronización y el Worker; validación en `dictionary.test.ts`.
- [x] 2.3 Presentación en la instantánea de la cotización (`linesFromModel`, `lineFromMaterial`); paridad con la ficha en `quote.test.ts`.

## 3. Evidencia

- [x] 3.1 `openspec validate --strict` válido; Vitest y tsc en verde: shared 317/317, app 1182/1182, server 285/285.
- [x] 3.2 Revisión adversarial desde un contexto limpio.

## 4. Archivo

- [x] 4.1 Verificar deuda y sincronización de perfiles. La compuerta de archivo se ejecuta después de las tareas y antes del archivo.

## 5. Verificación del dominio · 17 de diciembre

- [x] 5.1 Probar el límite exacto de centavos y rechazar el desborde del consumo.
- [x] 5.2 Probar la llegada tardía de la presentación, también a precio igual, sin mutar el original.
- [x] 5.3 Ejecutar las pruebas y revisar de forma independiente el corte.
- [x] 5.4 Antes de activar escrituras comprobar conservación del ID en la app, temporada, Worker y reintentos entre dispositivos. Revisar el contrato de precio ausente frente al cero y los datos de procedencia.

## Evidencia del corte · 17 de diciembre

- Base 26415054, rama `codex/dominio-presentaciones-176`. DoR 13/13, OpenSpec local 43/43 y cuatro enlaces relativos resueltos. Revisión de residencia dirigida al change correcta. Archivos privados ignorados. Sin dependencias nuevas. Implementación de código y pruebas por DeepSeek V4.1 Flash 1214 mediante OpenCode Go.
- Antes de corregir se reprodujeron desborde y precio inválido, referencia ausente, llegada a precio igual, marca histórica sin ID y cantidad negativa inferior a un centavo. Después, 50/50 casos en `test/material-presentations.test.ts` y `test/quote.test.ts` de Shared. Los totales usan el valor exacto y se redondean una vez. La instantánea original queda inmutable incluso si llega la presentación.
- `vitest run` y `tsc --noEmit` locales en Shared 407/407, App 1850/1850 y servidor 304/304. Los tres controles de tipos pasaron. WARN de cancelación de workerd también en la base, documentado en E-038. No se contaron pruebas físicas. El aviso Git de CRLF corresponde a la normalización a LF.
- Revisión independiente de dominio sobre 108 combinaciones. Major original de ID tardío corregido. Dos Minor resueltos con aserción exacta de índice e ID y validación anterior al redondeo. Confirmación independiente de 50 casos y tipos. La tarea 3.2 permanece pendiente para revisar el alcance completo.
- Preparación de #177. DoR 12/13 por dependencia #176 abierta. Los 61 casos de metadatos y paquete v1 y los dos de importación en App están incluidos en los totales. No acreditan persistencia por origen ni reanudación tras renombrar. No se habilitó la carga.
- No archivar este expediente ni habilitar escrituras por este resultado parcial. En este punto quedaban la integración de 5.4 y la revisión completa de las superficies declaradas.

## 6. Adelanto autorizado · 17 de diciembre

- [x] 6.1 Conservar compras y colores al leer, editar, cotizar, alternar temporada y guardar una receta.
- [x] 6.2 Verificar costo pendiente, cero, compra compartida y compra específica de color, selección válida e historial.
- [x] 6.3 Verificar contrato de sincronización, registros anteriores, interrupción, reintento y dos clientes en laboratorio.
- [x] 6.4 Contrastar con v1.17 y verificar ausencia de cambios visibles. Prueba física aplazada por Ignacio.

## Verificación ampliada · 17 de diciembre

- Decisión vigente de Ignacio en [descartadas](../../../../docs/residencia/descartadas.md). El expediente cubre datos y contrato compartido de catálogo. En los controles existentes solo cambian las referencias usadas para el cálculo. Sin editor, selector, flujo, textos, iconos ni estilos nuevos. El HTML v1.17 es la única referencia. Sin producción ni carga real.
- [E-176](../../../../docs/residencia/evidence/E-176-presentaciones.md) registra las revisiones independientes de diseño y código. Los cinco Major y los Minor comunicados quedaron resueltos y revisados de nuevo. La regresión de presupuesto falló antes de corregir el tratamiento de compras pendientes. Al repetir la mezcla de ramos ya se conserva la opción válida.
- PASS en Shared 417 pruebas y App 1856 con TypeScript. Servidor 306 pruebas, 30 archivos. WARN ya conocido de cancelación de workerd en el laboratorio, reproducido en la base. Los datos de procedencia de cada fila de carga corresponden a #177. Una cotización enviada no puede perder la selección por una edición de sus líneas.
- Dos clientes de laboratorio, un acuse perdido, reintento y revisión única de cada registro. Cada cliente calcula 500 centavos por dos unidades del paquete de diez a 2500 centavos. La compra base se fijó en 9900 para detectar sustituciones. La restauración de un respaldo sintético recuperó colores y compras y respetó las bajas en la prueba existente. Sin cambios de D1. Suspender escrituras incompatibles, conservar colas y restaurar el último par compatible si se necesita volver.
- DoR actualizado 13/13, OpenSpec 43/43, revisión de residencia y 16 carpetas privadas ignoradas. Índice de residencia enlazado desde README y AGENTS y acceso directo desde ese índice a los dos documentos nuevos. Revisión de referencias relativas y de la separación entre evidencia, decisiones y trabajo aplazado. Diff sin nuevas dependencias, señales de credenciales ni archivos privados. Avisos de CRLF corresponden a normalización.
- Project OS verificado dos veces sin deriva. 62 pruebas de adopción, capacidades y preparación. Doctor de solo lectura con 14 PASS, 0 FAIL, 2 WARN por cambios propios y sincronización GitHub fuera del doctor y 13 SKIP. Captura de deuda sin candidatos. La prueba física y la medición de paridad completa no se hicieron.
- Server TypeScript pasó después de precisar el tipo del campo de prueba de la cotización. Se repitieron las 53 pruebas de sincronización, envío y respaldo sobre esa versión. Sin cambios de ejecución en la aserción. Control local de 96 enlaces resueltos.
- Ignacio autorizó el trabajo de #176 y #177 en el laboratorio con insumos y precios ficticios. La aprobación para cargar datos reales queda fuera de esta autorización.
- Los campos de compra no introducen datos de clientas ni cambian la retención. El respaldo cifrado recupera opciones sintéticas sin reactivar registros eliminados. Se excluyen libros, medios y mapeos privados.
