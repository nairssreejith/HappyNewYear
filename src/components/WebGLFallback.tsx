import { EXPERIENCE_CONFIG } from '../data/experienceConfig';
import type { ExperienceState } from '../types/experience';

interface WebGLFallbackProps {
  state: ExperienceState;
  onSelectChapter: (index: number) => void;
  onRetry3D: () => void;
}

/**
 * Graceful 2D illustrated storyboard fallback rendered when WebGL is unavailable,
 * context is lost, or the viewer explicitly prefers the lightweight 2D view.
 * Powered by the exact same `EXPERIENCE_CONFIG` chapters as the 3D scene.
 */
export function WebGLFallback({ state, onSelectChapter, onRetry3D }: WebGLFallbackProps) {
  const activeChapter = EXPERIENCE_CONFIG.chapters[state.activeChapterIndex];

  return (
    <div
      className="fixed inset-0 z-0 overflow-y-auto bg-[#0b1120] px-5 pt-24 pb-32 text-[#f5efe4] subtle-scroll"
      style={{
        background:
          'linear-gradient(180deg, #0b1120 0%, #121c33 55%, #19243b 100%)',
      }}
    >
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[#f5efe4]/10 pb-6">
          <div>
            <p className="text-xs text-[#b3bdcf]">
              <span>2D Story View</span>
              <span className="mx-2 text-[#7b879e]" aria-hidden="true">
                ·
              </span>
              <span>
                {state.capabilities.contextLost
                  ? 'WebGL context interrupted'
                  : state.capabilities.supported
                    ? 'Simplified mode active'
                    : 'WebGL unavailable on this device'}
              </span>
            </p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#f5efe4]">
              {EXPERIENCE_CONFIG.meta.title}
            </h2>
          </div>

          {state.capabilities.supported && !state.capabilities.contextLost && (
            <button
              type="button"
              onClick={onRetry3D}
              className="min-h-[40px] self-start rounded-md border border-[#f5efe4]/20 px-4 py-2 text-xs font-medium text-[#f5efe4] transition-colors hover:border-[#f0b35e] hover:text-[#f0b35e] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to 3D View
            </button>
          )}
        </div>

        {/* Active chapter spotlight */}
        {activeChapter && (
          <article className="mb-10 rounded-lg border border-[#f5efe4]/12 bg-[#111a2e]/90 p-6 sm:p-8">
            <div className="grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
              <div>
                <p className="text-xs text-[#f0b35e]">
                  <span>{activeChapter.chapterNumber}</span>
                  <span className="mx-2 text-[#7b879e]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#b3bdcf]">{activeChapter.subtitle}</span>
                </p>
                <h3 className="mt-2 font-display text-2xl sm:text-3xl font-medium text-[#f5efe4]">
                  {activeChapter.title}
                </h3>
                <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#b3bdcf]">
                  {activeChapter.message}
                </p>
                {activeChapter.authorNote && (
                  <p className="mt-4 text-xs text-[#7b879e]">{activeChapter.authorNote}</p>
                )}
              </div>

              {/* Photo frame slot */}
              <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-md border border-[#f5efe4]/12 bg-[#0b1120] p-4 text-center">
                {activeChapter.photo?.src ? (
                  <img
                    src={activeChapter.photo.src}
                    alt={activeChapter.photo.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full rounded object-cover"
                  />
                ) : (
                  <>
                    <span className="font-display text-base text-[#f5efe4]">
                      {activeChapter.photo ? 'Photograph slot' : 'Opening Gate'}
                    </span>
                    <span className="mt-1.5 text-xs text-[#7b879e]">
                      {activeChapter.photo
                        ? activeChapter.photo.expectedPath
                        : 'No photo required for prologue'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </article>
        )}

        {/* Trail chapter index */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {EXPERIENCE_CONFIG.chapters.map((chapter) => {
            const isSelected = chapter.index === state.activeChapterIndex;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onSelectChapter(chapter.index)}
                className={`rounded-lg border p-4 text-left transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'border-[#f0b35e]/70 bg-[#1a2640]'
                    : 'border-[#f5efe4]/10 bg-[#111a2e]/70 hover:border-[#f5efe4]/28'
                }`}
              >
                <span className="text-xs text-[#b3bdcf]">{chapter.chapterNumber}</span>
                <p className="mt-1 font-display text-lg text-[#f5efe4]">{chapter.title}</p>
                <p className="mt-1 text-xs text-[#7b879e] line-clamp-2">{chapter.subtitle}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
