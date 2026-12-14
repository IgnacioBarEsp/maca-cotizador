# Línea base de program-special-bouquet

Leído en `nube/48-presupuesto` (381809b4) con 76ac84cc fusionado.

- El diccionario de `quote` ya acepta `entry: 'cero'`, `modelId` nulo y `shareDescription` hasta 500 caracteres.
- `HomeScreen` enciende cada puerta con `availableWays`; «Ramo especial» no tenía manejador y decía «Muy pronto».
- `lineFromMaterial` y `storedNumbers` ya calculan líneas y precios sin ramo.
- La tarjeta toma la descripción del ramo; sin ramo salía solo con el título y el total.
- `Stepper` no bajaba de la cantidad mínima: no había forma de quitar una flor de la lista con −.
- «Por presupuesto» ya decía «Armar uno desde cero» solo en el diseño; el código no lo tenía.
- `product-experience` pedía «Muy pronto» en «Ramo especial».
