# Demo Library Map

Use this folder when you are working on the fake dashboard experience.

## What lives here

- `business/seed.ts`
  - source of truth for business demo starting state
- `provider/seed.ts`
  - source of truth for provider demo starting state
- `business/selectors.ts`
  - derived business demo page data
- `provider/selectors.ts`
  - derived provider demo page data
- `shared/types.ts`
  - shared demo entity types
- `shared/helpers.ts`
  - shared demo helper utilities
- `shared/runtime.ts`
  - shared runtime formatting helpers
- `store/use-demo-store.ts`
  - session continuity for demo interactions
- `live-adapters.ts`
  - demo-to-live-shaped adapters
- `provider-live-adapters.ts`
  - provider-specific live-shaped demo adapters

## Working order

1. change seeds for scenario changes
2. change selectors for derived display changes
3. change store for interactive continuity changes
4. change adapters only when a live-shaped contract needs compatibility
