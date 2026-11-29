# DevMatch — Job and candidate matching prototype

A collaborator-owned job/candidate matching prototype using TanStack Start, Supabase authentication and skill-based scoring with optional semantic inputs.

**Status:** Prototype or proof of concept. Source reviewed on 29 November 2026 at `6e2e80450300`. This status does not imply production readiness.

[Architecture](docs/architecture.md) · [Development log](docs/development-log.md) · [Design decisions](docs/design-decisions.md) · [Security](docs/security.md)

## What is implemented

| Location | Responsibility |
|---|---|
| [src/routes](src/routes) | Company and job-seeker screens |
| [src/lib/matching.ts](src/lib/matching.ts) | Skill overlap and combined scoring |
| [src/lib/trigger-embed.ts](src/lib/trigger-embed.ts) | External embedding trigger |
| [src/integrations/supabase/auth-middleware.ts](src/integrations/supabase/auth-middleware.ts) | Server authentication checks |
| [supabase/migrations](supabase/migrations) | Database schema and policies |
| [package.json](package.json) | Scripts and dependencies |

**Stack:** TypeScript, React, TanStack Start/Router, Supabase, Vite, Tailwind.

## Setup and run

Commands below start in the repository root unless an explicit directory change is shown.

Use the inspected default branch dev. Client and server Supabase settings are read by the corresponding integration modules. A tracked .env exists; review key types and exposure without treating publishable Supabase keys as automatically secret. Do not use committed project configuration for a new deployment.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run dev
```

## Verification

Build and lint scripts are defined; no automated test script is present. Hosted database policies and external workflow behavior were not verified.

Runtime tests were not rerun for this repository during the documentation audit. Commands and source paths were checked against the snapshot; environment-dependent behavior remains unverified.

## Known limitations

- The repository default is dev; other branches contain materially different work.
- matching.ts combines concrete overlap with a provided similarity value; it is not evidence of a locally implemented embedding model.
- The full hosted matching integration is not reproducible from the inspected tree alone.

## Proposed next step

Document one reproducible matching example, define the external embedding contract and add cross-role data-access tests.

## License

No project license file is present at the repository root in this snapshot. No new license has been selected; retain all existing third-party notices.
