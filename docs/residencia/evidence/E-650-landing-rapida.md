# E-650 · Landing más rápida

[Encargo #650](https://github.com/IgnacioBarEsp/maca-cotizador/issues/650) · 21 de diciembre de 2026 · [change](../../../openspec/changes/speed-up-landing/TLDR.md)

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
| Modelos 3D del celular | 24 modelos, 19.8 → 13.7 MB, con la misma malla (Lyla perdió un triángulo de 123 422); entre 479 y 973 KB cada uno |
| Diferencia visual de los modelos | a lo más 0.21 % de los píxeles, en bordes |
| 72 capturas sin movimiento (4 luces, apartados, celular y computadora) | iguales salvo cuatro, con 0.02 a 0.24 % de los píxeles: la rama del arco y el suavizado de dos fotos del taller |
| Ancho de la página con movimiento, 4 luces, 360 y 1440 px | igual que antes; una de las marcas nuevas lo ensanchaba 14 px y se corrigió |
| Primera pintura con las reglas críticas y con la hoja completa | 0 píxeles distintos a 320, 360, 768 y 1440 px; al quitar una regla a propósito, el paquete no se genera |
| `qa-paquete.mjs` | PASS |

## Mi página deja el catálogo vacío

El despliegue `247e5071` (21 de diciembre, 00:57 UTC) lee Mi página. El taller tiene guardado Ramos sin ninguno visible y la landing sale con **0 ramos**. Producción ya había vuelto a `626b36bc`, sin registro del motivo. Este paquete se publica con `--sin-mi-pagina`: 22 ramos, como la versión vigente.
