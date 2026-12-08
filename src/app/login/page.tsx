import Link from "next/link";
import { OAuthButtons } from "@/components/oauth-buttons";
import { LoginForm } from "./form";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  return (
    <main className="wrap narrow">
      <h1>Log in</h1>
      <div className="panel">
        <LoginForm callbackUrl={callbackUrl} />
        <div className="divider">or</div>
        <OAuthButtons verb="Continue" />
      </div>
      <p className="muted" style={{ marginTop: "1rem" }}>New here? <Link href="/signup">Create an account</Link></p>
    </main>
  );
}
