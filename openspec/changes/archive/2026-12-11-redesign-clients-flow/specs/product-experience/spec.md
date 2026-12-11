## MODIFIED Requirements

### Requirement: One place per destination

Each destination of the app SHALL live in exactly one place:
- clients SHALL be the «Clientes» tab;
- loading the Excel list of flowers and supplies SHALL be «Cargar desde Excel» at the end of the «Catálogo» grid;
- «Ajustes» SHALL hold only how the shop works and how this phone behaves, and SHALL NOT repeat an entry of «Catálogo», «Clientes» or «Pedidos».

#### Scenario: Looking for the Excel import
- **WHEN** the florist scrolls to the end of «Catálogo»
- **THEN** it offers «Cargar desde Excel»
- **AND** «Ajustes» does not offer loading the Excel.

#### Scenario: Opening clients
- **WHEN** the florist taps the «Clientes» tab
- **THEN** the client list opens with its search and «Agregar clienta»
- **AND** a quote opened from a client file returns to «Clientes».
