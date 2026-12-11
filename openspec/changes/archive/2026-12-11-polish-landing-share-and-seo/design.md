## Context

La landing es estática y muestra cinco vistas con `#hash`. `landings.js` escribe cuatro de ellas al abrirlas. Las fotos de MACA no se versionan (D-048).

## Goals / Non-Goals

Mejorar la vista previa, la 404, los textos y los datos públicos sin cambiar el diseño. No se crean direcciones por ramo ni se publica.

## Decisions

Elegido por delegación; capturas en la carpeta L-02 y fila [L-02](../../../../docs/residencia/ux/11-galeria.md#pantallas) de la galería. El gate acepta L-NN para la landing desde este cambio; P-10 es de #222. Las variantes están en `docs/residencia/private/diseno/galeria/L-02/`.

1. **Imagen para compartir: C, dorado sobre tinta con los tres ramos de la portada.** A, logotipo a la izquierda y un ramo, pierde el logotipo en la miniatura cuadrada de WhatsApp. B, sobre crema, se confunde con un chat blanco. La crítica local de gemma-26b prefirió A por limpia; se conserva C porque A no pasa la miniatura cuadrada.
2. **Contenido sin JavaScript: C, dentro de cada apartado.** El HTML trae lo esencial en el contenedor de la vista, oculto hasta abrirla, y `landings.js` lo reemplaza. A, una sección de dudas en la portada, y B, los datos dentro de «Zamora y Jacona», repiten lo que ya dicen «¿Cómo pedir?» y el pie. Es el mismo texto que ve quien abre el apartado, no texto aparte para buscadores.
3. **Pausa: A, un ícono de 48 px al final de la franja.** B, «Pausar» debajo, agrega un renglón. C, mover solo con el scroll, cambia una animación elegida. Gemma eligió B y pidió cambiar su texto por un ícono dentro de la franja, que es A. El botón queda fuera de las frases para que la pausa por ratón no contradiga a «Mover». Con movimiento reducido no hay franja en marcha ni botón.
4. **Pie: un dato por renglón en el teléfono y aire entre datos en la computadora.** Sin separador no hay punto que quede suelto.
5. **Conteos:** el HTML conserva números, para no mover los filtros al cargar, y `qa-paquete.mjs` falla si dejan de coincidir con `ramos.json`. Los enlaces «N diseños» leen el catálogo.
6. **JSON-LD sin horario.** El sitio y la ficha de Google se contradicen; publicarlo daría una hora equivocada.

## Risks / Trade-offs

- La imagen falta si no se corre el script; la comprobación del paquete falla.
- Un buscador puede dar menos peso a lo oculto. Se acepta: la alternativa repite contenido en la portada.
- La portada crece unos 5 kB sin comprimir de HTML y ninguna petición; la imagen para compartir no la descarga la página.

## Pendientes

- Direcciones propias por apartado y por ramo; hoy todo vive bajo `#hash`.
- Contenido sin JavaScript, parcial: oculto hasta abrir el apartado y sin texto estático en Redes.
- Horario: Ignacio lo preguntará a MACA antes de agregar `openingHoursSpecification`.

## Migration Plan

Publicar con los pasos de `landing/README.md`. Para volver, republicar el paquete anterior; no depende de archivos nuevos.

## Evidencia local

Recorrido del 11 de diciembre de 2026 en Edge, con un servidor que aplica la CSP de `_headers` y la 404 como Pages:

- `node landing/qa-paquete.mjs <copia>`: PASS en sus siete comprobaciones; falla al cambiar un conteo, un texto repetido o quitar la imagen.
- 320, 360, 768 y 1280 px, Día y Atardecer, texto normal y al 200 %, cinco vistas y la 404 anidada: 0 errores de consola propios. Instagram y Facebook escriben avisos de `unload` dentro de sus marcos, igual que en la base.
- Desborde horizontal: ninguno, salvo al 200 %: a 320 px, cuatro vistas miden lo mismo que la base (27, 8, 19 y 125 px); a 1280 px el encabezado baja de 40 a 4 px y Redes sigue en 178 px.
- Pausa con ratón, toque y teclado: PASS. Movimiento reducido: franja quieta y sin botón.
- Sin JavaScript se leen zonas, horarios, pagos y preguntas. Con JavaScript, la vista reemplaza lo estático.
- `SKIP`: lector de pantalla real, teléfono real y lectura de la tarjeta por WhatsApp, que requiere publicar.
- Tras `944dd4f` el orquestador revisó en fotos el paquete (7 de 7 PASS) y la imagen de 1200 × 630, sin texto ilegible. Resultados y revisión adversarial en [E-060](../../../../docs/residencia/evidence/E-060-landing-share-seo-l02-archive.md).

### Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por delegación | L-02: imagen C, contenido C y pausa A. |
| Huecos y distancia | El ícono de pausa va en la misma franja que detiene. El pie crece dos renglones en el teléfono y no deja puntos sueltos. |
| Alcance de los patrones | Sin patrones nuevos: ícono de trazo de 48 px como los de la casa. El aviso de Redes usa la línea final que ya existía. |
| Símbolos | Las dos barras y el triángulo solo significan pausar y seguir. |
| Familia | La imagen usa el logotipo, la tinta y los tres ramos de la portada. La 404 pinta el logotipo en tinta, como el encabezado. |
