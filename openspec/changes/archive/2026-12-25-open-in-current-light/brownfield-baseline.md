# Base del cambio

Base: `182503cc` (origin/main, 24 de diciembre de 2026).

| Punto | Antes |
|---|---|
| Primera visita | Abre en la luz de la hora de Zamora |
| Con una luz elegida antes | Abre en esa luz, sin importar el día ni la hora |
| Pestaña que quedó abierta | Conserva la luz con la que se dejó |
| Con `?ambiente=` | Manda el enlace |

Restricciones encontradas:

1. El guion de la cabecera decide la luz antes de pintar y `luz-de-tarde.js` la vuelve a decidir al arrancar: los dos deben llegar a la misma.
2. El guion de la cabecera va dentro de `index.html`, así que su huella está en la política de seguridad de `_headers`.
3. Hay navegadores con una luz guardada por la versión anterior, sin parte del día.
