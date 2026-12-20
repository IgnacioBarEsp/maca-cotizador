# product-catalog Specification

## Purpose
Gobernar el catálogo del producto: materiales, adicionales y modelos con búsqueda sin acentos y aviso de nombres repetidos, precio unitario y costo de recetas con aritmética exacta, variantes y alternativas, adicionales sumados a su precio, materiales en uso que solo se desactivan e importación de la lista de insumos sin perder filas.
## Requirements
### Requirement: Catalog of materials, add-ons and models

The product SHALL let either user create, edit, search and deactivate materials, add-ons and models, searching by name or synonym without distinguishing case or accents, and SHALL warn about a repeated name without blocking it.

#### Scenario: Searching a material by a synonym

- **WHEN** a user searches "eucalipto" and a material has that synonym
- **THEN** the material appears in the results.

#### Scenario: A repeated name

- **WHEN** a user saves a material with the same name as an active one
- **THEN** the product shows a warning and keeps both.

### Requirement: Exact unit prices and recipe costs

The product SHALL compute the unit price of a material as its package price divided by its units per package, and the cost of a recipe line as the quantity times the unit price for units or times the package price for fractions of a package, with exact rational arithmetic.

#### Scenario: Units and fractions of a package

- **WHEN** a material costs 250.00 per package of 10 units
- **THEN** half a package costs 125.00 and 3 units cost 75.00.

#### Scenario: A package that does not divide evenly

- **WHEN** a material costs 100.00 per package of 3 units and a recipe uses 3 units
- **THEN** the line costs exactly 100.00.

### Requirement: Recipes with alternatives and variants

A model SHALL keep a recipe of 1 to 60 lines, each with its material, measure, quantity, alternatives and note, and optional variants that multiply every quantity. Changing a material price SHALL change the cost of every model that uses it without editing the models. On the bouquet sheet, editing the bouquet name, photo, recipe lines (adding, replacing, adjusting quantity, switching unit between piece and package, editing optional notes or alternatives) and size multipliers SHALL happen in place without opening a separate picker screen, chips or eyebrows; when the recipe has more than three lines, the sheet SHALL show three lines and a control to expand the rest. Each size row SHALL edit the multiplier in place and display the calculated price in editorial ink to exact cent parity with `modelCost`.

#### Scenario: A jumbo variant
- **WHEN** a model has a variant with multiplier 2
- **THEN** the variant doubles every quantity of the recipe.

#### Scenario: A material price changes
- **WHEN** a user changes the package price of a material used by two models
- **THEN** the cost of both models reflects the new price.

#### Scenario: In-place recipe search and editing
- **WHEN** the florist taps «Agregar flor o insumo» or taps a line's underlined name on the bouquet sheet
- **THEN** an inline search filters active materials on the same screen with un-underlined result rows without navigating to a separate screen
- **AND** selecting a result adds or replaces the line immediately in place.

#### Scenario: Editable size multipliers with calculated price
- **WHEN** the florist changes a size multiplier (e.g. from `1.5` to `2`) or taps «+ Agregar tamaño»
- **THEN** the calculated price updates live to match `modelCost` to the cent without becoming a manual price field
- **AND** saving persists the exact recipe and variants.

### Requirement: Add-ons at their own price

A material marked without factor SHALL add its own price to every reference price instead of being multiplied.

#### Scenario: An add-on without factor

- **WHEN** a model costs 100.00 with factor and includes an add-on of 50.00 without factor, and the factors are 2.6, 1.8 and 1.75
- **THEN** the reference prices are 310.00, 230.00 and 225.00.

### Requirement: Materials in use are only deactivated

The product SHALL NOT delete a material that a model recipe uses; it SHALL only allow deactivating it.

#### Scenario: Deleting a material in use

- **WHEN** a user tries to delete a material that a recipe uses
- **THEN** the product offers to deactivate it instead.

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

### Requirement: Price change notice

When the florist saves a new regular or season price for a flower or supply, the product SHALL tell her how many bouquets changed price. Bouquet prices SHALL update by themselves, without editing each bouquet. When she deactivates an ingredient, the product SHALL tell her how many bouquet recipes still use it and preserve the existing recipes and their prices. Drafts that use it SHALL show the price notice of `product-quoting`, and sent quotes SHALL keep their prices.

