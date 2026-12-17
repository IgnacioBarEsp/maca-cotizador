## ADDED Requirements

### Requirement: Choose a bouquet within a budget in v1.17

The v1.17 budget panel SHALL accept an MXN amount from a field or a preset and show the results of the workshop budget reader. It SHALL keep this rehearsal separate from distributed routes and request no writes.

#### Scenario: Enter a valid amount
- **WHEN** the person enters a valid amount or selects a preset
- **THEN** each result displays its size, regular reference, minimum, latest eligible price or absence of sales, and the suggestion or shortfall.

#### Scenario: Recover an unavailable result
- **WHEN** the amount is absent or invalid or the catalog has no complete costs
- **THEN** stale offers are absent and the panel explains how to enter an amount or access supplies as appropriate.

#### Scenario: Request an editor
- **WHEN** the person chooses a result or starts from scratch
- **THEN** a single request preserves workshop and budget and distinguishes a free recipe from the exact bouquet, size and opening price.

#### Scenario: Change the session or display
- **WHEN** the user returns, switches sessions or enlarges the text
- **THEN** navigation remains accessible, both themes preserve readable amounts and no other session's amount or results appear.
