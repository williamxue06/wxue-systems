"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";

type Fill = { exercise: string; weight: string; reps: string };
type Reply = {
  status: "ok" | "needs_clarification" | "not_a_workout";
  exercise: string | null; weightLb: number | null; reps: number | null; question: string | null;
};

// Turns a typed note ("bench 135 x 8") into form values. It never saves:
// the lifter checks and edits the fields, then selects Save set.
export function AiFill({ onFill }: { onFill: (values: Fill) => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: "info" | "error"; text: string } | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function fill() {
    const input = text.trim();
    if (!input || busy) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setNote(null);
    try {
      const { data } = await supabase!.auth.getSession();
      const response = await fetch("/api/parse-workout", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ text: input }),
      });
      const reply = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof reply.error === "string" ? reply.error : "AI fill failed. Enter your set by hand.");
      show(reply as Reply);
    } catch (error) {
      if (controller.signal.aborted) return;
      setNote({ kind: "error", text: error instanceof Error && error.message ? error.message : "AI fill failed. Enter your set by hand." });
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function show(reply: Reply) {
    if (reply.status === "not_a_workout") {
      setNote({ kind: "info", text: "That doesn't look like a set. Try something like “bench press 135 lb 8 reps”." });
      return;
    }
    // Missing values become blank fields, so a stale number is never saved by mistake.
    onFill({
      exercise: reply.exercise ?? "",
      weight: reply.weightLb === null ? "" : String(reply.weightLb),
      reps: reply.reps === null ? "" : String(reply.reps),
    });
    setNote(reply.status === "ok"
      ? { kind: "info", text: "Filled in below. Check the values, fix anything wrong, then select Save set." }
      : { kind: "info", text: `${reply.question ?? "Something is missing."} Fill in the rest below, then select Save set.` });
  }

  return <div className="ai-fill">
    <label htmlFor="ai-text">Describe your set <span className="muted">(optional, AI fill)</span></label>
    <textarea id="ai-text" rows={2} maxLength={300} value={text} placeholder="e.g. bench press 135 lbs 8 reps"
      onChange={e => setText(e.target.value)} disabled={busy} />
    <button className="secondary-button" type="button" onClick={fill} disabled={busy || !text.trim()}>
      {busy ? "Reading your set…" : "Fill from text"}
    </button>
    <div aria-live="polite">
      {note && <p role={note.kind === "error" ? "alert" : "status"} className={note.kind === "error" ? "error" : "muted"}>{note.text}</p>}
    </div>
  </div>;
}
