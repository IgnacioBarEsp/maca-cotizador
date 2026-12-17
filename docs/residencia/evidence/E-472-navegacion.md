# Navegación del taller · #472

17 de diciembre de 2026 · [#472](https://github.com/IgnacioBarEsp/maca-cotizador/issues/472) · [F-15](../ux/10-flujos.md) · [P-90](../ux/11-galeria.md) · [Más](E-471-menu-mas.md) · [Diferencias](../descartadas.md).

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-90. Cabecera y navegación del HTML v1.17. Cambiar cuatro nombres en el navegador de Hoy conservaría el orden y los controles equivocados. |
| Huecos | Cuatro destinos en el pie móvil, en cabecera ancha y en dos filas cuando la ampliación lo requiere. Dejar libre el final de la lista. |
| Alcance | Selección persistente y una petición por acción. El anfitrión confirma cada cambio y conserva el control sobre el trabajo pendiente. |
| Símbolo | Glifo con texto para cada pestaña. Ramo de selección decorativo. Acceso a avisos y cuenta con nombre accesible. |
| Familia | Marca, gradientes, tipografías y proporciones de v1.17. Al menos 48 px de objetivo, foco visible, reflujo a escala doble y movimiento reducido. |

Antes de programar se conservaron en privado las 16 capturas de referencia de Más con cabecera y navegación en Edge. Se midieron día y noche a 320, 360, 850, 851, 911, 912, 1024 y 1160 px. Las referencias históricas de cinco pestañas y las cuatro de Hoy quedan para la comparación en el navegador anterior.

## Corrección de la comparación al componer Más

La prueba inicial de #471 comprobaba dos columnas desde 851 px. Su referencia aislada no comprobó ese límite en el HTML. Al componer la cabecera se compararon los anchos intermedios. La regla de escritorio del HTML empieza en 851 px y la clase de ampliación prevalece si caben menos de 57 unidades de 16 px al tamaño de texto actual. En medidas de referencia, la primera fila abarca 803 px en 851 y 863 en 911. En 912 pasa a 408 px, con dos columnas y separación de 48 px. El primer ensayo de la aplicación daba 377,5 y 407,5 en las dos primeras ventanas. Se conserva la estructura elegida y se corrige el umbral en el cuerpo y en la prueba. La cabecera ya aplicaba ese límite. La rama ornamental de selección móvil quedaba un píxel por debajo de la referencia. Se corrige la posición en web.

## Pruebas con datos sintéticos

Cada pestaña solicita un cambio y solo queda seleccionada si lo confirma el anfitrión.

Un arrastre completado solicita un solo destino y la cancelación conserva la selección.

La marca abre Cotizar y los botones de avisos y cuenta comunican el estado de la sesión actual.

La navegación y la descarga al final de Más quedan accesibles en móvil, escritorio y con texto al doble.

La prueba de [navegación](../../../product/app/scripts/test-workshop-nav-117.mjs) recorrió los cuatro destinos por petición, sin abrir módulos de negocio. Verificó Tab, contorno visible, Enter, Espacio, nombre de cuenta y avisos con cantidad accesible completa, bloqueo de imagen remota y retorno a invitada sin el nombre anterior. No se permitieron consultas externas. Se retuvo la petición de Agenda y quedó Más seleccionada. Se comprobó movimiento entre los centros y llegada directa en modo reducido.

La [medición de la pantalla](../../../product/app/scripts/workshop-nav-layout.mjs) produjo 20 registros y 44 imágenes privadas en Edge. A los 16 casos de referencia se añadieron 320 y 1024 px con texto al doble en ambos temas, además del detalle de la cabecera. Se comprobó el espacio de 48 px, la marca, el área de lectura y el acceso a la descarga tras desplazarse. A 360 px la cabecera mide 69 px, la barra móvil ocupa de 728 a 800 y la primera fila comienza en 157,25. En escritorio la cabecera mide 149 px a 851 y 911, y 85 px desde 912. Se compararon las cajas de cabecera, marca, avisos, cuenta, navegación, primera y última pestaña, ornamento, título y primera fila. Las diferencias tipográficas y de redondeo constan en el registro enlazado. No se afirma igualdad de píxeles.

## Revisión adversarial de código y diseño

Cuatro hallazgos mayores corregidos. El punto de avisos usa el color nocturno, el contador ampliado deja libre la campana, una pulsación larga con desplazamiento vertical se cancela y las áreas de arrastre se vuelven a medir al redimensionar. La revisión visual adicional encontró el símbolo de cuenta detrás del fondo. Se corrigió la superposición y se comprobó tanto el símbolo como la inicial. La prueba de animación falló por una medición vertical improcedente y luego por una interrupción real al cambiar el peso del texto. Ahora compara el avance horizontal y el cambio de peso no detiene el movimiento.

La revisión independiente final confirmó también el foco al cambiar de 1160 a 1650 px sin recargar, Espacio, movimiento reducido y la corrección de columnas. Sin bloqueantes, mayores ni menores abiertos en el alcance. Los dos recorridos de Edge pasaron sin omisiones. Se conserva la excepción de «Más» solo para el vocabulario de la navegación elegida.

## Controles y reversión

- PASS tipos, 1.986 pruebas de aplicación, 63 de scripts, 62 de constructor, 44 validaciones de OpenSpec antes del archivo y dos comprobaciones de Project OS. Sin dependencias añadidas.
- Doctor con 14 PASS, 2 WARN y 13 SKIP. El árbol contiene el trabajo local y el doctor no sincroniza deuda con GitHub. Los controles omitidos no cuentan como aprobados. Las conversiones de finales de línea de Git en Windows se contrastan con el control de diferencias.
- PASS exportación Android ordinaria y de taller sintético aislado. Ningún paquete contiene los identificadores del ensayo de navegación o del cuerpo de Más. No acredita instalación, lector de pantalla físico ni publicación. La prueba de teléfono sigue aplazada.
- Para revertir, retirar en PR el marco, sus pruebas y el ajuste de columnas y comprobar de nuevo el navegador anterior y la descarga. El anfitrión de ensayo es el único consumidor del marco. Sin segundo escritor, datos persistentes ni cambio de permisos.
