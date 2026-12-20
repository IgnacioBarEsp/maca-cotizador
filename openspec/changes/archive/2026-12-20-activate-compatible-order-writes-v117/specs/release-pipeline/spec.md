## ADDED Requirements

### Requirement: Activate compatible order writes only after the exact paused reader

La publicación del taller SHALL distinguir preparación p6 en pausa, activación explícita y publicación posterior activa. La reversión SHALL conservar un lector p6 que interprete las escrituras vigentes y SHALL dejar Presentaciones activa.

#### Scenario: Prepare the compatible order reader

- **WHEN** se publica la fase de preparación desde el taller vigente
- **THEN** la API y la web cargan p6 con las escrituras nuevas de pedidos pausadas y Presentaciones activa

#### Scenario: Activate against the exact paused reader

- **WHEN** se autoriza la activación y coinciden la versión exacta en servicio, su revisión de pedidos, su estado en pausa y el commit de origen del candidato
- **THEN** la nueva versión habilita las escrituras acordadas y la sonda verifica su Worker y exportación web exactos y el estado activo de Pedidos y Presentaciones

#### Scenario: Refuse an incompatible prior deployment

- **WHEN** el marcador, estado o ID de la versión previa falta, difiere o aparece repetido
- **THEN** el flujo se detiene antes de migrar o publicar

#### Scenario: Preserve the active contract after the cut

- **WHEN** ocurre una publicación habitual tras la activación
- **THEN** el flujo exige el escritor p6 activo previo y conserva Presentaciones y el contrato de pedidos activos

#### Scenario: Return to a compatible order reader

- **WHEN** la sonda del escritor falla
- **THEN** si falla la primera activación, se recupera el lector p6 exacto en pausa. Si falla una publicación habitual sin cambios de contrato, se recupera el escritor p6 activo anterior comprobado. Ambos conservan Presentaciones activa

#### Scenario: Refuse the retired presentation cut during p6

- **WHEN** se solicita usar las antiguas fases de corte de Presentaciones con el flujo que exporta p6
- **THEN** el flujo las rechaza antes de migrar o publicar y conserva los estados vigentes de Pedidos, Presentaciones y Seguimiento
