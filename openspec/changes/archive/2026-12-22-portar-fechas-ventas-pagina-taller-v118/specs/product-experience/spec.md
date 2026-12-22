## ADDED Requirements

### Requirement: Workshop dates and promotions use the v1.18 almanac, lists, and short sheets

The workshop SHALL present Fechas y promociones in the v1.18 order and visual language: a twelve-month almanac strip with marks and an accessible legend for días sin envío, fechas fuertes, promociones and próximas fechas especiales; then Fechas especiales, Días sin envío, Fechas fuertes and Promociones. Fechas especiales SHALL appear as calendar sheets with a bell switch, a master switch, a summary of how many dates notify, the next six dates with an option to show all, and add/edit sheets. Fechas fuertes SHALL appear as ribbons and Promociones as kraft tags with their discount seal. New peaks and promotions SHALL offer live previews, quick date presets or 10/15/20/25 percent shortcuts, and the existing limits and date/range/percentage validations. The screen SHALL keep the existing two-phone questions placed with their section or row, loading/error/read-only states, the existing delivery warning for closed days, collection still available, and voluntary promotion use in quoting without changing budget search. All actions SHALL remain reachable by visible controls with keyboard and focus return; long press (500 ms), right click, the ContextMenu key or Shift+F10 SHALL be shortcuts that open the same action sheet or anchored popover, never the only route. The screen SHALL use the existing `Dates547` model, `saveDates547` writer, `datesChange117` guard and `offerDates117` reader without changing the canonical `dates117`/`noDeliveryDates` JSON. Factory-annual-date removal SHALL be stored in the versioned lateral `calendarMeta118/global` record described in the data-model requirement, with the same `quitaEspecial` flow: hide from lists/reminders/editing, show «Quitaste …» with `Deshacer`, and restore the exact previous slot/state when undone. Dated rules—closed days, peaks, promotions, annual dates and their removal/restoration—SHALL be non-retroactive: they affect future evaluation, reminders and offers only and SHALL NOT rewrite existing orders, promised delivery slots, past occurrences, saved quotes or discounts already applied.

#### Scenario: Almanac strip and legend show the next twelve months

- **WHEN** a florist opens Fechas y promociones with upcoming closed days, peaks, promotions and annual dates
- **THEN** the strip shows twelve months starting with the current one, marks each month with the counts and symbols of each type, highlights the current month and exposes a textual summary for assistive technology
- **AND** the legend names each mark without relying on color alone

#### Scenario: New peak and new promotion sheets show a live preview

- **WHEN** the florist opens Añadir fecha fuerte or Añadir promoción
- **THEN** the ribbon or kraft tag updates with the name, date range and discount as the florist types
- **AND** the peak sheet offers the forever-date shortcuts and the promotion sheet offers 10, 15, 20 and 25 percent shortcuts
- **AND** invalid names, reversed ranges, dates outside the calendar or a discount outside 0–100 exclusive are refused with the existing messages and no write

#### Scenario: Long press or context menu opens the same actions as visible controls

- **WHEN** the florist uses long press, right click, ContextMenu or Shift+F10 on a date, closed day, peak or promotion
- **THEN** a bottom sheet opens on a phone or an anchored popover on a fine pointer, with the same actions available through a visible focusable control
- **AND** closing it with Escape, cancel or outside click returns focus to the row that opened it

#### Scenario: Removal and repeat next year are reversible

- **WHEN** the florist confirms Quitar or Repetir el próximo año
- **THEN** the removed entry disappears or the copied peak/promotion appears with its date moved one year forward and no duplicate name/date
- **AND** Deshacer restores the exact previous list while the calendar revision is unchanged, and a changed revision explains stale data instead of overwriting it

#### Scenario: Factory annual date is removed reversibly like any special date

- **WHEN** the florist removes a factory annual date and later chooses Deshacer
- **THEN** only its stable id is added to the lateral `calendarMeta118/global.removedAnnual`; canonical `dates117` keeps all eight fixed entries unchanged
- **AND** the date disappears from lists, reminders and editing while the mark exists, and Deshacer clears the mark and restores its previous name, day, lead time and notification state
- **AND** existing orders, promised slots, past occurrences, saved quotes and applied discounts remain untouched by the removal or undo

