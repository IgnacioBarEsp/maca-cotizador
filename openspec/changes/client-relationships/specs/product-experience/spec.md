## MODIFIED Requirements

### Requirement: Reorganized screens avoid generic AI patterns

The reorganized screens SHALL follow `07-contrato-visual.md` and the anti-slop rules Ignacio approved for this redesign:
- they SHALL have at most one gold moment;
- they SHALL use no pills, chips, badges or eyebrows;
- they SHALL use no tracked capital labels;
- titles SHALL NOT end in a period;
- they SHALL use no negative letter spacing;
- they SHALL use no `rgba` shade of a brand color;
- dividers SHALL appear only in lists of four or more equal rows;
- no text SHALL be cut with «…».

The reorganized screens are the Ajustes home, «Preferencias», «Reglas de tus cotizaciones», «Ayuda», the Catálogo menu, the import wizard, the Clientes list and the client file. The Clientes list and client file SHALL be understandable without helper text, and their approved fictitious fixture SHALL contain at most 12 visible content elements at 360 × 800 and zero helper-text lines. The client name and note SHALL carry the thin editing underline, the bow SHALL be the file's only gold moment, and an automated contract test SHALL fail when one of these screens breaks a checkable rule.

#### Scenario: A reorganized screen drifts back to generic patterns
- **WHEN** a change adds `textTransform: 'uppercase'`, an eyebrow style, an `rgba(` literal or a negative `letterSpacing` to a reorganized screen
- **THEN** `designContract.test.ts` fails before the change can close.

#### Scenario: Clientes drifts back to quoting or order data
- **WHEN** a change adds a price, balance, folio, quote state, order state, card or pill to the Clientes list or client file
- **THEN** `designContract.test.ts` fails before the change can close.

#### Scenario: Comparing the settings reorganization with its approved prototype
- **WHEN** the Ajustes home, «Preferencias», «Reglas de tus cotizaciones», «Ayuda», the Catálogo menu or the import wizard is captured on the Galaxy S21 with fictitious data
- **THEN** it matches its approved prototype v4 screen in order, hierarchy and text, and the comparison is recorded in E-019.

#### Scenario: Comparing Clientes with its approved design
- **WHEN** the Clientes list and client file are captured on the Galaxy S21 and in Edge at 360 × 800 with fictitious data
- **THEN** the file matches the approved 134-A prototype in order, hierarchy and text
- **AND** the list matches approved alternative A: only the serif name and one relationship datum, with the client file's bow next to the datum of a «Clienta de casa»
- **AND** E-021 records the comparison and the 12-element, zero-helper-text, contrast and 48 px-target audit.

#### Scenario: A newcomer reads the client file
- **WHEN** a person who did not participate in the implementation looks at the fictitious client file for five seconds without prior instructions
- **THEN** she can identify what the underlined name and note do and what Escribir, Llamar and «+» do
- **AND** the observed result is recorded in E-021 without substituting an implementer's self-assessment for the test.
