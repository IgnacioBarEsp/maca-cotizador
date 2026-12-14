# Línea base de program-quote-by-budget

Leído en `nube/p11-pantallas` (45504288) con el diseño de `nube/p09-diseno` (affe474) fusionado.

- `HomeScreen` ya enciende cada puerta por separado con `availableWays`; sin manejador, la fila dice «Muy pronto».
- `budgetCents` ya está en el diccionario de `quote` (`opt(integer(0))`) y en `FROZEN_AFTER_SEND`. La app no lo leía ni lo guardaba.
- `totals()` da un precio por factor de la regla; las promociones llevan `isPromo`. `checkFinalPrice` toma el más bajo de todos, promociones incluidas.
- `editDraft` con `finalPriceCents` deja el precio fijo y anota el 100 % de ese momento; `changedPriceSuggestion` avisa cuando el 100 % cambia.
- No había función para «qué ramos entran» ni para «último precio cobrado».
- CA-COT-05, D-012 y HU-04 pedían que el monto quedara entre la referencia mínima y la base; P-09 los corrige.
- `product-experience` pedía «Muy pronto» en «Por presupuesto» y «Ramo especial».
