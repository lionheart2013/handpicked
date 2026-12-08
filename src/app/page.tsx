import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { dashboardFor } from "@/lib/validators";

export default async function Home() {
  const session = await auth();
  if (session?.user) redirect(dashboardFor(session.user.role));
  return (
    <main className="wrap">
      <h1>Tell us the talent you need. We post the gig.</h1>
      <p className="muted">
          Skip the forms—just tell our assistant what you're looking for. Freelancers apply with a portfolio, a short intro video, and a pitch.
      </p>
      <div className="row">
        <Link className="btn" href="/signup">Create an account</Link>
        <Link className="btn ghost" href="/login">Log in</Link>
      </div>
    </main>
  );
}
