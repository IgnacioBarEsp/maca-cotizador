## MODIFIED Requirements

### Requirement: Screens follow the client card

The card the client receives in «Lista para enviar» SHALL be the style norm of every screen (docs/residencia/ux/07-contrato-visual.md):
- a recipe SHALL be a list of compact rows with the flower and its price on the left and the − and + on the right, shared by the quote and «Ramo»;
- a leading price SHALL use a serif amount. The quote editor SHALL place the final price and gain directly on the screen background, using a simple underline for the writable price;
- bouquets with photos SHALL sit in even, measured columns;
- an automated contract test SHALL fail when a screen rebuilds these from generic pieces.

#### Scenario: Opening a bouquet to quote it
- **WHEN** the florist opens a bouquet from «Desde un ramo» on the S21
- **THEN** the final price and gain show on the background
- **AND** each flower of the recipe takes one row with its − and +.

#### Scenario: A screen drifts back to generic pieces
- **WHEN** a change stacks the − and + under a flower's name, puts a filled or bordered panel around the editor price or lays bouquets in a fixed-width wrap
- **THEN** `designContract.test.ts` fails before the change can close.

## ADDED Requirements

### Requirement: The quote editor follows alternative B

The catalog quote editor SHALL follow the approved alternative B and the design protocol with a task title, plain rows, quiet text action and pencil beside editable names. It SHALL keep the starting 360 × 800 view to at most 12 elements under the protocol and SHALL use no helper lines, chips, segments, eyebrows or price panel.

#### Scenario: A long recipe

- **WHEN** the recipe has more than four lines
- **THEN** the editor shows the first three and a row labeled with the total that expands the recipe in place
- **AND** the add row remains available.

#### Scenario: Selecting size or reason

- **WHEN** the florist opens size or reason
- **THEN** the editor uses plain option rows and an ink check on the selected option.
