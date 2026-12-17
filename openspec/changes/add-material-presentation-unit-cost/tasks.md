# Tareas de add-material-presentation-unit-cost

## 1. Dominio

- [x] 1.1 `material-presentations.ts`: tipos, validación, `purchaseFor` y costo por unidad en centavos.
- [x] 1.2 `Material.presentations` y `RecipeLine.presentationId` opcionales; `recipeLines` usa `purchaseFor`.
- [x] 1.3 Pruebas en `product/shared/test/material-presentations.test.ts`: 2 de 10 a $100 = $20, compatibilidad, redondeo, unidades inválidas, cero, referencia inexistente, desactivar y renombrar.

## 2. Pantalla y persistencia

- [ ] 2.1 Editor A de compras y elección B en la receta.
- [x] 2.0 El corte inicial rechazaba referencias sincronizadas; 2.2 sustituye ese rechazo.
- [x] 2.2 Presentaciones en el diccionario compartido por la sincronización y el Worker; validación en `dictionary.test.ts`.
- [x] 2.3 Presentación en la instantánea de la cotización (`linesFromModel`, `lineFromMaterial`); paridad con la ficha en `quote.test.ts`.

## 3. Evidencia

- [x] 3.1 `openspec validate --strict` válido; Vitest y tsc en verde: shared 317/317, app 1182/1182, server 285/285.
- [ ] 3.2 Revisión adversarial desde un contexto limpio.

## 4. Archivo

- [ ] 4.1 Gate de archivo, `npm run debt:check`, `project-os:sync` y archivo.

## 5. Verificación del dominio · 17 de diciembre

- [x] 5.1 Probar el límite exacto de centavos y rechazar el desborde del consumo.
- [x] 5.2 Probar la llegada tardía de la presentación, también a precio igual, sin mutar el original.
- [x] 5.3 Ejecutar las pruebas y revisar de forma independiente el corte.
- [ ] 5.4 Antes de activar escrituras comprobar conservación del ID en la app, temporada, Worker y reintentos entre dispositivos. Revisar el contrato de precio ausente frente al cero y los datos de procedencia.

## Evidencia del corte · 17 de diciembre

- Base 26415054, rama `codex/dominio-presentaciones-176`. DoR 13/13, OpenSpec local 43/43 y cuatro enlaces relativos resueltos. Revisión de residencia dirigida al change correcta. Archivos privados ignorados. Sin dependencias nuevas. Implementación de código y pruebas por DeepSeek V4.1 Flash 1214 mediante OpenCode Go.
- Antes de corregir se reprodujeron desborde y precio inválido, referencia ausente, llegada a precio igual, marca histórica sin ID y cantidad negativa inferior a un centavo. Después, 50/50 casos en `test/material-presentations.test.ts` y `test/quote.test.ts` de Shared. Los totales usan el valor exacto y se redondean una vez. La instantánea original queda inmutable incluso si llega la presentación.
- `vitest run` y `tsc --noEmit` locales en Shared 407/407, App 1850/1850 y servidor 304/304. Los tres controles de tipos pasaron. WARN de cancelación de workerd también en la base, documentado en E-038. No se contaron pruebas físicas. El aviso Git de CRLF corresponde a la normalización a LF.
- Revisión independiente de dominio sobre 108 combinaciones. Major original de ID tardío corregido. Dos Minor resueltos con aserción exacta de índice e ID y validación anterior al redondeo. Confirmación independiente de 50 casos y tipos. La tarea 3.2 permanece pendiente para revisar el alcance completo.
- Preparación de #177. DoR 12/13 por dependencia #176 abierta. Los 61 casos de metadatos y paquete v1 y los dos de importación en App están incluidos en los totales. No acreditan persistencia por origen ni reanudación tras renombrar. No se habilitó la carga.
- No archivar este expediente ni habilitar escrituras por este resultado parcial. Quedan la tarea 2.1, la integración de 5.4 y la revisión completa de las superficies declaradas.
