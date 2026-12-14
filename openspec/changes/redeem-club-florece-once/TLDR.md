# TL;DR: el jardín completo se canjea una sola vez

## Intención
Que una tarjeta llena del Club Florece ([#199](https://github.com/IgnacioBarEsp/maca-cotizador/issues/199)) nunca dé dos regalos: ni con dos toques, ni con dos teléfonos sin conexión que sincronizan después.

## Límite
Solo dominio en `product/shared` con sus pruebas. Sin pantalla (el diseño es de Antigravity), sin entidad de sync, sin migración, sin despliegue. El gate `sdd:ready:propose -- --issue 199` falla porque el issue aún no tiene el bloque `project-os-readiness:pre-propose`; el borrador está en el informe para que Orquestador lo pegue.