#### Scenario: Unauthorized or invalid calendar changes write nothing

- **WHEN** a session lacks `catalogo`, a list is full, the calendar revision is stale, or the server rejects the calendar
- **THEN** the screen explains the cause, keeps the current calendar and any input, and performs no partial write
- **AND** a promotion offered in quoting remains limited to valid current promotions and is still applied only when the florist chooses it

### Requirement: Season sales use the v1.18 read-only presentation with charts and period shortcuts

The workshop SHALL show Ventas por temporada as a read-only v1.18 screen: period shortcuts for 7, 30 and 90 days plus custom Desde/Hasta dates, opening on the last 30 inclusive days; a kraft summary with Total acordado, order count, average, Cobrado, Por cobrar, percentage collected and ten drawn banknotes reflecting the collected percentage; a drawn chart of what came in per day (when the range is 10 days or fewer) or per week starting Monday, split between collected and outstanding; and a Ramos más pedidos ranking with a top-five plus Otros chart and list. The screen SHALL reuse `readSales117` and `sales117`/`salesRows117` with the current session snapshot check and SHALL NOT write any record or persist the report. Each chart SHALL include an accessible text/table alternative, use the Day/Night tokens, reflow at 200 percent without horizontal overflow and avoid motion when reduced motion is active. Loading, empty, invalid range, error and revoked-session states SHALL be distinct and SHALL never show stale results for another workshop or session.

#### Scenario: Open with thirty days and switch periods

- **WHEN** a florist opens Ventas por temporada and chooses 7, 30 or 90 days or custom dates
- **THEN** the date fields update to the inclusive range from `startSales117(today, 7|30|90)` or the chosen dates
- **AND** the summary, banknotes and charts recalculate from the same read rows without writing anything

#### Scenario: Summary shows existing figures and ten banknotes

- **WHEN** the selected range has matching non-cancelled, non-practice orders
- **THEN** Total acordado, count, average, Cobrado, Por cobrar and percentage match `sales117`
- **AND** the ten banknote illustration exposes an accessible label with the same rounded percentage and filled count, and the summary shows the same percentage in text

#### Scenario: Charts bucket by delivery date and rank bouquets separately

- **WHEN** the selected range is ten days or fewer or more than ten days
- **THEN** the first chart buckets each order by its delivery day or by the Monday of its delivery week respectively, summing current collected and outstanding amounts for those orders
- **AND** the second chart ranks bouquets by item count then amount, shows at most five and groups the rest as Otros, excluding shipping and extra details, with an accessible table for both charts

#### Scenario: Empty, invalid, failed or revoked states

- **WHEN** dates are reversed or invalid, no orders match, the read fails, or the session is revoked while loading
- **THEN** the screen shows the corresponding message, keeps no stale workshop figures and offers only a safe retry/back path
- **AND** no order, payment or report is written

### Requirement: Mi página presents five sections with synchronized local preview

Mi página SHALL use the v1.18 presentation for its five sections—Ramos y precios, Vitrina 3D, Fotos de Nosotras, Reseñas and Blog y redes—with a start summary «Así se ve hoy» showing visible bouquets, how many show a price and the bouquet that opens the page. It SHALL keep the local preview built from safe HTML in a sandboxed iframe without scripts and with no referrer. From 851 px wide, the preview SHALL remain on the right in the start and every section while the left column changes to the active section's content and scroll position; the entrance/return transition SHALL be disabled under reduced motion. On narrower screens each section SHALL show a small preview before its rows that can be collapsed, remembering that local UI choice without writing workshop data. The preview SHALL reflect unsaved drafts of text, visibility, prices, photos and reviews, and SHALL never include costs, recipes, materials, client data, private notes, private recortes/design captures, hidden review metadata or keys not in the public projection.

#### Scenario: Desktop preview stays in place across sections

- **WHEN** a florist opens Mi página and moves between the five sections at 851 px or wider
- **THEN** the phone preview stays in the right column and shows the active section and its corresponding area while the left content updates
- **AND** with reduced motion the content changes without slide or transform animation

