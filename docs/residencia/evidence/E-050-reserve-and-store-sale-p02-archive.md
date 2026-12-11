# E-050 — Apartar y Venta en tienda P-02 A

El 10 de diciembre de 2026 se cerró el [cambio #238](../../../openspec/changes/archive/2026-12-11-redesign-reserve-and-store-sale/design.md#evidencia-local). Los recorridos de Apartar y Venta en tienda se repitieron en Edge a 360 × 800 y 320 × 560 con un catálogo ficticio. La revisión web sigue el alcance de [E-037](E-037-house-notices-cards-and-pills.md) y [E-039](E-039-app-soul-foundations.md).

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Revisión visual | PASS · Edge | Se cotejaron las capturas de implementación con la estructura A, los tokens y los patrones de 08 tras el triaje de diseño de Gemma y la revisión independiente 2. |
| Elegido por delegación | P-02 A | [P-02](../ux/11-galeria.md#pantallas), registrada por el orquestador tras las críticas de Gemma y GLM. La fecha de entrega llega vacía y es obligatoria, el anticipo se lee junto al total y la venta en tienda se registra pagada y entregada con una sola acción. |
| Huecos y distancia | PASS | La fecha queda arriba, el anticipo junto al total y la acción inmediatamente debajo del formulario. En mostrador, el total precede al pago y la entrega. Con texto al 200 % la acción de venta sigue en el primer encuadre. |
| Alcance de los patrones | PASS · con Minor aceptado | Campo de fecha compartido, fila con check para elegir la forma, aviso de la casa y una acción de contorno por pantalla. «Continuar sin anticipo» queda junto a «Confirmar pedido» (MI-4, ver abajo). |
| Símbolos | PASS | El check señala una opción elegida y se reserva a la forma de pago. «Ya entregado» expresa el estado con palabras. |
| Familia | PASS | Crema plana, título y cifra en serif, datos en sans, subrayado para lo editable y contorno en tinta, como Clientes y Precios. |
| Teclado, foco, nombres y roles | PASS · Edge | Tabulación, Enter, Espacio y Escape. El grupo «Forma de pago» se recorre con flechas y solo una sección opcional queda abierta. El foco vuelve al control de origen. |
| Texto ampliado | PASS · Edge | Con 320 × 560 y texto simulado al 200 %, incluidos los encabezados, «Sin anticipo» queda a 20 px del borde y la etiqueta de regreso se parte en dos líneas sin recortarse. |
| Estados y conectividad | PASS · Edge | Fecha vacía, fecha pasada, guardado en curso, fallo y reintento. La venta usual guardó sin red y el pedido conserva «Por guardar en tu cuenta» mientras tenga transiciones en la cola. |
| Lector de pantalla y Galaxy S21 | SKIP | La escucha de anuncios y la prueba física quedan para el lote de APK, según E-037 y E-039. |
| Pruebas de regresión | PASS | Vitest, 622 pruebas en 56 archivos, y 9 pruebas de scripts. TypeScript sin errores. Recorridos de conversión, detalle y comprobante en Edge. Worker local con la suite de pedidos. |

## Revisiones adversariales

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Código, CX-P02r sobre `5ae5dbc` | 1 Blocker, 2 Major, 4 Minor, 1 Question | Corregidos en `21def00`. B1: una venta interrumpida se retoma tras reiniciar en lugar de duplicar el pago. M1: la fecha mostrada y la guardada coinciden tras salir del campo. M2: el pedido conserva el aviso de pendiente con transiciones en cola. Los Minor de margen, flechas, sección única y cobertura del recorrido quedaron corregidos. La Question de medianoche se respondió en el diseño. |
| Diseño, triaje Gemma-P02d | 1 Blocker, 2 Major, 1 Minor propuestos | El orquestador bajó el Blocker a Minor y rechazó los Major y el Minor con medición. Su hallazgo propio, fechas pasadas aceptadas, se corrigió en `21def00`. |
| Independiente 2 sobre `21def00` | 0 Blocker, 1 Major, 5 Minor, 2 Question | MA-1 corregido en `a6d1e44`: solo se retoma una venta de mostrador marcada hoy por este teléfono, así que un pedido pagado del flujo anterior sigue en la agenda. MI-1, MI-2 y MI-5 corregidos. Q-1 y Q-2 respondidas en el diseño. |

**Minor aceptados.** MI-3, la fila informativa «Pago recibido · Todo» y «Ya entregado» que repite el botón, y MI-4, «Continuar sin anticipo» junto a «Confirmar pedido», quedan abiertos. Resolverlos cambia lo que muestra la variante P-02 A o dónde vive una acción (regla 9), y el protocolo 08 pide elegir una variante para eso. Quedan para una ronda de diseño de P-02 en la galería.

Las capturas de la revisión se conservaron en el lote privado de P-02. Ninguna corrección cambia el Worker ni el diccionario de datos.
