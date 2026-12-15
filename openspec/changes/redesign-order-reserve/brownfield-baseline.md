# Brownfield baseline

- `product/app/src/ui/OrderWizard.tsx` en la rama del PR B (`8f4bb9c7`): la conversión con el kit viejo (P-37, P-02, lote 1 punto 6): `BackBar`, `Title` «Apartar el pedido», fecha escrita con `ShopDateWrite`, filas `InPlaceRow` que se abren en su lugar (hora, entrega, turno, dirección, recibe, tarjeta), anticipo con «Sugerido $X», «Usar anticipo de», «Pagó todo», «Continuar sin anticipo» y «Quitar excepción», salida en `ConfirmWindow` y «Confirmar pedido» al final del formulario.
- La lógica que se conserva: `buildCleanDeliveryInput`, la validación de fecha y de envío, el día de la tienda leído otra vez al confirmar y `convertOrder` con su sonido.
- Lote 1 (#402) en `main`: `overpayment` y «Sí, anotar de más» en `OrderPayments.tsx`, `StaleViewNotice`, `screenMessage` y `saveStatus.ts`.
- El sistema base y las piezas de P-50 y P-51: `Chip` con rol radio y detalle, `Segmented`, `SystemField` multilínea, `ActionFooter` con `reason`, `ConfirmSheet`, `SystemSheet`, `CardTopBar`.
