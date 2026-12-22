## Why

MACA no tiene dónde ver «¿cómo me fue en febrero?». Los pedidos y las cotizaciones existen, pero ninguna pantalla los resume por temporada, y el capítulo de resultados de la tesis necesita esas cifras. D-052 cancela el cronometraje: la pantalla no mide tiempo de cotizar.

Issue: [#66](https://github.com/IgnacioBarEsp/maca-cotizador/issues/66). Diseño: P-27, variante C2 (ronda 2), en `docs/residencia/ux/propuestas/resultados-66-ronda1.md` (rama `ux/resultados-ronda1`, aún sin fusionar).

## What Changes

- Función de dominio `readSeasonReport` (hecha, con pruebas): para San Valentín, Día de las Madres u «Otra» (rango), cuenta los pedidos por fecha de entrega y estado actual, suma vendido (desde Apartado, sin cancelados ni práctica), suma lo por apartar aparte y cuenta cotizaciones enviadas y aceptadas; el porcentaje solo con 10 o más enviadas.
- Pantalla C2: temporada como fila editable con hoja corta, cifra grande de vendido, tres preguntas (`h2`), cinco filas de estado que llevan a Pedidos, y «19 de 31 enviadas».
- Entrada: fila «Resultados de la temporada ›» en Pedidos (F-19, 2 toques).

## Supuestos (MACA puede corregirlos)

- «Vendido» cuenta desde Apartado; lo Por apartar va aparte. Si MACA prefiere solo lo pagado, cambia un criterio, no la estructura.
- Los 7 estados de pedido se leen en 5 filas: Por apartar, Apartados, En preparación (producción, listo, en camino), Entregados, Cancelados.

## Non-goals

- Tiempos de cotizar y cronómetro (D-052).
- Precios de temporada y otros reportes.
- Cambiar los supuestos de arriba sin que MACA lo pida.

## Capabilities

### New Capabilities

- `season-results`: resumen de temporada para la florista.

## Impact

`product/shared/src/domain/season-report.ts` (+ prueba), `product/shared/src/index.ts`; después una pantalla en `product/app/src/ui`, la entrada en `OrdersScreen.tsx`, F-19 en `10-flujos.md` y `registry.ts`. Sin esquema, sincronización, Worker ni dependencias nuevas. Revertir el PR basta como rollback.
