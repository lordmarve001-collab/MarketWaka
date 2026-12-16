# 0004. Tenancy model

- Status: Accepted
- Date: 2026-12-12

## Context

A trader runs one or more businesses, and several people (owner, staff) may need access
to the same business. Data from one business must never leak into another, and the
product will handle financial and personal data.

## Decision

- **Businesses and users are separate entities.** A user is a person (identity,
  credentials); a business is a company/outlet. Membership links users to businesses,
  with roles.
- **Every business-owned table carries `business_id`**, indexed, and all queries are
  scoped by it.
- Authorization is checked per request against the caller's membership in the target
  business; the API never trusts a client-supplied `business_id` without that check.

## Consequences

- Multi-business users and multi-user businesses are supported from day one.
- `business_id` on every owned row makes scoping explicit and enables per-business
  reporting; it also duplicates the column in child tables, which is accepted for
  query simplicity and isolation.
- Deletion of a business or user requires care (soft-deletion/archival), not cascading
  hard deletes.
- Tests must include cross-business access attempts to prove isolation.
