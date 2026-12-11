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
- [x] 3.2 Revisión adversarial de código y diseño en contexto limpio; corregir Blockers y Majors ([E-060](../../../../docs/residencia/evidence/E-060-landing-share-seo-l02-archive.md#revisión-adversarial): 0 Blocker, 0 Major).
- [x] 3.3 Agregar la fila L-02 a la galería y la evidencia [E-060](../../../../docs/residencia/evidence/E-060-landing-share-seo-l02-archive.md) con su «Revisión visual» (P-10 es de #222; el gate acepta L-NN).
- [x] 3.4 Ejecutar `npm run sdd:ready:archive -- --change polish-landing-share-and-seo --run-local` y archivar; el orquestador abre el PR y publica.
