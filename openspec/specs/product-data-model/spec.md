# product-data-model Specification

## Purpose
Gobernar el diccionario versionado de datos del producto: tipos exactos de dinero y cantidad, clases de sincronización del protocolo v1 con sus diferencias declaradas sobre el spike, snapshot y congelamiento de cotizaciones, folio único y líneas propias del pedido, auditoría de captura, pagos solo por anexión y retención de datos personales.
## Requirements
### Requirement: Versioned product data dictionary

The repository SHALL keep one versioned data dictionary for the product that lists, for every entity, each field with its type, whether it is required, whether it is personal data and its validation rule, together with the synchronization class of the entity, its immutable fields and the size limits of text and JSON fields. Product code SHALL validate records against that dictionary on the device and SHALL validate the resulting record of each operation on the server. A product change that needs a new field SHALL add it to the dictionary in the same change and SHALL deploy the server before the app that sends it.

#### Scenario: A product change needs a field that is not in the dictionary

- **WHEN** a product change introduces a field that the dictionary does not list
- **THEN** the same change updates the dictionary with the field's type, obligation, personal-data flag and rule
- **AND** the adversarial review treats an undocumented field as a Blocker.

#### Scenario: An operation carries a field outside the dictionary

- **WHEN** a device or the server receives an operation with a field the dictionary does not allow for that entity, or that changes an immutable field
- **THEN** the operation is rejected as invalid and never applied.

### Requirement: Declared deltas over the spike protocol

The data model SHALL keep the synchronization rules of D-035 and SHALL list every difference it introduces over the protocol v1 spike. The product change that implements a listed difference SHALL prove it with the protocol contract suite and the convergence simulator.

#### Scenario: A platform order without a quote

- **WHEN** a device creates an order with origin `plataforma` and no quote
- **THEN** the server accepts it with its own lines and without a quote link
- **AND** an order with any other origin and no quote is rejected as invalid.

### Requirement: Exact money and quantity representation

The product SHALL store money as integer cents and quantities and factors as exact decimal text, and SHALL compute cost and reference prices with exact rational arithmetic, rounding half up to the cent only the total cost and each reference price.

#### Scenario: A fractional package

- **WHEN** a material with a package price of 250.00 and 10 units per package is used as half a package
- **THEN** its line cost is exactly 125.00
- **AND** the same material used as 3 units costs exactly 75.00.

#### Scenario: A division that is not a finite decimal

- **WHEN** a material with a package price of 100.00 and 3 units per package is used as 3 units
- **THEN** its line cost is exactly 100.00.

#### Scenario: Reference prices from the configured factors

- **WHEN** a quote costs 100.00 and the factors are 2.6, 1.8 and 1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND** a final price of 210.00 shows an effective factor of 2.10.

#### Scenario: A quote with no factor-bearing cost

- **WHEN** every line of a quote is sold at its own price without factor
- **THEN** the effective factor is empty and not shown
- **AND** a final price below that cost requires a reason.

### Requirement: Quote snapshot and freeze

A quote SHALL keep the prices of its lines at the moment they were added, including whether a season price was used. While the quote is a draft, the product SHALL warn when the catalog price of any of its materials differs from its snapshot and SHALL let the user update without changing the final price on its own. Once the quote is sent, its lines and prices SHALL NOT change.

#### Scenario: The catalog changes while a quote is a draft

- **WHEN** the price of a material used in a draft quote changes in the catalog
- **THEN** the quote shows a stale-price warning
- **AND** updating it recalculates the cost and the effective factor but keeps the final price the user wrote.

#### Scenario: A sent quote

- **WHEN** a sent quote is opened after a catalog change
- **THEN** its lines, cost and final price are the ones it was sent with.

### Requirement: Unique order identity and own lines

Every order SHALL have a folio made of the device code and a sequence number, unique even when devices work offline, and SHALL carry its own lines: copied from the quote when it is converted, or captured for a platform order. A quote SHALL produce at most one order. The server SHALL keep a repeated folio with a suffix and mark it for review, and SHALL answer a second conversion of the same quote with the existing order as a conflict.

#### Scenario: Two devices convert the same quote offline

- **WHEN** two devices convert the same accepted quote while offline and later synchronize
- **THEN** only one order exists for that quote
- **AND** the second device sees the existing order as a conflict.

#### Scenario: The materials summary includes platform orders

- **WHEN** the materials summary is computed for a period with a converted order and a platform order
- **THEN** it adds the lines of both orders by material.

### Requirement: Capture audit

Every record SHALL keep the user who created it and when. Payments and deliveries SHALL also keep their effective date, separate from the capture instant and the user who captured them.

#### Scenario: A payment received by another person

- **WHEN** a user records a cash payment that the shop received the day before
- **THEN** the payment keeps the effective date of the day before, the capture instant and the user who captured it.

### Requirement: Append-only payments and derived balance

Payments SHALL be append-only records with amount, method, effective date, capture instant and the user who captured them. A correction SHALL be a reversal entry of exactly the negative amount, a payment SHALL be reversed at most once, and the order balance SHALL be derived from the order total and its payments, never stored.

#### Scenario: A payment is corrected

- **WHEN** a user records a reversal of a payment that was already reversed
- **THEN** the second reversal is rejected
- **AND** the balance reflects the original payment and the first reversal only.

### Requirement: Retention of personal fields

The dictionary SHALL mark every personal field. The product SHALL clear the personal fields of clients without purchases, of delivered orders and of cancelled orders after the configured retention periods, and the reference images of quotes that never became orders, while keeping folio, dates, amounts, recipe, origin and state. A required personal field SHALL stop being required once its record is anonymized. No real personal data SHALL be loaded before MACA confirms the retention periods.

#### Scenario: A delivered order passes its retention period

- **WHEN** an order was delivered longer ago than the recipient retention period
- **THEN** its recipient, receiver, address, card message and reference images are cleared
- **AND** its folio, dates, amounts, recipe, origin and state remain.

#### Scenario: A cancelled order passes its retention period

- **WHEN** an order was cancelled longer ago than the recipient retention period
- **THEN** the same personal fields are cleared
- **AND** the anonymized order still validates although its address was required for a shipment.

