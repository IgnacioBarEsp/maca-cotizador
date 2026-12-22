# Base del cambio

Base: `c8eb86f9` (origin/main, 21 de diciembre de 2026). La landing publicada en https://maca-floreria.pages.dev usa los mismos recursos locales: 227 de 227 archivos de `assets/` y `vendor/` idénticos por huella; dos modelos 3D sin uso nunca se publicaron.

| Medición | Antes |
|---|---:|
| PageSpeed (21 dic, 16:46) | 97 celular · 82 computadora (TBT 390 ms) |
| S21, Día: tiempo bloqueado de carga | 386 a 700 ms |
| S21, Atardecer: deslizar | 17 cuadros por segundo |
| S21, trabajo en reposo, Día | unos 300 ms por segundo |
| Archivos pedidos en una segunda visita | 26 (25 respuestas 304) |

Causas comprobadas con trazas de Chrome:

1. `ramas-tarde.js` arma unas 2 000 piezas SVG con GSAP, también en Día, en un rato libre (una tarea de 716 ms en el S21).
2. Chrome no mueve un `<svg>` en la GPU: pétalos, cortina y emblema se animaban en el hilo principal, y cada cuadro recalculaba las demás animaciones.
3. Al cambiar de apartado, la tinta de `body` cruzaba 520 ms debajo de la cortina y recalculaba cada texto en cada cuadro.
4. Tocar una tarjeta al deslizar descargaba el visor y un modelo de unos 800 KB.
5. Once hojas de estilo y doce scripts sin minificar, con `max-age=0`.

Deriva encontrada: main trae además Mi página (#565) y otros cambios de la landing que no se han publicado; viajan con este paquete y con `PAGINA_API` ya configurada en Pages, el catálogo saldría vacío (E-650), así que el paquete se prepara con `--sin-mi-pagina`.
