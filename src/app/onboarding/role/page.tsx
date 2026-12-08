import { RoleForm } from "./form";

export default function RolePage() {
  return (
    <main className="wrap narrow">
      <h1>How will you use handpicked?</h1>
      <p className="muted">You can’t change this later without contacting support, so pick the one that fits.</p>
      <div className="panel"><RoleForm /></div>
    </main>
  );
}
