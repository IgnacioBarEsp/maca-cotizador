## MODIFIED Requirements

### Requirement: Bouquet photos

A bouquet SHALL have an optional photo. The device SHALL compress it to at most 400 KB, keep it in the encrypted local store and upload it when there is a connection. The bouquet record SHALL hold only the photo key. Flowers and supplies SHALL support an optional stored photo key (`photoKey`) and keep prior records without a photo key readable. The server SHALL store each photo once per key (best effort, because Workers KV has no compare-and-write), refuse photos larger than 400 KB, empty, of other types or without a device credential, and serve them only to linked devices.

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

#### Scenario: The florist sets a supply photo
- **WHEN** the florist opens a flower or supply file, taps its photo, takes one with «Tomar foto» or chooses one with «Elegir de tus fotos» and saves the file
- **THEN** the file uses the same photo control as the bouquet file, at the same 172 px height
- **AND** the photo follows the bouquet photo limits, encrypted local store and upload queue
- **AND** its card in Catálogo shows the new photo.

#### Scenario: The florist removes a supply photo
- **WHEN** the florist removes the photo of a flower or supply with «Quitar la foto» and saves the file
- **THEN** the file and its card show the drawing of its loose material again.

#### Scenario: Using a stored supply photo
- **WHEN** a flower or supply already has a photo key
- **THEN** its card in Catálogo shows the stored photo
- **AND** editing other fields in the supply file preserves the key.

#### Scenario: A browser that cannot encode WebP
- **WHEN** the browser cannot encode WebP
- **THEN** the photo is saved as JPEG over the photo frame color
- **AND** its type is taken from its real bytes.

#### Scenario: A bouquet without photo
- **WHEN** a bouquet has no photo or comes from a prior record without `photoKey`
- **THEN** the catalog shows an illustration in the style of the deck, always the same one for that item.

#### Scenario: A flower or supply without photo
- **WHEN** a flower or supply has no photo or comes from a prior record without `photoKey`
- **THEN** its card and its file show its material drawn loose in the style of the deck: a flower, foliage, a bow or a label, according to its kind
- **AND** they never show a whole bouquet for a single material.

## ADDED Requirements

### Requirement: Unified photo grid for bouquets and supplies

The catalog SHALL present «Ramos» and «Insumos» in the same measured photo grid (two columns at standard text size on a phone, three or four on wider screens, and one column when enlarged text needs more room) with identical 4 : 4.4 photo proportions, editorial serif name, price with cents or warning text, and availability state. Both views SHALL support continuous vertical scrolling to the last item, prepare photos lazily as items enter the visible area, share accent-insensitive search by name and synonym, and keep the «Mostrar lo que no está disponible» switch and «Cargar desde Excel» reachable at the end of the grid.

#### Scenario: Searching a supply by synonym in the grid
- **WHEN** the florist types a synonym in the catalog search box
- **THEN** matching supplies remain visible in the «Insumos» photo grid
- **AND** opening a card opens its supply file.

#### Scenario: Reaching the end of a long catalog view
- **WHEN** a catalog view holds more items than fit on screen
- **THEN** continuous vertical scrolling reaches the last card, «Cargar desde Excel» and «Mostrar lo que no está disponible».
