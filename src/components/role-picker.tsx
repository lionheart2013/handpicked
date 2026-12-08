"use client";
import { useState } from "react";

export function RolePicker({ withCompany = true }: { withCompany?: boolean }) {
  const [role, setRole] = useState<"CANDIDATE" | "EMPLOYER">("CANDIDATE");
  return (
    <>
      <fieldset className="roles">
        <legend className="muted" style={{ marginBottom: ".4rem", fontSize: ".9rem" }}>I am a…</legend>
        <label>
          <input type="radio" name="role" value="CANDIDATE" checked={role === "CANDIDATE"} onChange={() => setRole("CANDIDATE")} />
          <strong>Candidate</strong><span>Looking for a gig</span>
        </label>
        <label>
          <input type="radio" name="role" value="EMPLOYER" checked={role === "EMPLOYER"} onChange={() => setRole("EMPLOYER")} />
          <strong>Employer</strong><span>Hiring for a team</span>
        </label>
      </fieldset>
      {withCompany && role === "EMPLOYER" && (
        <label>Company name<input type="text" name="companyName" autoComplete="organization" required /></label>
      )}
    </>
  );
}
