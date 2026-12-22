## ADDED Requirements

### Requirement: Signing in never erases work done without an account unasked

On the app without the workshop web flags, when a phone without an account holds unsent work and the florist signs in, the app SHALL NOT link, retire the engine or clear the local database until she confirms it, and SHALL name what would be erased in her words. Without unsent work, signing in SHALL proceed as before.

#### Scenario: She signs in with work done without an account

- **WHEN** a phone without an account holds 1 unsent client and the florist taps «Entrar con mi cuenta»
- **THEN** a sheet names that client, offers «Seguir sin cuenta» and «Borrar de este teléfono y entrar», and no link request is sent.

#### Scenario: She keeps working without an account

- **WHEN** she chooses «Seguir sin cuenta»
- **THEN** the sheet closes and every record and pending change stays on the phone.

#### Scenario: She confirms the erase

- **WHEN** she chooses «Borrar de este teléfono y entrar»
- **THEN** the phone links, clears what was done without an account and shows the account's data.

#### Scenario: Nothing waits on the phone

- **WHEN** a phone without an account has no unsent work and she signs in
- **THEN** it links without asking.
