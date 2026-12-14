# Crítica externa · tutoriales por pantalla (#352, P-37)

Leído: `ronda1.md`, `prototipo-tutoriales.html` y `08-protocolo-de-diseno.md`. Sin imágenes y sin `private`.

## Variantes
- **A**: tarjeta plegable. Enseña leyendo, deja una línea de ayuda fija (rompe la 8) y empuja la tabla. No.
- **C**: «?» con hoja. Nadie lo toca la primera vez (AG-353 P1), la hoja es fuera de alcance y tapa lo que explica. No.
- **B**: aviso que avanza con su ramo y su toque. Enseña tocando, respeta P-32 y no rompe reglas. La mejor, con arreglos.

## Hallazgos
1. **Major** · B sin cuenta: el paso 3 no aparece y el aviso del paso 2 queda sin «Entendido». Arreglo: «Entendido» en el paso 2 cuando Precios no se edita.
2. **Major** · Lector de pantalla: el aviso cambia sin `role="status"`/`aria-live` y el foco no se mueve, así que no se oye el paso. Arreglo: anunciarlo y llevar el foco al aviso.
3. **Major** · Dos dorados en el paso 2: fila en crema dorado y filo dorado del aviso juntos (reglas 5 y 6). Arreglo: en Precios el aviso va con filo `line`, no dorado.
4. **Major** · Regla 10: el aviso entra y sale en el flujo y mueve tabla y regla; «Cambiar» despliega 5 ramos en el sitio. Arreglo: reservar el alto del aviso y elegir ramo en globo anclado o hoja corta.
5. **Minor** · El paso 1 es una línea de ayuda disfrazada («Toca un precio y te muestro…», regla 8). Arreglo: mostrarlo solo tras el primer toque o como dato del ramo.
6. **Minor** · «Guarda o descarta abajo» repite los botones que ya se ven (regla 8). Arreglo: quitar la frase.
7. **Minor** · «la regla» no es palabra de florista. Arreglo: «Mueve el porcentaje y ves en cuánto lo vendes».
8. **Question** · La tabla junta «Precios y descuentos, con Calcular porcentaje» en un tutorial: ¿Calcular porcentaje no necesita su paso, o la regla graduada se explica dos veces?
9. **Question** · «hasta 5 ramos»: ¿qué ve una florista con más? Arreglo: cinco y «Ver todos».
10. **Question** · Al 200 % el paso 2 cae bajo el pliegue; solo vale si `reveal` existe de verdad. Comprobarlo en la app: el prototipo recorta con `overflow:hidden`.

## Veredicto
**B con cambios**: corregir 1–4 antes de programar. Sin Blocker: la estructura de B es la mejor de las tres.
