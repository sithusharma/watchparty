"use client";

import type { Quality } from "./quality";
import type { useMovieSound } from "./use-movie-sound";

export function Settings({
  sound,
  quality,
  onQualityChange,
  sharing,
}: {
  sound: ReturnType<typeof useMovieSound>;
  quality: Quality;
  onQualityChange: (quality: Quality) => void;
  sharing: boolean;
}) {
  return (
    <div className="settings" role="group" aria-label="Sound and quality">
      {sound.available && (
        <>
          <label>
            Movie volume
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sound.volume}
              onChange={(e) => sound.setVolume(Number(e.target.value))}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={sound.duck}
              onChange={(e) => sound.setDuck(e.target.checked)}
            />
            Lower the movie when others talk
          </label>
        </>
      )}
      <label>
        Movie quality
        <select
          value={quality}
          disabled={sharing}
          onChange={(e) => onQualityChange(e.target.value as Quality)}
        >
          <option value="best">Best (up to 1080p)</option>
          <option value="saver">Data saver (up to 720p)</option>
        </select>
      </label>
      <p className="muted">
        {sharing
          ? "To change the quality you send, stop sharing first."
          : "Only changes what you send or receive."}
      </p>
    </div>
  );
}
