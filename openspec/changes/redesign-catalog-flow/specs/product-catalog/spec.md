## MODIFIED Requirements

### Requirement: Catalog import

The product SHALL provide an import of a supply list, from a CSV file or from the cells pasted from a spreadsheet, that normalizes names, shows how each price was read, and reports duplicates and invalid rows without losing any row. A row without a price SHALL be reported as «falta el precio». It SHALL accept a comma in a price only as a thousands separator or as the final decimal mark, and SHALL be tested only with fictitious files. «Cargar desde Excel» SHALL open the system file picker from the catalog itself and SHALL arrive at one import screen that already shows the plan: how many flowers and supplies are ready, each row to correct with its name and reason, the duplicates, and how each row will be loaded, with a single load action at the foot and no step ribbon. Cancelling the picker from the catalog SHALL open the same screen empty, offering another file, the whole catalog package on the web, or pasted cells, which are reviewed with «Revisar la lista». Selecting and cancelling the file picker from the import screen SHALL preserve the active source (file or pasted text), while choosing a replacement SHALL invalidate any prior plan or text and block loading while reading; if the replacement exceeds the size limit or fails to read, prior data SHALL remain cleared with a clear error so an earlier file can never be loaded instead, and any late async read from a superseded selection SHALL be discarded upon choosing another file, pasting cells or going back. When a readable supply list contains zero valid rows, the import screen SHALL show the approved screen «Corrige el archivo en Excel» identifying the active source (filename or «Lista pegada»), the row count, the read-only row errors, and the «Elegir archivo o pegar celdas» action returning to the empty screen, while preserving mixed valid/invalid list loading and the separate complete JSON catalog package flow.

#### Scenario: A file with an invalid row and a duplicate

- **WHEN** the import reads a file with a valid row, an invalid row and a duplicated name
- **THEN** it produces one material for each valid row
- **AND** its report lists the invalid row and the duplicate with their line numbers.

#### Scenario: An ambiguous price

- **WHEN** a row has the price "1,2,3"
- **THEN** the import lists that row as invalid instead of reading a different amount.

#### Scenario: A row without a price

- **WHEN** a row leaves the package price empty
- **THEN** the import lists that row as invalid with the reason «falta el precio».

#### Scenario: Loading a sheet in one screen

- **WHEN** the florist taps «Cargar desde Excel» in the catalog and picks a fictitious CSV with 12 rows, one without a price
- **THEN** the import screen shows «11 flores e insumos», «listos para cargar · 1 fila por corregir», the row to correct with its name and reason and how each row will be loaded
- **AND WHEN** she taps «Cargar 11 flores e insumos»
- **THEN** the 11 supplies are created and nothing was written before that tap.

#### Scenario: Cancelling or failing to read a replacement source protects the active import
- **WHEN** a valid CSV or pasted list is already planned and the florist cancels picking another file
- **THEN** the prior source and plan remain active
- **AND WHEN** a replacement file is chosen and fails validation by size or read error, or resolves late after newer pasted text, another file selection or going back
- **THEN** the prior source and plan cannot be reused or loaded, the error is shown clearly, and any stale async read result is discarded.

#### Scenario: Readable file or pasted list with zero valid rows shows Corrige el archivo en Excel
- **WHEN** a readable CSV file or reviewed pasted table contains data rows and zero valid drafts
- **THEN** the import screen displays «Corrige el archivo en Excel» with the active source identity, the zero-ready count, and the read-only list of errors by row, without a load action
- **AND** tapping «Elegir archivo o pegar celdas» returns to the empty import screen, while mixed lists and JSON catalog packages keep their flows.

## ADDED Requirements

### Requirement: A sheet load stays in sight

After a sheet load, the catalog SHALL show the Insumos view with the supplies created by that load first, in the order of the sheet, each marked with the word «Nuevo» in ink, and SHALL show over them how many entered and from which source with «Deshacer», and each row that stayed out with its name, its reason and «Agregar». «Agregar» SHALL open a new supply with that row's name already written and the price ready to write; saving it SHALL remove that row from the rows that stayed out. «Nuevo» and «Deshacer» SHALL last while the catalog stays open and SHALL end when the florist leaves the Catálogo tab, when another load replaces them or after «Deshacer». «Deshacer» SHALL remove only the supplies created by that load that are still exactly as the load wrote them and that no bouquet uses; a supply edited after the load or used by a bouquet SHALL stay as it is, active, and be named in the notice, and one already removed SHALL be skipped. «Deshacer» SHALL never deactivate a supply. Loading the same file again SHALL bring back what was removed. A load that stops half way SHALL still mark what entered, offer «Deshacer» for it and say why it stopped.

#### Scenario: What entered is first and marked
- **WHEN** a load of 11 fictitious supplies finishes
- **THEN** the catalog shows Insumos with those 11 first, each marked «Nuevo», with «Cargaste 11 de precios-diciembre.csv» and «Deshacer», and «Gerbera quedó fuera: falta el precio.» with «Agregar».

#### Scenario: Adding by hand the row that stayed out
- **WHEN** the florist taps «Agregar» on the row that stayed out, writes its price and saves
- **THEN** the supply is created with the row's name and that row no longer appears as left out.

#### Scenario: Undoing a load
- **WHEN** the florist taps «Deshacer» after a load
- **THEN** the supplies created by that load leave the catalog, nothing else changes, and the notice says how many were removed
- **AND WHEN** one of them was already used by a bouquet, or the florist changed its price or photo after the load
- **THEN** that supply stays as it is, active, and the notice names it.

#### Scenario: A load that stops half way
- **WHEN** a row fails while the load is writing
- **THEN** the supplies written before it are marked «Nuevo» with «Deshacer», and the notice says which row stopped the load.

#### Scenario: Leaving the catalog ends the marks
- **WHEN** the florist leaves the Catálogo tab after a load and comes back
- **THEN** no supply is marked «Nuevo» and «Deshacer» is no longer offered.

### Requirement: Quote from the bouquet sheet beside its price

The bouquet sheet SHALL offer «Cotizar este ramo ›» beside the bouquet's name and price, with its cost as «te cuesta», whenever the bouquet is offered. When the sheet has unsaved changes, the same action SHALL read «Guardar y cotizar ›», SHALL save the bouquet with the same validation as «Guardar ramo» and SHALL open the quote of what was saved. «Guardar ramo» SHALL stay at the foot only while there are changes.

#### Scenario: Quoting a bouquet without changes
- **WHEN** the florist opens a bouquet from the catalog and taps «Cotizar este ramo ›»
- **THEN** the quote editor opens with that bouquet, and the sheet showed no «Guardar ramo».

#### Scenario: Quoting after changing the recipe
- **WHEN** the florist adds a stem in the sheet and taps «Guardar y cotizar ›»
- **THEN** the bouquet is saved with the new recipe and the quote editor opens with the saved quantities.
