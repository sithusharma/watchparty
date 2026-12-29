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
  AudioPresets,
  DisconnectReason,
  RemoteParticipant,
  ScreenSharePresets,
  Track,
  type RoomOptions,
  type ScreenShareCaptureOptions,
  type TrackPublishOptions,
} from "livekit-client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { formatCode } from "@/lib/code";
import { ChatPanel, ChatPopups } from "./chat";
import { useTheater } from "./use-theater";

const ROOM_OPTIONS: RoomOptions = {
  adaptiveStream: { pixelDensity: "screen" },
  dynacast: true,
};

// Tuned for movies: smooth motion, and audio left unprocessed (voice filters ruin music).
const SHARE_CAPTURE: ScreenShareCaptureOptions = {
  video: { displaySurface: "browser" },
  audio: {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    channelCount: 2,
  },
  resolution: { width: 1920, height: 1080, frameRate: 30 },
  contentHint: "motion",
  // Sharing this tab, or all system sound, would echo everyone's voices back.
  selfBrowserSurface: "exclude",
  systemAudio: "exclude",
  surfaceSwitching: "include",
};

const SHARE_PUBLISH: TrackPublishOptions = {
  screenShareEncoding: { maxBitrate: 6_000_000, maxFramerate: 30 },
  screenShareSimulcastLayers: [ScreenSharePresets.h720fps30],
  audioPreset: AudioPresets.musicHighQualityStereo,
  forceStereo: true,
  dtx: false,
  red: false,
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

  const { chatMessages, send } = useChat();
  const [chatOpen, setChatOpen] = useState(false);
  const [readCount, setReadCount] = useState(0);
  const [popups, setPopups] = useState(true);
  const unread = chatOpen ? 0 : chatMessages.length - readCount;

  function toggleChat() {
    setReadCount(chatMessages.length);
    setChatOpen(!chatOpen);
  }

  // Shortcuts: F full screen, H faces, C chat. The listener must stay attached: re-adding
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
  });
  useEffect(() => {
    const listener = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const sharer = share?.participant;
  const className = ["room", share && "sharing", theater && "theater", idle && !chatOpen && "idle"]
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
      </div>

      <footer className="bar controls">
        <ControlBar
          controls={{ screenShare: false, chat: false, settings: false }}
          onDeviceError={() =>
            setNotice("Couldn't use that device. Check your browser's permissions.")
          }
        />
        <ShareButton
          sharer={sharer && !sharer.isLocal ? sharer.name || "Someone" : null}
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
        {sharer instanceof RemoteParticipant && (
          <MovieVolume key={sharer.identity} participant={sharer} />
        )}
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
  setNotice,
}: {
  sharer: string | null;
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
      const starting = !isScreenShareEnabled;
      await localParticipant.setScreenShareEnabled(starting, SHARE_CAPTURE, SHARE_PUBLISH);
      if (starting && !localParticipant.getTrackPublication(Track.Source.ScreenShareAudio)) {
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

function MovieVolume({ participant }: { participant: RemoteParticipant }) {
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    participant.setVolume(volume, Track.Source.ScreenShareAudio);
  }, [participant, volume]);

  return (
    <label className="volume">
      Movie volume
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={volume}
        onChange={(e) => setVolume(Number(e.target.value))}
      />
    </label>
  );
}
