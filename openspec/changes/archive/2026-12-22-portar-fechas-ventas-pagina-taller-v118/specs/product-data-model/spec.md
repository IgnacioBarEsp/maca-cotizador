## ADDED Requirements

### Requirement: Calendar retirement metadata lives in a versioned lateral record

The product SHALL keep the canonical `dates117` and `noDeliveryDates` JSON shapes unchanged. The reversible removal of a factory annual date SHALL be stored in a lateral record `calendarMeta118` with stable id `global` on the generic `records` store, with required `version: 1` and `removedAnnual` as a unique list of known fixed annual ids. The shared validator SHALL reject unknown versions, other ids, unknown fixed ids, duplicates, wrong types and writes without `catalogo` permission. Readers SHALL merge canonical dates with only the valid removal marks whose fixed entry still exists, excluding retired dates from lists, reminders and editing; clearing a mark SHALL restore the previous name, day, lead and notification state. A missing or invalid lateral SHALL behave as an empty retirement list without breaking the canonical calendar. Writes SHALL use the lateral record revision/CAS and communicate conflicts without losing another phone's marks. No schema table, migration or key inside `dates117` SHALL be added.

#### Scenario: Legacy calendar remains unchanged and readable

- **WHEN** a workshop has only its pre-change `setting.dates117` and no `calendarMeta118`
- **THEN** the calendar behaves exactly as before, including all eight fixed annual entries and their `on` flags
- **AND** the canonical `dates117`/`noDeliveryDates` bytes/shape are not migrated or rewritten merely by reading

#### Scenario: Remove and restore a fixed annual date

- **WHEN** a permitted florist removes a fixed annual date and saves
- **THEN** only its fixed id is added to `calendarMeta118/global.removedAnnual` and the canonical `dates117` keeps all entries unchanged
- **AND** the date disappears from lists, alerts and editing while the lateral record has that mark
- **AND** clearing the mark restores the same name, month, day, lead time and `on` state with `Deshacer` while the lateral revision is current

#### Scenario: Concurrent or invalid lateral write is safe

- **WHEN** another phone changed `calendarMeta118/global` or a write has an unsupported version, invalid id, duplicate/unknown fixed id or no `catalogo`
- **THEN** the stale/invalid write changes nothing partial and the UI explains or asks the existing conflict choice
- **AND** a corrupt or future-version lateral record is ignored as empty and never invalidates canonical calendar reads

### Requirement: Review metadata and featured selection live in a lateral record tied to canonical ids and keys

The product SHALL keep the canonical `PageReview117` objects inside `page117` exactly as `{id, key, alt, visible}` and SHALL NOT add optional keys inside `page117` or `pagePosts117`. Red (`whatsapp`, `instagram` or `facebook`), quote (≤260), tag (≤40), background (`#RRGGBB`) and `featuredReviewId` SHALL be stored only in lateral record `pageMeta118` with stable id `global` and required `version: 1`. Each metadata entry SHALL include `id` and `key` matching the canonical review; validation SHALL reject unknown versions/ids, invalid color/source, over-limit text, duplicates and unauthorized writes, and SHALL never store costs, private notes, client data or images. A metadata entry SHALL apply only when the canonical `page117.reviews` contains an entry with the same `id` and `key`; hidden, removed or mismatched-key entries and `featuredReviewId` SHALL be ignored by readers and never published. Canonical membership and `visible` remain the sole authority. `pageStore117` SHALL save canonical page changes and lateral metadata through the existing optimistic/rebase/conflict path, atomically when the store supports batch or with canonical-first retry and orphan pruning otherwise; a stale/incomplete lateral SHALL never make a visible review disappear or corrupt page117.

#### Scenario: Legacy page117 remains valid

- **WHEN** a stored `page117` has no lateral metadata, or `pageMeta118` is absent/corrupt/invalid
- **THEN** `page117` and all legacy reviews pass the unchanged v1.17 validators and render as before
- **AND** the first visible review acts as the effective featured review with no optional metadata

#### Scenario: Save review metadata and featured choice laterally

- **WHEN** a permitted florist saves source, quote, tag, background or highlights a visible review
- **THEN** the canonical `page117` keeps only legacy review fields and `pageMeta118/global` stores the versioned metadata/`featuredReviewId` bound to the canonical `id`+`key`
- **AND** a concurrent edit to the same review/featured choice raises the existing conflict path instead of overwriting silently
- **AND** invalid values or limits fail before writing with no partial canonical or lateral record

#### Scenario: Hidden or removed review never leaks its metadata or featured id

