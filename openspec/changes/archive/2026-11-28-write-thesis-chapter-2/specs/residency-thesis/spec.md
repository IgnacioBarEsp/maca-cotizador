## ADDED Requirements

### Requirement: Chapter II describes the company, its process and the resident's position

The thesis SHALL include a chapter II that covers item 6 of Anexo XXVIII: the company, its products and services, location and market, organization and roles, the current quoting and ordering process, the problem in that context, the sector, the area of intervention and the resident's position. Data that only the company can confirm SHALL be written without that data until the company confirms it.

#### Scenario: A reviewer checks chapter II against its rubric item
- **WHEN** a reviewer reads chapter II
- **THEN** it describes the company, its current process and the sector with cited sources
- **AND** it states the area of intervention and the resident's position, with the institution, the degree and the advisors.

#### Scenario: The company has not confirmed a fact
- **WHEN** chapter II needs a fact that only the company can give, such as its founding year or its written mission
- **THEN** the text states that the project sources do not record it
- **AND** the version with that fact is applied only after the company confirms it.

### Requirement: The registered title is not stated as confirmed without the internal advisor

Repository documents SHALL NOT state that the registered project title is kept with the multiplatform scope until the internal advisor confirms it. They SHALL state that it is pending that confirmation.

#### Scenario: A reader looks for the title status
- **WHEN** a reader checks the decisions, the guides, the thesis plan or chapter I
- **THEN** each one says that keeping the registered title is pending the internal advisor's confirmation
- **AND** none says that it is already confirmed.
