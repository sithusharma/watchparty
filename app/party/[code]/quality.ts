import {
  AudioPresets,
  RemoteTrackPublication,
  Track,
  VideoPreset,
  VideoQuality,
  type LocalParticipant,
  type ScreenShareCaptureOptions,
  type TrackPublication,
  type TrackPublishOptions,
} from "livekit-client";
import { useEffect, useState } from "react";

export type Quality = "best" | "saver";
const KEY = "watch-party-quality";

const SIZES = {
  best: { width: 1920, height: 1080 },
  saver: { width: 1280, height: 720 },
};

/** Your own setting: what you send when sharing, and the most you receive when watching. */
export function useQuality(share: TrackPublication | undefined) {
  const [quality, setQuality] = useState<Quality>(() =>
    localStorage.getItem(KEY) === "saver" ? "saver" : "best",
  );

  useEffect(() => {
    if (!(share instanceof RemoteTrackPublication)) return;
    if (quality === "saver") share.setVideoQuality(VideoQuality.LOW); // the smaller of the two layers
    else share.setVideoDimensions(SIZES.best);
  }, [share, quality]);

  function change(next: Quality) {
    localStorage.setItem(KEY, next);
    setQuality(next);
  }

  return [quality, change] as const;
}

// Tuned for movies: smooth motion, and audio left unprocessed (voice filters ruin music).
function captureOptions(quality: Quality): ScreenShareCaptureOptions {
  const audio = {
    echoCancellation: false,
    noiseSuppression: false,
    autoGainControl: false,
    channelCount: 2,
    // The party page plays the sound instead, so its volume can be controlled (use-movie-sound.ts).
    suppressLocalAudioPlayback: true,
  };
  return {
    video: { displaySurface: "browser" },
    audio,
    resolution: { ...SIZES[quality], frameRate: 30 },
    contentHint: "motion",
    // Sharing this tab, or all system sound, would echo everyone's voices back.
    selfBrowserSurface: "exclude",
    systemAudio: "exclude",
    surfaceSwitching: "include",
  };
}

/**
 * Sends the movie in two sizes, so each viewer can pick. The small one is a fixed fraction of the
 * capture (1080p gives 720p), so it stays smaller if the movie goes full screen after sharing.
 */
function publishOptions(quality: Quality, width: number, height: number): TrackPublishOptions {
  const best = quality === "best";
  const small = new VideoPreset(
    Math.round(width / 1.5),
    Math.round(height / 1.5),
    best ? 2_000_000 : 900_000,
    30,
  );
  return {
    screenShareEncoding: { maxBitrate: best ? 6_000_000 : 2_500_000, maxFramerate: 30 },
    screenShareSimulcastLayers: [small],
    audioPreset: AudioPresets.musicHighQualityStereo,
    forceStereo: true,
    dtx: false,
    red: false,
  };
}

/** Chrome resizes a tab as capture starts. LiveKit fixes its scaling on publish, so wait it out. */
async function settledSize(track: MediaStreamTrack) {
  let size = track.getSettings();
  let steady = 0;
  for (let i = 0; i < 20 && steady < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const next = track.getSettings();
    steady = next.width === size.width && next.height === size.height ? steady + 1 : 0;
    size = next;
  }
  return { width: size.width ?? 1920, height: size.height ?? 1080 };
}

/** Opens the browser's picker and shares the choice. Resolves to whether it includes sound. */
export async function startSharing(me: LocalParticipant, quality: Quality): Promise<boolean> {
  const tracks = await me.createScreenTracks(captureOptions(quality));
  try {
    const video = tracks.find((track) => track.kind === Track.Kind.Video);
    if (!video) throw new Error("Screen capture returned no video");
    const { width, height } = await settledSize(video.mediaStreamTrack);
    const options = publishOptions(quality, width, height);
    await Promise.all(tracks.map((track) => me.publishTrack(track, options)));
  } catch (e) {
    tracks.forEach((track) => track.stop());
    throw e;
  }
  return tracks.some((track) => track.kind === Track.Kind.Audio);
}
