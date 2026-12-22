## MODIFIED Requirements

### Requirement: Encrypted, locked and linked app

The app SHALL store its data encrypted (SQLCipher on Android, IndexedDB encrypted with AES-GCM on the web), SHALL offer «Máxima seguridad» in «Avisos», off by default, on the app without the workshop web flags (the connected web app has its own PIN lock, in `product-experience`), and SHALL link a device only for an allowlisted account, receiving the user's `uid` for authorship. With «Máxima seguridad» on, the app SHALL open only after PIN, biometrics or passphrase and SHALL lock again after five minutes away from the app (and on the web also after five minutes without input) without discarding the open screen. With it off, the app SHALL open without asking and SHALL NOT lock for inactivity. Turning the option on or off SHALL NOT delete or lose local data, and a device that already had a passphrase or a phone lock before this option SHALL keep it on until it is turned off with the current passphrase or the phone lock.

#### Scenario: A non-allowlisted account

- **WHEN** an account outside the allowlist tries to link a device
- **THEN** the link is refused and no device is created.

#### Scenario: A new browser opens straight away

- **WHEN** MACA opens for the first time in a browser
- **THEN** it opens without a passphrase, the data is encrypted with a key kept in that browser, and it does not lock after five minutes without input.

#### Scenario: Turning «Máxima seguridad» on

- **WHEN** the florist turns the option on and writes a valid new passphrase twice
- **THEN** the same data key is wrapped by the passphrase, the browser no longer keeps it bare, the next opening asks for the passphrase and five minutes without input lock the app, and every record is still readable.

#### Scenario: Turning «Máxima seguridad» off

- **WHEN** the florist turns the option off and writes the current passphrase
- **THEN** the data key returns to the browser, the app opens without a passphrase from then on and no record is lost; a wrong passphrase changes nothing.

#### Scenario: A device that already had a passphrase

- **WHEN** a browser that had a passphrase before this option, or a phone that already had MACA, opens the new version
- **THEN** «Máxima seguridad» is on and the passphrase or the phone lock is asked as before.
