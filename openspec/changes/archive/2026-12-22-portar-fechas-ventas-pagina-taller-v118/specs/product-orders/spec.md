## ADDED Requirements

### Requirement: Season sales keep settlement and refund accounting unchanged

The v1.18 sales screen SHALL remain a read-only projection of the existing order and payment records. It SHALL reuse `readSales117`, `salesRows117`, `sales117` and `paymentSummary` without changing their formulas, tables, sync events or write paths. The period SHALL filter by order delivery date inclusively. Total acordado SHALL include non-practice, non-cancelled orders in the period; Cobrado and Por cobrar SHALL be the existing per-order `paid` and `balance` totals net of all current reversals, independent of the payment effective date; settlement SHALL be expressed by the existing paid/balance/percentage figures and SHALL NOT create a new settlement event or metric. A cancelled order, including one cancelled with refund, credit or no outcome, SHALL be excluded as today; if reactivated and no longer cancelled, it SHALL count with its effective current payments. Practice orders SHALL be excluded. Bouquet ranking SHALL use the existing split of items, excluding shipping and additional details. Reading, changing period, retrying or leaving the screen SHALL NOT create or modify orders, payments, quotes or reports.

#### Scenario: Period shortcuts and inclusive delivery dates

- **WHEN** the florist selects 7, 30 or 90 days or writes custom dates
- **THEN** only non-practice, non-cancelled orders whose delivery date falls inclusively in the range contribute to the summary and charts
- **AND** an order delivered on the first or last day of the range is included, while one outside the range is excluded

#### Scenario: Payment reversal nets into collected and outstanding

- **WHEN** an order in the range has a payment and a later negative reversal in the current records
- **THEN** Cobrado and Por cobrar reflect the net existing `paymentSummary` amounts even if the reversal effective date is outside the selected period
- **AND** no new refund metric, payment record or mutation is created

#### Scenario: Cancelled or refunded order is excluded and reactivated order returns

- **WHEN** an order in the range is cancelled with a refund, credit or no outcome
- **THEN** it is excluded from Total acordado, order count, Cobrado, Por cobrar and ranking
- **AND WHEN** that order is reactivated so it is no longer cancelled, it counts again with its current effective payments and balance

#### Scenario: Practice, shipping, extras and split bouquets keep existing ranking rules

- **WHEN** the range includes practice orders, shipping, additional details or an order with two bouquets
- **THEN** practice orders are excluded
- **AND** Total acordado uses the order total, while Ramos más pedidos ranks each bouquet separately by its item amount and count, excluding shipping and details
- **AND** the average uses the existing half-up rounding from `sales117`

#### Scenario: Read-only and session-scoped behavior

- **WHEN** the session ends, changes workshop or is revoked during loading, or the range is invalid/empty/error
- **THEN** the previous workshop figures are discarded, no write is attempted and the screen shows its distinct message or retry path
- **AND** the read remains scoped to the current workshop and session
