"use client";

import { useEffect, useState } from "react";
import type { Entry } from "../lib/log";
import {
  MAX_EXERCISES, PlanError, deletePlan, emptyRow, loadPlans, savePlan, setsToday, toDrafts, validatePlan,
  type Plan, type PlanErrors, type RowDraft,
} from "../lib/plans";

type Fill = { exercise: string; weight: string; reps: string };
type Editing = { id: string | null; name: string; rows: RowDraft[]; errors: PlanErrors; failure: string; saving: boolean };

/**
 * Optional saved plans (S6). Starting a plan lists its exercises with today's progress;
 * selecting one fills the set form. It never saves a set on its own.
 */
export function Plans({ owner, entries, onFill }: { owner: string; entries: Entry[]; onFill: (values: Fill) => void }) {
  const activeKey = `repbook:active-plan:${owner}`;
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let live = true;
    setLoadError(false);
    loadPlans().then(list => {
      if (!live) return;
      setPlans(list);
      const saved = localStorage.getItem(activeKey);
      setActiveId(list.some(p => p.id === saved) ? saved : null);
    }).catch(() => { if (live) setLoadError(true); });
    return () => { live = false; };
  }, [attempt, activeKey]);

  function choose(id: string | null) {
    setActiveId(id);
    setNotice("");
    if (id) localStorage.setItem(activeKey, id); else localStorage.removeItem(activeKey);
  }

  function edit(plan: Plan | null) {
    setNotice("");
    setEditing({ id: plan?.id ?? null, name: plan?.name ?? "", rows: plan ? toDrafts(plan) : [emptyRow()], errors: { rows: {} }, failure: "", saving: false });
  }

  async function save() {
    if (!editing || editing.saving || !plans) return;
    const { errors, plan } = validatePlan(editing.name, editing.rows, plans.filter(p => p.id !== editing.id));
    if (!plan) { setEditing({ ...editing, errors, failure: "" }); return; }
    setEditing({ ...editing, errors, failure: "", saving: true });
    try {
      const id = await savePlan(editing.id, plan);
      setPlans(current => [...(current ?? []).filter(p => p.id !== id), { id, ...plan }].sort((a, b) => a.name.localeCompare(b.name)));
      setEditing(null);
      setNotice(`Saved “${plan.name}”.`);
    } catch (error) {
      setEditing(e => e && { ...e, saving: false, failure: error instanceof PlanError ? error.message : "Could not save the plan. Try again." });
    }
  }

  async function remove(plan: Plan) {
    if (!window.confirm(`Delete the plan “${plan.name}”? Sets you already logged are not affected.`)) return;
    try {
      await deletePlan(plan.id);
      setPlans(current => (current ?? []).filter(p => p.id !== plan.id));
      if (activeId === plan.id) choose(null);
      setNotice(`Deleted “${plan.name}”.`);
    } catch (error) {
      setNotice(error instanceof PlanError ? error.message : "Could not delete the plan. Try again.");
    }
  }

  if (loadError) return <div className="plans">
    <p role="alert" className="error">Could not load your plans. You can still log a set below.</p>
    <button type="button" className="secondary-button" onClick={() => setAttempt(n => n + 1)}>Retry loading plans</button>
  </div>;
  if (!plans) return <div className="plans"><p role="status" className="muted">Loading plans…</p></div>;
  if (editing) return <PlanEditor editing={editing} setEditing={setEditing} onSave={save} />;

  const active = plans.find(p => p.id === activeId);
  return <div className="plans">
    <div className="plans-top">
      <h3>{active ? active.name : "Plans"} <span className="muted">(optional)</span></h3>
      {active && <button type="button" className="secondary-button" onClick={() => choose(null)}>End plan</button>}
    </div>
    {active ? <ul className="plan-checklist" aria-label={`Exercises in ${active.name}`}>
      {active.exercises.map((e, i) => {
        const done = setsToday(entries, e.exercise);
        const complete = done >= e.targetSets;
        return <li key={i} className={complete ? "complete" : undefined}>
          <button type="button" className="secondary-button"
            onClick={() => onFill({ exercise: e.exercise, weight: String(e.targetWeightLb), reps: String(e.targetReps) })}>
            <span className="plan-name">{complete ? "✓ " : ""}{e.exercise}</span>
            <span className="plan-meta">{e.targetWeightLb} lb × {e.targetReps} · {Math.min(done, 99)} of {e.targetSets} sets today</span>
          </button>
        </li>;
      })}
    </ul> : <>
      {plans.length === 0
        ? <p className="muted">Save the exercises you do together, like a Chest Day, to fill in sets faster.</p>
        : <ul className="plan-list">{plans.map(p => <li key={p.id}>
            <span className="plan-name">{p.name} <span className="muted">· {p.exercises.length} {p.exercises.length === 1 ? "exercise" : "exercises"}</span></span>
            <span className="plan-actions">
              <button type="button" className="secondary-button" onClick={() => choose(p.id)}>Start</button>
              <button type="button" className="secondary-button" onClick={() => edit(p)}>Edit</button>
              <button type="button" className="secondary-button" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}>Delete</button>
            </span>
          </li>)}</ul>}
      <button type="button" className="secondary-button" onClick={() => edit(null)}>＋ New plan</button>
    </>}
    {active && <p className="muted">Select an exercise to fill in its targets, check them, then select Save set.</p>}
    <p role="status" className="muted">{notice}</p>
  </div>;
}

