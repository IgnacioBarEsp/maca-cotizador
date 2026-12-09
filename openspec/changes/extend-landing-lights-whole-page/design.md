## Context

«Luz de tarde» (#142) vive en `landing/luz-de-tarde.js` (1476 líneas) y `landing/luz-de-tarde.css`. Se carga después de la hoja y el script de la landing y toma la música por el puente `window.__macaAudioBridge`.

Hoy `applyAtmosphereAttr` cambia `body[data-atmosphere]` de golpe y fija `--atmo-ms` en 1,8 s. Las capas se funden con transiciones CSS. Las capas de Día y Atardecer, salvo las estrellas de Noche, solo viven en la portada y el catálogo.

Ignacio eligió el diseño en siete rondas sobre un prototipo privado: una capa encima de la casa que intercepta clics y observa atributos. Ese prototipo es la referencia de comportamiento y de medidas; no se copia. La crítica de Codex de la ronda 7 marcó como Majors dos radios marcados a la vez y un observador de toda la página. Los dos venían de tener dos dueños del estado.

**Desvío registrado.** La spec vigente dice que la luz manual «conserva la elección al recargar». El código no la guarda: solo lee `?ambiente=`. Este cambio la guarda, porque la primera pintura la necesita.

El dueño es la landing estática de MACA. No hay datos, Worker ni app involucrados.

## Goals / Non-Goals

**Goals:**
- Llevar a `landing/` el diseño elegido en #195 con un solo dueño del estado de la luz.
- Cumplir las medidas del prototipo:
  - contraste en el viaje y en reposo;
  - 14 interrupciones sin estados colgados;
  - exactamente un radio marcado;
  - menos cuadros lentos que hoy con la CPU cuatro veces más lenta.
- Mantener intactos el sonido, el catálogo y Nosotras de #142.

**Non-Goals:**
- Publicar la página.
- El contenido de Redes.
- El precio (D6).
- Mañana o Durazno como luz propia.
- Cambiar la app.
- Agregar librerías.

## Decisions

1. **El estado de la luz tiene un solo dueño: `luz-de-tarde.js`.**
   - Guarda la luz elegida, la fase (Madrugada), la elección manual y su persistencia, la hora solar, los radios, la píldora y el Zzz.
   - Los radios y la píldora siguen siendo tres. Madrugada es una fase de Noche (`html[data-fase="madrugada"]`), no una cuarta luz.
   - Alternativa descartada: llevar la capa del prototipo tal cual. Pide clics interceptados en captura, observadores de atributos y un segundo estado. Así nacieron los Majors de la ronda 7.

2. **El viaje es un módulo aparte: `luz-cielo.js` y `luz-cielo.css`.**
   - Dibuja el astro, el cielo, las sombras, el arco de la portada y las superficies, pero no guarda estado.
   - El contrato con la casa es una sola llamada: `viajar({ hacia, fase }, aplicar)`. El módulo llama a `aplicar(luz, ms)` cada vez que el cielo cruza un límite:
     - entre claro y oscuro, la tinta cambia en 300 ms;
     - entre Día y Atardecer, el ambiente cambia en 1600 ms.
   - En Cómo pedir y Redes, que tienen su propio cielo, la luz se aplica al empezar el viaje. El astro viaja igual.
   - Sin el módulo, con movimiento reducido o con la pestaña oculta, la casa aplica la luz de una vez, como en #142. El rollback por partes queda así simple.
   - En `applyAtmosphereAttr`, el atributo se retrasa hasta cada límite en lugar de ponerse y revertirse. Los radios y la píldora muestran la elección desde el clic.
   - Alternativa descartada: meterlo todo en `luz-de-tarde.js`. Pasaría de 2400 líneas, con una revisión más difícil y sin un corte limpio para revertir.

3. **La línea de tiempo del viaje se mide en T, con periodo 1.**
   - Paradas: Día 0,25; Atardecer 0,52; Noche 0,80; Madrugada 0,87.
   - El viaje usa Web Animations con la curva `cubic-bezier(.37,0,.63,1)`. Dura `clamp(|ΔT| · 7000, 2200, 5000)` ms.
   - Los cuadros se reparten según cuánto cambia el color: 35 % por la distancia del astro y 65 % por la diferencia Oklab del cielo, con la claridad al doble.
   - De Noche o Madrugada a Atardecer, T baja en vez de dar la vuelta.
   - El cielo en reposo es el B: tres colores con el fondo de la casa en medio.
   - Alternativa descartada: transiciones CSS por atributo. No permiten seguir una sola T ni interrumpir desde donde va.

4. **Las sombras y superficies siguen a T.**
   - Las sombras de Atardecer y Noche de la casa (`.atmo-dusk-vignette` y `.atmo-edge-shade`) cambian su opacidad por funciones de T, en lugar de un cambio de imagen. Tarde: crece de 0,27 a 0,50 y se va de 0,60 a 0,74. Noche: crece de 0,58 a 0,76 y se va de 0,04 a 0,16.
   - El arco de la portada se anima por Web Animations, con su color mezclado en Oklab.
   - Los marcos de los ramos y las franjas del catálogo cambian en 1,4 s, con propiedades registradas por `@property`.

5. **Los motivos se ven en todas las páginas.**
   - Se quita el candado que limita las capas a la portada (P1-A), con menos opacidad en Reseñas, Redes y Cómo pedir.
   - Los pétalos se dibujan solo con `data-atmosphere="dia"`, con color y brisa: 8 en escritorio y 5 en celular, con una ráfaga cada 20 s. Nosotras va sin pétalos.
   - Desvío aprobado (6 dic, confirmado el 10 dic): las lianas de Atardecer en Cómo pedir se apagaron porque chocaban con las ramas de los costados. Cómo pedir usa las ramas de `ramas-tarde.js`, como el resto de la página.

6. **Paletas por variables de la casa.**
   - Día azul: el azul de Atardecer de siempre pasa al logo, la píldora activa y los filtros de Día.
   - Atardecer: el rosa de la casa (encabezado `#9A6268`, botones `#84525A`, fondo `#F2E2DD`). Una variable de avance por scroll lo tiñe a lo más hasta la mitad hacia Durazno.
   - Sin banda en el encabezado: el logo usa la máscara de Nosotras.
   - `theme-color` sigue a la página en cada luz y fase.

7. **La hora sale del sol.** La aproximación NOAA calcula la salida y la puesta en Zamora (19,98 N, 102,28 O; UTC−6). Atardecer empieza 90 minutos antes de la puesta y Noche, 30 minutos después. Entre las 00:00 y la salida del sol, la Noche por hora se ve como Madrugada. Se prueba con fechas fijas.

8. **El Zzz es un botón más del grupo de sonido.** Retirado el 9 dic: ver la decisión 25.
   - Mide 48 px, usa el icono de la casa y lleva `aria-pressed`.
   - Tiene `hidden` fuera de Noche, así que no recibe foco.
   - Activarlo pide a la casa la fase. El guiño de la frase 3 sale una vez por visita, guardado en `sessionStorage` con `try/catch`.

9. **La primera pintura usa un script en línea, como primer hijo de `<body>` en `index.html`.** Lee `?ambiente=` y la elección guardada, y pone `body[data-atmosphere]`, `html[data-fase]` y `theme-color` antes de pintar. Va en `body` porque la casa pinta con `body[data-atmosphere]`. No carga nada externo.

10. **Modo ligero.** Se activa con `navigator.connection.saveData`, con 4 núcleos o menos o con 4 GB de memoria o menos; el S21 no entra. Usa un cielo de un color, menos cuadros (20 por tramo), motivos quietos y nada de pétalos.

11. **Toques.** Un manejador pasivo en el documento ignora botones, enlaces, imágenes, tarjetas, texto y superficies. Suelta a lo más 6 motivos de la luz actual, con al menos 0,28 s entre ráfagas, y borra cada nodo al terminar.

Costo y licencias: solo APIs del navegador (Web Animations, `@property` y Oklab en `color-mix`). No hay dependencias nuevas ni costo. El mantenimiento queda en dos archivos con dueño claro, y la capacidad de una persona alcanza porque el prototipo ya resolvió el diseño.

## Risks / Trade-offs

- [Rendimiento en el S21] → Solo se animan posición, transparencia y colores de fondo, sin desenfoque animado. El modo ligero baja la carga. Se mide en el S21 antes del cierre.
- [Regresión de #142] → Corren `qa-luz-de-tarde.mjs` y las QA de sonido y de Nosotras, y se comparan capturas de la portada, el catálogo y Nosotras.
- [Contraste a medio viaje] → Una sonda mide el título cuadro por cuadro. El umbral es a lo más 0,1 s por debajo de 3:1.
- [Estados cruzados entre la elección manual, la fase y la hora] → Hay un solo dueño, y la QA repite las 14 interrupciones del prototipo.
- [El script de la primera pintura duplica la lógica de la hora] → Solo lee lo guardado y `?ambiente=`; la hora solar se aplica al activar la música.
- [Sobrecarga visual] → Se aplica el protocolo 08: un solo momento dorado (el botón de WhatsApp) y nada fuera de lo elegido. La revisión adversarial incluye diseño y prueba en frío.

## Migration Plan

1. Integrar por partes, en commits separados:
   - estado y hora;
   - viaje;
   - motivos y paletas;
   - Madrugada y toques;
   - primera pintura y modo ligero.
2. Subir las versiones de caché (`?v=`) de los archivos tocados en `index.html`.
3. Para el rollback, revertir el PR: las luces vuelven al estado de #142. Sin `luz-cielo.js`, la casa sigue funcionando con cambio inmediato.

## Correcciones posteriores a la auditoría de rendimiento (7 dic 2026)

Ignacio revisó la versión optimizada y aprobó estas correcciones de comportamiento y dirección visual:

12. **La optimización no puede borrar la identidad de una luz.** Madrugada conserva en la cortina sus destellos
   champán, durazno y lila, incluso en modo ligero. Los viajes Atardecer ↔ Noche no pueden pasar por blanco ni
   sustituir el espectro por un corte; el modo ligero reduce trabajo, no cambia el color de reposo ni inventa un flash.
13. **El 3D móvil deja aire para pedir.** Con puntero grueso se retiran «Frente» y «Desde arriba». La vitrina conserva
   solo «Pausar/Girar»; el diálogo del catálogo conserva «Pausar/Girar» y «Ver foto». El CTA de WhatsApp debe caber en
   el primer encuadre útil del diálogo. Los rieles táctiles usan `touch-action: pan-y`, scroll-snap y objetivos de 48 px.
14. **El visor de reseñas deja de ser una tarjeta blanca gigante.** En móvil usa la superficie transparente de la casa,
   imagen y texto acotados al viewport dinámico y navegación de 48 px, sin cambiar el contenido ni el orden de las reseñas.
15. **El susurro de Madrugada es breve, anclado y realmente efímero.** Conserva la estrella ya aprobada, se ancla al
   grupo del Zzz en lugar de tapar el título, entra y sale con fundido, desaparece al salir de Madrugada o al interactuar
   y queda oculto para tecnologías de asistencia. La espera del gesto lunar baja de 1600 a 600 ms.
16. **Los motivos de Día sobreviven a la navegación.** Volver a Día reanuda sus pétalos; cambiar de vista, pista o fase no
   deja animaciones pausadas ni nodos huérfanos. Las letras tienen una duración máxima propia y su limpieza no depende de
   la siguiente frase cantada: los silencios largos no mantienen texto en pantalla.
17. **Los huecos se deciden en el punto, no por la caja completa.** Los controles, medios físicos y superficies de chrome
   siguen bloqueando letras y ráfagas. El texto y los contenedores transparentes ya no bloquean por herencia sus márgenes
   vacíos. Una letra nunca tapa un control; tocar texto puede producir la ráfaga sin impedir la acción propia del control.
   Esto sustituye la restricción anterior «nada sobre texto» de la decisión 11 y de la spec.

El modelo mental para la interacción es el de la persona que visita la florería: explora con el pulgar, toca el cielo o el
aire alrededor de un ramo y espera una respuesta visual sin perder el botón de pedido. No piensa en rectángulos DOM ni en
márgenes invisibles. Fuente: revisión de Ignacio del 7 de diciembre de 2026, contrastada con la navegación móvil vigente.

## Pulido de craft (auditoría del 8 dic 2026)

Ignacio aprobó las olas 1 a 3 de la auditoría de craft (carpeta privada `diseno/auditoria-craft-landing/`) y delegó en
Claude el inicio de Cómo pedir, la repetición de WhatsApp y el ícono de música. Lo decidido:

18. **Ningún modo apaga una luz.** Con movimiento reducido, las capas de Cómo pedir dejan pintar a la luz igual que con
   movimiento normal y el encabezado no recupera la banda. El velo de bienvenida y su frase siguen a la luz; una primera
   visita nocturna no pasa por blanco.
19. **El encabezado y la luna caben siempre.** (Lo del Zzz se retiró el 9 dic: ver la decisión 25.) En Noche el Zzz suma un cuarto círculo; por debajo de 430 px el logo cede
   ancho con el mismo gesto del hueco (560 ms) y deja 8 px de aire. En tablet, cuando la luna de Madrugada se separa, la
   píldora le abre lugar con ese gesto y la página no se desborda.
20. **Lo que flota entra del sitio que lo abre y sale más rápido.** El panel «Sonido y ambiente» nace del engrane (escala
   .97, 180 ms) y se va en 120 ms; el visor de reseñas sale en 180 ms como el diálogo del ramo. Con movimiento reducido
   solo cambia la opacidad. Los hover solo existen con puntero fino.
21. **Un solo WhatsApp por cuadro (delegado por Ignacio).** El botón verde flotante se aparta mientras otro botón de
   WhatsApp de la página está a la vista. El inicio de Cómo pedir deja el botón dorado: la vista sirve para entender los
   pasos, así que su acción es «Ver los cuatro pasos ↓», que sustituye la línea «Desliza para envolver tu pedido» y
   recorre la escena para que el ramo se envuelva en el camino. El WhatsApp de ese cuadro es el botón verde.
   Alternativas valoradas: (A, elegida) enlace a los pasos sin WhatsApp en el inicio; (B) WhatsApp como píldora
   secundaria; (C, la más simple de la casa) quitar el botón y la línea sin enlace nuevo. A gana porque convierte la
   línea de ayuda en la acción misma, sin adorno nuevo.
22. **Los datos se dicen tal cual.** El usuario de Instagram se escribe en minúsculas, el pie no parte un dato entre dos
   líneas, la vitrina y el diálogo no repiten la técnica cuando la descripción empieza con ella (se muestra desde la
   palabra siguiente: «Con …», «Doble con …», «De picos con …»), el destacado del mapa
   dice «Mapa» en lugar de un emoji y el h2 de Nosotras en inicio no supera al h1. Las etiquetas en mayúsculas son
   patrón de la casa y se quedan. El ícono de música pasa a dos corcheas unidas, para que no se lea como una varita.

Modelo mental: la clienta llega a Cómo pedir para entender cómo se aparta una fecha antes de escribir; el WhatsApp está
siempre a un toque en el botón verde. Fuente: respuesta de Ignacio del 8 dic a las dudas de la auditoría.

23. **Primer cuadro de Cómo pedir, ronda 1 (elección de Ignacio, 8 dic).** Ignacio no aceptó el FALLA del primer
   vistazo: el botón verde se veía antes que el título. Alternativas en captura:
   - A: sin botón verde en ese cuadro;
   - B: A y el lead dice el canal;
   - C: «Ver los cuatro pasos» como botón de contorno;
   - D: B y un enlace «Escribir a MACA», que propuso la crítica externa.

   Eligió **B + A con el botón de C**: el lead se vuelve el botón secundario de contorno «Aparta tu fecha por
   WhatsApp». El botón verde se aparta mientras ese botón se ve y vuelve en los pasos, porque el inicio queda inerte.
   Los dos enlaces van juntos debajo del botón en todos los anchos. Este WhatsApp conserva el contorno: la regla de
   #195 R8e que rellena los WhatsApp deja fuera al de clase secundaria, y hoy es el único. Comparación y pruebas:
   `ronda-cp-inicio/comparacion.html`, en la carpeta privada de la auditoría.

24. **Primer cuadro de Cómo pedir: B · A sin botón (Ignacio, 8 dic; reemplaza la decisión 23).** Tras verla en la
    landing, Ignacio pidió dejar la variante B tal cual: «mejor déjalo como estaba la opción B · A + lead, es lo mejor
    de momento».
    - El lead «Aparta tu fecha por WhatsApp.» dice el canal como texto.
    - Debajo, en una fila, van «Ver los cuatro pasos ↓» e «Ir a políticas ↓».
    - **Botón verde:** se aparta mientras se ven esos enlaces. Su zona lleva `data-wa-fab-quiet`, que el apartado de
      `app.js` cuenta como un WhatsApp a la vista. Vuelve cuando el inicio queda inerte, al bajar a los pasos.
    - **Lo que se retiró de la decisión 23:** el botón de contorno, la excepción `:not(.btn-secondary)` de R8e y el grupo
      `.cp-s1-links`.
    - La posible mejora sigue anotada para la tanda 2.
25. **Sin Zzz (Ignacio, 9 dic; retira la decisión 8 y lo del Zzz en la 19).** Ignacio: «casi nunca use Zzz o me di
    cuenta de su existencia, estorba, hace que otros elementos pierdan espacio». La luna del control de Luz es la única
    puerta a Madrugada.
    - Se fueron el botón, su hueco en la cabecera, su lugar en Ajustes, su aviso dorado y el logo que le cedía ancho.
    - El grupo de sonido guarda 3 × 48 px desde 560 px. Sin ese ancho, a 1440 px se encogía y los botones se salían.
    - El arco lleva un cuarto radio, «Madrugada», sobre el nido: con las flechas se llega y se regresa desde Noche.
    - El susurro de Madrugada se ancla al control de Luz que se ve; donde hay dock, sale sobre él como antes.
26. **TikTok en la fila de Redes (Ignacio, 9 dic).** «Hay muchas formas de entrar a WhatsApp y en un comentario me pidieron
    añadir TikTok». La fila es Instagram, Facebook y TikTok; en Redes queda el WhatsApp flotante. El TikTok de la casa
    dibuja menos tinta que los otros dos, así que en esa fila crece 1.25 con el trazo de Instagram.
27. **La página abre en la luz de la hora (Ignacio, 9 dic).** Antes, la primera vez que se tocaba la música, la página
    viajaba a la luz de la hora en Zamora. Ahora:
    - Sin una luz elegida antes, la página abre ya en la luz de la hora, y la música ya no cambia la luz.
    - El script del `<body>` hace la misma cuenta solar que `luz-de-tarde.js` para que no haya parpadeo.
    - La luz guardada y `?ambiente=` siguen mandando; `?hora=HH:MM` fija la hora.
28. **El ramo abierto y el 3D siguen la sombra de Noche (Ignacio, 9 dic: «elijo B en sombra»).** En Noche y Madrugada,
    el ramo abierto (en foto y en 3D) y la vitrina 3D llevan el piso oscuro y el halo crema del catálogo. La sombra del
    visor 3D pasa de 0.55 a 0.95. Todo se funde en 900 ms, como la sombra de Noche.
29. **La fecha de cada publicación va en un renglón (Ignacio, 9 dic: «C en icono»).** La barra dice
    «Carrusel · 19 nov 2026» con el ícono de la red; el nombre de la red queda para el lector de pantalla.
30. **«Gíralo en 3D» no cambia de tamaño al cambiar de ramo (Ignacio, 9 dic).** Mientras pasa el rayo, los controles del 3D
    guardan su lugar y solo se desvanecen. En la web, la descripción reserva sus dos renglones. Es un arreglo de valores,
    sin ronda de alternativas.

### 31. Luz C: línea recta con «Pop!» en la web y en el celular (9 dic)

Ignacio eligió C para el control de Luz, en la web y en el celular. El camino es una línea recta con tres paradas (Día, Atardecer y Noche) y el nido de Madrugada al final. Los gestos, el teclado y los radios no cambian.

Al soltarse hacia Madrugada, la luna hace el «Pop!» de la píldora vieja:
- un cuello la une al final de la línea, se estira y adelgaza;
- se suelta a ~20 unidades y regresa en 140 ms;
- la luna se aprieta (0.82 × 1.2) a medio salto.

En Ajustes del celular la línea baja a su propio renglón y crece 1.68 veces (256 × 67 px, luna de 40 px y paradas a 77 px).

El arco queda como variante interna en la web: `<html data-luz-control="arco">` (issue #118, `landing/README.md`).

Los cambios van en los generadores (`prototipos/portada/arco.js`, `estilos.mjs` y `portar.mjs`), no a mano.

### 32. Shhh B: junto a la luna (9 dic)

El susurro de Madrugada pierde la caja desenfocada, que en la web dejaba un borde recto. En su lugar lleva una sombra radial sin bordes, texto crema y la estrella dorada.

Las palabras entran de borrosas a nítidas, una tras otra (70 ms entre palabra y palabra), y al irse se desenfocan.

En la web sale bajo la luna de la cabecera, alineado a la derecha. «Shhh…» se escribe de izquierda a derecha y la frase va en la letra de la página, a 14 px. En el celular sigue sobre el dock, porque ahí la luna vive en Ajustes y el panel se cierra al elegir Madrugada.

### 33. Letras C: un renglón bajo la cabecera (9 dic)

Las letras de Madrugada dejan de buscar huecos en la página, donde se perdían al bajar. Ahora son un solo renglón centrado y fijo bajo la cabecera, que sigue al bajar por la página.

- Cada palabra entra de borrosa a nítida y se enciende de 45 % a 100 % al ritmo del renglón. La canción no trae tiempos por palabra, así que se reparte la duración del renglón.
- Las palabras clave van en dorado.
- La capa queda en z-index 87, debajo de Ajustes, el dock y WhatsApp.
- La API `MacaMadrugadaLyrics` no cambia. En este modo `skipped` queda vacío.

Las frases libres quedan como variante interna: `<html data-letras="libres">` (issue #118).

## Open Questions

- **Nosotras:** la corrección de solapamientos y el rediseño con dibujo ligado al scroll requieren una primera ronda de
  2–3 alternativas sanitizadas y elección de Ignacio antes de tocar `landing/`. La investigación debe conservar lectura sin
  animación, una sola escena fuerte y fallback móvil; no se copia una web de referencia.
- **Letras en móvil:** la ampliación de huecos ya aprobada se implementa con la decisión 17. Si todavía faltan espacios,
  se comparan en prototipo un carril móvil mínimo, una frase integrada en el Panel C y la omisión temporal; Ignacio elige
  antes de integrar una nueva superficie de letras.
- El S21 queda como evidencia manual de cierre; la emulación no se declara prueba física.
