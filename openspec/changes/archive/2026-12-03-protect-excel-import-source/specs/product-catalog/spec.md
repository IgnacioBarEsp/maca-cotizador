## MODIFIED Requirements

### Requirement: Catalog import

The product SHALL provide an import of a supply list, from a CSV file on the web or from the cells pasted from a spreadsheet, that normalizes names, shows how each price was read, and reports duplicates and invalid rows without losing any row. It SHALL accept a comma in a price only as a thousands separator or as the final decimal mark, and SHALL be tested only with fictitious files. Selecting and cancelling the file picker SHALL preserve the active source (file or pasted text), while choosing a replacement SHALL invalidate any prior review or text and block continuing while reading; if the replacement exceeds the size limit or fails to read, prior data SHALL remain cleared with a clear error so an earlier file can never be loaded instead, and any late async read from a superseded selection SHALL be discarded upon choosing another file, pasting cells or going back. When a readable supply list contains zero valid rows, the review step SHALL show the approved screen «Corrige el archivo en Excel» identifying the active source (filename or «Lista pegada»), the row count, the read-only row errors, and the «Elegir archivo o pegar celdas» action returning to input, while preserving mixed valid/invalid list loading and the separate complete JSON catalog package flow.

#### Scenario: A file with an invalid row and a duplicate

- **WHEN** the import reads a file with a valid row, an invalid row and a duplicated name
- **THEN** it produces one material for each valid row
- **AND** its report lists the invalid row and the duplicate with their line numbers.

#### Scenario: An ambiguous price

- **WHEN** a row has the price "1,2,3"
- **THEN** the import lists that row as invalid instead of reading a different amount.

#### Scenario: Cancelling or failing to read a replacement source protects the active import
- **WHEN** a valid CSV or pasted list is already loaded and the florist cancels picking another file
- **THEN** the prior source remains active
- **AND WHEN** a replacement file is chosen and fails validation by size or read error, or resolves late after newer pasted text or another file selection
- **THEN** the prior source and review cannot be reused or confirmed, the error is shown clearly, and any stale async read result is discarded.

#### Scenario: Readable file or pasted list with zero valid rows shows Corrige el archivo en Excel
- **WHEN** a readable CSV file or pasted table contains data rows and zero valid drafts
- **THEN** step 2 displays «Corrige el archivo en Excel» with the active source identity, the zero-ready count, and the read-only list of errors by row
- **AND** tapping «Elegir archivo o pegar celdas» returns directly to the input step without offering load confirmation, while mixed lists and JSON catalog packages keep their existing flows.
