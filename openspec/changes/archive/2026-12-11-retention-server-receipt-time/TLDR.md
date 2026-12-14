# TL;DR: la retención cuenta desde la hora del servidor

## Intención
Que un teléfono con el reloj atrasado no haga que la retención borre esa misma noche datos que llegaron hoy ([#268](https://github.com/IgnacioBarEsp/maca-cotizador/issues/268)). El servidor guarda, en una columna nueva `received`, la hora en que recibió cada fecha que usa la retención, y el plazo cuenta desde la más reciente entre esa hora y la fecha del teléfono.

## Límite
No cambia los plazos, el protocolo ni lo que ve la florista: las fechas del registro siguen siendo las del teléfono. Los registros escritos antes del cambio no tienen hora de llegada y siguen la regla de hoy. Sin PR ni despliegue en este change: lo hace Orquestador.
