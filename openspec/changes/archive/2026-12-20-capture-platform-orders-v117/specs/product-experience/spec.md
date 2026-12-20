## ADDED Requirements

### Requirement: Platform order flow in web v1.17

The web workshop SHALL follow the approved sequence of manual capture and delivery for a platform order, with accessible validation and a stable return to the saved order.

#### Scenario: Complete the platform capture

- **WHEN** a permitted florist chooses «Pedido de plataforma», confirms a priced recipe and advances to delivery
- **THEN** the delivery step keeps the selected items and amount, requires the buyer and external folio, and «Agregar a la agenda» opens the same confirmed order

#### Scenario: Focus a missing required field

- **WHEN** the florist tries to save without the external folio or required reason
- **THEN** the step remains open, announces the error and focuses the relevant input
