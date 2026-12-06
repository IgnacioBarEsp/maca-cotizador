# Evidencia de las luces en toda la landing

Revisión local de [#195](https://github.com/IgnacioBarEsp/maca-cotizador/issues/195). Se llena mientras avanzan las tareas; nada de lo que falta cuenta como PASS.

## Diseño elegido

Ignacio eligió en siete rondas, el 5 y el 6 de diciembre de 2026. La última elección, en el chat del 6 de diciembre, fue «Boton Zzz que solo aparece cuando estas en el modo noche». El prototipo, las capturas, las críticas de Codex y las pruebas en frío están en la carpeta privada de #195, que no se versiona.

## Desvío registrado

La spec de #142 dice que la luz manual se conserva al recargar, pero `luz-de-tarde.js` solo leía `?ambiente=`. Este cambio la guarda.

## Grupos 1 y 2: estado, hora y viaje del cielo (6 dic 2026)

Codex hizo dos pasadas. La primera era un esbozo que no portaba el motor elegido y se rechazó. En la segunda, Claude corrigió tres defectos: dos comentarios que se tragaban una llave, los acentos de los comentarios y `target` sin actualizar. También reescribió `luz-cielo.css`: tenía una regla sin selector, una `@media` sin cerrar, selectores muertos y piezas de otros grupos.

- **PASS · Sintaxis.** `node --check` de `luz-cielo.js`, `luz-de-tarde.js` y `qa-luz-de-tarde.mjs`.
- **PASS · QA de luces.** `node qa-luz-de-tarde.mjs` sobre 8090 en Chrome sin ventana, con `exceptions: []`. La QA se ajustó al diseño:
  - el viaje del cielo cuenta como capa de transición;
  - una visita nueva borra la luz guardada;
  - las horas de prueba son las del sol del 5 de diciembre: 03:00 Noche con Madrugada, 07:30 y 12:00 Día, 17:00 Atardecer, 18:45 y 23:59 Noche;
  - la primera música usa una hora de Atardecer calculada para el día en que corre.
- **PASS · Hora solar.** Sale el sol a las 07:10 y se pone a las 18:09 (430 y 1089 minutos), igual que NOAA.
- **PASS · Viaje de Día a Noche.** La luz visible pasa a Atardecer a los 2,33 s, en 1600 ms, y a Noche a los 3,34 s, en 300 ms. Al llegar, el arco es `#24384A`, los canales de la luna están en 1 y las sombras de noche en 1 y 0,9.
- **PASS · Madrugada a Atardecer.** El astro regresa: termina al centro (0,5 del ancho), con el canal de tarde y sin fase.
- **PASS · Interrupciones.** Cinco casos en el panel terminan en la luz elegida, con un solo radio marcado, sin animaciones ni temporizadores y sin errores en la consola:
  - Día → Noche y luego Atardecer;
  - Atardecer → Noche → Madrugada → Noche;
  - Noche → Madrugada y luego Día;
  - Día → Noche e ir a Cómo pedir;
  - la vuelta al inicio.
- **PASS · Persistencia.** Al elegir Madrugada se guarda `noche` / `madrugada`.
- **Pendiente:**
  - la captura del primer cuadro (1.3);
  - la pestaña oculta y el modo ligero (2.3);
  - el contraste cuadro por cuadro (5.2).
- **Nota:** en reposo, el arco de Madrugada todavía usa el azul de Noche. Su color propio llega con la paleta de Madrugada (grupos 3 y 4).
