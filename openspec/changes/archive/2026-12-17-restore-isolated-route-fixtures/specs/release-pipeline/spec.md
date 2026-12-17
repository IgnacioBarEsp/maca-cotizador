## ADDED Requirements

### Requirement: Preserve configuration dependencies in isolated browser walkthroughs

The temporary browser harness SHALL include the local files needed by its Metro and Babel configurations and exclude private build selection from the temporary export.

#### Scenario: Build a route lab
- **WHEN** a browser walkthrough prepares its isolated project
- **THEN** its bundler resolves both local configuration helpers and the entry walkthroughs run with their own test inputs.

#### Scenario: Detect an incomplete copy
- **WHEN** a configuration references a required helper absent from the temporary file set
- **THEN** the automatic regression check identifies the missing dependency without requiring a browser.
