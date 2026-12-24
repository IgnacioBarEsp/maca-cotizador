## Context
`pagina-datos.js` revisa la respuesta pública del Worker y la landing la pinta sobre su paquete. El contenido del paquete (22 ramos, 15 reseñas, 9 publicaciones y 7 fotos) vivía escrito en `landings-vistas.js` y en `index.html`, con cantidades fijas.

## Goals / Non-Goals
Que cada grupo publicado use el marco de hoy y que un grupo sin publicar no cambie. No se agregan pantallas, textos fijos ni sitios a la CSP.

## Decisions
1. **Las mismas piezas para los dos orígenes.** Las Polaroid, las tarjetas de redes y las del blog se arman con la función que ya usaba el paquete. Así no hay un diseño para el paquete y otro para el taller.
2. **Vista previa oficial solo donde la CSP ya lo permite.** Instagram y Facebook se muestran en su marco oficial. TikTok no, porque obligaría a abrir la CSP: usa la foto que sube el taller y su enlace.
3. **El marco manda.** Las fotos se recortan al marco (`object-fit`), no al revés; con varias fotos se pasan de lado dentro del mismo marco.
4. **La portada cambia completa.** Cada lugar se cambia cuando su foto está lista, para no enseñar un hueco ni una foto con otro nombre.
5. **Los topes son los del taller.** La landing acepta los mismos largos y cantidades que deja guardar la app; así nada guardado queda fuera sin avisar.
6. **Un 3D del taller entra de frente.** El encuadre calibrado calca la foto del modelo del paquete; con otro modelo no aplica.
7. **Una foto con fondo va en un arco.** Los ramos de la portada son recortes transparentes. Si las dos esquinas de arriba de la foto son opacas, la foto se recorta en un arco para no salirse de la portada.
8. **El texto de una reseña no es código.** La regla de Trusted Types rechaza un bloque entero si ve algo como `onclick=` dentro de un atributo, aunque sea lo que escribió una clienta. En esas reseñas `=` y `:` van como entidad: se leen igual y la regla queda como estaba.

## Risks / Trade-offs
- Las vistas previas dependen de Instagram y Facebook. Si no cargan, quedan el texto y el enlace.
- Una respuesta que diga «Ramos publicado» con cero ramos deja el catálogo vacío, como ya decía el contrato. El Worker del taller no la manda: con cero ramos responde sin publicar.
