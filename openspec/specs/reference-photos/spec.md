# reference-photos Specification

## Purpose

Gobernar las fotos de referencia que la clienta comparte: cuántas y con qué nota se guardan, cómo viajan con la cotización y el pedido, cuándo dejan de hacer falta y por qué nunca salen en lo que se comparte.

## Requirements
### Requirement: Reference photo limit and note

The product SHALL allow at most 3 reference photos per quote and SHALL show the count as «N de 3». Each photo MAY carry a note of up to 80 characters, trimmed of surrounding spaces, and the product SHALL reject a longer note. The note SHALL serve as the alternative text, and a photo without a note SHALL read «Foto de referencia».

#### Scenario: Fourth photo
- **WHEN** a quote already has 3 photos
- **THEN** adding another is not allowed and the label reads «3 de 3».

#### Scenario: Note too long
- **WHEN** a note has more than 80 characters
- **THEN** creating the photo fails with an error.

#### Scenario: Photo without note
- **WHEN** a photo has no note or only spaces
- **THEN** its alternative text is «Foto de referencia».

### Requirement: Synchronization of reference photo notes

The Worker SHALL accept optional notes in `imageNotes`, a JSON object serialized as text and keyed by the record's `imageKeys`. The Worker SHALL validate that each note is already trimmed and contains 1 to 80 Unicode code points. Conversion SHALL copy the accepted quote's notes to its order. Anonymization SHALL remove the notes along with the reference keys.

#### Scenario: Older device changes the attachment list
- **WHEN** a quote update changes `imageKeys` and omits `imageNotes`
- **THEN** the Worker keeps only the notes for the keys still on the quote.

#### Scenario: Note for a different photo
- **WHEN** a record writes a note for a key absent from its resulting attachment list
- **THEN** the Worker rejects the write.

#### Scenario: Notes on conversion
- **WHEN** a device converts an accepted quote with photo notes and omits the notes from its order request
- **THEN** the order inherits the notes from the accepted quote.

### Requirement: Reference photo retention

The shared domain SHALL compute which photos are due for purge: the photos of an order delivered 30 or more days ago and of an order that is cancelled, and of a quote that is cancelled, rejected or expired. A photo SHALL NOT be purged while any other record still uses it, and an accepted quote SHALL NOT purge photos that its order now owns. No scheduled job reads this list yet: the deletion that runs today is the one of the retention and anonymization of personal data.

#### Scenario: Delivered order
- **WHEN** an order was delivered 30 days ago or more
- **THEN** its photo keys are listed for purge.

#### Scenario: Rejected quote or cancelled order
- **WHEN** a quote is rejected or an order is cancelled
- **THEN** its photo keys are listed for purge.

#### Scenario: Photo moved to the order
- **WHEN** a quote is accepted and its order holds the same photo
- **THEN** the photo is not listed while the order is not due.

#### Scenario: Photo still in use
- **WHEN** one record is due and another record still holds the same key
- **THEN** the key is not listed.

### Requirement: Photos excluded from shared data

The product SHALL build the public payload of a quote or order from explicit fields, so that reference photos never appear in the PDF, message or link.

#### Scenario: Sharing a quote or order
- **WHEN** the payload of a record with photos is built
- **THEN** it contains no photo keys or notes.

