import type { JobSpec } from "./job-spec";

// Deterministic first-pass checker. The assistant decides how to rewrite; this only flags.
const RULES: { re: RegExp; reason: string; suggestion: string }[] = [
  { re: /\b(rock ?star|ninja|guru|wizard)\b/i, reason: "Vague jargon that discourages some applicants", suggestion: "Describe the actual skills or impact expected" },
  { re: /\b(young|digital native|recent grad(uate)?s?|energetic)\b/i, reason: "Age-coded wording", suggestion: "Describe skills or the level of experience instead" },
  { re: /\b(salesman|chairman|manpower|guys|foreman)\b/i, reason: "Gendered wording", suggestion: "Use a neutral term (salesperson, chair, workforce, team)" },
  { re: /\b(aggressive|dominant|ruthless)\b/i, reason: "Masculine-coded wording that deters some applicants", suggestion: "Say 'proactive' or 'results-driven'" },
  { re: /\bnative (english )?speakers?\b/i, reason: "Implies a national-origin requirement", suggestion: "Ask for 'fluent English' or the actual proficiency needed" },
  { re: /\b(able-bodied|good[- ]looking|attractive|presentable|healthy)\b/i, reason: "Physical or appearance requirement", suggestion: "State only essential job functions" },
  { re: /\b(single|married|unmarried)\b/i, reason: "Marital-status requirement", suggestion: "Remove it" },
  { re: /\bculture fit\b/i, reason: "Vague criterion that invites bias", suggestion: "Name the specific values or working style" },
];

export function checkInclusiveLanguage(spec: JobSpec) {
  const fields: [string, string][] = [
    ["title", spec.title ?? ""],
    ["summary", spec.summary ?? ""],
    ["responsibilities", (spec.responsibilities ?? []).join("\n")],
    ["mustHaveSkills", (spec.mustHaveSkills ?? []).join("\n")],
    ["niceToHaveSkills", (spec.niceToHaveSkills ?? []).join("\n")],
    ["benefits", (spec.benefits ?? []).join("\n")],
  ];
  const findings: { field: string; term: string; reason: string; suggestion: string }[] = [];
  for (const [field, text] of fields)
    for (const r of RULES) {
      const m = text.match(r.re);
      if (m) findings.push({ field, term: m[0], reason: r.reason, suggestion: r.suggestion });
    }
  return { clean: findings.length === 0, findings };
}
