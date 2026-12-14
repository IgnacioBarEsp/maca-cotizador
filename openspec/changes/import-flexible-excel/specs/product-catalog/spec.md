## ADDED Requirements

### Requirement: Import supplies from an Excel workbook

The app SHALL offer .xlsx in the system supply-list picker and read the first sheet with a flexible header mapping. It SHALL pass the result through the existing supply-list preview and confirmation, retaining the original sheet row numbers.

#### Scenario: Import a workbook with flexible headers

- **WHEN** a florist chooses an .xlsx with an introductory title and supported header aliases in a different order
- **THEN** the existing preview shows the valid supplies and identifies invalid rows by their original sheet number

#### Scenario: Reject an unsupported workbook format

- **WHEN** the selected workbook is a binary Excel workbook
- **THEN** the app asks the florist to save it as an Excel workbook and choose it again, with no plan to load

#### Scenario: Reject a damaged or protected workbook

- **WHEN** the selected workbook is damaged, password-protected or in the old Excel format
- **THEN** the app explains how to save the workbook again or recover the list and offers no plan to load

#### Scenario: Reject a workbook above the size or row limits

- **WHEN** the selected workbook is too large, exceeds 256 ZIP entries or has more than 5000 rows on its first sheet
- **THEN** the app asks the florist to split the workbook into batches and offers no plan to load

#### Scenario: Review and confirm an Excel import

- **WHEN** a florist chooses a supported workbook with valid rows and confirms the preview
- **THEN** the preview identifies which columns it used and which it ignored, and confirmation loads the ready supplies through the existing catalog flow
