## ADDED Requirements

### Requirement: The editor names what it shows before sending

The quote editor SHALL show, next to each percentage price other than 100 %, its distance from the full price («−31 %» for «al 69 %», «+20 %» for «al 120 %»). The foot action that opens the preview SHALL read «Ver la cotización para enviar». The «Para» row without a client SHALL read «Elige a la clienta» and carry a chevron that points down while closed and up while open.

#### Scenario: A discounted price

- **WHEN** the workshop rule has the prices «100 %» and «69 %»
- **THEN** the editor shows «al 69 %» followed by «−31 %» in the secondary tone, and «al 100 %» without a distance.

#### Scenario: Opening the preview

- **WHEN** the florist taps «Ver la cotización para enviar» without an assigned client
- **THEN** the «Para» row, which read «Elige a la clienta», opens the client search as before.
