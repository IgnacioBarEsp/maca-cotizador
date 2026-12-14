# Diseño

## Decisión

P-27 C2 (ronda 2, por delegación a partir de C), en `docs/residencia/ux/propuestas/resultados-66-ronda1.md`. Prototipo y capturas viven en la rama `ux/resultados-ronda1`; al fusionarla quedan enlazables.

- Temporada como fila editable con hoja corta (check); «Otra» pide «Entregas desde» y «Hasta».
- Cifra grande «$41,850 · 22 pedidos» bajo la temporada; «Además, $3,200 en 2 por apartar» como primera fila de estado.
- Tres `h2`: «¿Cuánto vendí?», «¿Cómo van los pedidos?», «¿Cuántas cotizaciones se aceptaron?».
- Cinco filas de estado con «›» hacia Pedidos filtrado; lectura de pantalla: «Además, $3,200.00 en 2 por apartar, ver pedidos».
- «19 de 31 enviadas»; porcentaje solo con 10 o más.
- Sin pie de fechas; divisores solo con 4 filas o más; el año se muestra si la temporada es de otro año; vacío: «Sin pedidos en estas fechas». Con texto al 200 % la temporada y sus fechas se apilan.
- Sin tiempo de cotizar (D-052).

## Dominio

`readSeasonReport(orders, quotes, season, today)` es pura: devuelve fechas, `soldCents` y `toReserveCents` en `bigint`, conteos por grupo y cotizaciones. Anular un pago no mueve al pedido de grupo; la conversión se mide sobre las enviadas en el rango local.

## Pendiente

- Pantalla, entrada en Pedidos, F-19 y `registry.ts`.
- Filtro de Pedidos por estado y temporada (vista nueva; más alcance que A y B).
- Registrar C2 en la galería `11-galeria.md`.
- Capturas a 360 × 800, 320 × 560 y 200 %; revisión adversarial de código y diseño.

## Rollback

Revertir el PR. Nada se guarda: el reporte se calcula en memoria.
