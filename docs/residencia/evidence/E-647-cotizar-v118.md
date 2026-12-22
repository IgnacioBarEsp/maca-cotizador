# E-647 — Cotizar y Mis cotizaciones v1.18

[Revisión independiente de #647](https://github.com/IgnacioBarEsp/maca-cotizador/issues/647#issuecomment-7933352737). P-134, datos ficticios y capturas locales sin versionar.

## Edge y diseño

- Catálogo de Cotizar abre, busca y filtra ramos.
- Por monto abre ofertas y explica el vacío de resultados.
- El editor ajusta receta, ganancia y descuentos.
- El editor cambia opción y tamaño sin reescribir la otra.
- La tarjeta viva refleja los campos de la opción actual.
- La edición y Apartar mantienen la opción elegida.
- Tres tarjetas de inicio y Mis cotizaciones en móvil y escritorio.
- Revisión visual de Cotizar de día y noche en 360, 390 y 1280 px.
- Editor al 200 % y con movimiento reducido, sin desborde ni palabras cortadas.

Editor, Desk, Workspace, Home, Supply y segunda opción pasaron en la ejecución final del candidato. Se verificaron precio único editable, el menú con foco y permiso, Guardar y salir y Apartar en el talón. La opción y los campos de edición se cubrieron con fixtures separados de la prueba de Worker.

## Worker y reversión

- El lector v1.17 y el candidato mantienen legible la cotización marcada.
- Pull de c8eb86f9 lee la cotización creada por candidato con la marca en D1.
- El Worker anterior usa el enlace existente y conserva la marca en el mismo D1.

Respaldo y restauración diaria preservan cotización y marca exactas. El código mensual también copia la tabla records y mantiene las marcas que carecen de campos personales. Tras integrar con Clientes y Club, 59 de 59 pruebas app y 19 de 19 Workerd dirigidas pasaron. Las escrituras se ensayaron solo en D1 ficticia.

Papelera global, tallas del catálogo y marco común se verifican en #648, #649 y #651.
