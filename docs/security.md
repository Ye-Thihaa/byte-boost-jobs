# Security considerations

This is a source-based review of `6e2e80450300`, prepared 29 November 2026; it is not a security certification or exhaustive penetration test.

## Trust boundaries

- Verify RLS and server checks with separate company and seeker accounts before using personal CV data.
- Do not rely on client route gating alone.
- Tracked environment and Supabase local-link metadata require a publication review.

## Known implementation limits

- The repository default is dev; other branches contain materially different work.
- matching.ts combines concrete overlap with a provided similarity value; it is not evidence of a locally implemented embedding model.
- The full hosted matching integration is not reproducible from the inspected tree alone.

## Evidence

- [src/routes](../src/routes) — Company and job-seeker screens.
- [src/lib/matching.ts](../src/lib/matching.ts) — Skill overlap and combined scoring.
- [src/lib/trigger-embed.ts](../src/lib/trigger-embed.ts) — External embedding trigger.
- [src/integrations/supabase/auth-middleware.ts](../src/integrations/supabase/auth-middleware.ts) — Server authentication checks.
- [supabase/migrations](../supabase/migrations) — Database schema and policies.
- [package.json](../package.json) — Scripts and dependencies.

## Verification still required

Build and lint scripts are defined; no automated test script is present. Hosted database policies and external workflow behavior were not verified.

Document one reproducible matching example, define the external embedding contract and add cross-role data-access tests.

Do not put credentials, real personal records or internal topology into public issues or demonstration artifacts. Report suspected sensitive-data exposure privately to the maintainers; no dedicated security contact or response SLA is asserted here.
