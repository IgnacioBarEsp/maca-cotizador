# E-621 · Actualizar antes del corte de presentaciones

[#621](https://github.com/IgnacioBarEsp/maca-cotizador/issues/621) · D-063 · P-106/P-107 · [Entrada v1.17](E-594-entrada-compatible-v117.md).

| Revisión visual | Elección |
|---|---|
| Elegido por Ignacio | P-106 y P-107 de v1.17. |
| Huecos y ubicación | Se deshabilitan los controles que guardan presentaciones. La ficha y la carga conservan sus destinos. |
| Alcance | La pausa cubre escrituras nuevas. Las compras y existencias legadas siguen disponibles. |
| Símbolo | El estado se anuncia con un texto junto a la escritura en pausa. |
| Familia | Ficha, Excel y recuento usan el estilo existente. |

El taller publicado en [50626317010](https://github.com/IgnacioBarEsp/maca-cotizador/actions/runs/50626317010) conserva protocolo 4. Esta fase entrega la entrada que puede actualizarse y permanece en protocolo 4. El paso #615 suministra y comprueba luego el lector 5. El proceso de D-063 restaura el Worker anterior si no pasa la sonda. Ambos lectores de esta fase interpretan las compras ya guardadas.

## Cola y datos

Las altas y cambios de listas de presentaciones y las nuevas claves físicas de existencias quedan en espera. La cola conserva los identificadores de operación, revisión y precedencia. Los ajustes de precios y fechas siguen sincronizándose cuando sus campos son independientes del recuento retenido. La ficha conserva un precio legado editable y Excel admite el formato anterior. Las compras y recuentos mantienen las filas legadas y las filas con presentación almacenadas.

La fase mantiene el mismo taller, cuenta y formato de respaldo. Con la pausa activa, el laboratorio lee y guarda en protocolo 4. Ninguna prueba de desarrollo toca datos del taller publicado. La actualización conserva la sesión y la cola, con el ensayo de cambio de compilación de [E-594](E-594-entrada-compatible-v117.md).

## Verificación previa

Edge en PC y WebKit a 360 × 800 editaron y guardaron un precio legado sin alterar las presentaciones existentes. Excel con encabezado mostró dos presentaciones en solo lectura y dejó deshabilitado el botón «Aplicar». Escape volvió al disparador. Una carga legada posterior guardó el precio y conservó la lista de presentaciones. Al 200 % no hubo desborde y el control principal alcanzó los 48 px. [Edge al 200 %](../ux/propuestas/actualizar-previa-621/edge-excel-pausa-texto200.png) · [WebKit al 200 %](../ux/propuestas/actualizar-previa-621/webkit-excel-pausa-texto200.png) · [Excel legado](../ux/propuestas/actualizar-previa-621/webkit-excel-legado.png).

Compras y existencias conservan filas por presentación, incluso ante recuentos históricos múltiples y marcas de tiempo futuras. El recuento legado sigue dentro de su ventana. El lote no adelanta una edición de un alta retenida. Una edición posterior a una lectura remota conserva la base anterior del recuento pendiente. Precios y fechas siguen leyendo y guardando con su revisión propia.

Revisión independiente de código y diseño con cero Blockers y cero Majors después de las correcciones. En ambos navegadores el aviso de confirmación y «Aplicar» permanecen visibles al 200 %. El botón deshabilitado de fondo claro alcanza aproximadamente 12.6:1 y conserva una altura mínima de 56 px. Confirmación al 200 % en [Edge](../ux/propuestas/actualizar-previa-621/edge-excel-confirmacion-pausa-200.png) y [WebKit](../ux/propuestas/actualizar-previa-621/webkit-excel-confirmacion-pausa-200.png). Minor de copia para el cierre de la pausa: «legada» puede decirse «sin presentación».

Pasaron 180 pruebas de app, 65 de dominio y sincronización compartida, 43 de Worker, 17 de salud y respaldos y 39 de publicación y recuperación. También pasaron los tipos de app, dominio y Worker, OpenSpec estricto y el control de residencia del cambio. El doctor de solo lectura dio 14 PASS, 0 FAIL, 2 WARN del trabajo local y 13 SKIP por perfiles y comprobaciones que no ejecuta el doctor. El código en Windows usó Git Bash para las pruebas de publicación. El aviso `NO_COLOR` de Expo proviene del entorno del terminal.

La compilación local `deploy --dry-run` de Wrangler incluye el Worker, 36 archivos de la web y la variable de pausa. El ensayo no publicó ni modificó el taller. El paquete conserva los mismos recursos y la misma versión del taller, 0.6.3.

## Reversión y publicación

Antes del lector 5, el destino de reversión es el despliegue anterior de protocolo 4 verificado por D-063. Pausar el escritor nuevo permite volver sin traducir presentaciones nuevas ni tomar datos del outbox como confirmados. El ensayo del Worker cubre repetición idempotente, escrituras legadas y protección de claves anidadas. El cambio del despliegue conserva la sonda y la restauración de D-063.

iPhone físico diferido por Ignacio. La verificación manual cubre Edge PC y WebKit móvil. La sonda real queda para el despacho autorizado después de CI. El cierre de #621 requiere el resultado de esa ejecución.
