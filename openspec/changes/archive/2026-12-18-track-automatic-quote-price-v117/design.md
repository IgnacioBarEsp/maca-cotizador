## Context

El repositorio permite un precio ligado a una referencia o escrito a mano. En #48 el límite por presupuesto se aplica como una edición manual, por lo que el valor puede quedar congelado al cambiar la receta. En el HTML v1.17 se recalcula mientras no se fije un importe, también al entrar por presupuesto. #434 cubrió la aritmética y #478 prepara los importes iniciales.

## Goals / Non-Goals

La referencia ordinaria se ajusta con la receta. En automático respeta el presupuesto cuando alcanza el mínimo, y vuelve a la referencia normal si deja de alcanzarlo. Seleccionar una referencia por identidad mantiene esa regla al reordenarse. Si desaparece, se pide revisar. Un precio fijado conserva sus centavos al cambiar la receta, incluso si coincide con la referencia inicial. Volver al automático usa los costos actuales. El importe de una opción no afecta a la otra, y nunca se habilita la aceptación de una receta sin costo o de un descuento sin motivo. Se conserva el escritor actual, la base de datos y el editor distribuido.

## Decisions

Usar el cálculo racional compartido y centavos enteros. En automático elegir el primer importe regular, limitado por el presupuesto cuando alcance el mínimo ordinario. El mínimo, una referencia o un costo fraccionario pueden redondearse a cero siempre que el costo racional y el cobro final sean positivos. Al reordenar, la primera referencia puede valer cero y la elegida mantener un cobro positivo. Por el requisito vigente de precios, cobrar menos que el costo exacto sin factor exige motivo, incluso al redondear. Los identificadores duplicados entre promociones y referencias impiden una elección inequívoca. Una elección regular se identifica por su regla y no por su posición. Una promoción o descuento explícito conserva el valor elegido y exige motivo. Un precio escrito a mano puede coincidir con el sugerido. Mantener la intención independiente para cada opción y bloquear ante costo sin resolver o regla ausente.

## Risks / Trade-offs

Congelar el límite como precio manual, perder una decisión de cobro, aplicar factor a un extra, usar una referencia ajena o trasladar un motivo entre opciones. Ejercitar recálculo, fracciones, límites y entradas incompletas en pruebas locales.

## Migration Plan

Retirar el cálculo nuevo mediante PR sin tocar los borradores. Comprobar las pruebas del repositorio de cotización vigente.
