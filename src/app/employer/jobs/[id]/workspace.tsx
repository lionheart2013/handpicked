"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ARRANGEMENT, EMPLOYMENT, SENIORITY, missingFields, type JobSpec, type Rubric } from "@/lib/job-spec";
import { approveRubricAction, publishJobAction, saveSpecAction } from "../../actions";

type ToolOut = { version?: number; spec?: JobSpec; rubric?: Rubric };
type Props = {
  jobId: string; initialSpec: JobSpec; initialRubric: Rubric | null;
  initialApproved: boolean; initialVersion: number; initialMessages: UIMessage[];
};

const TOOL_LABEL: Record<string, string> = {
  "tool-update_job_spec": "Updated job details",
  "tool-check_inclusive_language": "Checked wording",
  "tool-generate_rubric": "Built scoring rubric",
};
const label = (s: string) => s.replace("_", " ");
const STARTERS = [
  "I need a senior backend engineer for our fintech startup. Node and Postgres, remote anywhere",
  "I need someone to help with our tech stuff.",
];

export function Workspace(p: Props) {
  const [spec, setSpec] = useState(p.initialSpec);
  const [rubric, setRubric] = useState(p.initialRubric);
  const [approved, setApproved] = useState(p.initialApproved);
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [pending, start] = useTransition();
  const version = useRef(p.initialVersion);
  const bottom = useRef<HTMLDivElement>(null);

  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat", body: { jobId: p.jobId } }), [p.jobId]);
  const { messages, sendMessage, status, error } = useChat({ messages: p.initialMessages, transport });
  const busy = status === "submitted" || status === "streaming";

  // Live preview: apply tool results in order, ignoring anything older than what we already show
  useEffect(() => {
    for (const m of messages)
      for (const part of m.parts) {
        const t = part as { type: string; state?: string; output?: ToolOut };
        if (!t.type.startsWith("tool-") || t.state !== "output-available" || !t.output?.version) continue;
        if (t.output.version <= version.current) continue;
        version.current = t.output.version;
        if (t.output.spec) setSpec(t.output.spec);
        if (t.output.rubric) { setRubric(t.output.rubric); setApproved(false); }
      }
  }, [messages]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const missing = missingFields(spec);
  const canPublish = missing.length === 0 && !!rubric && approved;
  const send = (text: string) => { if (text.trim() && !busy) { sendMessage({ text }); setInput(""); } };

  return (
    <div className="workspace">
      {/* ---------- chat ---------- */}
      <section className="chat panel">
        <div className="chatlog" aria-live="polite">
          <div className="bubble bot">Tell me about the person you’re looking for. Paste an old gig post, or just describe the need in your own words. I’ll build the post as we talk.</div>
          {messages.length === 0 && STARTERS.map((s) => (
            <button key={s} className="starter" onClick={() => send(s)}>{s}</button>
          ))}
          {messages.map((m) => (
            <div key={m.id} className={`bubble ${m.role === "user" ? "me" : "bot"}`}>
              {m.parts.map((part, i) => {
                if (part.type === "text") return <p key={i}>{part.text}</p>;
                const t = part as { type: string; state?: string };
                if (t.type.startsWith("tool-"))
                  return <span key={i} className="chip">{t.state === "output-available" ? "✓ " : "… "}{TOOL_LABEL[t.type] ?? "Working"}</span>;
                return null;
              })}
            </div>
          ))}
          {error && <p className="error" role="alert">{error.message}</p>}
          <div ref={bottom} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="composer">
          <textarea value={input} rows={2} placeholder="Describe the gig…" disabled={busy}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
          <button className="btn" disabled={busy || !input.trim()}>{busy ? "…" : "Send"}</button>
        </form>
      </section>

      {/* ---------- live preview ---------- */}
      <section className="preview">
        <div className="panel">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <span className="muted">Live preview</span>
            {!editing && <button className="btn ghost" onClick={() => setEditing(true)}>Edit details</button>}
          </div>
          {editing ? (
            <SpecEditor spec={spec} pending={pending} onCancel={() => setEditing(false)}
              onSave={(next) => start(async () => {
                const r = await saveSpecAction(p.jobId, next);
                if ("error" in r) { setNote(r.error ?? "Could not save"); return; }
                version.current = r.version; setSpec(r.spec); setEditing(false); setNote(null);
              })} />
          ) : (
            <SpecView spec={spec} />
          )}
          {note && <p className="error">{note}</p>}
        </div>

        {missing.length > 0 && (
          <p className="muted" style={{ fontSize: ".85rem" }}>Still needed: {missing.join(", ")}</p>
        )}

        {rubric && (
          <div className="panel">
            <h2>Scoring rubric</h2>
            <p className="muted" style={{ fontSize: ".85rem" }}>Every applicant is scored against these criteria. Ask the assistant to adjust them.</p>
            {rubric.criteria.map((c) => (
              <div key={c.id} className="crit">
                <div className="row" style={{ justifyContent: "space-between" }}><strong>{c.name}</strong><span>{c.weight}%</span></div>
                <div className="bar"><span style={{ width: `${c.weight}%` }} /></div>
                <p className="muted" style={{ fontSize: ".85rem", margin: ".3rem 0 0" }}>{c.description}</p>
              </div>
            ))}
            {approved
              ? <p style={{ margin: ".75rem 0 0" }}>✓ Rubric approved</p>
              : <button className="btn ghost" disabled={pending} onClick={() => start(async () => {
                  const r = await approveRubricAction(p.jobId);
                  if ("error" in r) setNote(r.error ?? "Could not approve"); else setApproved(true);
                })}>Approve rubric</button>}
          </div>
        )}

        <form action={publishJobAction.bind(null, p.jobId)}>
          <button className="btn" style={{ width: "100%" }} disabled={!canPublish}>Publish</button>
          {!canPublish && <p className="muted" style={{ fontSize: ".8rem", marginTop: ".4rem" }}>Publishing unlocks once required details are filled and the rubric is approved.</p>}
        </form>
      </section>
    </div>
  );
}

function SpecView({ spec }: { spec: JobSpec }) {
  const list = (title: string, items?: string[]) =>
    items?.length ? (<><h3>{title}</h3><ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul></>) : null;
  const meta = [spec.seniority && label(spec.seniority), spec.employmentType && label(spec.employmentType), spec.workArrangement, spec.location]
    .filter(Boolean).join(" · ");
  if (!spec.title && !spec.summary && !meta) return <p className="muted">Nothing yet. The gig post will appear here as you chat.</p>;
  return (
    <div className="spec">
      <h2>{spec.title ?? "Untitled role"}</h2>
      {meta && <p className="muted">{meta}{spec.yearsExperienceMin != null ? ` · ${spec.yearsExperienceMin}+ yrs` : ""}</p>}
      {spec.salary && <p><strong>{spec.salary.currency} {spec.salary.min.toLocaleString("en-US")}–{spec.salary.max.toLocaleString("en-US")}</strong> / {spec.salary.period}</p>}
      {spec.summary && <p>{spec.summary}</p>}
      {list("Responsibilities", spec.responsibilities)}
      {list("Must have", spec.mustHaveSkills)}
      {list("Nice to have", spec.niceToHaveSkills)}
      {list("Benefits", spec.benefits)}
    </div>
  );
}

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function SpecEditor({ spec, pending, onSave, onCancel }: {
  spec: JobSpec; pending: boolean; onSave: (s: JobSpec) => void; onCancel: () => void;
}) {
  const [f, setF] = useState({
    title: spec.title ?? "", summary: spec.summary ?? "", location: spec.location ?? "",
    responsibilities: (spec.responsibilities ?? []).join("\n"), must: (spec.mustHaveSkills ?? []).join("\n"),
    nice: (spec.niceToHaveSkills ?? []).join("\n"), benefits: (spec.benefits ?? []).join("\n"),
    seniority: spec.seniority ?? "", employment: spec.employmentType ?? "", arrangement: spec.workArrangement ?? "",
    years: spec.yearsExperienceMin?.toString() ?? "", smin: spec.salary?.min.toString() ?? "", smax: spec.salary?.max.toString() ?? "",
    cur: spec.salary?.currency ?? "PHP", period: spec.salary?.period ?? "month",
  });
  const on = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });
  const select = (k: keyof typeof f, opts: readonly string[]) => (
    <select value={f[k]} onChange={on(k)}><option value="">—</option>{opts.map((o) => <option key={o} value={o}>{label(o)}</option>)}</select>
  );

  const submit = () => onSave({
    title: f.title.trim() || undefined, summary: f.summary.trim() || undefined, location: f.location.trim() || undefined,
    responsibilities: lines(f.responsibilities), mustHaveSkills: lines(f.must), niceToHaveSkills: lines(f.nice), benefits: lines(f.benefits),
    seniority: (f.seniority || undefined) as JobSpec["seniority"],
    employmentType: (f.employment || undefined) as JobSpec["employmentType"],
    workArrangement: (f.arrangement || undefined) as JobSpec["workArrangement"],
    yearsExperienceMin: f.years === "" ? undefined : Number(f.years),
    salary: f.smin && f.smax ? { min: Number(f.smin), max: Number(f.smax), currency: f.cur.toUpperCase(), period: f.period as "month" | "year" } : undefined,
  });

  return (
    <div className="editor">
      <label>Title<input type="text" value={f.title} onChange={on("title")} /></label>
      <label>Summary<textarea rows={3} value={f.summary} onChange={on("summary")} /></label>
      <label>Responsibilities (one per line)<textarea rows={4} value={f.responsibilities} onChange={on("responsibilities")} /></label>
      <label>Must have (one per line)<textarea rows={3} value={f.must} onChange={on("must")} /></label>
      <label>Nice to have (one per line)<textarea rows={2} value={f.nice} onChange={on("nice")} /></label>
      <div className="grid2">
        <label>Seniority{select("seniority", SENIORITY)}</label>
        <label>Type{select("employment", EMPLOYMENT)}</label>
        <label>Arrangement{select("arrangement", ARRANGEMENT)}</label>
        <label>Min. years<input type="text" inputMode="numeric" value={f.years} onChange={on("years")} /></label>
      </div>
      <label>Location<input type="text" value={f.location} onChange={on("location")} /></label>
      <div className="grid2">
        <label>Salary min<input type="text" inputMode="numeric" value={f.smin} onChange={on("smin")} /></label>
        <label>Salary max<input type="text" inputMode="numeric" value={f.smax} onChange={on("smax")} /></label>
        <label>Currency<input type="text" maxLength={3} value={f.cur} onChange={on("cur")} /></label>
        <label>Per<select value={f.period} onChange={on("period")}><option value="month">month</option><option value="year">year</option></select></label>
      </div>
      <label>Benefits (one per line)<textarea rows={2} value={f.benefits} onChange={on("benefits")} /></label>
      <div className="row">
        <button className="btn" disabled={pending} onClick={submit}>{pending ? "Saving…" : "Save"}</button>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
