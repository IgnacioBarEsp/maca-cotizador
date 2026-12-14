## ADDED Requirements

### Requirement: Quote a special bouquet

«Ramo especial» SHALL list every active material with a search box. What was picked when the screen opened or the search last changed SHALL come first, in the order it was picked, and no row SHALL change place while the florist taps − or +; each row SHALL show its name, its price per unit and − and + controls, aligned with the title and the search box. From 150 % text, − amount + SHALL go under the name and its price, and no name or unit SHALL be cut or broken inside a word. Pressing − at the lowest quantity SHALL leave the material out of the recipe and the sum, and + SHALL bring it back in its place. An amount typed in the box SHALL count as it reads, also below 1 («0.5», «.5»), and an amount of 0 SHALL count for nothing. A box showing an amount that cannot count (more than 7 decimals, more than 9 digits, letters) SHALL be marked as the quote editor marks it. A footer SHALL add up the 100 % price of the picks with the same numbers as the quote editor, at season prices when the draft it reopens uses them, and «Seguir» SHALL stay disabled until at least one material is picked.

When «Ramo especial» opens from «Por presupuesto» through «Armar uno desde cero», the amount SHALL travel with it and the footer SHALL say «Quedan $X», «Justo en $X» or «Te pasas $X». «Seguir» SHALL open the quote editor with a draft whose `entry` is `cero`, with no bouquet, titled «Ramo especial» and linked to the 100 % price; the amount, when there is one, SHALL be saved as `budgetCents`. Back from the editor SHALL return to «Ramo especial» showing what the draft holds. «Seguir» again SHALL reopen the same draft: unchanged, with its price and client; with other flowers, with its recipe updated and its price following the editor's rule for a recipe change. A flower added then SHALL take the season price when the draft uses season prices, and a flower the editor counts by package SHALL keep that line. A flower the editor holds in more than one line by unit SHALL show as one row with their sum; its lines SHALL stay as they are while its amount does not change, and a new amount SHALL leave it in one line. In «Por presupuesto», picking the same bouquet and size with the same amount SHALL reopen its draft, and another bouquet SHALL open a new one.

The card of a special bouquet SHALL carry, as its description, one line per flower, mix or foliage with its quantity and unit, and SHALL NOT show costs, prices per unit or supplies. The florist SHALL be able to change that list before sending; a change in the recipe SHALL rebuild it. The list SHALL fit the 500-character description limit. Sending, or «Ya la mandé», SHALL leave the quote waiting for an answer and SHALL store as its description exactly the list the card showed.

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

#### Scenario: Sending a special bouquet
- **WHEN** the florist sends the card of a special bouquet, with the list as generated or as she wrote it
- **THEN** the quote is waiting for an answer
- **AND** its stored description is that list.

#### Scenario: Half a meter
- **WHEN** the florist types «0.5» or «.5» in the box of a ribbon sold by the meter
- **THEN** the box keeps what she typed and the footer adds half a meter.

#### Scenario: Nothing picked
- **WHEN** no material is picked
- **THEN** «Seguir» is disabled and no draft is created.

#### Scenario: Tapping + twice on the same spot
- **WHEN** the florist taps + twice on the same spot of a flower that was not picked
- **THEN** that flower has 2 and no row changed place
- **AND** the picked flowers come first only after the search changes or the screen opens again.

#### Scenario: Back from the editor and «Seguir» again
- **WHEN** the florist writes a price in the editor, goes back saving the draft and taps «Seguir» without changing the flowers
- **THEN** the same draft opens with that price
- **AND WHEN** she changes the flowers first
- **THEN** the same draft opens with the new recipe and the written price kept.

#### Scenario: A flower in two lines of the editor
- **WHEN** the editor holds 2 roses in one line and 3 in another and the florist goes back to «Ramo especial»
- **THEN** the rose row shows 5
- **AND WHEN** she adds another flower and taps «Seguir»
- **THEN** the draft still holds 2 and 3 roses
- **AND WHEN** she taps + on the roses instead
- **THEN** the footer adds one rose and the draft holds 6 roses in one line.

#### Scenario: Season prices in the draft
- **WHEN** the draft that «Seguir» reopens uses season prices
- **THEN** the footer and «Quedan $X» or «Te pasas $X» count the season prices, as the editor does.

#### Scenario: An amount that cannot count
- **WHEN** the florist types «1.23456789» or letters in a box
- **THEN** the box is marked and the amount does not count
- **AND** an empty box, 0 or «.» while typing are not marked.
