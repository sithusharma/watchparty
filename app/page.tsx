"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseCodeOrLink } from "@/lib/code";
import { messageOf, post } from "@/lib/post";

export default function Home() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  async function create() {
    setError("");
    setCreating(true);
    try {
      const party = await post<{ code: string }>("/api/party");
      router.push(`/party/${party.code}`);
    } catch (e) {
      setError(messageOf(e));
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

      <button className="primary" onClick={create} disabled={creating}>
        {creating ? "Creating…" : "Create party"}
      </button>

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
