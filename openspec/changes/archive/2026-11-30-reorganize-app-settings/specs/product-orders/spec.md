## MODIFIED Requirements

### Requirement: Safe shareable order receipt

The product SHALL provide «Comprobante del pedido» with an allowlisted public projection shared by message text, on-screen preview/card and generated PNG. It SHALL show brand, folio, state, bouquet title, delivery date/shift/modality and payment summary. It SHALL exclude internal costs, reference prices, recipe, rule override notes, internal notes, phone, recipient, full address, delivery references and personal card by default. A reference image SHALL be off by default and eligible only when sharing consent exists. The preview SHALL show exactly which photo and fields will leave the device, identically across text/card/PNG. Sharing SHALL use the device share sheet or web share/clipboard, without automated client messages, and allow re-sharing after state changes. Sentinel tests SHALL inspect all outputs, including generated PNG and preview. Local notifications SHALL show only generic counts and shifts. Their hidden local data SHALL contain only counts, shifts and opaque order IDs, and SHALL be removed on sign-out or permission revocation.

#### Scenario: Re-sharing after a state change without leaking internal fields
- **WHEN** an order with internal recipe lines, costs and rule override reasons transitions from `confirmado` to `listo` and the florist opens «Comprobante del pedido»
- **THEN** the card and generated text reflect the new status and current balance
- **AND** no cost, recipe line, rule override or unselected reference image leaves the phone.
- **AND** the text, preview/card and PNG are generated from the same public projection.

#### Scenario: Receipt sentinels across all outputs
- **WHEN** an order contains unique sentinel values in phone, recipient, full address, delivery references, card, costs, recipe, overrides, notes and an unconsented image
- **THEN** none appears in shared text, preview/card or PNG.

#### Scenario: Sharing the order receipt
- **WHEN** the florist chooses «Compartir»
- **THEN** one share action carries the PNG and the public text together where supported
- **AND** a browser with text-only sharing shares the text and downloads the PNG, with visible feedback
- **AND** the native app removes temporary images after a grace period for the receiving app.

#### Scenario: Generic reminders after sign-out
- **WHEN** a device schedules reminders and then signs out or revokes notification permission
- **THEN** scheduled and presented reminders are removed.

### Requirement: Local reminders, daily summary and web alerts

Pilot mobile local reminders SHALL be generic and scheduled after successful sync and foreground resume, capped below OS limits. Visible text SHALL use generic counts and shifts. Hidden local data SHALL contain only counts, shifts and opaque order IDs. Reprogramming SHALL dismiss obsolete presented reminders. The expanded daily summary and equivalent web alerts are post-pilot and require approved scope. If permission is denied, the app SHALL explain calmly and keep the agenda usable. Sign-out or permission revocation SHALL clear scheduled and presented reminders.

#### Scenario: Recalculating generic reminders after sync
- **WHEN** a mobile device finishes syncing new confirmed orders for today and tomorrow
- **THEN** it reconciles scheduled and presented reminders with the current order IDs.
- **AND** no client name, address or phone appears in any notification payload.

#### Scenario: Opening the order named in a reminder
- **WHEN** the florist opens a reminder with exactly one order ID that still belongs to an active order
- **THEN** it opens that order in «Pedidos» regardless of how the shifts are ordered.

#### Scenario: Opening a reminder without a single active order
- **WHEN** the florist opens an old, grouped or obsolete reminder without exactly one still-active order ID
- **THEN** it opens the agenda without selecting a different order by date, shift or ordinal.

#### Scenario: Permission denied
- **WHEN** the operating system denies local-notification permission
- **THEN** the app keeps the agenda usable, explains the limitation calmly and schedules no personal data.

#### Scenario: Cross-device duplicate notification preference
- **WHEN** the same user has notifications enabled on two phones
- **THEN** each device applies its own preference and permissions. The pilot does not promise cross-device deduplication.
