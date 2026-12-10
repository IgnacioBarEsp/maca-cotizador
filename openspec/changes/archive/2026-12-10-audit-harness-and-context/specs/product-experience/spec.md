## MODIFIED Requirements

### Requirement: Visual ground truth

Every product screen SHALL follow the design system in `docs/residencia/ux/08-protocolo-de-diseno.md` (#216). The deck given to MACA, the alpha prototype and direction B (D-045, D-046) are its antecedent and are no longer compared screen by screen. Each change with screens SHALL include captures of its screens at 360 × 800 and its «Revisión visual» table, with the four questions answered and Ignacio's choice, and SHALL justify every difference from 08.

#### Scenario: A change adds a screen
- **WHEN** a change with product screens reaches its archive gate
- **THEN** its evidence holds a capture of each new or changed screen and its «Revisión visual» table
- **AND** lists the differences from 08 with their reason.

### Requirement: Order screens follow the visual contract and the pilot boundary

Order screens SHALL use the shared `RecipeRow` and `Stepper` patterns where applicable, SHALL keep amounts and balances directly on the cream background without a filled panel or paper card, SHALL use the editorial serif for bouquet names and amounts, and SHALL keep one primary action per screen, as defined by `docs/residencia/ux/08-protocolo-de-diseno.md`. The design-contract test SHALL cover the order wizard, agenda, payments and receipt, and screenshots SHALL be checked against 08 on a Galaxy S21. The first pilot SHALL include own-quote conversion, counter sale, folio, named order states, payments and balance, receipt, `Hoy`/`Mañana` agenda and generic local alerts. Platform capture, expanded supplies summary, full configurable rules, daily summary and web-alert parity SHALL NOT be represented as pilot-ready without explicit dated scope approval.

#### Scenario: Order screens match the visual contract
- **WHEN** the order wizard, agenda, payment view or receipt is implemented
- **THEN** the shared visual-contract test covers it and the S21 evidence checks it against 08
- **AND** no generic form replaces the recipe-row pattern, and no `AmountPanel`, paper card or `color.softGold` panel comes back.

#### Scenario: Pilot scope gate
- **WHEN** release readiness is assessed for the pilot
- **THEN** counter sale, local generic alerts and the other minimum daily-loop capabilities are present
- **AND** post-pilot features remain clearly marked as gated until approval, owner and due date are recorded.
