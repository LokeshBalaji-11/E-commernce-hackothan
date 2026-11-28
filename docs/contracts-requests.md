# Contract Requests & Extensions

This document logs frontend-requested contract refinements or additions for the CommerceOS backend and event bus.

## 1. Additional Event Types Requested
- `RETURN_PROCESSED`: Emitted by Fulfillment & CX when a return is accepted or routed.
- `CATALOG_SYNC`: Emitted by Ops & Pricing upon inventory restock.
- `SENTINEL_VALIDATION`: Emitted by Sentinel when profit guard or markdown rules evaluate a proposal.

## 2. API Parameter Additions
- `POST /demo/simulate-returns?n=N`: Added support for dynamic return count simulation (1 to 50).
- `POST /demo/age-inventory?days=D`: Added support for configurable inventory aging days to trigger dead-stock workflows.
