# 11 Galería de variantes

Issue [#227](https://github.com/IgnacioBarEsp/maca-cotizador/issues/227), 9 de diciembre de 2026.

Las elecciones de diseño ya no esperan a Ignacio. Ahora se ven y se cambian en cualquier momento. Cada pantalla tiene un número fijo (P-NN), sus variantes, cuál se eligió, quién la eligió, por qué y en qué estado está. El paso 3 de [08](08-protocolo-de-diseno.md) remite aquí.

## Cómo se usa

- **Quién elige.**
  - Por defecto elige el agente, por delegación: la variante recomendada, después de las cuatro preguntas de 08 y de una crítica externa (Gemini, Codex o kimi).
  - Si Ignacio ya eligió, manda su elección.
- **Cómo la cambia Ignacio.** Escribe, cuando quiera y desde donde esté, algo como «P-05: mejor la C». El cambio pasa al frente de la fila de trabajo. La fila de esa pantalla se actualiza y se programa la variante nueva.
- **Variantes.** Cada pantalla tiene sus variantes con letra, A, B, C o D, en el orden en que se dibujaron. La A es siempre la de la casa.
- **Dónde se ven.**
  - Las capturas, a 360 × 800 y con datos ficticios, están en `docs/residencia/private/diseno/galeria/P-NN/`. Esa carpeta está ignorada, como todos los prototipos.
  - El orquestador publica la misma galería como artifact privado, «Galería de diseño MACA», para verla en el teléfono, y manda la hoja de contacto de cada decisión al chat.
- **El archivo de un change `ui`** cita el número de galería en su «Revisión visual». El gate rechaza una elección por delegación sin número.
- **Estados:**
  - prototipo;
  - programada;
  - fusionada;
  - cambiada por Ignacio (con la variante anterior).

## Pantallas

| P | Pantalla y flujo | Variantes | Elegida | Quién y por qué | Críticas externas | Regla que rompe | Estado |
|---|---|---|---|---|---|---|---|
| P-01 | Detalle del pedido ([F-07, F-08, F-09 y F-09b](10-flujos.md)) | A casa · B barra fija · C línea de tiempo · D línea de tiempo con botón · E «Qué sigue» · F urgencia y tres pasos | F′ | Delegación (orquestador). La hora y quién recoge quedan arriba, con el siguiente paso siempre al alcance y el cobro disponible en cada etapa. | Gemini web (F), gemma-26b local (E), Codex ronda 2 (F). | [Local] 2 por la tarjeta y la barra segmentada, 4 por el botón lleno en el pie y el botón secundario de pago, 5 por el dorado del saldo pendiente acompañado de texto. | fusionada |
| P-02 | Apartar y Venta en tienda ([F-06 y F-06b](10-flujos.md)) | A la casa, datos en su sitio · B resumen en caja · C fecha primero con datos plegados | A | Delegación (orquestador). La fecha de entrega llega vacía y es obligatoria, el anticipo se lee junto al total y la venta en tienda se registra pagada y entregada con una sola acción. | gemma-26b local (A), GLM-4.7 local (A); su sugerencia de traer «Hoy» por defecto se descartó porque reproduce el error de F-06. | Ninguna intencional. | fusionada |
| P-03 | Ajustar la cotización ([F-02](10-flujos.md)) | A casa con los precios a la vista · B receta arriba y precio en el pie · C escalera de precio y receta aparte | A | Delegación (orquestador). Los precios de la regla, el costo y el precio final quedan juntos y a la vista; elegir un precio cuesta 1 toque y el caso usual baja a 6 (medido). Ronda 2: «Quitar» en la fila y sin divisores entre 3 precios. | gemma-26b local (A), glm-4.7-flash local (A). | Ninguna. [Local] «Motivo» va bajo los precios para no moverlos al elegir uno (regla 10). | fusionada |
| P-04 | Catálogo y carga desde Excel ([F-11 y F-11b](10-flujos.md)) | A casa: carga en una pantalla y lo nuevo a la vista · B hoja corta y «Solo lo de hoy» · C vista previa en el catálogo y «Cotizar» en la tarjeta | A | Delegación (orquestador). La carga pasa de tres pantallas a una con una sola decisión, lo nuevo vuelve primero y marcado «Nuevo», y la fila que quedó fuera trae «Agregar» con su nombre. Medido: 3 · 9 toques. Ronda 2: selector directo y vida de «Nuevo» y «Deshacer». | gemma-26b local (B), glm-4.7-flash local (A); desempató la rúbrica de 08: B lee una lista en una hoja y su filtro esconde el catálogo. | Ninguna intencional. [Local] «Agregar a mano» vive solo tras cargar, en el catálogo. | fusionada |
| P-05 | Clientas ([F-10](10-flujos.md)) | A casa: la misma ficha, sin guardar hasta revisar el teléfono · B buscar primero y hoja corta · C guardar rápido y unir después | B | Delegación (orquestador). El buscador muestra a quien ya existe antes de crear, y nada se guarda hasta «Guardar clienta»: no queda una ficha a medias. La ficha aprobada en 134-A no cambia. Medido: 4 · 13 toques y 0 fichas repetidas. | gemma-26b local (B), GLM-4.7 local (C; le atribuye a «Usar esa ficha» el defecto de hoy). Unir fichas se deja para 134-C por el riesgo de mezclar personas. | Ninguna intencional. | fusionada |
| P-06 | Enviar y dar seguimiento ([F-01 y F-05](10-flujos.md)) | A casa: una sola puerta, «Enviar», y el botón es siempre el siguiente paso · B cinta de etapas y pie fijo · C responder desde Cotizar | A | Delegación (orquestador). «Enviar» pasa a «Por responder» al volver de la hoja; en el navegador, si se cierra sin elegir una app sigue lista. El botón avanza a «Ya aceptó» y a «Apartar el pedido». Medido: F-01 baja de 10 a 9 toques y F-05 largo de 11 a 10. | gemma-26b local (A), glm-4.7-flash local (A). Su pedido de un «Deshacer» más visible se atendió bajo el botón; la hoja corta para deshacer se descartó por estar fuera de alcance. | Ninguna intencional. [Local] «Ya la mandé» en texto, para lo que salió por otro medio. | fusionada |

**P-01 F′ · ronda 2.** El orquestador conserva la estructura elegida y, tras las críticas de Gemini y Codex, deja una sola cifra de deuda, distingue el paso actual por grosor y pone la miniatura junto al ramo. La hoja separa el cobro del registro de entrega. [Local] El cobro usa contorno y la entrega una acción de texto bajo sus campos. La excepción del botón lleno se limita al pie fijo.

**[Local] P-01 F′ · fecha de un pago por revisar (#249).** En «Pagos por revisar», un pago pendiente escribe «30 de noviembre» y no «2026-11-30». Se arregló con un dato (08, paso 0), sin variantes ni cambio de estructura.

**P-02 A · ajustes.** La fecha usa el campo de la casa («8 de diciembre») con objetivo de 48 dp; al confirmar se abre el detalle del pedido (P-01) con un aviso, sin pantalla intermedia. B gastaba altura en una caja y C escondía el anticipo al confirmar.

**[Local] P-02 A · correcciones de revisión.** Se conserva la elección delegada. La venta interrumpida muestra el folio y el estado guardado junto a «Continuar la venta anterior» y «Venta nueva». Una pantalla de selección añadiría navegación y un aviso sin acción dejaría la recuperación lejos del pedido. Las acciones quedan junto al folio en la misma superficie crema, con texto para el estado y el check reservado a la forma de pago. En Apartar, el aviso de fecha pasada va debajo del campo y el anticipo conserva el margen al ampliar el texto. Son ajustes a A tras el triaje de diseño y la revisión de código de #238.

**P-03 A · ronda 2.** «Quitar» visible en cada línea, «Deshacer» en el lugar de la línea y sin divisores entre los 3 precios. En la pantalla real «Motivo» pasa bajo los precios, se quita «Precio de lista» repetido y la temporada es un interruptor.

**P-04 A · ronda 2.** «Cargar desde Excel» abre el selector del sistema y la pantalla llega con el plan; si se cancela, la misma pantalla ofrece elegir otro archivo, el catálogo completo o pegar celdas. «Nuevo» y «Deshacer» duran hasta salir de Catálogo o la siguiente carga; «Deshacer» quita solo lo de esa carga que sigue igual a la hoja; lo editado después o usado en un ramo se queda activo y el aviso lo nombra. En la ficha, «Cotizar este ramo ›» va junto al precio y con cambios dice «Guardar y cotizar ›»; «Guardar ramo» aparece solo con cambios. El filtro «Solo lo nuevo» se descartó: lo nuevo ya va primero y un filtro encendido esconde el catálogo.

**P-05 B · ronda 2.** El aviso «Ese teléfono es de» va pegado al campo y, con el teclado abierto, el campo, el aviso y el único botón quedan a la vista; al 200 % y 320 px el botón no se tapa y la hoja se desplaza hasta lo que acaba de decir. De otra ficha solo se muestran el nombre y su dato de relación, nunca su teléfono ni su nota. No hay «Deshacer» tras guardar: quitar una ficha es 134-C. [Local] Los campos de nombre, teléfono y nota miden 48 px al escribir, la nota va en sans y el buscador de Clientes cambia el marco negro del navegador por su línea en tinta. Si el número trae un «+» de más y sin él es de alguien, la hoja lo dice y ofrece su ficha con el mismo patrón del nombre igual, sin quitar «Guardar clienta».

**P-06 A · ronda 2.** Android no dice si la hoja de compartir se cerró ni si el mensaje salió: por eso «Por responder» no afirma el envío («desde hoy», «Quedó por responder.») y trae «No la mandé», sin temporizador, que la regresa a borrador. Al enviar va bajo el botón; después queda como fila de texto mientras nadie conteste. «Ya la mandé» queda en texto bajo «Enviar». «Ya aceptó» y «No le interesó» no preguntan: ofrecen «Deshacer» y se guardan al salir. Un segundo toque inmediato sobre el botón se ignora. Donde «No la mandé» y «Ya la mandé» se sustituyen, repetir el toque no escribe lo contrario: «Ya la mandé» pregunta en su lugar «¿Sí la mandaste? Quedará como estaba.» y deshace la corrección: la fecha, la vigencia, el anticipo y la foto son los que tiene la clienta. Si los precios cambiaron, «No la mandé» deja la cotización «Por revisar»: el aviso del editor y «Ajustar la cotización» en lugar de «Enviar». Volver de la hoja no suena; el sonido del envío queda en «Ya la mandé». «Ya aceptó» no está en «Lista para enviar»: «Ya la mandé» cubre ese caso.
