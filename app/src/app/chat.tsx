"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
import { MAX_QUESTION, MAX_TURNS, type ChatMessage } from "../lib/chat-limits";

const EXAMPLES = ["What's my bench press record?", "What did I do this week?", "Suggest a routine for my next session"];

// S7: questions about the lifter's own history. Text only: nothing here can change sets or plans.
// The conversation lives only in this page and is gone after a refresh.
export function WorkoutChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy || q.length > MAX_QUESTION) return;
    const next = [...messages, { role: "user" as const, content: q }].slice(-MAX_TURNS);
    setMessages(next);
    setText("");
    setFailure("");
    setBusy(true);
    const controller = new AbortController();
    request.current = controller;
    try {
      const { data } = await supabase!.auth.getSession();
      const response = await fetch("/api/chat", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ messages: next, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
      });
      const reply = await response.json().catch(() => ({}));
      if (!response.ok || typeof reply.reply !== "string") {
        throw new Error(typeof reply.error === "string" ? reply.error : "The assistant could not answer. Try again.");
      }
      setMessages(m => [...m, { role: "assistant" as const, content: reply.reply }].slice(-MAX_TURNS));
    } catch (error) {
      if (controller.signal.aborted) return;
      setMessages(m => m.slice(0, -1)); // Take the unanswered question back out and return it to the box.
      setText(q);
      setFailure(error instanceof Error && error.message ? error.message : "The assistant could not answer. Try again.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <section className="insight-card chat" aria-labelledby="chat-title">
    <p className="eyebrow">ASK ABOUT YOUR TRAINING</p>
    <h2 id="chat-title">Workout chat</h2>
    <p className="muted">Answers use only your saved history. The assistant can suggest, but it never changes or saves your workouts.</p>
    <ol className="chat-log" aria-live="polite">
      {messages.map((m, i) => <li key={i} className={m.role}>
        <span className="chat-who">{m.role === "user" ? "You" : "Assistant"}</span>
        <p>{m.content}</p>
      </li>)}
      {busy && <li className="assistant"><span className="chat-who">Assistant</span><p className="muted">Thinking…</p></li>}
    </ol>
    {!messages.length && <div className="chat-examples">
      {EXAMPLES.map(e => <button key={e} type="button" className="secondary-button" onClick={() => ask(e)} disabled={busy}>{e}</button>)}
    </div>}
    <form onSubmit={e => { e.preventDefault(); ask(text); }}>
      <label htmlFor="chat-text">Your question</label>
      <textarea id="chat-text" rows={2} maxLength={MAX_QUESTION} value={text} disabled={busy}
        placeholder="e.g. How has my squat changed this month?" onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(text); } }} />
      <button type="submit" disabled={busy || !text.trim()}>{busy ? "Asking…" : "Ask"}</button>
    </form>
    {failure && <p role="alert" className="error">{failure}</p>}
  </section>;
}
