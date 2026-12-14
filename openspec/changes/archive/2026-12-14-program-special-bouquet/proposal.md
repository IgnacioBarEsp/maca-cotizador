## Why

[#49](https://github.com/IgnacioBarEsp/maca-cotizador/issues/49) pide armar un ramo que no está en el catálogo. Hoy «Ramo especial» dice «Muy pronto» y la florista tiene que partir de un ramo parecido y cambiarle todo. [P-09](../../../../docs/residencia/ux/propuestas/P-09/README.md) eligió la variante A por delegación: una lista de flores e insumos con − y +, el precio que suma en el pie y «Seguir» al editor. Va encima de [program-quote-by-budget](../program-quote-by-budget/proposal.md) (#48).

## What Changes

- «Ramo especial» se enciende en Cotizar. Abre una lista de flores e insumos activos con buscador; cada fila tiene − y +. El pie suma el precio al 100 % y «Seguir» abre el editor.
- Desde «Por presupuesto», «Armar uno desde cero» abre la misma lista con el monto: el pie dice «Quedan $X», «Justo en $X» o «Te pasas $X».
- La cotización se guarda con `entry: 'cero'`, sin ramo (`modelId` vacío), título «Ramo especial», ligada al 100 % y con `budgetCents` si vino de un presupuesto.
- La tarjeta lleva la lista de flores y follaje con cantidades, sin costos ni insumos. La florista puede cambiarla antes de enviar con «Cambiar la lista de flores».
- F-03 entra en `flows/registry.ts` y `10-flujos.md`.
- Ajuste menor del editor: la ganancia topa su tamaño en 1.2× para que el precio final siga siendo la cifra principal al 200 %.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `product-quoting`: cotizar un ramo especial.
- `product-experience`: «Ramo especial» deja de decir «Muy pronto».

## Impact

- App: `quote/repository.ts`, `ui/SpecialScreen.tsx` (nueva), `ui/BudgetScreen.tsx`, `ui/QuoteFlow.tsx`, `ui/QuoteShareScreen.tsx`, `ui/kit.tsx` (`Stepper allowZero`), `shell/Root.tsx`, `flows/registry.ts`.
- Sin cambios en Shared, el Worker, el diccionario, el protocolo ni dependencias: `entry: 'cero'`, `modelId` nulo y `shareDescription` ya existían.
- Fuera: foto de referencia (#92) y cargos libres.
- Rollback: revertir los commits. Una cotización `cero` sin ramo sigue siendo válida para la app anterior.
