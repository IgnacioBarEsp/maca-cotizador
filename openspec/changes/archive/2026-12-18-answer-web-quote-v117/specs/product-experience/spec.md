## ADDED Requirements

### Requirement: Record the customer response to a web quote

The workshop SHALL record and correct the response to a sent proposal without changing quoted prices or booking an order.

#### Scenario: Agree on the second bouquet

- **WHEN** the florist selects the second of two options and records acceptance
- **THEN** the selected option and its price persist on reopening, ready to start booking

#### Scenario: Explore and change an agreement

- **WHEN** the florist views the other option
- **THEN** the agreement remains unchanged until an explicit confirmation, and the change can be undone

#### Scenario: Correct an answer

- **WHEN** the florist declines, undoes or corrects a response before booking
- **THEN** the list and detail reflect the decision and preserve the original shareable proposal

#### Scenario: Reject a conflicting answer

- **WHEN** an obsolete or foreign session submits an answer or a client alters frozen data
- **THEN** the application and server reject the invalid write without changing the stored proposal
