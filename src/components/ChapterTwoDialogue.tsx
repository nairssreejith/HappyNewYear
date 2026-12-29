import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight } from 'lucide-react';
import { experienceController } from '../controller/ExperienceController';
import { useExperienceState } from '../controller/useExperience';

interface DialogueLine {
  speaker: 'Sreejith' | 'Aswathy';
  accent: string;
  text: string;
  holdMs: number;
}

const CHAPTER_TWO_LINES: DialogueLine[] = [
  {
    speaker: 'Sreejith',
    accent: '#f0b35e',
    text: 'Ready for a little adventure?',
    holdMs: 2800,
  },
  {
    speaker: 'Aswathy',
    accent: '#e2a39b',
    text: "I hope you've planned something interesting!",
    holdMs: 3100,
  },
  {
    speaker: 'Sreejith',
    accent: '#f0b35e',
    text: "Trust me. I've got this!",
    holdMs: 2700,
  },
];

/**
 * Chapter 2: Our Little Adventure.
 * Compact, mobile-readable sequential character dialogue pinned cleanly to the
 * bottom edge so Sreejith and Aswathy stay 100% unobstructed above the text.
 * Automatically transitions into the automated walking system after line 3.
 */
export function ChapterTwoDialogue() {
  const { storyPhase, dialogueIndex, capabilities } = useExperienceState();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  const isVisible = storyPhase === 'chapter2-intro';
  const currentLine = CHAPTER_TWO_LINES[dialogueIndex] ?? CHAPTER_TWO_LINES[0];

  // Auto-advance sequentially through the 3 lines, then launch automated walking
  useEffect(() => {
    if (!isVisible) return;
    const hold = capabilities.prefersReducedMotion ? 1100 : currentLine.holdMs;

    const timer = window.setTimeout(() => {
      if (dialogueIndex < CHAPTER_TWO_LINES.length - 1) {
        experienceController.setChapterTwoDialogueIndex(dialogueIndex + 1);
      } else {
        if (cardRef.current && !capabilities.prefersReducedMotion) {
          gsap.to(cardRef.current, {
            opacity: 0,
            y: 12,
            duration: 0.45,
            ease: 'power2.in',
            onComplete: () => {
              experienceController.finishChapterTwoAndWalk();
            },
          });
        } else {
          experienceController.finishChapterTwoAndWalk();
        }
      }
    }, hold);

    return () => window.clearTimeout(timer);
  }, [isVisible, dialogueIndex, currentLine.holdMs, capabilities.prefersReducedMotion]);

  // Smooth GSAP text swap on every speaker change
  useEffect(() => {
    if (!isVisible || !textRef.current || capabilities.prefersReducedMotion) return;
    gsap.fromTo(
      textRef.current,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' },
    );
  }, [isVisible, dialogueIndex, capabilities.prefersReducedMotion]);

  if (!isVisible) return null;

  const handleTapAdvance = () => {
    if (dialogueIndex < CHAPTER_TWO_LINES.length - 1) {
      experienceController.setChapterTwoDialogueIndex(dialogueIndex + 1);
    } else {
      experienceController.finishChapterTwoAndWalk();
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-4 pb-5 sm:px-6 sm:pb-8"
      style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
    >
      <div
        ref={cardRef}
        onClick={handleTapAdvance}
        role="region"
        aria-label="Chapter 2: Our Little Adventure dialogue"
        className="pointer-events-auto w-full max-w-[min(560px,94vw)] rounded-xl border border-[#f5efe4]/10 bg-[#090f1c]/78 px-5 py-4 shadow-[0_20px_54px_rgba(0,0,0,0.58)] transition-opacity duration-500 sm:px-6 sm:py-4"
      >
        <div className="mb-2 flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#8a96ad]">
          <span>Chapter 2 · Our Little Adventure</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              experienceController.finishChapterTwoAndWalk();
            }}
            className="inline-flex items-center gap-1 font-sans text-[11px] font-medium normal-case tracking-normal text-[#c9d2e3] transition-colors hover:text-[#f0b35e] cursor-pointer"
          >
            <span>Skip Intro</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>

        <div ref={textRef} className="min-h-[48px] [text-shadow:0_2px_12px_rgba(0,0,0,0.85)]">
          <p
            className="text-xs font-semibold tracking-wide"
            style={{ color: currentLine.accent }}
          >
            {currentLine.speaker}
          </p>
          <p className="mt-1 font-display text-base leading-snug text-[#f5efe4] sm:text-lg">
            &ldquo;{currentLine.text}&rdquo;
          </p>
        </div>

        {/* Minimal 3-step speaker progression dots */}
        <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
          {CHAPTER_TWO_LINES.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                idx === dialogueIndex
                  ? 'w-5 bg-[#f0b35e]'
                  : idx < dialogueIndex
                    ? 'w-2 bg-[#f0b35e]/45'
                    : 'w-2 bg-[#f5efe4]/18'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
