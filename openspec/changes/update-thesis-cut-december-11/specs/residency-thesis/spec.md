## MODIFIED Requirements

### Requirement: The development chapter describes the system at a single stated cut

Chapter V SHALL state its documentary cut date and SHALL NOT present as pending any block whose change was archived and integrated before that date. Each block it adds SHALL cite its evidence file. When a later integrated change replaces a described screen or completes a pending check, chapter V SHALL say so with its date and evidence, and its status SHALL NOT contradict chapter VI. Work that is not yet integrated SHALL NOT be described as done. Chapter VI, the conclusions, Annex E, the general introduction and the summary SHALL name the same cut as chapter V.

#### Scenario: A reviewer checks a block that was integrated after the previous cut
- **WHEN** a block such as prices and discounts or client relationships was integrated before the stated cut
- **THEN** chapter V describes it with its evidence
- **AND** it no longer appears as partial or pending only because of the earlier cut.

#### Scenario: A reviewer compares the status of a check in chapters V and VI
- **WHEN** chapter VI reports a check as passed with fictional data after the cut of chapter V
- **THEN** chapter V names that evidence and only what remains to be done with MACA
- **AND** it does not list the passed check as pending.

#### Scenario: A redesign replaced a screen described in chapter V
- **WHEN** a redesign integrated after the cut changed a described screen
- **THEN** a dated section names the redesign, its evidence and the sections it modifies or replaces.

#### Scenario: A reviewer compares the cut across the thesis
- **WHEN** a reviewer reads the cut date in chapters V and VI, the conclusions, Table E.1, the general introduction and the summary
- **THEN** all of them name the same date
- **AND** the test count in chapter VI comes from a run at that cut.
