## ADDED Requirements

### Requirement: Accounts are requested in the app and approved by an administrator

The app SHALL let a person create an account with name, email and password and ask for access. The server SHALL keep the request pending and SHALL NOT link any device of a pending account. An administrator SHALL see how many requests wait and SHALL approve or reject each one. Approving SHALL let the account link a device; rejecting SHALL forget the request. The server SHALL keep at most 20 pending requests and SHALL forget a request after 30 days.

#### Scenario: Someone with the link creates an account

- **WHEN** a new account asks for access and then tries to link a device before an administrator approves it
- **THEN** the server answers `not_allowed` with `account: 'pending'` and the app says the account still waits for approval.

#### Scenario: An administrator approves a request

- **WHEN** an administrator approves a pending account with a role and permissions
- **THEN** the account can link a device and writes only what its permissions allow.

### Requirement: Roles and permissions limit what an account changes

Each account SHALL be `admin` or `colaboradora`. An administrator SHALL change everything and manage people. A collaborator SHALL always quote and register clients, and SHALL change the catalog, prices and rules only with `catalogo`, and orders and payments only with `pedidos`. A change without permission SHALL be rejected with `sin_permiso` and the app SHALL say to ask an administrator in «Cuenta». An account in the allowlist without a role row SHALL be an administrator.

#### Scenario: A collaborator without catalog permission edits a price

- **WHEN** a collaborator without `catalogo` pushes a change to a setting
- **THEN** the server rejects it with `sin_permiso` and nothing is saved.

### Requirement: The last administrator stays

The server SHALL NOT demote, remove or delete the last active administrator, even when two phones act at once.

#### Scenario: The only administrator tries to delete her account

- **WHEN** the only administrator asks to delete her account
- **THEN** the server answers with `account: 'last_admin'` and the app says to make someone else administrator first.

### Requirement: Signing out and deleting the account

«Cuenta» SHALL offer «Cerrar sesión», which keeps unsent work aside as an account switch does, and «Borrar mi cuenta», which asks for the password and a confirmation, makes the server forget the account and revoke its devices, clears that account's data on the phone and then deletes the sign-in. Removing a person's access SHALL revoke that person's devices.

#### Scenario: An administrator removes a helper

- **WHEN** an administrator removes a collaborator's access
- **THEN** the collaborator's phones receive `device_revoked` with `revoked: 'account'` on their next request.
