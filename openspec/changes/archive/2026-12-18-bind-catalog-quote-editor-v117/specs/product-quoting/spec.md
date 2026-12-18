## ADDED Requirements

### Requirement: Bind a v1.17 editor to the workshop catalog

The application adapter SHALL resolve catalog and budget choices using the active workshop, session and catalog revision. It SHALL project the existing editor contract from the two-option domain without persisting, sharing or reserving anything.

#### Scenario: Resolve a scoped catalog choice
- **WHEN** a bouquet, a budget suggestion or an empty recipe is chosen
- **THEN** the adapter resolves the requested size and initial cost using the active supplies and rejects a stale offer, unavailable size or mismatched catalog scope.

#### Scenario: Apply an edit to one option
- **WHEN** the current editor issues a quantity, price or size change
- **THEN** only its active option changes, the automatic or explicit intent governs the result, and obsolete events cannot change the proposal.

#### Scenario: Block an incomplete review
- **WHEN** a partial amount is being typed in either option
- **THEN** the entered value remains editable and the previous amount cannot be used as a completed price for review.

#### Scenario: Compare independently and prepare review
- **WHEN** the user compares two complete options or undoes an immediate removal
- **THEN** the editor preserves their separate values and the prepared version contains the displayed prices and option identities without attachment keys.
