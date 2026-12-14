# Ayuda (#175) · ronda 1

Prototipo: [prototipo-ayuda.html](prototipo-ayuda.html). Capturas 360 × 800: [A](ayuda-ronda1-a.png), [B](ayuda-ronda1-b.png), [C](ayuda-ronda1-c.png).
Flujo: Ajustes → Ayuda (desde #141). Tokens de `theme.ts`; moño bajo el título (permitido en Ayuda, tabla 3).

## Respuestas verificadas en el código

- Pendientes: `HomeScreen.tsx` muestra «Pendientes» (hasta 3: borrador, enviada, vencida) y «Ver todas». El apartado y «Ver todas» son de #171.
- Compartir: `QuoteShareScreen.tsx`, acción «Enviar» (o «Enviar texto» si falla la imagen; «Enviar otra vez»).
- Vigencia y anticipo: `QuoteRulesScreen.tsx`, «Reglas de tus cotizaciones», vigencia 1–60 días, anticipo 0–100 %, «Guardar reglas»; sin cuenta solo se leen.
- Sin internet: **no verificado** en el código del taller. Respuesta provisional («se guarda en el teléfono; enviar necesita conexión»). Confirmar con #174 antes de programar.
- Contacto: el número autorizado de soporte no está en el repo; el prototipo usa el fallback «Copiar número». `clientContact.ts` ya abre `wa.me`.

## A · Preguntas completas que se abren en el lugar (idea del 2 de diciembre)

Cuatro filas en serif con la pregunta entera; una respuesta abierta a la vez; «Contactar a Ignacio» en contorno a lo ancho tras la lista; diagnóstico plegado al final.
1. Huecos/acciones lejos: no. El enlace de la respuesta vive dentro de ella. El contacto queda tras la lista, no al fondo tras un hueco.
2. Patrón fuera de alcance: no. Botón de contorno a lo ancho es la única acción; el diagnóstico plegado es una fila más.
3. Símbolo con dos significados: el chevrón gira (cerrado/abierto) y un solo sentido; el moño solo firma.
4. Misma familia que Clientes/Precios: sí (crema plana, divisores con 4 filas, serif nombra).
Regla que rompe: ninguna. Riesgo: preguntas largas ocupan dos líneas; la respuesta abierta empuja el contacto hacia abajo (rule 10 aceptable, el esqueleto de arriba no se mueve).

## B · Contacto arriba, temas numerados

Contacto primero («¿Algo no sale?»), luego cuatro temas cortos con número; la pregunta completa aparece dentro al abrir.
1. Huecos: no; pero el contacto arriba pesa más que el contenido de ayuda.
2. Patrón fuera de alcance: el número en serif no existe en 08; la pregunta completa queda oculta hasta abrir.
3. Símbolo doble: el número y el chevrón compiten (orden y abrir).
4. Familia: parcial; recuerda a Precios, pero el botón arriba rompe la jerarquía de «una tarea y un protagonista».
Regla que rompe: 1 (dos protagonistas) y el criterio de #175 de preguntas completas visibles. No recomendada.

## C · Lista de temas, cada uno en su pantalla

Fila serif con tema + pregunta en sans pequeña; toca y abre pantalla con la respuesta y «‹ Ayuda».
1. Huecos: no; pero toda lectura breve cuesta un viaje de pantalla (2 toques + regreso).
2. Patrón fuera de alcance: no, pero rompe la regla 9 (leer algo breve no merece otra pantalla).
3. Símbolo doble: no.
4. Familia: sí, como Clientes (fila con chevrón → pantalla).
Regla que rompe: 9 y 10 (un texto corto abre una pantalla; pierde el lugar). Incumple «se expande en el lugar» de #175.

## Recomendación

**A.** Cumple #175, no rompe reglas, 1 toque por respuesta y no se pierde el lugar. Pulido para ronda 2: confirmar la respuesta de «sin internet» con #174, el número real del contacto y el foco/48 px al regresar de Reglas.
Crítica externa: pendiente (no se pidió en esta ronda).

## Ronda 2

- A2 conserva varias respuestas abiertas y enlaza «Sin internet» con el diagnóstico. El enlace lo abre y lleva allí el foco.
- «Contactar a Ignacio» intenta abrir WhatsApp. La alternativa ofrece el número ficticio +52 000 000 0000 y «Copiar», con un objetivo mínimo de 48 px.
- El texto del diagnóstico, el número y la barra crecen al 200 %. El regreso a Ayuda devuelve el foco al control de origen.
- Queda pendiente confirmar el guardado sin internet con #174 antes de programarlo.
