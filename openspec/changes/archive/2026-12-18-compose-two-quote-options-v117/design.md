## Context

El contrato de envío de #437 fija el identificador de opción, variante e importe. #482 recalcula el precio por intención y #484 edita una receta aislada. El escritor vigente de cotización mantiene una sola receta. Falta reunir hasta dos opciones antes de revisar el mensaje sin confundir la opción activa con la que se acepta.

## Goals / Non-Goals

Editar una opción mantiene intactos el precio, la descripción, la receta y la clave privada de la otra. La identidad de opción se mantiene al cambiar tamaño y el presupuesto al añadir otra opción. Se admiten hasta dos opciones distintas, sin retirar la última. Deshacer restaura posición, selección y datos de la opción retirada. Los eventos obsoletos o de otro ámbito no actúan. El borrador no genera una versión de revisión si falta costo o motivo en alguna opción. La versión válida congela los dos importes por identidad y permite seleccionar la opción distinta de la última consultada, sin claves de fotos ni datos de contacto. Queda fuera lo siguiente. Sustituir el escritor de datos, publicar o enviar mensajes, cargar fotos, modificar la pantalla o abrir el flujo de pagos.

## Decisions

Distinguir los identificadores de propuesta, opción y tamaño. Cada cambio declara revisión y opción activa y devuelve un estado nuevo. La segunda opción comparte el presupuesto y conserva sus propios valores. Al cambiar tamaño se sustituye la receta y se conserva la decisión de precio. Retirar una opción no retira la última. Ofrecer deshacer en la revisión inmediatamente posterior. Validar todas las opciones al preparar una versión, aun si la inválida no está visible. No incluir identificadores privados de fotos en el objeto de revisión.

## Risks / Trade-offs

Mezclar dos decisiones de precio o fotos, aceptar un importe obsoleto, confundir un tamaño nulo con otra variante o presentar una revisión como envío. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Retirar la composición y sus pruebas por PR. Repetir los contratos independientes de receta, precio y selección.
