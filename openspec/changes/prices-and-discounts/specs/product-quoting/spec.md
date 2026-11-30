## MODIFIED Requirements

### Requirement: Reference prices and the final price

The quote SHALL show the cost and one reference price for each configured price, using the effective multipliers in the active workshop mode when the quote takes its price snapshot. The final price SHALL be prefilled with the complete price at 100 %, and the florist SHALL be able to edit it. The product SHALL show the effective factor in the florist's words, as «tu costo ×» with two decimals, with its position between the reference prices, and SHALL store it with four decimals. A reason SHALL be optional, chosen from «Cliente recurrente», «Ramo sencillo», «Flor de temporada barata» or «Otro» with text. The reason SHALL be required when the final price is below the lowest reference price, or below the cost of the lines charged at their own price. When no line carries the factor, the effective factor SHALL be neither shown nor stored.

#### Scenario: References and the effective factor
- **WHEN** a quote costs 100.00, every line carries the factor, and the prices in «Porcentajes de antes» are ×2.6, ×1.8 and ×1.75
- **THEN** the reference prices are 260.00, 180.00 and 175.00
- **AND WHEN** the florist writes a final price of 210.00
- **THEN** the quote shows «tu costo ×2.10», between «al 80 %» and «al 100 %», stores `2.1000`, and the reason stays optional.

#### Scenario: A discount needs a reason
- **WHEN** the final price of that quote is 170.00, below the lowest reference price of 175.00
- **THEN** the product asks for a reason before the quote can be sent.

#### Scenario: Only lines charged at their own price
- **WHEN** every line of a quote is charged at its own price
- **THEN** no effective factor is shown or stored.

#### Scenario: Below the cost of the lines charged at their own price
- **WHEN** the final price is below the cost of the lines charged at their own price
- **THEN** the product warns the florist and requires a reason.

#### Scenario: The configured mode determines the new quote
- **WHEN** a florist starts a quote for a bouquet costing $200 entirely subject to the factor, with base × 2.6 and «Al 80 %» stored as 80 % and × 1.8
- **THEN** its 80 % reference is $416 in «Porcentajes actualizados» or $360 in «Porcentajes de antes», and its initial final price is $520 in either mode.

### Requirement: Draft snapshot, price notice and freeze

A draft SHALL keep the prices and calculation mode it was built with. When the price, the season price or the availability of a flower or supply in a draft changes in the catalog, or the configured reference prices or mode differ from the draft, the draft SHALL show a notice. Updating a draft via «Usar los precios de hoy» SHALL recompute materials, cost, reference prices and the effective factor using the active mode and the draft's season choice and SHALL record the active mode. The florist's manually entered final price and reason SHALL stay as written. A final price following the automatic suggestion SHALL follow the updated full price. Sending SHALL freeze the quote: after it, its lines and prices SHALL never change, neither on the phone nor on the server.

#### Scenario: The catalog changes while a quote is a draft
- **WHEN** the price of a flower used in a draft changes in the catalog
- **THEN** opening the draft shows how many of its lines changed price
- **AND WHEN** the florist taps «Usar los precios de hoy»
- **THEN** the cost, the reference prices and «tu costo ×» are recomputed
- **AND** the final price stays as she wrote it.

#### Scenario: A sent quote
- **WHEN** the catalog or the workshop calculation mode changes after a quote was sent
- **THEN** the quote shows no notice and keeps its prices.

#### Scenario: Editing a sent quote on the server
- **WHEN** an operation changes the lines, the prices or the snapshotted mode of a sent quote
- **THEN** the server rejects it as invalid and keeps the record unchanged.

#### Scenario: The mode changes while a quote is a draft
- **WHEN** the workshop changes mode after creating a draft, even if the resulting reference amounts agree
- **THEN** the draft shows the price notice and keeps its snapshot across reopening and ordinary edits
- **AND WHEN** the florist taps «Usar los precios de hoy»
- **THEN** the draft records the active mode, captures its references and clears the price notice for that change
- **AND** an automatic final price follows the updated suggestion while a manual final price and its reason are preserved.

## ADDED Requirements

### Requirement: Direct Excel comparison for the thesis

The change evidence SHALL compare the same fictitious bouquet in the app in «Porcentajes de antes (como en tu Excel)» and a recalculated private copy of the original workbook. The evidence SHALL include a case with the historical factors, a case with levels 100/90/60 expressed as the same factors on both sides, and a variant with an alternative full-price factor and its equivalent cost-plus-markup formula in a test cell in the copy. It SHALL publish the fictitious inputs, app and workbook identification, costs, references and per-result differences. The thesis SHALL include the resulting comparison.

#### Scenario: The private copy is recalculated
- **WHEN** the same fictitious recipe and factors are loaded, recalculated and quoted in both systems
- **THEN** a case passes only when the cost and every reference match to the cent
- **AND** a discrepancy is recorded with its diagnosis.

#### Scenario: A direct comparison is missing
- **WHEN** the workbook copy is unavailable or its formulas have not been recalculated
- **THEN** the direct comparison remains pending, including when a synthetic replica passes.
