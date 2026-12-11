# Tareas de redesign-settings-undo (#256)

## 1. Implementación

- [x] 1.1 Registrar la línea base, el delta de `product-experience` y el diseño «C en Ajustes» con los ajustes de la ronda 2.
- [x] 1.2 Dar a cada fecha su interruptor y leer sin pérdida las fechas ya guardadas, también al volver a la versión anterior.
- [x] 1.3 Llevar las fechas al final del tablero, con la hoja corta y «Deshacer» en la línea de la fecha propia.
- [x] 1.4 Dar «Deshacer» a «Descartar cambios» y al precio quitado, en su lugar.
- [x] 1.5 Decir el efecto real de cada aviso de Tu cuenta y escribirlo solo al salir de la pantalla.
- [x] 1.6 Pintar oscuros los íconos de la barra de estado.
- [x] 1.7 Aplicar al registro de flujos, 10 Flujos y la galería las ediciones de P-07, después de P-06 (#253).

## 2. Evidencia

- [x] 2.1 Ejecutar TypeScript y Vitest en App, Shared y Worker, con pruebas de lectura anterior, escritura cortada y borrado no anunciado.
- [x] 2.2 Ejecutar en Edge el recorrido P-07 a 360 × 800 y 320 × 640 con texto al 200 %, con toques medidos, y los recorridos existentes.
- [x] 2.3 Ejecutar OpenSpec estricto: válido.
- [x] 2.4 Completar la revisión adversarial de código y diseño desde un contexto limpio y corregir sus Major.
- [x] 2.4.1 Probar cada combinación de «Deshacer» con dos avisos de la misma ficha, y medir Precios con todo el texto al 200 %.
- [x] 2.5 Llevar al lote propio lo que esta PC no puede probar. La barra de estado, TalkBack, el teclado sobre la hoja y un aviso real quedan en **SKIP**, sin medir, en [#254](https://github.com/IgnacioBarEsp/maca-cotizador/issues/254).
- [x] 2.6 Ejecutar el gate de archivo.
