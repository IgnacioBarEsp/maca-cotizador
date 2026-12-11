## 1. Base

- [x] 1.1 Comprobar cada punto de la revisión en el código y en Edge; registrar lo que no se confirmó ([base](brownfield-baseline.md)).

## 2. Cambio

- [x] 2.1 Dibujar tres imágenes para compartir, verlas en pequeño sobre blanco y oscuro y generar la elegida con `imagen_compartir.py`.
- [x] 2.2 Corregir la 404, los íconos, la descripción, el enlace a Instagram, el nombre «Ramos» y la nota de permiso.
- [x] 2.3 Poner los días de cierre en el pie y quitar los separadores sueltos.
- [x] 2.4 Llevar lo esencial al HTML y hacer que los conteos salgan del catálogo.
- [x] 2.5 Agregar la pausa de la franja, el enlace con nombre por publicación y el aviso de Instagram y Facebook.
- [x] 2.6 Completar el JSON-LD con lo comprobable y dejar el horario pendiente.
- [x] 2.7 Ampliar `qa-paquete.mjs` y actualizar `landing/README.md`.

## 3. Comprobación

- [x] 3.1 `qa-paquete.mjs` y recorrido en Edge a 320, 360, 768 y 1280 px, en Día y Atardecer, con texto al 200 %, teclado y movimiento reducido ([evidencia local](design.md#evidencia-local)).
- [ ] 3.2 Revisión adversarial de código y diseño en contexto limpio; corregir Blockers y Majors.
- [ ] 3.3 Agregar la fila P-10 a la galería y la evidencia E-NNN con su «Revisión visual».
- [ ] 3.4 Ejecutar `npm run sdd:ready:archive -- --change polish-landing-share-and-seo --run-local`, archivar y abrir el PR.
