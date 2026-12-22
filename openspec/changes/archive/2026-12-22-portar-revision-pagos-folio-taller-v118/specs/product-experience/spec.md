## ADDED Requirements

### Requirement: Pagos por revisar v1.18 uses the cash-book presentation and draws its empty state

The v1.18 web «Pagos por revisar» SHALL use the cash-book presentation of the HTML final v1.18 (P-134, D-064), with its green book and clip, while keeping the title «Pagos por revisar», the pending count, and the review rows that name the reason, amount, client, folio, and date. With no pending payment, it SHALL show the drawn sealed receipt with «Todo cuadra», the explanation «No hay pagos por revisar. Si uno sale rechazado, duplicado o con la fecha equivocada, aparece aquí para que lo compruebes en el banco o en caja.», and «Volver» returning to the screen it came from. Opening a row SHALL keep the existing review sheet for confirming, voiding with confirmation, correcting the date, and opening the order.

#### Scenario: Pending payments appear on the cash book

- **WHEN** a florist with order permission opens «Pagos por revisar» with payments flagged as Rechazado, Duplicado, or Fecha incorrecta
- **THEN** the screen shows the v1.18 cash-book presentation, the pending count, and each row with its reason, amount, client, folio, and date
- **AND** opening a row shows the existing review sheet with its confirm, void, correct-date, and open-order actions

#### Scenario: No pending payments shows the drawn receipt

- **WHEN** there are no payments waiting for review
- **THEN** the screen shows the drawn receipt with «Todo cuadra», the explanation of which payments will appear there, and «Volver»
- **AND** «Volver» returns to Pedidos or Más according to the origin

### Requirement: Pagos por revisar v1.18 keeps loading, error, permission, stale, and recovery states visible

The v1.18 web «Pagos por revisar» SHALL keep loading, offline, error, missing-permission, stale-review, already-voided/already-corrected, and retry states next to the affected data without presenting a failure as an empty list. It SHALL preserve the confirmation and «Deshacer» path for a void or date correction, including the deferred intent and the actionable notice when the write did not reach the server. No state SHALL allow editing or deleting the original payment.

#### Scenario: Offline or server failure is not shown as empty

- **WHEN** the screen cannot load or the server returns an error while payments may be pending
- **THEN** it shows the error or offline state with a retry path and does not show «Todo cuadra» as if there were nothing to review

#### Scenario: Missing permission or stale review

- **WHEN** the account lacks order permission or another session changed the order/payment first
- **THEN** the screen explains the permission or conflict and leaves payments, balances, and review marks unchanged

#### Scenario: Undo and deferred recovery

- **WHEN** the florist voids a payment or corrects its date and the write is deferred with «Deshacer»
- **THEN** the notice keeps its recovery path and focus, and leaving the screen, firing pagehide, hiding the page, or the timer ending queues the write once
- **AND** if that write did not save, returning to Pedidos shows the existing actionable notice with «Anular ahora» or «Corregir ahora» and «Descartar»

### Requirement: Consulta pública de folio v1.18 follows the landing folio canon and shows only allowed states

The v1.18 public folio consultation SHALL follow the landing folio canon and the public landing theme of the HTML final v1.18, using v1.17 tracking as the functional complement where v1.18 does not redefine behavior. It SHALL keep the route `/seguimiento`, read the access code from the URL fragment, require both folio and code, and send them only in the request body. For a valid access it SHALL show the advance stages by modality, with «Pedido cancelado» as the only current step for a cancelled order and with no prior progress revealed; expired, turned-off, deleted, anonymized, or retention-closed orders SHALL close with the same not-found response and never reveal which reason applied.

#### Scenario: Open an active order through the access link

- **WHEN** someone opens a link carrying the current access code in the fragment and enters or carries the matching folio
- **THEN** the page shows the v1.18 public folio presentation with the order's stage, delivery modality, date, and shift when present
- **AND** the code is removed from the visible URL and kept only in the tab session bound to that normalized folio under the v1.18 key, leaving any raw v1.17 key untouched and never reused for another folio

#### Scenario: Cancelled or closed order

- **WHEN** a valid access points to a cancelled order
- **THEN** the page shows «Pedido cancelado» without showing how far the order had advanced
- **AND WHEN** the order is expired, turned off, deleted, anonymized, or past the retention period
- **THEN** the server and page answer with the same not-found result used for an unknown folio or wrong code

#### Scenario: Folio without a bound access code

- **WHEN** someone submits a folio that has no access code bound to it in the tab or fragment
- **THEN** the page stops locally before any tracking request, announces the concrete action of opening the workshop link, keeps the code lookup out of the public attempt limit, and does not guess another folio's code
- **AND** the server keeps the same uniform not-found response for attempted lookups that do arrive with a missing, wrong, or unknown code

### Requirement: Consulta pública v1.18 shows photos only for active opted-in orders and uses a local preview

