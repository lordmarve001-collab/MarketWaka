# 0005. Channel strategy

- Status: Accepted
- Date: 2026-12-12

## Context

MarketWaka's users are informal traders in Nigeria. Most already run their business on
WhatsApp on a phone, often on mid-range Android devices with intermittent connectivity.
A polished web dashboard is valuable but not how they record a sale while serving a
customer.

## Decision

**WhatsApp is the primary interface.** The core loop (record a sale, add stock, note a
debt, ask a question) happens in chat. The **web app is a companion** for owners who want
a larger view (reports, bulk edits, settings), and it is built after the core chat loop.

## Consequences

- The API and domain model are channel-agnostic: WhatsApp and web are both clients of
  the same endpoints and business rules.
- Message-oriented tables (inbound/outbound messages) and idempotency for webhook
  retries become first-class concerns (append-only, per ADR 0002).
- The web app can lag behind without blocking the primary experience; it must still work
  with the same locale strategy (`en`, `pcm`).
- UX decisions default to low-bandwidth, mobile-first behavior.
