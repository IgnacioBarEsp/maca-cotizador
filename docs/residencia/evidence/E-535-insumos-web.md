# Flores e insumos · #535

18 de diciembre de 2026 · [Encargo](https://github.com/IgnacioBarEsp/maca-cotizador/issues/535) · [Galería](../ux/11-galeria.md) · [Recorridos](../ux/10-flujos.md) · [Clientes](E-533-clientes-web.md).

## Elección previa

| Revisión visual | Decisión |
|---|---|
| Elegido por Ignacio | P-106. Más, Flores e insumos, Flor o insumo y confirmación de costos del HTML v1.17. |
| Huecos | El listado mantiene la búsqueda encima de las filas. La familia de flores aparece solo al seleccionar Flor. |
| Alcance | El costo se confirma dentro del diálogo. «Usar este costo por unidad» rellena el campo, sin escribir aún en el catálogo. |
| Símbolo | Reutilizar los símbolos del taller con textos de acción. El aviso de precio guardado pide revisar borradores. |
| Familia | Papel, azul, Caslon y Jakarta de v1.17. Diálogo desplazable y campos de al menos 48 px de alto. |

En #533 se podía elegir un insumo al armar una receta. Aún faltaba editarlo desde Más. Las referencias son `more`, `stockList`, `stocks`, `stockForm`, `flowerFields`, `rate` y `saveStock`. La app anterior guarda costo y cantidad de paquete. Los canales de captura y selección deben compartir el registro y los mismos centavos. La caja de compra se distingue de un paquete y de un manojo.

## Resultado en la web

- Dalia de ensayo aparece al buscar y al recargar la web. Se abrió Más y se entró en Flores e insumos. Se eligió el tipo en una ficha vacía. También se comprobó el indicador de cobro de un adicional sin factor.
- Un paquete de tres por $10 muestra $3.33 y conserva los 1000 centavos originales. El cálculo previo al guardado se puede corregir o cerrar.
- Cancelar el precio de $8 deja $4 y una edición desactualizada se rechaza. Tras volver a abrir y confirmar $5, el editor de cotización usa ese costo y muestra $13 al aplicar el factor 2.6.
- Al cambiar el día del taller, una línea nueva toma 300 centavos y la anterior mantiene 700. Se mantuvo la misma referencia del catálogo durante el cambio de día en la prueba del editor. Los registros sin fecha final mantienen el tratamiento anterior.
- Edge en PC y WebKit en móvil con datos sintéticos, exportación de la aplicación y perfil de ensayo. Se comprobó la denegación sin permiso de catálogo y el recorrido de Clientes, cotización y pedido en Edge. Sin credenciales de producción. Capturas locales de Más, formulario, búsqueda y receta en las series 535-shots-edge3, 535-shots-webkit3 y 535-shots-zoom3. La prueba física queda aplazada.

## Revisión independiente

Se corrigieron tres hallazgos mayores. El indicador de cobro directo aparecía en materiales con factor, al diálogo le faltaban título y cierre superior, y un editor abierto podía conservar la temporada vencida. También se retiró la preselección del tipo de insumo. Segunda revisión de código y diseño sin bloqueos ni mayores abiertos. El orquestador comprobó además 360 × 800 al 200 % en WebKit, sin desbordamiento horizontal y con blancos de al menos 48 px de alto en la ficha. Las casillas se miden con su etiqueta pulsable.

La comprobación de vigencia local rechaza una segunda edición sobre una ficha obsoleta. Entre equipos sin conexión sigue aplicando la conciliación por campo. El ensayo no representa una transacción distribuida. [Diferencias y próximos pasos](../descartadas.md).

## Evidencia y recuperación

Tipos de aplicación, dominio y servidor correctos. Aplicación 2287 pruebas y 63 de scripts, dominio 552 y Worker D1 346. Los scripts del servidor en Windows registraron 124 PASS, 7 FAIL y 1 SKIP en empaquetado y publicación por dependencias de Bash y keytool. Se revisan en Linux antes de integrar. El aviso de workerd corresponde a una interrupción simulada. WebKit ignora interactive-widget y Expo avisa de las opciones de color de la consola.

Si cambia el costo histórico o se pierde una unidad, desactivar la variante del taller y mantener la lectura de caja y campos opcionales. Identificar la ficha del taller afectado por su clave y corregirla con su versión vigente. Conservar las cotizaciones enviadas. El control de exportación con la variante desactivada permite volver a la interfaz anterior.
