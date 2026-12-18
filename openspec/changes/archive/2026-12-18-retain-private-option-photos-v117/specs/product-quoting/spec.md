## ADDED Requirements

### Requirement: Retain private v1.17 reference photos by stable option identity

A private v1.17 draft SHALL retain at most one private reference image per option. The private image index SHALL agree with the retained option references. This SHALL NOT enable sharing a reference with the customer.

#### Scenario: Save a private reference
- **WHEN** the florist stores two options with different private reference keys and reopens the draft in the same workshop
- **THEN** each option retains its own key and price regardless of selection and the customer projection contains neither key.

#### Scenario: Preserve an older draft
- **WHEN** a valid prior draft has no attached reference or image index
- **THEN** the reader accepts the draft and the writer does not require a bulk migration.

#### Scenario: Reject an inconsistent index
- **WHEN** the image index disagrees with the option keys, a key is malformed or a write is attempted outside the current workshop
- **THEN** the invalid draft is rejected without changing the current record.

#### Scenario: Remove a reference
- **WHEN** an authorized current change replaces or removes one option's attachment or removes that option
- **THEN** the other option retains its own photo and the index only covers surviving attachments, including an explicit empty index when the last reference leaves.

#### Scenario: Recover without disclosure
- **WHEN** the draft is synchronized, retried, restored from a private backup or anonymized
- **THEN** retries and stale writes do not resurrect a removed reference, authorized restore retains live references and neither the monthly export nor the anonymized record reveals the private keys.
