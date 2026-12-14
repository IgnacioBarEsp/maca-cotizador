# TL;DR: el jardín completo se canjea una sola vez

## Intención
Que una tarjeta llena del Club Florece ([#199](https://github.com/IgnacioBarEsp/maca-cotizador/issues/199)) nunca dé dos regalos: ni con dos toques, ni con dos teléfonos sin conexión que sincronizan después, ni desde dos fichas unidas de la misma persona.

## Límite
Solo dominio en `product/shared` con sus pruebas. Sin pantalla (el diseño es de Antigravity), sin entidad de sync, sin migración, sin despliegue. Sin la entidad `redemption` el servidor aún no rechaza un segundo registro de canje: la garantía de este change es que todos escriben los mismos ids y el merge deja uno por tarjeta. Gate de propose: 13 PASS / 0 FAIL.
