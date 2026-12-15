## Context

Los prototipos HTML de Fable resuelven el aspecto con CSS (`tokens.css` bloque R8 y `ronda-9.css` §7). La app es React Native 0.86 con la nueva arquitectura y react-native-web 0.21, así que cada pieza se traduce a estilos que existan en Android y en la web.

## Decisions

- **Fuente.** Libre Franklin por `@expo-google-fonts`, un import por peso. En la web, WOFF2 latinos como las demás. `fontAssets.sansBold` apunta a 600: el 700 no se carga y nada pide «negrita falsa».
- **Cifras.** Libre Franklin no trae `tnum`. En RN no existe `unicode-range`, así que la «MACA Cifras» del prototipo no se copia: se separa por componente (`rowFigure`, `footerFigure`, `hero` en serif tabular) y la palabra va aparte en sans. Esto ya cumple «un dato, una letra» (3A) sin el defecto que la ronda 9 corrigió.
- **Sombras.** `boxShadow` en cadena: React Native 0.86 lo pinta en Android (nueva arquitectura) con varias capas, color propio e `inset`, y react-native-web lo pasa a CSS. Así la sombra teñida en dos capas y el brillo interior de 1 px del botón lleno son el mismo valor en las dos plataformas.
- **Papel.** Degradado con `react-native-svg` (ya instalado) y grano como imagen PNG de 128 px en mosaico (`resizeMode="repeat"`), en una capa fija detrás del contenido: nada se recalcula al desplazar. Si el teléfono real muestra costo, se quita el grano y queda el degradado (VERIFICAR EN CÓDIGO de Fable).
- **Noche.** Sin sombra ni cambio de tono; filete de 1 px `line` arriba de lo que flota (ajuste 2 de Fable: la hoja conserva `surface`, no sube a `tonal`).

## Risks / Trade-offs

- Relleno tonal compartido entre botón apagado y opción sin elegir: los separa la letra (serif en `offLabel` contra sans en tinta) y la causa escrita debajo. Riesgo anotado en P-53.
- «N por resolver» sin fondo: se confirma en un teléfono real (condición 2 de Fable).
- Conflicto de archivos con el lote 4 en `src/ui/system/`: se integra `main` con merge, nunca rebase.
