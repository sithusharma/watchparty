"use client";

import type { ReceivedChatMessage } from "@livekit/components-react";
import { useEffect, useRef, useState } from "react";

const MAX_POPUPS = 4;

function sender(message: ReceivedChatMessage): string {
  if (message.from?.isLocal) return "You";
  return message.from?.name || "Someone";
}

export function ChatPanel({
  messages,
  send,
  popups,
  onPopupsChange,
  onClose,
}: {
  messages: ReceivedChatMessage[];
  send: (text: string) => Promise<unknown>;
  popups: boolean;
  onPopupsChange: (on: boolean) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;
    setText("");
    setError("");
    try {
      await send(message);
    } catch (e) {
      console.error("Chat send failed", e);
      setText((current) => current || message);
      setError("Message not sent. Try again.");
    }
  }

  return (
    <aside
      className="chat"
      aria-label="Chat"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="chat-head">
        <strong>Chat</strong>
        <button onClick={onClose}>Close</button>
      </div>
      <div className="chat-log" role="log">
        {messages.length === 0 && <p className="muted">No messages yet.</p>}
        {messages.map((m) => (
          <p key={m.id}>
            <strong>{sender(m)}</strong> {m.message}
          </p>
        ))}
        <div ref={end} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="row" onSubmit={submit}>
        <input
          aria-label="Message"
          placeholder="Message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          autoComplete="off"
          autoFocus
        />
        <button type="submit" className="primary">Send</button>
      </form>
      <label className="check">
        <input
          type="checkbox"
          checked={popups}
          onChange={(e) => onPopupsChange(e.target.checked)}
        />
        Pop up new messages when chat is closed
      </label>
    </aside>
  );
}

/** New messages in the top corner. Each one fades out by itself (see .popup in globals.css). */
export function ChatPopups({ messages }: { messages: ReceivedChatMessage[] }) {
  // Only messages that arrive after this mounts, so closing the panel doesn't replay old ones.
  const [start] = useState(messages.length);

  return (
    <div className="popups" role="log" aria-label="New messages">
      {messages.slice(start).slice(-MAX_POPUPS).map((m) => (
        <p key={m.id} className="popup">
          <strong>{sender(m)}</strong> {m.message}
        </p>
      ))}
    </div>
  );
}
