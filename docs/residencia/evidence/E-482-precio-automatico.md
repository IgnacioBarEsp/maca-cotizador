# Cotización y precio automático · #482

17 de diciembre de 2026 · [#482](https://github.com/IgnacioBarEsp/maca-cotizador/issues/482) · [Lector](../../../product/shared/src/domain/editor-price117.ts) · [Pruebas](../../../product/shared/test/editor-price117.test.ts) · [Presupuesto](E-478-presupuesto.md) · [Diferencias](../descartadas.md).

## Comprobaciones

- Al cambiar la receta o regresar al modo automático, el presupuesto limita el primer precio regular solo si alcanza el mínimo.
- La regla elegida sigue su identidad al reordenar y se rechaza si falta o comparte identidad con una promoción.
- El importe fijado se conserva y el descuento o la promoción requieren motivo, igual que un cobro inferior al mínimo o al costo exacto sin factor.
- Los costos pendientes, obsoletos o inválidos impiden aceptar la opción.

En el HTML de referencia la acción de escribir el precio fija los centavos, incluso si coinciden con la primera referencia. El código anterior de presupuesto fijaba el precio al limitarlo. El nuevo lector separa las decisiones. Una cantidad de 1,25 sobre un paquete de 1001 centavos con cuatro unidades y un adicional de 101 da un costo de 414, normal de 727 y mínimo de 570. Con presupuesto de 570 se sugieren 570. El adicional queda fuera del factor. Se alternaron dos opciones con descuentos y motivos diferentes sin arrastrar su aceptación.

## Revisión y recuperación

La revisión independiente detectó tres fallos y los tres se reprodujeron antes de corregir. El mínimo puede redondearse a cero, el costo de un tercio de centavo puede producir un cobro válido y cuatro tercios de centavo sin factor exigen motivo si se cobra uno. Se excluyó la ambigüedad entre una regla y una promoción con el mismo identificador. Al revisar por segunda vez se reprodujo otro fallo. Reordenar la primera referencia a cero invalidaba un importe positivo elegido o escrito. Tras corregir, se verifica el costo racional y el cobro final. La tercera revisión cerró sin hallazgos graves.

PASS de tipos en los dos proyectos, 20 casos específicos, 478 pruebas de dominio, 2016 de aplicación y 63 de scripts. Preparación 13/13, constructor 62/62, Project OS conforme dos veces y OpenSpec estricto 44/44 antes del archivo. Doctor 14 PASS, 2 WARN por árbol de trabajo y deuda de GitHub, 13 SKIP. Git indica normalización de finales de línea.

Reversión mediante PR para retirar el lector puro y su prueba. Se verificó que recuperar el automático tras fijar un precio vuelve a usar los costos actuales. El editor distribuido, sus datos y sus pruebas se conservan. No se ha activado esta lectura en producción.
