# Tareas

- [ ] 1.1 Registrar en la galería la variante web de Mi página del HTML v1.17 y contrastar con el HTML la correspondencia de botones y mensajes de precio de `design.md`.
- [ ] 1.2 Anotar en `descartadas.md` «Probar publicación», «Restablecer página», «Restablecer apartado» y la nota del inicio.
- [ ] 2.1 Validar en `dictionary.ts` `page117` de `model` y de `setting` y `pagePosts117`: patrones de `slug` y `glb`, hosts de redes, límites de lista y de texto. Pruebas de cada borde.
- [x] 2.2 Autorizar precios: inicio apagado, copia por tamaño en centavos sin costo, pausa total con un costo sin revisar, «Elegir por ramo», «Ocultar precios» que conserva la selección, los seis mensajes de estado y marca «Revisar precio». Pruebas. Evidencia: `product/shared/src/domain/page-prices117.ts` y `test/page-prices117.test.ts`; la pantalla que los usa es la 2.3.
- [ ] 2.3 Conectar Más y la ficha del ramo con el inicio y las cinco secciones, con guardado sobre la revisión leída y reaplicación de operaciones de lista.
- [ ] 2.4 Subir fotos de Nosotras, reseñas y blog por el pipeline existente y rechazar en el servidor llaves de `imageKeys`. Pruebas.
- [x] 3.1 Agregar `GET /api/v1/public/page` y su ruta de imagen con lista blanca, caché, límite por IP y apagado sin `PUBLIC_PAGE_WORKSHOP`. Pruebas de contrato, de que no sale ningún dato privado y de 404 en llaves no publicadas. Evidencia: `product/server/src/public-page.ts`, `product/shared/src/domain/public-page117.ts` y sus pruebas (CI del PR #575). Los limitadores `PUBLIC_RATE_LIMITER` (60) y `PUBLIC_IMAGE_RATE_LIMITER` (240) y la variable se agregan al desplegar (`hot-patch.md`, parche 4).
- [ ] 3.2 Agregar la función de Pages `functions/datos/[[ruta]].js` y la lectura en `app.js` y `landings.js` con respaldo a los JSON fijos. Correr `qa-paquete.mjs`. El texto de la respuesta entra con `textContent` por `landing/pagina-datos.js`, nunca como HTML, con su prueba (ya hecha en `product/shared/test/landing-pagina-datos.test.ts`).
- [ ] 4.1 Probar revisión obsoleta entre dos sesiones, sesión revocada, ramo en la Papelera y ruta caída.
- [ ] 4.2 Publicar en QA con datos ficticios y verificar en WebKit móvil, al 200 % y en Edge contra el HTML v1.17.
- [ ] 5.1 Revisar código y diseño de forma independiente y documentar la reversión.
