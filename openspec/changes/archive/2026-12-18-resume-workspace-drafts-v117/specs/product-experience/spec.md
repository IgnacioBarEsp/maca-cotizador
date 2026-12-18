## ADDED Requirements

### Requirement: Resume a private v1.17 proposal from Mis cotizaciones

The v1.17 workspace SHALL save a valid draft with the existing workshop writer, show the approved list after local confirmation and resume that exact proposal without disclosing another workshop's records.

#### Scenario: Save and resume
- **WHEN** a florist chooses Guardar y salir on a complete draft while offline
- **THEN** only a successful local write opens Mis cotizaciones with the saved proposal available to resume and no duplicate row.

#### Scenario: Search from home
- **WHEN** the florist opens Mis cotizaciones from Cotizar and searches or changes category
- **THEN** the approved heading, search, six categories, matching results or empty action and return path are available to keyboard users.

#### Scenario: Continue editing a draft
- **WHEN** the florist opens a saved pair and edits it again
- **THEN** the active option, recipes, prices, names, channel and job are recovered and the next save updates the same proposal.

#### Scenario: Refuse a failed save
- **WHEN** storage rejects the proposal or its base is stale
- **THEN** the editor retains the work and does not announce success.

#### Scenario: Invalidate a late response
- **WHEN** the workshop or session changes or the screen is locked before a read completes
- **THEN** no previous private draft or late selection appears in the new view.
