# Línea base (origin/main aacec1ad)

- `product/app/src/ui/saveStatus.ts:33-35`: sin red y sin cola dice «Todo guardado»; `useSavingSummary.ts` y `Root.tsx` no cuentan las copias por recapturar (#399).
- `product/app/src/ui/OrderDetail.tsx:216-224`: un pedido cancelado muestra «Falta cobrar» y «Anotar pago»; `order/payments.ts` acepta un pago nuevo en él; el acuerdo de cancelación no se muestra.
- `product/app/src/catalog/format.ts`, `moneyInput`: «1040.00» sin separador; `ui/pricingPreview.ts`, `pricingMoney`: «$1,620» sin centavos.
- `product/app/src/shell/floristError.ts`: los errores de clave y de red caen en «No pude guardar este cambio».
- `product/app/src/ui/pricingPreview.ts`, `compilePriceDraft`: la etiqueta «Al N %» no se recalcula al mover el 100 %.
- `product/app/scripts/fixtures/settings-routes.tsx:543`: la fixture no recargaba pedidos y pagos tras escribir, así que las capturas mostraban un saldo viejo.

Deriva registrada: la especificación del equipo (ESTANDAR-EQUIPO.md) manda sobre 08 por decisión de Ignacio; las diferencias quedan en P-44 de la galería 11.
