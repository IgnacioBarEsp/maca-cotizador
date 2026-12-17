# E-086 · Landing L-06

Playwright con Edge emulado a 360 × 800 y a 1440 px de ancho. Vista previa final de Pages y verificación posterior en producción.

- El modal abre la foto y el GLB de Berenice en móvil.
- En escritorio los métodos se ven uno por vez; en móvil aparecen por renglón, igual que los dos turnos.
- Redes amplía de seis a nueve publicaciones y conserva el foco al usar teclado.
- En la pulsación sostenida sobre la luna, el salto y la señal táctil empiezan juntos en la emulación móvil.

Los 22 pares de imágenes y 22 pares de modelos respondieron en Pages. Cada variante móvil pesa menos. Se comprobó la respuesta 206 del audio y la versión anterior conservada.

[Revisión de la landing](../../../openspec/changes/archive/2026-12-17-finalize-landing-showcase/review.md) · [Despliegue](https://09b14128.maca-floreria.pages.dev/)

## Ajustes después de la prueba de Ignacio

- El aviso recupera el velo original de pantalla completa, la frase centrada y su flecha dibujada. El recorte del velo y la flecha siguen al engrane. La música empieza con un gesto explícito en la frase o en el engrane. El cierre por desplazamiento o Escape mantiene la visita en silencio.
- En Reseñas, la cinta ocupa todo el ancho y la pausa queda debajo, con objetivo de 48 × 48 px. El mazo usa scroll y snap nativos en pantallas táctiles. Sus flechas miden los destinos en cada paso.
- La pulsación lunar pide 560 ms. El salto dura 235 ms y la señal háptica arranca con él.
- En Día y Noche, al bajar más allá del arco se reproducen los costados una vez por entrada. Volver a subir y bajar en la misma pestaña conserva esa cuenta.

La captura de Ignacio mostraba el hueco a la derecha de la cinta. Las mediciones posteriores cubrieron los anchos 390 y 1440. WebKit con perfil de iPhone 13 comprobó las flechas del mazo. Edge con la misma pantalla comprobó el gesto táctil y las flechas. El iPhone físico queda pendiente.

La revisión [2b44729b](https://2b44729b.maca-floreria.pages.dev/) publicó los ajustes de Reseñas, ambientes y luna. La revisión del velo se probó en [08946750](https://08946750.maca-floreria.pages.dev/) a 360 y 1440 px.

El velo corregido y la flecha alineada se publicaron en [288eae9e](https://288eae9e.maca-floreria.pages.dev/).

## Reverso de Lyla

Ignacio marcó el papel café y el saliente pequeño en seis ángulos. Se ajustó la malla local alrededor de esos dos puntos y se conservó el pliegue exterior del envoltorio. Se compararon frente, reverso y giros laterales a escala de catálogo. Las tres texturas de cada GLB coinciden byte por byte con su original. El GLB de escritorio pesa 2.50 MB y el móvil 1.29 MB. La vista previa del paquete es [53c25147](https://53c25147.maca-floreria.pages.dev/).

## Cierre del aviso y entrega de Lyla

El velo se ciñe a un máximo de 4.5 segundos antes de iniciar su salida. El engrane abre el panel con toque, clic o teclado. La música arranca con el gesto en el aviso o en el engrane mientras el aviso sigue visible. El volumen inicial es 35 % y el control respeta la preferencia guardada. Se comprobó el cierre automático incluso con foco en la frase.

El paquete [63465a3e](https://63465a3e.maca-floreria.pages.dev/) incluye el ajuste táctil y el reverso de Lyla en sus dos tamaños. El retorno inmediato es [288eae9e](https://288eae9e.maca-floreria.pages.dev/).

## Aviso breve y halo del engrane

| Revisión visual | Evidencia |
| --- | --- |
| Elegido por Ignacio | L-06, aviso original de cerca de dos segundos, regreso del halo dorado y primer toque musical. |
| Huecos y proximidad | En la captura de 360 × 800, la flecha termina debajo del engrane y el halo usa su mismo centro. La frase conserva su posición. |
| Alcance de los patrones | El halo acompaña la entrada. Los ajustes y la música siguen disponibles después de que el velo desaparece. |
| Símbolo | El engrane abre ajustes. Su descripción accesible anticipa el arranque musical en el primer toque. |
| Familia visual | Se recuperó el borde dorado del icono anterior. Con movimiento reducido se muestra fijo. |

Edge comprobó el cierre del velo, el primer toque después de que éste desaparece y la primera activación en visitas recurrentes. El panel abre en ese mismo toque y el siguiente conserva la reproducción. Se probaron 360 px, 1440 px y movimiento reducido en la [vista previa 2b187bac](https://2b187bac.maca-floreria.pages.dev/).

[Publicación 55520781](https://55520781.maca-floreria.pages.dev/) · [Retorno 63465a3e](https://63465a3e.maca-floreria.pages.dev/)

## Cabecera móvil de Nosotras y seguimiento temporal

| Revisión visual | Evidencia |
| --- | --- |
| Elegido por Ignacio | L-06, mantener la cabecera de Nosotras visible en móvil y enlazar la consulta a una página temporal. |
| Huecos y proximidad | En Edge, el título quedó visible durante el recorrido. Quedó a 40 px de la cabecera principal a 360 × 800 y a 28 px en la pantalla de 710 px de alto. |
| Alcance de los patrones | El recorrido mantiene el mismo gesto de desplazamiento. Sus accesos tienen al menos 48 px. |
| Símbolo | La acción describe el destino de seguimiento. La página temporal rotula por separado el acceso a WhatsApp. |
| Familia visual | La cabecera conserva su tipografía y reglas. La página temporal usa el logotipo, la tipografía y el botón de la landing. |

Los enlaces de Cómo pedir y del pie abren la página temporal de seguimiento. Se comprobó el aviso, el destino de WhatsApp y el regreso a Cómo pedir. Ignacio confirmó que la consulta real todavía no está publicada. La referencia del taller sigue siendo local.

DeepSeek Flash verificó de forma independiente la cascada del encabezado y los enlaces de la página temporal.

[Vista previa 76ad9022](https://76ad9022.maca-floreria.pages.dev/) · [Publicación acc3186c](https://acc3186c.maca-floreria.pages.dev/) · [Retorno 55520781](https://55520781.maca-floreria.pages.dev/)

## Gestos, portada de Cómo pedir y carga móvil

| Revisión visual | Evidencia |
| --- | --- |
| Ajuste solicitado por Ignacio | L-06, un tramo por gesto y espacio para la firma en Nosotras. Cómo pedir centrado desde la entrada y enlace del mismo color. |
| Huecos y proximidad | A 360 × 710 la foto se sobreponía 20 px a la firma. Ahora empieza 13 px debajo. En Cómo pedir, el centro dejó de bajar 50 px en escritorio y 77 px en móvil al entrar. |
| Alcance de los patrones | El límite de avance actúa en el recorrido móvil. Al salir del cierre y con texto al 200 % en una pantalla baja, el desplazamiento vuelve a ser nativo. |
| Símbolo | Los accesos de capítulo conservan sus nombres. El enlace «Consultar estado de tu pedido» identifica el destino. |
| Familia visual | Los tres enlaces de Cómo pedir toman el mismo color durante el día, el atardecer y la noche. Las áreas de toque miden al menos 44 px. |

En Edge móvil emulado, un gesto rápido recorre un capítulo de Nosotras. Se probaron el regreso, el gesto corto o cancelado, la salida al pie, el acceso directo por capítulo y la carga de sus imágenes. La separación de la firma y la foto se comprobó también en WebKit. Cómo pedir abre centrado antes de desplazar en escritorio y móvil. En escritorio permanece en el mismo centro después de dos movimientos cortos de rueda.

| Carga inicial móvil a 390 × 844 | Antes | Después |
| --- | ---: | ---: |
| Portada | 844 436 bytes, 37 solicitudes | 759 486 bytes, 37 solicitudes |
| Nosotras | 1 388 582 bytes, 43 solicitudes | 609 257 bytes, 34 solicitudes |

Captura de tráfico con caché vacía y emulación de red y CPU en Edge. El catálogo sirve una variante WebP de 600 px según la pantalla. En Nosotras las fotos de capítulos se piden al acercarse a ellos o elegirlos.

[Vista previa 02b13d79](https://02b13d79.maca-floreria.pages.dev/) · [Retorno acc3186c](https://acc3186c.maca-floreria.pages.dev/)
