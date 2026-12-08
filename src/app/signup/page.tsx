import Link from "next/link";
import { OAuthButtons } from "@/components/oauth-buttons";
import { SignUpForm } from "./form";

export default function SignUpPage() {
  return (
    <main className="wrap narrow">
      <h1>Create your account</h1>
      <div className="panel">
        <SignUpForm />
        <div className="divider">or</div>
        <OAuthButtons verb="Sign up" />
        <p className="muted" style={{ marginTop: "1rem", fontSize: ".85rem" }}>
          With Google or Facebook, you choose Candidate or Employer on the next screen.
        </p>
      </div>
      <p className="muted" style={{ marginTop: "1rem" }}>Already registered? <Link href="/login">Log in</Link></p>
    </main>
  );
}
