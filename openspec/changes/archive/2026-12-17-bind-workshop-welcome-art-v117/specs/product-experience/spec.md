## ADDED Requirements

### Requirement: Bind the approved artwork to private v1.17 entry builds

The selected private installation SHALL include only the verified pair of welcome assets and render them locally. The build SHALL keep the artwork out of unrelated packages.

#### Scenario: Open the connected welcome with approved assets
- **WHEN** the selected installation opens its welcome or forms at default scale
- **THEN** the welcome and wide forms show the verified photo and decorative flower in their approved framing without remote requests, and mobile forms omit both.

#### Scenario: Reject invalid activation
- **WHEN** a private build requests a different workshop or either resource is missing or differs from its approved digest
- **THEN** the build fails before shipping a partial or unrelated pair.

#### Scenario: Restore the build without artwork
- **WHEN** the selection and private source are removed on the next build
- **THEN** both resources stay out of the application and the entry actions remain available.