#### Scenario: A flower used by three bouquets
- **WHEN** the florist saves a new price for a fictitious rose used by three bouquets
- **THEN** the product says «Listo. Cambió el precio de 3 ramos.»
- **AND** the three bouquets show their new price at 100 %.

#### Scenario: A flower that no bouquet uses
- **WHEN** the florist saves a new price for a flower that no bouquet uses
- **THEN** the product only confirms that it saved the price.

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

### Requirement: Unified photo grid for bouquets and supplies

The catalog SHALL present «Ramos» and «Insumos» in the same measured photo grid (two columns at standard text size on a phone, three or four on wider screens, and one column when enlarged text needs more room) with identical 4 : 4.4 photo proportions, editorial serif name, price with cents or warning text, and availability state. Both views SHALL support continuous vertical scrolling to the last item, prepare photos lazily as items enter the visible area, share accent-insensitive search by name and synonym, and keep the «Mostrar lo que no está disponible» switch and «Cargar desde Excel» reachable at the end of the grid.

#### Scenario: Searching a supply by synonym in the grid
- **WHEN** the florist types a synonym in the catalog search box
- **THEN** matching supplies remain visible in the «Insumos» photo grid
- **AND** opening a card opens its supply file.

#### Scenario: Reaching the end of a long catalog view
- **WHEN** a catalog view holds more items than fit on screen
- **THEN** continuous vertical scrolling reaches the last card, «Cargar desde Excel» and «Mostrar lo que no está disponible».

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

### Requirement: Optional purchase presentations

A material SHALL keep its base purchase and MAY persist purchase presentations, each with a unique, stable id, a label, an active flag, a package of 1 to 100 000 whole units and a price in whole non-negative cents or an explicit null for a pending price. The data dictionary SHALL validate the shape of a recipe line's optional presentation reference. Pricing SHALL resolve that reference against the material. Without a reference, a recipe line SHALL use the base purchase. An inactive presentation SHALL NOT be offered for new choices and SHALL still price the recipe lines that reference it.

#### Scenario: Syncing a reference
- **WHEN** a synced recipe line carries a presentation reference that is a valid identifier of 1 to 64 ASCII letters, digits, underscores or hyphens
- **THEN** the data dictionary accepts the reference shape and pricing checks whether the presentation exists.

#### Scenario: Duplicate presentations
- **WHEN** a synced material lists two presentations with the same id
- **THEN** the data dictionary rejects the record.

#### Scenario: Material without presentations
- **WHEN** a material has no presentations or its recipe line references none
- **THEN** the recipe cost is the same as with the base purchase alone.

#### Scenario: Presentation without valid units
- **WHEN** a presentation has zero, negative or fractional units
- **THEN** it is not offered and pricing a line with it fails with an error.

#### Scenario: Missing presentation
- **WHEN** a recipe line references a presentation the material does not have
- **THEN** the line is priced with the material's base purchase and marked `presentationMissing`, so the recipe sheet and the quote still show the same cost and nothing crashes.

#### Scenario: Deactivated or renamed presentation
- **WHEN** a referenced presentation is deactivated or renamed
- **THEN** the recipe keeps the same cost.

### Requirement: Cost per consumed unit

The recipe SHALL consume units, and the cost of a line priced with a presentation SHALL be the consumed units times the package price divided by its units, rounded half up to whole cents once at the end. A price of zero SHALL give a valid cost of zero.

#### Scenario: Quoting a recipe line
- **WHEN** the bouquet sheet and a quote price the same recipe line at the same size and season setting
- **THEN** they use the same purchase price and units
- **AND** the quote snapshots the selected presentation id when the line has one.

#### Scenario: Two of a package of ten
- **WHEN** a recipe consumes 2 units of a presentation of 10 units at $100
- **THEN** the line costs $20.

#### Scenario: Rounding to cents
- **WHEN** a recipe consumes 2 units of a package of 3 at $10
- **THEN** the cost is $6.67.

### Requirement: Recoverable presentation references and exact totals

The shared domain SHALL keep the requested presentation identity on a provisional line and SHALL reject negative quantities before rounding and rounded costs outside the safe nonnegative integer range.

#### Scenario: Presentation arrives after the recipe
- **WHEN** a missing presentation becomes available with the same or a different price
- **THEN** the provisional line requires review and explicit refresh resolves the requested presentation without changing the original snapshot.

