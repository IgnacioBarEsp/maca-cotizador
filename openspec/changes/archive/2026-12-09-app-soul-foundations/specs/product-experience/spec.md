## ADDED Requirements

### Requirement: The app keeps the house details on every screen

Every screen of the app SHALL follow the same small rules of the house:
- a figure SHALL never stay alone on the second line, apart from its unit or from the word that introduces it («ganas $216», «10 tallos»);
- every visible date SHALL use one form, «8 de diciembre», adding the year only when it is not the current one. Times SHALL read «11:17 p. m.». No visible text SHALL show an ISO date;
- the text of rows, disclosures and in-place confirmations SHALL start at the 20 px margin of the screen;
- every value edited in place SHALL use one underline, the same while reading and while editing, with the pencil right after the text;
- no label SHALL use spaced capitals;
- the app SHALL use «» quotes, the singular with the figure 1, and a back label equal to the title of the previous screen.

#### Scenario: Twin rows in Precios
- **WHEN** «Precios y descuentos» lists three levels on a 360 × 800 screen
- **THEN** no «ganas» amount stays alone on a second line
- **AND** the three rows measure the same height.

#### Scenario: Dates in an order
- **WHEN** the florist opens an order delivered on 8 December of the current year with a payment recorded at 23:17
- **THEN** the detail, the payment history and the delivery read «8 de diciembre» and «11:17 p. m.»
- **AND** no visible text matches an ISO date.

#### Scenario: A screen drifts back
- **WHEN** a change brings back an ISO date in visible text, a spaced-capitals label, a normal space between «ganas» and «$», or the name «Pasar a producción»
- **THEN** `designContract.test.ts` or `vocabulary.test.ts` fails before the change can close.

### Requirement: The gold bow reads as a bow

The gold bow of the house SHALL be the redesigned drawing that Ignacio chose on 2026-12-09: a knot in the centre, two loops with their fold and two tails with a V cut. The app SHALL draw it with the same stroke width and gold as before, at its four sizes (22, 28, 36 and 51 px), under titles, beside a converted order, at the end of the progress ribbon and in «Clienta de casa». When the bow ties itself, it SHALL be drawn complete.

#### Scenario: The bow beside a new order
- **WHEN** a quote becomes an order and its bow ties itself at 36 px
- **THEN** the whole redesigned bow is drawn, with knot, loops and tails
- **AND** the stroke width and the gold match the other gold drawings.

## MODIFIED Requirements

### Requirement: Ajustes explains itself with real data

The «Ajustes» home SHALL list «Precios y descuentos», «Reglas de tus cotizaciones», «Preferencias», «Tu cuenta y este teléfono» and «Ayuda». Each entry except «Ayuda» SHALL show a real workshop or phone datum. «Ayuda» SHALL show its name. «Precios y descuentos» SHALL show the principal factor with «sobre tu costo» and, when a catalog bouquet can be computed, its cost and sale price. Validity days and deposit percent SHALL be shown and edited in «Reglas de tus cotizaciones».

#### Scenario: Reading what prices do
- **WHEN** a catalog bouquet costs $200 under the factor and the base is × 2.5
- **THEN** the entry shows «Te cuesta $200, lo vendes en $500» and «× 2.5» with «sobre tu costo».

#### Scenario: Catalog without a priced bouquet
- **WHEN** no bouquet of the catalog has a computable price
- **THEN** the entry shows the base factor without a sample amount.

#### Scenario: Changing the deposit
- **WHEN** the florist changes the deposit percent in «Reglas de tus cotizaciones» and saves
- **THEN** new quotes and the «Reglas de tus cotizaciones» entry use the new percent.