function PlanEditor({ editing, setEditing, onSave }: {
  editing: Editing;
  setEditing: (update: (e: Editing | null) => Editing | null) => void;
  onSave: () => void;
}) {
  const { rows, errors } = editing;
  const update = (i: number, field: keyof RowDraft, value: string) =>
    setEditing(e => e && { ...e, rows: e.rows.map((r, j) => j === i ? { ...r, [field]: value } : r) });
  const field = (i: number, key: keyof RowDraft, label: string, mode?: "decimal" | "numeric") => {
    const id = `plan-${key}-${i}`, error = errors.rows[i]?.[key];
    return <div className={`plan-field plan-field-${key}`}>
      <label htmlFor={id}>{label}</label>
      <input id={id} value={rows[i][key]} inputMode={mode} maxLength={key === "exercise" ? 80 : 8}
        onChange={e => update(i, key, e.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
      {error && <p id={`${id}-error`} className="error">{error}</p>}
    </div>;
  };

  return <form className="plans plan-editor" noValidate onSubmit={e => { e.preventDefault(); onSave(); }}>
    <fieldset disabled={editing.saving}>
      <h3>{editing.id ? "Edit plan" : "New plan"}</h3>
      <label htmlFor="plan-name">Plan name</label>
      <input id="plan-name" value={editing.name} maxLength={40} placeholder="e.g. Chest Day"
        onChange={e => setEditing(x => x && { ...x, name: e.target.value })}
        aria-invalid={!!errors.name} aria-describedby={errors.name ? "plan-name-error" : undefined} />
      {errors.name && <p id="plan-name-error" className="error">{errors.name}</p>}
      <ol className="plan-rows">
        {rows.map((_, i) => <li key={i}>
          {field(i, "exercise", `Exercise ${i + 1}`)}
          <div className="plan-numbers">
            {field(i, "weight", "Weight (lb)", "decimal")}
            {field(i, "reps", "Reps", "numeric")}
            {field(i, "sets", "Sets", "numeric")}
          </div>
          {rows.length > 1 && <button type="button" className="secondary-button"
            onClick={() => setEditing(e => e && { ...e, rows: e.rows.filter((__, j) => j !== i), errors: { ...e.errors, rows: {} } })}>
            Remove exercise {i + 1}
          </button>}
        </li>)}
      </ol>
      {errors.list && <p className="error">{errors.list}</p>}
      {rows.length < MAX_EXERCISES && <button type="button" className="secondary-button"
        onClick={() => setEditing(e => e && { ...e, rows: [...e.rows, emptyRow()] })}>＋ Add exercise</button>}
      <div className="plan-actions">
        <button type="submit">{editing.saving ? "Saving plan…" : "Save plan"}</button>
        <button type="button" className="secondary-button" onClick={() => setEditing(() => null)}>Cancel</button>
      </div>
      {editing.failure && <p role="alert" className="error">{editing.failure}</p>}
    </fieldset>
  </form>;
}
