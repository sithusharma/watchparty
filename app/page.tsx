"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseCodeOrLink } from "@/lib/code";
import { messageOf, post, RequestError } from "@/lib/post";

export default function Home() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const party = await post<{ code: string }>("/api/party", { password });
      router.push(`/party/${party.code}`);
    } catch (e) {
      // The first refusal just reveals the password field.
      const firstAsk = e instanceof RequestError && e.status === 401 && !needsPassword;
      if (firstAsk) setNeedsPassword(true);
      else setError(messageOf(e));
      setCreating(false);
    }
  }

  function join(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseCodeOrLink(code);
    if (!parsed) {
      setError("That doesn't look right. Codes have 8 letters and numbers, like ABCD-2345.");
      return;
    }
    router.push(`/party/${parsed}`);
  }

  return (
    <main className="card">
      <h1>Watch Party</h1>
      <p className="muted">Video chat and share your screen. No account needed.</p>

      <form onSubmit={create}>
        {needsPassword && (
          <>
            <label htmlFor="password">Password to create a party</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              autoFocus
            />
          </>
        )}
        <button type="submit" className="primary" disabled={creating}>
          {creating ? "Creating…" : "Create party"}
        </button>
      </form>

      <form onSubmit={join}>
        <label htmlFor="code">Have a party code or link?</label>
        <div className="row">
          <input
            id="code"
            className="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ABCD-2345"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
          <button type="submit">Join</button>
        </div>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
    </main>
  );
}
