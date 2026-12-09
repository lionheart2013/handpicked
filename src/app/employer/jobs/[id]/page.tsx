import Link from "next/link";
import { redirect } from "next/navigation";
import type { UIMessage } from "ai";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type { JobSpec, Rubric } from "@/lib/job-spec";
import { JobPost } from "@/components/job-post";
import { ShareBox } from "@/components/share-box";
import { setJobStatusAction } from "../../actions";
import { Workspace } from "./workspace";

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const job = await prisma.job.findFirst({
    where: { id, employer: { userId: session!.user.id } },
    include: { employer: true },
  });
  if (!job) redirect("/employer/dashboard");
  const spec = job.spec as unknown as JobSpec;

  // Draft: AI assistant workspace
  if (job.status === "DRAFT") {
    return (
      <main className="wrap wide">
        <div className="topbar">
          <Link href="/employer/dashboard">← Dashboard</Link>
          <strong>New gig</strong>
        </div>
        <Workspace
          jobId={job.id}
          initialSpec={spec}
          initialRubric={job.rubric as unknown as Rubric | null}
          initialApproved={job.rubricApproved}
          initialVersion={job.version}
          initialMessages={job.messages as unknown as UIMessage[]}
        />
      </main>
    );
  }

  // Published or closed: manage + share
  const open = job.status === "PUBLISHED";
  return (
    <main className="wrap">
      <div className="topbar">
        <Link href="/employer/dashboard">← Dashboard</Link>
        <span className={`status ${open ? "open" : ""}`}>{open ? "Published" : "Closed"}</span>
      </div>
      <div className="panel" style={{ marginBottom: "1rem" }}>
        <h2>Share this job</h2>
        <p className="muted">Anyone with this link can view the job. Send it by email, chat or social media.</p>
        <ShareBox jobId={job.id} title={spec.title ?? "Job opening"} />
        <div className="row" style={{ marginTop: "1rem" }}>
          <Link className="btn ghost" href={`/jobs/${job.id}`} target="_blank">View public page</Link>
          <form action={setJobStatusAction.bind(null, job.id, open ? "CLOSED" : "PUBLISHED")}>
            <button className="btn ghost">{open ? "Close job" : "Reopen job"}</button>
          </form>
        </div>
      </div>
      <div className="panel">
        <JobPost spec={spec} company={job.employer.companyName} postedAt={job.publishedAt} />
      </div>
    </main>
  );
}
