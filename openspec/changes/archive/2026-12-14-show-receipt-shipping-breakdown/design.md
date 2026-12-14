# Diseño

## Decisión

P-15 A′, elegida por el orquestador (galería 11): la suma arriba y el total al final, en grande.

```
        Envío · 12 de diciembre · Mañana
   Ramo                        $800.00
   Envío                       $150.00
   Total                       $950.00
   Pagado · $400.00     Saldo · $550.00
```

El texto compartido dice «Ramo · $800.00», «Envío · $150.00» y «Total · $950.00», una línea cada uno.

- **Una sola fuente.** Las dos líneas salen de la proyección pública (`items`, `shipping`) y de `receiptBreakdownLines`, así que la tarjeta, el PNG y el texto no pueden decir cosas distintas.
- **Cuándo aparecen.** Solo en `modality === 'envio'` con `shippingCents > 0` y `itemsCents + shippingCents === totalCents`. La última condición evita imprimir una suma que no cuadre si un registro viejo o dañado trae cifras distintas; entonces se ve el total solo, como hoy.
- **Lo que se puede compartir.** El monto del ramo y el costo del envío son lo que paga la clienta; no están en la lista de lo que el comprobante excluye (costos internos, receta, teléfono, quien recibe, dirección). La receta y los costos siguen fuera: lo comprueban las pruebas centinela.
- **Fila de dos columnas.** En la tarjeta (y en el PNG) cada línea es una fila: la etiqueta a la izquierda y el monto a la derecha, alineado con el del total (`fa5f53c`), así que se lee como una suma. La fila se envuelve (`flexWrap`), así que con el texto al 200 % el monto baja entero a la línea siguiente en vez de partirse. El «·» queda solo en el texto compartido.
- **Etiquetas.** «Ramo» y «Envío» van con la letra chica y gris de «Total» (`Body muted`, `type.small`) y comparten su línea base, para que los sumandos no se vean más fuertes que el resultado (Minor 3 de la revisión adversarial). Lo fija `designContract.test.ts`.
- **Diez reglas de 08.** El total sigue siendo la cifra protagonista, sobre el papel y sin panel dorado; cada cifra va con su nombre; no hay pieza nueva, solo `Body` y el `AmountPanel plain` existente; la acción del pie no cambia. F-09 no cambia de pasos ni de toques.

## Pruebas que fallan antes del cambio

- `receipt.test.ts`: la lista de campos permitidos ahora incluye `items` y `shipping`; la suma en el texto en el orden Ramo, Envío, Total, Pagado, Saldo; recolección y envío sin costo sin las líneas; cifras que no cuadran sin las líneas; centinelas.
- `OrdersComponents.test.ts`: la tarjeta renderizada pone «Ramo» con $8.00 y «Envío» con $2.00 antes de «$10.00», y no las pone en recolección ni en envío sin costo.
- Después de la revisión adversarial: `receipt.test.ts` comprueba que una recolección con costo de envío que cuadra no muestra la suma (falla si se quita `order.modality !== 'envio'`), y `designContract.test.ts` que las etiquetas usan la letra de «Total» (falla con `<Body>{label}</Body>`).

## Evidencia local

Ver [E-071](../../../../docs/residencia/evidence/E-071-receipt-shipping-breakdown-p15.md).

## Pendiente

- Crítica externa de Codex sobre esta versión (la consigue el orquestador antes de fusionar).
- Capturas de Edge a 360 × 800, 320 × 560 y con el texto al 200 %, y un envío con costo en `scripts/test-order-receipt.mjs` (Minor 5 de la revisión): la nube no tiene navegador para la app.
- Con las capturas: `visual-check-when-configured`, `responsive-check-when-configured` y `ground-truth-comparison` en `readiness.json`, el gate de archivo y el archivo.
- Hecho: la revisión adversarial (0 Blocker, 0 Major; ver E-071) y el issue [#281](https://github.com/IgnacioBarEsp/maca-cotizador/issues/281). El gate `sdd:ready:propose` no corre en la nube: usa GraphQL.

## Rollback

Revertir el PR. No hay datos ni esquema que recuperar: los campos nuevos solo existen en la proyección en memoria.
