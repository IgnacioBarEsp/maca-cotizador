## ADDED Requirements

### Requirement: Rank budget options for v1.17

The v1.17 budget reader SHALL use the first regular reference and the lowest regular price for each available size. It SHALL ignore unselected promotions. For this reader only, the ordering and sale history rules below supersede the corresponding Quote by budget rules. It SHALL NOT write drafts or change the distributed budget reader.

#### Scenario: Offer every fitting size
- **WHEN** a positive budget reaches the regular minimum for one or more sizes
- **THEN** each fitting size is offered at the lower of the budget and its first regular reference, ordered by suggested amount descending and then by catalog order.

#### Scenario: Explain the shortfall
- **WHEN** all available sizes exceed the budget
- **THEN** at most three sizes are returned by ascending regular minimum, with the shortfall to that minimum and the first regular reference to open the editor.

#### Scenario: Withhold incomplete bouquets
- **WHEN** any size cannot be priced or a cost is pending
- **THEN** the entire bouquet is excluded until corrected, and a fresh query reflects season and availability.

#### Scenario: Identify the latest sale
- **WHEN** a size has quotes or orders in more than one workshop
- **THEN** only the latest eligible accepted sale of the same workshop, bouquet and size is reported, excluding cancellations, gifts and unaccepted options.
