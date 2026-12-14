## ADDED Requirements

### Requirement: Order wizard offers only shifts in force

The order wizard SHALL offer, for a delivery date, only shifts that are not off and that include that date's weekday, sorted by start time. On a date listed in `noDeliveryDates` it SHALL offer none and show «No hay turnos de envío para esta fecha.». The order detail, receipt and reminders of an order that already has a shift SHALL keep showing that shift even after it was turned off or replaced, because the row stays in `setting.shifts`.

#### Scenario: Date without delivery
- **WHEN** the florist picks a date listed in `noDeliveryDates`
- **THEN** the wizard offers no shift and says «No hay turnos de envío para esta fecha.».

#### Scenario: Shift turned off
- **WHEN** «Tarde» is turned off and replaced by a 17:00–21:00 shift
- **THEN** a new order offers only the new shift, and the detail of an order already in «Tarde» still shows «Tarde».
