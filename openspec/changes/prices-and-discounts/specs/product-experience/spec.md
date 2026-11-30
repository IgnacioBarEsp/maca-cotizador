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

### Requirement: Precios y descuentos explains the workshop's calculation

«Precios y descuentos» SHALL show a computable catalog bouquet, its photo when available, its cost and full price, and the inline editable base factor. The main screen SHALL be understandable without helper text. The formula and editable values SHALL express the calculation. Each secondary row SHALL show its name, the effective factor, the computed amount and the gain or loss. The preview SHALL account for additions charged at their own price and indicate approximation when visible display rounding prevents exact equality.

The row «Forma de calcular» SHALL open a screen offering «Como en tu Excel» by default and «Porcentajes corregidos». Each option SHALL show the effect on «Al 80 %» when present or the first available secondary price. With «Porcentajes corregidos» active, the mode screen SHALL show the calculated historical differences for 80/75 and the main screen SHALL show the previous amounts struck through where they differ. Saving SHALL apply the mode and edits in one operation for the workshop.

#### Scenario: Two results for Al 80 %
- **WHEN** the base is × 2.6, a bouquet costs $200 entirely subject to the factor, and «Al 80 %» stores 80 % and × 1.8
- **THEN** «Como en tu Excel» initially shows × 1.8, $360 and «ganas $160»
- **AND WHEN** the florist selects «Porcentajes corregidos»
- **THEN** the preview shows the read-only × 2.08, $416, «ganas $216» and the struck-through previous price of $360
- **AND** switching back restores the independent price.

#### Scenario: A bouquet includes an add-on charged at its own price
- **WHEN** a bouquet has $100 under the factor and a $50 add-on at its own price, with × 2.6 as the base
- **THEN** the price accounts for $100 multiplied by 2.6 and the separate $50, yielding $310
- **AND** the cost is $150 and the resulting gain is $160.

#### Scenario: No sample is eligible
- **WHEN** the catalog has no bouquet with a computable cost
- **THEN** the base appears without sample amounts and the mode remains available to a linked editor.

#### Scenario: Saving the mode offline and switching phones
- **WHEN** the florist saves a different mode while offline on a linked phone
- **THEN** that phone uses the mode locally and shows the pending state
- **AND WHEN** both phones sync
- **THEN** the mode and references agree.

### Requirement: The price editor previews changes and keeps a complete price

The price editor SHALL add a blank row inline with the «+» control and allow editing the name and decimal factor on the same screen. A secondary price with a valid percentage name SHALL show a read-only derived factor in corrected mode. The principal price SHALL appear and be editable in the formula. A stored promotion flag SHALL display an identified bow on the corresponding row. The editor SHALL preview price and gain or loss while values change, preserve the single principal price and limit the list to ten prices. A secondary row SHALL be removable with an undo option after a swipe or a long press. An untouched blank row SHALL be dropped when the user leaves it. The add control SHALL expose the accessible name «Agregar precio». Each editor SHALL offer a 48 px touch target and an underline with at least 3:1 contrast against the background. The editor SHALL follow keyboard, reduced-motion and accessible naming requirements.

#### Scenario: An incomplete price
- **WHEN** the florist adds a row but provides no valid name or positive factor
- **THEN** the row shows the editable name and factor and cannot be saved.

#### Scenario: Editing the factor
- **WHEN** the florist enters × 0.875 for a new independent price on a $200 bouquet
- **THEN** its preview immediately shows a $175 sale and $25 loss
- **AND** the edit is available for saving when the price has a name.

#### Scenario: Adding an eleventh price
- **WHEN** the list already contains ten prices including the principal price
- **THEN** the editor prevents adding an eleventh price.

#### Scenario: Editing without a linked account
- **WHEN** a florist opens prices without a linked account
- **THEN** the screen makes the seed prices and mode available for reading.

#### Scenario: Discarding a change
- **WHEN** the florist changes the mode or a price and discards the edits
- **THEN** the saved prices and mode return and no operation is queued.
