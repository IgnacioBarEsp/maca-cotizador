## MODIFIED Requirements

### Requirement: Quote from a catalog bouquet

The product SHALL let the florist start a quote from a catalog bouquet, from «Cotizar → Desde un ramo» or from «Cotizar este ramo» on the bouquet screen. The quote SHALL show the bouquet's photo, recipe, its price at 100 % and the other reference prices without capturing the recipe again. Inside the quote, the florist SHALL be able to change quantities with − and +, choose a size, replace a line with one of its alternatives or with another flower or supply, remove a line and add one. Choosing a size inside the quote editor SHALL compute scaled representable material quantities up to seven decimal places (`decimalPattern(7)`) using exact rational arithmetic and SHALL preserve exact unrounded rational quantities across consecutive size changes unless material lines are manually edited, so that starting from the same recipe and catalog prices produces the same quantities and the exact same price to the cent whether the size price is read from the size list of the bouquet sheet or the size is chosen inside the quoter. Any representable positive scaled quantity within the quote precision range SHALL remain selectable across both paths, while quantities that would underflow to zero or exceed nine integer digits SHALL be rejected explicitly. Changing size SHALL preserve florist-edited material lines, added materials, free adjustment lines, and any manually entered final price and reason without mutating catalog bouquets or sent quotes.

Edits to a quote SHALL leave the source bouquet intact. Saving as a new bouquet SHALL keep the original bouquet and its recipe. A quote SHALL be saved as a draft only after the florist changes it or prepares it to send.

#### Scenario: Price in two taps
- **WHEN** the florist taps «Desde un ramo» and then a bouquet
- **THEN** the quote shows the bouquet's photo, its recipe with − and +, its price at 100 % and its gain. The reference prices and the cost are visible under the final price without opening anything. The final price and gain are visible in the editor.

#### Scenario: Adjusting the quote keeps the bouquet
- **WHEN** the florist removes two stems of a flower in the quote
- **THEN** the quote's prices change
- **AND** the bouquet in the catalog keeps its recipe and its price.

#### Scenario: Saving the adjustment as a new bouquet
- **WHEN** the florist taps «Guardar como ramo nuevo» in the draft preview and gives it a name
- **THEN** the catalog gets a new bouquet with the adjusted recipe
- **AND** the original bouquet does not change.

#### Scenario: A size
- **WHEN** the florist picks a size whose multiplier is 2 starting from the base size
- **THEN** every material quantity of the quote doubles.

#### Scenario: Only looking
- **WHEN** the florist opens a bouquet's quote and leaves without changing anything
- **THEN** no draft is saved.

#### Scenario: Parity between opening a size from the catalog and resizing inside the quoter
- **WHEN** a bouquet has a line with `0.5` packages and a size with multiplier `1.3333`
- **THEN** opening that size directly and switching to that size from the base size inside the quoter both yield quantity `0.66665` and the exact same cost and reference prices to the cent.

#### Scenario: Size prices on the bouquet sheet match the quoter
- **WHEN** the bouquet sheet lists each size with its price and the florist taps «Cotizar este ramo»
- **THEN** the quote opens with the base recipe and the base price shown next to the bouquet name
- **AND WHEN** she chooses one of the listed sizes inside the quote
- **THEN** the quote shows that size's quantities and the exact price to the cent that the sheet listed for it.

#### Scenario: Small positive scaled quantities remain reachable in both paths
- **WHEN** a bouquet has quantity `0.001` and a size with multiplier `0.2`
- **THEN** choosing that size inside the quoter succeeds with quantity `0.0002`, matching opening that size from the catalog.

#### Scenario: Consecutive size switches and manual adjustments keep fidelity
- **WHEN** the florist switches through multiple sizes without intermediate line edits, adds a line or adjustment, or enters a manual final price before switching sizes again
- **THEN** consecutive switches incur no intermediate rounding drift, manual additions, line edits, adjustments, and the manual final price remain intact, and quantities exceeding representable bounds are refused cleanly.

### Requirement: Reference prices and the final price

