## ADDED Requirements

### Requirement: Price change notice

When the florist saves a new price, a new season price or a deactivation of a flower or supply that bouquets use, the product SHALL tell her how many bouquets changed price. Bouquet prices SHALL update by themselves, without editing each bouquet. Drafts that use it SHALL show the price notice of `product-quoting`, and sent quotes SHALL keep their prices.

#### Scenario: A flower used by three bouquets
- **WHEN** the florist saves a new price for a fictitious rose used by three bouquets
- **THEN** the product says «Listo. Cambió el precio de 3 ramos.»
- **AND** the three bouquets show their new price at 100 %.

#### Scenario: A flower that no bouquet uses
- **WHEN** the florist saves a new price for a flower that no bouquet uses
- **THEN** the product only confirms that it saved the price.
