# Tareas

- [x] 1.1 Mostrar en Dates117 la pregunta de lista llena de días sin envío, con su texto y su botón, y cubrir la interacción con una prueba.
- [x] 2.1 Evitar que `datesAnswerFields` escriba el JSON completo sobre cambios ajenos en la cola vieja sin `base` y al fallar `encodeDates547`; rechazar con «Tienes 30 fechas propias; quita una para recuperar esta.» cuando corresponda. Probar ambos casos.
- [x] 2.2 Hacer caducar las preguntas cuando su fila cambia o desaparece, impedir que «Usar la mía» reviva una fila borrada, limitar a 20 y descartar las más viejas.
- [x] 3.1 Cambiar el texto de fila borrada a «En el otro teléfono se quitó X.» y explicar «Quitarla también» / «Conservarla». Prueba de vocabulario.
- [x] 3.2 Cambiar el aviso a `role="status"` con `aria-live="polite"` y mantener el filete entre secciones con el selector de hermanos.
- [x] 3.3 Corregir el comentario de `dateStore117.ts` para reflejar que no hay recarga.
- [x] 4.1 Verificar con `tsc` en app y shared y con `vitest` completo en app y shared.
- [ ] 4.2 Revisar código y diseño de forma independiente y registrar la evidencia antes del cierre.