The quote SHALL show, directly under the final price and without a disclosure, the cost and one reference price for each configured price, using the workshop's independent multipliers when the quote takes its price snapshot. The reference prices SHALL be a single-choice group without dividers between them, and the reference the final price stands on SHALL carry the only ink check; choosing another reference SHALL take one tap and SHALL set the final price to it. A chosen reference, including the one already checked, SHALL keep the final price linked to its rule, so that later quantity, line, size or season changes recalculate the final price with that same reference; only a final price the florist writes SHALL stay fixed and offer the new reference price. The final price SHALL be prefilled with the complete price at 100 %, and the florist SHALL be able to edit it. When the final price matches no reference, no reference SHALL be checked and the editor SHALL show the effective factor in the florist's words, as «tu costo ×» with two decimals, with its position between the reference prices, and SHALL store it with four decimals. The editor SHALL NOT repeat the list price beside the final price, because the reference prices are in sight. A reason SHALL be optional, chosen from «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» or «Otro» with text. The reason SHALL be required when the final price is below the lowest reference price, or below the cost of the lines charged at their own price. When no line carries the factor, the effective factor SHALL be neither shown nor stored.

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

#### Scenario: A discount needs a reason
- **WHEN** the final price of that quote is 170.00, below the lowest reference price of 175.00
- **THEN** the product asks for a reason before the quote can be sent.

#### Scenario: Only lines charged at their own price
- **WHEN** every line of a quote is charged at its own price
- **THEN** no effective factor is shown or stored.

#### Scenario: Below the cost of the lines charged at their own price
- **WHEN** the final price is below the cost of the lines charged at their own price
- **THEN** the product warns the florist and requires a reason.

#### Scenario: Independent references in a new quote
- **WHEN** a florist starts a quote for a bouquet costing $200 entirely subject to the factor, with base × 2.6 and the legacy «80 %» price at × 1.8
- **THEN** the renamed «Al 69 %» reference is $360 and its initial final price is $520.

### Requirement: Quote edits stay in place

The catalog quote editor SHALL keep material search, client search and creation, size, reason, season prices and the customer card name inside the editor. Season prices SHALL be a switch that applies or removes them in one tap. Each material line SHALL offer «Quitar» on the line itself while the recipe has more than one line, and replacing a line SHALL stay behind its editable name. After a removal, «Quitaste … Deshacer» SHALL take the place of the removed line for the undo window and SHALL receive focus. It SHALL preserve cent-exact quote prices, reference amounts, cost and discount validation.

#### Scenario: Adding or replacing a recipe line

- **WHEN** the florist taps the add row or an editable material name
- **THEN** the same editor shows a searchable list of flowers and supplies at that row
- **AND** selecting a result applies the change and recalculates the price and gain without opening another screen.

#### Scenario: Choosing a client before preview

- **WHEN** the florist taps «Ver tarjeta» without an assigned client
- **THEN** the «Para» row opens the search and the inline client creation from 134-A
- **AND** picking or creating a client continues to the preview.

#### Scenario: Returning from a counter sale

- **WHEN** the florist opens «Venta en tienda» from «Para» after editing a quote and returns without saving a sale
- **THEN** the editor resumes the edited draft under the same identifier.

#### Scenario: An invalid quantity in a collapsed recipe

- **WHEN** the florist opens the card or goes back with an invalid quantity
- **THEN** the editor expands the recipe and focuses the first invalid quantity
- **AND** saving the draft requires correcting the quantity first.

#### Scenario: Back with changes

- **WHEN** the florist returns after editing
- **THEN** the editor offers inline confirmation to discard, keep the draft or continue editing
- **AND** when she returns after only looking, it makes no write.

#### Scenario: Copying an adjusted bouquet from the preview

- **WHEN** the florist gives the adjusted bouquet a new name from «Guardar como ramo nuevo» beside the draft preview sharing actions
- **THEN** the catalog gets a new bouquet with the adjusted recipe and the original stays intact.

#### Scenario: Removing a line with undo in its place

- **WHEN** the florist taps «Quitar» on a line of a recipe with more than one line
- **THEN** the line leaves the quote, the price and gain are recalculated, and «Quitaste … Deshacer» appears where the line was, with focus on «Deshacer»
- **AND WHEN** she taps «Deshacer» within the undo window
- **THEN** the line returns to the same position with its quantity and the previous price.

#### Scenario: Several pending undos
- **WHEN** the florist removes two lines in a row and taps both «Deshacer» in any order
- **THEN** each line returns to its original position
- **AND WHEN** an undo window ends while «Deshacer» has the focus
- **THEN** the focus moves to the line now in its place, or to «Ver las … flores e insumos» when the folded recipe hides it.

#### Scenario: Season prices in one tap

- **WHEN** the florist turns on the «Precios de temporada» switch
- **THEN** the lines with a season price use it, and the cost and reference prices are recomputed without opening a panel.
