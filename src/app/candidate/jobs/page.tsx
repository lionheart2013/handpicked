import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ARRANGEMENT, EMPLOYMENT, type JobSpec } from "@/lib/job-spec";

const PAGE_SIZE = 20;
type SP = { q?: string; arrangement?: string; type?: string; page?: string };

export default async function BrowseJobs({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 100) ?? "";
  const arrangement = ARRANGEMENT.find((a) => a === sp.arrangement);
  const type = EMPLOYMENT.find((t) => t === sp.type);
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.JobWhereInput = {
    status: "PUBLISHED",
    ...(arrangement ? { workArrangement: arrangement } : {}),
    ...(type ? { employmentType: type } : {}),
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { searchText: { contains: q.toLowerCase() } }] } : {}),
  };

  const session = await auth();
  const profile = await prisma.candidateProfile.findUnique({ where: { userId: session!.user.id }, select: { id: true } });
  const [jobs, total, mine] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: { id: true, spec: true, publishedAt: true, employer: { select: { companyName: true } } }, // never load chat history
    }),
    prisma.job.count({ where }),
    profile ? prisma.application.findMany({ where: { candidateId: profile.id }, select: { jobId: true } }) : [],
  ]);
  const applied = new Set(mine.map((a) => a.jobId));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (arrangement) u.set("arrangement", arrangement);
    if (type) u.set("type", type);
    if (p > 1) u.set("page", String(p));
    const s = u.toString();
    return `/candidate/jobs${s ? `?${s}` : ""}`;
  };

  return (
    <main className="wrap">
      <div className="topbar">
        <Link href="/candidate/dashboard">← Dashboard</Link>
        <strong>Explore Gigs</strong>
      </div>
      <form className="filters" method="get">
        <input type="search" name="q" defaultValue={q} placeholder="Search title, skills, location…" aria-label="Search jobs" />
        <select name="arrangement" defaultValue={arrangement ?? ""} aria-label="Work arrangement">
          <option value="">Any arrangement</option>
          {ARRANGEMENT.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select name="type" defaultValue={type ?? ""} aria-label="Employment type">
          <option value="">Any type</option>
          {EMPLOYMENT.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
        </select>
        <button className="btn">Search</button>
      </form>

      {jobs.length === 0 && <p className="muted">No jobs match. Try a different search.</p>}
      {jobs.map((j) => {
        const s = j.spec as unknown as JobSpec;
        const meta = [s.seniority, s.employmentType?.replace("_", " "), s.workArrangement, s.location].filter(Boolean).join(" · ");
        return (
          <Link key={j.id} href={`/jobs/${j.id}`} className="jobcard">
            <strong>{s.title ?? "Untitled role"}</strong>
            <span className="muted">{j.employer.companyName}</span>
            {meta && <span className="muted" style={{ fontSize: ".9rem" }}>{meta}</span>}
            {s.salary && <span style={{ fontSize: ".9rem" }}>{s.salary.currency} {s.salary.min.toLocaleString("en-US")}–{s.salary.max.toLocaleString("en-US")} / {s.salary.period}</span>}
            {applied.has(j.id) && <span className="chip" style={{ justifySelf: "start" }}>✓ Applied</span>}
          </Link>
        );
      })}

      {pages > 1 && (
        <div className="pager">
          {page > 1 ? <Link href={href(page - 1)}>← Previous</Link> : <span />}
          <span className="muted">Page {page} of {pages}</span>
          {page < pages ? <Link href={href(page + 1)}>Next →</Link> : <span />}
        </div>
      )}
    </main>
  );
}