#### Scenario: Mobile preview is collapsible per section

- **WHEN** a florist opens a section on a narrower screen
- **THEN** a small preview appears before the section rows and can be collapsed and expanded with an accessible name and 48 px target
- **AND** the collapse state is remembered only for that browser session

#### Scenario: Unsaved edits appear only in the local preview

- **WHEN** the florist edits a name, visibility, price choice, photo or review without saving
- **THEN** the local preview reflects the draft change using escaped text and local object URLs
- **AND** the saved public response and stored records remain unchanged until a successful save

#### Scenario: Existing entry and return paths continue

- **WHEN** Mi página is opened from the menu or from a bouquet record
- **THEN** the bouquet record still opens its corresponding Ramos y precios edit context and going back returns to the origin through the navigation delivered by #651/#648

### Requirement: Precios «Desde» uses three cards and reviewed cost freshness

Ramos y precios SHALL replace the v1.17 price buttons with three illustrated options: Sin precios, Todos con «desde» and Solo algunos, mapped to the existing `off`, `all` and `some` modes, with an example of a visible bouquet showing its name and «sin precio», «desde $X» or «precio por revisar», and the existing status/selection behavior. A cost SHALL count as reviewed only when `costChecked117` is valid, not in the future, not older than 72 hours and not older than a later cost change; the same 72-hour rule already shown for materials SHALL be shared. When visible bouquets selected for price have unreviewed or expired costs, the screen SHALL show a warning naming up to three and the count of the rest, with «Ya revisé los costos de hoy» and «Ver Flores e insumos». Reviewing costs SHALL update only `costChecked117` on the relevant materials through the existing material writer with permission and revision checks, so prices become eligible without inventing prices or costs. No cost value SHALL appear in the public response or local preview.

#### Scenario: Choose one of the three price modes

- **WHEN** the florist selects Sin precios, Todos con «desde» or Solo algunos
- **THEN** the existing `prices` mode and coherent `priceDecision` generation are saved through `pageStore117`
- **AND** the public response publishes only authorized prices for visible, eligible bouquets

#### Scenario: Cost review expires after seventy-two hours

- **WHEN** a material used by a visible bouquet has no review, a future review, a review older than 72 hours, or a later cost change
- **THEN** its price is paused and the warning explains it with the existing 72-hour rule
- **AND** in Todos mode any paused visible bouquet pauses all prices; in Solo algunos mode only the affected selection stays unpublished

#### Scenario: Mark today's cost review

- **WHEN** the florist taps «Ya revisé los costos de hoy»
- **THEN** only the relevant materials' `costChecked117` is set to the current instant with the real material writer and `catalogo` permission
- **AND** the price state refreshes without changing package/season prices, stock, rules or page settings
- **AND** a stale or unauthorized write changes nothing and explains why

#### Scenario: No visible bouquets or no permission

- **WHEN** no bouquet is visible or the session cannot edit catalogue
- **THEN** the three price cards and review action are disabled or read-only with an explanation and no write is attempted

### Requirement: Reviews use a featured polaroid, polaroid deck, and reversible visibility

Reseñas SHALL present the visible featured review at the top as a polaroid with its channel, quote, order context, background and accessible image description, followed by a deck of the other visible reviews and an Agregar reseña action. Below, hidden reviews SHALL be listed under «Guardadas · no se ven» with «Volver a poner». The editor SHALL capture channel (WhatsApp, Instagram or Facebook), the review quote (260 characters max), the order context/tag (40 max), the optional background and the featured switch; it SHALL keep an accessible image description and validate the existing image key and text limits. Canonical `page117.reviews` SHALL keep only `id`, `key`, `alt` and `visible`; channel, quote, tag, background and featured selection SHALL be saved only in the versioned lateral `pageMeta118/global` record tied to the canonical review `id`+`key`, as defined in the data-model requirement. A star on another visible polaroid or the editor switch SHALL choose exactly one featured review from canonical visible reviews, with first-visible fallback when it is hidden or removed; a hidden or removed review, its metadata and its featured id SHALL never appear in the public response. Quitar SHALL hide while keeping the item with restore, and Borrar reseña SHALL remove with Deshacer. Edits SHALL use `pageStore117` rebase/conflict rules and lateral coordination so another phone's canonical or lateral changes are not overwritten silently.

