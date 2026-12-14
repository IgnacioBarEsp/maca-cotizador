## MODIFIED Requirements

### Requirement: Quote from the bouquet sheet beside its price

The bouquet sheet SHALL offer «Cotizar a partir de este ramo» as the outline button fixed at its foot whenever the bouquet is offered, and SHALL show the bouquet's cost as «te cuesta» to the right of its price. When the sheet has unsaved changes, the foot SHALL show «Guardar ramo» as text and «Guardar y cotizar» as the outline; «Guardar y cotizar» SHALL save the bouquet with the same validation as «Guardar ramo» and SHALL open the quote of what was saved.

#### Scenario: Quoting a bouquet without changes
- **WHEN** the florist opens a bouquet from the catalog and taps «Cotizar a partir de este ramo»
- **THEN** the quote editor opens with that bouquet, and the sheet showed no «Guardar ramo».

#### Scenario: Quoting after changing the recipe
- **WHEN** the florist adds a stem in the sheet and taps «Guardar y cotizar»
- **THEN** the bouquet is saved with the new recipe and the quote editor opens with the saved quantities.

#### Scenario: Adding a named size
- **WHEN** the florist taps «Agregar otro tamaño» and chooses «Chico»
- **THEN** a size named «Chico» with multiplier 0.75 appears with its price, and its multiplier stays editable.
