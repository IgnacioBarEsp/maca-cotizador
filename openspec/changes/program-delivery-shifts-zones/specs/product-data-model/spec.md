## ADDED Requirements

### Requirement: Delivery rules synchronize by row operations

`setting.shifts`, `setting.zones`, `setting.noDeliveryWeekdays` and `setting.noDeliveryDates` SHALL be written with `baseRevision`, as pricing is. The Worker SHALL reject a write of any of them without `baseRevision` with `missing_revision`, and one whose `baseRevision` is no longer current with `stale_revision`, applying nothing. No new first-level field SHALL be added to `setting` or `order`.

A shift row SHALL start before it ends, and MAY carry `off`, `replacedBy` and `lastWeekdays`. A shift with `off: true` SHALL have no weekdays, and `replacedBy` SHALL NOT name the shift itself.

Each change SHALL travel as a small operation on one row together with what this phone saw. When a write is rejected with `stale_revision`, the app SHALL apply the same operations to the winning lists and send them again without asking, so both phones' changes are kept. It SHALL ask only when the other phone changed the same datum to another value («Conservar la otra», «Usar la mía») or removed the row («Volver a ponerlo»). An operation on a replaced shift SHALL follow `replacedBy` to the shift in force.

Changing the hours of a shift with future orders SHALL create a new shift in the same position and turn the old one off with `replacedBy`, keeping what was promised. A shift with orders SHALL only be turned off; one without orders SHALL be removed, and «Deshacer» SHALL bring it back with its id and position. Making several days equal to another SHALL replace their shifts, not add to them. `noDeliveryWeekdays` SHALL be derived from the shifts, past `noDeliveryDates` SHALL be dropped on save, and the app SHALL NOT go past 10 shifts (off ones included), 30 zones or 60 dates.

#### Scenario: Write without baseRevision
- **WHEN** a client pushes an update of `setting.shifts` without `baseRevision`
- **THEN** the Worker answers `missing_revision` and the setting is unchanged.

#### Scenario: Two phones change different rows
- **WHEN** one phone adds a 19:30 shift and the other, from the same revision, adds the zone «Centro»
- **THEN** the second write is rejected with `stale_revision`, the app reapplies its operation without asking, and both the shift and the zone are kept.

#### Scenario: Two phones change the same hours
- **WHEN** both phones change the hours of «Tarde» to different values
- **THEN** the second phone keeps the other's hours and asks; «Usar la mía» writes its hours and «Conservar la otra» writes nothing.

#### Scenario: Shift with future orders gets new hours
- **WHEN** «Tarde» has future orders and its hours change from 16:00–20:00 to 17:00–21:00
- **THEN** a new shift with the new hours takes its position, and «Tarde» stays with `off: true`, no weekdays and `replacedBy` naming the new one.
