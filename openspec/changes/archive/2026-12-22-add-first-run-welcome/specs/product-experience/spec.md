## ADDED Requirements

### Requirement: First-run welcome

On the app without the workshop web flags, MACA SHALL open on a welcome with the brand the first time it runs on a device without a linked account. From there, the florist SHALL be able to sign in with her account in place, with a way to show the password and a way to request a new-password link, or to continue without an account on that device only. After the welcome, the app SHALL land on «Hoy» with a single tip that goes away when she dismisses it or starts a quote from «Hoy». The welcome SHALL be reachable again from Ajustes › Ayuda. A device that already has a linked account SHALL NOT see the welcome.

#### Scenario: First opening without an account

- **WHEN** MACA opens for the first time on a device without a linked account
- **THEN** the welcome shows before the tabs, with «Entrar con mi cuenta» and «Usar sin cuenta, solo en este teléfono».

#### Scenario: Forgotten password

- **WHEN** the florist taps «Olvidé mi contraseña» and «Enviarme el enlace» with an e-mail
- **THEN** the app answers with the same message whether or not the e-mail has an account, and nothing on the device changes.

#### Scenario: The welcome only once

- **WHEN** the florist has left the welcome and opens MACA again
- **THEN** the app opens on the tabs without the welcome, and the tip shows only until it is dismissed.
