## ADDED Requirements

### Requirement: The thesis summary states what was built and what is still to be measured

The thesis SHALL include a 200–250 word summary with objective, method, built scope, verified results, conclusion and keywords. Any statement about time, autonomy, forgotten orders or impact SHALL be marked as `[PENDIENTE: medición con MACA]` until it is measured.

#### Scenario: A reader looks for the measured impact in the summary
- **WHEN** a reader looks in the summary for the reduction of quoting time, autonomy, forgotten orders or impact
- **THEN** the summary marks those results as `[PENDIENTE: medición con MACA]`
- **AND** it states only technical results backed by evidence.

### Requirement: The conclusions answer each specific objective with its evidence

The thesis SHALL include conclusions for each specific objective of chapter I, recommendations and professional experience, linked from the thesis README. Each conclusion SHALL reproduce its objective and cite an evidence file, archived change or pull request, and SHALL NOT claim unmeasured impact.

#### Scenario: A reviewer traces a conclusion to its objective
- **WHEN** a reviewer reads the conclusion of a specific objective
- **THEN** the conclusion opens with the objective as written in section 1.3.2
- **AND** it cites the evidence that supports each claim and names what remains pending.

### Requirement: Chapter IV separates completed activities from programmed activities

The thesis SHALL distinguish completed activities from programmed activities using the update log and archived changes.

#### Scenario: A reader looks for the session with MACA in chapter IV
- **WHEN** a session, pilot, training or MACA measurement lacks execution evidence
- **THEN** chapter IV keeps it labeled as programmed or pending
- **AND** completed activities cite their archived changes.
