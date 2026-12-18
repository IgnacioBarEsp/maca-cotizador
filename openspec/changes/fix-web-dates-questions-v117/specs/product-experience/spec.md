## ADDED Requirements

### Requirement: Answer calendar questions without overwriting other phones

The Fechas web screen SHALL show every calendar question, including a full list of days without delivery, and answering a calendar question SHALL preserve changes made on the other phone.

#### Scenario: Full list of days without delivery

- **WHEN** a calendar retry finds that the union of days without delivery exceeds 60 and creates a full-list question
- **THEN** Dates117 shows the question with its text and its «Entendido» button

#### Scenario: Old queued calendar write without a base snapshot

- **WHEN** an old queued calendar write has no base snapshot and the florist answers «Usar la mía»
- **THEN** the screen applies that phone's rows over the current calendar and keeps the rows and changes that only the other phone has

#### Scenario: Cannot recover a custom date at the limit

- **WHEN** recovering a custom date would exceed 30 custom dates
- **THEN** the answer is rejected with «Tienes 30 fechas propias; quita una para recuperar esta.» and no full JSON is written

### Requirement: Expire old calendar questions

Calendar questions SHALL expire when their row or field changes or disappears, SHALL NOT revive a row already removed, and SHALL be kept to at most 20 newest questions.

#### Scenario: Row changes or disappears

- **WHEN** the current calendar row no longer matches what the other phone left when the question was made
- **THEN** the question expires and is not offered again

#### Scenario: Row already removed

- **WHEN** a question refers to a row the florist already removed and she chooses «Usar la mía»
- **THEN** the row is not brought back and nothing is written

#### Scenario: More than 20 questions

- **WHEN** more than 20 calendar questions would be stored
- **THEN** only the 20 newest are kept and the oldest are discarded

### Requirement: Explain removed calendar rows and announce calmly

The question text SHALL say when the other phone removed a row and what each button does, and the question SHALL be announced once as a polite status without breaking the section divider.

#### Scenario: A row was removed on the other phone

- **WHEN** the conflict has a removed row on the other phone
- **THEN** the text says «En el otro teléfono se quitó X.» and the buttons are «Quitarla también» and «Conservarla»

#### Scenario: Question appears in Dates117

- **WHEN** Dates117 renders a calendar question between two sections
- **THEN** the question uses role status with aria-live polite instead of role alert and the divider between the sections remains

### Requirement: Save calendar without promising a reload

The date store SHALL keep returning the linked next calendar when the read-back after queueing fails or differs, SHALL NOT report a false save failure, and its comment SHALL NOT claim that the page reloads.

#### Scenario: Read-back fails after queueing

- **WHEN** the live check or read-back fails after the calendar write is queued
- **THEN** the queued write stays saved, no duplicate is created and the comment describes the next load instead of a reload
