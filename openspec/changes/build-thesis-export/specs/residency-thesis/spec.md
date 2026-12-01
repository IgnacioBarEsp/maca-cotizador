## ADDED Requirements

### Requirement: The thesis can be exported with a neutral cover

The thesis SHALL export reproducibly to DOCX and PDF under the ignored thesis dist directory. An export SHALL preserve chapter order, author-date citations, the reference list and the three paginated indexes. Missing private cover data SHALL show placeholders.

#### Scenario: An author exports chapters I through V without cover data
- **WHEN** the author runs the export using the existing Pandoc and LibreOffice installations
- **THEN** both files contain the five chapters, the three indexes, an abstract placeholder and a cover without real names
