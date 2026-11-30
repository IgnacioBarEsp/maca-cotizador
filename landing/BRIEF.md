# Brief: prototipo de landing de MACA D'tallitos florales

## Qué es

MACA D'tallitos florales es una florería de Zamora y Jacona, Michoacán. Hace ramos a mano y vende por WhatsApp e Instagram.

Este es un **prototipo estático** para mostrárselo a la florería. Todavía no se publica.

## Objetivo

Una página de una sola vista, rápida y bonita en el teléfono, que:
- muestre la identidad de la marca;
- enseñe algunos ramos;
- explique en tres pasos cómo pedir;
- lleve a WhatsApp.

## Público y lenguaje

- **Público:** clientes de Zamora y Jacona, casi todos desde el teléfono.
- **Lenguaje:** cálido, de florería y en español de México.
  - Nada de tecnicismos, ni «solución», «plataforma» o «experiencia».
  - Frases cortas.

## Marca: dirección B, «Marca del logo»

- **Colores** (tokens en `referencia/theme-app.ts`):

  | Uso | Valor |
  |---|---|
  | Encabezado | `#7998B5` |
  | Tinta | `#2E4A63` |
  | Dorado de acento | `#C9A227` |
  | Dorado para texto | `#755B00` |
  | Crema de fondo | `#F5F1EA` |
  | Papel de tarjetas | `#FFFDF9` |
  | Marco de las fotos | `#EFE5D8` |
  | Salvia | `#7A8B6F` |

- **Letras:**
  - Libre Caslon Text para títulos y nombres de ramos;
  - Plus Jakarta Sans para el texto.

  Las dos son de Google Fonts con licencia OFL.
- **Logo:** `assets/maca-wordmark.png`, la marca dorada con fondo transparente, sobre el azul del encabezado.
- **Referencia visual:** las capturas de la app en `referencia/`.

## Contenido

1. **Encabezado azul con el logo.** Una promesa en una línea, por ejemplo «Ramos hechos a mano para cada momento», y un botón «Pide tu ramo por WhatsApp».
2. **Galería de 6 ramos** con las fotos de `assets/fotos/`.
   - Son ramos ficticios generados con IA.
   - Cada uno lleva un nombre corto y una línea descriptiva.
   - **Sin precios.**
3. **«¿Cómo pedir?»** en tres pasos:
   1. Elige un ramo o mándanos tu idea.
   2. Te cotizamos por WhatsApp.
   3. Apartas con anticipo y lo entregamos o pasas por él.
4. **Zonas:** Zamora y Jacona. Envío a domicilio en zonas seleccionadas.
5. **Pie de página:** redes, con enlaces de ejemplo `#`, y el aviso «Fotos ilustrativas».

## Reglas

- Sin datos reales de la florería: ningún teléfono, dirección, precio, nombre de persona ni cuenta real.
  - El botón de WhatsApp usa `https://wa.me/520000000000` como marcador y se señala en un comentario.
- **Anti «AI slop»:**
  - sin vidrio esmerilado ni degradados morados;
  - sin emojis decorativos;
  - sin una etiqueta pequeña encima de cada título;
  - sin tarjetas con iconos genéricos.

  La fotografía y la tipografía hacen el trabajo.
- **Ajustes para el teléfono:**
  - `viewport-fit=cover`;
  - `theme-color` `#7998B5`;
  - campos y textos de 16 px o más;
  - áreas de toque de 48 px;
  - `100dvh` solo si hace falta;
  - sin `:hover` pegado: el hover va solo bajo `(hover: hover)`.
- **Accesibilidad:** contraste AA, `alt` en cada foto y orden de encabezados correcto.
- **Movimiento:** como mucho, una entrada suave al cargar.
  - Respeta `prefers-reduced-motion`.
  - No hay carruseles automáticos.
- **Peso total menor a 1 MB.** HTML y CSS puros. JavaScript mínimo o ninguno, y nada de frameworks.

## Entregables en esta carpeta

- `index.html` y `styles.css`.
- `README.md` con las decisiones y cómo verla.
- Capturas en `capturas/` a 360 px y 1280 px.
