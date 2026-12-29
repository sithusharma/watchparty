import { useRoomContext, useTracks } from "@livekit/components-react";
import {
  createAudioAnalyser,
  RemoteAudioTrack,
  RemoteParticipant,
  Track,
} from "livekit-client";
import { useEffect, useRef, useState } from "react";

const DUCKED = 0.3; // movie level while someone talks
const TALKING_RMS = 0.015; // above typical noise-suppressed silence
const HOLD_MS = 1200; // stay low through short gaps between words

/** True while anyone else is talking. Measures microphones only, never the movie itself. */
function useOthersTalking(enabled: boolean): boolean {
  const room = useRoomContext();
  const [talking, setTalking] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const meters = new Map<RemoteAudioTrack, ReturnType<typeof createAudioAnalyser>>();
    const samples = new Float32Array(1024);
    let loudInARow = 0;
    let holdUntil = 0;

    const timer = setInterval(() => {
      const live = new Set<RemoteAudioTrack>();
      let loud = false;
      for (const participant of room.remoteParticipants.values()) {
        const mic = participant.getTrackPublication(Track.Source.Microphone);
        if (!(mic?.track instanceof RemoteAudioTrack) || mic.isMuted) continue;
        live.add(mic.track);
        let meter = meters.get(mic.track);
        if (!meter) {
          meter = createAudioAnalyser(mic.track, { cloneTrack: true, fftSize: samples.length });
          meters.set(mic.track, meter);
        }
        meter.analyser.getFloatTimeDomainData(samples);
        const power = samples.reduce((sum, x) => sum + x * x, 0) / samples.length;
        if (Math.sqrt(power) > TALKING_RMS) loud = true;
      }
      for (const [track, meter] of meters) {
        if (live.has(track)) continue;
        meter.cleanup();
        meters.delete(track);
      }

      // Two loud readings in a row, so a click or tap doesn't dip the movie.
      loudInARow = loud ? loudInARow + 1 : 0;
      const now = performance.now();
      if (loudInARow >= 2) holdUntil = now + HOLD_MS;
      setTalking(now < holdUntil);
    }, 100);

    return () => {
      clearInterval(timer);
      meters.forEach((meter) => meter.cleanup());
      setTalking(false);
    };
  }, [enabled, room]);

  return talking;
}

/**
 * Movie volume, lowered while others talk. This works for the person sharing too: Chrome silences
 * the shared tab for them (suppressLocalAudioPlayback) and we play its sound here instead.
 */
export function useMovieSound() {
  const [volume, setVolume] = useState(1);
  const [duck, setDuck] = useState(true);
  const [audio] = useTracks([Track.Source.ScreenShareAudio]);

  const owner = audio?.participant;
  const viewing = owner instanceof RemoteParticipant ? owner : null;
  const captured = owner?.isLocal ? audio.publication.track?.mediaStreamTrack : undefined;
  const settings = captured?.getSettings() as { suppressLocalAudioPlayback?: boolean } | undefined;
  const monitored = settings?.suppressLocalAudioPlayback ? captured : undefined;
  const available = viewing !== null || monitored !== undefined;

  const talking = useOthersTalking(duck && available);
  const target = talking ? volume * DUCKED : volume;

  const player = useRef<HTMLAudioElement | null>(null);
  const level = useRef(1);

  useEffect(() => {
    if (!monitored) return;
    const el = new Audio();
    el.srcObject = new MediaStream([monitored]);
    el.volume = level.current;
    el.play().catch((e) => console.error("Couldn't play the shared sound", e));
    player.current = el;
    return () => {
      el.pause();
      el.srcObject = null;
      player.current = null;
    };
  }, [monitored]);

  // Glide to the new level instead of jumping.
  useEffect(() => {
    const step = () => {
      const gap = target - level.current;
      level.current = Math.abs(gap) < 0.05 ? target : level.current + gap * 0.3;
      viewing?.setVolume(level.current, Track.Source.ScreenShareAudio);
      if (player.current) player.current.volume = level.current;
      if (level.current === target) clearInterval(timer);
    };
    const timer = setInterval(step, 40);
    return () => clearInterval(timer);
  }, [target, viewing, monitored]);

  return { available, volume, setVolume, duck, setDuck };
}
