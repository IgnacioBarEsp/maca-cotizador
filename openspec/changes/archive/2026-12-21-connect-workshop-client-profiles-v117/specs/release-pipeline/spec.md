## ADDED Requirements

### Requirement: Stage the client profile membership writer independently

Production SHALL publish a reader that understands reversible client links before allowing new mutations. The activation SHALL check the previously deployed reader at the same release, and a compatible paused reader SHALL remain available for recovery after new links exist.

#### Scenario: Prepare and activate the exact client profile reader

- **WHEN** the operator prepares and then activates the same released workshop revision
- **THEN** the preparation confirms that only client link mutations are paused, and activation proceeds only from the verified compatible paused reader

#### Scenario: Recover or update after client links exist

- **WHEN** a release is updated or must return to a previous Worker after activation
- **THEN** the workshop keeps a verified compatible reader, preserves the link records and frozen customer history, and preserves the other active workshop flows
