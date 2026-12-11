## MODIFIED Requirements

### Requirement: Florist sounds mark the shop's achievements

The phone app SHALL play one short real foley sound at each of these moments, with the vibration each one already has. Ignacio chose the sounds by ear on 9 Dec 2026:
- a quote becomes an order: the basket;
- the florist says that she sent a quote, with «Ya la mandé»: the pluck. Returning from the share sheet SHALL play no sound and no vibration, because no platform tells that the message went out;
- a payment is registered in the order's payments: the coin, or the coins when that payment covers the remaining balance. The deposit saved while converting a quote into an order is part of that order's basket;
- an order is delivered: the small wave;
- the florist taps a bouquet card in «Catálogo», «Desde un ramo» or «Venta en tienda»: the glossy page, with no vibration.

«Preferencias» SHALL offer «Sonidos», on by default and stored only on this phone like the other preferences, with the hint «Ramos, envíos, pagos y entregas». The app SHALL play no sound when «Sonidos» is off or the phone is in silent or vibrate mode. It SHALL also play none while typing, when changing tabs, on notices or errors, or when a payment is cancelled.

The web app SHALL play no sound, and «Sonidos» SHALL be disabled there with «Solo en la app del teléfono». Each sound SHALL last 0.6 s or less, and all of them together SHALL weigh under 100 KB. Sounds SHALL NOT need microphone access or background playback. If the audio module is missing or cannot load, the app SHALL keep working in silence.

#### Scenario: Registering the payment that settles an order
- **WHEN** the florist saves a payment equal to the remaining balance with «Sonidos» on
- **THEN** the coins play once and the success vibration fires
- **AND** a partial payment plays the single coin instead.

#### Scenario: Turning sounds off
- **WHEN** the florist turns «Sonidos» off and delivers an order
- **THEN** no sound plays and the success vibration still fires
- **AND** «Sonidos» is still off after the app restarts.

#### Scenario: Phone in silent mode
- **WHEN** the phone is in silent or vibrate mode and the florist sends a quote
- **THEN** no sound plays.

#### Scenario: Cancelling a payment
- **WHEN** the florist taps «Confirmar anulación» on a payment
- **THEN** no sound plays.

#### Scenario: Web app
- **WHEN** the florist opens «Preferencias» in the web app
- **THEN** «Sonidos» is off and disabled with «Solo en la app del teléfono»
- **AND** no moment plays a sound.

#### Scenario: Returning from the share sheet
- **WHEN** the florist returns from the Android share sheet, after choosing an app or closing it
- **THEN** the quote is «Por responder» and no sound or vibration celebrates it
- **AND** the pluck plays with its vibration only when she taps «Ya la mandé».
