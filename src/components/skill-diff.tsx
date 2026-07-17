import { matchSkills, scoreColor } from "@/lib/matching";

/**
 * Git-diff style skill match display.
 * matched -> "+ skill" in green
 * missing -> "- skill" struck-through gray
 */
export function SkillDiff({ candidate, required, showScore = true, compact = false }: {
  candidate: string[];
  required: string[];
  showScore?: boolean;
  compact?: boolean;
}) {
  const { score, matched, missing } = matchSkills(candidate, required);
  return (
    <div className="font-mono text-xs leading-relaxed">
      {showScore && (
  <div className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
    <span className="whitespace-nowrap text-muted-foreground">overlap:</span>
    <span className="text-lg font-bold tabular-nums" style={{ color: scoreColor(score) }}>
      {score}
      <span className="text-xs text-muted-foreground">/100</span>
    </span>
    <span className="ml-auto whitespace-nowrap text-muted-foreground">
      {matched.length}/{required.length} skills
    </span>
  </div>
)}
      <div className={compact ? "flex flex-wrap gap-x-3 gap-y-1" : "space-y-0.5"}>
        {matched.map((s) => (
          <div key={"m" + s} className="skill-add">+ {s}</div>
        ))}
        {missing.map((s) => (
          <div key={"x" + s} className="skill-remove">- {s}</div>
        ))}
      </div>
    </div>
  );
}
