## ADDED Requirements

### Requirement: The development chapter describes the system at a single stated cut

Chapter V SHALL state its documentary cut date and SHALL NOT present as pending any block whose change was archived and integrated before that date. Each block it adds SHALL cite its evidence file.

#### Scenario: A reviewer checks a block that was integrated after the previous cut
- **WHEN** a block such as prices and discounts or client relationships was integrated before the stated cut
- **THEN** chapter V describes it with its evidence
- **AND** it no longer appears as partial or pending only because of the earlier cut.

### Requirement: The results chapter separates verified results from pending measurements

Chapter VI SHALL report technical verification, the comparison with the workshop spreadsheet and any partial baseline only with figures that have a recorded source. Quoting time, usability, pilot and impact results SHALL be marked `[PENDIENTE: medición con MACA]` until they are measured.

#### Scenario: A reviewer looks for the median quoting time
- **WHEN** the baseline has fewer complete pairs than the protocol requires
- **THEN** chapter VI reports the recorded times as partial and reports no median
- **AND** it marks the hypothesis result as `[PENDIENTE: medición con MACA]`.

### Requirement: The export follows the ITESZ example layout

The thesis export SHALL follow the layout of the ITESZ example thesis: Letter paper, Arial 12 pt with 1.5 spacing and first-line indentation in the body, every chapter opening on its own page with its centered title, and table and figure captions in 10 pt. Citations SHALL remain APA 7. Cover logos SHALL be read only from paths in the private cover file and SHALL NOT be versioned. The Anexos chapter SHALL hold the glossary and SHALL mark the Anexo XXVIII items that still lack their document as pending.

#### Scenario: An author exports with the private cover file
- **WHEN** the cover file names logo images for the cover corners
- **THEN** the PDF cover shows those logos with the labelled cover fields
- **AND** no logo image or personal field is added to the repository.

#### Scenario: A reviewer checks the structure against Anexo XXVIII
- **WHEN** the reviewer looks for items 13, 17 and 18
- **THEN** each appears in the thesis either with its content or with a `[PENDIENTE: …]` marker.

### Requirement: The printed thesis reads without unexplained repository jargon

The printed thesis SHALL NOT show code-formatted spans, diagrams drawn with text characters, file paths, command names or change identifiers in its chapters. Diagrams SHALL be images with a numbered caption and a source line, and each English or technical term SHALL be explained in Spanish at its first use or in the glossary. A figure SHALL NOT repeat its alternative text as a second caption under the image.

#### Scenario: A reviewer reads the methodology chapter
- **WHEN** the reviewer reads the cycle of a change and its example specification
- **THEN** the cycle appears as an image captioned Figura 4.1 and the example requirement appears translated into Spanish
- **AND** no obligation keyword appears without its Spanish meaning.

#### Scenario: A reference names a repository file
- **WHEN** a bibliography entry writes a file path between backticks
- **THEN** the printed entry shows the path as plain text.
