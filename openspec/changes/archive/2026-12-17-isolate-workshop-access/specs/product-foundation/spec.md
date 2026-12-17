## MODIFIED Requirements

### Requirement: Roles and permissions limit what an account changes

Each account SHALL be `admin` or `colaboradora`. An administrator SHALL change everything and manage people. A collaborator SHALL always quote and register clients, and SHALL change the catalog, prices and rules only with `catalogo`, and orders and payments only with `pedidos`. A change without permission SHALL be rejected with `sin_permiso` and the app SHALL say to ask an administrator in «Cuenta». Only the legacy entry point SHALL treat an allowlisted account without a role row as an administrator. The isolated workshop entry point SHALL require an allowlisted active account with an explicit valid role for access, including device linking and revocation.

#### Scenario: A collaborator without catalog permission edits a price

- **WHEN** a collaborator without `catalogo` pushes a change to a setting
- **THEN** the server rejects it with `sin_permiso` and nothing is saved.

## ADDED Requirements

### Requirement: Dedicated workshop access boundary

The isolated HTTP entry point SHALL bind one server-selected workshop to separate database and media resources. It SHALL reject unverified identities and shall never route by a client-selected workshop.

#### Scenario: Explicit membership and legacy compatibility
- **WHEN** an account is pending, has no active role or is not a member of the configured workshop
- **THEN** the isolated entry point cannot grant it a device or administrative access
- **AND** the legacy entry point retains its existing founder policy on separate resources

#### Scenario: Reject mismatched resources and recover
- **WHEN** either resource does not match the configured workshop or its binding cannot be verified
- **THEN** the isolated request fails without returning business data or issuing credentials
- **AND** matching bindings restore authorized access

#### Scenario: Separate two workshops and recheck revocations
- **WHEN** two workshops reuse business keys or a revoked device retries
- **THEN** each workshop sees only its own records and media and rejects the other credentials
- **AND** revocation prevents subsequent access and an implicit role cannot replace the last active administrator
