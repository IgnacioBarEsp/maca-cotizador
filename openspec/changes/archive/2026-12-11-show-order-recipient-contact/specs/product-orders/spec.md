## ADDED Requirements

### Requirement: Shipment contact and cost in the order detail

For a shipment, the order detail SHALL show, inside «Datos del envío», the recipient's phone saved with the order and the shipping cost. The label SHALL go on its own line and the number on the next one, so that with text at 200 % the number keeps the whole width and does not split between lines. A complete phone, by the rules of the client file, SHALL offer «Llamar», which opens the phone dialer, and «Escribir», which opens WhatsApp, each named for the recipient to assistive technology. An incomplete phone SHALL be shown as written, without actions. A missing value SHALL leave no label. A pickup or an anonymized order SHALL NOT show a stored recipient phone.

#### Scenario: Call the recipient of a shipment
- **WHEN** a shipment has the recipient phone «(55) 5000 0001» and charges shipping
- **THEN** «Datos del envío» shows «Teléfono de quien recibe», the number «55 5000 0001» on its own line, «Llamar» and «Escribir», and «Costo de envío · $…»
- **AND** «Llamar» opens the dialer and «Escribir» opens WhatsApp with +525550000001.

#### Scenario: An incomplete phone
- **WHEN** the recipient phone has fewer digits than a complete phone
- **THEN** the detail shows the text as written and offers neither «Llamar» nor «Escribir».

#### Scenario: Missing data
- **WHEN** a shipment has no recipient phone, or charges no shipping
- **THEN** the detail shows no label for the missing value.

#### Scenario: Pickup or anonymized order
- **WHEN** the order is a pickup, or it was anonymized by the retention
- **THEN** no stored recipient phone is shown, and an anonymized shipment still shows its shipping cost.
