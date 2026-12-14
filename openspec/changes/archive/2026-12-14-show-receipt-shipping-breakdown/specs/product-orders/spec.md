## MODIFIED Requirements

### Requirement: Safe shareable order receipt

The product SHALL provide «Comprobante del pedido» with an allowlisted public projection shared by message text, on-screen preview/card and generated PNG. It SHALL follow approved design B: brand header, gift illustration as the sole gold accent, editorial folio without redundant eyebrow label, bouquet title, status, optional reference photo, delivery summary, a shipping breakdown when the delivery has a cost, ink-on-paper total without cream-gold background, paid and balance lines, and a fixed bottom footer (`>= 48 px` target) holding the share action outside the scroll container without covering the balance on 360×800, 320×560, or enlarged text. It SHALL exclude internal costs, reference prices, recipe, rule override notes, internal notes, phone, recipient, full address, delivery references and personal card by default. The preview SHALL show exactly which photo and fields will leave the device. The optional reference photo toggle SHALL use an accessible checkbox unchecked by default, mounted only when sharing consent (`shareImage === true`) and a valid reference exist. If fetching or decoding the reference image resolves empty, rejects or fails, the screen SHALL reset cleanly to a usable photo-free receipt with a one-line explanation; rapid checkbox toggles SHALL discard stale image preparations, double taps SHALL share at most once, and capture failure SHALL keep «Compartir texto» enabled with the same allowlisted public text. Sharing SHALL use the device share sheet or web share/clipboard, without automated client messages, and allow re-sharing after state changes. Sentinel tests SHALL inspect all outputs, including generated PNG and preview. When the order is a delivery whose shipping cost is greater than zero and the stored bouquet amount plus the shipping cost equals the order total, the card, the PNG and the text SHALL read as a sum: «Ramo» with the bouquet amount, then «Envío» with the shipping cost, then «Total» with the order total, before the paid and balance lines. The shared text SHALL write them as «Ramo · $…» and «Envío · $…»; the card and the PNG SHALL put each label on the left, no stronger than the «Total» label, and its amount on the right, aligned with the total. A pickup, a delivery without cost, or stored figures that do not add up SHALL show the total alone, as before. The breakdown SHALL NOT change the order total, the paid and balance figures, or the deposit calculation. Local notifications SHALL show only generic counts and shifts. Their hidden local data SHALL contain only counts, shifts and opaque order IDs, and SHALL be removed on sign-out or permission revocation.

#### Scenario: Re-sharing after a state change without leaking internal fields
- **WHEN** an order with internal recipe lines, costs and rule override reasons transitions from `confirmado` to `listo` and the florist opens «Comprobante del pedido»
- **THEN** the card and generated text reflect the new status and current balance
- **AND** no cost, recipe line, rule override or unselected reference image leaves the phone.
- **AND** the text, preview/card and PNG are generated from the same public projection.

#### Scenario: Receipt sentinels across all outputs
- **WHEN** an order contains unique sentinel values in phone, recipient, full address, delivery references, card, costs, recipe, overrides, notes and an unconsented image
- **THEN** none appears in shared text, preview/card or PNG.

#### Scenario: Sharing the order receipt with fixed footer, photo recovery, and text fallback
- **WHEN** the florist opens «Comprobante del pedido» on a 360×800 or 320×560 screen
- **THEN** the optional photo checkbox starts unchecked (or is omitted without consent/reference) and the fixed footer action (`>= 48 px`) stays reachable without obscuring the balance
- **AND WHEN** loading or decoding the photo resolves empty or fails, or PNG capture fails, or rapid checkbox toggles occur
- **THEN** failed photos reset cleanly to a working photo-free receipt, stale captures never overwrite the current selection, double taps trigger one share, and PNG failure keeps «Compartir texto» enabled.

#### Scenario: Generic reminders after sign-out
- **WHEN** a device schedules reminders and then signs out or revokes notification permission
- **THEN** scheduled and presented reminders are removed.

#### Scenario: Sharing the order receipt
- **WHEN** the florist chooses «Compartir»
- **THEN** one share action carries the PNG and the public text together where supported
- **AND** a browser with text-only sharing shares the text and downloads the PNG, with visible feedback
- **AND** the native app removes temporary images after a grace period for the receiving app.

#### Scenario: A delivery with a cost reads as a sum
- **WHEN** a delivery order has a bouquet of $800.00, a shipping cost of $150.00, a total of $950.00 and a $400.00 deposit, and the florist opens «Comprobante del pedido»
- **THEN** the shared text shows «Ramo · $800.00», then «Envío · $150.00», then «Total · $950.00», then «Pagado · $400.00» and «Saldo · $550.00»
- **AND** the card and the PNG show «Ramo» with $800.00 and «Envío» with $150.00 as rows whose amounts line up with the $950.00 total below them
- **AND** a pickup, even with a stored shipping cost, or a delivery without cost shows «Total» alone, with no «Ramo» or «Envío» amount line.
