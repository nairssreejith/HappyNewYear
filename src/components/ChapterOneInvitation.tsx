import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowRight } from 'lucide-react';
import { experienceController } from '../controller/ExperienceController';
import { useExperienceState } from '../controller/useExperience';

const INVITATION_LINES = [
  { text: 'Hey Aswathy!', delayMs: 1100, isTitle: true },
  {
    text: 'Before we step into another year, I wanted to take you somewhere special.',
    delayMs: 2400,
    isTitle: false,
  },
  {
    text: 'Not just another New Year wish, but a little journey filled with smiles, memories and surprises.',
    delayMs: 2900,
    isTitle: false,
  },
  { text: 'Ready?', delayMs: 1000, isTitle: true },
];

/**
 * Chapter 1: The Mysterious Invitation.
 * Floats cleanly in the lower third over the live 3D enchanted forest entrance
 * so the wooden double door, glowing lanterns, and floating fireflies stay
 * unobstructed above on both desktop and mobile viewports.
 */
export function ChapterOneInvitation() {
  const { storyPhase, capabilities } = useExperienceState();
  const [visibleCount, setVisibleCount] = useState(1);
  const [starting, setStarting] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const lineRefs = useRef<Array<HTMLParagraphElement | null>>([]);

  const isVisible = storyPhase === 'chapter1-invitation';
  const allRevealed = visibleCount >= INVITATION_LINES.length;

  // Progressively reveal the 4 invitation lines
  useEffect(() => {
    if (!isVisible || allRevealed) return;
    const currentLine = INVITATION_LINES[visibleCount - 1];
    const delay = capabilities.prefersReducedMotion ? 220 : (currentLine?.delayMs ?? 1800);
    const timer = window.setTimeout(() => {
      setVisibleCount((prev) => Math.min(INVITATION_LINES.length, prev + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [isVisible, visibleCount, allRevealed, capabilities.prefersReducedMotion]);

  // Smooth GSAP entrance for each newly revealed dialogue line
  useEffect(() => {
    if (!isVisible) return;
    const el = lineRefs.current[visibleCount - 1];
    if (!el || capabilities.prefersReducedMotion) return;
    gsap.fromTo(
      el,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.72, ease: 'power3.out' },
    );
  }, [isVisible, visibleCount, capabilities.prefersReducedMotion]);

  // Smooth GSAP reveal for the animated "Let's Begin" button
  useEffect(() => {
    if (!isVisible || !allRevealed || !buttonRef.current || capabilities.prefersReducedMotion) return;
    gsap.fromTo(
      buttonRef.current,
      { opacity: 0, y: 14, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.75, ease: 'back.out(1.6)' },
    );
  }, [isVisible, allRevealed, capabilities.prefersReducedMotion]);

  if (!isVisible) return null;

  const handleAdvanceOrReveal = () => {
    if (!allRevealed) {
      setVisibleCount((prev) => Math.min(INVITATION_LINES.length, prev + 1));
    }
  };

  const handleBegin = () => {
    if (starting) return;
    setStarting(true);
    if (containerRef.current && !capabilities.prefersReducedMotion) {
      gsap.to(containerRef.current, {
        opacity: 0,
        y: 18,
        duration: 0.55,
        ease: 'power2.in',
        onComplete: () => {
          void experienceController.beginFromInvitation();
        },
      });
    } else {
      void experienceController.beginFromInvitation();
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-4 pb-6 sm:px-6 sm:pb-10"
      style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
    >
      <div
        ref={containerRef}
        onClick={handleAdvanceOrReveal}
        role="region"
        aria-label="Chapter 1: The Mysterious Invitation"
        className="pointer-events-auto relative w-full max-w-[min(540px,94vw)] rounded-xl border border-[#f5efe4]/10 bg-[#090f1c]/74 px-5 py-5 text-center shadow-[0_24px_64px_rgba(0,0,0,0.62)] transition-opacity duration-500 sm:px-7 sm:py-6"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="w-8" aria-hidden="true" />
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#f0b35e] [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
            Chapter 1 · The Mysterious Invitation
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleBegin();
            }}
            className="w-8 text-right text-[11px] font-medium text-[#8a96ad] transition-colors hover:text-[#f6cf93] cursor-pointer"
            aria-label="Skip invitation animation"
          >
            Skip
          </button>
        </div>

        <div className="space-y-2.5 sm:space-y-3 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
          {INVITATION_LINES.slice(0, visibleCount).map((line, idx) => (
            <p
              key={idx}
              ref={(node) => {
                lineRefs.current[idx] = node;
              }}
              className={
                line.isTitle
                  ? 'font-display text-xl font-medium leading-snug text-[#f5efe4] sm:text-2xl'
                  : 'text-sm leading-relaxed text-[#dfe6f3] sm:text-[15px]'
              }
            >
              {line.text}
            </p>
          ))}
        </div>

        <div className="mt-5 flex flex-col items-center justify-center gap-2 min-h-[46px]">
          {allRevealed ? (
            <button
              ref={buttonRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleBegin();
              }}
              disabled={starting}
              className="group relative inline-flex min-h-[46px] items-center gap-2 overflow-hidden rounded-lg bg-[#f0b35e] px-7 py-2.5 text-sm font-semibold text-[#0b1120] shadow-[0_0_28px_rgba(240,179,94,0.38)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#f6cf93] hover:shadow-[0_0_38px_rgba(246,207,147,0.5)] active:translate-y-0 disabled:opacity-65 cursor-pointer"
            >
              <span>Let&apos;s Begin</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>
          ) : (
            <span className="text-[11px] text-[#7b879e]">Tap to continue</span>
          )}
        </div>
      </div>
    </div>
  );
}
