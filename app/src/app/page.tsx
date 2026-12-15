"use client";
import { useEffect, useRef, useState } from "react";
import { KEY, type Entry, readEntries, validate, lastFor } from "../lib/log";
import { loadLog, saveSets, supabase } from "../lib/supabase";
import { SignIn } from "./account";
import { ExerciseLookup } from "./exercise-lookup";
import { AiFill } from "./ai-fill";
import { Plans } from "./plans";
import { HistoryRow } from "./history-row";
import { ProgressCard, WeeklyStatsCard } from "./insights";
import { WorkoutChat } from "./chat";

export default function Home() {
 const [owner, setOwner] = useState<string | null | undefined>(undefined);
 const [signOutError, setSignOutError] = useState("");

 useEffect(() => {
  if (!supabase) return;
  const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
   setOwner(session?.user.id ?? null);
   setSignOutError("");
  });
  return () => subscription.unsubscribe();
 }, []);

 async function signOut() {
  try {
   const { error } = await supabase?.auth.signOut({ scope: "local" }) ?? {};
   if (error) throw error;
  } catch {
   setSignOutError("Could not sign out. Try again.");
  }
 }

 return <main>
  <header><a className="brand" href="/" aria-label="Repbook home"><span className="brand-icon">▥</span> repbook<span className="brand-dot">.</span></a>
   {owner ? <button className="secondary-button" type="button" onClick={signOut}>Sign out</button>
    : <span className="header-note">YOUR TRAINING, ON RECORD</span>}
  </header>
  {signOutError && <p role="alert" className="error">{signOutError}</p>}
  <section className="intro"><p className="eyebrow">ONE SET AT A TIME</p><h1>Show up.<br/><span>Write it down.</span></h1><p className="lede">Less guessing. More progress. Keep a simple record of the work you put in.</p></section>
  {!supabase ? <p role="alert">Repbook needs its Supabase settings before you can sign in.</p>
   : owner === undefined ? <p role="status">Checking your session…</p>
   : owner === null ? <SignIn />
   : <WorkoutLog key={owner} owner={owner} />}
  <footer><span>BUILT FOR THE NEXT REP.</span><span>Keep it simple. Keep showing up.</span></footer>
 </main>;
}

