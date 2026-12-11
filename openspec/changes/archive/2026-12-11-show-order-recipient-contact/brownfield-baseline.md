# Línea base

En `main` (`34edca9`), `OrderWizard.tsx` pide el teléfono de quien recibe en un envío y `order/repository.ts` lo guarda en `recipientPhone` como texto libre; el costo del envío se guarda en `shippingCents`. Ninguna pantalla vuelve a mostrar ninguno de los dos: quien sale a entregar no puede llamar desde el pedido. Lo encontró la revisión del manual de usuario (#68).

`recipientPhone` es un campo personal (`PERSONAL_FIELDS.order`): la retención lo borra y deja `anonymizedAt`. Las reglas de teléfono completo son las de Clientas (#250): `quote/phone.ts` (`visibleText`, `looksLikePhone`, `completePhone`) y `platform/clientContact.ts`, que solo marca o abre WhatsApp con un número completo.

Codex programó la primera versión en `810d2aa` (rama `sdd/issue-260-order-contact`, con `main` fusionado en `8bf6752`): 711 pruebas y TypeScript sin errores. Esa versión escribía «Teléfono de quien recibe · 55 5000 0001» en una sola línea y no tenía change OpenSpec.
