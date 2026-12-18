## ADDED Requirements

### Requirement: Manage device preferences in the connected web app

The connected web app SHALL store appearance, sound, vibration, reduced motion, large text and PIN lock on the device and apply them without syncing or changing workshop data.

#### Scenario: Choose appearance

- **WHEN** the florist chooses Día, Noche or Como en este dispositivo
- **THEN** the class night applies immediately to the whole web app (following the system preference after a change while Como en este dispositivo is chosen) and the choice is restored after reload

#### Scenario: Toggle sound, vibration, reduced motion and large text

- **WHEN** the florist toggles sound, vibration, reduced motion or large text
- **THEN** the choice is saved on the device, reduced motion removes animations and transitions across the web app, large text raises the root size to 140 %, sounds use HTMLAudioElement with the assets in assets/sounds when the browser can play audio, and vibration uses navigator.vibrate when it exists
- **AND** «Probar entrega» plays the delivery sound and vibration when those preferences are on

#### Scenario: Lock with PIN

- **WHEN** the florist sets a PIN
- **THEN** the app asks for it on open and after 15 minutes without activity, warns that local data is not encrypted and does not lock without a PIN
- **AND** the PIN screen is a modal dialog that cannot be dismissed with Escape, traps focus and captures every key
- **AND** after 5 wrong PINs the app waits 30 seconds, doubling the wait for each further group of 5 up to 15 minutes, persisted in localStorage
- **AND** «Olvidé mi PIN» only removes the PIN and unlocks when signing out succeeded; unsent changes stay parked on the device for the next sign-in

#### Scenario: Keep preferences on the device

- **WHEN** preferences are saved
- **THEN** they are not synced and do not change workshop data
