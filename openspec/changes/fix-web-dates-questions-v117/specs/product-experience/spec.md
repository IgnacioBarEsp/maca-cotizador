## ADDED Requirements

### Requirement: Answer calendar questions without overwriting other phones

The Fechas web screen SHALL show every calendar question, including a full list of days without delivery, and answering a calendar question SHALL preserve changes made on the other phone.

#### Scenario: Full list of days without delivery

- **WHEN** a calendar retry finds that the union of days without delivery exceeds 60 and creates a full-list question
- **THEN** Dates117 shows the question with its text and its «Entendido» button

#### Scenario: Old queued calendar write without a base snapshot

- **WHEN** an old queued calendar write without a base snapshot is retried over a newer calendar
- **THEN** each date, promotion, day without delivery or annual-alerts switch that differs becomes its own question, nothing is written until she answers, and the text says what each phone has without claiming which phone added or removed it

#### Scenario: Row answered without a base snapshot

- **WHEN** the florist answers one of those per-row questions
- **THEN** only that row or day is written over the current calendar and the rows that only the other phone has stay

#### Scenario: Cannot recover a custom date at the limit

- **WHEN** recovering a custom date would exceed 30 custom dates
- **THEN** the answer is rejected with «Tienes 30 fechas propias; quita una para recuperar esta.» and no full JSON is written

### Requirement: Expire old calendar questions

Calendar questions SHALL expire when their row changes or disappears, a whole-field question SHALL expire only with a new version from the other phone, no question SHALL revive a row already removed, and each list (own dates, strong dates, promotions, days without delivery, the annual-alerts switch, the whole calendar, shifts and zones) SHALL keep at most its 20 newest questions.

#### Scenario: Row changes or disappears

- **WHEN** the current calendar row no longer matches what the other phone left when the question was made
- **THEN** the question expires and is not offered again

#### Scenario: Row already removed

- **WHEN** a question refers to a row the florist already removed and she chooses «Usar la mía»
- **THEN** the row is not brought back and nothing is written

#### Scenario: More than 20 questions in one list

- **WHEN** more than 20 questions of the same list would be stored
- **THEN** only the 20 newest of that list are kept, the oldest of that list are discarded and the other lists keep theirs

#### Scenario: Whole-field question and this phone's own upload

- **WHEN** this phone uploads its own edit of a field that has a whole-field question
- **THEN** the question stays, and it expires only when the other phone writes a new version of that field

#### Scenario: Old «Usar la mía» on an expired whole-field question

- **WHEN** the florist chooses «Usar la mía» on a whole-field question still on screen after the other phone wrote a new version
- **THEN** nothing is written, the question is dropped and she reads that it no longer applies

### Requirement: Explain removed calendar rows and announce calmly

The question text SHALL say when the other phone removed a row and what each button does, the live region SHALL read only the questions that just arrived and name the ones that no longer apply, and the question SHALL be announced as a polite status without breaking the section divider.

#### Scenario: A row was removed on the other phone

- **WHEN** the conflict has a removed row on the other phone
- **THEN** the text says «En el otro teléfono se quitó X.» and the buttons are «Quitarla también» and «Conservarla»

#### Scenario: Question appears in Dates117

- **WHEN** Dates117 renders a calendar question between two sections
- **THEN** the question is announced through the screen's single live region with role status and aria-live polite instead of role alert, and the divider between the sections remains

#### Scenario: Live region on a change of questions

- **WHEN** a new question arrives while others stay and another one expires before she answers it
- **THEN** the live region reads only the new question and names the expired one, for example «Ya no aplica la pregunta sobre Promo P: la lista cambió.»

### Requirement: Keep the other phone's rows when a calendar list is full

When a merged calendar list passes its cap, every row and day of the other phone SHALL stay, this phone's own additions SHALL fill the free places, and the full-list question SHALL name only this phone's rows or days that did not fit. Notices of full lists closed with «Entendido» SHALL keep at most the 20 newest.

#### Scenario: Full list of days keeps the other phone's days

- **WHEN** the other phone saved 60 days without delivery from 3 January to 3 March and this phone added 1 January
- **THEN** 3 March stays, nothing is removed from the other phone's days and the question says «No cupo: 1 ene.»

#### Scenario: Own days before, between and after the other phone's

- **WHEN** this phone's added days fall before, between or after the other phone's days, some in the past and some from today on
- **THEN** all of the other phone's days stay, this phone's days from today on take the free places before its past days and the question names the rest

#### Scenario: Full list of dates names the row

- **WHEN** this phone's new own date, strong date or promotion does not fit and the same write also changed another row
- **THEN** the question names the row that did not fit, the other change is saved and the other phone's rows stay

### Requirement: Show special-date questions with the section closed

The special-dates section SHALL tell how many questions of the other phone wait inside it and SHALL open by itself when new ones arrive.

#### Scenario: Question visible with the details closed

- **WHEN** a question about an own date or the annual-alerts switch arrives and the special-dates section is closed
- **THEN** its summary shows how many questions wait, such as «2 preguntas del otro teléfono», and the section opens by itself

### Requirement: Save calendar without promising a reload

The date store SHALL keep returning the linked next calendar when the read-back after queueing fails or differs, SHALL NOT report a false save failure, and its comment SHALL NOT claim that the page reloads.

#### Scenario: Read-back fails after queueing

- **WHEN** the live check or read-back fails after the calendar write is queued
- **THEN** the queued write stays saved, no duplicate is created and the comment describes the next load instead of a reload
