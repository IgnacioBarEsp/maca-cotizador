# Auditoría UX-UI de la landing de MACA

Auditada por Claude el 28 de noviembre de 2026, con la landing local (`http://127.0.0.1:8080`). Se midió en 390 × 844 (teléfono) y 1280 × 800 (escritorio). Redes y la nueva «Nosotras» siguen en manos de Antigravity; se auditan al terminar.

## Cómo se evaluó

- **Criterios de Awwwards:** diseño 40 %, usabilidad 30 %, creatividad 20 % y contenido 10 %.
- **Referencias revisadas.** Florerías nominadas en Awwwards:
  - Flowerdose: la fundadora en su taller como protagonista, menú mínimo y «Our Story» a la vista;
  - Wuillemin Fleuristes: la florista con su ramo en el encabezado, categorías con foto y WhatsApp flotante;
  - Shop Flowers Sim: fotografía editorial y muy poco texto.

  De los Sites of the Day recientes se tomaron los patrones de narrativa al desplazar: una idea por pantalla, escenas fijas que cambian con el scroll, poco texto, transiciones con propósito y un cierre fuerte.
- **Reglas del proyecto:**
  - leyes de UX: Jakob, Fitts, Hick, Miller, Doherty, pico-final, Von Restorff y Zeigarnik;
  - movimiento: solo ease-out, nada de ease-in, 300 ms o menos en interfaz y respeto a «reducir movimiento»;
  - lista `mobile-native` y WCAG 2.2 AA;
  - el contrato visual de la app: la tarjeta del cliente como norma, sin piezas genéricas.
- **Medido en el navegador:** palabras, tarjetas y píldoras por subpágina, contraste de cada texto contra su fondo, áreas tocables, encabezados, peso de la página, CLS y consola.

## Lo que está muy bien

- **El inicio** es la mejor pieza: el catálogo con fotos y modelos 3D, la jerarquía de botones con el WhatsApp dorado como acción principal (Fitts) y la marca de la dirección B.
- **Rendimiento:** 487 KB en la carga inicial, 16 peticiones, CLS 0 y ningún error de consola. Atiende «reducir movimiento», tiene enlace para saltar al contenido, `lang="es-MX"` y estilos de foco visibles. Ningún control mide menos de 44 px.
- **La cortina** entre subpáginas tiene identidad propia, y es lo que más le gustó a Ignacio.
- **Cómo pedir** en el teléfono: el encabezado azul sólido con un solo mensaje y los cuatro pasos numerados en serif se leen como una revista.
- **Políticas** abre con las cifras clave (48 h, 50 %, 10 min, 1 hora, 3 h y 15 min): es el mejor uso de Von Restorff de la landing.
- **Reseñas** tiene la cinta de elogios en movimiento, un diferenciador que ya se sostiene.

## Problemas, de mayor a menor

| # | Dónde | Problema | Medición | Regla |
|---|---|---|---|---|
| 1 | Cómo pedir (teléfono y escritorio) | Mientras el fondo pasa de crema a azul, y en las transiciones de color al desplazar, el texto queda claro sobre un fondo claro o gris. Se ve «deslavado» por unos segundos | Contraste de 1.1 a 1 en el título y el párrafo al entrar (mínimo 4.5 a 1) | WCAG 1.4.3 |
| 2 | Subpáginas | La clase `is-entering` nunca se quita (sigue a los 6 s), y el contenido tarda en asentarse después de la cortina | Cortina de 1.45 s más la entrada | Doherty: la respuesta útil debe llegar en menos de 400 ms después de la transición |
| 3 | Reseñas | Muy larga y con demasiadas piezas | 13 pantallas de alto, 16 tarjetas y 32 píldoras | Hick y Miller; lo que pidió Ignacio: menos tarjetas y píldoras |
| 4 | Políticas | La más densa en texto | 752 palabras, 112 por pantalla (Cómo pedir tiene 38) | Miller; contenido escaneable |
| 5 | Políticas | Salta del H1 al H3 sin H2 | 1 H1 y 4 H3 | WCAG 1.3.1 |
| 6 | Inicio | Dos controles de sonido: el botón «Sonido» y la píldora punteada | — | Jakob: un control por función |
| 7 | Barra inferior | Con «Nosotras» serían 6 pestañas en 390 px, unos 65 px cada una, con etiquetas apretadas | — | Fitts y Hick: 5 como máximo |
| 8 | Reseñas | Las capturas pueden mostrar nombres o fotos de perfil de clientas | — | Privacidad: MACA debe aprobar y conviene recortar nombres y avatares |
| 9 | Redes | El embed de Instagram carga scripts y cookies de terceros | — | Rendimiento y privacidad: fachada con miniatura, el embed solo al tocar |
| 10 | Tono | Algunos textos suenan a reglamento («Cambios de turno prohibidos») | — | Voz de MACA: cálida y clara |

