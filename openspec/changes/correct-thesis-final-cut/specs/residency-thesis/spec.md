## MODIFIED Requirements

### Requirement: The development chapter describes the system at a single stated cut

Chapter V SHALL state its documentary cut date and SHALL NOT present as pending any block whose change was archived and integrated before that date. Each block it adds SHALL cite its evidence file. When a later integrated change replaces a described screen or completes a pending check, chapter V SHALL say so with its date and evidence, and its status SHALL NOT contradict chapter VI. Work that is not yet integrated SHALL NOT be described as done.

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

## ADDED Requirements

### Requirement: The conclusions answer the research questions

The conclusions SHALL answer each specific research question and the guiding question of section 1.1.2 with recorded evidence, and SHALL state as open every question that depends on a measurement or pilot that has not happened.

#### Scenario: A reviewer looks for the answer to a research question
- **WHEN** a reviewer reads the conclusions after section 1.1.2
- **THEN** each question has an answer that points to the section with its evidence
- **AND** the question about quoting time stays open until it is measured.

### Requirement: Tables and figures are introduced before they appear

Every numbered table and figure SHALL be mentioned in the text before its caption, and every caption SHALL use the same format in all chapters: the number in bold, the title in italics and a note with the source.

#### Scenario: An author adds a table without mentioning it
- **WHEN** the exporter tests run over the thesis sources
- **THEN** they fail and name the table or figure without a previous mention.

#### Scenario: A table has narrow columns
- **WHEN** the thesis is exported
- **THEN** no column is narrower than its longest word
- **AND** no table row is cut between two pages.
