## ADDED Requirements

### Requirement: Edit delivery in the v1.17 order detail

The web workshop SHALL show the delivery action and editor from the approved v1.17 design, with accessible delivery warnings and no changes committed merely by opening or leaving the editor.

#### Scenario: Reopen an unfinished edit

- **WHEN** a permitted editor changes an editable delivery field, returns to the same order, and reopens the editor
- **THEN** the current session restores the draft, the order still shows its saved delivery, and focus returns to the delivery action on leaving

#### Scenario: Explain a delivery rule override

- **WHEN** a permitted editor selects a constrained delivery and tries to save without the required reason
- **THEN** the rule is announced, the reason receives focus, and saving waits for an explicit reason
