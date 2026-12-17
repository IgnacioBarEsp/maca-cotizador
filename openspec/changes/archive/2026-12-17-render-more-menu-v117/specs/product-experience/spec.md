## ADDED Requirements

### Requirement: Present the v1.17 More menu

The application SHALL render the approved More menu in reference order, reflecting account permissions and available actions. Each enabled destination SHALL request exactly one navigation action from its host. When focused, a row SHALL expose its title and current subtitle to assistive technology.

Only for P-89, the approved v1.17 heading «Más» in `More117.tsx` and the exact bin subtitle «Recuperar registros y pedidos cancelados» in `moreMenu117.ts` SHALL take precedence over the older Quoting first and Florist language restrictions. This exception does not change the old navigation or permit other text or files.

#### Scenario: Open the menu without management rights
- **WHEN** the user lacks management rights and the host makes no bin available
- **THEN** neither management nor bin appears and the menu discloses no pending request count.

#### Scenario: Manage the workshop
- **WHEN** the host grants management rights and reports requests or makes the bin available
- **THEN** the menu reflects the permitted destinations in order and uses the correct request number and grammatical form.

#### Scenario: Reach a destination
- **WHEN** an operator selects a row by pointer or keyboard
- **THEN** it requests the matching destination once and the account row shows the current display name or the entry action.

#### Scenario: Find the Android download
- **WHEN** the operator selects Android after Help
- **THEN** the existing production lookup runs on demand and offers recovery after failure.
