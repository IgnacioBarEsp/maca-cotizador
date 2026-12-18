## ADDED Requirements

### Requirement: Review pasted workshop costs before applying them

The web workshop SHALL let a florist review, resume, confirm and undo material costs pasted from a worksheet.

#### Scenario: Resume the review

- **WHEN** the florist leaves a valid worksheet for later
- **THEN** the same workshop account can resume the unapplied rows on this device

#### Scenario: Reject an invalid review

- **WHEN** a selected row duplicates a name or conflicts with the material unit
- **THEN** the review identifies the issue and no cost is applied

#### Scenario: Confirm reviewed costs

- **WHEN** the florist confirms the selected valid rows
- **THEN** the local catalogue and its pending operations change together while seasonal prices remain intact

#### Scenario: Reverse a confirmed review

- **WHEN** the florist undoes the application before another edit
- **THEN** the prior costs and pending review are recovered without overwriting later changes
