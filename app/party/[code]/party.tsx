"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatCode } from "@/lib/code";
import { messageOf, post } from "@/lib/post";

const Room = dynamic(() => import("./room"), {
  ssr: false,
  loading: () => <main className="card">Joining…</main>,
});

const NAME_KEY = "watch-party-name";

type Session = { token: string; url: string };

export default function Party({ code }: { code: string }) {
  const nameInput = useRef<HTMLInputElement>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState("");

  // Fill in the name used last time, so rejoining takes one click.
  useEffect(() => {
    const input = nameInput.current;
    if (!session && input && !input.value) input.value = localStorage.getItem(NAME_KEY) ?? "";
  }, [session]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    const name = nameInput.current?.value.trim() ?? "";
    setMessage("");
    setJoining(true);
    try {
      const next = await post<Session>("/api/token", { code, name });
      localStorage.setItem(NAME_KEY, name);
      setSession(next);
    } catch (e) {
      setMessage(messageOf(e));
    } finally {
      setJoining(false);
    }
  }

  if (session) {
    return (
      <Room
        code={code}
        {...session}
        onLeave={(reason) => {
          setSession(null);
          setMessage(reason);
        }}
      />
    );
  }

  return (
    <main className="card">
      <p className="muted">Party code</p>
      <h1 className="code">{formatCode(code)}</h1>
      <form onSubmit={join}>
        <label htmlFor="name">Your name</label>
        <div className="row">
          <input
            id="name"
            ref={nameInput}
            maxLength={40}
            autoComplete="given-name"
            required
            autoFocus
          />
          <button type="submit" className="primary" disabled={joining}>
            {joining ? "Joining…" : "Join"}
          </button>
        </div>
      </form>
      <p className="muted">
        Your browser will ask to use your camera and microphone. Headphones help prevent echo.
      </p>
      {message && <p className="error" role="alert">{message}</p>}
      <Link href="/">Back to start</Link>
    </main>
  );
}
