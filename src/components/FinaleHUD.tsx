import { ArrowRight, Eye, Mail, RotateCcw, Sparkles } from 'lucide-react';
import { experienceController } from '../controller/ExperienceController';
import {
  FINAL_WALK_MESSAGES,
  FINALE_LETTER_PARAGRAPHS,
  finaleController,
  useFinaleState,
} from '../controller/FinaleController';
import { memoryRegistry } from '../controller/MemoryRegistry';
import { useMemoryRegistryState } from '../controller/useExperience';

/**
 * Overlay HUD for Chapter 6 (The Final Walk) and Chapter 7 (New Year Finale):
 * - Zero backdrop-blur over WebGL; crisp twilight-gold glass surfaces.
 * - Floating unrevealed-memory montage (unaltered photos, zero crop/filter).
 * - Progressive 4-line reflective dialogue during the hilltop walk.
 * - Animated 5..4..3..2..1 countdown.
 * - Grand "HAPPY NEW YEAR 2027" celebration headline.
 * - Exact personalized keepsake letter from Sreejith to Aswathy + Replay Our Adventure.
 */
export function FinaleHUD() {
  const finale = useFinaleState();
  const memoryState = useMemoryRegistryState();

  if (!finale.active) return null;

  // ── Chapter 6: The Final Walk ───────────────────────────────────────────
  if (finale.phase === 'final-walk') {
    const activeMemory = finale.activeMontageId
      ? memoryRegistry.getMemoryById(finale.activeMontageId)
      : null;
    const activeImgSrc = activeMemory
      ? memoryRegistry.getEffectiveImageSrc(activeMemory.id)
      : null;
    const message = FINAL_WALK_MESSAGES[finale.messageIndex] ?? '';

    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-4 pb-6 pt-16 sm:px-6 sm:pb-8 sm:pt-20">
        {/* Top subtle chapter title & memory count */}
        <div className="flex w-full max-w-xl items-center justify-between text-xs text-[#b3bdcf]">
          <span className="font-mono uppercase tracking-[0.18em] text-[#f0b35e]">
            Chapter 6 · The Final Walk
          </span>
          <span className="tabular-nums text-[#f5efe4]/85">
            Memories {memoryState.revealedIds.length} / {memoryState.orderedIds.length}
          </span>
        </div>

        {/* Floating-memory montage frame (remains above walking characters) */}
        <div className="my-auto flex w-full max-w-md flex-col items-center justify-center">
          {activeMemory && activeImgSrc && (
            <div
              key={activeMemory.id}
              className="pointer-events-auto relative rounded-md border border-[#f0b35e]/55 bg-[#0e1525]/92 p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.68),0_0_40px_rgba(240,179,94,0.2)] transition-all duration-700 sm:p-3"
            >
              <div className="flex max-h-[38vh] max-w-[78vw] items-center justify-center overflow-hidden rounded-[3px] bg-[#0a0f1c]">
                <img
                  src={activeImgSrc}
                  alt={activeMemory.alt}
                  loading="eager"
                  decoding="async"
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    memoryRegistry.reportImageLoaded(
                      activeMemory.id,
                      img.naturalWidth,
                      img.naturalHeight,
                    );
                  }}
                  className="block max-h-[38vh] max-w-[78vw] w-auto h-auto object-contain select-none"
                />
              </div>
              <div className="mt-2.5 text-center">
                <p className="font-display text-xs font-medium leading-snug text-[#f5efe4] sm:text-sm">
                  {activeMemory.caption}
                </p>
                {activeMemory.dateLabel && (
                  <p className="mt-0.5 font-mono text-[10px] text-[#f0b35e]/85">
                    {activeMemory.dateLabel}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom progressive reflective narration card */}
        <div className="pointer-events-auto flex w-full max-w-xl flex-col items-center gap-3">
          <div className="w-full rounded-lg border border-[#f0b35e]/35 bg-[#0c1322]/88 px-5 py-4 text-center shadow-[0_18px_48px_rgba(0,0,0,0.6)]">
            <p
              key={finale.messageIndex}
              className="font-display text-base font-medium leading-relaxed text-[#f5efe4] sm:text-lg"
            >
              {message}
            </p>
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {FINAL_WALK_MESSAGES.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === finale.messageIndex
                      ? 'w-5 bg-[#f0b35e]'
                      : i < finale.messageIndex
                        ? 'w-1.5 bg-[#f0b35e]/55'
                        : 'w-1.5 bg-[#f5efe4]/22'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => finaleController.startCountdown()}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#f5efe4]/18 bg-[#0e1525]/88 px-3.5 text-xs font-medium text-[#b3bdcf] transition-colors hover:border-[#f0b35e]/55 hover:text-[#f5efe4] cursor-pointer"
          >
            <span>Head to Hilltop</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  // ── Chapter 7: 5..4..3..2..1 Countdown ─────────────────────────────────
  if (finale.phase === 'countdown') {
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-start px-4 pt-[16vh]">
        <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#f0b35e]">
          Chapter 7 · New Year Finale
        </p>
        <div
          key={finale.countdownValue}
          className="mt-4 font-display text-[clamp(5.5rem,20vw,10rem)] font-bold leading-none text-[#fff2cc] drop-shadow-[0_0_40px_rgba(240,179,94,0.85)] transition-transform duration-300"
        >
          {finale.countdownValue}
        </div>
        <p className="mt-3 text-sm tracking-wide text-[#f5efe4]/85">
          Make a wish for 2027…
        </p>
      </div>
    );
  }

  // ── Chapter 7: Synchronized Fireworks + HAPPY NEW YEAR 2027 ────────────
  if (finale.phase === 'fireworks' && !finale.letterVisible) {
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between px-4 pb-8 pt-[11vh]">
        <div className="flex flex-col items-center text-center">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.28em] text-[#f6cf93]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>A Little Journey Into</span>
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.35rem,7.2vw,4.9rem)] font-bold tracking-[0.06em] text-[#fff6df] drop-shadow-[0_0_38px_rgba(240,179,94,0.75)]">
            HAPPY NEW YEAR 2027
          </h1>
          <p className="mt-2.5 max-w-md font-display text-sm text-[#f5efe4]/90 sm:text-base">
            Here&apos;s to laughter, bright mornings, and beautiful memories ahead, Aswathy.
          </p>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => finaleController.showLetter()}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#f0b35e] px-4 text-xs font-semibold text-[#0b1120] transition-colors hover:bg-[#f6cf93] cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Read Final Message</span>
          </button>
          <button
            type="button"
            onClick={() => experienceController.replayAdventure()}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#f5efe4]/20 bg-[#0e1525]/88 px-4 text-xs font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e]/60 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Our Adventure</span>
          </button>
        </div>
      </div>
    );
  }

  // ── Chapter 7: Personalized Message Letter + Waving Characters + Replay ─
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#f0b35e] sm:text-[11px]">
          Happy New Year 2027
        </p>
      </div>

      <div className="pointer-events-auto my-auto w-full max-w-lg rounded-xl border border-[#f0b35e]/45 bg-[#0c1322]/90 px-6 py-6 shadow-[0_24px_70px_rgba(0,0,0,0.72),0_0_42px_rgba(240,179,94,0.16)] sm:px-8 sm:py-7">
        <div className="space-y-3.5 font-display text-[14px] leading-relaxed text-[#f5efe4]/95 sm:text-[15.5px]">
          {FINALE_LETTER_PARAGRAPHS.map((paragraph, idx) => {
            const isSalutation = idx === 0;
            const isClosing = idx === FINALE_LETTER_PARAGRAPHS.length - 2;
            const isSignature = idx === FINALE_LETTER_PARAGRAPHS.length - 1;
            return (
              <p
                key={idx}
                className={
                  isSalutation
                    ? 'text-base font-semibold text-[#f6cf93] sm:text-lg'
                    : isClosing
                      ? 'pt-1 text-base font-semibold text-[#f6cf93] sm:text-lg'
                      : isSignature
                        ? 'text-right font-medium text-[#f0b35e]'
                        : 'text-[#f5efe4]/92'
                }
              >
                {paragraph}
              </p>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 border-t border-[#f5efe4]/12 pt-5">
          <button
            type="button"
            onClick={() => experienceController.replayAdventure()}
            className="inline-flex h-11 items-center gap-2 rounded-md bg-[#f0b35e] px-5 text-sm font-semibold text-[#0b1120] transition-colors hover:bg-[#f6cf93] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Replay Our Adventure</span>
          </button>

          <button
            type="button"
            onClick={() => finaleController.toggleLetterVisibility(false)}
            className="inline-flex h-11 items-center gap-2 rounded-md border border-[#f5efe4]/20 bg-[#0e1525] px-4 text-xs font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e]/55 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Watch Fireworks</span>
          </button>
        </div>
      </div>

      <div className="h-2 shrink-0" aria-hidden="true" />
    </div>
  );
}
