## ADDED Requirements

### Requirement: Open my account on the web

The workshop SHALL open Mi cuenta from its row in Más and from the account icon of the header for an authorized session. It SHALL show the portrait, name, role, e-mail, bio and account actions for that session. The workshop SHALL keep its v1.17 entrance for a visitor without an authorized account.

#### Scenario: Open without an account

- **WHEN** a person without an account opens the production workshop
- **THEN** the entrance offers Iniciar sesión and Crear cuenta according to the current workshop policy and protects its account pages

#### Scenario: Open with an account

- **WHEN** a signed-in florist opens Mi cuenta from Más or from the header
- **THEN** the screen shows her photo or initial, her name, Administradora or Colaboradora, her e-mail and bio, Editar perfil, Cambiar de cuenta and Cerrar sesión, and after them Cambiar contraseña and Borrar mi cuenta

#### Scenario: A collaborator reads her permissions

- **WHEN** a collaborator opens Mis permisos
- **THEN** it says that she can quote, register clients and consult the workshop, and names what an administrator changes; an administrator does not see Mis permisos

#### Scenario: A collaborator reaches Personas

- **WHEN** a florist who is not an administrator opens the Personas destination
- **THEN** the screen shows Mi cuenta and no account of another person

### Requirement: Edit my profile

Editar perfil SHALL let a signed-in florist change only her own photo, name and bio, with a name of at most 36 characters not used by another active account of the workshop, a bio of at most 140 characters, and a photo cropped to 240 × 240 JPEG of at most 30 KB.

#### Scenario: Save the profile

- **WHEN** the florist picks a photo, writes a valid name and bio and chooses Guardar perfil
- **THEN** her own account stores them and the screen says Perfil guardado

#### Scenario: Photo that cannot be read

- **WHEN** the chosen file cannot be opened as an image or stays above 30 KB after cropping
- **THEN** the sheet says No se pudo abrir esa foto. Prueba otra. and nothing is saved

#### Scenario: Name already used

- **WHEN** the name is empty or equals the name of another active account of the workshop
- **THEN** the sheet says Escribe un nombre distinto. Puedes añadir un apellido. and nothing is saved

#### Scenario: Another account tries to change the profile

- **WHEN** a request tries to change the profile of a different account
- **THEN** the server refuses it and no profile changes

### Requirement: Erase profile data with the account or when access is removed

Deleting an account or removing a person SHALL erase her bio and photo at once, and a removed person's account row SHALL stay without access for 90 days and then be forgotten, as in #557.

#### Scenario: Delete the account erases profile data

- **WHEN** a florist deletes her own account
- **THEN** her account row, including her bio and photo, is erased

#### Scenario: Remove a person erases profile data at once

- **WHEN** an administrator removes a person who has a bio and photo
- **THEN** her bio and photo are erased at once and her account row stays without access for 90 days, as in #557

#### Scenario: Forget a removed account after 90 days

- **WHEN** 90 days pass after a person was removed
- **THEN** her account row is forgotten completely, as in #557

### Requirement: Sign in or create an account without losing local work

Signing in or creating an account from Mi cuenta SHALL follow the rules of the v1.17 entry and SHALL not erase work done without an account or work of another account unless the person chooses it.

#### Scenario: Request an account

- **WHEN** a person sends Crear cuenta with a valid new password
- **THEN** the screen says that an administrator reviews the request and shows no workshop data until the account is approved

#### Scenario: Sign in with local work

- **WHEN** a person signs in on a browser with work done without an account
- **THEN** the window offers Llevarlo a mi cuenta first, Seguir sin cuenta, and Borrar de este teléfono y entrar last, and nothing is erased before a choice

#### Scenario: An account without access signs in

- **WHEN** an account that is pending or without access signs in
- **THEN** the screen says it has no access to this workshop yet or anymore and shows no workshop data; an account without access that was linked on this phone can delete itself with its password through the confirmation sheet, while one that never linked (no saved e-mail and uid) only sees Cerrar sesión

### Requirement: Sign out and delete my account safely

Cerrar sesión and Borrar mi cuenta SHALL say what happens to unsent work on this browser, SHALL ask before acting, and SHALL leave no data of the previous account on screen.

#### Scenario: Sign out with unsent changes

- **WHEN** a florist with two unsent changes chooses Cerrar sesión
- **THEN** the confirmation says that 2 unsent changes stay set aside on this phone until she signs in again, and nothing is erased

#### Scenario: Delete the account

- **WHEN** a florist chooses Borrar mi cuenta, from Mi cuenta or from the without-access screen if she was linked on this phone
- **THEN** a sheet asks for her password, says what is lost and that it cannot be undone, and Conservar mi cuenta closes it without changes

#### Scenario: The last administrator tries to delete her account

- **WHEN** the only administrator of the workshop confirms Borrar mi cuenta
- **THEN** the server refuses before deleting anything and the screen says the workshop needs at least one administrator

#### Scenario: Leave or switch the account

- **WHEN** the session signs out, switches account, deletes the account or is revoked
- **THEN** no data of the previous account, photo included, remains on screen

### Requirement: Open help and the walkthrough

Ayuda y recorrido SHALL offer the v1.17 replays, the help topics without the demo simulators, real workshop values in the operating assumptions, the storage check and the installed version taken from app.json.

#### Scenario: Replay a walkthrough

- **WHEN** the florist chooses Recorrer el taller, Bienvenida or Cómo sale el precio under Volver a ver
- **THEN** that walkthrough opens with a way back and no workshop data changes

#### Scenario: Read the operating assumptions

- **WHEN** the florist opens Supuestos de operación
- **THEN** the deposit, lead time, shifts and periods shown are the ones saved in the workshop rules

#### Scenario: Keep the workshop sign-in boundary

- **WHEN** the production workshop requires an account and the person has no authorized session
- **THEN** the web stays at the v1.17 entrance and does not display guest tools for erasing local data or changing the workshop.

#### Scenario: Read the version

- **WHEN** the florist opens Ayuda y recorrido on the web
- **THEN** the screen shows the version of app.json and the platform, and that version matches package.json
