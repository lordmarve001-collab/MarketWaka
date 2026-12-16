# 0002. Data conventions

- Status: Accepted
- Date: 2026-12-12

## Context

Increments 1 to 12 add ledger, inventory, debtor and reporting tables. Without
conventions fixed up front, each table would invent its own id, money, tenancy and time
handling, and financial data would be easy to corrupt or mis-total.

## Decision

Follow these conventions from Increment 1 onward:

- **Primary keys are UUID** with `gen_random_uuid()` (from the `pgcrypto` extension,
  enabled in the baseline migration).
- **Money is `BIGINT` kobo** (1 naira = 100 kobo): integer arithmetic only, no floats.
- **Quantities are `NUMERIC(14,3)`**.
- **Every business-owned table carries `business_id`** and an index on it.
- **Timestamps are `TIMESTAMPTZ`**, stored in UTC.
- **Audit, message, correction and report tables are append-only.**

The baseline migration (`packages/db/prisma/migrations/0000_baseline`) only enables
`pgcrypto` and `citext`; it creates no tables.

## Consequences

- Money totals are exact and comparable; display code formats kobo to naira.
- UUID keys are safe to expose and merge across devices; they are slightly larger than
  integer keys (index size cost accepted).
- Every query is naturally scoped by `business_id`, which keeps tenancy enforcement
  simple (see ADR 0004).
- UTC `TIMESTAMPTZ` avoids timezone ambiguity for a product operating in one timezone
  (Africa/Lagos) but potentially syncing from many devices.
- Append-only tables grow forever; retention/archival is a later operational concern.
