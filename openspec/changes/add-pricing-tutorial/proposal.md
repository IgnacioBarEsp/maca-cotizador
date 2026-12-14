## Why

La auditoría de tutoriales (P-39, #352) encontró que Precios y descuentos y Calcular porcentaje son un cálculo (costo × factor y luego un porcentaje) que la florista no ve de dónde sale. Ignacio pidió aprender tocando un caso propio, no leyendo. La variante B se eligió por delegación tras la crítica externa (ronda 1, sección 6).

## What Changes

- Precios y descuentos: la leyenda dice «Con tu ramo «…» · te cuesta $X» y «Cambiar» abre en su lugar hasta 5 ramos con costo, los cotizados más recientemente primero.
- La primera vez que Precios es editable, tocar un precio escribe una línea dentro de la fila elegida, entre la fila y la regla, en una región viva `polite` que no mueve el foco. Al soltar dice «Queda en $P y te quedan $G.» con «Entendido», que marca el tutorial una sola vez (`tutorialPrecios`, patrón P-32). Nunca guarda por ella.
- Calcular porcentaje, con el tutorial activo, dice en su resultado «Lo das en $X: es Normal con N % menos y te quedan $G.», con la misma marca y sin paso propio.
- Sin cuenta no aparece sola ni se marca; espera el aviso de Cotizar (`firstTip`) y los conflictos o fallas de precios.
- Ayuda: «Volver a ver» con «Bienvenida» y «Cómo sale el precio», que no toca la marca.
- Club Florece: la regla dice «faltan N para su d'tallito sorpresa» (#199), sin beneficios nuevos.
- Guarda de doble toque (#358): una acción real entre medias (editar, agregar, elegir, «Deshacer») la cancela, así un toque deliberado no se pierde; «Deshacer» de «Descartar cambios» arma la guarda para que un doble toque no vuelva a descartar.
- Pruebas Edge de Ajustes al día con la pantalla actual (fila con bloque elegido, «Máxima seguridad» de P-30).

## Contradicción registrada

El modo de precios es `independent`: mover Normal no ajusta Mayoreo ni Promoción. La línea al soltar no dice «se ajustan solos» como el diseño; se respetó el código.

## Non-goals

- Tutoriales de otras pantallas, beneficios nuevos del Club Florece, cambiar el modo de precios o guardar por ella.

## Surfaces

`ui`, `documentation`. Sin cambio de datos, protocolo ni Worker; la marca vive en el teléfono como la de bienvenida.

## Rollback

Revertir el PR. La marca `tutorialPrecios` que quede guardada se ignora sin el código.