#### Scenario: Featured review and deck render from saved reviews

- **WHEN** the florist opens Reseñas with visible stored reviews and a featured selection
- **THEN** the chosen featured review appears above the deck and the other visible reviews appear as polaroids in their stored order
- **AND** hidden reviews are absent from the deck and listed under Guardadas · no se ven with Volver a poner

#### Scenario: Add or edit review metadata

- **WHEN** the florist adds or edits a review with a source, quote, tag, optional background and image
- **THEN** canonical `page117` keeps only the legacy `id/key/alt/visible` review fields and the lateral `pageMeta118/global` stores the optional v1.18 metadata; the accessible description remains non-empty
- **AND** quote over 260 characters, tag over 40, invalid source/background or missing/invalid image is refused with the error beside the save action and keeps the draft

#### Scenario: Change the featured review

- **WHEN** the florist taps the star on another visible review or toggles the featured switch in the editor
- **THEN** exactly that review becomes featured and the previous one moves into the deck
- **AND** if the featured review is hidden or removed, public readers ignore its metadata/featured id and use the first visible review or none without invalidating the rest

#### Scenario: Hide, restore, remove and undo

- **WHEN** the florist hides a review, later chooses Volver a poner, or removes it with Borrar reseña
- **THEN** hiding and removing exclude it from the public response while keeping it stored when applicable
- **AND** Volver a poner restores visibility and Borrar reseña offers Deshacer that restores the review and previous featured selection while the revision is unchanged

#### Scenario: Concurrent review edits are not overwritten

- **WHEN** another phone changed the same review or featured selection before this save
- **THEN** the screen shows both values or asks which to keep, preserves the draft when possible and saves only after an explicit choice

### Requirement: Mi página saves photos and visibility safely and accessibly

Saving a photo or visibility change in Mi página SHALL use the existing `privatePhotos117` staging, `keepImage` validation and `pageStore117` writer, keeping canonical `page117`/`pagePosts117` unchanged in shape and saving any review metadata only through the lateral `pageMeta118/global` contract. A chosen photo SHALL remain a local draft until Guardar cambios; cancelling, invalid type/size or a failed save SHALL leave the stored records and public response unchanged and preserve the draft for retry. A successful save SHALL store only keys that pass validation and reference-photo blocking, keep hidden models/reviews/posts stored but absent from the public response and image route, keep hidden/removed review metadata and featured ids out of public output, and preserve `Deshacer` where the existing flow offers it. Controls SHALL be at least 48 px, sheet/dialog focus SHALL return to its opener, no gesture SHALL be the only path, and 200 percent text/zoom, Day/Night and reduced motion SHALL preserve reading, flow and static state.

#### Scenario: Unsaved or failed photo save changes nothing

- **WHEN** the florist selects a photo and cancels, chooses an invalid image, or the save fails or the session is revoked
- **THEN** the stored photo, page records and public response remain unchanged and the draft, error and retry path stay available
- **AND** no unreferenced draft key is served by the public image route

#### Scenario: Hidden content stays stored but unpublished

- **WHEN** the florist hides a bouquet, review or post and saves
- **THEN** the public response omits it and its image key is not served publicly
- **AND** showing it again restores its appearance without losing its content or order

#### Scenario: Reference photo is refused on the real write path

- **WHEN** a photo key already used by a quote or order is submitted for Mi página
- **THEN** the Worker rejects the write with the existing reference-photo reason and stores no partial page change

#### Scenario: Accessibility, motion and constrained states

- **WHEN** the screen is used by keyboard at 200 percent zoom, with reduced motion, Day or Night, no permission, or during loading/error
- **THEN** every action remains reachable with 48 px targets, focus is visible and returns to the opener, layout reflows without horizontal overflow and reduced motion disables non-essential movement
- **AND** read-only and error states explain the cause without pretending a save succeeded
