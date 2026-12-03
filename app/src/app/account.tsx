"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

export function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || pending) return;
    setPending(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setMessage("Could not sign in. Check your email and password and try again.");
    } catch {
      setMessage("Could not sign in. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return <section className="form-card sign-in">
    <h2>Sign in to Repbook</h2>
    <form onSubmit={signIn}>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="username" required value={email}
        onChange={event => setEmail(event.target.value)} />
      <label htmlFor="password">Password</label>
      <input id="password" type="password" autoComplete="current-password" required value={password}
        onChange={event => setPassword(event.target.value)} />
      <button disabled={pending} type="submit">{pending ? "Signing in…" : "Sign in"}</button>
      {message && <p role="alert" className="error">{message}</p>}
    </form>
  </section>;
}
