# TL;DR: la clienta borrada y «Ya lo capturé»

## Intención
Cerrar lo que [#262](https://github.com/IgnacioBarEsp/maca-cotizador/issues/262) dejó fuera: una cotización nunca apunta a una clienta borrada (m5), y una fila de «Se perdió al restaurar tu cuenta» se puede quitar sin borrar la copia («Ya lo capturé», [P-19 B](../../../../docs/residencia/ux/11-galeria.md)).

## Límite
Sin migración, sin dependencias y sin cambio de protocolo. El Worker hace una lectura más al enviar una cotización. Capturas en Edge, lector de pantalla y crítica externa de P-19 quedan para la PC. Sin PR, fusión, archivo ni despliegue en este trabajo: lo hace Orquestador.
