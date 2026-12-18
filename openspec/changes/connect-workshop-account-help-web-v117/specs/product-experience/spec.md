## ADDED Requirements

### Requirement: Open my account on the web

The workshop SHALL open Mi cuenta from its row in Más and from the account icon of the header, and SHALL show the v1.17 account screen: Sin cuenta with Iniciar sesión and Crear cuenta without an account, or the portrait, name, role, e-mail, bio and account actions with an account.

#### Scenario: Open without an account

- **WHEN** a person without an account opens Mi cuenta
- **THEN** the screen shows Sin cuenta, says that what she does stays on this phone, and offers Iniciar sesión and Crear cuenta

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
- **THEN** the screen says it has no access to this workshop yet or anymore, shows no workshop data, and an account without access can still delete itself with its password

### Requirement: Sign out and delete my account safely

Cerrar sesión and Borrar mi cuenta SHALL say what happens to unsent work on this browser, SHALL ask before acting, and SHALL leave no data of the previous account on screen.

#### Scenario: Sign out with unsent changes

- **WHEN** a florist with two unsent changes chooses Cerrar sesión
- **THEN** the confirmation says that 2 unsent changes stay set aside on this phone until she signs in again, and nothing is erased

#### Scenario: Delete the account

- **WHEN** a florist chooses Borrar mi cuenta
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

#### Scenario: Empty the space without an account

- **WHEN** a person without an account chooses Vaciar el espacio sin cuenta
- **THEN** a confirmation states what is erased from this phone, and nothing of any account is touched

#### Scenario: Read the version

- **WHEN** the florist opens Ayuda y recorrido on the web
- **THEN** the screen shows the version of app.json and the platform, and that version matches package.json

### Requirement: Walk through the workshop tabs

Recorrer el taller SHALL open a modal dialog that walks through the four tabs in the order Cotizar, Agenda, Clientes and Más, SHALL switch the app to the tab of each step, and SHALL change no workshop data.

#### Scenario: Read a step

- **WHEN** the florist chooses Recorrer el taller under Volver a ver
- **THEN** a modal dialog opens on step 1 with the small text Recorrido · 1 de 4, the title Cotizar and the text Elige un ramo o empieza desde cero. En Más puedes añadir tus insumos., the app shows Cotizar behind it, and the focus moves to the title

#### Scenario: Step texts

- **WHEN** the florist reaches steps 2, 3 and 4
- **THEN** step 2 is Agenda with Busca por folio, encargo, fecha o cliente. Abre un pedido para cobrar o entregar., step 3 is Clientes with Busca por nombre o teléfono. Desde la ficha puedes cotizar., step 4 is Más with Abre Compras para ver qué falta en el taller. Aquí también encuentras Mi página y Ayuda., and each step shows Recorrido · N de 4 with its own number

#### Scenario: Move between steps

- **WHEN** a step is shown
- **THEN** the main button says Siguiente · followed by the next tab, and Terminar on the last step; Atrás appears on every step but the first; Omitir appears on every step but the last; and Siguiente and Atrás switch the app to the tab of the step they open

#### Scenario: Leave the walkthrough

- **WHEN** the florist chooses Terminar or Omitir, or presses Escape on any step
- **THEN** the dialog closes, the app returns to Más with Ayuda y recorrido open and the focus on Recorrer el taller, no workshop data changes, and nothing she was writing in a tab is discarded

### Requirement: Show how the price comes out

Cómo sale el precio SHALL open a modal with a bouquet from the workshop catalog whose cost has nothing pending review, its cost and each saved reference price with what she gains or loses, and SHALL change no workshop data.

#### Scenario: Read the example

- **WHEN** the florist opens Cómo sale el precio and the catalog has a bouquet whose cost has nothing pending review
- **THEN** the modal shows that bouquet's photo, its name and Costo $X, and under it every reference price saved in the workshop rules with its name, its amount and the line Ganas $Y, or Pierdes $Y when that price is below the cost

#### Scenario: Another bouquet

- **WHEN** the florist chooses Otro ramo
- **THEN** the example moves to the next of the first five bouquets of the catalog with a reviewed cost and after the fifth returns to the first; with a single such bouquet Otro ramo is not shown

#### Scenario: No reviewed cost

- **WHEN** no bouquet of the catalog has a cost with nothing pending review
- **THEN** the modal says Revisa primero los insumos de tus ramos. and shows no amount

#### Scenario: Close the example

- **WHEN** the florist chooses Entendido or presses Escape
- **THEN** the modal closes, the focus returns to the row that opened it, and no bouquet, cost or rule changes

#### Scenario: The row in Cotizar

- **WHEN** the florist opens Cotizar on a phone where she has not yet closed Cómo sale el precio with Entendido
- **THEN** Cotizar shows the row Cómo sale el precio · Un ejemplo con tus ramos, which opens the same modal; after Entendido, from that row or from Ayuda y recorrido, the row is no longer shown on that phone

### Requirement: Replay the welcome with the existing entry

Bienvenida under Volver a ver SHALL reopen the welcome that the deployment already uses: the v1.17 entry on the web workshop and the first-run welcome elsewhere, with a way back and without signing out.

#### Scenario: Replay the welcome on the web

- **WHEN** a signed-in florist, or a person without an account where entry without an account is allowed, chooses Bienvenida on the web v1.17 workshop
- **THEN** the v1.17 entry opens with Volver al taller, which returns to the app with the same session, and no workshop data changes
