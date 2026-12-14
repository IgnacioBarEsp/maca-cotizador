# Tarea para Gemini · crítica de la ronda 1 de P-37 (#353)

Eres crítica externa de diseño de una app móvil (Expo, 360 × 800) para floristas no técnicas en México. Todo dato de las imágenes es ficticio. No abras carpetas ni archivos que no estén en esta lista y no busques otros.

## Imágenes adjuntas

Ronda 1, prototipos con los tokens y letras de la app: `ronda1-A-editor-360.png`, `ronda1-A-card-360.png`, `ronda1-A-pedidos-360.png`, `ronda1-B-editor-360.png`, `ronda1-B-card-360.png`, `ronda1-B-pedidos-360.png`, `ronda1-C-editor-360.png`, `ronda1-C-pedidos-360.png`.
Ya programada (A), capturas reales: `despues-editor-360.png`, `despues-pedidos-apartar-un-pedido.png`, `despues-aceptadas-desde-pedidos.png`, `despues-pedidos-apartar-texto-200.png`.

## El problema (tu recorrido AG-353, Sev 4)

1. Desde una cotización pendiente no hay un botón principal para seguir hacia enviar y apartar el pedido.
2. En Pedidos no se ve cómo nace un pedido. Un pedido nace de una cotización aceptada.

## Las variantes

- **A el paso a lo ancho (elegida).** El pie del editor es un botón de contorno a lo ancho, «Ver la cotización para enviar». La cotización por responder sigue con «Ya aceptó» y, después, «Apartar el pedido», con «Deshacer». En Pedidos, después de la agenda, la fila en serif «Apartar un pedido ›» con «2 cotizaciones aceptadas sin pedido». Abre las aceptadas sin pedido y vuelve con ‹ Pedidos.
- **B aceptar y apartar.** «Ya aceptó: apartar el pedido» en un toque, y «+ Apartar un pedido» al final de la agenda.
- **C pie con estado.** «Borrador · Para …» y «Enviar» lleno en el editor, sin vista previa. «+» junto a «Hoy» que abre una hoja con las aceptadas.

Reglas de la casa: crema plana sin cajas; un botón lleno solo en una pantalla de utilidad; «+» solo para agregar una fila igual; una hoja sirve para capturar de 2 a 4 datos, no para navegar; deshacer antes que confirmar; objetivo táctil de 48 px y texto legible al 200 %.

## Lo que pido

1. ¿Qué variante resuelve mejor los dos Sev 4 para una florista en su primer uso? Puedes proponer una mezcla.
2. Hallazgos sobre A ya programada, clasificados como Blocker, Major, Minor o Question, con la imagen donde se ven.
3. ¿Qué hacen las mejores apps de servicios y agenda (Square, Fresha, Shopify POS u otras) para pasar de una propuesta aceptada a una reserva?

Responde en español, en menos de 400 palabras.

## Reglas de entrega (orquestador)
- Abre solo los archivos de esta carpeta `docs/residencia/ux/propuestas/apartar-353/`. No abras ninguna otra imagen ni `docs/residencia/private/`.
- Escribe tu crítica en `docs/residencia/ux/propuestas/apartar-353/INFORME-AG-370.md`. No hagas commit.