The public folio page and the local «Ver como cliente» preview SHALL show a photo only when the order is active (`confirmado`, `en_produccion`, `listo`, or `en_camino` for delivery), the order's tracking opt-in is active, a photo key is explicitly chosen, and its source is still allowed (a shared quote photo with sharing active or the bouquet photo) and is not a reference or private photo. They SHALL NEVER show a photo for a pending order, including `pendiente_anticipo` («Aceptada · Falta apartar»), a cancelled order, a delivered/closed order, an expired or retention-closed order, an anonymized or deleted order, tracking off, no chosen key, a withdrawn or private source, or a reference photo. The same shared guard SHALL govern the photo boolean and photo response of both existing public endpoints and the local preview. The local preview SHALL be built locally with the same public projection and SHALL NOT call the public tracking or photo endpoints. Neither the public page nor the preview SHALL receive or render money, balance, address, contacts, client or recipient names, card message, notes, internal ids, capture instants, or reference photos.

#### Scenario: Active order with active opt-in and an allowed photo

- **WHEN** tracking is on for an active order and the chosen photo key is still an allowed non-reference source
- **THEN** the public answer marks that a photo exists, the photo endpoint serves only that photo, and the page shows it
- **AND** the local preview uses the locally available thumbnail without calling the public endpoints

#### Scenario: Non-active, pending, cancelled, closed, or expired order never shows a photo

- **WHEN** the order is pending (`pendiente_anticipo`, shown as «Aceptada · Falta apartar»), cancelled, delivered/closed, expired, anonymized, or deleted, even with a current access code and a chosen key from an allowed source
- **THEN** the public tracking answer reports no photo, the photo endpoint answers the same not-found response, and both the public page and the local preview show the foliage fallback

#### Scenario: Tracking off, no chosen photo, or disallowed private source

- **WHEN** tracking is off, no photo was chosen, the source sharing was turned off, the model is deleted, or the key is a reference or private photo
- **THEN** no photo is served or shown and the public page and local preview show the foliage fallback

#### Scenario: Private fields never reach the public surface

- **WHEN** the order contains fictional total, payments, address, recipient, phone, card message, notes, internal ids, or reference photos
- **THEN** none of those values appears in the public response, the public page, or the local preview

### Requirement: Landing entry reaches the public folio page without duplicating the app or weakening the code contract

The landing SHALL expose at least two entry links to `/seguimiento` (Cómo pedir and footer) without `.html`, token, or query. A Pages Function SHALL redirect `/seguimiento` in the same tab to the `/seguimiento` route already served by the Workshop Worker using the existing `PAGINA_API` configuration, keeping the URL fragment untouched so a shared `#acceso=` link keeps working and a generic entry performs no tracking API request until a code exists. If `PAGINA_API` is missing or invalid, SHALL serve an accessible static fallback (`landing/seguimiento.html`) that explains the need for both the folio and the workshop access link, with the existing return to «Cómo pedir» and WhatsApp contact, without a `meta` refresh or inline script that breaks CSP. The public screen SHALL show that same folio-plus-workshop-link requirement when opened without saved access or fragment code, with return/contact links, and SHALL never promise lookup by folio alone. A direct shared link carrying a valid fragment code SHALL open directly without extra steps or landing detour. #653 SHALL NOT modify `seguimiento.html`.

#### Scenario: Generic landing entry opens the public page

- **WHEN** someone uses the «Cómo pedir» or footer link on the landing without an access fragment
- **THEN** the browser follows the same-tab redirect to the Worker `/seguimiento` page with no token or query
- **AND** the page shows the folio-plus-workshop-link notice and sends no tracking API request, with no session required

#### Scenario: Shared link keeps the code contract

- **WHEN** the workshop link with `#acceso=` is opened directly
- **THEN** the public page uses the existing fragment/body contract without detour or extra steps, and the landing redirect preserves that fragment when it is used on `/seguimiento`

#### Scenario: Fallback without landing API configuration

- **WHEN** `PAGINA_API` is absent or invalid
- **THEN** the landing serves the accessible `seguimiento.html` fallback with folio-plus-link wording, «Volver a Cómo pedir» and WhatsApp, without inline scripts or meta refresh

### Requirement: Pagos por revisar and consulta pública v1.18 meet accessibility, themes, and reflow minimums

Both surfaces SHALL meet the minimums of the v1.18 design protocol: 48 px targets, visible focus, contrast per real background in Día and Noche, full labels and amounts at 200 % text/zoom in 360, 390, and 1280 px widths with 0 px horizontal overflow, and focus returning to the control that opened any sheet or dialog. Dialogs and sheets SHALL have accessible names. Reduced motion or the stored reduced-motion preference SHALL disable movement and transforms while preserving static state, confirmation, and undo; sound and vibration SHALL remain independent, off by default, and reuse the #651 preference and effect layer without creating another engine.

#### Scenario: Keyboard, zoom, and theme review

- **WHEN** the surfaces are used with keyboard only at 200 % in Día and Noche at 360, 390, and 1280 px
- **THEN** every action is reachable, labels and amounts are not clipped, horizontal overflow is 0 px, and focus returns to the opener after closing a sheet or dialog

#### Scenario: Reduced motion and disabled effects

- **WHEN** reduced motion is active by system or stored preference, or sound/vibration are off or unavailable
- **THEN** no motion, transform, sound, or vibration is required to understand or complete the action
- **AND** confirmation and «Deshacer» remain available
