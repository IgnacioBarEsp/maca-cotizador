## Context

Apartar confirma el ramo elegido y el envío. Faltan los ramos adicionales, los detalles y los regalos del HTML. Agenda, compras, recibos y ventas usan la instantánea actual de un ramo.

## Goals / Non-Goals

El formulario web reproduce Ramos y detalles, Otro ramo y Añadir un detalle del HTML v1.17. Conserva el precio acordado del primer ramo. El pedido guarda juntos ramos, detalles y envío, sin multiplicar el número de pedidos o el anticipo. Un regalo cuesta cero. Cantidades fuera de 1 a 999 e importes inválidos se rechazan. El recibo incluye los conceptos. Compras usa sus cantidades. Ventas agrupa todos los ramos y deja fuera detalles y envíos de la clasificación. Leer pedidos antiguos conserva sus cifras. Reintentar no genera un segundo pedido y un usuario revocado no puede guardar. Queda fuera lo siguiente. Cambiar el acuerdo original, activar canjes del Club, sustituir el comprobante privado por un enlace público o efectuar cobros bancarios.

## Decisions

Conservar la instantánea del ramo aceptado. Añadir a los datos de reserva una lista opcional validada y congelada. El importe de artículos es la suma exacta del acuerdo y los conceptos adicionales. Cada copia del original usa los datos acordados. Un ramo de catálogo lleva su nombre, tamaño, precio y las cantidades necesarias para preparar. Un regalo tiene importe cero. Verificar en dispositivo y servidor que el acuerdo original siga intacto. Compras cuenta los materiales de cada ramo y cada detalle. Ventas contabiliza pedidos una sola vez y clasifica los ramos por separado.

## Risks / Trade-offs

Doble cobro, alterar un acuerdo anterior, divulgar costes internos en el recibo o confundir unidades de insumos. Verificar identidad, aislamiento y recuperación con datos sintéticos.

## Migration Plan

Desactivar nuevas adiciones y conservar el lector de pedidos con su desglose. Recuperar por folio la instantánea confirmada y validar saldo e inventario sin duplicar pagos.
