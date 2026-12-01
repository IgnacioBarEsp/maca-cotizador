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

## ADDED Requirements

### Requirement: Long lists keep their action in view

A list of more than four rows in the client file history or in «Precios y descuentos» SHALL show its first three rows followed by a «Ver …» row that expands the rest in place. The add action SHALL follow that row. A list of four rows or fewer SHALL show every row. In «Precios y descuentos» the list SHALL expand by itself whenever a row is added, inserted by the calculator, selected, edited or restored beyond the first three, so that no hidden row is ever edited. The Clientes list SHALL NOT be cut, and its add action SHALL sit in the title row.

#### Scenario: A long client history
- **WHEN** a fictitious client file has nine history entries
- **THEN** the file shows the three most recent entries, a «Ver sus 9 ramos ›» row and the «+» below it, and tapping that row shows all nine entries in place.

#### Scenario: Many workshop prices
- **WHEN** the price list holds seven prices
- **THEN** «Precios y descuentos» shows the base and the next two prices, a «Ver tus 7 precios ›» row, then «+» and «Calcular porcentaje ›».

#### Scenario: A calculated price lands beyond the visible rows
- **WHEN** the list is collapsed and the calculator inserts a price at the fifth position
- **THEN** the list is expanded and the inserted row is visible and highlighted.

#### Scenario: Four rows or fewer
- **WHEN** a list holds four rows
- **THEN** all four rows are visible and no «Ver …» row appears.

#### Scenario: Adding a client from a long list
- **WHEN** the Clientes list holds more people than fit on screen
- **THEN** the add action is reachable in the title row without scrolling.
