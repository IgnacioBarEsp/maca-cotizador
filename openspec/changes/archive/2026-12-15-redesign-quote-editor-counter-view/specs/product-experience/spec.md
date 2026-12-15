## ADDED Requirements

### Requirement: Quote editor on the base system with a counter view

The quote editor SHALL be built from the base design system with the external design lead's chosen variant (P-50): a back bar with a «Mostrador» switch that has a written name, an identity card with the bouquet name and «Para: …» that opens the name and client sheet, the price as the hero amount field, a line «Te cuesta $X · ganas $Y» (a loss SHALL say «pierdes» in terracotta), the rule's tariffs as single-choice chips named by their real percentage with their price, the full recipe with each line's subtotal and a − and + stepper around a typed quantity, and an action footer with the figure, the gain or loss and «Ver para enviar». The counter view SHALL hide cost, gain, tariffs and season prices, SHALL say so in a band with «Mostrar», and SHALL show the deposit to reserve. The − of a line at one step SHALL remove the line with a 5 s «Deshacer». Until lote 7 the editor SHALL render in Day; Night SHALL only be reachable with `?tema=noche` in a development or QA build. The editor SHALL NOT write colors, radii or fonts by hand.

#### Scenario: Counter view
- **WHEN** the florist turns on «Mostrador»
- **THEN** the screen shows no cost, gain or tariff, the band says «Vista de mostrador · costo y ganancia ocultos» and the footer shows the deposit to reserve.

#### Scenario: Tariff chips with real percentages
- **WHEN** the rule has tariffs saved as «80 %» ×1.80 and «75 %» ×1.75 against ×2.60
- **THEN** the chips read «Al 100 %», «Al 69 %» and «Al 67 %» with their prices, and a typed price marks none.

#### Scenario: Remove a flower with undo
- **WHEN** the florist taps − on a line at its last step
- **THEN** the line leaves the recipe and a notice offers «Deshacer» for 5 s.

#### Scenario: Day until lote 7
- **WHEN** a production build opens the editor with `?tema=noche`
- **THEN** the editor renders in Day.

#### Scenario: Large text
- **WHEN** the editor is captured at 360 × 800 with text at 200 %
- **THEN** no word is split, no box leaves the screen, every control measures at least 48 and no text sits under a control of its own line.
