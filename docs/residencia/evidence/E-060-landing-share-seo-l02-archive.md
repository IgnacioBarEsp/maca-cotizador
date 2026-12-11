# E-060 — Landing: vista previa al compartir, 404 y datos para Google, L-02

El 11 de diciembre de 2026 se cerró el [cambio #259](../../../openspec/changes/archive/2026-12-11-polish-landing-share-and-seo/design.md#evidencia-local) en la rama `sdd/issue-259-landing-share-seo`, punta `944dd4f`. El cambio no publica: el despliegue y el PR quedan para el orquestador.

| Comprobación | Veredicto | Evidencia observada |
|---|---|---|
| Paquete | PASS · orquestador | `node landing/qa-paquete.mjs <paquete>`: 7 de 7 comprobaciones, incluidas la 404 con rutas desde la raíz, los conteos iguales a `ramos.json`, los 17 textos `[data-copia]` iguales a `landings.js` y la imagen de 1200 × 630. Visto en fotos. |
| Imagen para compartir | PASS · orquestador | JPEG opaco de 1200 × 630 con el logotipo dorado sobre tinta y los ramos Evy, Frida y Favorito, sin texto ilegible. Scarlett salió en `944dd4f` porque su tarjeta traía letras ilegibles. Visto en fotos. |
| Recorrido en Edge | PASS · orquestador | 320, 360, 768 y 1280 px, Día y Atardecer, texto normal y al 200 %, cinco vistas y la 404 anidada; detalle en el [diseño](../../../openspec/changes/archive/2026-12-11-polish-landing-share-and-seo/design.md#evidencia-local). |
| Sintaxis | PASS | `node --check` en `app.js`, `landings.js` y `qa-paquete.mjs`. `favicon.ico` trae 16, 32 y 48 px; `apple-touch-icon.png` mide 180 × 180. |
| Gate de residencia | PASS | `check-residency-state.mjs` acepta L-NN además de P-NN (#259); su prueba cubre una fila L-02 que pasa y un L-09 sin fila que falla. |
| Lector de pantalla, teléfono real y tarjeta de WhatsApp | SKIP | Sin medir. La tarjeta de WhatsApp solo se ve después de publicar; el README pide una lectura nueva en el depurador de Facebook. |

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-02: imagen C, contenido C y pausa A. |
| Huecos y distancia | El ícono de pausa va en la misma franja que detiene. El pie crece dos renglones en el teléfono y no deja puntos sueltos. |
| Alcance de los patrones | Sin patrones nuevos: ícono de trazo de 48 px como los de la casa. El aviso de Redes usa la línea final que ya existía. |
| Símbolos | Las dos barras y el triángulo solo significan pausar y seguir. |
| Familia | La imagen usa el logotipo, la tinta y tres ramos del catálogo, sin texto ilegible. La 404 pinta el logotipo en tinta, como el encabezado. |

## Revisión adversarial

| Revisión | Hallazgos | Cierre |
|---|---|---|
| Sitio publicado, `main` `715a1b0`, Claude en la nube, solo lectura | 6 Major, 9 Minor, 2 Question | Origen de #259: imagen casi invisible al compartir, 404 rota en rutas anidadas, ficha de Google sin sitio, pie sin días, contenido solo con JavaScript y «22 diseños». |
| Rama en `7bd9dd3`, código, contexto limpio, solo lectura | 0 Blocker, 0 Major | Resuelve 11 de los 17 puntos. Quedaron parciales el contenido sin JavaScript, el JSON-LD sin horario, la URL por ramo y los nombres. Los nombres se unificaron en `2285351` («Daniela y Stephanie»). |
| Diseño de la rama | Orquestador, con fotos | La imagen elegida se revisó en fotos tras `944dd4f`; la revisión en la nube no pudo generarla porque las fotos no están en Git. |

## Pendientes

- **Direcciones propias por apartado y por ramo.** Cómo pedir, Reseñas, Nosotras y cada ramo siguen bajo `#hash`.
- **Contenido sin JavaScript, parcial.** Lo esencial está en el HTML, oculto hasta abrir el apartado; un buscador puede darle menos peso. Redes no trae texto estático.
- **Horario.** La ficha de Google y el sitio se contradicen; Ignacio lo preguntará a MACA. Después se agrega `openingHoursSpecification` y se corrige el pie o la ficha.
- **Ficha de Google sin sitio web.** Lo agrega MACA en su perfil de empresa.

## Rollback

Revertir el PR y republicar el paquete anterior con el comando de `landing/README.md`. El cambio no añade datos guardados; la imagen para compartir vive solo en el paquete.
