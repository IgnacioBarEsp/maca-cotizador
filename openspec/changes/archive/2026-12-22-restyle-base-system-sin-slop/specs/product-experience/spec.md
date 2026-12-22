## MODIFIED Requirements

### Requirement: Base design system with Day and Night tokens

The app SHALL provide a base design system under `src/ui/system/` with the final tokens of the external design lead: Day and Night colors, the font families the app loads, radii, spacing, heights and motion. Since P-53 the sans SHALL be Libre Franklin in 400, 500 and 600 (SIL OFL 1.1) instead of Plus Jakarta Sans, the 700 weight SHALL NOT be loaded, and Libre Caslon Text 400 SHALL stay for titles, the label of a filled button and a figure that stands alone (money, «× 2.60» and the agenda hour column); a figure inside a text SHALL use the letter of that text. Radii SHALL be 24 for a sheet, 16 for a card and 4 for a control. Every text and semantic pair SHALL read at 4.5:1 and the field border and the rule at 3:1 in both schemes. Money figures SHALL use the `figure` color and the word next to them SHALL carry the meaning in color. Its button SHALL have primary, secondary and tertiary levels plus destructive: the filled label in serif 17/22, the secondary as ink text with a 1 px rule below and no outline, a disabled state with the tonal fill, a readable label and its reason written below instead of 38 % opacity, and a busy state that blocks a second tap. Its sheet SHALL open through `sheet.tsx` with a handle, title, close button, veil and spring, and with reduced motion SHALL only fade for 120 ms. Its undo notice SHALL live 5 s. Its save indicator SHALL say only the closed list of the design lead, the same one the app uses: «Guardado»; «Por guardar · N solo aquí», also while retrying; «Sin conexión», with nothing waiting; «Sin conexión · N solo aquí»; «N por resolver», with «Sin conexión ·» in front without a connection; «Comprobando…»; and, without an account, «Solo en este teléfono». Each text SHALL be a stroke glyph and words with no background, capsule or dot, and no glyph of the indicator SHALL be a circle. It SHALL NOT say «Guardado» without a connection nor while anything is only on the phone or waits to be resolved; the check mark SHALL belong only to «Guardado». Without a connection and with nothing waiting it SHALL say «Sin conexión» with the no-network icon, and its detail SHALL say «Todo lo anterior ya está en la cuenta. Lo nuevo se guardará en este teléfono hasta que vuelva la red.» The order state SHALL be a 16 px circle that fills by quarters (dashed when cancelled) next to the word in ink, with no pill. Restyling the system SHALL NOT change any text, order, state or timing.

#### Scenario: Night scheme
- **WHEN** the system is in dark mode or the showcase asks for «Noche»
- **THEN** the primary button is ivory with dark text and every state, money word and indicator text reads at 4.5:1 on its background.

#### Scenario: Reduced motion
- **WHEN** the person asked the phone or MACA for less motion
- **THEN** the sheet and the notice appear with a 120 ms fade and no slide, and the shadow of a pressed filled button does not animate.

#### Scenario: Busy button
- **WHEN** a save is running
- **THEN** the button says «Registrando…», shows a spinner and a second tap does nothing.

#### Scenario: Disabled button
- **WHEN** an action cannot be done yet
- **THEN** the button keeps its full-contrast label on the tonal fill, is not translucent and shows its reason below.

## ADDED Requirements

### Requirement: Paper with light and depth only on what floats

The base system SHALL draw the screen background as paper: a slight vertical gradient and a fixed grain that never moves. Only what floats over the content (sheet, bottom bar, action footer, filled button and bouquet photo) SHALL carry a shadow, tinted with ink and lit from above; content (cards, rows and fields) SHALL NOT carry a shadow. In the Night scheme nothing SHALL carry a shadow nor rise in tone; what floats SHALL keep its surface and add a 1 px rule on top. The same look SHALL render on Android and on the web.

#### Scenario: Day paper
- **WHEN** a screen of the base system is shown in the Day scheme
- **THEN** its background goes from #F9F6F0 to #F0EADF with a fixed grain and the action footer casts a soft ink shadow upwards.

#### Scenario: Night without shadows
- **WHEN** the same screen is shown in the Night scheme
- **THEN** no element has a shadow and the footer, the bar and the sheet are separated by a 1 px rule.
