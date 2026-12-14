## ADDED Requirements

### Requirement: Name the recipe's own size

A bouquet SHALL keep an optional name for the size of its own recipe, one of «Chico», «Mediano» or «Grande», stored as the model field `sizeName`. The bouquet sheet SHALL offer these three words under «Tamaño de la receta», SHALL mark the chosen one in gold with its check, and SHALL clear it when the chosen word is tapped again. A word already used by another size of the same bouquet SHALL be disabled. When the bouquet has other sizes, the recipe's row SHALL show its name, or «Normal» without one. A bouquet without `sizeName` SHALL keep working unchanged, and an edit of another field SHALL NOT write `sizeName`. The device and the Worker SHALL reject an empty or over-long `sizeName`.

#### Scenario: Naming the recipe's size
- **WHEN** the florist taps «Mediano» under «Tamaño de la receta» and saves the bouquet
- **THEN** reopening the bouquet shows «Mediano» chosen and the recipe's row says «Mediano» instead of «Normal».

#### Scenario: An older bouquet without a name
- **WHEN** the florist edits the recipe of a bouquet saved before this change
- **THEN** the saved change carries only the recipe, and the recipe's row still says «Normal».

#### Scenario: An invalid name from a device
- **WHEN** a device sends a bouquet whose `sizeName` is blank
- **THEN** the Worker rejects it with `bad_fields:sizeName`.
