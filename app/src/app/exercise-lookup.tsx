"use client";

import { useEffect, useRef, useState } from "react";

export function ExerciseLookup({ exercise, onSelect }: {
  exercise: string;
  onSelect: (name: string) => void;
}) {
  const request = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{ term: string; names: string[]; message: string } | null>(null);
  const term = exercise.trim();
  const visible = result?.term === term ? result : null;
  useEffect(() => () => request.current?.abort(), []);

  async function lookup() {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setResult({ term, names: [], message: "Looking up exercises…" });
    try {
      const response = await fetch(`/api/exercises?q=${encodeURIComponent(term)}`, {
        signal: controller.signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (!controller.signal.aborted) {
        setResult({ term, names: data.names, message: data.names.length ? "" : "No matching exercises found." });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setResult({
          term, names: [], message: error instanceof Error && error.message.startsWith("Exercise lookup")
            ? error.message : "Exercise lookup is unavailable. You can still enter the name yourself.",
        });
      }
    }
  }

  return <div className="lookup">
    <button className="secondary-button" type="button" disabled={term.length < 2} onClick={lookup}>
      Look up exercise
    </button>
    {visible?.message && <p role="status" className="muted">{visible.message}</p>}
    {!!visible?.names.length && <ul className="lookup-results" aria-label="Exercise suggestions from wger">
      {visible.names.map(name => <li key={name}>
        <button className="secondary-button" type="button" onClick={() => { onSelect(name); setResult(null); }}>
          {name}
        </button>
      </li>)}
    </ul>}
  </div>;
}