- **WHEN** the canonical review named by `featuredReviewId` is hidden (`visible: false`) or removed from `page117`
- **THEN** readers ignore that lateral entry and any public response omits the review, its metadata and its featured id
- **AND** the effective featured review falls back to the first canonical visible review or to none
- **AND** an orphan entry with a different key or id is ignored and pruned on the next lateral save

### Requirement: Frozen v1.17 reader and writer remain compatible with new records and records survive code rollback

The change SHALL prove compatibility against a frozen v1.17 copy of readers and writers, not only current code: `readDates547`/calendar checks, `checkSettingPage117`/`readSettingPage117`/`readModelPage117`/`readPagePosts117`, `saveDates547` and `pageStore117`. A local synthetic pull containing new canonical records plus `calendarMeta118` and `pageMeta118` SHALL be accepted by the v1.17 reader without error, preserving/ignoring unknown lateral records and reading the same canonical fields; the v1.17 writer SHALL subsequently update `dates117` and `page117` without deleting or changing the lateral records' stable ids/versions; the new reader SHALL merge valid metadata and ignore orphans. Ids `global` and review ids SHALL remain stable, unsupported lateral versions SHALL be refused by the new writer, and rollback SHALL be code-only (Web back, then Worker if needed) without restoring a snapshot or overwriting newer writes. Deployment SHALL put the new Worker first and the new Web second; Worker/backup/carry/retention SHALL preserve both lateral entities without a schema migration. All compatibility tests SHALL use synthetic data only.

#### Scenario: Frozen v1.17 reader receives new records

- **WHEN** the frozen v1.17 reader loads a synthetic store/pull containing canonical `setting`/model records plus `calendarMeta118/global` and `pageMeta118/global`
- **THEN** it does not throw or reject the records, can still read the unchanged canonical `dates117`/`page117` values and ignores or safely stores the lateral entities
- **AND** its UI/domain projections match those from the same canonical records without laterals

#### Scenario: Old writer changes canonical records after laterals exist

- **WHEN** the frozen v1.17 writer updates `dates117` or `page117` after the new version created lateral records
- **THEN** the lateral records keep their schema versions, ids and previous contents
- **AND** the new reader re-evaluates the laterals against the updated canonical ids/keys, applies still-valid ones and ignores/prunes orphans without losing the old writer's changes

#### Scenario: Code rollback and redeploy without snapshot

- **WHEN** the new Web/Worker are rolled back to the earlier release with no snapshot restore and later redeployed
- **THEN** canonical and lateral records remain intact in the generic store, the v1.17 app reads/writes canonical records normally and ignores laterals, and the redeployed v1.18 app re-applies only valid laterals
- **AND** unsupported lateral versions or invalid ids are rejected/ignored without touching canonical data

### Requirement: Cost freshness and selective price publication use existing records

The existing material field `costChecked117` SHALL be the single source of cost-review freshness. A cost SHALL be treated as unreviewed when the field is absent or invalid, in the future, older than 72 hours relative to the evaluation instant, or older than a subsequent cost change. This rule SHALL live in shared price logic and be shared by the app price pages and the public page builder, without adding fields to page records or exposing cost values. Existing modes `off`, `all` and `some` with coherent `priceDecision` generation SHALL keep governing publication: an unreviewed/expired cost pauses `all` for any visible bouquet and pauses only affected selections in `some`. «Ya revisé los costos de hoy» SHALL write only fresh `costChecked117` values on relevant materials through the existing material writer/CAS and `catalogo` permission, with no price/cost/stock/page-setting change.

#### Scenario: Fresh review publishes an authorized price

- **WHEN** all selected materials have a valid `costChecked117` no older than 72 hours and no later cost change, and the bouquet is visible and selected in the current price decision
- **THEN** the public response includes its authorized `prices.fromCents` and sizes, and the app considers the cost reviewed

#### Scenario: Expired review pauses publication

- **WHEN** a visible selected bouquet uses a material whose review is older than 72 hours
- **THEN** the app reports the pause and exposes the review action, and the public response carries no price for that bouquet
- **AND** in `all` mode any such visible bouquet prevents all visible prices from publishing, matching the existing rule

#### Scenario: Review action is scoped and permission-checked

- **WHEN** a permitted florist confirms «Ya revisé los costos de hoy»
- **THEN** only `costChecked117` of the relevant materials is updated at the current instant and prices are not modified
- **AND** without `catalogo`, with a stale revision or after session revocation, nothing is written and the cause is shown

### Requirement: Public page exposes only visible authorized metadata and never exposes private recortes

