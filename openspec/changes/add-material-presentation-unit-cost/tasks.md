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
