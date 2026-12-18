# Cantidades y recuperación de la receta · #484

17 de diciembre de 2026 · [#484](https://github.com/IgnacioBarEsp/maca-cotizador/issues/484) · [Transiciones](../../../product/shared/src/domain/recipe-edit117.ts) · [Pruebas](../../../product/shared/test/recipe-edit117.test.ts) · [Diferencias](../descartadas.md).

## Contraste

- Al editar se redondea a centésimas y cada paso suma o resta una unidad o medio paquete, sin cambiar las demás líneas.
- La misma elección incrementa una unidad, otra presentación se separa y un costo incompatible detiene el cambio.
- Al retirar y deshacer se recuperan cantidad, datos y posición original una vez en el historial vigente.
- Un cambio de taller, sesión, propuesta, opción o revisión impide aplicar la operación anterior.

La referencia se comprobó en un borrador sintético con dos tamaños y una segunda opción. El botón de incremento del HTML actúa sobre la línea elegida. En el dominio se mantiene la identidad al cambiar de posición. Al escribir se admiten coma y punto, con máximo de 9999 antes de redondear. Las líneas heredadas sin editar conservan su precisión. El retiro que produce un cero se puede revertir. El anfitrión debe conservar la revisión vigente de la receta en memoria y sustituirla al aplicar cada operación. No se ofrece deshacer después de serializar o reabrir.

## Hallazgos y recuperación

Dos casos fallaron antes de aislar la copia de retirada y exigir identificadores y cantidades acotadas. La copia de recuperación ya no depende de objetos mutables del llamador. La revisión independiente detectó que se podían sumar tallos y manojos, mezclar precios alternativos al aplicar temporada, admitir una entrada de 10000 o retirar en una revisión sin espacio para deshacer. Los cuatro casos fallaron antes del ajuste y pasaron tras corregir. La comprobación independiente final no dejó hallazgos abiertos. Su aviso experimental se limitó al mecanismo local de lectura de TypeScript, ajeno a la aplicación.

PASS de tipos en ambos proyectos, 18 casos específicos, 496 pruebas del dominio, 2016 de aplicación y 63 de scripts. Preparación 13/13, constructor 62/62, Project OS conforme dos veces y OpenSpec estricto 44/44 antes del archivo. Doctor 14 PASS, 2 WARN por árbol de trabajo y deuda en GitHub, 13 SKIP. Git advierte normalización de finales de línea.

Reversión mediante PR retirando las transiciones y su prueba. Se comprobó la recuperación tras una retirada y el rechazo de una segunda recuperación sobre el estado restaurado. No se modificaron persistencia, pantallas ni escritor distribuido.
