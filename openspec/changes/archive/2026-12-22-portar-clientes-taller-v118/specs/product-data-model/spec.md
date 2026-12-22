## ADDED Requirements

### Requirement: Conditional client phone is validated on the real write path

The product SHALL require a valid normalized phone for client writes whose channel is `whatsapp` or `telefono`, and SHALL allow no phone for client writes whose channel is `instagram`, `visita`, `facebook`, `plataforma` or `otro`. The rule SHALL be implemented in the shared dictionary validation used by the local client save and by the Worker synchronization path for both create and update of the merged record, not only in form UI. An invalid Worker operation SHALL be rejected as a whole with a `bad_fields:phone:*` reason and SHALL store no partial record. Existing client rows SHALL remain readable; a write that does not change the channel or phone SHALL not become invalid merely because it is a legacy combination, while changing the channel to `whatsapp` or `telefono` or clearing the phone for those channels SHALL require a valid phone.

#### Scenario: Create WhatsApp or Teléfono without a phone

- **WHEN** a client create or update through the local save or the Worker sync path sets channel `whatsapp` or `telefono` without a valid phone
- **THEN** the write is rejected with a `bad_fields:phone:obligatorio` or invalid-phone reason
- **AND** no client record is created or modified on the server or in local storage

#### Scenario: Other channels may omit the phone

- **WHEN** a client is created with `instagram`, `visita`, `facebook`, `plataforma` or `otro` and no phone
- **THEN** the write is accepted and the channel and absent phone are stored as sent

#### Scenario: Legacy rows remain readable and unchanged writes stay valid

- **WHEN** an existing client has a legacy channel or a legacy channel/phone combination and the florist edits only its name or notes
- **THEN** the record remains readable and the unchanged channel and phone are accepted
- **AND** changing that record's channel to `whatsapp` or `telefono` without a valid phone is rejected

### Requirement: Existing channels and records survive without destructive migration

The product SHALL keep all existing stored client channel values readable and displayed without coercing them to the four new-form options. The change SHALL NOT add a destructive migration, rewrite, merge or delete existing clients, orders, quotes, portraits, stamps or redemptions; it SHALL preserve existing function signatures, session and workshop scoping, and backup/restore readability. The `Apartar` six-channel form SHALL remain out of scope and unchanged.

#### Scenario: Legacy channel survives edit and deploy

- **WHEN** a client stored with `plataforma`, `facebook` or `otro` is read and an unrelated field is edited after the change
- **THEN** the stored channel value remains unchanged and readable in the profile and history

#### Scenario: Data survives rollback

- **WHEN** the change is reverted
- **THEN** existing clients, legacy channels, orders, quotes, stamps, redemptions and portraits remain intact and readable without a data migration

### Requirement: Duplicate phone offers the existing profile without automatic merge

When a client save matches another active, non-anonymized, non-binned client in the same workshop by normalized phone, the product SHALL offer the existing profile and SHALL NOT create a second client or merge the two automatically. Reunification SHALL happen only through the explicit authenticated #629 operation with its receipts and undo.

#### Scenario: Save with an existing phone

- **WHEN** a florist saves a new or edited client with a phone that normalizes to another active client in the same workshop
- **THEN** the product offers to open that existing profile and does not write a duplicate
- **AND** both profiles remain separate until the florist explicitly confirms reunification through the #629 writer

#### Scenario: Existing duplicates are not merged automatically

- **WHEN** a workshop already has two profiles with the same normalized phone
- **THEN** reading or syncing them does not merge their histories or stamps automatically
- **AND** only the explicit reunification or separation operation changes their membership
