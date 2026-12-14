## MODIFIED Requirements

### Requirement: A reading width on wide screens

On a screen wider than 720 px the app SHALL keep its content in a centered column of at most 720 px. Below 1024 px the tab bar SHALL stay at the bottom of that column. From 1024 px the five tabs SHALL leave the bottom and SHALL become a 168 px vertical rail to the left of the column, drawn before the screen so the keyboard reaches it first; the column SHALL keep at least 208 px on its left and 24 px on its right, and SHALL be centered from 1160 px. A phone at 360 px SHALL look as before.

#### Scenario: A computer at 1280 × 800

- **WHEN** the florist opens MACA in a 1280 × 800 browser window
- **THEN** the content measures 720 px and is centered on cream, and the five tabs stand one under the other to its left, each at least 48 px tall, at least 24 px from the column.

#### Scenario: A phone and a tablet keep the bar

- **WHEN** the florist opens MACA at 360 × 800 or at 768 px wide
- **THEN** the five tabs stay in one row at the bottom, as before.

## ADDED Requirements

### Requirement: The house window fits the screen at any text size

The house window SHALL size itself with the text scale the platform reports, which on the web SHALL be read from the browser's text size and not from `fontScale`. It SHALL never be taller than the screen minus its margins; when its answers do not fit it SHALL scroll inside, and when it fits neither below nor above its control it SHALL open on the side with more room, pulled back inside the screen.

#### Scenario: Text at 200 % on the web

- **WHEN** the florist with the browser text at 200 % opens a house window at 360 × 800
- **THEN** the whole window lies inside the screen and every answer can be reached without cutting a button.
