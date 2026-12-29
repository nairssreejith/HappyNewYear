import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, Gift, PartyPopper, RotateCcw, Sparkles } from 'lucide-react';
import { experienceController } from '../controller/ExperienceController';
import {
  BALLOON_SPECS,
  funZoneController,
  STAR_SPECS,
  useFunZoneState,
} from '../controller/FunZoneController';

/**
 * Compact mobile-safe HUD for Chapter 4: The Magical Fun Zone.
 * - Solid translucent dark-indigo backing (zero backdrop-blur over WebGL).
 * - Floats tightly along the bottom edge so the colorful clearing, swing,
 *   balloons, mystery gift box, floating stars, and both characters stay clear.
 * - Every activity is completely optional: viewers can jump straight to the
 *   Wishing Tree at any moment via "To Wishing Tree".
 */
export function FunZoneHUD() {
  const state = useFunZoneState();
  const toastRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!state.toast || !toastRef.current) return;
    gsap.fromTo(
      toastRef.current,
      { opacity: 0, y: 12, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'back.out(1.4)' },
    );
  }, [state.toast?.id]);

  if (!state.active) return null;

  const poppedCount = state.poppedBalloonIds.length;
  const balloonTotal = BALLOON_SPECS.length;
  const starCount = state.collectedStarIds.length;
  const starTotal = STAR_SPECS.length;
  const giftOpened = state.giftState === 'opened';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-3 pb-4 sm:px-6 sm:pb-6"
      style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      {/* Transient fun message / wish toast card above the action bar */}
      {state.toast && (
        <div
          ref={toastRef}
          role="status"
          aria-live="polite"
          className="pointer-events-auto w-full max-w-[min(460px,94vw)] rounded-xl border bg-[#0c1324]/92 px-4 py-3 text-center shadow-[0_18px_48px_rgba(0,0,0,0.58)]"
          style={{ borderColor: `${state.toast.accent}66` }}
        >
          <p
            className="font-mono text-[10px] uppercase tracking-[0.14em]"
            style={{ color: state.toast.accent }}
          >
            {state.toast.title}
          </p>
          <p className="mt-1 font-display text-sm leading-snug text-[#f5efe4] sm:text-[15px]">
            {state.toast.text}
          </p>
        </div>
      )}

      {/* Sleek horizontal Fun Zone activity & skip bar */}
      <div
        role="region"
        aria-label="Chapter 4: The Magical Fun Zone controls"
        className="pointer-events-auto flex w-full max-w-[min(680px,96vw)] flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f5efe4]/16 bg-[#0b1222]/90 px-3 py-2.5 shadow-[0_20px_54px_rgba(0,0,0,0.62)] sm:px-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Activity A: Pop Balloons */}
          <button
            type="button"
            onClick={() => {
              if (poppedCount < balloonTotal) {
                funZoneController.popNextBalloon();
              } else {
                funZoneController.respawnBalloons();
              }
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#ff7fa0]/40 bg-[#ff7fa0]/12 px-3 py-1.5 text-xs font-medium text-[#ffd6e1] transition-colors hover:bg-[#ff7fa0]/22 cursor-pointer tabular-nums"
          >
            {poppedCount < balloonTotal ? (
              <PartyPopper className="h-3.5 w-3.5 text-[#ff8fb1]" aria-hidden="true" />
            ) : (
              <RotateCcw className="h-3.5 w-3.5 text-[#ff8fb1]" aria-hidden="true" />
            )}
            <span>
              {poppedCount < balloonTotal
                ? `Balloons ${poppedCount}/${balloonTotal}`
                : 'Refill Balloons'}
            </span>
          </button>

          {/* Activity B: Mystery Gift */}
          <button
            type="button"
            onClick={() => funZoneController.openMysteryGift()}
            disabled={state.giftState === 'shaking'}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#ffd166]/45 bg-[#ffd166]/14 px-3 py-1.5 text-xs font-medium text-[#ffe8a8] transition-colors hover:bg-[#ffd166]/24 disabled:opacity-60 cursor-pointer"
          >
            <Gift className="h-3.5 w-3.5 text-[#ffd166]" aria-hidden="true" />
            <span>
              {state.giftState === 'shaking'
                ? 'Opening…'
                : giftOpened
                  ? 'View Gift'
                  : 'Mystery Gift'}
            </span>
          </button>

          {/* Activity C: Catch The Stars */}
          <button
            type="button"
            onClick={() => funZoneController.catchNextStar()}
            disabled={starCount >= starTotal}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#64d2ff]/40 bg-[#64d2ff]/12 px-3 py-1.5 text-xs font-medium text-[#d4f2ff] transition-colors hover:bg-[#64d2ff]/22 disabled:opacity-45 disabled:cursor-default cursor-pointer tabular-nums"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#64d2ff]" aria-hidden="true" />
            <span>
              {starCount < starTotal ? `Stars ${starCount}/${starTotal}` : 'All Stars Caught'}
            </span>
          </button>
        </div>

        {/* Always-available optional skip / continue to Wishing Tree */}
        <button
          type="button"
          onClick={() => experienceController.proceedFromFunZoneToWishingTree()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#f0b35e] px-3.5 py-1.5 text-xs font-semibold text-[#0b1120] transition-colors hover:bg-[#f6cf93] cursor-pointer ml-auto"
        >
          <span>To Wishing Tree</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
