## ADDED Requirements

### Requirement: Promotional price selection and customer card

Each quote reference SHALL preserve optional `isPromo` and `selected` flags compatibly. Selecting a reference SHALL record the selected `factorId` while preserving unrelated draft edits. A manually entered amount SHALL clear the promotional selection even when it equals a promotional price.

When a quote uses a promotional reference priced below its non-promotional base reference, the customer card preview SHALL strike through the previous regular price beside the new promotional price inside the total panel and show one discreet gold line naming the promotion (`Tarjeta B`). When no promo applies, the shared card and text SHALL remain unchanged.

#### Scenario: Customer card displays promo strike-through and gold label
- **WHEN** a florist selects a promotional workshop price lower than the regular price and opens the quote preview card
- **THEN** the card displays the regular price struck through next to the promotional total and a discreet gold line naming the promotion
- **AND** editing only the quote title before sending preserves the promotional mark and client savings display
- **AND** quotes without an active promotion render without strike-through prices or extra labels.
