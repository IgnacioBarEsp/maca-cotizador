## ADDED Requirements

### Requirement: Protect the private details of a v1.17 quote draft

The application and service SHALL store the workshop-only job label, the selected v1.17 channel and each custom option name with the same private draft revision and SHALL keep the neutral record title.

#### Scenario: Reopen a named draft
- **WHEN** a florist gives two custom options different names, assigns a channel and a job label, then saves and reopens in a fresh session of the same workshop
- **THEN** the names follow their option IDs, the job and channel are restored and neither pricing nor selection changes.

#### Scenario: Validate details before writing
- **WHEN** a job exceeds 60 UTF-16 units, a channel is unsupported, a name refers to another option or a preset, a name is duplicated for one option, or the private value exceeds the byte limit
- **THEN** the write is rejected as a whole.

#### Scenario: Protect existing drafts
- **WHEN** an older writer reopens an original draft or attempts to replace a draft containing details with a version that lacks them
- **THEN** the original format remains readable and the downgrade is refused.

#### Scenario: Keep one current revision
- **WHEN** a device retries the same operation or a second device submits an older revision
- **THEN** the service preserves one coherent draft, including its private details.

#### Scenario: Restore or remove private content
- **WHEN** the service restores a private backup, makes a monthly copy or anonymizes a draft
- **THEN** the private restore retains the details, the monthly copy excludes them and an anonymized draft cannot receive them again.
