"use client";
import { useEffect, useRef, useState } from "react";
import type { Entry } from "../lib/log";
import { deleteSet } from "../lib/supabase";

/** One history entry. S10: Delete asks "Delete this set?" in the row; only Yes removes it. */
export function HistoryRow({ entry, owner, onDeleted }: { entry: Entry; owner: string; onDeleted: (id: string) => void }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const cancelButton = useRef<HTMLButtonElement>(null);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const label = `${entry.exercise}, ${entry.weightLb} lb × ${entry.reps} reps`;

  // Keep keyboard focus on the row: move to Cancel when asking, back to Delete when the question closes.
  const asked = useRef(false);
  useEffect(() => {
    if (confirming) { cancelButton.current?.focus(); asked.current = true; }
    else if (asked.current) { deleteButton.current?.focus(); asked.current = false; }
  }, [confirming]);

  async function remove() {
    if (busy) return;
    setBusy(true);
    setFailure("");
    try {
      await deleteSet(owner, entry.id);
      onDeleted(entry.id);
    } catch {
      setFailure("Could not delete this set. It is still saved. Try again.");
      setConfirming(false);
      setBusy(false);
    }
  }

  return <li>
    <div>
      <h3>{entry.exercise}</h3>
      <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}</time>
      {failure && <p role="alert" className="error">{failure}</p>}
    </div>
    <div className="row-end">
      <div className="numbers"><strong>{entry.weightLb}<small> lb</small></strong><span>×</span><strong>{entry.reps}<small> reps</small></strong></div>
      {!confirming
        ? <button ref={deleteButton} type="button" className="secondary-button row-button" onClick={() => setConfirming(true)} aria-label={`Delete ${label}`}>Delete</button>
        : <div className="confirm-delete" role="group" aria-label={`Delete ${label}?`}>
            <span>Delete this set?</span>
            <button type="button" className="danger-button row-button" onClick={remove} disabled={busy}>{busy ? "Deleting…" : "Yes, delete"}</button>
            <button ref={cancelButton} type="button" className="secondary-button row-button" onClick={() => setConfirming(false)} disabled={busy}>Cancel</button>
          </div>}
    </div>
  </li>;
}
