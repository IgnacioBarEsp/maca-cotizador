## ADDED Requirements

### Requirement: Bouquet photos

A bouquet SHALL have an optional photo. The device SHALL compress it to at most 400 KB, keep it in the encrypted local store and upload it when there is a connection. The bouquet record SHALL hold only the photo key. The server SHALL store each photo once per key (best effort, because Workers KV has no compare-and-write), refuse photos larger than 400 KB, empty, of other types or without a device credential, and serve them only to linked devices.

#### Scenario: The other device shows the photo
- **WHEN** one device saves a bouquet with a photo and both devices sync
- **THEN** the other device downloads the photo the first time it shows the bouquet, and keeps it.

#### Scenario: No connection when the photo is taken
- **WHEN** a photo is taken without internet
- **THEN** the bouquet shows it at once and the upload waits in a queue until the next successful sync.

#### Scenario: A key already holds another photo
- **WHEN** a device uploads a different image under a key that already has a photo
- **THEN** the server refuses it and keeps the original
- **AND** an identical retry of the original upload is accepted.

#### Scenario: A photo is taken while others upload
- **WHEN** a new photo is kept while the queued photos are being uploaded
- **THEN** the new photo stays in the queue for the next sync.

#### Scenario: The florist removes the photo
- **WHEN** the florist removes the photo of a bouquet and saves it
- **THEN** the bouquet shows its illustration again.

#### Scenario: A browser that cannot encode WebP
- **WHEN** the browser cannot encode WebP
- **THEN** the photo is saved as JPEG over the photo frame color
- **AND** its type is taken from its real bytes.

#### Scenario: A bouquet without photo
- **WHEN** a bouquet has no photo
- **THEN** the catalog shows an illustration in the style of the deck, always the same one for that bouquet.
