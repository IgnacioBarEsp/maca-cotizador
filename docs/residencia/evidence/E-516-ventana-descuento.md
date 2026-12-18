# Descuento en el editor · #516

17 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/516) · [Cálculo](E-514-descuento-explicito.md) · [Recorrido](../ux/10-flujos.md) · [Galería](../ux/11-galeria.md).

## Elección previa

El texto de ajuste libre no cubre la acción de descontar pesos del precio actual. Ignacio eligió la única estructura del HTML v1.17. La edición permanece detrás de la ventana y se conserva al cancelar. Se midieron 28 capturas en Edge con datos sintéticos y tráfico externo bloqueado. Ventana inicial y validación en ambos temas a 320, 360, 390, 850, 851, 1024 y 1160 px.

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-98. Ajustes y descuentos de Cotizar y ventana Descuento del HTML v1.17. |
| Huecos | A 360 × 800 ocupa los 411 px inferiores, con 20 px de margen de contenido, cabecera de 73 px y esquinas superiores de 24 px. A 850 y 1024 la ventana centrada mide 530 px de ancho. |
| Alcance | Abrir Ajustes y descuentos, elegir Aplicar descuento, escribir importe y motivo y confirmar. La promoción se aplica en el propio apartado. Sin cobro ni borrado. Se puede volver al precio automático o escribir un precio. |
| Símbolo | Cerrar mediante aspa de 22 px en 48 × 48. En caso de fallo, símbolo y texto debajo del motivo. Los campos miden 48 px de alto y el botón de confirmación 56 px. |
| Familia | Título Caslon y cuerpo Jakarta. Precio actual a la derecha y nombres de campo encima. Ambos temas conservan la jerarquía. Respetar ampliación, teclado, cierre, foco y bloqueo. |

## Recorrido

- El teclado abre Descuento, el aspa recibe el foco y Escape vuelve a Aplicar descuento sin modificar el precio.
- El envío vacío conserva la ventana y anuncia «Indica un descuento menor al precio y escribe el motivo.»
- La primera opción cambia de 520 a 479 centavos. Tras aplicar la promoción y reabrir, conserva 455 y el motivo, mientras la segunda sigue en 780.
- La promoción vigente del 12,5 % parte del precio normal y descuenta 65 centavos. La promoción vencida no aparece.
- El bloqueo oculta la hoja y conserva los dos campos al volver. Una oferta alterada antes del toque no se aplica y el cambio de día actualiza la lista.

Se puede ajustar una opción completa mientras la segunda está vacía. El guardado y la revisión para compartir siguen exigiendo una propuesta completa. Borrar el motivo de un descuento obliga a corregirlo antes de continuar. Se conserva el ajuste libre. Ningún dato del ensayo se publica.

## Revisión y reversión

Se corrigieron los tres hallazgos mayores. La transición de revisión a una opción sin motivo conserva la referencia para deshacer la última retirada de línea o el cambio de tamaño en la otra opción. Al cambiar el día se renuevan las promociones, también al volver a la aplicación. Se cotejan las condiciones mostradas con las actuales antes de aplicar. El borde del campo en Día pasó de 2,84 a 3,74 frente al interior y de 2,80 a 3,69 frente al fondo exterior. Se ajustaron sombras, foco y aviso de error. Los [límites y diferencias](../descartadas.md) incluyen el rótulo aprobado, el límite de texto y la fuente de promociones.

Edge comprobó en el editor las dos opciones, la recuperación sin red y los errores en nueve combinaciones de pantalla y escala por tema. A 360 × 800 el panel inicial empieza en 389 px, como la referencia. Con poca altura o texto al doble se desplaza el contenido. No se observaron accesos a la red externa ni errores de consola. La exportación restringida para Android y web excluye las marcas de laboratorio. No equivale a una prueba de uso en Android.

Pasaron tipos, 74 pruebas dirigidas, 2161 de aplicación, 63 scripts, 540 de dominio y 62 del constructor. Preparación 13/13, OpenSpec 44/44, Project OS estable en dos ejecuciones y doctor 14 PASS, 2 WARN por el árbol local y deuda de GitHub, 13 SKIP. La caché vacía y las variables de color corresponden a Metro y su consola. Git normaliza los finales de línea.

Para revertir, retirar mediante PR la conexión y la hoja, conservar el escritor y repetir los recorridos de guardado y reapertura. No hay migración. El ensayo no activa el editor en el taller. Prueba física aplazada.
