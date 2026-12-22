# Base del cambio

Base: `9dad1011` (origin/main, 21 de diciembre de 2026) y la landing publicada `da68d896`.

| Medición | Antes |
|---|---:|
| PageSpeed (21 dic) | 100 celular · 100 computadora, con avisos abiertos |
| Espacio 3D del ramo abierto a 360 × 668 px | 254 × 254 px, con el arrastre vertical reservado al scroll |
| Espacio 3D del ramo abierto a 1366 × 768 px | 371 × 371 px |
| Nosotras, título de «El taller» bajo la línea de pestañas a 360 × 780 px | −1 px (encimado) en las cuatro luces |
| CSS sin usar en la página | 319 KB en una hoja que bloqueaba la lista de avisos |
| `landings.js` empacado | 160 KB, con 90 KB de apartados que la portada no usa |

Avisos de las capturas de Ignacio: CSS y JavaScript sin usar, logotipo y fotos más grandes de lo que se ven, animación no compuesta, reflujo forzado, CSP sin `strict-dynamic`, HSTS sin precarga, sin COOP ni Trusted Types, enlaces iguales con destinos distintos y, en los datos para Google, `priceRange` ausente.

Causas comprobadas:

1. La animación no compuesta era `introLogoIgnite`, un brillo sobre una imagen que siempre está transparente.
2. En Nosotras, el título y las fotos de «El taller» medían más que su panel y, centrados, se salían por arriba.
3. Al soltar una pinza, los dedos alternados parecían un tirón: el ramo salía girando.
4. Lighthouse 13.9.1 con Chrome 160 no puede medir en local páginas con `Cross-Origin-Opener-Policy`; PageSpeed sí se comprueba en la vista previa.
