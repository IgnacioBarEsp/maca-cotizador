## MODIFIED Requirements

### Requirement: The results chapter separates verified results from pending measurements

Chapter VI SHALL report technical verification, the comparison with the workshop spreadsheet, interaction cost and any partial baseline only with figures that have a recorded source and cut date. Quoting time, usability, pilot and impact results SHALL be described with the method that will produce them and SHALL carry a visible `[pendiente de medición: …]` mark until they are measured. The thesis PDF delivered to the institute SHALL contain no such mark, no `[pendiente: …]` mark and no `(por revisar)` mark.

#### Scenario: A reviewer looks for the median quoting time
- **WHEN** the baseline has fewer complete pairs than the protocol requires
- **THEN** chapter VI reports the recorded times as partial and reports no median
- **AND** the table of medians and the hypothesis result carry a `[pendiente de medición: …]` mark next to the method that will fill them.

#### Scenario: The author prepares the final delivery
- **WHEN** the author exports the PDF for Classroom
- **THEN** a search in the PDF for `[pendiente`, which also matches `[pendiente de medición`, and for `(por revisar)` finds no occurrence.

### Requirement: The export follows the ITESZ example layout

The thesis export SHALL follow the layout of the ITESZ example thesis: Letter paper, Arial 12 pt with 1.5 spacing and first-line indentation in the body, every chapter opening on its own page with its centered title, and table and figure captions in 10 pt. Table captions numbered by annex letter SHALL be styled like chapter captions. Citations SHALL remain APA 7. Cover logos SHALL be read only from paths in the private cover file and SHALL NOT be versioned. The Anexos chapter SHALL hold the glossary, SHALL describe each Anexo XXVIII item 17 and 18 document and SHALL mark with `[pendiente: …]` each document that only the author or MACA can provide.

#### Scenario: An author exports with the private cover file
- **WHEN** the cover file names logo images for the cover corners
- **THEN** the PDF cover shows those logos with the labelled cover fields
- **AND** no logo image or personal field is added to the repository.

#### Scenario: A reviewer checks the structure against Anexo XXVIII
- **WHEN** the reviewer looks for items 13, 17 and 18
- **THEN** items 17 and 18 appear with their content or with a description and a `[pendiente: …]` mark
- **AND** item 13 appears only as a statement that it does not apply, because no social activities took place in the company.

#### Scenario: An annex holds a table
- **WHEN** an annex contains a caption such as Tabla E.1
- **THEN** the export styles it as a table caption and lists it in the table index.

## ADDED Requirements

### Requirement: The conclusions close the general objective and the hypothesis

The conclusions SHALL include a general conclusion that answers the general objective of section 1.3.1, separating what was built and verified from the time reduction, and SHALL NOT declare the hypothesis supported or rejected without the measurement. Future work SHALL name only items recorded in the repository.

#### Scenario: A reviewer reads the general conclusion before the second round
- **WHEN** the second round of the measurement has not been recorded
- **THEN** the general conclusion states that the time objective cannot be declared met
- **AND** it carries a `[pendiente de medición: …]` mark where the hypothesis result will go.
