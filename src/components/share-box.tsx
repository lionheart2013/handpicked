"use client";

import { useEffect, useRef, useState } from "react";

export function ShareBox({ jobId, title }: { jobId: string; title: string }) {
  const [url, setUrl] = useState(`/jobs/${jobId}`);
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setUrl(`${window.location.origin}/jobs/${jobId}`); // absolute link, resolved in the browser
    setCanShare(typeof navigator.share === "function");
  }, [jobId]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      input.current?.select(); // clipboard blocked: let the user press Ctrl/Cmd+C
    }
  }

  return (
    <div className="sharebox">
      <input ref={input} readOnly value={url} aria-label="Public job link" onFocus={(e) => e.currentTarget.select()} />
      <button className="btn" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
      {canShare && (
        <button className="btn ghost" onClick={() => navigator.share({ title, url }).catch(() => {})}>Share…</button>
      )}
    </div>
  );
}
