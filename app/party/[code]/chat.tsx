"use client";

import type { ReceivedChatMessage } from "@livekit/components-react";
import { useEffect, useRef, useState } from "react";

const MAX_POPUPS = 4;
const MAX_LENGTH = 500;
const TIME_GAP_MS = 5 * 60 * 1000;

const EMOJIS = [
  ..."😂🤣😊😍🥰😘😎🤩🥹😭😢😱😳🤯😬🙄😴🤔🤫🫣😡💀👻🤡",
  "❤️",
  ..."💕💔🔥✨🎉👏🙌👍👎🙏👀🫶🤝🍿🎬🍕🍷☕🌙💤💯🚨",
];

// One to a few emojis and nothing else: shown large, without a bubble.
const ONLY_EMOJI =
  /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u{FE0F}|\u{200D}|\s){1,8}$/u;

function sender(message: ReceivedChatMessage): string {
  if (message.from?.isLocal) return "You";
  return message.from?.name || "Someone";
}

function timeOf(message: ReceivedChatMessage): string {
  return new Date(message.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function Bubble({ message, last }: { message: ReceivedChatMessage; last: boolean }) {
  const className = [
    "bubble",
    message.from?.isLocal ? "mine" : "theirs",
    last && "last",
    ONLY_EMOJI.test(message.message) && "jumbo",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <p className={className} title={timeOf(message)}>
      {message.message}
    </p>
  );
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
  const [picking, setPicking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length, picking]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const message = text.trim();
    if (!message) return;
    setText("");
    setError("");
    setPicking(false);
    input.current?.focus();
    try {
      await send(message);
    } catch (e) {
      console.error("Chat send failed", e);
      setText((current) => current || message);
      setError("Not delivered. Try again.");
    }
  }

  function insert(emoji: string) {
    const start = input.current?.selectionStart ?? text.length;
    const stop = input.current?.selectionEnd ?? start;
    const next = text.slice(0, start) + emoji + text.slice(stop);
    if (next.length > MAX_LENGTH) return;
    setText(next);
    // Put the cursor after the emoji once React has updated the field.
    requestAnimationFrame(() => {
      const caret = start + emoji.length;
      input.current?.setSelectionRange(caret, caret);
    });
  }

  return (
    <aside
      className="chat"
      aria-label="Chat"
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        if (picking) setPicking(false);
        else onClose();
      }}
    >
      <div className="chat-head">
        <strong>Chat</strong>
        <button onClick={onClose}>Close</button>
      </div>
      <div className="chat-log" role="log">
        {messages.length === 0 && <p className="chat-note">No messages yet</p>}
        {messages.map((m, i) => {
          const previous = messages[i - 1];
          const next = messages[i + 1];
          const newTime = !previous || m.timestamp - previous.timestamp > TIME_GAP_MS;
          const first = newTime || previous.from?.identity !== m.from?.identity;
          const last =
            !next ||
            next.from?.identity !== m.from?.identity ||
            next.timestamp - m.timestamp > TIME_GAP_MS;
          return (
            <div key={m.id} className={first ? "message first" : "message"}>
              {newTime && <p className="chat-note">{timeOf(m)}</p>}
              {first && !m.from?.isLocal && <p className="chat-name">{sender(m)}</p>}
              <Bubble message={m} last={last} />
            </div>
          );
        })}
        <div ref={end} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {picking && (
        <div className="emojis" role="group" aria-label="Emojis">
          {EMOJIS.map((emoji) => (
            <button key={emoji} type="button" onClick={() => insert(emoji)}>
              {emoji}
            </button>
          ))}
        </div>
      )}
      <form className="composer" onSubmit={submit}>
        <button
          type="button"
          className="round"
          aria-label="Emojis"
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
        >
          😊
        </button>
        <input
          ref={input}
          aria-label="Message"
          placeholder="Message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_LENGTH}
          autoComplete="off"
          autoFocus
        />
        <button type="submit" className="round send" aria-label="Send" disabled={!text.trim()}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              d="M12 20V5M5.5 11.5 12 5l6.5 6.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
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
        <div key={m.id} className="popup">
          <p className="chat-name">{sender(m)}</p>
          <Bubble message={m} last />
        </div>
      ))}
    </div>
  );
}
