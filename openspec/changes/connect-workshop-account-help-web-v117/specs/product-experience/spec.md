## ADDED Requirements

### Requirement: Open my account on the web

The workshop SHALL open Mi cuenta from its row in Más and from the account icon of the header, and SHALL show the sign-in and sign-up forms without an account or the person's name, role, limits and account actions with an account, using the authorized account texts.

#### Scenario: Open without an account

- **WHEN** a person without an account opens Mi cuenta
- **THEN** the screen offers Iniciar sesión and Crear cuenta, and while one form is open it shows only that form

#### Scenario: Open with an account

- **WHEN** a signed-in florist opens Mi cuenta from Más or from the header
- **THEN** the screen shows her name, her role and limits, Guardado, Cambiar contraseña, Cambiar de cuenta, Cerrar sesión and, last and apart, Borrar mi cuenta

#### Scenario: A collaborator reaches Personas

- **WHEN** a florist who is not an administrator opens the Personas destination
- **THEN** the screen shows Mi cuenta and no account of another person

### Requirement: Sign in or create an account without losing local work

Signing in or creating an account from Mi cuenta SHALL follow the rules of the v1.17 entry and SHALL not erase work done without an account or work of another account unless the person chooses it.

#### Scenario: Request an account

- **WHEN** a person sends Crear cuenta with a valid new password
- **THEN** the screen says that an administrator approves the account and shows no workshop data until the account is approved

#### Scenario: Sign in with local work

- **WHEN** a person signs in on a browser with work done without an account
- **THEN** the window offers Llevarlo a mi cuenta first, Seguir sin cuenta, and Borrar de este teléfono y entrar last, and nothing is erased before a choice

#### Scenario: An account without access signs in

- **WHEN** an account that is pending or without access signs in
- **THEN** the screen says it has no access to this workshop yet or anymore and shows no workshop data

### Requirement: Sign out and delete my account safely

Cerrar sesión and Borrar mi cuenta SHALL say what happens to unsent work on this browser, SHALL ask before acting, and SHALL leave no data of the previous account on screen.

#### Scenario: Sign out with unsent changes

- **WHEN** a florist with two unsent changes chooses Cerrar sesión
- **THEN** the confirmation says that 2 unsent changes stay set aside on this browser until she signs in again, and nothing is erased

#### Scenario: Delete the account

- **WHEN** a florist chooses Borrar mi cuenta
- **THEN** a sheet asks for her password, says what is lost and that it cannot be undone, and Conservar mi cuenta closes it without changes

#### Scenario: The last administrator tries to delete her account

- **WHEN** the only administrator of the workshop confirms Borrar mi cuenta
- **THEN** the server refuses before deleting anything and the screen says the workshop needs at least one administrator

#### Scenario: Leave or switch the account

- **WHEN** the session signs out, switches account, deletes the account or is revoked
- **THEN** no data of the previous account remains on screen

### Requirement: Open help and the walkthrough

Ayuda y recorrido SHALL let a florist replay the welcome, read where her work is kept, check that everything saves, and read the installed version taken from app.json.

#### Scenario: Replay the welcome

- **WHEN** the florist chooses Volver a ver la bienvenida
- **THEN** the v1.17 entry opens with a way back to the workshop and her session stays as it was

#### Scenario: Read the version

- **WHEN** the florist opens Ayuda y recorrido on the web
- **THEN** the screen shows the version of app.json and the platform, and that version matches package.json
