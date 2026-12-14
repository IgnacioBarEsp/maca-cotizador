## ADDED Requirements

### Requirement: A full Club Florece card is redeemed only once

The domain SHALL count one flower per delivered, fully paid order of 500 MXN or more without shipping, bought inside the club dates and not a club gift. A redemption SHALL carry the card number the florist saw and a fixed id per client and card, and its gift order SHALL carry an id derived from it, so that a repeated redemption of the same card never creates a second gift.

#### Scenario: Two taps on the same full card

- **WHEN** the florist taps redeem twice on card 1 of a client with 16 flowers
- **THEN** the first tap redeems card 1 and the second is rejected as already redeemed, and card 2 stays available only as its own redemption.

#### Scenario: Two phones redeem offline

- **WHEN** two phones redeem card 1 of the same client offline and sync later
- **THEN** both write the same redemption and gift order ids, the second is answered with the stored record, and only one gift exists.

#### Scenario: An order that already counted is cancelled

- **WHEN** an order that counted is cancelled after its card was redeemed
- **THEN** the redemption stays and the next card owes that flower.

#### Scenario: The redemption is undone

- **WHEN** the florist undoes the latest redemption before its gift is delivered
- **THEN** the 8 flowers return to the card, the gift order is cancelled, and redeeming the same card again uses a new gift order id.
