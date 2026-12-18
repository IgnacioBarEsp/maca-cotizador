## ADDED Requirements

### Requirement: Distinguish an explicit discount from a freely typed final price

The v1.17 editor SHALL distinguish a freely typed price from the explicit discount and promotion actions. The additional reason check SHALL apply only to the explicit action and the customer review of a discounted option, without changing the existing price reader or blocking storage of a valid draft. For the v1.17 explicit discount action and customer review only, this requirement SHALL take precedence over the earlier general permission to review discounts without a reason. A low amount alone SHALL NOT trigger this requirement. Recalculation, free price entry and private storage SHALL continue to accept an omitted reason.

#### Scenario: Subtract an amount
- **WHEN** the florist supplies a positive amount smaller than the displayed price and a nonblank reason on a complete current option
- **THEN** the fixed price is the difference in cents, the reason is private and the other option is unchanged.

#### Scenario: Apply a current promotion
- **WHEN** a promotion is applied on either boundary of its inclusive local date interval
- **THEN** the price is computed from the first regular reference, rounded once to cents, with an automatic private reason and without stacking a prior adjustment.

#### Scenario: Reject invalid adjustments
- **WHEN** the amount is invalid, the discount would exhaust the price, a promotion is out of date or the displayed scope is no longer the same object, including after a same-session reload with equal field values
- **THEN** neither option nor its typed value changes.

#### Scenario: Review discounted options
- **WHEN** a reason is cleared from a discounted option before presentation
- **THEN** storage remains possible and customer review blocks that option until its reason is restored, while an ordinary manually entered price needs no reason.

#### Scenario: Preserve price intent
- **WHEN** the recipe changes after the discount and the proposal is subsequently reviewed
- **THEN** the fixed price remains in effect and the private reason is absent from the customer projection.
