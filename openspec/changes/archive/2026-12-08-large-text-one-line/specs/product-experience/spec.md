## ADDED Requirements

### Requirement: Enlarged text keeps every word whole

When the florist enlarges the text of the phone or the browser, the bottom tabs, the ways to quote on the «Cotizar» home, the total of the quote preview and the «Catálogo» title SHALL never split a word across two lines or push it off the screen:
- the five bottom tabs SHALL keep their icon and their name on one line, and the name SHALL grow at most to 1.2 times its size;
- from 150 % text, each way to quote SHALL put its photo above its title, and the title SHALL take the full width;
- from 150 % text, the preview total SHALL stack «Total», the price and the validity, and the price SHALL grow at most to 1.2 times its size so a five-digit total stays on one line;
- the «Catálogo» title SHALL grow at most to 1.5 times its size so it stays on one line beside «+»;
- with standard text, these screens SHALL look as they did before.

#### Scenario: 200 % text on a small phone
- **WHEN** the florist sets text to 200 % on a 320 × 560 or a 360 × 800 screen
- **THEN** no word of the bottom tabs, the ways to quote, the preview total or the «Catálogo» title splits across lines or leaves the screen
- **AND** every tab measures at least 48 px, a five-digit total stays inside the gold total, and the «Catálogo» grid keeps at least 45 % of the screen height.

#### Scenario: Standard text
- **WHEN** the text is at its standard size
- **THEN** each way to quote keeps its photo beside its title
- **AND** the total keeps «Total» and the validity before the price.

#### Scenario: A screen drifts back to breaking words
- **WHEN** a change removes the 1.2 cap of the tabs or of the price, the stacking of the ways or of the total, or the 1.5 cap of the «Catálogo» title
- **THEN** `designContract.test.ts` fails before the change can close.
