## ADDED Requirements

### Requirement: Pick workshop supplies for the active v1.17 quote option

The editor SHALL search confirmed, positively priced supplies by normalized name in catalog order and SHALL apply each selection only to the intended option in the current workshop, session, proposal, revision and catalog.

#### Scenario: Find a confirmed supply
- **WHEN** an editor searches the current catalog with different case, accents or surrounding whitespace
- **THEN** matching confirmed names remain in catalog order without pending or unpriced supplies.

#### Scenario: Add the same supply twice
- **WHEN** the same valid supply is selected again
- **THEN** its existing quantity increases by one unit without losing fractions, duplicating rows, editing the other option or overriding a manual price.

#### Scenario: Reject a stale or incompatible selection
- **WHEN** the selection belongs to another context or its purchase is incompatible or ambiguous
- **THEN** the active recipe and its prices remain unchanged.
