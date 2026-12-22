## MODIFIED Requirements

### Requirement: A reading width on wide screens

On a screen wider than 720 px, the app without the workshop web flags SHALL keep its content in a centered column of at most 720 px. Below 1024 px the tab bar SHALL stay at the bottom of that column. From 1024 px the four tabs SHALL leave the bottom and SHALL become a 168 px vertical rail to the left of the column, drawn before the screen so the keyboard reaches it first; the column SHALL keep at least 208 px on its left and 24 px on its right, and SHALL be centered from 1160 px. A phone at 360 px SHALL look as before.

#### Scenario: A computer at 1280 × 800

- **WHEN** the florist opens MACA in a 1280 × 800 browser window
- **THEN** the content measures 720 px and is centered on cream, and the four tabs stand one under the other to its left, each at least 48 px tall, at least 24 px from the column.

#### Scenario: A phone and a tablet keep the bar

- **WHEN** the florist opens MACA at 360 × 800 or at 768 px wide
- **THEN** the four tabs stay in one row at the bottom, as before.
