# TL;DR: los flujos antes que las pantallas

## Intención

Que nadie diseñe una pantalla de la app sin saber a qué tarea pertenece, cuántos toques cuesta y dónde ocurre cada acción. Y que el código avise cuando una pantalla o una acción que borra o mueve dinero queda fuera del mapa.

## Límite

Este change escribe `10-flujos.md` con el mapa, la auditoría y los 5 flujos que más cuestan, y agrega el registro y su prueba en `product/app/src/flows/`. También agrega la skill `flow-design` y una línea en el paso 0 de 08. No cambia ninguna pantalla, texto ni comportamiento de la app.
