# TL;DR: la revisión del paquete ya no falla sin motivo

## Intención
Que preparar el paquete de la landing falle solo cuando un estilo cambia de verdad (#688). La revisión daba una falsa alarma con las tarjetas que esperan fuera de la pantalla. Por leer a media transición, también dejaba pasar diferencias reales de opacidad y de color.

## Límite
Cambia cómo lee los estilos `landing/empaquetar.mjs`. La página, sus estilos, los casos que se revisan y lo publicado siguen igual.
