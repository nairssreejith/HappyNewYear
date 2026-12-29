import { ArrowRight, Camera, Sparkles } from 'lucide-react';
import { experienceController } from '../controller/ExperienceController';
import { memoryRegistry } from '../controller/MemoryRegistry';
import {
  useCharacterAnimationState,
  useMemoryRegistryState,
} from '../controller/useExperience';
import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import type { StationArrivalState } from '../types/experience';

interface ChapterPanelProps {
  activeChapterIndex: number;
  arrival: StationArrivalState;
  visible: boolean;
  onOpenManifest: () => void;
}

/**
 * Compact editorial story panel positioned in the bottom-left above the dock
 * on desktop (or cleanly tucked on mobile) so the 3D scene center stays unobstructed.
 * Surfaces chapter memory reveal progress, Reveal Memory, and Continue Walk actions.
 */
export function ChapterPanel({
  activeChapterIndex,
  arrival,
  visible,
  onOpenManifest,
}: ChapterPanelProps) {
  const animSnapshot = useCharacterAnimationState();
  const memoryState = useMemoryRegistryState();
  const chapter = EXPERIENCE_CONFIG.chapters[activeChapterIndex];
  if (!chapter || !visible) return null;

  const chapterMemories = memoryRegistry.getMemoriesForChapter(chapter.id);
  const revealedInChapter = chapterMemories.filter((m) =>
    memoryState.revealedIds.includes(m.id),
  ).length;
  const unrevealedInChapter = chapterMemories.length - revealedInChapter;

  const facingPhoto = animSnapshot.channels.sreejith.lookTargetKind === 'photo';
  const showContinue =
    arrival.awaitingContinue && activeChapterIndex < EXPERIENCE_CONFIG.chapters.length - 1;

  const handleRevealMemory = () => {
    experienceController.focusCharactersOnActivePhoto(true);
    memoryRegistry.openNextForChapter(chapter.id);
  };

  const handleFocusPhoto = () => {
    experienceController.focusCharactersOnActivePhoto(true);
    experienceController.triggerCameraTransition('focus');
  };

  return (
    <aside
      aria-label="Current chapter"
      className="pointer-events-auto subtle-scroll fixed left-4 right-4 bottom-52 z-20 max-h-[34vh] max-w-sm overflow-y-auto rounded-lg border border-[#f5efe4]/12 bg-[#0e1525]/88 p-4 text-[#f5efe4] transition-opacity duration-200 sm:left-6 sm:right-auto sm:bottom-28 sm:max-h-none sm:overflow-visible sm:p-5 lg:bottom-24"
    >
      <div className="flex items-center justify-between gap-2 text-xs text-[#b3bdcf] tabular-nums">
        <p>
          <span className="text-[#f0b35e]">{chapter.chapterNumber}</span>
          <span className="mx-2 text-[#7b879e]" aria-hidden="true">
            ·
          </span>
          <span>
            {activeChapterIndex + 1} / {EXPERIENCE_CONFIG.chapters.length}
          </span>
        </p>
        {chapterMemories.length > 0 && (
          <span className="text-[11px] text-[#7b879e]">
            {revealedInChapter}/{chapterMemories.length} memories
          </span>
        )}
      </div>

      <h2 className="mt-1.5 font-display text-xl font-medium leading-snug text-[#f5efe4]">
        {chapter.title}
      </h2>

      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#b3bdcf]">
        {chapter.message}
      </p>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#f5efe4]/10 pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {chapterMemories.length > 0 && (
            <button
              type="button"
              onClick={handleRevealMemory}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#f0b35e] px-3 py-1.5 font-semibold text-[#0b1120] transition-colors hover:bg-[#f6cf93] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{unrevealedInChapter > 0 ? 'Reveal Memory' : 'Replay Memory'}</span>
            </button>
          )}

          {showContinue && (
            <button
              type="button"
              onClick={() => experienceController.resumeWalking()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#f0b35e]/50 px-3 py-1.5 font-medium text-[#f6cf93] transition-colors hover:bg-[#f0b35e]/15 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Continue Walk</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {!showContinue && chapter.photo && (
            <button
              type="button"
              onClick={handleFocusPhoto}
              className={`inline-flex items-center gap-1.5 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                facingPhoto ? 'text-[#f6cf93]' : 'text-[#b3bdcf] hover:text-[#f5efe4]'
              }`}
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Focus Pedestal</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenManifest}
          className="shrink-0 font-medium text-[#b3bdcf] underline decoration-[#f5efe4]/25 underline-offset-4 transition-colors hover:text-[#f0b35e] cursor-pointer"
        >
          Manage
        </button>
      </div>
    </aside>
  );
}
