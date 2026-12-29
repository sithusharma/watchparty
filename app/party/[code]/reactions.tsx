"use client";

import { useDataChannel } from "@livekit/components-react";
import { useRef, useState } from "react";

export const REACTIONS = ["😂", "❤️", "😱", "😭", "👏", "🔥"];
const MAX_FLOATING = 30;

type Floating = { id: number; emoji: string; name: string; left: number };

export function useReactions() {
  const [floating, setFloating] = useState<Floating[]>([]);
  const nextId = useRef(0);

  function show(emoji: string, name: string) {
    const item = { id: nextId.current++, emoji, name, left: 8 + Math.random() * 80 };
    setFloating((items) => [...items, item].slice(-MAX_FLOATING));
  }

  const { send } = useDataChannel("reaction", (message) => {
    const emoji = new TextDecoder().decode(message.payload);
    if (REACTIONS.includes(emoji)) show(emoji, message.from?.name || "Someone");
  });

  function react(emoji: string) {
    show(emoji, "You");
    // A lost reaction isn't worth interrupting the movie for.
    send(new TextEncoder().encode(emoji), { reliable: false }).catch((e) =>
      console.warn("Reaction not sent", e),
    );
  }

  function remove(id: number) {
    setFloating((items) => items.filter((item) => item.id !== id));
  }

  return { floating, react, remove };
}

export function ReactionBar({ react }: { react: (emoji: string) => void }) {
  return (
    <div className="reactions" role="group" aria-label="Reactions">
      {REACTIONS.map((emoji, i) => (
        <button key={emoji} onClick={() => react(emoji)} title={`Shortcut: ${i + 1}`}>
          {emoji}
        </button>
      ))}
    </div>
  );
}

export function FloatingReactions({
  floating,
  remove,
}: {
  floating: Floating[];
  remove: (id: number) => void;
}) {
  return (
    <div className="floating" aria-hidden="true">
      {floating.map((item) => (
        <span key={item.id} style={{ left: `${item.left}%` }} onAnimationEnd={() => remove(item.id)}>
          {item.emoji}
          <small>{item.name}</small>
        </span>
      ))}
    </div>
  );
}