The existing read-only public response SHALL remain version `1`, route, cache and rate-limit behavior, and SHALL add only optional whitelisted fields derived from canonical visible records and valid laterals: top-level `featuredReviewId` only when it names a canonical visible review, and per visible review optional `id`, `source`, `quote`, `tag` and `background` alongside required `key` and `alt`. Hidden or removed reviews, their metadata, their featured id and their image keys SHALL NOT appear in the response, image endpoint or cache. The response SHALL NOT include costs, recipes, materials, factors, notes, clients, orders, quotes, accounts, reference photos, orphan lateral entries, local drafts or any private recorte/capture from design inputs. The public image endpoint SHALL serve only keys in the current response. A legacy public consumer SHALL still read the response; a v1.18 landing reader SHALL ignore invalid optional metadata, fall back to `key`/`alt` or packaged content if response fails, and present featured+deck when valid. Neither repository artifacts nor fixtures SHALL copy or expose private recortes or real reviews. For bouquets, the durable v1.18 marker `setting.page117.published.bouquets = true` SHALL keep an explicitly hidden-empty catalog authoritative (`published.bouquets = true`, `bouquets = []`). Without that marker, a legacy state with no published visible bouquet SHALL NOT empty the storefront: it SHALL report `published.bouquets = false` with `bouquets = []` so the landing keeps its packaged public catalog, while a legacy state with at least one visible bouquet SHALL publish only the visible ones and never revive hidden ones.

#### Scenario: Public response includes only visible authorized review data

- **WHEN** the public page is requested for a workshop with visible and hidden reviews, lateral metadata and a featured selection that may point to a hidden review
- **THEN** the response lists only canonical visible reviews with validated optional metadata and exposes `featuredReviewId` only if it points to a visible canonical review
- **AND** hidden reviews/laterals, orphan entries, private recortes, reference photos and non-whitelisted fields are absent and their images return 404
- **AND** when the stored featured review is hidden, the effective featured is the first visible or none, without revealing the hidden id

#### Scenario: Legacy empty storefront does not hide the packaged catalog

- **WHEN** the stored legacy state has no visible published bouquet and no explicit v1.18 bouquets marker
- **THEN** the response reports `published.bouquets = false` and an empty list, and the landing keeps its packaged public catalog
- **AND** if the same state has an explicit v1.18 marker (`published.bouquets = true`) the response keeps `published.bouquets = true` and the landing stays empty without reviving hidden bouquets or photos
- **AND** a legacy state with some visible and some hidden bouquets publishes only the visible ones, never the hidden ones

#### Scenario: Old and new landing readers stay compatible

- **WHEN** the landing receives an old response with only `key`/`alt`, a new response with optional metadata, or an error/timeout
- **THEN** the v1.18 reader tolerates missing/invalid metadata, renders featured and deck from valid fields and falls back to packaged data on failure
- **AND** an old reader that only knows `key`/`alt` still renders the returned reviews without error

#### Scenario: Public route contract and privacy remain unchanged

- **WHEN** the public page/image endpoint is called with an unknown key, unsupported method, missing published-workshop configuration or over the rate limit
- **THEN** it responds as before (404/405/429) without revealing existence or private data
- **AND** no private recorte, local draft, cost, recipe, material, factor, note, client, order, quote, account or reference photo enters the public projection or cache

### Requirement: Photos, permissions and retention survive without destructive migration

The change SHALL keep photo staging, type/size validation, random 32-hex keys, atomic page save, first-visibility companion, optimistic revision and reference-photo blocking on the real Worker path. Existing `settingPageImageKeys117` and server retention protection SHALL continue counting all review image keys, visible or hidden, plus Nosotras and post photos; moving/hiding a review SHALL NOT delete an image still referenced. `catalogo` permission SHALL gate dates, page, cost-review and lateral writes, with revoked/stale sessions writing nothing. No destructive migration, rewrite or deletion of existing dates, page, reviews, photos, models, posts, orders, payments, accounts or lateral records SHALL occur. Backup/carry/export SHALL preserve both lateral entities when the new version runs; a missing lateral in an older backup/export SHALL read as empty without data loss.

#### Scenario: Existing data survives deploy and rollback

- **WHEN** the change is deployed over existing workshops and later rolled back by code without a snapshot
- **THEN** all existing dates, page settings, legacy reviews, photos, models, posts, orders, payments and valid lateral records remain readable and are not deleted or coerced
- **AND** any record containing lateral entities remains compatible with the frozen v1.17 reader/writer path

#### Scenario: Privacy and permissions fail closed

- **WHEN** a photo key is a reference photo, a write lacks `catalogo`, a session is revoked or a page/lateral record is invalid
- **THEN** the Worker or writer rejects the write without partial canonical/lateral records, public exposure or image serving
- **AND** synthetic tests use only fictional data and do not write real workshop data
