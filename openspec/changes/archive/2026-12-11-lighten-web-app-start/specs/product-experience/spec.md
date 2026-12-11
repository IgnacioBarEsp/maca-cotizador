## ADDED Requirements

### Requirement: Light web start with its fonts offline

The web app SHALL load its six interface fonts as Latin-subset WOFF2 files shipped with their OFL licenses, while the Android and iPhone builds keep the full TTF files. The page SHALL NOT preload the fonts. Every font and script that the web export ships SHALL be precached by the service worker, and every file in the web export SHALL be served at a path that the host answers with the file rather than a redirect; building the service worker SHALL fail and name the path otherwise. The web bundle SHALL omit native-only worklet data.

While the app is open, a 12 s poll that brings nothing new SHALL NOT reread every record or redraw the screens, and SHALL still move the time shown as «Última actualización desde tu cuenta». A push, a download, a conflict, a missing record, a failure, an epoch change, a change of order permission or a different sync state SHALL refresh the screens. When the read that refreshes the screens fails, every later poll SHALL read again until one succeeds, and only the newest read SHALL reach the screens, so a slower older read never hides newer data.

#### Scenario: Opening without a connection
- **WHEN** the florist opens the web app with no connection after one visit online
- **THEN** every screen uses MACA's fonts and not the system ones.

#### Scenario: A path the host would redirect
- **WHEN** any exported file, precached or not, has a character such as «@» or «+» in its path
- **THEN** building the service worker fails and names the path
- **AND** nothing is published with that file.

#### Scenario: A font left out of the offline copy
- **WHEN** an exported font is not in the precache list
- **THEN** building the service worker fails and names the font.

#### Scenario: A quiet poll
- **WHEN** a 12 s poll finds nothing to send or download
- **THEN** no screen redraws and no record is reread
- **AND** «Última actualización desde tu cuenta» shows the time of that poll.

#### Scenario: A poll with news
- **WHEN** a poll downloads an order, sends a change, meets a conflict or a failure, or the order permission changes
- **THEN** the screens refresh and show the new state.

#### Scenario: The read for the screens fails
- **WHEN** a poll downloads an order but reading it for the screens fails
- **THEN** the next poll reads again even if it brings nothing new
- **AND** the order appears and the notice that the screen could not be updated goes away.

#### Scenario: An older read ends last
- **WHEN** a read started by a save ends after a newer read that already shows an order just downloaded
- **THEN** the screens keep the newer data and the order stays visible.

#### Scenario: Phones keep their fonts
- **WHEN** the Android or iPhone build is exported
- **THEN** it carries the same TTF fonts as before and no WOFF2 file.
