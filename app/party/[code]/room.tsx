"use client";

import {
  ConnectionStateToast,
  ControlBar,
  isTrackReference,
  LiveKitRoom,
  ParticipantTile,
  RoomAudioRenderer,
  useChat,
  useLocalParticipant,
  useTracks,
  VideoTrack,
} from "@livekit/components-react";
import {
  DisconnectReason,
  Track,
  type RoomOptions,
} from "livekit-client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { formatCode } from "@/lib/code";
import { ChatPanel, ChatPopups } from "./chat";
import { HostPlayer } from "./host-player";
import { AskToPause, PauseRequests } from "./pause-request";
import { startSharing, useQuality, type Quality } from "./quality";
import { FloatingReactions, ReactionBar, REACTIONS, useReactions } from "./reactions";
import { Settings } from "./settings";
import { useMovieSound } from "./use-movie-sound";
import { useTheater } from "./use-theater";

const ROOM_OPTIONS: RoomOptions = {
  adaptiveStream: { pixelDensity: "screen" },
  dynacast: true,
};

function leaveMessage(reason?: DisconnectReason): string {
  switch (reason) {
    case DisconnectReason.CLIENT_INITIATED:
      return "";
    case DisconnectReason.ROOM_DELETED:
    case DisconnectReason.ROOM_CLOSED:
      return "This party has ended.";
    default:
      return "You were disconnected. The party may be full, or your connection dropped. Try joining again.";
  }
}

type Props = {
  code: string;
  token: string;
  url: string;
  onLeave: (message: string) => void;
};

export default function Room({ code, token, url, onLeave }: Props) {
  const [notice, setNotice] = useState("");

  return (
    <LiveKitRoom
      token={token}
      serverUrl={url}
      options={ROOM_OPTIONS}
      audio
      video
      onDisconnected={(reason) => onLeave(leaveMessage(reason))}
      onMediaDeviceFailure={() =>
        setNotice("Couldn't use your camera or microphone. Check your browser's permissions. You can still watch.")
      }
    >
      <PartyView code={code} notice={notice} setNotice={setNotice} />
      <RoomAudioRenderer />
    </LiveKitRoom>
  );
}

