## ADDED Requirements

### Requirement: Changing the password from «Cuenta»

On the app without the workshop web flags, with a linked account, «Cuenta» SHALL offer «Cambiar contraseña» beside «Cambiar de cuenta» and «Cerrar sesión». It SHALL open a full view with the current password, the new one and its repetition, each with «Ver» and «Ocultar». The app SHALL check the fields before sending, SHALL show each error under its field, SHALL show «Guardando…» while it works and, when done, SHALL return to «Cuenta» with the notice «Cambiaste tu contraseña.». Before changing anything it SHALL verify that the current password belongs to the account of this phone. The device credential SHALL stay as it is, so unsent changes keep going. The passwords SHALL never appear in notices, logs or evidence.

#### Scenario: Wrong current password
- **WHEN** the florist types a current password that is not correct
- **THEN** «Tu contraseña actual no es correcta.» shows under that field and nothing changes.

#### Scenario: The saved e-mail opens another account
- **WHEN** the e-mail saved on this phone now signs in to another account
- **THEN** the change stops before updating any password and asks to sign out and in again.

#### Scenario: Password changed
- **WHEN** the current password is right and the new one is valid
- **THEN** «Cuenta» opens with «Cambiaste tu contraseña.», and this phone keeps saving as before.

### Requirement: The privacy notice is reachable from «Cuenta»

«Cuenta» SHALL end with «Aviso de privacidad ↗», with or without a session, which opens the approved notice in the browser. The address SHALL come from the build as an https URL. Without one the entry SHALL NOT be drawn.

#### Scenario: Build without an approved address
- **WHEN** the build has no https privacy address
- **THEN** «Cuenta» shows no privacy entry.
