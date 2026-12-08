"use client";
import { useActionState } from "react";
import { chooseRoleAction } from "@/app/actions";
import { RolePicker } from "@/components/role-picker";

export function RoleForm() {
  const [state, action, pending] = useActionState(chooseRoleAction, undefined);
  return (
    <form action={action}>
      <RolePicker />
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Saving…" : "Continue"}</button>
    </form>
  );
}