#### Scenario: Unsafe consumption cost
- **WHEN** the rounded cost exceeds the safe integer range
- **THEN** conversion fails instead of returning an imprecise number.

#### Scenario: Old provisional line without an identifier
- **WHEN** an older provisional line has a missing-presentation marker but no requested identity
- **THEN** an explicit refresh preserves the snapshot and keeps it marked for review.

#### Scenario: Negative fraction of a unit
- **WHEN** a negative quantity would round to zero cents
- **THEN** the consumption helper rejects the quantity before rounding.

### Requirement: Preserve purchase and color references

The app and Worker SHALL preserve optional sizes, colors and presentation references, distinguish missing prices from explicit zero, and leave existing snapshots intact.

#### Scenario: Preserve saved selections
- **WHEN** a purchase is edited or deactivated
- **THEN** its identity and existing recipe references survive while inactive or unpriced purchases cannot be newly selected.

#### Scenario: Apply the selected purchase price
- **WHEN** a recipe references a specific purchase and color
- **THEN** its quote records the size, purchase and color and applies only the selected purchase’s seasonal price when requested.

#### Scenario: Resume synchronization of a saved recipe
- **WHEN** an acknowledgement is lost and another client reads the recipe after retry
- **THEN** both clients agree on purchase identity and amount without creating duplicate rows or rewriting sent quotes.

### Requirement: Review private seed inputs by source

The operator SHALL review a workshop-scoped batch before applying it. Each row SHALL have an opaque source identity. Costs SHALL retain their unit and provenance in the private input. Missing prices SHALL remain distinct from explicit zero.

#### Scenario: Review pending and zero prices
- **WHEN** one purchase has no price and another has a verified zero
- **THEN** the review identifies the pending source and preserves the verified zero.

#### Scenario: Resolve recipe sources conservatively
- **WHEN** an alias is ambiguous, a dependency is missing or a purchase belongs to a different material
- **THEN** the affected recipe is reported for review and cannot be created as complete.

#### Scenario: Refuse unapproved photos
- **WHEN** a photo lacks authorization or fails format or size validation
- **THEN** the operator cannot attach it to the record.

### Requirement: Resume an isolated catalog seed

The import SHALL verify the approved batch and the authorized target, create materials before dependent recipes, and reconcile retries by source without replacing edits.

#### Scenario: Reject an unapproved target
- **WHEN** the target workshop, epoch, approval or administrator authorization does not match
- **THEN** no catalog row is written for that attempt.

#### Scenario: Resume after interruption and rename
- **WHEN** a response is lost after a material is created and the workshop renames or reprices it
- **THEN** a retry preserves the edited material and links the recipe to its original ID.

#### Scenario: Race and repeat identical sources
- **WHEN** the same source is applied concurrently or repeated
- **THEN** there is one record and one key per authorized photo and the repeat is identifiable.

#### Scenario: Conflicting content
- **WHEN** different source content claims an existing identity
- **THEN** the conflict is reported without mutating the original record.

#### Scenario: Reconcile a restored seed
- **WHEN** the laboratory restores a backup and reviews the batch again
- **THEN** the restored identities, purchases and recipe references are preserved and missing work can resume without duplicating records.

### Requirement: Select a bouquet size by flower in v1.17

The catalog reader SHALL support explicit recipes per size alongside the existing multiplied recipe, preserve stable size identity, and use the matching recipe for both the price and the quotation. Reading SHALL leave the source untouched.

#### Scenario: Count flower families
- **WHEN** multiple sizes of a bouquet contain flowers of one family or distinct families in different sizes
- **THEN** each available family counts the bouquet once and Mixed requires distinct families together in one size.

#### Scenario: Filter and choose
- **WHEN** an operator combines a search with a flower selection
- **THEN** matching ignores case and accents, the card uses the minimum price over matching sizes and the first matching size opens.

#### Scenario: Project a size into a quote
- **WHEN** a size has an explicit recipe or a legacy multiplier
- **THEN** the quote uses its own materials, notes, presentations, colors and quantities without applying any multiplier twice.

#### Scenario: Review unavailable materials
- **WHEN** a referenced material is missing, pending or unpriced in any size
- **THEN** the reader withholds an incomplete card price and recalculates filters and prices after the catalog is corrected.

