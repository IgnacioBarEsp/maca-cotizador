# Tarea 2: «Nosotras» con contenido real y el taller de MACA en la landing

Haz esta tarea **después** de terminar `TAREA-CODEX-COMO-PEDIR.md`. Las reglas de la paleta, el movimiento, los límites y la verificación son las mismas. Además puedes leer la carpeta `assets/fotos/maca-ig/`, que es nueva, y usar sus imágenes.

## Material nuevo

Viene de 4 publicaciones públicas de la cuenta de MACA en Instagram. Ignacio las eligió para la landing. Las fotos están optimizadas en `assets/fotos/maca-ig/web/*.webp`, de 1600 px por lado como máximo; los originales están en la misma carpeta.

| Archivos | Qué son |
|---|---|
| `mayra-1..3` | Publicación «Conoce a tu florista» de Mayra Daniela (marzo de 2026). Las diapositivas 2 y 3 traen anotaciones hechas a mano alrededor de su foto con un ramo de girasoles: sus datos, gustos y sueños. Léelas en la imagen. |
| `stephanie-1..3` | La misma serie para Stephanie, también con un ramo de girasoles y anotaciones a mano. |
| `taller-a-1..3` | El taller en abril de 2026: Stephanie armando ramos frente a la pared azul con el logo dorado de MACA. `taller-a-3` es el logo dorado solo, sobre la pared azul. |
| `taller-b-1..7` | Día de las Madres de 2026 (agenda llena): `b-1` es el logo dorado en la pared; `b-2`, las dos juntas sentadas en el mostrador; `b-3`, el taller con cubetas y ramos; `b-4`, una persona con un ramo grande (comprueba con las fotos de `mayra` y `stephanie` si es una de ellas antes de presentarla como florista); `b-5`, una selfie en el espejo con un ramo; `b-6`, el mostrador con regalos; `b-7`, las dos en el espejo. |

Textos de las publicaciones, en resumen. Úsalos como fuente y redáctalos breves con la voz de MACA, sin copiarlos completos:

- **Mayra Daniela:** «tu inge florista». Está apasionada por construir una marca con intención y hacerla crecer, y detrás de cada ramo hay un pedacito de sus sueños y metas. Stephanie le dijo que sin ella MACA no funciona.
- **Stephanie:** «tu inge florista de confianza», llena de metas, sueños y ambiciones que hoy logran a través de MACA gracias a sus clientes.
- **Taller (abril):** «Manos que crean, corazón que siente». Stephanie en acción, y MACA empezando a tomar forma.
- **Día de las Madres:** hubo desvelos, preparación, flores llegando por montones y manos trabajando sin parar. La agenda estuvo llena (SOLD OUT) y las sonrisas de las mamás al recibir sus flores significan mucho para ellas.

## Qué hacer

1. **«Nosotras»:**
   - Úsala como la presentación de las dos fundadoras, con sus fotos reales.
   - Toma las anotaciones a mano de las diapositivas como motivo de diseño: recorta la foto para que no se vea el texto incrustado, y reproduce en tipografía y SVG de la landing las anotaciones con línea que apunta a la foto. Se dibujan con el scroll.
   - Para cada una muestra solo lo que sirve para conocerlas como floristas: rol de cofundadora, carrera, flor y color favoritos, qué les apasiona y su sueño con MACA. **No muestres la edad ni datos personales que no ayuden a la marca.**
   - Termina con `taller-b-2` (las dos juntas) como cierre, y una frase breve sobre el Día de las Madres con agenda llena como prueba social.
   - Misma regla de poco texto: cada cosa se revela con el scroll.
2. **El taller en otras partes de la landing:**
   - **Final del catálogo:** usa el mensaje que ya existe al final. Ahí va un momento «Así se hace un MACA» con 3 o 4 fotos del taller (`taller-a-1`, `taller-b-3`, `taller-b-4` y `taller-b-6`), en una composición editorial con parallax suave, no en una cuadrícula genérica.
   - **«Dónde y cuándo»:** en el cierre en crema con la dirección de «Cómo pedir», usa el logo dorado en la pared azul (`taller-a-3` o `taller-b-1`) como imagen de la tienda.
   - **Avance de «Nosotras» en el inicio** (`#home-nosotras`): usa `taller-b-2`.
   - No uses las selfies de espejo (`taller-b-5` y `taller-b-7`) como imagen principal; como mucho, en un collage pequeño.
3. **Imágenes:**
   - `loading="lazy"` con `width` y `height` reales, y textos `alt` descriptivos en español;
   - `decoding="async"`;
   - `object-position` pensado para que no se corten las caras;
   - que no aparezca ningún texto incrustado de las diapositivas recortado a la mitad.
4. **README:** documenta en `README.md` de dónde vienen las fotos (las 4 publicaciones de `@maca_dtallitos`, con su enlace limpio `https://www.instagram.com/p/<código>/`) y deja la nota: «Publicar requiere el permiso de MACA».

Códigos de las publicaciones: Mayra `DWFf1n_mYJP`, Stephanie `DWC-wtxmYMk`, taller de abril `DXSDDwtjpoH` y Día de las Madres `DYLvprXjBb-`.

## Verificación

Toma capturas en 1440, 1280 y 390 de ancho de «Nosotras», del final del catálogo, del cierre de «Dónde y cuándo» y del avance en el inicio. Guárdalas en `capturas/nosotras-taller-codex/`. Confirma que la consola no muestra errores y que nada pesa más de 200 KB por imagen.
