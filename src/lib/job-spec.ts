import { z } from "zod";

export const SENIORITY = ["intern", "junior", "mid", "senior", "lead", "principal"] as const;
export const EMPLOYMENT = ["full_time", "part_time", "contract", "internship"] as const;
export const ARRANGEMENT = ["onsite", "hybrid", "remote"] as const;

// Every field optional: the draft fills in progressively. Completeness is checked by missingFields().
export const jobSpecSchema = z
  .object({
    title: z.string().describe("Job title, e.g. 'Senior Backend Engineer'"),
    summary: z.string().describe("2-4 sentence overview of the role and why it matters"),
    responsibilities: z.array(z.string()).describe("Day-to-day responsibilities, one per item"),
    mustHaveSkills: z.array(z.string()).describe("Hard requirements only; anything negotiable goes in niceToHaveSkills"),
    niceToHaveSkills: z.array(z.string()),
    seniority: z.enum(SENIORITY),
    yearsExperienceMin: z.number().int().min(0).max(40),
    employmentType: z.enum(EMPLOYMENT),
    workArrangement: z.enum(ARRANGEMENT),
    location: z.string().describe("City and country, or 'Anywhere' for fully remote"),
    salary: z.object({
      min: z.number().nonnegative(),
      max: z.number().nonnegative(),
      currency: z.string().length(3).describe("ISO 4217 code, e.g. PHP, USD"),
      period: z.enum(["month", "year"]),
    }),
    benefits: z.array(z.string()),
  })
  .partial();
export type JobSpec = z.infer<typeof jobSpecSchema>;

export function missingFields(spec: JobSpec): string[] {
  const m: string[] = [];
  if (!spec.title?.trim()) m.push("title");
  if (!spec.summary?.trim()) m.push("summary");
  if (!spec.responsibilities?.length) m.push("responsibilities");
  if (!spec.mustHaveSkills?.length) m.push("mustHaveSkills");
  if (!spec.seniority) m.push("seniority");
  if (!spec.employmentType) m.push("employmentType");
  if (!spec.workArrangement) m.push("workArrangement");
  if (!spec.location?.trim()) m.push("location");
  return m;
}

export function mergeSpec(current: JobSpec, patch: JobSpec): JobSpec {
  const out: Record<string, unknown> = { ...current };
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === null) continue;
    if (typeof v === "string" && !v.trim()) continue;
    out[k] = v; // arrays replace the whole list
  }
  const s = out.salary as JobSpec["salary"];
  if (s && s.min > s.max) out.salary = { ...s, min: s.max, max: s.min };
  return out as JobSpec;
}

// ---- Rubric: generated at posting time, approved by the employer, reused to score every applicant ----
export const rubricSchema = z.object({
  criteria: z
    .array(
      z.object({
        id: z.string().describe("short snake_case id"),
        name: z.string(),
        description: z.string().describe("What this criterion measures, tied to this job"),
        weight: z.number().min(1).max(100).describe("Relative importance; normalized to sum to 100 in code"),
        strong: z.string().describe("What strong evidence looks like"),
        weak: z.string().describe("What weak or missing evidence looks like"),
        sources: z.array(z.enum(["cv", "video", "cover_letter"])).min(1).describe("Where evidence can be found"),
      }),
    )
    .min(3)
    .max(8),
});
export type Rubric = z.infer<typeof rubricSchema>;

export function normalizeWeights(r: Rubric): Rubric {
  const total = r.criteria.reduce((s, c) => s + c.weight, 0) || 1;
  const criteria = r.criteria.map((c) => ({ ...c, weight: Math.round((c.weight / total) * 100) }));
  const heaviest = criteria.reduce((b, c, i) => (c.weight > criteria[b].weight ? i : b), 0);
  criteria[heaviest].weight += 100 - criteria.reduce((s, c) => s + c.weight, 0); // rounding remainder
  return { criteria };
}
