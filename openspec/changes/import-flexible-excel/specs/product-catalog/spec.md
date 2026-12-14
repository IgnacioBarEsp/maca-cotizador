## ADDED Requirements

### Requirement: Import supplies from an Excel workbook

The app SHALL offer .xlsx in the system supply-list picker and read the first sheet with a flexible header mapping. It SHALL pass the result through the existing supply-list preview and confirmation, retaining the original sheet row numbers.

#### Scenario: Import a workbook with flexible headers

- **WHEN** a florist chooses an .xlsx with an introductory title and supported header aliases in a different order
- **THEN** the existing preview shows the valid supplies and identifies invalid rows by their original sheet number

#### Scenario: Reject workbooks outside the supported limits

- **WHEN** the selected workbook is binary, damaged, password-protected, too large, exceeds 256 ZIP entries or contains more than 5000 rows on its first sheet
- **THEN** the app displays a one-sentence error and offers no plan to load from that workbook
