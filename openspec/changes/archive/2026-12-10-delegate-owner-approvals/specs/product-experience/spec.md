## MODIFIED Requirements

### Requirement: Visual ground truth

Every product screen SHALL follow the design system in `docs/residencia/ux/08-protocolo-de-diseno.md` (#216). The deck given to MACA, the alpha prototype and direction B (D-045, D-046) are its antecedent and are no longer compared screen by screen. Each change with screens SHALL include captures of its screens at 360 × 800 and its «Revisión visual» table, with the four questions answered and who chose the variant: Ignacio, or delegation with its gallery number (P-NN) in `docs/residencia/ux/11-galeria.md`, where Ignacio can swap it at any time (#227). The rules of 08 are a starting point: the best variant SHALL win, and the change SHALL justify every difference from 08.

#### Scenario: A change adds a screen
- **WHEN** a change with product screens reaches its archive gate
- **THEN** its evidence holds a capture of each new or changed screen and its «Revisión visual» table
- **AND** lists the differences from 08 with their reason.

#### Scenario: A variant is chosen by delegation
- **WHEN** a change with product screens records «Elegido por delegación» in its «Revisión visual» table
- **THEN** the archive gate passes only if the row names the gallery number P-NN of that screen
- **AND** the gallery shows the variants, the chosen one and the reason, so Ignacio can swap it later.
