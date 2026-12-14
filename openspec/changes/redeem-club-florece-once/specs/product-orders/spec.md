## ADDED Requirements

### Requirement: A full Club Florece card is redeemed only once

The domain SHALL count one flower per delivered, fully paid order of 500 MXN or more without shipping, bought inside the club dates and not a club gift. A redemption SHALL belong to the group of merged client cards, carry the card number the florist saw and a fixed id per group and card, and its gift order SHALL carry an id derived from it, so that a repeated redemption of the same card never counts twice and every phone writes the same gift order id. Server-side rejection of a second redemption record is out of scope until the sync change adds a `redemption` entity.

#### Scenario: Two taps on the same full card

- **WHEN** the florist taps redeem twice on card 1 of a client with 16 flowers
- **THEN** the first tap redeems card 1 and the second is rejected as already redeemed, and card 2 stays available only as its own redemption.

#### Scenario: Two phones redeem offline

- **WHEN** two phones redeem card 1 of the same client offline and sync later
- **THEN** both write the same redemption and gift order ids, the domain counts one redemption for the card whatever order the records arrive in, and the gift order id is the same on both phones.

#### Scenario: One person with two merged client cards

- **WHEN** card 1 is redeemed from one client card on one phone and from the other merged card on another phone
- **THEN** both use the group's redemption id, or, if a phone did not know the merge yet, the merge keeps one redemption for the group's card 1 and reports the other so its gift is cancelled.

#### Scenario: Two records of one card meet after a gift was delivered

- **WHEN** two records of card 1 of the same group meet and one of their gift orders was already delivered
- **THEN** the merge keeps the record with the delivered gift and reports the other so its gift is cancelled; if both gifts were delivered, the other is reported as an extra gift and its 8 flowers stay spent, so two records of one card never give 16 flowers 3 gifts. An undo that races a delivery of the same record is out of scope until the sync change (task 3.3).

#### Scenario: One phone undoes card 1 while another redeems card 2 offline

- **WHEN** both records meet after the sync, leaving card 2 active and card 1 undone
- **THEN** the card in hand is card 1, it can be redeemed again with a new gift order id, and card 2 can still be undone as the latest card.

#### Scenario: An order that already counted is cancelled

- **WHEN** an order that counted is cancelled after its card was redeemed
- **THEN** the redemption stays and the next card owes that flower.

#### Scenario: The redemption is undone

- **WHEN** the florist undoes the latest redemption before its gift is delivered
- **THEN** the 8 flowers return to the card, the gift order is cancelled, and redeeming the same card again uses a new gift order id.

#### Scenario: Undo with an unknown gift state

- **WHEN** the app does not know the state of the gift order
- **THEN** the undo is rejected instead of being treated as not delivered.