function PartyView({
  code,
  notice,
  setNotice,
}: {
  code: string;
  notice: string;
  setNotice: (notice: string) => void;
}) {
  const room = useRef<HTMLDivElement>(null);
  const cameras = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }]);
  const share = useTracks([Track.Source.ScreenShare]).find(isTrackReference);
  const { theater, idle, toggle: toggleTheater } = useTheater(room, share !== undefined);
  const [showFaces, setShowFaces] = useState(true);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [quality, setQuality] = useQuality(share?.publication);
  const sound = useMovieSound();
  const { floating, react, remove } = useReactions();

  const { chatMessages, send } = useChat();
  const [chatOpen, setChatOpen] = useState(false);
  const [readCount, setReadCount] = useState(0);
  const [popups, setPopups] = useState(true);
  const unread = chatOpen ? 0 : chatMessages.length - readCount;

  function toggleChat() {
    setReadCount(chatMessages.length);
    setChatOpen(!chatOpen);
  }

  // Shortcuts: F full screen, H faces, C chat, 1-6 reactions. The listener must stay attached: re-adding
  // it on render drops the key press that wakes the hidden controls.
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
    const key = e.key.toLowerCase();
    if (key === "c") {
      e.preventDefault(); // don't type the "c" into the chat box
      toggleChat();
    } else if (share && key === "f") toggleTheater();
    else if (share && key === "h") setShowFaces((show) => !show);
    else if (theater && key === "escape") toggleTheater();
    else if (REACTIONS[Number(key) - 1]) react(REACTIONS[Number(key) - 1]);
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const sharer = share?.participant;
  const className = ["room", share && "sharing", theater && "theater", idle && !chatOpen && !settingsOpen && "idle"]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className} ref={room}>
      <header className="bar">
        <span>
          Party <strong className="code">{formatCode(code)}</strong>
          <span className="muted"> · {cameras.length} here</span>
        </span>
        <InviteButton code={code} setNotice={setNotice} />
      </header>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice("")}>Dismiss</button>
        </div>
      )}

      {sharer?.isLocal && <PauseRequests />}

      <div className="content">
        {share && (
          <div className="stage" onDoubleClick={toggleTheater}>
            <VideoTrack trackRef={share} />
          </div>
        )}
        {(!share || showFaces) && (
          <div className="people">
            {cameras.map((track) => (
              <ParticipantTile key={track.participant.identity} trackRef={track} />
            ))}
          </div>
        )}
        {chatOpen && (
          <ChatPanel
            messages={chatMessages}
            send={send}
            popups={popups}
            onPopupsChange={setPopups}
            onClose={toggleChat}
          />
        )}
        {!chatOpen && popups && <ChatPopups messages={chatMessages} />}
        <FloatingReactions floating={floating} remove={remove} />
        {settingsOpen && (
          <Settings
            sound={sound}
            quality={quality}
            onQualityChange={setQuality}
            sharing={sharer?.isLocal === true}
          />
        )}
      </div>

      <footer className="bar controls">
        {sharer?.isLocal && <HostPlayer setNotice={setNotice} />}
        <ControlBar
          controls={{ screenShare: false, chat: false, settings: false }}
          onDeviceError={() =>
            setNotice("Couldn't use that device. Check your browser's permissions.")
          }
        />
        <ShareButton
          sharer={sharer && !sharer.isLocal ? sharer.name || "Someone" : null}
          quality={quality}
          setNotice={setNotice}
        />
        <button className="lk-button" onClick={toggleChat} aria-expanded={chatOpen} title="Shortcut: C">
          Chat{unread > 0 && <span className="badge">{unread}</span>}
        </button>
        {share && (
          <>
            <button className="lk-button" onClick={() => setShowFaces(!showFaces)} title="Shortcut: H">
              {showFaces ? "Hide faces" : "Show faces"}
            </button>
            <button className="lk-button" onClick={toggleTheater} title="Shortcut: F">
              {theater ? "Exit full screen" : "Full screen"}
            </button>
          </>
        )}
        {sharer && !sharer.isLocal && (
          <AskToPause sharer={sharer.identity} setNotice={setNotice} />
        )}
        <button
          className="lk-button"
          onClick={() => setSettingsOpen(!settingsOpen)}
          aria-expanded={settingsOpen}
        >
          Settings
        </button>
        <ReactionBar react={react} />
      </footer>
      <ConnectionStateToast />
    </div>
  );
}

function InviteButton({
  code,
  setNotice,
}: {
  code: string;
  setNotice: (notice: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  async function invite() {
    const url = `${location.origin}/party/${code}`;
    // On phones, open the share sheet so the link can go straight to a group chat.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title: "Join my watch party", url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNotice(`Couldn't copy the link. Share this code instead: ${formatCode(code)}`);
    }
  }

  return <button onClick={invite}>{copied ? "Link copied" : "Invite people"}</button>;
}

function ShareButton({
  sharer,
  quality,
  setNotice,
}: {
  sharer: string | null;
  quality: Quality;
  setNotice: (notice: string) => void;
}) {
  const { localParticipant, isScreenShareEnabled } = useLocalParticipant();
  const [busy, setBusy] = useState(false);

  // Phone browsers can watch but can't share.
  if (!navigator.mediaDevices?.getDisplayMedia) return null;

  async function toggle() {
    setBusy(true);
    setNotice("");
    try {
      if (isScreenShareEnabled) {
        await localParticipant.setScreenShareEnabled(false);
      } else if (!(await startSharing(localParticipant, quality))) {
        setNotice(
          "You're sharing without sound. To include it, use Chrome or Edge on a computer, share a tab, and turn on tab audio.",
        );
      }
    } catch (e) {
      // NotAllowedError also covers simply closing the picker.
      if (!(e instanceof Error && e.name === "NotAllowedError")) {
        console.error("Screen share failed", e);
        setNotice("Couldn't start screen sharing. Try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      className="lk-button"
      onClick={toggle}
      disabled={busy || (sharer !== null && !isScreenShareEnabled)}
      aria-pressed={isScreenShareEnabled}
    >
      {isScreenShareEnabled ? "Stop sharing" : sharer ? `${sharer} is sharing` : "Share screen"}
    </button>
  );
}
