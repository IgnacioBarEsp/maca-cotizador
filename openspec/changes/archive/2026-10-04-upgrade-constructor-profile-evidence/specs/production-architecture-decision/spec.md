## MODIFIED Requirements

### Requirement: Evidence profiles declared before activation

The ADR SHALL declare which conditional evidence profiles apply to product work, together with their gates. A product change is a change that adds or modifies something that runs or is distributed for the business: product code, product dependencies, product configuration, schemas or migrations in code, server contracts, builds or deployments. A design-only change, such as a diagram, a data dictionary, acceptance criteria or a prototype that is not product code, SHALL NOT be treated as a product change. A product change touches a declared profile when the condition of the project profile catalog that excludes the whole profile is false for the change; narrower conditions, once a governed change adds them, only exempt specific validations or evidence of a declared profile. Every product change SHALL list each profile it touches in the surfaces of its readiness metadata, and its archive gate SHALL require the validations and the manual evidence of those profiles. A validation or an evidence item SHALL be marked not applicable only under a condition that the profile itself allows; when a profile needs a narrower condition, a governed change SHALL add it to the project profile catalog before it is used. Every change SHALL declare the documentation profile among its surfaces, so that the evidence the gate requires cannot be marked not applicable. Every change SHALL record a verified product-surface review in its readiness evidence, stating which declared profiles it touches and why the others do not apply. A declared profile SHALL become globally active only through a bounded change, after a published constructor version verifies evidence receipts for that profile and the profile has real evidence from product work. No product change SHALL be proposed before the migration change of issue #103 is archived and the issue is closed.

#### Scenario: A product change declares its product surfaces

- **WHEN** a product change is proposed after the migration
- **THEN** its readiness metadata lists each declared profile whose whole-profile exclusion condition is false for the change
- **AND** the archive gate fails while any validation or manual evidence of those profiles is missing, pending or skipped.

#### Scenario: A product change omits a product surface

- **WHEN** a product change touches a declared profile but does not list that profile in its surfaces
- **THEN** the independent adversarial review classifies the omission as a Blocker
- **AND** the change does not archive until the surface and its evidence are added.

#### Scenario: A change lacks the product-surface review

- **WHEN** a change reaches the archive gate without a verified product-surface review in its readiness evidence
- **THEN** the archive gate fails on the missing evidence.

#### Scenario: A change omits the documentation surface

- **WHEN** a change reaches the archive gate without the documentation profile among its surfaces
- **THEN** the residency check of the archive gate fails.

#### Scenario: A design-only change

- **WHEN** a change only produces design artifacts, such as a data model diagram or a data dictionary, and alters no running code, configuration, schema or deployment
- **THEN** it does not declare technical profiles as surfaces
- **AND** its product-surface review records the profiles that the change implementing the design will declare.

#### Scenario: The constructor fixes the active profile set

- **WHEN** the installed constructor rejects active technical profiles or does not verify per-profile evidence receipts
- **THEN** the declared profiles stay inactive in the project profile configuration
- **AND** the per-change surfaces carry the profile evidence, and the decisions record the drift.

#### Scenario: A profile becomes eligible for global activation

- **WHEN** a published constructor version verifies evidence receipts for a declared profile and that profile has real evidence from product work
- **THEN** a bounded change activates the profile with its activation decision and its receipt
- **AND** the doctor, the parity check and the readiness gates report no FAIL after the activation.

#### Scenario: A product change is proposed before the migration closes

- **WHEN** a product change is proposed while issue #103 is still open
- **THEN** its readiness metadata lists #103 as a dependency
- **AND** the propose gate fails until #103 is closed.

#### Scenario: A product change starts before activation

- **WHEN** a product change is proposed while the declared profiles are globally inactive and after issue #103 is closed
- **THEN** its propose gate does not require a global activation
- **AND** its archive gate requires the evidence of the surfaces it declares.
