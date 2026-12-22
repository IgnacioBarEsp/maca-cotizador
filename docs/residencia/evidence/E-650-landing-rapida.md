# E-650 · Landing más rápida

[Encargo #650](https://github.com/IgnacioBarEsp/maca-cotizador/issues/650) · 21 de diciembre de 2026 · [change](../../../openspec/changes/archive/2026-12-22-speed-up-landing/TLDR.md)

Se compara la landing de `c8eb86f9` con el paquete de la rama, servidos en la misma computadora. El catálogo, las fotos y los sonidos son los mismos.

## Galaxy S21, por USB

| Medición | Antes | Después |
|---|---:|---:|
| Tiempo bloqueado al cargar, Día | 698 ms | **0 ms** |
| Tiempo bloqueado al cargar, Atardecer | 549 ms | **0 ms** |
| Trabajo por segundo ya en reposo, Día | unos 300 ms | **33 a 56 ms** |
| Primer recorrido de la página, Día | 44 cuadros por segundo | **52** |
| Primer recorrido, Atardecer | 26 | **46** |
| Primer recorrido, Noche | 38 | **47** |
| Cuadro lento (percentil 95), Atardecer | 169 ms | **51 ms** |
| Trabajo de estilos al cambiar de apartado | 412 a 501 ms | **146 a 184 ms** (Nosotras, con su dibujo, 462) |

El recorrido es la mediana de dos vueltas e incluye montar el ramo 3D.

Ya publicada, la misma medición por Wi-Fi dio 20 ms de bloqueo en Día y 0 ms en Atardecer.

## PageSpeed de Google, sobre la página pública

| 21 de diciembre | 16:46, antes | [19:52, después](https://pagespeed.web.dev/analysis/https-maca-floreria-pages-dev/ahc3d7aq8m6dws1ot0odd8?form_factor=mobile) |
|---|---:|---:|
| Rendimiento en celular | 97 | **100** (primera pintura 0.9 s, principal 1.1 s, bloqueo 0 ms) |
| Rendimiento en computadora | 82 (bloqueo 390 ms) | **100** (0.3 s, 0.4 s, bloqueo 0 ms) |
| Accesibilidad, buenas prácticas y SEO | | 100 en las tres, en los dos |

## Lighthouse local, medianas

| Página | Puntos | Primera pintura | Pintura principal | Tiempo bloqueado | Peso |
|---|---:|---:|---:|---:|---:|
| Celular, Día | 94 → **99** | 1 520 → 896 ms | 1 765 → 1 158 ms | 215 → 37 ms | 531 → 419 KB |
| Celular, Atardecer | 91 → **97** | 2 154 → 1 986 ms | 2 154 → 2 061 ms | 209 → 86 ms | 553 → 427 KB |
| Computadora, Día | 99 → **100** | 386 → 243 ms | 432 → 302 ms | 0 → 0 ms | 706 → 594 KB |
| Computadora, Atardecer | 99 → **100** | 379 → 236 ms | 419 → 298 ms | 33 → 0 ms | 727 → 602 KB |

Tres vueltas antes; cinco después en celular y tres en computadora. La computadora tenía otras tareas en marcha: una vuelta de «antes» dio 61 puntos y dos de «después», 79 y 83. Por eso se usan medianas.

## Otras comprobaciones

| Comprobación | Resultado |
|---|---|
| Segunda visita | 26 pedidos por red → 1, la propia página |
| Modelos 3D del celular | 23 modelos, 19.4 → 12.9 MB, con la misma malla (Lyla perdió un triángulo de 123 422); entre 479 y 973 KB cada uno |
| Diferencia visual de los modelos | a lo más 0.21 % de los píxeles, en bordes |
| 72 capturas sin movimiento (4 luces, apartados, celular y computadora) | iguales salvo cuatro, con 0.02 a 0.24 % de los píxeles: la rama del arco y el suavizado de dos fotos del taller |
| Ancho de la página con movimiento, 4 luces, 360 y 1440 px | igual que antes; una de las marcas nuevas lo ensanchaba 14 px y se corrigió |
| Primera pintura con las reglas críticas y con la hoja completa | 0 píxeles distintos a 320, 360, 768 y 1440 px; al quitar una regla a propósito, el paquete no se genera |
| `qa-paquete.mjs` | PASS |

## Mi página deja el catálogo vacío

El despliegue `247e5071` (21 de diciembre, 00:57 UTC) lee Mi página. El taller tiene guardado Ramos sin ninguno visible y la landing sale con **0 ramos**. Producción ya había vuelto a `626b36bc`, sin registro del motivo. Este paquete se publica con `--sin-mi-pagina`: 22 ramos, como la versión vigente.

## Revisión visual

| Revisión visual | Respuesta |
|---|---|
| Elegido por Ignacio | El diseño vigente de la landing; este change lo conserva y solo cambia cómo se dibuja. |
| Huecos y distancia | Sin cambios: 72 capturas por pares y el mismo ancho de página en movimiento. |
| Alcance de los patrones | Sin patrones nuevos. |
| Símbolos | Sin símbolos nuevos ni cambiados. |
| Familia | Las cuatro luces, la cortina y las ramas conservan forma, color y tiempos. |

## Revisión independiente

Otro asiento, en contexto limpio, revisó código y diseño: **0 Blockers, 0 Majors, 5 Minors y 1 pregunta**. Los cinco se corrigieron:

- La primera pintura en pantallas de 352 px o menos movía el título al llegar la hoja completa: 320 y 344 px ya se miden.
- La rama del arco se veía borrosa al cambiar el zoom: se vuelve a dibujar con la densidad nueva.
- Una página abierta con la versión anterior se quedaba sin GSAP: esta publicación todavía lo lleva.
- El cambio en la variante interna de rosas y los textos atrasados quedaron en el README.

La pregunta era si se acepta que, en pantallas táctiles, el ramo vecino ya no se descargue por adelantado. Se acepta y queda en el diseño: evita gastar datos en ramos que nadie pidió.

## Publicación

- Vista previa `fd230305`: 22 ramos, cuatro luces, 3D cargado en celular y computadora, audio 206, 404 sin caché y 0 errores de consola.
- Producción `da68d896`: `index.html` idéntico al paquete, segunda visita con un solo pedido y 0 errores de consola.
- **Volver atrás:** en Pages, promover `626b36bc`, la versión anterior. El regreso por paquete se ensayó en [E-049](E-049-landing-publicada.md) en 52 segundos.

## Límites

- No se probó en Safari, Firefox ni en un iPhone.
- El sonido no se comparó de oído; ningún archivo de audio cambió.
- El objetivo de 500 KB por modelo del celular no se cumplió en la mayoría: bajar más dejaba defectos a la vista.
- `Range` en los modelos 3D sigue respondiendo el archivo completo, igual que antes (E-049).
