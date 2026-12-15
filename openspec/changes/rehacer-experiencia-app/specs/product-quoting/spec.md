## ADDED Requirements

### Requirement: Save a typed client without inferring a contact channel

The client creation logic SHALL preserve a valid new name and an optional normalized phone. Without an explicit channel it SHALL use the generic channel supported by the existing dictionary and SHALL NOT attribute a specific contact method.

#### Scenario: Name from the quote
- **WHEN** the florist saves a new name from the quote without a phone or contact method
- **THEN** the record is retrievable by name and the result supplies its identifier without claiming WhatsApp.

#### Scenario: Known contact details
- **WHEN** the florist supplies a phone and explicitly chooses a channel
- **THEN** the saved client retains the normalized phone and the selected channel.

#### Scenario: Concurrent creation
- **WHEN** the same normalized name has been created before the quick entry commits
- **THEN** the operation reports the conflict without writing a duplicate.
