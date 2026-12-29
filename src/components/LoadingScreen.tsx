import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import type { AssetManifestItem, LoadingState } from '../types/experience';

interface LoadingScreenProps {
  loading: LoadingState;
  assets: Record<string, AssetManifestItem>;
  onEnter: () => void;
  onRetry: () => void;
  onOpenManifest: () => void;
}

/**
 * Minimal editorial twilight loading screen focused purely on the story
 * invitation, hairline progress indicator, and smooth transition into Chapter 1.
 */
export function LoadingScreen({
  loading,
  onEnter,
  onRetry,
}: LoadingScreenProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b1120] px-6 text-center text-[#f5efe4] transition-opacity duration-700"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loading-title"
    >
      {/* Subtle twilight radial horizon wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 60%, rgba(240, 179, 94, 0.1) 0%, rgba(17, 26, 46, 0.42) 55%, rgba(11, 17, 32, 1) 100%)',
        }}
      />

      <div className="relative z-10 w-full max-w-lg">
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#f0b35e]/85">
          {EXPERIENCE_CONFIG.meta.creator} &nbsp;·&nbsp; For {EXPERIENCE_CONFIG.meta.recipient}
        </p>

        <h1
          id="loading-title"
          className="mt-5 font-display text-[clamp(2.2rem,5.4vw,3.6rem)] leading-[1.08] font-medium tracking-tight text-[#f5efe4] [text-shadow:0_4px_24px_rgba(0,0,0,0.65)]"
          style={{ textWrap: 'balance' }}
        >
          {EXPERIENCE_CONFIG.meta.title}
        </h1>

        <p className="mx-auto mt-4 max-w-sm font-display text-sm leading-relaxed text-[#c9d2e3] sm:text-[15px]">
          {EXPERIENCE_CONFIG.meta.subtitle}
        </p>

        {/* Glowing hairline loading progress indicator */}
        <div className="mx-auto mt-10 w-full max-w-xs">
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-[#f5efe4]/14">
            <div
              className="h-full bg-[#f0b35e] shadow-[0_0_12px_rgba(240,179,94,0.85)] transition-transform duration-300 ease-out origin-left"
              style={{ transform: `scaleX(${Math.max(0.04, loading.progress / 100)})` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-[#b3bdcf] tabular-nums">
            <span className="truncate pr-3">Preparing the enchanted trail…</span>
            <span className="shrink-0 font-mono text-[#f5efe4]">{Math.round(loading.progress)}%</span>
          </div>
        </div>

        {loading.errors.length > 0 && (
          <p className="mx-auto mt-4 max-w-md text-xs text-[#e08b7e]" role="alert">
            {loading.errors[0]}
          </p>
        )}

        <div className="mt-9 flex items-center justify-center">
          {loading.isComplete ? (
            <button
              type="button"
              onClick={onEnter}
              className="min-h-[46px] rounded-md bg-[#f0b35e] px-8 py-2.5 text-sm font-semibold text-[#0b1120] shadow-[0_0_28px_rgba(240,179,94,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f6cf93] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0b35e] cursor-pointer"
            >
              Enter the Forest
            </button>
          ) : loading.phase === 'error' ? (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[46px] rounded-md bg-[#f0b35e] px-8 py-2.5 text-sm font-semibold text-[#0b1120] transition-colors duration-150 hover:bg-[#f6cf93] cursor-pointer"
            >
              Try Again
            </button>
          ) : (
            <button
              type="button"
              onClick={onEnter}
              className="min-h-[42px] px-4 py-2 text-xs font-medium tracking-wide text-[#b3bdcf] transition-colors duration-150 hover:text-[#f6cf93] cursor-pointer"
            >
              Skip Loading
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
