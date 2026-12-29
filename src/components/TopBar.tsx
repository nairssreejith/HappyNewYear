import { Lock, RotateCcw, Sparkles } from 'lucide-react';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import { AudioControlButton } from './AudioControlButton';

interface TopBarProps {
  activeChapterIndex: number;
  totalChapters: number;
  revealedMemories: number;
  totalMemories: number;
  onReplay: () => void;
  onLock?: () => void;
  // Kept optional for compatibility with existing callers
  muted?: boolean;
  useFallback2D?: boolean;
  webglSupported?: boolean;
  awaitingAssetsCount?: number;
  onToggleMute?: () => void;
  onToggleFallback?: () => void;
  onOpenManifest?: () => void;
}

/**
 * Ultra-minimal floating storytelling header with zero dashboard chrome or
 * distracting borders. Floats delicate typography, chapter/memory progress,
 * quiet Replay trigger, and Audio controls cleanly above the 3D world.
 */
export function TopBar({
  activeChapterIndex,
  totalChapters,
  revealedMemories,
  totalMemories,
  onReplay,
  onLock,
}: TopBarProps) {
  const memPct =
    totalMemories > 0 ? Math.min(100, Math.round((revealedMemories / totalMemories) * 100)) : 0;
  const chapterNum = Math.min(totalChapters, activeChapterIndex + 1);

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 px-4 py-4 sm:items-center sm:px-7 sm:py-5"
      style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
    >
      {/* Left: Pure unboxed title with soft twilight text shadow */}
      <div className="min-w-0">
        <p className="font-display text-sm sm:text-base font-medium tracking-tight text-[#f5efe4]/95 whitespace-nowrap [text-shadow:0_2px_12px_rgba(0,0,0,0.75)]">
          {EXPERIENCE_CONFIG.meta.title}
        </p>
        <p className="mt-0.5 text-[10px] font-mono uppercase tracking-[0.18em] text-[#f0b35e]/90 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
          Chapter {chapterNum} / {totalChapters}
          {totalMemories > 0 && (
            <span className="ml-2 text-[#c9d2e3]/90 sm:hidden">
              · {revealedMemories}/{totalMemories}
            </span>
          )}
        </p>
      </div>

      {/* Center: Hairline memory progress indicator (desktop & tablet) */}
      {totalMemories > 0 && (
        <div
          className="hidden sm:flex flex-col items-center gap-1 min-w-[168px]"
          aria-label={`Journey progress: ${revealedMemories} of ${totalMemories} memories revealed`}
        >
          <div className="flex w-full items-center justify-between gap-3 text-[11px] tabular-nums [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            <span className="inline-flex items-center gap-1.5 text-[#d7dfee]">
              <Sparkles className="h-3 w-3 text-[#f0b35e]" aria-hidden="true" />
              <span>Memories</span>
            </span>
            <span className="font-mono text-[#f5efe4]">
              {revealedMemories} / {totalMemories}
            </span>
          </div>
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#f5efe4]/18">
            <div
              className="h-full bg-[#f0b35e] shadow-[0_0_8px_rgba(240,179,94,0.75)] transition-all duration-500 ease-out"
              style={{ width: `${memPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Right: Quiet minimal Replay + Audio popover */}
      <div className="pointer-events-auto flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onReplay}
          className="flex h-10 w-10 items-center justify-center rounded-md border border-[#f5efe4]/12 bg-[#0b1120]/65 text-[#b3bdcf] transition-colors duration-150 hover:border-[#f0b35e]/50 hover:text-[#f6cf93] cursor-pointer"
          aria-label="Replay adventure from the beginning"
          title="Replay adventure"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {onLock && (
          <button
            type="button"
            onClick={onLock}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-[#f5efe4]/12 bg-[#0b1120]/65 text-[#b3bdcf] transition-colors duration-150 hover:border-[#f0b35e]/50 hover:text-[#f6cf93] cursor-pointer"
            aria-label="Lock private journey"
            title="Lock journey"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <AudioControlButton compact />
      </div>
    </header>
  );
}
