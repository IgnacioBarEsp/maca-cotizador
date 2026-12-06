# Evidencia de las luces en toda la landing

Revisión local de [#195](https://github.com/IgnacioBarEsp/maca-cotizador/issues/195). Se llena mientras avanzan las tareas; nada de lo que falta cuenta como PASS.

## Diseño elegido

Ignacio eligió en siete rondas, el 5 y el 6 de diciembre de 2026. La última elección, en el chat del 6 de diciembre, fue «Boton Zzz que solo aparece cuando estas en el modo noche». El prototipo, las capturas, las críticas de Codex y las pruebas en frío están en la carpeta privada de #195, que no se versiona.

## Desvío registrado

La spec de #142 dice que la luz manual se conserva al recargar, pero `luz-de-tarde.js` solo leía `?ambiente=`. Este cambio la guarda.
