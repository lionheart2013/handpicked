import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { signOutAction } from "@/app/actions";

export default async function Dashboard() {
  const session = await auth(); // middleware guarantees a candidate session here
  const profile = await prisma.candidateProfile.findUnique({ where: { userId: session!.user.id } });
  return (
    <main className="wrap">
      <div className="topbar">
        <strong>handpicked</strong>
        <form action={signOutAction}><button className="btn ghost">Log out</button></form>
      </div>
      <h1>Your applications</h1>
      <p className="muted">Welcome, {session?.user.name}. {profile ? "Profile ready" : ""}</p>
      <div className="panel"><p style={{ margin: 0 }}>Gig search and applications arrive in step 3. For now, your account and role are set up.</p></div>
    </main>
  );
}
