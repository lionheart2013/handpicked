"use client";
import { useActionState } from "react";
import { signUpAction } from "@/app/actions";
import { RolePicker } from "@/components/role-picker";

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUpAction, undefined);
  return (
    <form action={action}>
      <RolePicker />
      <label>Full name<input type="text" name="name" autoComplete="name" required /></label>
      <label>Email<input type="email" name="email" autoComplete="email" required /></label>
      <label>Password<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    </form>
  );
}
