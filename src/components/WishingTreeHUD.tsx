import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, Check } from 'lucide-react';
import { experienceController } from '../controller/ExperienceController';
import {
  useWishingTreeState,
  WISH_SPECS,
  WISHING_TREE_DIALOGUE,
  wishingTreeController,
} from '../controller/WishingTreeController';

/**
 * Compact mobile-safe HUD for Chapter 5: The Wishing Tree.
 * - Solid translucent dark-indigo backing (zero backdrop-blur over WebGL).
 * - Displays the 5 color-coded interactive wish buttons (GOLD, BLUE, PINK,
 *   PURPLE, WHITE) so users on mobile or desktop can click them effortlessly.
 * - Shows the focused wish message warmly above the bottom dock.
 * - Transitions into Sreejith's sequential 3-line dialogue once all wishes
 *   ascend into the glowing branches, then proceeds into the final walk.
 */
export function WishingTreeHUD() {
  const state = useWishingTreeState();
  const messageRef = useRef<HTMLDivElement | null>(null);
  const dialogueRef = useRef<HTMLDivElement | null>(null);

  const focusedWish = state.focusedWishId
    ? WISH_SPECS.find((w) => w.id === state.focusedWishId) ?? null
    : null;

  useEffect(() => {
    if (!focusedWish || !messageRef.current) return;
    gsap.fromTo(
      messageRef.current,
      { opacity: 0, y: 12, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' },
    );
  }, [focusedWish?.id]);

  useEffect(() => {
    if (state.phase !== 'dialogue' || !dialogueRef.current) return;
    gsap.fromTo(
      dialogueRef.current,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' },
    );
  }, [state.phase, state.dialogueIndex]);

  if (!state.active) return null;

  const isDialogue = state.phase === 'dialogue';
  const isAscending = state.phase === 'ascending';
  const currentLine = WISHING_TREE_DIALOGUE[state.dialogueIndex] ?? WISHING_TREE_DIALOGUE[0];

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-3 pb-4 sm:px-6 sm:pb-6"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      {/* Revealed wish message card */}
      {focusedWish && !isDialogue && (
        <div
          ref={messageRef}
          onClick={() => wishingTreeController.dismissFocusedWish()}
          role="status"
          aria-live="polite"
          className="pointer-events-auto w-full max-w-[min(460px,94vw)] rounded-xl border bg-[#0b1222]/92 px-5 py-3.5 text-center shadow-[0_20px_54px_rgba(0,0,0,0.62)] cursor-pointer"
          style={{ borderColor: `${focusedWish.color}77` }}
        >
          <p
            className="font-mono text-[10px] uppercase tracking-[0.16em]"
            style={{ color: focusedWish.color }}
          >
            {focusedWish.label} Wish
          </p>
          <p className="mt-1.5 font-display text-base leading-snug text-[#f5efe4] sm:text-lg">
            &ldquo;{focusedWish.message}&rdquo;
          </p>
        </div>
      )}

      {/* Subtle status line during light ascension into the tree branches */}
      {isAscending && (
        <div className="pointer-events-auto rounded-lg border border-[#ffe599]/35 bg-[#0b1222]/88 px-4 py-2 text-center text-xs text-[#ffe8b3]">
          Watching every wish rise into the branches…
        </div>
      )}

      {/* Sequential dialogue after all wishes light up the tree */}
      {isDialogue ? (
        <div
          ref={dialogueRef}
          onClick={() => wishingTreeController.advanceDialogueOrFinish()}
          role="region"
          aria-label="Wishing Tree dialogue"
          className="pointer-events-auto w-full max-w-[min(560px,94vw)] rounded-xl border border-[#f5efe4]/16 bg-[#0a101d]/90 px-5 py-4 shadow-[0_20px_54px_rgba(0,0,0,0.64)] cursor-pointer"
        >
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-[#7b879e]">
            <span>Chapter 5 · The Wishing Tree</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                experienceController.proceedFromWishingTreeToFinale();
              }}
              className="inline-flex items-center gap-1 font-sans text-[11px] font-medium normal-case tracking-normal text-[#b3bdcf] hover:text-[#f0b35e] cursor-pointer"
            >
              <span>Final Walk</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <p className="text-xs font-semibold tracking-wide text-[#f0b35e]">
            {currentLine.speaker}
          </p>
          <p className="mt-1 font-display text-base leading-snug text-[#f5efe4] sm:text-lg">
            &ldquo;{currentLine.text}&rdquo;
          </p>

          <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
            {WISHING_TREE_DIALOGUE.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === state.dialogueIndex
                    ? 'w-5 bg-[#f0b35e]'
                    : idx < state.dialogueIndex
                      ? 'w-2 bg-[#f0b35e]/45'
                      : 'w-2 bg-[#f5efe4]/18'
                }`}
              />
            ))}
          </div>
        </div>
      ) : (
        /* Interactive 5-wish color selector bar */
        <div
          role="region"
          aria-label="Chapter 5: The Wishing Tree lights"
          className="pointer-events-auto flex w-full max-w-[min(700px,96vw)] flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f5efe4]/16 bg-[#0b1222]/90 px-3 py-2.5 shadow-[0_20px_54px_rgba(0,0,0,0.62)] sm:px-4"
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {WISH_SPECS.map((wish) => {
              const revealed = state.revealedIds.includes(wish.id);
              const active = state.focusedWishId === wish.id;
              return (
                <button
                  key={wish.id}
                  type="button"
                  disabled={isAscending}
                  onClick={() => wishingTreeController.revealWish(wish.id)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-55"
                  style={{
                    borderColor: active ? wish.color : revealed ? `${wish.color}88` : `${wish.color}44`,
                    backgroundColor: active ? `${wish.color}28` : revealed ? `${wish.color}16` : '#111a2e',
                    color: wish.color === '#f7f9ff' ? '#f5efe4' : wish.color,
                  }}
                >
                  {revealed ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: wish.color }}
                      aria-hidden="true"
                    />
                  )}
                  <span>{wish.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => experienceController.proceedFromWishingTreeToFinale()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#f0b35e] px-3.5 py-1.5 text-xs font-semibold text-[#0b1120] transition-colors hover:bg-[#f6cf93] cursor-pointer ml-auto"
          >
            <span>To Finale</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
