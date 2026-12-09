import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { signOutAction } from "@/app/actions";
import { createJobAction } from "../actions";
import type { JobSpec } from "@/lib/job-spec";

export default async function Dashboard() {
  const session = await auth();
  const profile = await prisma.employerProfile.findUnique({
    where: { userId: session!.user.id },
    include: { jobs: { orderBy: { updatedAt: "desc" } } },
  });
  return (
    <main className="wrap">
      <div className="topbar">
        <strong>handpicked</strong>
        <form action={signOutAction}><button className="btn ghost">Log out</button></form>
      </div>
      <h1>{profile?.companyName}</h1>
      <p className="muted">Welcome, {session?.user.name}.</p>
      <form action={createJobAction} style={{ marginBottom: "1.5rem" }}>
        <button className="btn">New gig with AI assistant</button>
      </form>
      <div className="panel">
        <h2>Your gigs</h2>
        {!profile?.jobs.length && <p className="muted" style={{ margin: 0 }}>No active gigs. Create one by telling us the talent you need.</p>}
        {profile?.jobs.map((j) => {
          const title = (j.spec as unknown as JobSpec).title || "Untitled draft";
          return (
            <div key={j.id} className="jobrow">
              <Link href={`/employer/jobs/${j.id}`}>{title}</Link>
              <span className="muted">{j.status === "DRAFT" ? "Draft" : j.status === "PUBLISHED" ? "Published" : "Closed"}</span>
            </div>
          );
        })}
      </div>
    </main>
  );
}
