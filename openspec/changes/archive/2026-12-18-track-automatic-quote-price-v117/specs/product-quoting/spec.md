## ADDED Requirements

### Requirement: Recalculate the v1.17 editor option price

The v1.17 editor price reader SHALL keep the pricing intent independent for each option and use the current recipe costs, with exact arithmetic before rounding to cents. It SHALL NOT persist a change.

#### Scenario: Recalculate a budget
- **WHEN** the recipe changes in automatic mode or the user returns to automatic pricing
- **THEN** the first regular price is capped at the budget only if the budget reaches the lowest regular price. Positive fractional costs and reference prices may round to zero. The exact total cost and final charge must remain positive even after a rule is reordered.

#### Scenario: Keep a selected rule
- **WHEN** a regular reference was selected and the rules change
- **THEN** the reader follows its identifier or blocks acceptance if that identifier no longer denotes an unambiguous regular reference.

#### Scenario: Respect a fixed amount
- **WHEN** the user fixes an amount or explicitly applies a discount or promotion
- **THEN** recalculation preserves the chosen cents and requires a reason for a discount, promotion or price below the regular minimum or the exact cost of lines without a factor.

#### Scenario: Stop on incomplete costs
- **WHEN** costs are pending, stale or invalid
- **THEN** the reader withholds acceptance and recalculates only with valid inputs.
