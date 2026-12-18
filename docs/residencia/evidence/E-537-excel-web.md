# Pegar desde Excel · #537

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/537) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Insumos](E-535-insumos-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-107. Pegar desde Excel, Revisar Excel y Confirmar carga del HTML v1.17. |
| Huecos | Una ficha por fila, estado junto al número, acciones al pie sin tapar el último campo. |
| Alcance | Revisar en pantalla, confirmar el resumen en diálogo y deshacer en la lista. Descartar exige confirmación y permite deshacer. |
| Símbolo | Reutilizar los controles del taller. Indicar la fila problemática con texto. |
| Familia | Papel, azul, Caslon y Jakarta del taller. Foco visible y controles de 48 px. |

F-11 ya tiene un lector de archivos en la interfaz previa. Aquí se reproduce el recorrido de tres columnas de `excelRows`, `sheetError`, `sheetState`, `excel` y `applySheet`. La prueba usa contenido inventado.

## Recorrido comprobado

- Al volver tras recargar, la hoja conserva el tipo y la fila omitida sin aplicar precios. Se usaron tres columnas sin encabezados. El costo con coma «2,50» sigue visible al recargar.
- La repetición en la fila 3 impide confirmar y la unidad incompatible se rechaza. La fila recibe el foco. Saltar la repetida permite revisar los dos cambios.
- La carga local guarda las fichas y la cola juntas y respeta el precio de temporada. Con tres unidades y $6 por unidad, el paquete pasa de $10 a $18. La receta mantiene $5 de temporada y da $13 al aplicar el factor 2.6. El cálculo de dominio conserva $100 por tres unidades si se vuelve a pegar el valor redondeado de $33.33.
- Deshacer devuelve el paquete a $10 y recupera las tres filas. Tras descartar y recuperar la revisión se puede volver a confirmar. Antes de confirmar solo se almacena el borrador de la cuenta y del taller en el dispositivo. Para retirar una ficha nueva se marca inactiva, sin eliminar referencias.

## Fallos y revisión independiente

La primera revisión encontró siete problemas mayores. Se corrigieron el costo con coma que podía quedar invisible, el error de fila fuera de pantalla, el descarte de una edición demasiado larga y la sobrescritura de una revisión que no se pudo cargar. También se corrigieron el redondeo del paquete, la escritura tras revocar el acceso y la pérdida de una segunda hoja al deshacer. El recorrido real descubrió que el botón Deshacer seguía usando una referencia anterior tras refrescar el catálogo. Ahora comprueba el acceso vigente al pulsar.

Los dos adaptadores de prueba rechazan operaciones repetidas y revierten los cambios cuando se simula un fallo después de escribir, antes de confirmar la transacción. Al coincidir Deshacer y el guardado de una segunda hoja, la segunda se conserva. Se impide sustituirla con la primera. La sincronización remota sigue siendo por ficha. [Alcance de las unidades y diferencias](../descartadas.md).

La segunda revisión confirmó las siete correcciones. Se resolvió además el aviso menor del lector de pantalla. Cuando falla la lectura deja de anunciarse «Cargando…». El registro de acciones declara la confirmación para descartar. El botón solo retira las filas sin aplicar y se puede recuperar la hoja.

## Evidencia y reversión

WebKit móvil 390 × 844 y Edge de escritorio con la aplicación exportada y datos de ensayo. WebKit a 360 × 800 con texto al 200 %. Capturas locales 537-shots-webkit4, 537-shots-zoom4 y 537-shots-edge4. Sin visibilidad horizontal perdida en el control de ampliación. WebKit volvió a completar el recorrido tras ajustar el aviso de carga. Acceso denegado sin permiso de catálogo. Dispositivo físico aplazado.

Tipos correctos. Aplicación 2307 pruebas y 63 de scripts. Dominio 552 y Worker D1 346. En Windows los scripts de publicación registraron 124 PASS, 7 FAIL y 1 SKIP por requisitos de Bash y keytool. Comprobación en Linux antes de integrar. El aviso de workerd corresponde al ensayo de interrupción. WebKit ignora interactive-widget y Expo avisa de la selección de colores en consola.

Si cambia un costo histórico, desactivar la variante web del taller como en el control con la opción apagada. Si se aplicó una carga incorrecta, deshacer con la versión vigente o corregir las fichas por identificador. Mantener la cola de cambios y los precios ya enviados.
