# Diseño

## Decisión

P-15 A′, elegida por el orquestador (galería 11): la suma arriba y el total al final, en grande.

```
        Envío · 12 de diciembre · Mañana
   Ramo · $800.00
   Envío · $150.00
   Total                       $950.00
   Pagado · $400.00     Saldo · $550.00
```

- **Una sola fuente.** Las dos líneas salen de la proyección pública (`items`, `shipping`) y de `receiptBreakdownLines`, así que la tarjeta, el PNG y el texto no pueden decir cosas distintas.
- **Cuándo aparecen.** Solo en `modality === 'envio'` con `shippingCents > 0` y `itemsCents + shippingCents === totalCents`. La última condición evita imprimir una suma que no cuadre si un registro viejo o dañado trae cifras distintas; entonces se ve el total solo, como hoy.
- **Lo que se puede compartir.** El monto del ramo y el costo del envío son lo que paga la clienta; no están en la lista de lo que el comprobante excluye (costos internos, receta, teléfono, quien recibe, dirección). La receta y los costos siguen fuera: lo comprueban las pruebas centinela.
- **Letra grande.** Cada línea usa espacios que no se parten alrededor del «·», como «Costo de envío · $…» en el detalle (P-12), así que la cifra no queda sola en otra línea al 200 %.
- **Diez reglas de 08.** El total sigue siendo la cifra protagonista, sobre el papel y sin panel dorado; cada cifra va con su nombre; no hay pieza nueva, solo `Body` y el `AmountPanel plain` existente; la acción del pie no cambia. F-09 no cambia de pasos ni de toques.

## Pruebas que fallan antes del cambio

- `receipt.test.ts`: la lista de campos permitidos ahora incluye `items` y `shipping`; la suma en el texto en el orden Ramo, Envío, Total, Pagado, Saldo; recolección y envío sin costo sin las líneas; cifras que no cuadran sin las líneas; centinelas.
- `OrdersComponents.test.ts`: la tarjeta renderizada pone «Ramo · $8.00» y «Envío · $2.00» antes de «$10.00», y no las pone en recolección ni en envío sin costo.

## Evidencia local

Ver [E-071](../../../docs/residencia/evidence/E-071-receipt-shipping-breakdown-p15.md).

## Pendiente

- Crítica externa de Codex sobre esta versión (la consigue el orquestador antes de fusionar).
- Capturas de Edge a 360 × 800, 320 × 560 y con el texto al 200 %: esta sesión no tiene navegador para la app.
- Revisión adversarial de las dos mitades desde un contexto limpio.
- Issue de P-15 y el gate `sdd:ready:propose`, que usa GraphQL.

## Rollback

Revertir el commit. No hay datos ni esquema que recuperar: los campos nuevos solo existen en la proyección en memoria.
