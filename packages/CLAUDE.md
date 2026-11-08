# packages/ — shared code

- `core` — pure TypeScript, no I/O: generated `database.types.ts` (via `pnpm gen:types`, never hand-edited), zod schemas for every Edge Function request/response, `formatGHS()` / `toPesewas()`, order and delivery status maps (must match the SQL state machine), carrier codes and labels, the 16 Ghana regions, CMS block types.
- `api` — functions that take a `SupabaseClient` and return typed data: catalogue, content, cart, addresses, checkout (`supabase.functions.invoke`), orders. Used by web, console and mobile; no app-specific code.
- `design-tokens` — colours, type scale, spacing, radii exported for Tailwind (web, console) and NativeWind (mobile). Colours are placeholders until the ToyMigo logo palette is supplied.
- Every exported function has unit tests (vitest). Breaking changes update all three apps in the same PR.
