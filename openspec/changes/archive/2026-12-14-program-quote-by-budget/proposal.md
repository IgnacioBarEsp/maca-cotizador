## Why

[#48](https://github.com/IgnacioBarEsp/maca-cotizador/issues/48) pide cotizar desde el monto que tiene la clienta. Hoy «Por presupuesto» dice «Muy pronto» y la florista elige a ojo en la cuadrícula, abre cada ramo y escribe el monto. La propuesta de diseño [P-09](../../../../docs/residencia/ux/propuestas/P-09/README.md) eligió la variante A por delegación: cada puerta tiene su lista y las dos terminan en «Ajustar la cotización». #49 (Ramo especial) va en un cambio aparte.

## What Changes

- «Por presupuesto» se enciende en Cotizar. Abre con el monto vacío y el teclado abierto; debajo salen los ramos y tamaños que entran, del más cercano al más lejano, con «ganas» y el último precio cobrado en una línea.
- **Entra** un ramo si el monto alcanza su precio más bajo de la regla **sin promociones**; también entran los que al 100 % quedan por debajo. **Se cobra** el monto o el 100 %, lo que sea menor. `checkFinalPrice` no cambia.
- Si ninguno entra, salen los 3 más cercanos y el editor abre al 100 % con «te pasas», que baja al quitar flores. «Armar uno desde cero» espera a #49.
- El borrador guarda `budgetCents` (ya existía en el diccionario y se congela al enviar). «Hacer otra versión» lo conserva. El editor dice «Presupuesto $900.00» y calla «El precio al 100 % cambió a…» mientras cobra el monto.
- F-04 entra en `flows/registry.ts` y `10-flujos.md`. Se corrigen CA-COT-05, D-012 y HU-04, que pedían que el monto no pasara del 100 %.

## Capabilities

### New Capabilities

- Ninguna.

### Modified Capabilities

- `product-quoting`: cotizar por presupuesto.
- `product-experience`: «Por presupuesto» deja de decir «Muy pronto»; «Ramo especial» sigue igual.

## Impact

- App: `quote/repository.ts`, `ui/BudgetScreen.tsx` (nueva), `ui/QuoteFlow.tsx`, `shell/Root.tsx`, `flows/registry.ts`.
- Shared: `domain/budget.ts` (nuevo, puro).
- Sin cambios en el Worker, el diccionario, el protocolo ni dependencias.
- Rollback: revertir los commits. Una cotización con `budgetCents` sigue siendo válida para la app anterior, que lo ignora.
