## ADDED Requirements

### Requirement: Quote a special bouquet

«Ramo especial» SHALL list every active material with a search box, the picked ones first in the order they were picked, and each row SHALL show its name, its price per unit and − and + controls. Pressing − at the lowest quantity SHALL remove the material from the picks. A footer SHALL add up the 100 % price of the picks with the same numbers as the quote editor, and «Seguir» SHALL stay disabled until at least one material is picked.

When «Ramo especial» opens from «Por presupuesto» through «Armar uno desde cero», the amount SHALL travel with it and the footer SHALL say «Quedan $X», «Justo en $X» or «Te pasas $X». «Seguir» SHALL open the quote editor with a draft whose `entry` is `cero`, with no bouquet, titled «Ramo especial» and linked to the 100 % price; the amount, when there is one, SHALL be saved as `budgetCents`. Back from the editor SHALL return to «Ramo especial» with the picks kept.

The card of a special bouquet SHALL carry, as its description, one line per flower, mix or foliage with its quantity and unit, and SHALL NOT show costs, prices per unit or supplies. The florist SHALL be able to change that list before sending; a change in the recipe SHALL rebuild it. The list SHALL fit the 500-character description limit.

#### Scenario: Picking flowers adds up the price
- **WHEN** the florist picks 2 stems of one flower, 1 stem of another, 1 sprig of foliage and 1 sheet of paper
- **THEN** the footer shows the 100 % price of those lines
- **AND** pressing − on the paper at 1 removes it and the footer goes down.

#### Scenario: From a budget
- **WHEN** the florist writes $300 in «Por presupuesto», no bouquet fits and she taps «Armar uno desde cero»
- **THEN** «Ramo especial» opens with «Quedan $300.00»
- **AND** as she picks flowers the footer says how much is left or «Te pasas» and the difference
- **AND** the editor says «Presupuesto $300.00» with the difference.

#### Scenario: The card does not show costs
- **WHEN** a special bouquet with flowers, foliage and paper reaches the card
- **THEN** the card lists the flowers and foliage with their quantities
- **AND** it shows no supplies, no costs and no price per unit
- **AND** the florist can change the list before sending.

#### Scenario: Nothing picked
- **WHEN** no material is picked
- **THEN** «Seguir» is disabled and no draft is created.
