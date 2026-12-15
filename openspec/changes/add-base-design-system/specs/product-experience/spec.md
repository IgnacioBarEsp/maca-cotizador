## ADDED Requirements

### Requirement: Base design system with Day and Night tokens

The app SHALL provide a base design system under `src/ui/system/` with the final tokens of the external design lead: Day and Night colors, the two font families the app already loads, radii, spacing, heights and motion. Every text and semantic pair SHALL read at 4.5:1 and the field border at 3:1 in both schemes. Its button SHALL have primary, secondary and tertiary levels plus destructive, a disabled state at 38 % with its reason written below, and a busy state that blocks a second tap. Its sheet SHALL open through `sheet.tsx` with a handle, title, close button, veil and spring, and with reduced motion SHALL only fade for 120 ms. Its undo notice SHALL live 5 s. Its save indicator SHALL say only the closed list of the design lead, the same one the app uses: «Guardado»; «Por guardar · N solo aquí», also while retrying; «Sin conexión», with nothing waiting; «Sin conexión · N solo aquí»; «N por resolver», with «Sin conexión ·» in front without a connection; «Comprobando…»; and, without an account, «Solo en este teléfono». It SHALL NOT say «Guardado» without a connection nor while anything is only on the phone or waits to be resolved; the check mark SHALL belong only to «Guardado». Without a connection and with nothing waiting it SHALL say «Sin conexión» with the no-network icon, and its detail SHALL say «Todo lo anterior ya está en la cuenta. Lo nuevo se guardará en este teléfono hasta que vuelva la red.» No existing screen SHALL change in this change.

#### Scenario: Night scheme
- **WHEN** the system is in dark mode or the showcase asks for «Noche»
- **THEN** the primary button is ivory with dark text and every pill reads at 4.5:1 on its tinted background.

#### Scenario: Reduced motion
- **WHEN** the person asked the phone or MACA for less motion
- **THEN** the sheet and the notice appear with a 120 ms fade and no slide.

#### Scenario: Busy button
- **WHEN** a save is running
- **THEN** the button says «Registrando…», shows a spinner and a second tap does nothing.

### Requirement: Component showcase only in development and QA

The app SHALL open a showcase of the base system at `/vitrina` or `?vitrina` only when built in development or with `EXPO_PUBLIC_VITRINA=1`. The showcase SHALL show every component in its states, in Day and Night, at 100 % and 200 % text without anything leaving a 360 px screen. A production build SHALL NOT include it.

#### Scenario: Production build
- **WHEN** the web export runs without `__DEV__` and without `EXPO_PUBLIC_VITRINA=1`
- **THEN** `?vitrina` opens the normal app.

#### Scenario: Large text
- **WHEN** the showcase is captured at 360 × 800 with text at 200 %
- **THEN** no word is split across lines or pushed off the screen.
