import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useAudioState } from '../audio/AudioManager';
import { experienceController } from '../controller/ExperienceController';

interface AudioControlButtonProps {
  compact?: boolean;
}

/**
 * Compact header/corner audio button with an expandable popover offering
 * Play/Pause, Mute/Unmute, Volume slider, and live evolving soundtrack mood.
 * Uses solid translucent twilight styling (no backdrop-blur over WebGL).
 */
export function AudioControlButton({ compact = false }: AudioControlButtonProps) {
  const audio = useAudioState();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const isAudible = audio.playing && !audio.muted;
  const volPercent = Math.round(audio.volume * 100);

  return (
    <div ref={rootRef} className="relative pointer-events-auto">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`flex items-center justify-center rounded-md border border-[#f5efe4]/15 bg-[#0e1525]/88 text-[#b3bdcf] transition-colors duration-150 hover:border-[#f0b35e]/55 hover:text-[#f5efe4] cursor-pointer ${
          compact ? 'h-10 w-10' : 'min-h-[40px] min-w-[40px] px-2.5 py-2'
        }`}
        aria-label="Audio controls"
        aria-expanded={open}
        title="Audio controls (play, mute, volume)"
      >
        {isAudible ? (
          <Volume2 className="h-4 w-4 text-[#f0b35e]" aria-hidden="true" />
        ) : (
          <VolumeX className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-12 z-50 w-60 rounded-lg border border-[#f0b35e]/35 bg-[#0c1322]/96 p-3.5 shadow-[0_18px_46px_rgba(0,0,0,0.72)]"
          role="dialog"
          aria-label="Soundtrack and audio settings"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#f5efe4]/10">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f0b35e]">
                Soundtrack
              </p>
              <p className="truncate text-xs font-medium text-[#f5efe4]">
                {audio.moodLabel}
              </p>
            </div>
            <span className="tabular-nums text-[11px] font-mono text-[#b3bdcf]">
              {audio.muted ? 'Muted' : `${volPercent}%`}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void experienceController.toggleAudioPlayback()}
              className="flex flex-1 h-9 items-center justify-center gap-1.5 rounded-md border border-[#f0b35e]/45 bg-[#f0b35e]/15 px-3 text-xs font-medium text-[#f6cf93] transition-colors hover:bg-[#f0b35e]/25 cursor-pointer"
            >
              {isAudible ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void experienceController.toggleAudioMute()}
              className="flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#f5efe4]/15 bg-[#121a2d] px-3 text-xs font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e]/50 cursor-pointer"
              aria-label={audio.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {audio.muted ? (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#f0b35e]" aria-hidden="true" />
                  <span>Unmute</span>
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mute</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-3">
            <label
              htmlFor="audio-volume-slider"
              className="mb-1.5 flex items-center justify-between text-[11px] text-[#b3bdcf]"
            >
              <span>Volume</span>
              <span className="tabular-nums font-mono">{volPercent}%</span>
            </label>
            <input
              id="audio-volume-slider"
              type="range"
              min={0}
              max={100}
              value={volPercent}
              onChange={(e) =>
                experienceController.setAudioVolume(Number(e.target.value) / 100)
              }
              className="h-1.5 w-full cursor-pointer accent-[#f0b35e]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
