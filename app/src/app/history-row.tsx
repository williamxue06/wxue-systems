"use client";
import { useState } from "react";
import type { Entry } from "../lib/log";
import { checkEdit, updateSet } from "../lib/supabase";

/** One history entry. S10: Edit turns the row into fields; Save checks them before anything is sent. */
export function HistoryRow({ entry, owner, onSaved }: { entry: Entry; owner: string; onSaved: (e: Entry) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ exercise: "", weight: "", reps: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const id = entry.id;

  function start() {
    setDraft({ exercise: entry.exercise, weight: String(entry.weightLb), reps: String(entry.reps) });
    setErrors({}); setFailure(""); setEditing(true);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFailure("");
    const { errors: found, changes } = checkEdit(draft);
    setErrors(found);
    if (!changes) return; // Invalid: show errors, keep the typed values, send nothing.
    setBusy(true);
    try {
      await updateSet(owner, id, changes);
      onSaved({ ...entry, ...changes });
      setEditing(false);
    } catch {
      setFailure("Could not save this change. Your edits are still here. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const when = <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</time>;

  if (!editing) return <li>
    <div><h3>{entry.exercise}</h3>{when}</div>
    <div className="row-end">
      <div className="numbers"><strong>{entry.weightLb}<small> lb</small></strong><span>×</span><strong>{entry.reps}<small> reps</small></strong></div>
      <button type="button" className="secondary-button edit-button" onClick={start} aria-label={`Edit ${entry.exercise}, ${entry.weightLb} lb × ${entry.reps} reps`}>Edit</button>
    </div>
  </li>;

  const field = (name: "exercise" | "weight" | "reps", label: string, mode?: "decimal" | "numeric") => <div className="edit-field">
    <label htmlFor={`${name}-${id}`}>{label}</label>
    <input id={`${name}-${id}`} value={draft[name]} inputMode={mode} maxLength={name === "exercise" ? 80 : undefined}
      onChange={e => setDraft(d => ({ ...d, [name]: e.target.value }))}
      aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-${id}-error` : undefined} />
    {errors[name] && <p id={`${name}-${id}-error`} className="error">{errors[name]}</p>}
  </div>;

  return <li className="editing">
    <form onSubmit={save} noValidate aria-label={`Edit set from ${new Date(entry.createdAt).toLocaleDateString()}`}>
      <fieldset disabled={busy}>
        {field("exercise", "Exercise")}
        <div className="edit-numbers">{field("weight", "Weight (lb)", "decimal")}{field("reps", "Reps", "numeric")}</div>
        <p className="muted">{when}. The date does not change.</p>
        <div className="plan-actions">
          <button type="submit">{busy ? "Saving…" : "Save change"}</button>
          <button type="button" className="secondary-button" onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </fieldset>
      {failure && <p role="alert" className="error">{failure}</p>}
    </form>
  </li>;
}
