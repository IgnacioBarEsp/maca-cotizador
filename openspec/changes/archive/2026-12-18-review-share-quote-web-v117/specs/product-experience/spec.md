## ADDED Requirements

### Requirement: Review and confirm a web quote

The linked web workshop SHALL let the florist review the public content of a one or two option quote and explicitly confirm sharing without exposing private working data.

#### Scenario: Choose customer content

- **WHEN** the florist reviews a valid quote and selects photos, purchase instructions, validity and a folio
- **THEN** the preview and exported content show the selected public information, each price and deposit, excluding internal details and unselected private images

#### Scenario: Cancel or retry

- **WHEN** the browser cancels sharing or fails to prepare the image
- **THEN** the draft remains editable and the florist can retry without marking it sent

#### Scenario: Confirm and reverse

- **WHEN** a florist confirms a reviewed version and reopens it in the same workshop
- **THEN** it is pending a response with the confirmed terms and an undo can return it to a draft without withdrawing external messages

#### Scenario: Prevent a stale or foreign write

- **WHEN** a caller changes a confirmed snapshot or uses an obsolete or foreign context
- **THEN** the application and synchronization contract reject the change without weakening legacy quote validation