## Mejoras por subpágina, con su patrón de referencia

### Inicio
- Dejar un solo control de sonido, el del encabezado, y quitar la píldora punteada.
- Agregar, después del catálogo, un bloque corto que lleve a «Nosotras», con una foto de ellas trabajando. Flowerdose y Wuillemin ponen a la florista al frente: humaniza y da confianza.
- Cerrar con un pico final: una franja con el WhatsApp y la frase de marca antes del pie.

### Cómo pedir
- **Corregir el contraste** de la transición: interpolar el color del texto junto con el fondo, o cambiar de tema en un umbral con una transición corta de 200 a 300 ms. Nunca dejar texto claro sobre fondo claro.
- **Escena fija:** el ramo de la derecha se queda fijo mientras pasan los 4 pasos y cambia de estado en cada uno (el mensaje, el calendario, el anticipo, la entrega). Es el patrón de narrativa de los Sites of the Day, con una idea por pantalla.
- **Indicador de progreso** «1 de 4» que se llena al desplazar (Zeigarnik).
- Formas de pago con un ícono por método en lugar de párrafos.
- Cambiar el tono: «Cambios de turno prohibidos» → «El turno se elige antes; el mismo día ya no se puede cambiar».

### Políticas
- **Sobria y elegante, como pidió Ignacio:** conservar las cifras clave arriba y convertir cada grupo de políticas en preguntas en palabras de la clienta («¿Puedo cancelar?», «¿Y si no estoy en casa?», «¿Qué pasa si llega dañado?»). Cada pregunta abre su respuesta corta y debajo «Ver la política completa», de modo que no se pierde ninguna política, que es lo que Ignacio pidió.
- Encabezados en orden: H2 por grupo y H3 por pregunta.
- La fecha de la última actualización al pie.

### Reseñas
- **Menos y mejor:** una reseña destacada grande con la cinta de elogios, y debajo un mazo de polaroids que se desliza con el dedo (scroll-snap), con 6 a la vista y «Ver las 15 capturas» en una galería.
- Quitar la píldora «Destacada · Instagram» de cada tarjeta y dejar un ícono pequeño de la red de origen.
- Recortar nombres y fotos de perfil en las capturas y pedir el visto bueno de MACA antes de publicar.
- Meta: 5 pantallas o menos en el teléfono.

### Redes (cuando termine Antigravity)
- Solo publicaciones del día a día, con su URL exacta.
- **Fachada:** mostrar la miniatura y la fecha, y cargar el embed oficial al tocar. Así no se cargan scripts ni cookies de Meta en la primera visita.
- Cierre con «Ver todo en Instagram».

### Nosotras (nueva)
- Encabezado con una foto de Stephanie y Mayra con sus flores, como Flowerdose y Wuillemin.
- La historia en tres tiempos: cómo empezó, cómo trabajan y qué cuidan. Solo con lo que está en las fuentes; lo demás, marcado «Por confirmar con MACA».
- Una cita de ellas, si existe en los audios o videos transcritos, y una firma manuscrita como cierre.
- MACA aprueba nombres, fotos y textos antes de publicar.

## Reglas transversales

