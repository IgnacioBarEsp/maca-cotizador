## ADDED Requirements

### Requirement: Compare and reunite customer profiles without rewriting their business history

The connected v1.17 workshop SHALL compare eligible duplicate customer profiles, allow a florist to retain them separately or confirm their reunification, and present the canonical result once the authorized operation is acknowledged. Each original client, order, quote, and payment SHALL retain its identifier, frozen figures, and original attribution.

#### Scenario: Keep duplicate profiles separate

- **WHEN** an authorized florist chooses to keep the compared profiles separate
- **THEN** both histories remain available and the suggestion can be restored from Deshacer

#### Scenario: Confirm and acknowledge one reversible reunification

- **WHEN** a florist with current permissions confirms the selection using both current profiles and retries the same operation
- **THEN** the primary profile displays each authorized record once, the existing records keep their original ids and figures, and the workshop acknowledges one reversible operation

#### Scenario: Separate profiles after new work on the primary profile

- **WHEN** the florist confirms separation against the current membership and the attribution is safe
- **THEN** both original histories reappear, new work created for the primary remains there, and the receipt permits scoped recovery

#### Scenario: Refuse stale, cross-workshop, or unsafe changes

- **WHEN** a revision, epoch, permission, workshop, or the attributed redemption history no longer allows the operation
- **THEN** the workshop preserves the profiles and their histories, explains the refusal, and leaves no partial membership or duplicate stamp or gift

#### Scenario: Recover memberships and older profiles

- **WHEN** another device reads the latest workshop or an authorized operator restores a daily backup containing older or new profiles
- **THEN** current memberships and source histories remain interpretable, and a monthly anonymized backup contains no private profile data
