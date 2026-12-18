## MODIFIED Requirements

### Requirement: Reference prices and the final price

The quote SHALL show, directly under the final price and without a disclosure, the cost and one reference price for each configured price, using the workshop's independent multipliers when the quote takes its price snapshot. The reference prices SHALL be a single-choice group without dividers between them, and the reference the final price stands on SHALL carry the only ink check; choosing another reference SHALL take one tap and SHALL set the final price to it. A chosen reference, including the one already checked, SHALL keep the final price linked to its rule, so that later quantity, line, size or season changes recalculate the final price with that same reference; only a final price the florist writes SHALL stay fixed and offer the new reference price. The final price SHALL be prefilled with the complete price at 100 %, and the florist SHALL be able to edit it. When the final price matches no reference, no reference SHALL be checked and the editor SHALL show the effective factor in the florist's words, as «tu costo ×» with two decimals, with its position between the reference prices, and SHALL store it with four decimals. The editor SHALL NOT repeat the list price beside the final price, because the reference prices are in sight. A reason SHALL be optional, chosen from «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» or «Otro» with text. A discount, promotion or charge below the lowest reference or the cost of the lines charged at their own price SHALL NOT require a reason. A supplied reason SHALL remain private. When no line carries the factor, the effective factor SHALL be neither shown nor stored.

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

#### Scenario: A discount below the lowest reference
- **WHEN** the final price of that quote is 170.00, below the lowest reference price of 175.00
- **THEN** the price can be reviewed without a reason.

#### Scenario: Only lines charged at their own price
- **WHEN** every line of a quote is charged at its own price
- **THEN** no effective factor is shown or stored.

#### Scenario: Below the cost of the lines charged at their own price
- **WHEN** the final price is below the cost of the lines charged at their own price
- **THEN** the product warns the florist and permits a valid positive price without a reason.

#### Scenario: Independent references in a new quote
- **WHEN** a florist starts a quote for a bouquet costing $200 entirely subject to the factor, with base × 2.6 and the legacy «80 %» price at × 1.8
- **THEN** the renamed «Al 69 %» reference is $360 and its initial final price is $520.

### Requirement: Recalculate the v1.17 editor option price

The v1.17 editor price reader SHALL keep the pricing intent independent for each option and use the current recipe costs, with exact arithmetic before rounding to cents. It SHALL NOT persist a change.

#### Scenario: Recalculate a budget
- **WHEN** the recipe changes in automatic mode or the user returns to automatic pricing
- **THEN** the first regular price is capped at the budget only if the budget reaches the lowest regular price. Positive fractional costs and reference prices may round to zero. The exact total cost and final charge must remain positive even after a rule is reordered.

#### Scenario: Keep a selected rule
- **WHEN** a regular reference was selected and the rules change
- **THEN** the reader follows its identifier or blocks acceptance if that identifier no longer denotes an unambiguous regular reference.

#### Scenario: Respect a fixed amount
- **WHEN** the user fixes an amount or explicitly applies a discount or promotion
- **THEN** recalculation preserves the chosen cents and accepts an omitted reason even below the regular minimum or the exact cost of lines without a factor.

#### Scenario: Stop on incomplete costs
- **WHEN** costs are pending, stale or invalid
- **THEN** the reader withholds acceptance and recalculates only with valid inputs.

### Requirement: Compose two v1.17 quote options for review

The in-memory v1.17 draft SHALL scope operations to a workshop, session, proposal, active option and revision. It SHALL allow one or two distinct options without a persistent write or an external send.

#### Scenario: Edit the active option
- **WHEN** a recipe, size, price intent or description changes
- **THEN** only the active option changes, preserving its identity and pricing intent across a size change and keeping private attachments separate.

#### Scenario: Compare and restore
- **WHEN** the user adds a second option or removes either of two options
- **THEN** a new option inherits the budget, a removal leaves one option and an immediate undo restores the prior order, active option and values.

#### Scenario: Refuse invalid transitions
- **WHEN** a stale or foreign event arrives or any option has pending costs or a nonpositive final amount
- **THEN** the invalid event cannot change the draft and an incomplete draft cannot produce a review version.

#### Scenario: Review without private fields
- **WHEN** both options have valid prices and a review version is prepared
- **THEN** the version freezes their identifiers and prices without photo keys or contact details and permits selecting a different option than the last one viewed.
