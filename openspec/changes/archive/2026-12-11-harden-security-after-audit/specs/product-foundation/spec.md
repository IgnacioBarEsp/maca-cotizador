## ADDED Requirements

### Requirement: Bounded and rate-limited API requests
The Worker SHALL refuse a JSON body above the limit of its route (64 KB for `link` and `revoke`, 4 MB for `push`) with 413 `payload_too_large`, checking the declared length and the bytes read, before parsing it. When the rate limiting binding is configured, every `/api/v1/` request SHALL count against its client IP (an IPv6 address by its /64) before any D1 read and against its account after authentication, and SHALL answer 429 `rate_limited` when either is spent. A missing or failing limiter SHALL let the request continue. The limit bounds D1 reads and CPU; it does not protect the daily request quota.

#### Scenario: Oversized body without a credential
- **WHEN** a caller sends more than 64 KB to `POST /api/v1/link`, with or without a declared length
- **THEN** the Worker answers 413 `payload_too_large` and does not parse the body

#### Scenario: Spent IP
- **WHEN** an IP without a credential passes its requests per minute
- **THEN** the Worker answers 429 `rate_limited` without reading D1

#### Scenario: Client keeps its outbox
- **WHEN** the app receives 413 or 429 on a push
- **THEN** the pending operations stay in the outbox, the saving state shows them as pending, and a later sync sends each one once

#### Scenario: Photo queue meets the limit
- **WHEN** the server answers 429 to a photo upload
- **THEN** the app stops that pass and keeps that photo and the remaining ones queued

### Requirement: Diagnostics headers off by default
The Worker SHALL add the per-request D1 statement and retry headers only when `DIAGNOSTICS` is `1`.

#### Scenario: Production answer
- **WHEN** a linked device pulls from a Worker without `DIAGNOSTICS=1`
- **THEN** the response carries neither `x-d1-statements` nor `x-batch-retries`
