// Placeholder matching logic. Real AI matching will be wired via API later.
// Deterministic hash-based scoring so the UI is stable and testable.
export type MatchResult = {
  score: number; // 0-100
  matched: string[];
  missing: string[];
  extra: string[];
};

function norm(s: string) { return s.trim().toLowerCase(); }

export function matchSkills(candidate: string[], required: string[]): MatchResult {
  const cand = new Set(candidate.map(norm));
  const req = required.map(norm);
  const matched: string[] = [];
  const missing: string[] = [];
  for (const r of req) {
    if (cand.has(r)) matched.push(r);
    else missing.push(r);
  }
  const extra = [...cand].filter((c) => !req.includes(c));
  const base = req.length === 0 ? 50 : (matched.length / req.length) * 100;
  // Only reward extra/adjacent skills if there's at least some real overlap —
  // otherwise "has unrelated skills" shouldn't count as any kind of fit.
  const bonus = matched.length > 0 ? Math.min(10, extra.length * 1.5) : 0;
  const score = Math.min(100, Math.round(base * 0.9 + bonus));
  return { score, matched, missing, extra };
}
export function combinedMatchScore(
  similarity: number,
  candidateSkills: string[],
  requiredSkills: string[]
): number {
  const { score: skillScore } = matchSkills(candidateSkills, requiredSkills); // 0-100
  // Skill overlap is concrete ground truth; semantic similarity adds nuance
  // (adjacent skills, seniority framing) but shouldn't override a hard mismatch.
  const combined = similarity * 100 * 0.35 + skillScore * 0.65;
  return Math.round(Math.min(100, combined));
}
export function scoreColor(score: number): string {
  if (score >= 75) return "var(--success)";
  if (score >= 50) return "var(--link)";
  if (score >= 25) return "oklch(0.78 0.16 75)"; // amber
  return "var(--destructive)";
}
