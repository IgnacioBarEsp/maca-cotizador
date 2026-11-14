# E-013 — Casos de validación del cálculo

- **Estado:** cinco casos validados al centavo y un caso de diagnóstico documentado.
- **Fecha:** 13 de noviembre de 2026.
- **Issue / Project:** [#24](https://github.com/IgnacioBarEsp/maca-cotizador/issues/24) / [Residencia MACA 2026](https://github.com/users/IgnacioBarEsp/projects/2).
- **Decisión:** [D-030](../03-decisions.md#preguntas-mínimas-a-maca-29-de-septiembre-de-2026).
- **Datos privados:** los casos, sus líneas, precios y la prueba que los corre están en la carpeta privada, que Git ignora (D-031). Esta nota no copia ningún valor de MACA.

## Método

El motor de precios del producto ([E-012](E-012-product-base-and-catalog.md), `product/shared/src/domain/pricing.ts`) se corrió contra la aritmética de la pestaña principal del libro exportado: precio unitario igual a precio del paquete entre piezas, línea igual a cantidad por precio unitario, costo igual a la suma y cada referencia igual al costo por su factor. Se comparan el costo y las tres referencias redondeados al centavo.

| Caso | Fuente | Resultado |
|---|---|---|
| 1 | Cotización del video: líneas leídas de los fotogramas, cotejadas con el costo y las referencias que muestra la pantalla | Costo y referencias iguales al centavo. El precio cobrado se compara y se documenta en privado (D-012) |
| 2 | Cotización cargada en la pestaña principal del libro | Iguales al centavo a los valores guardados del libro |
| 3 a 5 | Tres fichas técnicas que solo usan materiales del cotizador, calculadas con las fórmulas de esa pestaña | Iguales al centavo |
| Diagnóstico | Cotización de la pestaña copia | La hoja da un costo mayor porque una fila toma el precio unitario de otro insumo, y su referencia base usa ×2.5. El producto calcula el costo correcto; la diferencia está documentada en privado |

## Lo que confirma

- **Redondeo (D-044).** Calcular con aritmética exacta y redondear al centavo solo el costo y cada referencia reproduce lo que muestra la hoja. En el caso 1 las referencias salen del costo sin redondear, no del costo mostrado, y el motor hace lo mismo.
- **Factor efectivo (D-012).** Con el precio cobrado del caso 1, el motor calcula el factor efectivo con dos decimales, como lo mostrará la cotización.

## Supuestos

- En las fichas, los rellenos con nombre propio se tratan como «Surtido» a precio por paquete, igual que en el cotizador. MACA lo revisa al cargar el catálogo real.
- Las fichas que usan materiales que el cotizador no tiene, como el pellón, quedaron fuera; su precio se define al cargar el catálogo.
