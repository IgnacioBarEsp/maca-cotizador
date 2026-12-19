# Guardados web estables ante refresh y sync · #574

19 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/574) · [PR #582](https://github.com/IgnacioBarEsp/maca-cotizador/pull/582) · [Recorridos](../ux/10-flujos.md) · [Preferencias](E-548-preferencias-web.md)

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | HTML v1.17, único diseño aprobado. Este cambio no agrega pantallas: corrige cuándo se guarda y qué botones se muestran. |
| Huecos | Sin permiso de pedidos no aparecen cobrar, liquidar, siguiente paso, entregar, corregir, cancelar, revertir ni confirmar Apartar; la agenda sigue a la vista. |
| Alcance | El aviso de permiso y «Cambio guardado, recargando…» aparecen junto a la acción que los causó, sin hojas nuevas. |
| Símbolo | Sin iconos nuevos; los botones ocultos no dejan huecos en la fila. |
| Familia | Textos y estilos de aviso de v1.17. |

## Resultado

- Todos los guardados web del taller pasan por un guard estable con permiso por familia: clienta y cotización sin permiso extra; pedidos y pagos con el permiso de pedidos; catálogo con el permiso de catálogo; las lecturas no piden permiso de escritura.
- Un refresh o una sync a mitad de un guardado ya no lo pierde ni lo reporta como fallido. Nada se marca como fallido después de encolarlo.
- La carga de Fechas que cruza un refresh termina en la pantalla abierta y no se descarta.
- Un catálogo nuevo a mitad de la pantalla no remonta Pedidos ni Clientas y conserva su estado.
- Favorito y receta se guardan aunque un refresh llegue a mitad.
- Con la sesión cerrada o cambiada, la fase bloqueada o frase, o el PIN puesto, la escritura se rechaza antes de encolar.
- Si el permiso de pedidos se retira entre abrir y guardar, sale el aviso «No tienes permiso para pedidos y pagos. Pide a una administradora que te lo active.» y la agenda se conserva.
- Si falla la relectura tras cobrar, la fila queda optimista con «Cambio guardado, recargando…» y sus acciones desactivadas: no se puede cobrar dos veces.
- Apartar y el folio de reserva muestran lo guardado y liberan el estado ocupado aunque una sync cruce el guardado.

## Pruebas

- App: `npx vitest run` con 2532 pruebas en verde, y `npx tsc --noEmit` en app y shared, tras fusionar main con #548.
- Pruebas de cableado con un `ctx` nuevo a mitad de cada guardado: pedido, ramo, favorito, hoja, material, receta, Apartar, Fechas y Compras. Incluyen negativas de permiso por familia y del rechazo en fases bloqueada o frase.

## Recorrido web

Paquete de laboratorio 574-web-3, recorrido completo de `test-workshop-quote-117.mjs` con fechas, adicionales, ventas, compras, reserva y preferencias.

| Navegador | Resultado |
|---|---|
| Edge 1366 × 850 | PASS |
| WebKit 390 × 844 | PASS |
| WebKit con texto al 200 % | PASS. Antes de este cambio fallaba de forma intermitente al guardar borradores, pagos y compras. |
| WebKit bajo carga, 3 corridas seguidas | PASS en las 3 |

## Revisión

- Revisión independiente de la PR #582: 0 Blocker, 2 Major y 7 Minor, todos corregidos en la vuelta 3.
- Re-revisión de 5a6ba1e1..e77f291f: 0 Blocker, 0 Major y 6 Minor. El Minor 1 (el PIN no frenaba escrituras en vuelo) quedó corregido.
- Minors anotados para después:
  - si también falla la carga con `keepOnError`, la fila sigue «recargando» hasta tocar Actualizar;
  - un error que no es de permiso conserva la agenda, y reintentar repite «El pedido cambió» hasta la siguiente recarga;
  - en Ramos, el rechazo por permiso de catálogo muestra el error genérico;
  - falta una prueba de QuoteDesk117 que conserve la revisión con un `ctx` nuevo.

## Vuelta atrás

Revertir la PR. El cambio es solo de la app: no toca el protocolo, el Worker ni la base de datos.
