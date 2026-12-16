## ADDED Requirements

### Requirement: Save a typed client without inferring a contact channel

The client creation logic SHALL preserve a valid new name and an optional normalized phone. Without an explicit channel it SHALL use the generic channel supported by the existing dictionary and SHALL NOT attribute a specific contact method.

#### Scenario: Name from the quote
- **WHEN** the florist saves a new name from the quote without a phone or contact method
- **THEN** the record is retrievable by name and the result supplies its identifier without claiming WhatsApp.

#### Scenario: Known contact details
- **WHEN** the florist supplies a phone and explicitly chooses a channel
- **THEN** the saved client retains the normalized phone and the selected channel.

#### Scenario: Concurrent creation
- **WHEN** the same normalized name has been created before the quick entry commits
- **THEN** the operation reports the conflict without writing a duplicate.

## MODIFIED Requirements

### Requirement: Reference prices and the final price

The quote SHALL show, directly under the final price and without a disclosure, the cost and one reference price for each configured price, using the workshop's independent multipliers when the quote takes its price snapshot. The reference prices SHALL be a single-choice group without dividers between them, and the reference the final price stands on SHALL carry the only ink check; choosing another reference SHALL take one tap and SHALL set the final price to it. A chosen reference, including the one already checked, SHALL keep the final price linked to its rule, so that later quantity, line, size or season changes recalculate the final price with that same reference; only a final price the florist writes SHALL stay fixed and offer the new reference price. The final price SHALL be prefilled with the complete price at 100 %, and the florist SHALL be able to edit it. When the final price matches no reference, no reference SHALL be checked and the editor SHALL show the effective factor in the florist's words, as «tu costo ×» with two decimals, with its position between the reference prices, and SHALL store it with four decimals. The editor SHALL NOT repeat the list price beside the final price, because the reference prices are in sight. When the final price is below the lowest reference price or the cost of the lines charged at their own price, the price sheet SHALL offer «Motivo del precio (opcional)» with «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» and «Otro» with text. The product SHALL allow the florist to close the price sheet, continue, save and send with the reason empty, and SHALL retain a provided reason. When no line carries the factor, the effective factor SHALL be neither shown nor stored.

#### Scenario: References and the effective factor
- **WHEN** a quote costs 100.00, every line carries the factor, and the prices in «Como en tu Excel» are ×2.6, ×1.8 and ×1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND WHEN** the florist writes a final price of 210.00
- **THEN** the quote shows «tu costo ×2.10», between «al 69 %» and «al 100 %», stores `2.1000`, checks no reference, and the reason stays optional.

#### Scenario: Choosing a reference price in one tap
- **WHEN** the editor opens a quote at its price at 100 %
- **THEN** the reference prices and the cost are visible under the final price, with the check on the price at 100 %
- **AND WHEN** the florist taps another reference price
- **THEN** the final price becomes that reference, the check moves to it and the gain is recomputed.

#### Scenario: A chosen reference follows the recipe
- **WHEN** the florist taps the checked price at 100 % or the price at 69 % of a quote with one stem, and then adds a stem with +
- **THEN** the final price becomes the same reference recomputed for two stems, the check stays on it, and no reason or suggestion appears
- **AND WHEN** she writes that same amount instead and then adds a stem
- **THEN** the written price stays fixed and the editor offers the new price at 100 %.

#### Scenario: A discount can be sent without a reason
- **WHEN** the final price of that quote is 170.00, below the lowest reference price of 175.00
- **THEN** the price sheet offers an optional reason and the florist can save and send it with the reason empty.

#### Scenario: Only lines charged at their own price
- **WHEN** every line of a quote is charged at its own price
- **THEN** no effective factor is shown or stored.

#### Scenario: Below the cost of the lines charged at their own price
- **WHEN** the final price is below the cost of the lines charged at their own price
- **THEN** the product shows the loss near the price and permits saving with the reason empty.

#### Scenario: Independent references in a new quote
- **WHEN** a florist starts a quote for a bouquet costing $200 entirely subject to the factor, with base × 2.6 and the legacy «80 %» price at × 1.8
- **THEN** the renamed «Al 69 %» reference is $360 and its initial final price is $520.
