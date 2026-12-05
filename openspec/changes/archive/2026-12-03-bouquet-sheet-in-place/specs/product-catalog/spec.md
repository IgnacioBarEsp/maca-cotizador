## MODIFIED Requirements

### Requirement: Recipes with alternatives and variants

A model SHALL keep a recipe of 1 to 60 lines, each with its material, measure, quantity, alternatives and note, and optional variants that multiply every quantity. Changing a material price SHALL change the cost of every model that uses it without editing the models. On the bouquet sheet, editing the bouquet name, photo, recipe lines (adding, replacing, adjusting quantity, switching unit between piece and package, editing optional notes or alternatives) and size multipliers SHALL happen in place without opening a separate picker screen, chips or eyebrows; when the recipe has more than three lines, the sheet SHALL show three lines and a control to expand the rest. Each size row SHALL edit the multiplier in place and display the calculated price in editorial ink to exact cent parity with `modelCost`.

#### Scenario: A jumbo variant
- **WHEN** a model has a variant with multiplier 2
- **THEN** the variant doubles every quantity of the recipe.

#### Scenario: A material price changes
- **WHEN** a user changes the package price of a material used by two models
- **THEN** the cost of both models reflects the new price.

#### Scenario: In-place recipe search and editing
- **WHEN** the florist taps «Agregar flor o insumo» or taps a line's underlined name on the bouquet sheet
- **THEN** an inline search filters active materials on the same screen with un-underlined result rows without navigating to a separate screen
- **AND** selecting a result adds or replaces the line immediately in place.

#### Scenario: Editable size multipliers with calculated price
- **WHEN** the florist changes a size multiplier (e.g. from `1.5` to `2`) or taps «+ Agregar tamaño»
- **THEN** the calculated price updates live to match `modelCost` to the cent without becoming a manual price field
- **AND** saving persists the exact recipe and variants.
