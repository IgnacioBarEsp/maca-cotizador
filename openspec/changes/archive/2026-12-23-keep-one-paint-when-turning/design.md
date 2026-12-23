## Context
#675 dejó cada ramo con la foto al frente y otra pintura para el giro. El frente gustó; el paso entre las dos se nota. Ignacio vio primero un paso más suave («mejoró, pero aún se sigue viendo el cambio») y después la pintura única en Mary y Frida, que aprobó para los otros 20.

## Goals / Non-Goals
Que nada cambie al girar y que los lados tengan la calidad del frente. No se rediseña ningún ramo.

## Decisions
1. **Una sola pintura (galería L-16).** Lo que no depende del ángulo no puede saltar. Se descartó alargar el paso entre pinturas: el cambio seguía a la vista.
2. **La foto manda donde ve bien.** El resto se pinta en diez vistas, del frente hacia atrás, y cada vista parte de lo que ya pintó la anterior. En el reverso solo hay papel, sin flores inventadas.
3. **La malla queda en la forma que calca la foto.** Ya no hace falta `_DESPL`: el modelo pesa menos y el sombreador hace menos trabajo.
4. **Solo el círculo de luz.** Sin la línea, la entrada baja de 2.5 a 2.2 s. La luz sale 0.1 s después del relevo.
5. **Respaldo.** `preparar` devuelve `null` si no encuentra el material `ramo`, y entonces corre el barrido anterior. Las sondas distinguen los dos caminos.
6. **Los guiones de pintura no se versionan.** Dependen de las fotos y rutas de la PC de Ignacio; quedan en su carpeta privada.

## Risks / Trade-offs
- De lado, la forma de cada flor sigue siendo la del modelo anterior; los rediseños esperan créditos de Tripo.
- En Maite, el dibujo de seis margaritas caía sobre otras flores y se rompía de lado. Ahora son piezas propias, con el dibujo de la foto y giradas hacia donde mira el ramo; la hoja de papel de adelante también es una pieza.
- En Berenice, la foto y la forma no coinciden flor por flor. Donde la foto cae sobre otra pieza manda la pintura de la forma, con la luz de la foto: de frente, algunas hojas y la orilla de algunas flores difieren de la foto.
- Los lados y el revés son una interpretación: la florería no tiene fotos de esos ángulos.
