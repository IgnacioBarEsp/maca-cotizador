## MODIFIED Requirements

### Requirement: Quote snapshot and freeze

A quote SHALL keep the prices of its lines at the moment they were added, including whether a season price was used. While the quote is a draft, the product SHALL warn when the catalog price of any of its materials or the effective prices or mode of the workshop differ from its snapshot. It SHALL let the user update while preserving the final price she wrote. Once the quote is sent, its lines and prices SHALL NOT change. The mode in a new snapshot SHALL be recorded on its principal reference and SHALL freeze with the reference list. A pre-change snapshot with no mode SHALL be interpreted as using independent factors.

#### Scenario: The catalog changes while a quote is a draft

- **WHEN** the price of a material used in a draft quote changes in the catalog
- **THEN** the quote shows a stale-price warning
- **AND** updating it recalculates the cost and the effective factor but keeps the final price the user wrote.

#### Scenario: A sent quote

- **WHEN** a sent quote is opened after a catalog change
- **THEN** its lines, cost and final price are the ones it was sent with.

#### Scenario: A snapshot predates the two modes

- **WHEN** a quote snapshot predates the mode field
- **THEN** it reads with independent factors and preserves all saved numbers
- **AND** the server validates those numbers using its snapshot references.

## ADDED Requirements

### Requirement: Workshop pricing stores both calculation inputs

`setting/global` SHALL own the workshop mode and store every price's percentage, independent multiplier, principal flag, identifier, name and promotion flag after the first pricing write. The list SHALL contain one to ten unique prices and exactly one principal price. The app SHALL use the independent multiplier of each price and write independent on an explicit pricing save. Existing percentages SHALL remain unchanged on edits. The v3 dictionary SHALL continue to accept and validate both representations. A pricing save SHALL be rejected if either mode would have an out-of-range or zero effective multiplier.

Legacy settings SHALL load in independent mode («Como en tu Excel»). Initialization SHALL use the independent multiplier divided by the base and expressed as a percentage, rounded half up to 16 decimal places. A percentage-only label on a secondary row SHALL express that ratio rounded to a whole percent unless the new name would duplicate another row. Free names, IDs, order, and multipliers SHALL be preserved. The promotion flag SHALL default to false. Loading a legacy record SHALL be idempotent, with no write on read.

#### Scenario: Starting from the historical seed
- **WHEN** the legacy configuration has the labels «100 %», «80 %», «75 %» and the factors × 2.6, × 1.8, × 1.75
- **THEN** the secondary names become «Al 69 %» and «Al 67 %» and the original independent multipliers remain in use.

#### Scenario: Starting from a named reference
- **WHEN** a legacy price named «Clienta frecuente» has factor 1.8 and base 2.6
- **THEN** the initial percentage is 69.2307692307692308 and the independent factor stays 1.8.

#### Scenario: Reading an existing v3 price pair
- **WHEN** a valid record stores percentage as its mode
- **THEN** the app uses independent factors and reading the record leaves storage untouched
- **AND** an explicit price edit retains the existing percentages and stores independent.

#### Scenario: An existing v3 pair still has seed names
- **WHEN** a v3 row retains its original seed identifier, label and nominal percentage
- **THEN** the displayed label reflects the rounded ratio of its independent factor to the complete factor, subject to the same collision rule
- **AND** the app preserves stored percentages, identifiers, promotion flags, factors, custom names and frozen quote snapshots.

#### Scenario: A derived value cannot be stored
- **WHEN** a proposed save would cause a derived factor to round to zero or overflow the multiplier range
- **THEN** the app identifies the invalid row and the Worker rejects that configuration if it receives it
- **AND** the existing configuration stays usable.

### Requirement: Versioned and atomic pricing synchronization

The Worker SHALL require sync protocol v3 for push and pull at pricing cutover and SHALL return `protocol_unsupported` with HTTP 426 and minimum version 3 to older clients before a sync write or record response. The older app SHALL reach `update_required` and retain pending work. The new app SHALL accept legacy records and keep pending work if its Worker rejects v3. Pricing writes SHALL atomically update the two pricing fields under the accepted revision or same-device operation chain. Retries SHALL be idempotent and conflicts SHALL retain a recoverable proposed edit. After a restore, the device SHALL compare pending pricing operation IDs with its receipts in the restored epoch. A failed operation SHALL retain its original reason, identifier and patch. Rule-only writes SHALL preserve the mode and list. The dictionary, protocol contract and convergence simulator SHALL cover the forward transition and a data-preserving recovery.

#### Scenario: An old app has a saved price edit
- **WHEN** an old app pushes a four-field factor list at the cutover
- **THEN** the Worker rejects the sync request before writing
- **AND** the old app retains the pending entry with an update-needed state
- **AND WHEN** the app is upgraded, an applied entry is reconciled by operation ID and an unapplied price edit stays available for review.

#### Scenario: An old app tries to save after a new app
- **WHEN** a new app syncs a mode and a list with percentages and a promotional price, and the old app attempts push and pull
- **THEN** both sync requests receive the required-update response
- **AND** upgrading and pulling yields the same mode, percentages, independent multipliers and promotion flags.

#### Scenario: Two phones edit at the same revision
- **WHEN** two v3 phones start from the same pricing revision and one saves an independent factor while the other saves a mode change
- **THEN** the accepted operation preserves the whole pair and the other is recoverable as a conflict
- **AND** replaying the accepted operation after a lost response makes no second write.

#### Scenario: A malformed pricing patch comes in a v3 envelope
- **WHEN** a sync client submits a pricing write missing the mode or the new list fields
- **THEN** the Worker rejects the operation and returns the canonical record without altering prices.
