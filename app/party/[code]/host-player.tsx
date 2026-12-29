"use client";

import { useEffect, useEffectEvent, useState } from "react";

// Talks to the Watch Party Remote extension (see /extension) through window messages.
const CHANNEL = "watch-party-remote";
const POLL_MS = 1000;
const REPLY_TIMEOUT_MS = 1500;

type Action = "status" | "play" | "pause" | "seekBy" | "seekTo";
type Player = {
  status: "ok";
  paused: boolean;
  time: number;
  duration: number | null;
  canSeek: boolean;
};
type Reply = Player | { status: "no-tab" | "no-video" | "error" };

/** Resolves to null when the extension isn't installed. */
export function request(action: Action, value?: number): Promise<Reply | null> {
  return new Promise((resolve) => {
    const id = crypto.randomUUID();
    const finish = (reply: Reply | null) => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      resolve(reply);
    };
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window || e.data?.channel !== `${CHANNEL}:reply` || e.data.id !== id) return;
      finish(e.data.reply);
    };
    const timer = setTimeout(() => finish(null), REPLY_TIMEOUT_MS);
    window.addEventListener("message", onMessage);
    window.postMessage({ channel: `${CHANNEL}:request`, id, action, value }, location.origin);
  });
}

function clock(seconds: number): string {
  const s = Math.floor(seconds);
  const minutes = Math.floor(s / 60) % 60;
  const hours = Math.floor(s / 3600);
  const mm = hours ? String(minutes).padStart(2, "0") : String(minutes);
  return `${hours ? `${hours}:` : ""}${mm}:${String(s % 60).padStart(2, "0")}`;
}

/** Play, pause and rewind for the person sharing. */
export function HostPlayer({ setNotice }: { setNotice: (notice: string) => void }) {
  // undefined: still checking. null: no extension.
  const [reply, setReply] = useState<Reply | null | undefined>(undefined);
  const [dragging, setDragging] = useState<number | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const next = await request("status");
      if (stopped) return;
      setReply(next);
      timer = setTimeout(poll, POLL_MS);
    }
    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  async function run(action: Action, value?: number) {
    const next = await request(action, value);
    if (next) setReply(next);
  }

  const player = reply?.status === "ok" ? reply : null;

  // Same keys as YouTube: K play/pause, J back, L forward.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!player || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
    const key = e.key.toLowerCase();
    if (key === "k" && !e.repeat) run(player.paused ? "play" : "pause");
    if (key === "j" && player.canSeek) run("seekBy", -10);
    if (key === "l" && player.canSeek) run("seekBy", 10);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  function commitSeek() {
    if (dragging === null) return;
    run("seekTo", dragging);
    setDragging(null);
  }

  if (reply === undefined) return null;

  if (reply === null) {
    return (
      <button
        className="lk-button"
        onClick={() =>
          setNotice(
            "To play, pause and rewind from here, add the Watch Party Remote extension to Chrome (steps are in the README), then refresh this page.",
          )
        }
      >
        Set up movie controls
      </button>
    );
  }

  if (!player) {
    return (
      <p className="player-hint">
        {reply.status === "no-video"
          ? "No video found in your movie tab yet. Start it playing there."
          : "To control the movie here, click the Watch Party Remote icon on your movie tab."}
      </p>
    );
  }

  const time = dragging ?? player.time;
  return (
    <div className="player" role="group" aria-label="Movie controls">
      {player.canSeek && (
        <button className="lk-button" onClick={() => run("seekBy", -10)} title="Shortcut: J">
          Back 10s
        </button>
      )}
      <button
        className="lk-button player-toggle"
        onClick={() => run(player.paused ? "play" : "pause")}
        title="Shortcut: K"
      >
        {player.paused ? "Play" : "Pause"}
      </button>
      {player.canSeek && (
        <button className="lk-button" onClick={() => run("seekBy", 10)} title="Shortcut: L">
          Forward 10s
        </button>
      )}
      <span className="player-time">{clock(time)}</span>
      {player.canSeek && player.duration !== null && (
        <>
          <input
            type="range"
            aria-label="Movie position"
            aria-valuetext={clock(time)}
            min={0}
            max={player.duration}
            step={1}
            value={time}
            onChange={(e) => setDragging(Number(e.target.value))}
            onPointerUp={commitSeek}
            onKeyUp={commitSeek}
            onBlur={commitSeek}
          />
          <span className="player-time">{clock(player.duration)}</span>
        </>
      )}
    </div>
  );
}
