# Design decisions

## Evidence and interpretation

Observed design uses Supabase for identity/data and a deterministic skill score alongside semantic similarity. Retrospective trade-off: explainable overlap but reliance on external workflow availability.

## Source anchors

- [src/routes](../src/routes) — Company and job-seeker screens.
- [src/lib/matching.ts](../src/lib/matching.ts) — Skill overlap and combined scoring.
- [src/lib/trigger-embed.ts](../src/lib/trigger-embed.ts) — External embedding trigger.
- [src/integrations/supabase/auth-middleware.ts](../src/integrations/supabase/auth-middleware.ts) — Server authentication checks.
- [supabase/migrations](../supabase/migrations) — Database schema and policies.
- [package.json](../package.json) — Scripts and dependencies.

## Trade-offs visible in the implementation

- The repository default is dev; other branches contain materially different work.
- matching.ts combines concrete overlap with a provided similarity value; it is not evidence of a locally implemented embedding model.
- The full hosted matching integration is not reproducible from the inspected tree alone.

## Proposed improvement

Document one reproducible matching example, define the external embedding contract and add cross-role data-access tests.

This proposal is retrospective reviewer analysis, not an accepted roadmap or an implemented feature. No record proving a comparison with unspecified alternative technologies was found in the reviewed material. Existing project guides remain the source for any explicitly documented original rationale.
