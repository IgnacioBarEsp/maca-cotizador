## MODIFIED Requirements

### Requirement: Ajustes explains itself with real data

The «Ajustes» home SHALL list «Precios y descuentos», «Reglas de tus cotizaciones», «Preferencias», «Tu cuenta y este teléfono» and «Ayuda». Each entry except «Ayuda» SHALL show a real workshop or phone datum. «Ayuda» SHALL show its name. «Precios y descuentos» SHALL show the principal factor and, when a catalog bouquet can be computed, its cost and sale price. Validity days and deposit percent SHALL be shown and edited in «Reglas de tus cotizaciones».

#### Scenario: Reading what prices do
- **WHEN** a catalog bouquet costs $200 under the factor and the base is × 2.5
- **THEN** the entry shows «Te cuesta $200, lo vendes en $500» and «× 2.5» with «tu ganancia».

#### Scenario: Catalog without a priced bouquet
- **WHEN** no bouquet of the catalog has a computable price
- **THEN** the entry shows the base factor without a sample amount.

#### Scenario: Changing the deposit
- **WHEN** the florist changes the deposit percent in «Reglas de tus cotizaciones» and saves
- **THEN** new quotes and the «Reglas de tus cotizaciones» entry use the new percent.

## ADDED Requirements

### Requirement: Precios y descuentos muestra los precios del taller

«Precios y descuentos» SHALL be understandable without helper text. It SHALL show a demonstration bouquet with its actual cost and its photo when one is available. The principal price SHALL be the first row. Each row SHALL show its name, sale price, gain or loss, and its independent multiplier with two decimal places following «costo ×». A stored promotion flag SHALL display an identified bow. The preview SHALL apply the workshop rules for add-ons charged at their own prices.

#### Scenario: Pricing the demonstration bouquet
- **WHEN** the bouquet costs $200 entirely subject to the multiplier and the stored factors are × 2.6, × 1.8 and × 1.75
- **THEN** «Al 100 %», «Al 69 %» and «Al 67 %» show sale prices of $520, $360 and $350 respectively
- **AND** the rows show gains of $320, $160 and $150.

#### Scenario: A bouquet includes an add-on charged at its own price
- **WHEN** a bouquet has $100 under the multiplier and a $50 add-on at its own price, with × 2.6 as the base
- **THEN** the first row shows $310 and a gain of $160.

#### Scenario: No calculable example is available
- **WHEN** the catalog has no bouquet with a computable cost
- **THEN** the rows remain available without sample amounts.

### Requirement: The price editor keeps one principal price and previews edits

Selecting a price SHALL highlight only that row, make its name editable, and expose the ruler. A long press SHALL focus the selected name. The ruler SHALL adjust only the selected row, from 1.00 to 5.00 in steps of 0.05, with a 48 px target, keyboard and adjustable actions, and vibration governed by the phone preference. With reduced motion, the panel SHALL use opacity for its entrance. The «Agregar precio» control SHALL insert and focus a blank name, inheriting the preceding factor. The editor SHALL allow removing and undoing changes to secondary rows, keep the principal row and cap the list at ten.

#### Scenario: Live adjustment
- **WHEN** the florist selects «Al 69 %» with factor 1.80 and moves the ruler one step higher for a $200 bouquet
- **THEN** the row shows «costo × 1.85», $370 and «ganas $170».
- **AND WHEN** the florist selects another row
- **THEN** the same ruler presents that row's factor.

#### Scenario: Adding an incomplete price or reaching the limit
- **WHEN** the florist adds a new row while the list has fewer than ten prices
- **THEN** the name is editable, the factor starts at the preceding value, and the row requires a name to be saved.
- **AND WHEN** the list already contains ten rows
- **THEN** an eleventh row cannot be added.

#### Scenario: Discarding a change
- **WHEN** the florist edits a price and discards the change
- **THEN** the stored prices return and no operation is queued.

#### Scenario: Closing a review without an overwrite
- **WHEN** a newer pair arrives from another phone while the florist is editing
- **THEN** the editor preserves her draft and refuses to overwrite the newer pair until she reviews it.


#### Scenario: An old label is a percentage
- **WHEN** the legacy price «80 %» has multiplier × 1.8, the base is × 2.6 and another row has a free name
- **THEN** the first reference is shown as «Al 69 %» with the same factor and amounts, and the free name is preserved.

### Requirement: The florist can calculate and add a percentage of the complete price

The last row of the price list SHALL open «Calcular porcentaje». The calculator SHALL show the complete price, the candidate factor and the live sale and gain under the workshop valuation. The complete factor SHALL be shown read-only; it SHALL be edited only from the first row of the list, and the calculator SHALL read that same draft. Viewing the calculator SHALL follow the current saved prices until the florist changes a price or adds a new one. The percentage scale SHALL be the only ruler in the calculator. A fixed scale from 50 to 100 SHALL support touch, drag and arrow keys. The whole-number input SHALL disable the add action while invalid and preserve the last confirmed value when dismissed. The add action SHALL only create a new price. The candidate and add action SHALL show the same factor with two to four decimals.

#### Scenario: Calculating 80 percent
- **WHEN** the bouquet costs $200 under the factor, the complete factor is × 2.6 and the calculator shows 80 %
- **THEN** the candidate shows × 2.08, $416 and a gain of $216.

#### Scenario: The candidate is already represented or the list is full
- **WHEN** the calculation is at 100 %, the name already exists or the list contains ten rows
- **THEN** the add action is disabled and shows «Ya es tu precio al 100 %», «Ya tienes «Al N %»» or «Ya tienes 10 precios» respectively.

#### Scenario: The complete factor is read-only
- **WHEN** the florist opens the calculator after changing the first row of the list to × 2.65
- **THEN** the calculator shows «(× 2.65)» as plain text with no control and a single ruler
- **AND** the candidate at 80 % uses × 2.12 from that same draft.

#### Scenario: Invalid direct input
- **WHEN** the florist clears the input or types a non-integer or a number outside 50–100
- **THEN** the field has an accessible invalid state and the add action is disabled
- **AND** leaving the input restores the last confirmed percentage.

#### Scenario: Adding the calculated reference
- **WHEN** the florist adds a candidate with an available name and slot
- **THEN** the editor returns to the list and inserts the new row by factor among the secondary prices
- **AND** only the new row is highlighted for one second. With reduced motion its highlight appears and clears without animation.
