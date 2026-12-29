"use client";

import { useDataChannel } from "@livekit/components-react";
import { useEffect, useState } from "react";
import { request } from "./host-player";

const TOPIC = "pause-request";
const COOLDOWN_MS = 10_000;
const BANNER_MS = 30_000;

/** Two soft notes, since the person sharing may be looking at the movie tab. */
function chime() {
  const audio = new AudioContext();
  [660, 880].forEach((pitch, i) => {
    const start = audio.currentTime + i * 0.18;
    const note = audio.createOscillator();
    const gain = audio.createGain();
    note.frequency.value = pitch;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
    note.connect(gain).connect(audio.destination);
    note.start(start);
    note.stop(start + 0.4);
  });
  setTimeout(() => audio.close(), 1000);
}

/** For viewers: asks the person sharing to pause. */
export function AskToPause({
  sharer,
  setNotice,
}: {
  sharer: string;
  setNotice: (notice: string) => void;
}) {
  const { send } = useDataChannel(TOPIC);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => setAsked(false), COOLDOWN_MS);
    return () => clearTimeout(timer);
  }, [asked]);

  async function ask() {
    setAsked(true);
    try {
      await send(new Uint8Array([1]), { reliable: true, destinationIdentities: [sharer] });
    } catch (e) {
      console.error("Pause request failed", e);
      setAsked(false);
      setNotice("Couldn't send your pause request. Try again.");
    }
  }

  return (
    <button className="lk-button" onClick={ask} disabled={asked}>
      {asked ? "Asked to pause" : "Ask to pause"}
    </button>
  );
}

/** For the person sharing: shows who asked, with a pause button if the extension is connected. */
export function PauseRequests() {
  const [ask, setAsk] = useState<{ name: string; at: number } | null>(null);
  const [canPause, setCanPause] = useState(false);

  useDataChannel(TOPIC, (message) => {
    setAsk({ name: message.from?.name || "Someone", at: Date.now() });
    chime();
    request("status").then((reply) => setCanPause(reply?.status === "ok" && !reply.paused));
  });

  useEffect(() => {
    if (!ask) return;
    const timer = setTimeout(() => setAsk(null), BANNER_MS);
    return () => clearTimeout(timer);
  }, [ask]);

  if (!ask) return null;
  return (
    <div className="notice pause-request" role="alert">
      <span>{ask.name} wants to pause</span>
      {canPause && (
        <button
          className="primary"
          onClick={() => {
            request("pause");
            setAsk(null);
          }}
        >
          Pause movie
        </button>
      )}
      <button onClick={() => setAsk(null)}>Dismiss</button>
    </div>
  );
}
