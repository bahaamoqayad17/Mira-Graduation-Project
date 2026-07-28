# Routing Helpers

This folder exists to keep route logic centralized and predictable.

## Files

- `routes.ts`
  - shared public, app, and demo route constants
- `is-active-route.ts`
  - shared active-nav matching helper

## Rule

If you are about to hardcode a top-level route string in a header, sidebar, CTA,
or shared layout, check `routes.ts` first.

If you are about to add custom nav matching logic, check `is-active-route.ts`
first.
