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
   - Los pétalos se dibujan solo con `data-atmosphere="dia"`: cinco formas con color y brisa, 8 en escritorio y 5 en celular, con una ráfaga cada 20 s.
   - En Cómo pedir, las lianas de Atardecer viven en `landings.js` y `landings.css`. Escuchan el mismo cambio de «Paso n de 4» que ya usa la guía.

6. **Paletas por variables de la casa.**
   - Día azul: el azul de Atardecer de siempre pasa al logo, la píldora activa y los filtros de Día.
   - Atardecer: el rosa de la casa (encabezado `#9A6268`, botones `#84525A`, fondo `#F2E2DD`). Una variable de avance por scroll lo tiñe a lo más hasta la mitad hacia Durazno.
   - Sin banda en el encabezado: el logo usa la máscara de Nosotras.
   - `theme-color` sigue a la página en cada luz y fase.

7. **La hora sale del sol.** La aproximación NOAA calcula la salida y la puesta en Zamora (19,98 N, 102,28 O; UTC−6). Atardecer empieza 90 minutos antes de la puesta y Noche, 30 minutos después. Entre las 00:00 y la salida del sol, la Noche por hora se ve como Madrugada. Se prueba con fechas fijas.

8. **El Zzz es un botón más del grupo de sonido.**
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

## Open Questions

Ninguna para Ignacio. El S21 queda como evidencia manual de cierre.
