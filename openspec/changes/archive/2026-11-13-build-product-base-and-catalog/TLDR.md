# TL;DR — Base del producto y catálogo

## Intención

Poner el primer código de producto: la base que usan todos los bloques siguientes (almacén cifrado, vínculo, bloqueo, sincronización y validación del diccionario) y el catálogo de materiales, adicionales y modelos con su importación (#40 a #43).

## Enfoque

- **Portar, no reescribir:** protocolo, Worker y adaptadores del spike del ADR-001, con las diferencias de la sección 8 del modelo de datos.
- **Una sola regla de datos:** el Worker y la app validan con el mismo diccionario en `product/shared`.
- **Cálculo exacto:** aritmética racional en centavos; los criterios CA-CAT-01 a CA-CAT-07 están probados.
- **Proporcional (D-043):** navegación propia sin router, importación como pantalla de la app y CI de producto en cada PR.

## Límite

No despliega nada ni carga datos reales. El cotizador, los pedidos, la prueba en el S21 con dos dispositivos reales y la carga del catálogo real quedan para sus bloques.
