import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { signOutAction } from "@/app/actions";

export default async function Dashboard() {
    const session = await auth(); // middleware guarantees a candidate session here
    const profile = await prisma.candidateProfile.findUnique({
        where: { userId: session!.user.id },
        include: { _count: { select: { applications: true } } },
    });
    const count = profile?._count.applications ?? 0;
    return (
        <main className="wrap">
            <div className="topbar">
                <strong>HandPicked</strong>
                <form action={signOutAction}><button className="btn ghost">Log out</button></form>
            </div>
            <h1>Find your next gig</h1>
            <p className="muted">Welcome, {session?.user.name}.</p>
            <div className="row">
                <Link className="btn" href="/candidate/jobs">Explore Gigs</Link>
                <Link className="btn ghost" href="/candidate/applications">My applications ({count})</Link>
            </div>
        </main>
    );
}
