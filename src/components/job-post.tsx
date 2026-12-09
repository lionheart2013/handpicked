import type { JobSpec } from "@/lib/job-spec";

const label = (s: string) => s.replace("_", " ");

// Server-safe, read-only rendering of a job. Never include the scoring rubric here.
export function JobPost({ spec, company, postedAt }: { spec: JobSpec; company: string; postedAt?: Date | null }) {
  const list = (title: string, items?: string[]) =>
    items?.length ? (<><h3>{title}</h3><ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></>) : null;
  const meta = [spec.seniority && label(spec.seniority), spec.employmentType && label(spec.employmentType), spec.workArrangement, spec.location]
    .filter(Boolean).join(" · ");
  return (
    <article className="spec">
      <p className="muted" style={{ margin: 0 }}>{company}</p>
      <h1>{spec.title ?? "Untitled role"}</h1>
      {meta && <p className="muted">{meta}{spec.yearsExperienceMin != null ? ` · ${spec.yearsExperienceMin}+ yrs` : ""}</p>}
      {postedAt && <p className="muted" style={{ fontSize: ".85rem" }}>Posted {postedAt.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</p>}
      {spec.salary && <p><strong>{spec.salary.currency} {spec.salary.min.toLocaleString("en-US")}–{spec.salary.max.toLocaleString("en-US")}</strong> / {spec.salary.period}</p>}
      {spec.summary && <p>{spec.summary}</p>}
      {list("Responsibilities", spec.responsibilities)}
      {list("Must have", spec.mustHaveSkills)}
      {list("Nice to have", spec.niceToHaveSkills)}
      {list("Benefits", spec.benefits)}
    </article>
  );
}
