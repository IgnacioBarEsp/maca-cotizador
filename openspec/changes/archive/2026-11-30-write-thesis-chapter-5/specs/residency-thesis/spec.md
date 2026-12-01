## ADDED Requirements

### Requirement: Chapter V describes system development with traceable evidence

The thesis SHALL include an indexed chapter V titled “Desarrollo del sistema”. It SHALL cover requirements, architecture, the data model, experience design, and implementation blocks under item 12 of Anexo XXVIII. Its project claims SHALL name their supporting decisions, specifications, or evidence and identify relevant limitations.

#### Scenario: A reader checks how an implementation was validated
- **WHEN** a reader checks a claim about an implemented feature
- **THEN** the chapter identifies its evidence and the scope of the reported verification

#### Scenario: An approved design or unmerged implementation is described
- **WHEN** only a design decision or an unmerged implementation can be verified
- **THEN** the chapter distinguishes design approval from programming and branch evidence from integration
- **AND** it marks E1, G1, and real-percentage naming as partial and the 134-A redesign as pending programming at the stated cutoff

### Requirement: Chapter V preserves privacy and discloses missing figures

The thesis SHALL publish only reviewed, sanitized image derivatives with fictional data. Every published figure SHALL state its title and source. An unavailable figure SHALL remain explicitly pending until it can be reviewed or rendered.

#### Scenario: A reader opens the chapter before layout is complete
- **WHEN** the reader reaches an unavailable figure
- **THEN** the chapter identifies the figure as pending without creating a broken image link

#### Scenario: A figure is prepared for publication
- **WHEN** a figure is reviewed for inclusion
- **THEN** it omits private business values, personal data, and images from the real catalogue
- **AND** its caption identifies the verification environment where relevant
