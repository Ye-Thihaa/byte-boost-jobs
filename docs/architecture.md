# Architecture

Reviewed 29 November 2026 at `6e2e80450300`.

A collaborator-owned job/candidate matching prototype using TanStack Start, Supabase authentication and skill-based scoring with optional semantic inputs.

## Component and data flow

```mermaid
flowchart LR
  U["Company and seeker UI"] --> T["TanStack routes"] --> S["Supabase auth and database"]
  T --> M["Skill matching"]
  T -. configured .-> E["External embedding workflow"]
```

- [src/routes](../src/routes) — Company and job-seeker screens.
- [src/lib/matching.ts](../src/lib/matching.ts) — Skill overlap and combined scoring.
- [src/lib/trigger-embed.ts](../src/lib/trigger-embed.ts) — External embedding trigger.
- [src/integrations/supabase/auth-middleware.ts](../src/integrations/supabase/auth-middleware.ts) — Server authentication checks.
- [supabase/migrations](../supabase/migrations) — Database schema and policies.
- [package.json](../package.json) — Scripts and dependencies.

## Runtime and dependencies

TypeScript, React, TanStack Start/Router, Supabase, Vite, Tailwind.

Use the inspected default branch dev. Client and server Supabase settings are read by the corresponding integration modules. A tracked .env exists; review key types and exposure without treating publishable Supabase keys as automatically secret. Do not use committed project configuration for a new deployment.

## Boundaries and limitations

- The repository default is dev; other branches contain materially different work.
- matching.ts combines concrete overlap with a provided similarity value; it is not evidence of a locally implemented embedding model.
- The full hosted matching integration is not reproducible from the inspected tree alone.

See [security](security.md) for trust boundaries and [design decisions](design-decisions.md) for trade-offs.
