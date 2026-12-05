# Línea base de Convertir en pedido

El corte parte de `68bd5d5` (`sdd/issue-165-order-detail-in-place`). La DoR de #166 depende de cerrar #165 (PR #181 abierto con CI verde).

- `OrderWizard` divide la conversión y la venta en tienda en pasos con `GoldRibbon`, `Eyebrow`, `Card`, `PaperSegments`, `AmountPanel` y `depositPaper` (`color.softGold`).
- `OrderDepositFields` muestra una línea de ayuda («Escribe lo que recibiste.») y usa `PaperSegments` para las formas de pago.
- `sondeo-conversion.test.ts` comprobó en el repositorio vigente que al pasar de envío a recolección se limpian domicilio, zona y costo de envío, pero persiste un teléfono del destinatario previamente capturado.
- Las pruebas del corte pasaron 483 de Vitest y 9 de Node en App y 107 de Shared. [Evidencia E-024](../../../docs/residencia/evidence/E-024-order-conversion-single-screen.md).
