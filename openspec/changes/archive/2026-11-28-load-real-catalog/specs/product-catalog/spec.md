## ADDED Requirements

### Requirement: Load a whole catalog

The app SHALL load a whole catalog from one package file: flowers and supplies, and bouquets with their recipe, sizes and photo. Before writing anything it SHALL show what is added, what the catalog already has and what cannot be loaded. Every item SHALL pass the dictionary rules, items whose name the catalog already has SHALL be left unchanged, and a bouquet whose recipe names an unknown flower or supply SHALL NOT be created. Real catalog data SHALL never be versioned.

#### Scenario: Loading a catalog file
- **WHEN** the florist chooses a catalog file and confirms
- **THEN** its flowers, supplies and bouquets are created with their recipes, sizes and photos, and they sync to the account like a hand edit.

#### Scenario: Loading the same file again
- **WHEN** the florist loads a file whose items the catalog already has
- **THEN** nothing is duplicated and the plan says those items were already there.

#### Scenario: A bouquet with an unknown flower
- **WHEN** a bouquet's recipe names a flower that is neither in the catalog nor in the file
- **THEN** that bouquet is not created and the plan names the flower that is missing.

#### Scenario: A photo that is not valid
- **WHEN** a bouquet's photo is not JPEG, WebP or PNG, or is larger than 400 KB
- **THEN** the bouquet is created without that photo and the plan says why.
