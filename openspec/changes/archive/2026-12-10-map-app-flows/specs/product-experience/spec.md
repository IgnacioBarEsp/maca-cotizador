## ADDED Requirements

### Requirement: Every screen belongs to a declared flow

The app SHALL keep a machine-readable flow registry, with a readable map in `docs/residencia/ux/10-flujos.md`. In it, every screen belongs to at least one flow, and every flow lists its steps (screen, action, place and result), its tap count, what carries from one step to the next, how to exit and the state it leaves. Every action whose label starts with one of the deleting or money verbs that the contract lists SHALL declare how it is reversed: confirmation, undo, unsaved draft or an inverse action in view. An action without a way back SHALL name the issue that resolves it. A test in the product suite SHALL fail when the code and the registry disagree.

#### Scenario: A screen is added without a flow
- **WHEN** a top-level component that renders `Screen` or `BackBar`, written as a function or an arrow function, is added to the app and no flow lists it
- **THEN** the flow contract test fails and names the screen

#### Scenario: A step points to a removed screen
- **WHEN** a screen is removed or renamed while a flow step still points to it
- **THEN** the flow contract test fails and names the flow and the step

#### Scenario: An action deletes something or moves money
- **WHEN** the code gains a label that starts with one of the listed verbs, such as «Borrar», «Quitar», «Restaurar» or «Guardar pago»
- **THEN** the registry declares how that action is reversed, or the issue that will give it a way back
- **AND** the flow contract test fails while the action is undeclared

#### Scenario: A designer starts a screen
- **WHEN** someone designs or redesigns a screen
- **THEN** step 0 of 08 places the screen in its flow in `10-flujos.md`, and an unmapped flow is written first
