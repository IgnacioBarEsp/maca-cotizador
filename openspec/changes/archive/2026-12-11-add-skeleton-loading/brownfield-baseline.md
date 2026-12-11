# Base del cambio

Base: `34edca9` de `main` (la landing publicada, según Orquestador).

| Punto | Comprobado en la base |
|---|---|
| Texto raro en Redes | Cada tarjeta pinta, encimados, «Cargando vista previa de Instagram…» (capa de fondo) y el enlace de respaldo del `blockquote` («Ver publicación en Instagram →») hasta que `embed.js` lo cambia por su iframe; después el iframe crece de alto. Sin estado de error: si Meta no responde, el texto queda para siempre. |
| Facebook | Igual, con «Cargando publicación de Facebook…» sobre un iframe blanco de 350 × 585. |
| Catálogo | `#bouquet-grid` vacío (alto mínimo 1100 px) hasta que llegan `ramos.json` y `modelos3d.json`. |
| App, arranque | `Loading` (logotipo, spinner y texto) mientras cargan fuentes, almacén y catálogo. Dentro del `Shell` el catálogo ya está listo: los `if (!catalog) return null` de Catálogo, «Desde un ramo» y la ficha no se alcanzan. |
| App, fotos | `useImageSource` lee la foto del almacén del teléfono o la baja del servidor; mientras tanto `Photo` muestra el dibujo de respaldo, que después cambia por la foto. Es la única espera dentro de la app que depende de la red. |
| App, precios | `Loading` en Precios solo si el catálogo no trae precios; no se vio un caso real. |
