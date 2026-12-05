## ADDED Requirements

### Requirement: Compatible promotional quote references

The shared dictionary SHALL accept optional boolean `isPromo` and `selected` properties on quote reference entries while keeping backward compatibility with clients and records that omit them. The Worker SHALL reject reference mutations on sent quotes (`frozen_quote:references`).

#### Scenario: Promotional reference round-trip across devices
- **WHEN** a new client creates a draft with a promotional reference marker (`isPromo: true`) and syncs through the Worker to another device
- **THEN** the Worker persists and delivers the marker cleanly
- **AND** changing only the title of the draft preserves the selected reference. Once the quote is sent (`enviada`), any mutation of `references` is rejected as `frozen_quote:references`.
