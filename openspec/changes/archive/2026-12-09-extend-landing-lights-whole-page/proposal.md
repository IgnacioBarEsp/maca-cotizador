## Why

En la landing, solo Noche cubre todas las páginas. Los pétalos salen en cualquier luz, Atardecer se parece demasiado a Día y el cambio de luz pasa por un gris: el título queda a 1:1 durante unos 0,7 s. Ignacio eligió en siete rondas (5 y 6 dic 2026, [#195](https://github.com/IgnacioBarEsp/maca-cotizador/issues/195)) cómo se ve cada luz en toda la página. Falta llevar ese diseño a `landing/`.

## What Changes

- Día y Atardecer llevan las capas de la casa a Catálogo, Cómo pedir, Reseñas, Redes y Nosotras, como ya hace Noche (P1-A).
- Los pétalos son solo de Día: cinco formas con color y una brisa moderada (P2-A con B2). La ráfaga de la primera música usa el motivo de cada luz.
- En Atardecer, Cómo pedir lleva lianas que abren una flor en cada paso. En Día, los pétalos se juntan sobre el pie.
- Paletas:
  - Día azul.
  - Atardecer con el rosa de la casa, que al bajar se tiñe hasta la mitad hacia Durazno.
  - El encabezado no lleva banda.
- Un solo astro en arco con Resplandor:
  - Día a la izquierda y Atardecer al centro; en Noche se vuelve luna a la derecha.
  - Al cambiar de luz, el cielo pasa por todo el espectro; en reposo queda el cielo B.
  - Los viajes son parejos y las sombras, el arco y las superficies siguen al cielo.
  - De Noche a Atardecer, la luna regresa como sol hacia la izquierda.
- Madrugada:
  - Un botón Zzz, visible solo en Noche, alterna Noche y Madrugada.
  - Antes de la salida del sol, la Noche automática ya es Madrugada.
  - El guiño de la frase 3 sale una vez por visita.
- Toques de Ráfaga en los espacios vacíos.
- La primera música elige la luz por el sol de Zamora.
- La página pinta la luz correcta desde el primer cuadro, y hay un modo ligero para teléfonos modestos.
- **BREAKING (comportamiento):** la primera música ya no usa el horario fijo de 19:30 a 05:59 y ahora también puede encender Día.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `landing-sound-cues`: «Luz de tarde» se extiende a toda la página, con un viaje del cielo, Madrugada y la hora solar. Se añaden requisitos para los motivos por luz, Madrugada, los toques y la primera pintura.

## Impact

- [Issue #195](https://github.com/IgnacioBarEsp/maca-cotizador/issues/195) y el [plan de residencia](../../../../docs/residencia/README.md).
- Superficies `ui` y `documentation`. Depende de #142, ya cerrado.
- Archivos:
  - Cambian `landing/luz-de-tarde.js`, `landing/luz-de-tarde.css`, `landing/landings.js`, `landing/landings.css`, `landing/styles.css`, `landing/audio-controls.css`, `landing/index.html`, `landing/qa-luz-de-tarde.mjs` y `landing/README.md`.
  - Pueden sumarse un módulo y una hoja para el cielo (ver `design.md`).
- No hay dependencias nuevas, servicios, datos, Worker ni cambios en la app.
- La referencia de comportamiento es el prototipo privado de #195, que no se versiona.
- Fuera de alcance: publicar la página, el contenido de Redes, el precio (D6) y Mañana o Durazno como luz propia.
- Riesgos: rendimiento en celular, contraste en el viaje, regresiones de #142 y estados cruzados entre la elección manual, Madrugada y la hora.
- Rollback: se revierte el PR y las luces vuelven al estado de #142.