function WorkoutLog({ owner }: { owner: string }) {
 const [entries, setEntries] = useState<Entry[]>([]);
 const [ready, setReady] = useState(false);
 const [loadError, setLoadError] = useState(false);
 const [loadAttempt, setLoadAttempt] = useState(0);
 const [legacy, setLegacy] = useState<Entry[]>([]);
 const [legacyError, setLegacyError] = useState(false);
 const [exercise,setExercise]=useState(""), [weight,setWeight]=useState(""), [reps,setReps]=useState("");
 const [errors,setErrors]=useState<Record<string,string>>({}), [message,setMessage]=useState(""), [failure,setFailure]=useState("");
 const [busy, setBusy] = useState(false);
 const activeWrite = useRef(false);
 const attemptedSet = useRef<Entry | null>(null);
 const repsInput=useRef<HTMLInputElement>(null);

 useEffect(() => {
  let active = true;
  loadLog(owner).then(log => {
   if (!active) return;
   setEntries(log);
   setReady(true);
  }).catch(() => {
   if (active) setLoadError(true);
  });
  return () => { active = false; };
 }, [loadAttempt, owner]);

 useEffect(() => {
  try {
   setLegacy(readEntries(localStorage.getItem(KEY)));
  } catch {
   setLegacyError(true);
  }
 }, []);

 async function save(event: React.FormEvent<HTMLFormElement>) {
  event.preventDefault();
  if (!ready || activeWrite.current) return;
  setMessage("");
  setFailure("");
  const nextErrors = validate(exercise, weight, reps);
  setErrors(nextErrors);
  if (Object.keys(nextErrors).length) return;

  const values = { exercise: exercise.trim(), weightLb: Number(weight), reps: Number(reps) };
  const previous = attemptedSet.current;
  const sameSet = previous && previous.exercise === values.exercise &&
   previous.weightLb === values.weightLb && previous.reps === values.reps;
  const entry = sameSet ? previous : { ...values, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
  attemptedSet.current = entry;
  activeWrite.current = true;
  setBusy(true);
  try {
   await saveSets(owner, [entry]);
   attemptedSet.current = null;
   setEntries(current => current.some(row => row.id === entry.id) ? current : [entry, ...current].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)));
   setReps("");
   setMessage(`${entry.exercise}: ${entry.weightLb} lb × ${entry.reps} reps saved.`);
  } catch {
   setFailure("Could not confirm this save. Your inputs are still here. Try saving again.");
  } finally {
   activeWrite.current = false;
   setBusy(false);
  }
 }

 useEffect(() => {
  if (message && !busy) repsInput.current?.focus();
 }, [message, busy]);

 const remaining = legacy.filter(entry => !entries.some(saved => saved.id === entry.id));

 async function importLog() {
  if (!ready || activeWrite.current || !remaining.length) return;
  activeWrite.current = true;
  setBusy(true);
  setFailure("");
  setMessage("");
  try {
   await saveSets(owner, remaining);
   setEntries(current => [...current, ...remaining].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)));
   setMessage(`Imported ${remaining.length} browser-saved sets into this account.`);
  } catch {
   setFailure("Could not confirm the import. The original browser log is still available. Try again.");
  } finally {
   activeWrite.current = false;
   setBusy(false);
  }
 }
 // Plans and AI fill both only fill the form; the lifter still checks the values and selects Save set.
 function fillForm(values: { exercise: string; weight: string; reps: string }) {
  setExercise(values.exercise); setWeight(values.weight); setReps(values.reps);
  setErrors({}); setMessage(""); setFailure("");
 }
 const last=lastFor(entries,exercise);
 const days=new Set(entries.map(e=>new Date(e.createdAt).toLocaleDateString())).size;
 const todayKey=new Date().toLocaleDateString(); const today=entries.filter(e=>new Date(e.createdAt).toLocaleDateString()===todayKey).length;
 // S10: drop a deleted set from the list, so history, Last time, stats and charts update without a refresh.
 function removeEntry(id: string) {
  setEntries(current => current.filter(e => e.id !== id));
  if (attemptedSet.current?.id === id) attemptedSet.current = null;
 }
 return (<>
  <section className="workspace" aria-label="Gym workout log">
   <div className="form-card"><div className="section-top"><span className="eyebrow">TODAY’S WORK</span><span className="tag">WORKOUT LOG</span></div><h2>Log a set</h2><p className="muted">A few numbers. A little more progress.</p>
    <Plans owner={owner} entries={entries} onFill={fillForm} />
    <AiFill onFill={fillForm} />
    <form onSubmit={save} noValidate>
     <fieldset disabled={busy}>
     <label htmlFor="exercise">Exercise</label><input id="exercise" value={exercise} maxLength={80} placeholder="e.g. Dumbbell chest press" onChange={e=>setExercise(e.target.value)} aria-invalid={!!errors.exercise} aria-describedby={errors.exercise?"exercise-error":undefined}/>{errors.exercise&&<p id="exercise-error" className="error">{errors.exercise}</p>}
     <div aria-live="polite">{last&&<p className="last">Last time ({new Date(last.createdAt).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}): <strong>{last.weightLb} lb × {last.reps} reps</strong><button type="button" className="use-last" onClick={()=>{setWeight(String(last.weightLb));setReps(String(last.reps));setErrors({});}}>Use these numbers</button></p>}</div>
     <ExerciseLookup exercise={exercise} onSelect={setExercise} />
     <div className="fields"><div><label htmlFor="weight">Weight <span className="muted">(lb)</span></label><input id="weight" type="text" inputMode="decimal" value={weight} placeholder="0" onChange={e=>setWeight(e.target.value)} aria-invalid={!!errors.weight} aria-describedby={errors.weight?"weight-error":undefined}/>{errors.weight&&<p id="weight-error" className="error">{errors.weight}</p>}</div><div><label htmlFor="reps">Reps</label><input id="reps" ref={repsInput} type="text" inputMode="numeric" value={reps} placeholder="0" onChange={e=>setReps(e.target.value)} aria-invalid={!!errors.reps} aria-describedby={errors.reps?"reps-error":undefined}/>{errors.reps&&<p id="reps-error" className="error">{errors.reps}</p>}</div></div>
     <button disabled={!ready} type="submit">＋ Save set</button>
     </fieldset>
     <p role="status" className="success">{message}</p>{failure&&<p role="alert" className="error">{failure}</p>}
    </form>
    <div className="storage-note"><p>New sets are saved to your Repbook account.</p></div>
    {legacyError && <p className="error" role="alert">This browser’s older log could not be read. Its original data is still on this device.</p>}
    {ready && remaining.length > 0 && <div>
     <p className="muted">This browser has {remaining.length} older sets. Import them only if they belong to this account.</p>
     <button type="button" className="secondary-button" onClick={importLog} disabled={busy}>Import browser-saved sets</button>
    </div>}
   </div>
   <div className="history-panel"><div className="history-heading"><div><p className="eyebrow">THE WORK ADDS UP</p><h2>Your history</h2></div><span className="count">{entries.length} {entries.length===1?"set":"sets"} · {days} {days===1?"day":"days"} · {today} today</span></div>
    {loadError ? <div className="empty">
     <p role="alert">Could not load your log. Check your connection and try again.</p>
     <button type="button" className="secondary-button" onClick={() => { setLoadError(false); setLoadAttempt(n => n + 1); }}>
      Retry loading
     </button>
    </div> : !ready?<p className="empty" role="status">Loading your log…</p>:entries.length===0?<div className="empty"><span className="empty-icon" aria-hidden="true">▥</span><h3>Your first set starts here.</h3><p>Log an exercise and your numbers.<br/>Next time, you’ll know where you left off.</p></div>:<ul className="history">{entries.map(e=><HistoryRow key={e.id} entry={e} owner={owner} onDeleted={removeEntry}/>)}</ul>}
   </div>
  </section>
  {ready && <section className="insights" aria-label="Your progress">
   <WeeklyStatsCard entries={entries} />
   <ProgressCard entries={entries} />
   <WorkoutChat />
  </section>}
 </>);
}
