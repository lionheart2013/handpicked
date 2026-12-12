import type { JobSpec } from "./job-spec";

// `spec` stays the source of truth. These columns are copies used only for filtering and search,
// so they get real indexes instead of slow JSON scans. Spread the result into any job update.
export function searchFields(spec: JobSpec) {
  return {
    title: spec.title ?? null,
    location: spec.location ?? null,
    workArrangement: spec.workArrangement ?? null,
    employmentType: spec.employmentType ?? null,
    seniority: spec.seniority ?? null,
    salaryMin: spec.salary ? Math.round(spec.salary.min) : null,
    salaryMax: spec.salary ? Math.round(spec.salary.max) : null,
    searchText: [spec.title, spec.summary, spec.location, ...(spec.mustHaveSkills ?? []), ...(spec.niceToHaveSkills ?? []), ...(spec.responsibilities ?? [])]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  };
}
