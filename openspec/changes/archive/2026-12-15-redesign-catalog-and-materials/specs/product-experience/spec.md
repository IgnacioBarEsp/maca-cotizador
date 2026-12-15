## ADDED Requirements

### Requirement: Catalog and materials on the base system
The catalog SHALL show bouquets and materials with components and tokens of the base system only, following the P-54 prototypes accepted by the design lead: bouquets in a two-column grid whose price says «Desde $X» when they have several sizes, archived bouquets reachable from the end of the grid, materials in two-line rows with the unit price on the right, and new or edited materials in a sheet that states how many bouquets change price.

#### Scenario: Bouquet with several sizes
- **WHEN** the florist opens Ramos and a bouquet has a small, a medium and a large size
- **THEN** its card shows its photo, or a «Sin foto» placeholder of the same size, its name and «Desde» with the lowest size price.

#### Scenario: Archived bouquets
- **WHEN** the florist archives a bouquet
- **THEN** a notice offers «Deshacer» for 5 seconds, the grid ends with «Archivados (1)», and that row opens a sheet where «Restaurar» brings the bouquet back.

#### Scenario: Material row
- **WHEN** the florist opens Insumos
- **THEN** each material shows its name and unit price on the first line and its package, season price and unit word on the second, with no initial badge, and an unavailable material keeps full-contrast text with the word «No disponible».

#### Scenario: Edit a material
- **WHEN** the florist opens a material and changes its package price
- **THEN** a sheet shows the computed unit price and how many catalog bouquets change price, and «Guardar cambios» saves it without losing any field the material had.

#### Scenario: Large text
- **WHEN** the florist uses text at 200 % on a 360 × 800 screen
- **THEN** no word is split, no box leaves the screen, every control measures at least 48 and the floating button leaves the last row visible.
