## ADDED Requirements

### Requirement: A restore-lost record can be hidden without erasing it

On a restore-lost row whose copy only exists on this phone, the app SHALL offer «Ya lo capturé» together with «Borrar …». Hiding SHALL keep the copy on the phone, SHALL offer «Deshacer» until the florist leaves the screen, and SHALL leave a line with how many rows are hidden and «Volver a mostrarlos». A later restore that loses the same record again SHALL show it again.

#### Scenario: The florist already captured a lost order

- **WHEN** she taps «Ya lo capturé» on «Pedido D1-0007» and leaves «Tu cuenta»
- **THEN** the row leaves the list, the copy stays on the phone, and the section says «Marcaste 1 registro como ya capturado; su copia sigue guardada en este teléfono.» with «Volver a mostrarlo».

#### Scenario: Every row is hidden

- **WHEN** every restore-lost row is hidden
- **THEN** the section stays with the hidden line and «Volver a mostrarlos», so nothing hidden is out of reach.

#### Scenario: The record is lost again

- **WHEN** another restore loses a record she had hidden
- **THEN** its row shows again.
