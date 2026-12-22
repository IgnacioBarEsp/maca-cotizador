## ADDED Requirements

### Requirement: Pagos por revisar v1.18 reuses append-only payments, permissions, reversals, and date corrections

«Pagos por revisar» v1.18 SHALL reuse the existing payment-review contract without adding endpoints, tables, columns, sync fields, or migrations. Payments SHALL remain append-only and the order balance SHALL remain derived. Flagging SHALL write only `order.paymentChecks117`; confirming SHALL write `verificado` with `resolvedAt` and `resolvedBy` without modifying the payment; voiding SHALL require confirmation and append the exact negative reversal carrying `reverses`, `reviewIssue117`, and `reviewResult117: 'anulado'`, with its review result in the same atomic write; correcting a date SHALL validate a different past date and append one replacement carrying `replaces`, the same amount and method, the corrected `effectiveDate`, the real `createdAt`, `reviewIssue117`, and `reviewResult117: 'corregido'`, with its review result in the same atomic write. Every review write SHALL require the existing `pedidos` permission and SHALL reject stale revisions, foreign orders or workshops, duplicate reversals or replacements, changed money fields, and writes without permission with no partial effect.

#### Scenario: Confirm, void, and correct a flagged payment

- **WHEN** a permitted florist confirms, voids with confirmation, or corrects the date of a flagged payment
- **THEN** the server applies only the existing payment-review operation: review mark for confirm, exact reversal for void, or one replacement for date correction
- **AND** the original payment remains in the history and the derived balance counts reversals and replacements under the existing rules

#### Scenario: Duplicate reversal, second correction, or stale write

- **WHEN** a second reversal or correction targets a payment already closed, a stale revision arrives, or the account lacks `pedidos`
- **THEN** the server rejects the write without inserting a payment, marker, review mark, or partial log entry

#### Scenario: Order trace loses a conflict

- **WHEN** the reversal or replacement was applied but the order `paymentChecks117` update conflicts in the same batch
- **THEN** the payment still reads as voided or corrected with the reason carried by the closing payment and does not return to «Pagos por revisar»

### Requirement: Pagos por revisar v1.18 preserves idempotency, two-session conflicts, and deferred undo

Retries and two-session writes in «Pagos por revisar» SHALL reuse operation ids, serialized mutation handling, `id_in_use` / `payment_id_in_use` with canonical `related`, `already_reversed` / `already_replaced`, and the existing deferred-payment undo. A retry with the same operation id SHALL return the same result and SHALL NOT duplicate a payment, reversal, replacement, or review resolution. Two sessions reviewing or closing the same payment SHALL keep only the accepted operation and explain the refusal to the loser without changing money. A deferred void or correction SHALL be queued at most once and its local intent SHALL contain only non-personal identifiers and dates, expire after seven days, and be removed on sign-out.

#### Scenario: Idempotent retry after an ambiguous response

- **WHEN** the same void, correction, confirmation, or mark is retried with the same operation id
- **THEN** the Worker returns the same stored result and no second payment or review closure is created

#### Scenario: Two sessions act on the same payment

- **WHEN** two sessions with the same account and workshop try to review or close the same payment from the same or different revision
- **THEN** one accepted closure stands, the other receives the existing conflict or permission response without modifying money, and neither session loses the original history

### Requirement: Consulta pública de folio reuses the existing read-only tracking contract

The public folio consultation SHALL use only the existing `POST /api/v1/public/track` and `POST /api/v1/public/track/photo` routes and SHALL NOT add endpoints or mutate orders, payments, photos, or settings. The access code SHALL travel only in the URL fragment and in the request body; the Worker SHALL generate and renew a server-only code when tracking is turned on and SHALL reject device writes to server-only tracking fields. The client SHALL keep the access code in the tab session under its own v1.18 key (`maca-track-access-v118`) as a map from normalized folio to code, SHALL NOT read or overwrite the raw v1.17 key (`maca-track-access-v117`) without a proven folio binding, SHALL NOT reuse it for another folio after a hash, history, or form change, and SHALL bind a legacy `#acceso` without folio once to the first valid submitted folio; reload or back with the sanitized `#folio` fragment SHALL recover only that folio's v1.18 binding, blocked session storage SHALL keep it in memory without reuse, and rolling back to the previous bundle SHALL leave the v1.17 raw key intact so original `#acceso=` links keep opening in the same tab. The access code SHALL NOT appear in query parameters, path, Referer, logs, console output, error messages, analytics, metrics, Worker diagnostics, or traces; neither client nor Worker SHALL log the request body or code. The public routes SHALL require the feature switch, SHALL read D1/KV without changing business records (the existing failed-attempt counter is the only operational write), SHALL compare codes in constant time, SHALL apply the existing address and folio limits, SHALL return the same not-found response for every closed case, and SHALL send the existing no-store, no-referrer, nosniff, and noindex headers. Turning tracking off, re-enabling with a new code, deleting, anonymizing, or reaching the retention limit SHALL close the order.

