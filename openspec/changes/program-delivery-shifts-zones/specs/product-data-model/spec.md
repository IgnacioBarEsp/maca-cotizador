## ADDED Requirements

### Requirement: Delivery rules synchronize by row operations

`setting.shifts`, `setting.zones`, `setting.noDeliveryWeekdays` and `setting.noDeliveryDates` SHALL be written with `baseRevision`, as pricing is. The Worker SHALL reject a write of any of them without `baseRevision` with `missing_revision`, and one whose `baseRevision` is no longer current with `stale_revision`, applying nothing. No new first-level field SHALL be added to `setting` or `order`.

A shift row SHALL start before it ends, and MAY carry `off`, `replacedBy` and `lastWeekdays`. A shift with `off: true` SHALL have no weekdays, and `replacedBy` SHALL NOT name the shift itself.

Each change SHALL travel as a small operation on one row together with what this phone saw. When a write is rejected with `stale_revision`, the app SHALL apply the same operations to the winning lists and send them again without asking, so both phones' changes are kept. It SHALL ask only when the other phone changed the same datum to another value («Conservar la otra», «Usar la mía») or removed the row («Volver a ponerlo»). The operations SHALL be kept per queued write, so two writes with the same result each apply their own operations again, in the order the writes were saved whatever order the phone's storage lists its conflicts in, and SHALL be forgotten once the Worker accepted the write. An operation on a replaced shift SHALL follow `replacedBy` to the shift in force.

Changing the hours of a shift with future orders SHALL create a new shift in the same position and turn the old one off with `replacedBy`, keeping what was promised. When an earlier row of that shift already has the new name and hours, that row SHALL come back in the same position instead of a new one. A shift with orders SHALL only be turned off; one without orders SHALL be removed, and «Deshacer» SHALL bring it back with its id and position. Making several days equal to another SHALL replace their shifts, not add to them. `noDeliveryWeekdays` SHALL be derived from the shifts, past `noDeliveryDates` SHALL be dropped on save, and the app SHALL NOT go past 10 shown shifts (off ones included), 30 zones or 60 dates. Earlier rows hidden behind the shift that replaced them (`replacedBy`) SHALL NOT count in the 10 shown; they SHALL be kept, never removed or merged, up to 30 stored rows, a limit that only bounds storage. The Worker SHALL reject a write with more than 10 shown shifts or more than 30 stored rows. At either limit, the notice SHALL ask to remove a shift only when one can be removed; the notice at the 10 shown SHALL speak only of the shifts shown, and the one at the 30 stored SHALL say that it counts the earlier rows kept for their orders.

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

#### Scenario: Back to hours an earlier row has
- **WHEN** «Tarde» was changed from 16:00–19:00 to 16:00–20:00 with future orders, and later back to 16:00–19:00 with future orders in the 16:00–20:00 shift
- **THEN** the 16:00–19:00 row comes back on in that position with the current days, the 16:00–20:00 row stays off with `replacedBy` naming it, and the list does not grow.

#### Scenario: Same patch written twice while offline
- **WHEN** a phone without connection turns Monday off, on and off again in one shift, and the other phone wrote meanwhile
- **THEN** each of the three writes is applied again with its own operation, Monday ends off on both phones, and no conflict notice is left.

#### Scenario: The phone's storage lists conflicts in another order
- **WHEN** the same three writes come back `stale_revision` and the storage lists their conflicts by a random `opId` (IndexedDB) with «on» last
- **THEN** they are applied again in the order they were saved, and Monday ends off on both phones.

#### Scenario: Earlier rows do not fill the shown shifts
- **WHEN** «Turno 2» has future orders and its hours change eight times to hours it never had
- **THEN** every change is accepted, three shifts are shown, the eight earlier rows stay hidden with their orders, and adding a shift is refused only once 10 shifts are shown.

#### Scenario: Stored rows reach their limit
- **WHEN** 30 rows are stored, earlier hidden rows included, and the hours of a shift with future orders change to hours no earlier row has
- **THEN** the change is refused with a notice that counts the earlier rows kept for their orders, and asks to remove a shift only when one can be removed.
