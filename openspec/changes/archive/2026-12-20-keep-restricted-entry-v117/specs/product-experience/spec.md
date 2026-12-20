## ADDED Requirements

### Requirement: Recuperación dentro de la entrada web v1.17

El taller web v1.17 SHALL mostrar su entrada correspondiente cuando la cuenta requiera credencial, actualización o acceso restablecido y mantener intactos los pendientes mientras se intenta recuperar.

#### Scenario: Reingresar con pendientes

- **WHEN** la cuenta requiere contraseña o no tiene credencial
- **THEN** se puede reingresar con la misma cuenta en la entrada v1.17 y el trabajo pendiente se conserva

#### Scenario: Necesitar una versión compatible

- **WHEN** el taller responde que hace falta una actualización
- **THEN** presenta una acción web de actualización y conserva la cola local

#### Scenario: Revocación

- **WHEN** se revoca el dispositivo o la cuenta
- **THEN** se distingue reingreso de retiro de acceso y no se abre el taller sin la autorización que corresponda
