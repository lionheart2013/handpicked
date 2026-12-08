"use client";
import { useActionState } from "react";
import { loginAction } from "@/app/actions";

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />
      <label>Email<input type="email" name="email" autoComplete="email" required /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Logging in…" : "Log in"}</button>
    </form>
  );
}
