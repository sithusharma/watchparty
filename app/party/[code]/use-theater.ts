import { useEffect, useState, type RefObject } from "react";

const IDLE_MS = 3000;

/**
 * Full-screen viewing for the whole room, so faces, chat and controls stay available.
 * iPhones can't make a page full screen, so there it just fills the browser window.
 */
export function useTheater(ref: RefObject<HTMLElement | null>, available: boolean) {
  const [on, setOn] = useState(false);
  const [idle, setIdle] = useState(false);
  const theater = on && available;

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setOn(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // When the share ends, go back to the normal room.
  useEffect(() => {
    if (!available && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, [available]);

  // Hide the controls when nobody is touching anything.
  useEffect(() => {
    if (!theater) return;
    let timer = setTimeout(() => setIdle(true), IDLE_MS);
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), IDLE_MS);
    };
    const events = ["pointermove", "pointerdown", "keydown"] as const;
    events.forEach((e) => window.addEventListener(e, wake));
    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [theater]);

  function toggle() {
    setIdle(false);
    if (theater) {
      setOn(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      setOn(true);
      ref.current?.requestFullscreen?.().catch(() => {}); // still fills the window if refused
    }
  }

  return { theater, idle: theater && idle, toggle };
}
