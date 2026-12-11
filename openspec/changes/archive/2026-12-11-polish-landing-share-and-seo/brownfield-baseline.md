# Base del cambio

Base: `715a1b0` de `main`. El paquete publicado (`landing-dist`) coincide byte a byte con los archivos versionados.

| Punto | Comprobado en la base |
|---|---|
| Vista previa | `og:image` es `maca-wordmark.png`, 1200 × 520, dorado transparente. Confirmado. |
| 404 | `styles.css` y el logotipo con ruta relativa: en `/ramos/lyla` sale sin estilos ni logotipo. Confirmado; a nivel raíz sí cargaba. |
| Pie | Horas sin días; `·` al final de dos renglones a 360 px. Confirmado. |
| Sin JavaScript | Cómo pedir, Reseñas y Nosotras son contenedores vacíos. Confirmado. |
| Conteos | «22 diseños» en dos enlaces con 20 ramos visibles. (22)(14)(7) son solo el HTML inicial: `app.js` los corrige a (20)(13)(7) al cargar. |
| JSON-LD | Sin horario, coordenadas ni código postal. Confirmado. |
| Íconos | `/favicon.ico` da 404; no hay `apple-touch-icon`. Descripción de 174 caracteres. Confirmado. |
| Franja de reseñas | Se pausa solo con ratón encima. Con movimiento reducido ya quedaba quieta. |
| Redes | «Abrir», el respaldo dentro de la vista previa y «Abrir en Instagram» llevan al mismo lugar. Las vistas previas sí cargan desde Instagram y Facebook con la CSP actual, y la página no lo decía. |
| Permiso | `ramos.json` y el pie de las reseñas decían que faltaba la autorización de MACA; `landing/README.md` la da por hecha desde el 9 de diciembre (#227). |
| Nombre | «Catálogo» en el encabezado y «Ramos» en la barra del teléfono. Confirmado. |

Fuera de alcance, sin cambio: a 320 px con texto al 200 %, Cómo pedir, Reseñas, Redes y Nosotras desbordan 27, 8, 19 y
125 px. A 1280 px al 200 %, el encabezado desborda 40 px y Redes 178 px.