### Requirement: Unidad de la presentación y decoración del insumo

El catálogo SHALL admitir una unidad propia opcional por presentación de compra y metadatos opcionales `icon` y `color` por insumo. Las presentaciones antiguas heredan la unidad base. Los metadatos ausentes se leen como null.

#### Scenario: Usar una presentación con unidad específica

- **WHEN** una receta de ramo o cotización usa una presentación activa que declara unidad propia
- **THEN** el renglón usa esa unidad y el costo exacto de su paquete y conserva el ID de presentación

#### Scenario: Leer una receta y una ficha anteriores

- **WHEN** se carga un material sin metadatos y la receta usa la compra base o una presentación antigua sin unidad
- **THEN** se conservan unidad, precios e historial anteriores y los metadatos ausentes se leen como null

#### Scenario: Conservar decoración al editar otro campo

- **WHEN** se edita un insumo que guarda `icon`, `color` y una o más presentaciones
- **THEN** su guardado preserva esos campos y las referencias vigentes cuando no se cambian

#### Scenario: Rechazar una unidad inválida

- **WHEN** el diccionario recibe una unidad de presentación fuera de las unidades del catálogo
- **THEN** rechaza el cambio sin modificar el material

### Requirement: Gestionar presentaciones en ficha web y Excel

La ficha y el pegado desde Excel SHALL permitir guardar presentaciones de la misma flor o insumo, con identidad diferenciada y preservación de los datos anteriores.

#### Scenario: Revisar una ficha con varias presentaciones

- **WHEN** se edita una ficha con presentaciones o metadata decorativa
- **THEN** se preservan los IDs y los campos fuera de la edición, y los costos pendientes se señalan por presentación

#### Scenario: Pegar varias filas para el mismo insumo

- **WHEN** varias filas válidas en Excel comparten su agrupador Insumo
- **THEN** la revisión previa agrupa las filas bajo el mismo insumo y muestra una presentación por fila
- **AND** el formato anterior de una fila por insumo todavía se puede importar

### Requirement: Planificar una unión de insumos sin mutar el catálogo

El dominio SHALL calcular un plan verificable de unión de dos fichas sin aplicar escrituras ni modificar el historial público o privado de pedidos y cotizaciones.

#### Scenario: Unir compras de dos fichas con identificadores repetidos

- **WHEN** se previsualiza unir dos insumos compatibles con compras de identificación igual bajo insumos distintos
- **THEN** cada compra tiene su destino no ambiguo, conserva unidad y costo y las recetas y tamaños mantienen cantidad y medida con las nuevas referencias

#### Scenario: Detectar una referencia que no puede preservarse

- **WHEN** un factor, costo de temporada, color o referencia no puede conservarse inequívocamente
- **THEN** el plan identifica qué requiere revisión y no cambia el catálogo original

### Requirement: Igualdad de identidades entre las vistas de catálogo

Por separado SHALL proyectar opciones de los mismos registros que Agrupadas. El nombre de ficha y opción SHALL ser buscable en ambos modos. Cada presentación sin costo SHALL identificar esa condición y no se puede añadir con costo inventado.

#### Scenario: Elegir presentación o tamaño

- **WHEN** se elige la fila separada de un insumo o tamaño de ramo
- **THEN** se usa la misma identidad y costo que al elegir la opción dentro de su ficha. Compras, existencias e historial conservan los datos

#### Scenario: Búsqueda compuesta

- **WHEN** se busca por nombre de ficha y opción en ambos modos
- **THEN** se obtienen las mismas coincidencias representadas según el modo.

### Requirement: Unión reversible de insumos

El taller SHALL previsualizar y confirmar una unión de dos fichas indicando nombres de presentación y recetas que cambiarán. SHALL conservar compras, variantes y costos congelados.

#### Scenario: Confirmar unión

- **WHEN** una administradora confirma un plan vigente dentro de su taller
- **THEN** la ficha resultante contiene las presentaciones y las recetas de ramos apuntan a la compra correcta. Los pedidos y las cotizaciones emitidas conservan su historial exacto.

#### Scenario: Deshacer sin pisar cambios

- **WHEN** se deshace sobre las revisiones esperadas
- **THEN** se recuperan fichas, recetas y existencias anteriores. Si hubo cambios posteriores, se solicita revisión antes de aplicar.
