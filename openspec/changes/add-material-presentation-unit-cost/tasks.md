# Tareas de add-material-presentation-unit-cost

## 1. Dominio

- [x] 1.1 `material-presentations.ts`: tipos, validación, `purchaseFor` y costo por unidad en centavos.
- [x] 1.2 `Material.presentations` y `RecipeLine.presentationId` opcionales; `recipeLines` usa `purchaseFor`.
- [x] 1.3 Pruebas en `product/shared/test/material-presentations.test.ts`: 2 de 10 a $100 = $20, compatibilidad, redondeo, unidades inválidas, cero, referencia inexistente, desactivar y renombrar.

## 2. Pantalla y persistencia (change posterior)

- [ ] 2.1 Editor A de compras y elección B en la receta.
- [x] 2.0 Mientras tanto, `isRecipeLine` rechaza `presentationId` no nulo (prueba en `dictionary.test.ts`).
- [ ] 2.2 Presentaciones en el diccionario, la sincronización y el Worker; quitar el rechazo de 2.0.
- [ ] 2.3 Presentación en la instantánea de la cotización (`linesFromModel`, `lineFromMaterial`).

## 3. Evidencia

- [x] 3.1 `openspec validate --strict` válido; Vitest y tsc de shared y app en verde.
- [ ] 3.2 Revisión adversarial desde un contexto limpio.

## 4. Archivo

- [ ] 4.1 Gate de archivo, `npm run debt:check`, `project-os:sync` y archivo.
