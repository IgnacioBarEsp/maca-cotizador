# E-688 · Landing: la revisión del paquete ya no falla sin motivo

[Encargo #688](https://github.com/IgnacioBarEsp/maca-cotizador/issues/688) · 23 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-23-settle-skipped-transitions/TLDR.md)

`landing/empaquetar.mjs` compara los estilos de la página antes y después de que llega la hoja completa. A veces fallaba sin que nada cambiara. La página no cambia y no se publicó nada.

## La causa

Las tarjetas de «Cómo pedir» y el panel de zonas esperan en secciones que el navegador no dibuja hasta que alguien se acerca (`content-visibility: auto`). La primera lectura de la prueba arranca ahí la transición de las tarjetas y la pausa del brillo del botón. El valor leído no avanza y se suelta en un momento que la prueba no controla.

- Si se soltaba entre la segunda lectura y la última, fallaba con «4 estilos cambian». Con el brillo a medio camino, el aviso era `a.btn-primary::after → transform`.
- Si se soltaba antes o después, pasaba.

Leer a media transición también escondía diferencias reales: la opacidad de las tarjetas y los colores que cambian en más de 0.4 s.

Ahora cada lectura termina las transiciones y fija las pausas antes de anotar valores.

## Sin falsas alarmas

Cada corrida carga la página de nuevo, con el mismo paquete.

| Prueba | Script anterior | Corregido |
|---|---:|---:|
| 320 × 568 px, lectura normal | 0 fallas de 6 | 0 de 10 |
| 1100 × 760 px, lectura normal | 0 fallas de 6 | 0 de 10 |
| 320 × 568 px, lectura temprana | 3 fallas de 14 | 0 de 8 |
| 1100 × 760 px, lectura temprana | 3 fallas de 8 | 0 de 8 |
| 320 × 568 y 1440 × 900 px, con el brillo a medio camino | 6 fallas de 6 | 0 de 10 |

Con el script corregido pasaron las 46 cargas, sin importar en qué momento leía las tarjetas. La lectura temprana no espera a que terminen los adornos de la entrada; así la falsa alarma sale más seguido con el script anterior.

El paquete completo pasa sus diez casos y `qa-paquete.mjs`. Sus archivos son iguales a los del script anterior, salvo una regla de `index.html`: `body[data-section=zonas]`. El paso que elige las reglas, que no cambió, a veces la incluye y a veces no, porque la página pasa por «zonas» solo durante su primer segundo. Sin ella, 16 de 16 cargas en pantallas altas pasan.

## Las diferencias reales fallan

Se alteró una regla de los estilos en reposo y se corrió la misma prueba a 320 × 568 y 1440 × 900 px.

| Diferencia puesta a propósito | Script anterior | Corregido |
|---|---|---|
| Tarjetas sin su opacidad de espera | Pasó en 6 de 6 | Falla en 6 de 6 |
| Tarjetas con la opacidad a la mitad | Pasó en 6 de 6; en otra corrida falló | Falla en 6 de 6 |
| Pie de página sin su color de fondo | Pasó en 6 de 6 | Falla en 6 de 6 |
| Letra más gruesa en las tarjetas | Falla | Falla |
| Margen del título de la portada | Falla | Falla |
| Ninguna (control) | 1 falsa alarma en 2 | Pasa |

Con la primera diferencia, el paquete completo termina con error y no escribe `index.html`. El aviso muestra los primeros 12 cambios de cada caso: ahí salen las tarjetas de ramos, que comparten esa regla y ahora también se detectan. Las de «Cómo pedir» quedan en la cuenta.

## Revisión adversarial

Un revisor independiente, en contexto limpio, revisó el código, los textos y las pruebas.

- **Primera mirada:** 0 Blockers, 1 Major y 2 Minors. El Major: la corrección solo tocaba el contenido fuera de la pantalla, y un color a la vista con transición larga seguía pasando aunque el requisito prometía detectarlo. Se quitó ese límite. Los Minors eran dos explicaciones inexactas en los documentos; corregidas.
- **Segunda mirada:** 0 Blockers, 0 Majors y 2 Minors, los dos de texto; corregidos. Los diez casos pasaron 40 de 40 cargas y el error por transiciones que no terminan no sale con la página actual.

## Límites

- **Madrugada, 1100 × 760 px.** La página pide sola la hoja completa antes de la primera lectura. Ese caso se compara consigo mismo y no puede encontrar diferencias. Ya era así.
- Una animación de CSS con fin, dentro del contenido fuera de la pantalla, podría esconder una diferencia en lo que mueve. Hoy no hay ninguna.
- Si la página llegara a arrancar sola una transición larga justo después de la hoja, la revisión fallaría. Hoy nada lo hace.

## Regreso

Revertir el PR. No hay nada publicado que regresar.
