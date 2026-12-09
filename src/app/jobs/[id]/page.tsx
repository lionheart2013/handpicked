import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { JobSpec } from "@/lib/job-spec";
import { JobPost } from "@/components/job-post";

// Public page: anyone with the link can read a published job. Drafts are never exposed.
async function getJob(id: string) {
  const job = await prisma.job.findUnique({ where: { id }, include: { employer: { select: { companyName: true } } } });
  return job && job.status !== "DRAFT" ? job : null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const job = await getJob((await params).id);
  if (!job) return { title: "Job not found" };
  const spec = job.spec as unknown as JobSpec;
  return { title: `${spec.title} at ${job.employer.companyName} | handpicked`, description: spec.summary }; // used by link previews
}

export default async function PublicJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = await getJob(id);
  if (!job) notFound();
  const session = await auth();
  const role = session?.user?.role;

  return (
    <main className="wrap">
      <div className="topbar"><Link href="/"><strong>handpicked</strong></Link></div>
      <div className="panel">
        <JobPost spec={job.spec as unknown as JobSpec} company={job.employer.companyName} postedAt={job.publishedAt} />
      </div>
      <div className="panel" style={{ marginTop: "1rem" }}>
        {job.status === "CLOSED" ? (
          <p style={{ margin: 0 }}>This job is no longer accepting applications.</p>
        ) : !session?.user ? (
          <div className="row">
            <Link className="btn" href={`/login?callbackUrl=${encodeURIComponent(`/jobs/${id}`)}`}>Log in to apply</Link>
            <Link className="btn ghost" href="/signup">Create an account</Link>
          </div>
        ) : role === "CANDIDATE" ? (
          <>
            <button className="btn" disabled>Apply</button>
            <p className="muted" style={{ margin: ".5rem 0 0", fontSize: ".85rem" }}>Applications open in the next update.</p>
          </>
        ) : (
          <p className="muted" style={{ margin: 0 }}>Employer accounts can’t apply to jobs.</p>
        )}
      </div>
    </main>
  );
}