1. **Transición entre subpáginas:** cortina de 1.1 a 1.3 s con la etiqueta legible al menos 600 ms; tocar la pantalla la adelanta; al volver con «atrás», sin cortina.
2. **Contraste en todo momento**, también a mitad de una transición de color. Mínimo 4.5 a 1 en texto normal y 3 a 1 en títulos grandes.
3. **Una idea por pantalla en el teléfono:** 40 a 60 palabras por pantalla como guía, y lo largo en acordeones o «ver más».
4. **Píldoras solo para estado o filtro**, nunca como decoración.
5. **Barra inferior de 5 como máximo.** Propuesta: Ramos · Cómo pedir (con Políticas dentro, como su segunda mitad) · Reseñas · Redes · Nosotras.
6. **Sonido:** apagado por defecto, un solo control, sin sonido al desplazar y solo en gestos puntuales.
7. **Movimiento:** solo ease-out; 300 ms o menos en botones y paneles; las escenas largas solo cuando acompañan al scroll; con «reducir movimiento», cambios de opacidad cortos.
8. **Privacidad antes de publicar:** capturas sin nombres de clientas, embeds con fachada y el visto bueno de MACA para publicar.

## Prioridad para Antigravity

- **P1:** el contraste en las transiciones de Cómo pedir (1), retirar `is-entering` y la entrada después de la cortina (2), un solo control de sonido (6), los encabezados de Políticas (5) y la barra de 5 pestañas (7).
- **P2:** Reseñas con menos piezas (3), Políticas en preguntas con «ver la política completa» (4), la escena fija y el progreso de Cómo pedir, y el tono (10).
- **P3:** la fachada de Redes (9), el bloque «Nosotras» en el inicio y el pico final, y el recorte de capturas (8).

## Segunda auditoría, 28 de noviembre de 2026 por la tarde

Mismas mediciones, en 390 × 844, después de que Antigravity aplicara P1, P2 y P3 y los ajustes que pidió Ignacio.

| Punto | Antes | Ahora |
|---|---|---|
| Controles de sonido | 2 | 1, en el encabezado |
| `is-entering` después de la cortina | Nunca se quitaba | Se quita |
| Cortina | 1.45 s | 1.22 s, con la etiqueta legible |
| Barra inferior | 5 pestañas, 6 con «Nosotras» | 5: Ramos · Cómo pedir (Políticas dentro) · Reseñas · Redes · Nosotras |
| Contraste del encabezado al entrar | 1.1 a 1 en Cómo pedir | De 8.2 a 12.4 a 1; las transiciones de color se leen a 25 %, 50 % y 72 % del recorrido |
| Reseñas | 13 pantallas, 16 tarjetas y 32 píldoras | 2.5 pantallas, 7 tarjetas y 0 píldoras; mazo deslizable y las 15 capturas recortadas en un cajón |
| Políticas | 112 palabras por pantalla y sin H2 | Preguntas desplegables en palabras de la clienta, con «Ver la política completa»; encabezados en orden |
| Cómo pedir | Pasos en texto | Escena fija «Paso 1 de 4», íconos de pago y tono cálido |
| Nosotras | No existía | 3 tiempos y firma; lo no confirmado dice «Por confirmar con MACA»; aviso en el inicio |
| Redes | Fijadas de políticas | Publicaciones del día a día de Instagram y Facebook, cada una con su URL |

**Contra las referencias de Awwwards.** La landing ya sigue sus patrones principales:
- una idea por pantalla, una escena fija que avanza con el scroll y una transición con identidad;
- las personas al frente en «Nosotras», como Flowerdose y Wuillemin;
- fotografía y 3D del producto, y un cierre editorial.

Lo que la separaría de un Site of the Day: fotografía propia de las dueñas en su taller, que hoy depende de que MACA la comparta, y un detalle de interacción firma más allá de la cortina. Ninguno de los dos bloquea.

**Pendiente único:** Redes carga el script de Instagram al abrir la pestaña. Conviene una fachada: miniatura y fecha, y el embed oficial solo al tocar la publicación. Así no se cargan scripts ni cookies de Meta hasta que la visitante lo elige.

**Antes de publicar:**
- MACA aprueba nombres, fotos, textos y capturas de reseñas;
- se llenan los «Por confirmar con MACA» en la sesión del 2 o 3 de diciembre.
