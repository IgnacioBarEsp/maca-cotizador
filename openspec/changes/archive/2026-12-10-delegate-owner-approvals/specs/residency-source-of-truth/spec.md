## ADDED Requirements

### Requirement: Delegated decisions stay reviewable

The repository rules SHALL NOT stop work waiting for Ignacio, except for money, legal terms, OAuth consent, branch protection, accounts in MACA's name and what is submitted or signed in his name. Every other decision SHALL be taken by the agent and recorded where Ignacio can review or reverse it at any time: the design gallery, the decision log or the pull request (#227). Merging still requires green CI and an adversarial review without open Blockers or Majors.

#### Scenario: A decision needs Ignacio while he is away
- **WHEN** a step needs money, legal terms, OAuth consent, branch protection or a submission in Ignacio's name
- **THEN** the agent prepares it, lists it for Ignacio with a default option and continues with other work
- **AND** no other work waits for that answer.

#### Scenario: Ignacio reverses a delegated choice
- **WHEN** Ignacio asks to swap a variant or revert a merged change
- **THEN** the change enters the work queue first and the gallery or the history records the swap.
