## MODIFIED Requirements

### Requirement: Quote from a catalog bouquet

The product SHALL let the florist start a quote from a catalog bouquet, from «Cotizar → Desde un ramo» or from «Cotizar este ramo» on the bouquet screen. The quote SHALL show the bouquet's price at 100 % and the other reference prices without capturing the recipe again. Inside the quote, the florist SHALL be able to change quantities with − and +, choose a size, replace a line with one of its alternatives or with another flower or supply, remove a line and add one. These changes SHALL never change the bouquet, unless she saves the result as a new bouquet. A quote SHALL be saved as a draft only after the florist changes it or prepares it to send.

#### Scenario: Price in two taps
- **WHEN** the florist taps «Desde un ramo» and then a bouquet
- **THEN** the quote shows the bouquet's photo, its recipe with − and +, its price at 100 % and its gain. The season price row opens the reference prices and cost. The final price and gain are visible in the editor, and the season price row opens the reference prices and cost.

#### Scenario: Adjusting the quote keeps the bouquet
- **WHEN** the florist removes two stems of a flower in the quote
- **THEN** the quote's prices change
- **AND** the bouquet in the catalog keeps its recipe and its price.

#### Scenario: Saving the adjustment as a new bouquet
- **WHEN** the florist taps «Guardar como ramo nuevo» in the draft preview and gives it a name
- **THEN** the catalog gets a new bouquet with the adjusted recipe
- **AND** the original bouquet does not change.

#### Scenario: A size
- **WHEN** the florist picks a size whose multiplier is 2
- **THEN** every quantity of the quote doubles.

#### Scenario: Only looking
- **WHEN** the florist opens a bouquet's quote and leaves without changing anything
- **THEN** no draft is saved.

### Requirement: Reference prices and the final price

The quote SHALL show, in the season price disclosure, the cost and one reference price for each configured price, using the workshop's independent multipliers when the quote takes its price snapshot. The final price SHALL be prefilled with the complete price at 100 %, and the florist SHALL be able to edit it. The disclosure SHALL show the effective factor in the florist's words, as «tu costo ×» with two decimals, with its position between the reference prices, and SHALL store it with four decimals. A reason SHALL be optional, chosen from «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» or «Otro» with text. The reason SHALL be required when the final price is below the lowest reference price, or below the cost of the lines charged at their own price. When no line carries the factor, the effective factor SHALL be neither shown nor stored.

#### Scenario: References and the effective factor
- **WHEN** a quote costs 100.00, every line carries the factor, and the prices in «Como en tu Excel» are ×2.6, ×1.8 and ×1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND WHEN** the florist writes a final price of 210.00
- **THEN** the quote shows «tu costo ×2.10», between «al 69 %» and «al 100 %», stores `2.1000`, and the reason stays optional.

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

## ADDED Requirements

### Requirement: Quote edits stay in place

The catalog quote editor SHALL keep material search, client search and creation, size, reason, season prices and the customer card name inside the editor. It SHALL preserve cent-exact quote prices, reference amounts, cost and discount validation.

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
