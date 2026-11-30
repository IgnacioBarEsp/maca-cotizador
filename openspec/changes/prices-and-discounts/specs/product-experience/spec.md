## MODIFIED Requirements

### Requirement: Ajustes explains itself with real data

The «Ajustes» home SHALL list «Precios y descuentos», «Reglas de tus cotizaciones», «Preferencias», «Tu cuenta y este teléfono» and «Ayuda». Each entry except «Ayuda» SHALL show a real datum of the shop or the phone that explains what it controls. «Ayuda» SHALL show only its name, as in the approved prototype:
- «Precios y descuentos» SHALL show the base «tu costo ×», the workshop's active calculation mode and, for a sample bouquet of the catalog, its cost and its full price.
- «Reglas de tus cotizaciones» SHALL show the validity days and the deposit percent.

Validity days and deposit percent SHALL be edited in «Reglas de tus cotizaciones».

#### Scenario: Reading what prices do
- **WHEN** the catalog has a bouquet whose price can be computed, the base price is «tu costo × 2.5», and «Porcentajes actualizados» is active
- **THEN** the «Precios y descuentos» entry shows «× 2.5 · porcentajes actualizados» and that bouquet's cost followed by its full price, such as «$200 de costo → $500».

#### Scenario: Catalog without a priced bouquet
- **WHEN** no bouquet of the catalog has a computable price
- **THEN** the «Precios y descuentos» entry shows the base «tu costo ×» and the active mode without a sample amount.

#### Scenario: Changing the deposit
- **WHEN** the florist changes the deposit percent in «Reglas de tus cotizaciones» and saves
- **THEN** new quotes use the new percent, exactly as when it was edited in the prices screen
- **AND** the «Reglas de tus cotizaciones» entry shows the new percent.

## ADDED Requirements

### Requirement: Precios y descuentos explains the workshop's calculation

«Precios y descuentos» SHALL show the full-price formula of a computable catalog bouquet with an editable «tu costo ×» and the reasoning shown in screens 2 and 3 of the approved prototype v4. Each price SHALL show its free name, the value used in the active mode, the computed amount and the difference from the displayed cost. A price below the cost SHALL show «Queda debajo de tu costo» with text and warning color. The formula SHALL account for any lines charged at their own price and indicate approximation when display rounding prevents exact equality with the visible figures.

The screen SHALL show «Forma de calcular» at its foot. It SHALL offer «Porcentajes actualizados» (default) and «Porcentajes de antes (como en tu Excel)». Each option SHALL show, with the catalog bouquet of the header, what the first non-base price costs under it (for example «Al 80 % · $416» and «Al 80 % · $360»), so the florist sees the effect before choosing, as the contract rule «Se entiende al verlo» requires. Selecting either SHALL update the preview. Saving SHALL apply the mode and price edits together for the workshop, including on the second phone after sync. The release note and the screen SHALL explain the effect on the historical 80/75 references and how to recover the earlier calculation.

#### Scenario: Two results for Al 80 %
- **WHEN** the base is × 2.6, a bouquet costs $200 entirely subject to the factor, and «Al 80 %» stores 80 % and × 1.8
- **THEN** «Porcentajes actualizados» shows $416 and «ganas $216»
- **AND WHEN** the florist selects «Porcentajes de antes (como en tu Excel)»
- **THEN** the preview shows $360 and «ganas $160»
- **AND** switching back restores $416 using the same saved 80 % while keeping × 1.8 available.

#### Scenario: A bouquet includes an add-on charged at its own price
- **WHEN** a bouquet has $100 under the factor and a $50 add-on at its own price, with × 2.6 as the base
- **THEN** the formula accounts for the $100 multiplied by 2.6 and the separate $50, yielding $310
- **AND** the cost is $150 and the gain is $160.

#### Scenario: No sample is eligible
- **WHEN** the catalog has no bouquet with a computable cost
- **THEN** the screen explains «Tu costo ×» with the base, omits sample amounts and keeps the choice of mode available to a linked editor.

#### Scenario: Saving the mode offline and switching phones
- **WHEN** the florist saves a different mode while offline on a linked phone
- **THEN** that phone uses the saved mode locally and shows it is pending
- **AND WHEN** both phones sync
- **THEN** their mode and references agree and Ajustes shows the same active mode on both.

### Requirement: The price editor previews changes and keeps a complete price

The price editor SHALL allow adding, renaming, editing and removing references up to ten, with one principal price at all times in the saved list. «Agregar precio» SHALL open an accessible bottom sheet with a free name, the tappable text suggestions «Temporada alta», «San Valentín», «Día de las Madres», «Clienta frecuente» and «Eventos», and a live price and gain when a sample is available. The percentage controls SHALL change the value by five points and allow decimal entry. They SHALL provide one haptic at most when a step reaches or crosses 100, 90, 80, 75 or 50, subject to the phone and Preferencias. An editor in the earlier mode SHALL accept an independent factor. A price marked «Es promoción de fecha especial» SHALL display an identified bow on its row. These controls SHALL follow the visual and accessibility contract for reorganized screens, including reduced motion and keyboard input.

#### Scenario: A suggested name and a price below cost
- **WHEN** a florist adds a price, taps «San Valentín» and steps from 40 % to 35 % on a $200 bouquet with a × 2.5 base
- **THEN** the name and preview update to «San Valentín» and $175
- **AND** the preview shows a loss of $25 and «Queda debajo de tu costo».

#### Scenario: Vibration is off
- **WHEN** the florist turns vibration off and steps from 85 % to 80 %
- **THEN** the percentage, price and gain update and the app emits no haptic.

#### Scenario: Adding an eleventh price or removing the only base
- **WHEN** there are ten saved prices, or a proposed edit would leave the list without its one principal price
- **THEN** an eleventh price cannot be added, and a list without a principal price cannot be saved.

#### Scenario: Editing without a linked account
- **WHEN** a florist opens prices on a device without a linked account
- **THEN** the florist can consult the seed prices and the mode, and the screen explains how to enable editing by linking an account.

#### Scenario: Discarding a change
- **WHEN** the florist changes the mode or a price and discards the edits
- **THEN** the saved prices and mode return and no operation is queued.
