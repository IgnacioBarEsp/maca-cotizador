## ADDED Requirements

### Requirement: Chapter III presents the theoretical foundations and every tool with its source

The thesis SHALL include a chapter III that covers item 10 of Anexo XXVIII: the foundations of the system and each chosen tool with what it is, its origin when a verified source supports it, and why it was chosen, with the versions taken from the product manifests.

#### Scenario: A reviewer checks a tool in chapter III
- **WHEN** a reviewer reads the section of a tool in chapter III
- **THEN** it states what the tool is and why the project chose it, citing the decision or the ADR section that supports the choice
- **AND** its version in Table 3.1 matches the product `package.json`.

### Requirement: The theoretical framework neither reproduces company data nor claims legal compliance

Chapter III SHALL NOT reproduce the company's reference factors, prices or recipes, and SHALL NOT state that the system complies with the personal data protection law; it SHALL present the project decisions only as technical support for the principles of that law.

#### Scenario: A reader looks for the company's factors or a compliance claim
- **WHEN** a reader searches chapter III for the reference factors or for a statement of legal compliance
- **THEN** the factors are referred to only through the decision that records them
- **AND** the data protection section cites the articles it paraphrases without claiming compliance.
