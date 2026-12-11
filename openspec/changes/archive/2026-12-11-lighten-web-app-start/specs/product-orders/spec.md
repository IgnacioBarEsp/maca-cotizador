## MODIFIED Requirements

### Requirement: Local reminders, daily summary and web alerts

Pilot mobile local reminders SHALL be generic and scheduled after successful sync and foreground resume, capped below OS limits. Because they cover today and tomorrow in the shop's time zone, a successful sync that brings nothing new SHALL still plan them again once the shop's day has changed since the last plan or the device clock reads earlier than the time of the last plan, and a failed plan SHALL be tried again on the next sync. Visible text SHALL use generic counts and shifts. Hidden local data SHALL contain only counts, shifts and opaque order IDs. Reprogramming SHALL dismiss obsolete presented reminders. The expanded daily summary and equivalent web alerts are post-pilot and require approved scope. If permission is denied, the app SHALL explain calmly and keep the agenda usable. Sign-out or permission revocation SHALL clear scheduled and presented reminders.

#### Scenario: Recalculating generic reminders after sync
- **WHEN** a mobile device finishes syncing new confirmed orders for today and tomorrow
- **THEN** it reconciles scheduled and presented reminders with the current order IDs.
- **AND** no client name, address or phone appears in any notification payload.

#### Scenario: The shop's day changes with nothing new to sync
- **WHEN** an order is due the day after tomorrow and, after the shop's midnight, a sync brings nothing new
- **THEN** the device plans the reminders again and the order now due tomorrow gets its reminder.

#### Scenario: The device clock goes back the same day
- **WHEN** a reminder was left out because its time had passed and the device clock is then set back before that time on the same shop day
- **THEN** the next sync that brings nothing new plans the reminders again and that reminder is scheduled.

#### Scenario: Opening the order named in a reminder
- **WHEN** the florist opens a reminder with exactly one order ID that still belongs to an active order
- **THEN** it opens that order in «Pedidos» regardless of how the shifts are ordered.

#### Scenario: Opening a reminder without a single active order
- **WHEN** the florist opens an old, grouped or obsolete reminder without exactly one still-active order ID
- **THEN** it opens the agenda without selecting a different order by date, shift or ordinal.

#### Scenario: Permission denied
- **WHEN** the operating system denies local-notification permission
- **THEN** the app keeps the agenda usable, explains the limitation calmly and schedules no personal data.

#### Scenario: Cross-device duplicate notification preference
- **WHEN** the same user has notifications enabled on two phones
- **THEN** each device applies its own preference and permissions. The pilot does not promise cross-device deduplication.
