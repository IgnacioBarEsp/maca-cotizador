## ADDED Requirements

### Requirement: Persist the v1.17 workspace and guard explicit option withdrawal

The workshop SHALL save a complete current proposal through the protected draft writer, allow a reduction only for the explicitly withdrawn option of the current proposal, and distinguish a local write from synchronization.

#### Scenario: Reopen an edited workspace
- **WHEN** a florist edits two custom options, assigns names, a job and a channel, saves locally and reopens in a different session of the same workshop
- **THEN** both options, their prices, quantities and names, the active selection and proposal details are restored with the new session and no pending undo.

#### Scenario: Undo before saving
- **WHEN** the florist removes one of two saved options and can still undo
- **THEN** the reduction cannot be persisted and undo permits saving the original two options with their names intact.

#### Scenario: Commit a deliberate withdrawal
- **WHEN** the user explicitly withdraws either option and the recovery interval is over
- **THEN** the current base and the withdrawn identity authorize exactly the transition to the other option without retaining the withdrawn option’s name or recipe.

#### Scenario: Reject accidental replacement
- **WHEN** an update would remove a saved option without a matching withdrawal, reuse a withdrawal on a later update, substitute a new identity or act on a stale workspace
- **THEN** the draft is not overwritten.

#### Scenario: Retry and recover
- **WHEN** two devices edit a proposal and one retries a withdrawal against the protected revision
- **THEN** the accepted operation is idempotent, the stale edit conflicts and the retained option can be recovered privately without defeating anonymization.
