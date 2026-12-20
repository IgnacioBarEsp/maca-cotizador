## ADDED Requirements

### Requirement: Discard and restore a paired quote draft in place

La cotización web SHALL permitir descartar y deshacer el descarte del mismo borrador con revisiones vigentes. SHALL conservar su identidad y sus datos y proteger las cotizaciones enviadas, apartadas o cobradas.

#### Scenario: Discard a current paired draft

- **WHEN** la florista confirma el descarte desde Opciones de cotización y se acusa la operación
- **THEN** Mis cotizaciones omite ese borrador, conserva otros registros y enfoca Deshacer

#### Scenario: Undo the paired draft discard

- **WHEN** la florista activa Deshacer mientras el descarte corresponde a la revisión vigente y el servidor lo acusa
- **THEN** la misma ficha, folio, receta y fotos regresan con foco al resultado

#### Scenario: Refuse a stale or converted draft

- **WHEN** otra sesión convirtió la cotización, adelantó la revisión o revocó una sesión
- **THEN** el descarte o la recuperación se rechazan y conservan el registro vigente
