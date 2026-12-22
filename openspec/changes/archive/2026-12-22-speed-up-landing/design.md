## Context
Sitio estático sin compilación, publicado a mano en Cloudflare Pages. Los recursos con fotos de MACA no están en Git.

## Goals / Non-Goals
Bajar el trabajo del hilo principal y lo que espera la primera pintura, sin cambiar lo que se ve. No rediseñar, no quitar animaciones, no adoptar un framework.

## Decisions
1. **Lienzo para las ramas.** Frente a simplificar el SVG o usar una imagen, conserva el crecimiento y la caída, y baja de unas 3 050 a 1 020 piezas en la página. `ramas-tarde.js` se mantiene a mano desde ahora.
2. **Se anima una caja HTML, no el `<svg>`.** Es lo que Chrome sabe llevar a la GPU. Con eso GSAP deja de hacer falta (tres archivos menos).
3. **Tinta de golpe bajo la cortina.** La cortina tapa toda la página cuando cambia el apartado.
4. **Modelos: los mismos triángulos.** Quitar la mitad de los triángulos ahorraba más, pero dejaba puntos blancos entre las flores; se descartó.
5. **`empaquetar.mjs` trabaja sobre la copia del paquete.** El código fuente se queda legible y sin compilación. Los scripts siguen separados: juntarlos en uno subió el tiempo bloqueado de unos 15 a 190 ms.
6. **Estilos críticos medidos, no elegidos a mano.** Chrome abre la página en 7 tamaños y 4 luces y anota las reglas usadas. La hoja completa va antes de los scripts, que la esperan, así que ningún apartado se arma sin estilos. El script compara, por píxeles, la primera pintura con y sin la hoja completa y falla si difieren.
7. **esbuild y no Lightning CSS.** La diferencia fue de 0.4 KB y una herramienta menos.

## Risks / Trade-offs
- En pantallas táctiles el ramo vecino de la vitrina ya no se descarga por adelantado: se ahorran unos 600 KB por ramo que nadie pidió, a cambio de esperar su descarga al elegirlo.
- Mi página (#565) se publica desconectada: hoy el taller tiene Ramos sin ninguno visible y el catálogo saldría vacío.
- Publicar ahora pide Chrome y un paso más; `qa-paquete.mjs` avisa si se omite.
- La página pesa más (los estilos críticos viajan en cada visita sin caché del HTML), a cambio de no esperar otro archivo.
- El lienzo de las ramas no se comparó en Safari.

## Migration Plan
Publicar primero una vista previa, comprobarla y promoverla. Esta primera vez el paquete lleva también `vendor/gsap/`, que la versión anterior pide unos segundos después de abrir. En las siguientes, quien tenga la página abierta y pida tarde un archivo que cambió de nombre lo verá al recargar. Ante una regresión, volver al despliegue anterior de Pages.
