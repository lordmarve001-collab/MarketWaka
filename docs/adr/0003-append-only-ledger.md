# 0003. Append-only ledger

- Status: Accepted
- Date: 2026-12-12

## Context

The ledger records money movements (sales, expenses, debt payments). Entries can be
wrong: a typo, the wrong customer, a double record. The product must be auditable and
trustworthy for a trader who may later need to understand why a balance changed.

## Decision

The ledger is **append-only**: entries are never updated or deleted. Mistakes are
corrected with **reversal entries** (a new entry that exactly negates the wrong one),
optionally followed by a corrected entry. We do **not** edit rows in place and do not
use "voided" flags on existing rows.

## Consequences

- The full history is preserved; any balance can be recomputed from entries.
- Corrections are explicit and visible: a reversal is a new, explainable event.
- Balances must be derived (sum of entries) or maintained in a projection that can be
  rebuilt; a wrong projection is never the source of truth.
- "Deleting" a mistake means adding a reversal, so counts and sums always include both
  entries; reports must be built from net balances, not row counts.
- Requires discipline in the service layer: no update/delete paths for ledger tables.