#### Scenario: Existing routes serve a valid access

- **WHEN** a request carries a valid current folio and code and public tracking is enabled
- **THEN** only the existing public route answers with the tracking projection or the allowed photo
- **AND** no order, payment, photo, or setting is modified

#### Scenario: Invalid, disabled, or expired access

- **WHEN** the code is missing or wrong, the tracking switch is off, the order is deleted or anonymized, or the retention period ended
- **THEN** the Worker answers the same 404 not-found response for every case without revealing which condition applied
- **AND** a correct code still opens the order after failed attempts for that folio reach the limit, while the address or folio limit stops wrong attempts

#### Scenario: Access code stays out of logs and traces

- **WHEN** a client opens the link, looks up the tracking, requests its photo, or encounters a network or Worker error, using a sentinel access code
- **THEN** the sentinel code appears only in the fragment read and the request body (and the tab session where the page stores it after removing it from the URL)
- **AND** it does not appear in captured URLs, query, path, Referer, console output, logs, diagnostics, metrics, analytics, error messages, or traces

#### Scenario: Two sessions toggle tracking

- **WHEN** two sessions turn tracking on at the same time or one turns it off while the other keeps the old link
- **THEN** the existing revision guard stores at most one current code, and the old code no longer opens after it is replaced or turned off

### Requirement: Public folio serves photos only for active opted-in orders with allowed sources

The public tracking response and photo route SHALL use the same shared photo guard as the local preview, and SHALL serve a photo only when the order is active (`confirmado`, `en_produccion`, `listo`, or `en_camino` for delivery), the tracking opt-in is active, a photo key is explicitly selected, and the key is still allowed by the existing photo-source rule (shared quote photo or bouquet photo, never a reference or private photo). The guard SHALL deny the photo for `pendiente_anticipo` (including «Aceptada · Falta apartar»), `cancelado`, `entregado`/closed, expired, anonymized or deleted orders, tracking off, missing key, or a withdrawn/private/reference source, even when the tracking page itself may still open to show an allowed stage. The Worker SHALL recheck the guard and allowed sources on every public read when an eligible candidate exists; without an eligible candidate it SHALL omit photo-source storage queries so an order without a photo can still be consulted if that storage fails, while preserving the same photo boolean and not-found photo response. Turning off sharing, deleting the model, changing the key, or changing order state SHALL remove the photo on the next read; both `/api/v1/public/track` (photo boolean) and `/api/v1/public/track/photo` SHALL apply the guard, and `/photo` SHALL return the same not-found response when denied. Expiration SHALL use the shared rule from `retentionRecipientDays` and the later of the phone date and server receipt; a missing period or unreadable end date SHALL keep the order closed. The public response and local preview SHALL contain only brand, folio, description, stage, steps, modality, delivery date, shift, and the photo boolean, and SHALL NEVER expose money, balance, address, contacts, names, card message, notes, internal ids, capture instants, or reference photos.

#### Scenario: Photo allowed only for an active opted-in order

- **WHEN** tracking is active on an active order and the selected key is an allowed non-reference source
- **THEN** the tracking response marks the photo and the photo route serves only that key
- **AND WHEN** tracking is off, sharing is turned off, the model is deleted, the key becomes a reference or private photo, or the order becomes pending, cancelled, delivered/closed, or expired
- **THEN** the next tracking response marks no photo, the photo route returns the same not-found response, and the local preview shows no photo

#### Scenario: Pending «Falta apartar», cancelled, or closed order is denied a photo

- **WHEN** a valid access opens a fictional order in `pendiente_anticipo` («Aceptada · Falta apartar»), `cancelado`, or `entregado`/closed with a chosen allowed key
- **THEN** the tracking response reports `photo: false`, the photo route returns the same 404 not-found response, and neither the public page nor the local preview shows a photo

#### Scenario: Minimum projection stays private

- **WHEN** a fictional order contains total, payments, balance, address, recipient, client, phone, card message, notes, internal ids, and reference photos
- **THEN** the public response and local preview contain none of those fields or values and only the allowed public fields

#### Scenario: Expiration by retention

- **WHEN** the order is delivered or cancelled and its later phone/server end date is at or beyond the configured retention days, or the period is missing or unreadable
- **THEN** the public response is the same not-found result and the local preview does not show the order as active
