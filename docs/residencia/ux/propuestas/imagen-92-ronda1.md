# Imagen de referencia (#92): ronda 1

Prototipo: [prototipo-imagen-92.html](prototipo-imagen-92.html). Capturas a 360 × 800, datos ficticios: [A](imagen-92-ronda1-a.png), [B](imagen-92-ronda1-b.png), [C](imagen-92-ronda1-c.png). Las capturas muestran «Con foto» en la cotización; C con la hoja abierta. El prototipo tiene los demás estados (sin foto, cargando, error, quitar + deshacer) y la pantalla del pedido.

## Paso 0 (08 §4)

- Un dato no lo arregla: hoy no existe dónde poner la foto (F-03: «Sin foto (#92)»).
- Modelo mental (fuente: issue #92, E-007 H1): la clienta manda fotos por chat; producción las busca en el chat; la florista quiere verlas junto al pedido.
- Límite por cotización: el issue no fija el número. Prototipo: 3.
- Pasan al pedido (D-022). No salen en lo compartido salvo elección explícita: el prototipo solo lo dice como dato; falta decidir si hay interruptor.

## Flujo: no existe en 10-flujos; tira propuesta (sin editar 10)

F-03 solo dice «Sin foto (#92)»; F-07/F-08 no mencionan fotos. Propuesta **F-03b Foto de referencia**:

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Ajustar la cotización | Agregar foto | dato | Selector del sistema; fila «Guardando foto…» con «Cancelar»; luego la foto, comprimida |
| Ajustar la cotización | Tocar la foto | pantalla | La foto grande, ‹ Atrás |
| Ajustar la cotización | Quitar | dato | La foto sale; «Foto quitada · Deshacer» en su lugar |
| Pedido (detalle) | Ver / Quitar | dato | Las mismas fotos, «Vienen de la cotización C-0012» |

- Error de guardado: la fila dice «No se pudo guardar la foto» con «Reintentar»; la foto no cuenta.
- Quitar se revierte con «Deshacer» (8 s en el prototipo; en la app, hasta salir de la pantalla).
- Toques estimados: 1 agregar + selector del sistema (1–2); quitar 1 (A), 2 (B), 3 (C).

## Variante A: filas en el lugar

Sección «Fotos de referencia · 2 de 3», una fila por foto (miniatura 56, «Foto 1», «Quitar»), «+ Agregar foto» al final, línea «Pasan al pedido · No salen en lo que compartes».

Cuatro preguntas:
1. Huecos y acciones lejos: no; «Quitar» está en la fila de su foto, «Agregar» al final de la lista. Miniatura chica: la foto se ve poco hasta tocarla.
2. Patrones fuera de alcance: no. «+» al final de la lista es para filas iguales: sí.
3. Símbolos dobles: no. «+» solo agrega.
4. Misma familia: sí; es una lista como Clientes.

Reglas que rompe: ninguna clara. Roza la 8 con la línea «No salen en lo que compartes» (es un dato, no ayuda). «Quitar» en `danger`: el token es para errores y cancelaciones; es un borrado reversible.
Toques: agregar 1, quitar 1, deshacer 1.

## Variante B: foto arriba y cinta

La foto actual a todo el ancho bajo la barra (como la foto del ramo), cinta de miniaturas de 48 con «+», «Quitar esta foto» y «Foto 1 de 2».

Cuatro preguntas:
1. Huecos y acciones lejos: no; la foto es lo más grande y se ve sin tocar. «Quitar esta foto» actúa sobre la foto elegida, no sobre otra: hay que elegirla antes.
2. Patrones fuera de alcance: sí. «Foto del ramo arriba» es solo para el ramo y el pedido; aquí se confunde con la foto del ramo.
3. Símbolos dobles: sí. Una foto arriba dice «este es el ramo» y «esta es la referencia de la clienta».
4. Misma familia: parcial; el título baja del primer plano y rompe la regla 1 (el protagonista es la foto, no «Ajustar la cotización»).

Reglas que rompe: 1 (protagonista), 6 (foto arriba, dos significados), 10 (agregar o quitar la primera foto mueve todo el esqueleto). Patrón «Foto del ramo arriba» fuera de alcance.
Toques: agregar 1, quitar 2 (elegir y quitar), deshacer 1.

## Variante C: fila resumen y hoja corta

Una fila «Fotos de referencia · 2 de 3» con la primera miniatura y ›; abre una hoja corta con una cuadrícula (cada foto con «Quitar», «+ Agregar») y «Listo».

Cuatro preguntas:
1. Huecos y acciones lejos: sí; la acción pasa a otra capa y la foto no se ve sin abrir. La pantalla queda limpia.
2. Patrones fuera de alcance: sí. La hoja corta es para capturar 2 a 4 datos; aquí administra una lista.
3. Símbolos dobles: no.
4. Misma familia: sí, pero se parece más a Ajustes que a una cotización.

Reglas que rompe: 9 (un cambio corto y reversible va sobre el dato, no en una hoja) y el alcance de «Hoja corta». Ver una foto grande abre una pantalla sobre la hoja: una cosa sobre otra.
Toques: agregar 3 (abrir, Agregar, Listo), quitar 3, deshacer 1.

## Mínimos verificados (Playwright, Edge)

- Objetivos ≥ 48 px en los 3 prototipos, 5 estados, 2 pantallas, con y sin la hoja de C: sin violaciones.
- Texto al 200 % (raíz 32 px): sin desbordes horizontales ni cortes. Se corrigió «Agregar» de C, que partía la palabra: la cuadrícula ahora baja de columnas.
- Sin errores de consola.
- Contraste: solo tokens de 08; `danger` y `blue` sobre crema pasan 4.5:1. Las fotos son ficticias (dibujos vectoriales).

## Recomendación: A

- Cumple las diez reglas sin excepción, no mueve el esqueleto (la sección ocupa su lugar con o sin foto) y la acción vive junto a su dato (regla 9).
- Menos toques en lo usual: quitar en 1 y agregar en 1.
- B muestra mejor la foto, pero confunde la referencia con la foto del ramo y rompe 1, 6 y 10. C es la más limpia, pero esconde la foto tras una hoja.
- Mejora a probar en ronda 2: ver la foto sin salir (miniatura más grande en la fila), y si hace falta un interruptor «Incluir al compartir» por foto.

## Pendientes

- Número de fotos por cotización y tamaño comprimido (ADR #88).
- Si la exclusión de lo compartido necesita elección explícita visible (interruptor) o basta el dato.
- Crítica externa (Gemini, Codex o kimi) antes de elegir; esta ronda no la incluye.

## Ronda 2: A2 (elegida por delegación a partir de A)

Prototipo: A2 en [prototipo-imagen-92.html](prototipo-imagen-92.html), junto a A, B y C (sin borrarlas). Capturas a 360 × 800 en Edge, datos ficticios: [cotización](imagen-92-ronda2-cotizacion.png), [pedido](imagen-92-ronda2-pedido.png), [visor](imagen-92-ronda2-visor.png), [estado lleno](imagen-92-ronda2-lleno.png). Al 200 %: [cotización](imagen-92-ronda2-cotizacion-200.png), [pedido](imagen-92-ronda2-pedido-200.png), [visor](imagen-92-ronda2-visor-200.png), [lleno](imagen-92-ronda2-lleno-200.png).

### Qué cambió y por qué (crítica externa)

| Cambio | Por qué |
|---|---|
| Cuadrícula de 2 columnas (~150 px) en el lugar de las filas de A, como foto-dato. Al tocar: pantalla completa con zoom (botón «Acercar», doble toque) y deslizar entre fotos («‹ Anterior», «Siguiente ›» como alternativa sin gestos) | En 56 px la referencia no se distinguía; la florista necesita ver el color y la forma |
| Nota corta opcional por foto («Nota (opcional)», p. ej. «así, pero en rojo»); es el texto alternativo de la foto | La foto sola no dice qué se quiere de ella; da accesibilidad sin pedir un paso más |
| «Quitar» en texto neutro (tinta), no `danger`; «Deshacer» dura hasta salir de la pantalla (sin temporizador de 8 s) | Es un borrado reversible; `danger` es para errores y cancelaciones. 8 s castiga a quien se distrae |
| En el pedido, las fotos van arriba, tras Ramo y Entrega; la primera a todo el ancho de la columna, las demás en cuadrícula, solo lectura | Para armar el ramo sin tocar nada. Quitar y editar notas se quedan en la cotización |
| Límite de 3; lleno: «3 de 3 · Quita una para agregar» en lugar de «+ Agregar foto» | Dice qué hacer, no solo que no se puede |
| «Pasan al pedido · No salen en lo que compartes» junto a las fotos (cotización) y «Vienen de la cotización C-0012 · No salen en lo que compartes» (pedido) | El dato visible evita la duda de si la clienta las verá |
| Visor: el nombre accesible contiene el texto visible («Foto 1 de 3. así, pero en rojo»; «‹ Atrás» sin `aria-label` distinto; «Quitar foto 1» contiene «Quitar») | Etiqueta en el nombre (WCAG 2.5.3); en A, «Volver» no contenía «‹ Atrás» |

Foto de referencia en la fila de la cotización: grid `auto-fill` con mínimo 9 rem: 2 columnas a 360, 1 columna al 200 %.

### Regla de retención propuesta (para el código; no decidida)

- Borrar las fotos 30 días después de entregar el pedido, o al vencer o cancelar la cotización (lo que ocurra antes).
- Quitar EXIF y GPS al comprimir, antes de guardar.
- Nunca convertirlas en catálogo ni reutilizarlas fuera del pedido (son de la clienta).
- No salen en el PDF, el mensaje ni el enlace que se comparten.
- El límite de 5 fotos se revisará contra el ADR-001 (almacenamiento y tamaño) antes del código; el prototipo usa 3.

### Tira del flujo F-03b (propuesta; 10-flujos no se edita aquí)

| Pantalla | Acción | Lugar | Queda |
|---|---|---|---|
| Ajustar la cotización | «+ Agregar foto» | dato | Selector del sistema; celda «Guardando foto…» con «Cancelar»; luego la foto en la cuadrícula, comprimida y sin EXIF |
| Ajustar la cotización | Escribir la nota (opcional) | dato | Se guarda al escribir; es el texto alternativo |
| Ajustar la cotización | Tocar la foto | pantalla | Visor a pantalla completa: zoom, deslizar, ‹ Atrás |
| Ajustar la cotización | Quitar | dato | La foto sale; «Foto quitada · Deshacer» arriba de la cuadrícula hasta salir de la pantalla |
| Ajustar la cotización | Lleno (3 de 3) | dato | «3 de 3 · Quita una para agregar» |
| Pedido (detalle) | Ver las fotos | dato | Tras Ramo y Entrega: la primera a todo el ancho, notas debajo; tocar abre el visor |

- Error de guardado: celda «No se pudo guardar la foto» con «Reintentar»; no cuenta para el límite.
- Toques: agregar 1 + selector (1–2); quitar 1; deshacer 1; ver en grande 1.

### Mínimos verificados (Playwright, Edge, `file://`)

- Objetivos ≥ 48 px: 0 violaciones en 6 estados × cotización, pedido y visor, a 360 y al 200 %.
- Sin desbordes ni cortes horizontales (botones, textos, columna), a 360 y al 200 %.
- Sin errores de consola.
- Pendiente: pinch real y deslizar real en el S21 (el prototipo simula zoom con botón/doble toque y deslizar con puntero); TalkBack.
